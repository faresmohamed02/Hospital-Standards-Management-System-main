CREATE TYPE request_status AS ENUM ('pending_verification', 'pending_approval', 'approved', 'rejected');

CREATE TABLE registration_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  full_name text NOT NULL,
  desired_role text NOT NULL CHECK (desired_role IN ('admin', 'quality_manager', 'department_head', 'owner', 'auditor', 'viewer')),
  desired_department text,
  verification_code text NOT NULL,
  verification_expires_at timestamptz NOT NULL,
  is_email_verified boolean NOT NULL DEFAULT false,
  status request_status NOT NULL DEFAULT 'pending_verification',
  reviewed_by uuid REFERENCES profiles(id),
  review_notes text,
  approved_role text CHECK (approved_role IN ('admin', 'quality_manager', 'department_head', 'owner', 'auditor', 'viewer')),
  approved_department text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE registration_requests ENABLE ROW LEVEL SECURITY;

-- Anyone can insert a registration request (unauthenticated users)
CREATE POLICY "insert_registration_request" ON registration_requests FOR INSERT
  TO anon, authenticated WITH CHECK (true);

-- Only authenticated users can read (for admin review)
CREATE POLICY "select_registration_requests" ON registration_requests FOR SELECT
  TO authenticated USING (true);

-- Only admins can update (approve/reject)
CREATE POLICY "update_registration_requests" ON registration_requests FOR UPDATE
  TO authenticated USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE TRIGGER set_updated_at_registration_requests
  BEFORE UPDATE ON registration_requests
  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
