-- Function to recalculate requirement completion based on sub_requirements
CREATE OR REPLACE FUNCTION recalc_requirement_completion(req_id uuid)
RETURNS void AS $$
DECLARE
  total int;
  completed int;
  avg_pct int;
BEGIN
  SELECT count(*), coalesce(avg(completion_percentage), 0)::int
  INTO total, avg_pct
  FROM sub_requirements
  WHERE requirement_id = req_id;

  IF total > 0 THEN
    UPDATE requirements SET completion_percentage = avg_pct WHERE id = req_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to recalculate standard completion based on requirements
CREATE OR REPLACE FUNCTION recalc_standard_completion(std_id uuid)
RETURNS void AS $$
DECLARE
  avg_pct int;
  req_count int;
  completed_count int;
BEGIN
  SELECT count(*), coalesce(avg(completion_percentage), 0)::int
  INTO req_count, avg_pct
  FROM requirements r
  JOIN sections s ON r.section_id = s.id
  JOIN chapters c ON s.chapter_id = c.id
  WHERE c.standard_id = std_id;

  IF req_count > 0 THEN
    SELECT count(*) INTO completed_count
    FROM requirements r
    JOIN sections s ON r.section_id = s.id
    JOIN chapters c ON s.chapter_id = c.id
    WHERE c.standard_id = std_id AND r.status = 'completed';

    UPDATE standards
    SET completion_percentage = (completed_count::float / req_count::float * 100)::int
    WHERE id = std_id;
  ELSE
    UPDATE standards SET completion_percentage = 0 WHERE id = std_id;
  END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger on sub_requirements: recalc parent requirement + standard
CREATE OR REPLACE FUNCTION trigger_sub_req_recalc()
RETURNS trigger AS $$
DECLARE
  v_section_id uuid;
  v_chapter_id uuid;
  v_standard_id uuid;
BEGIN
  SELECT section_id INTO v_section_id FROM requirements WHERE id = COALESCE(NEW.requirement_id, OLD.requirement_id);
  SELECT chapter_id INTO v_chapter_id FROM sections WHERE id = v_section_id;
  SELECT id INTO v_standard_id FROM standards WHERE id = (SELECT standard_id FROM chapters WHERE id = v_chapter_id);

  PERFORM recalc_requirement_completion(COALESCE(NEW.requirement_id, OLD.requirement_id));
  PERFORM recalc_standard_completion(v_standard_id);

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER sub_requirements_recalc
  AFTER INSERT OR UPDATE OR DELETE ON sub_requirements
  FOR EACH ROW EXECUTE FUNCTION trigger_sub_req_recalc();

-- Trigger on requirements: recalc standard
CREATE OR REPLACE FUNCTION trigger_req_recalc()
RETURNS trigger AS $$
DECLARE
  v_section_id uuid;
  v_chapter_id uuid;
  v_standard_id uuid;
BEGIN
  v_section_id := COALESCE(NEW.section_id, OLD.section_id);
  SELECT chapter_id INTO v_chapter_id FROM sections WHERE id = v_section_id;
  SELECT standard_id INTO v_standard_id FROM chapters WHERE id = v_chapter_id;

  PERFORM recalc_standard_completion(v_standard_id);

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER requirements_recalc
  AFTER INSERT OR UPDATE OR DELETE ON requirements
  FOR EACH ROW EXECUTE FUNCTION trigger_req_recalc();
