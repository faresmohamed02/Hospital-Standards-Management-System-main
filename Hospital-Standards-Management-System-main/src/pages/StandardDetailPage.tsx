import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowRight, FileText, Users, MessageSquare, ChevronDown, ChevronUp, Plus, Edit, Trash2, Check, X, Paperclip, Link as LinkIcon } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { ProgressBar } from '../components/ProgressBar';
import StandardForm from '../components/StandardForm';
import HierarchyForm from '../components/HierarchyForm';
import { supabase } from '../lib/supabase';
import { canWrite, canUpdateStatus, STATUS_LABELS, LINK_TYPE_LABELS, type Status, type Priority, type LinkType } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { ConfirmDialog } from '../components/ConfirmDialog';
import EvidenceForm from '../components/EvidenceForm';

interface SimpleUser { id: string; full_name: string }
interface SimpleDept { id: string; name: string }
interface EvidenceRow { id: string; title: string; description?: string; file_url?: string; file_name?: string; link_url?: string; created_at: string }
interface SubReqRow { id: string; sub_requirement_number: string; name: string; description?: string; status: Status; completion_percentage: number; evidence?: EvidenceRow[] }
interface ReqRow { id: string; requirement_number: string; name: string; description?: string; status: Status; completion_percentage: number; responsible_user?: SimpleUser; due_date?: string; sub_requirements?: SubReqRow[]; evidence?: EvidenceRow[] }
interface SecRow { id: string; section_number: string; name: string; requirements?: ReqRow[] }
interface ChapRow { id: string; chapter_number: string; name: string; sections?: SecRow[] }
interface MemberRow { id: string; role: string; user?: SimpleUser }
interface DocLinkRow { id: string; link_type: LinkType; document?: { id: string; document_number: string; name: string; version: string } }
interface CommentRow { id: string; content: string; created_at: string; user?: SimpleUser }

interface StandardDetail {
  id: string;
  standard_number: string;
  name: string;
  description?: string;
  priority: Priority;
  status: Status;
  completion_percentage: number;
  start_date?: string;
  due_date?: string;
  notes?: string;
  owning_department?: SimpleDept;
  responsible_user?: SimpleUser;
  alternate_user?: SimpleUser;
  chapters?: ChapRow[];
  document_links?: DocLinkRow[];
  team_members?: MemberRow[];
  comments?: CommentRow[];
}

type HierarchyLevel = 'chapter' | 'section' | 'requirement' | 'sub_requirement';

const STD_QUERY = `*, owning_department:departments!owning_department_id(id, name), responsible_user:profiles!responsible_user_id(id, full_name), alternate_user:profiles!alternate_user_id(id, full_name), chapters(*, sections(*, requirements(*, responsible_user:profiles!responsible_user_id(id, full_name), sub_requirements(*, evidence(*)), evidence(*)))), document_links(*, document:documents!document_id(id, document_number, name, version)), team_members(*, user:profiles!user_id(id, full_name)), comments(*, user:profiles!user_id(id, full_name))`;

const TABLE_MAP: Record<HierarchyLevel, string> = {
  chapter: 'chapters',
  section: 'sections',
  requirement: 'requirements',
  sub_requirement: 'sub_requirements',
};

export default function StandardDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [standard, setStandard] = useState<StandardDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'chapters' | 'team' | 'comments' | 'documents'>('chapters');
  const [showStandardForm, setShowStandardForm] = useState(false);
  const [hierarchyForm, setHierarchyForm] = useState<{ open: boolean; level: HierarchyLevel; parentId: string }>({ open: false, level: 'chapter', parentId: '' });
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [commentText, setCommentText] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<{ table: string; id: string; name: string } | null>(null);
  const [editingStatus, setEditingStatus] = useState<{ itemId: string; level: 'requirement' | 'sub_requirement' } | null>(null);
  const [newStatus, setNewStatus] = useState<Status>('not_started');
  const [evidenceForm, setEvidenceForm] = useState<{ open: boolean; requirementId?: string; subRequirementId?: string }>({ open: false });
  const [linkForm, setLinkForm] = useState<{ open: boolean; documents: Array<{ id: string; document_number: string; name: string }> }>({ open: false, documents: [] });
  const [linkData, setLinkData] = useState({ document_id: '', link_type: 'policy' as LinkType });

  const refresh = async () => {
    if (!id) return;
    const { data, error } = await supabase.from('standards').select(STD_QUERY).eq('id', id).single();
    if (!error && data) setStandard(data as StandardDetail);
  };

  useEffect(() => { setLoading(true); refresh().finally(() => setLoading(false)); }, [id]);

  const toggle = (itemId: string) => {
    const s = new Set(expanded);
    s.has(itemId) ? s.delete(itemId) : s.add(itemId);
    setExpanded(s);
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !id || !profile) return;
    const { error } = await supabase.from('comments').insert({ standard_id: id, user_id: profile.id, content: commentText });
    if (!error) { setCommentText(''); refresh(); }
  };

  const handleDeleteComment = async (commentId: string) => {
    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    if (!error) refresh();
  };

  const handleDeleteItem = async () => {
    if (!deleteTarget) return;
    const { error } = await supabase.from(deleteTarget.table).delete().eq('id', deleteTarget.id);
    if (!error) refresh();
    setDeleteTarget(null);
  };

  const handleStatusUpdate = async (itemId: string, level: 'requirement' | 'sub_requirement') => {
    const table = TABLE_MAP[level];
    const completionMap: Record<Status, number> = {
      not_started: 0,
      in_progress: 50,
      completed: 100,
      overdue: 0,
      needs_review: 80,
    };
    const { error } = await supabase.from(table).update({
      status: newStatus,
      completion_percentage: completionMap[newStatus],
    }).eq('id', itemId);
    if (!error) refresh();
    setEditingStatus(null);
  };

  const startStatusEdit = (itemId: string, level: 'requirement' | 'sub_requirement', currentStatus: Status) => {
    setEditingStatus({ itemId, level });
    setNewStatus(currentStatus);
  };

  if (loading) return <div className="p-6 space-y-6 animate-pulse" dir="rtl"><div className="bg-slate-800 rounded-lg h-64" /></div>;
  if (!standard) return <div className="p-6 text-center"><p className="text-slate-400">لم يتم العثور على المعيار</p></div>;

  const canEdit = profile && canWrite(profile.role);
  const canEditStatus = profile && canUpdateStatus(profile.role);

  return (
    <div className="p-6 space-y-6" dir="rtl">
      <button onClick={() => navigate('/standards')} className="flex items-center gap-2 text-blue-400 hover:text-blue-300">
        <ArrowRight size={20} /> العودة إلى المعايير
      </button>

      {/* Header */}
      <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
        <div className="flex items-start justify-between mb-4">
          <div>
            <p className="text-blue-400 font-semibold text-sm">{standard.standard_number}</p>
            <h1 className="text-2xl font-bold text-white mt-1">{standard.name}</h1>
            {standard.description && <p className="text-slate-400 mt-2">{standard.description}</p>}
          </div>
          <div className="flex items-center gap-3">
            <PriorityBadge priority={standard.priority} />
            <StatusBadge status={standard.status} />
            {canEdit && (
              <button onClick={() => setShowStandardForm(true)} className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
                <Edit size={14} /> تعديل
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-slate-700/50">
          {standard.owning_department && <div><p className="text-xs text-slate-400">القسم المسؤول</p><p className="text-white font-medium">{standard.owning_department.name}</p></div>}
          {standard.responsible_user && <div><p className="text-xs text-slate-400">المسؤول</p><p className="text-white font-medium">{standard.responsible_user.full_name}</p></div>}
          {standard.alternate_user && <div><p className="text-xs text-slate-400">البديل</p><p className="text-white font-medium">{standard.alternate_user.full_name}</p></div>}
          {standard.due_date && <div><p className="text-xs text-slate-400">الاستحقاق</p><p className="text-white font-medium">{new Date(standard.due_date).toLocaleDateString('ar-SA')}</p></div>}
        </div>

        <div className="pt-4 border-t border-slate-700/50">
          <div className="flex items-center gap-3">
            <ProgressBar percentage={standard.completion_percentage} />
            <span className="text-white font-bold text-sm">{standard.completion_percentage}%</span>
          </div>
        </div>

        {standard.notes && <div className="pt-4 border-t border-slate-700/50"><p className="text-xs text-slate-400 mb-1">ملاحظات</p><p className="text-slate-300">{standard.notes}</p></div>}
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-700/50 flex gap-6">
        {([['chapters', 'الفصول', FileText], ['documents', 'المستندات', Paperclip], ['team', 'فريق العمل', Users], ['comments', 'الملاحظات', MessageSquare]] as const).map(([key, label, Icon]) => (
          <button key={key} onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-3 border-b-2 transition-colors ${activeTab === key ? 'border-blue-400 text-blue-400' : 'border-transparent text-slate-400 hover:text-white'}`}>
            <Icon size={18} /> {label}
          </button>
        ))}
      </div>

      {/* Chapters Tab */}
      {activeTab === 'chapters' && (
        <div className="space-y-3">
          {canEdit && (
            <button onClick={() => setHierarchyForm({ open: true, level: 'chapter', parentId: standard.id })}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
              <Plus size={16} /> إضافة فصل
            </button>
          )}
          {standard.chapters?.map(ch => (
            <div key={ch.id} className="bg-slate-800/30 rounded-lg border border-slate-700/30 overflow-hidden">
              <div className="flex items-center gap-2 p-3 hover:bg-slate-700/20 transition-colors">
                <button onClick={() => toggle(ch.id)} className="p-1">
                  {expanded.has(ch.id) ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
                </button>
                <div className="flex-1 text-right">
                  <p className="text-slate-400 text-xs">{ch.chapter_number}</p>
                  <p className="text-white font-medium">{ch.name}</p>
                </div>
                <div className="flex items-center gap-1">
                  {canEdit && (
                    <button onClick={() => setHierarchyForm({ open: true, level: 'section', parentId: ch.id })} className="p-1 hover:bg-slate-600 rounded" title="إضافة قسم">
                      <Plus size={16} className="text-blue-400" />
                    </button>
                  )}
                  {canEdit && (
                    <button onClick={() => setDeleteTarget({ table: 'chapters', id: ch.id, name: ch.name })} className="p-1 hover:bg-red-600/20 rounded" title="حذف الفصل">
                      <Trash2 size={14} className="text-red-400" />
                    </button>
                  )}
                </div>
              </div>
              {expanded.has(ch.id) && ch.sections?.map(sec => (
                <div key={sec.id} className="mr-6 border-r border-slate-700/30">
                  <div className="flex items-center gap-2 p-3 hover:bg-slate-700/10 transition-colors">
                    <button onClick={() => toggle(sec.id)} className="p-1">
                      {expanded.has(sec.id) ? <ChevronUp size={16} className="text-slate-400" /> : <ChevronDown size={16} className="text-slate-400" />}
                    </button>
                    <div className="flex-1 text-right">
                      <p className="text-slate-500 text-xs">{sec.section_number}</p>
                      <p className="text-slate-200 text-sm font-medium">{sec.name}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      {canEdit && (
                        <button onClick={() => setHierarchyForm({ open: true, level: 'requirement', parentId: sec.id })} className="p-1 hover:bg-slate-600 rounded" title="إضافة متطلب">
                          <Plus size={14} className="text-blue-400" />
                        </button>
                      )}
                      {canEdit && (
                        <button onClick={() => setDeleteTarget({ table: 'sections', id: sec.id, name: sec.name })} className="p-1 hover:bg-red-600/20 rounded" title="حذف القسم">
                          <Trash2 size={12} className="text-red-400" />
                        </button>
                      )}
                    </div>
                  </div>
                  {expanded.has(sec.id) && sec.requirements?.map(req => (
                    <div key={req.id} className="mr-6 border-r border-blue-500/20">
                      <div className="flex items-center gap-2 p-3 hover:bg-slate-700/10 transition-colors">
                        <button onClick={() => toggle(req.id)} className="p-1">
                          {expanded.has(req.id) ? <ChevronUp size={14} className="text-slate-400" /> : <ChevronDown size={14} className="text-slate-400" />}
                        </button>
                        <div className="flex-1 text-right min-w-0">
                          <p className="text-slate-500 text-xs">{req.requirement_number}</p>
                          <p className="text-slate-100 text-sm">{req.name}</p>
                          {req.responsible_user && <p className="text-slate-500 text-xs mt-0.5">المسؤول: {req.responsible_user.full_name}</p>}
                        </div>
                        <div className="flex items-center gap-2">
                          {editingStatus?.itemId === req.id && editingStatus?.level === 'requirement' ? (
                            <div className="flex items-center gap-1">
                              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value as Status)}
                                className="px-2 py-1 bg-slate-700 border border-slate-600 rounded text-white text-xs">
                                {Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                              </select>
                              <button onClick={() => handleStatusUpdate(req.id, 'requirement')} className="p-1 bg-green-600/20 text-green-400 rounded hover:bg-green-600/40"><Check size={12} /></button>
                              <button onClick={() => setEditingStatus(null)} className="p-1 bg-red-600/20 text-red-400 rounded hover:bg-red-600/40"><X size={12} /></button>
                            </div>
                          ) : (
                            <>
                              <StatusBadge status={req.status} />
                              {canEditStatus && (
                                <button onClick={() => startStatusEdit(req.id, 'requirement', req.status)} className="p-1 hover:bg-slate-600 rounded" title="تحديث الحالة">
                                  <Edit size={12} className="text-slate-400" />
                                </button>
                              )}
                            </>
                          )}
                          {canEdit && (
                            <button onClick={() => setHierarchyForm({ open: true, level: 'sub_requirement', parentId: req.id })} className="p-1 hover:bg-slate-600 rounded" title="إضافة متطلب فرعي">
                              <Plus size={12} className="text-blue-400" />
                            </button>
                          )}
                          {canEdit && (
                            <button onClick={() => setDeleteTarget({ table: 'requirements', id: req.id, name: req.name })} className="p-1 hover:bg-red-600/20 rounded" title="حذف المتطلب">
                              <Trash2 size={12} className="text-red-400" />
                            </button>
                          )}
                          <button onClick={() => setEvidenceForm({ open: true, requirementId: req.id })} className="p-1 hover:bg-green-600/20 rounded" title="إضافة دليل">
                            <Paperclip size={12} className="text-green-400" />
                          </button>
                        </div>
                      </div>
                      {expanded.has(req.id) && req.sub_requirements?.map(sub => (
                        <div key={sub.id} className="mr-6 mt-1 flex items-center gap-2 p-2 bg-slate-950/30 rounded border-r-2 border-blue-500/30">
                          <div className="flex-1 min-w-0">
                            <p className="text-slate-500 text-xs">{sub.sub_requirement_number}</p>
                            <p className="text-slate-200 text-xs">{sub.name}</p>
                          </div>
                          {editingStatus?.itemId === sub.id && editingStatus?.level === 'sub_requirement' ? (
                            <div className="flex items-center gap-1">
                              <select value={newStatus} onChange={(e) => setNewStatus(e.target.value as Status)}
                                className="px-2 py-1 bg-slate-700 border border-slate-600 rounded text-white text-xs">
                                {Object.entries(STATUS_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                              </select>
                              <button onClick={() => handleStatusUpdate(sub.id, 'sub_requirement')} className="p-1 bg-green-600/20 text-green-400 rounded hover:bg-green-600/40"><Check size={12} /></button>
                              <button onClick={() => setEditingStatus(null)} className="p-1 bg-red-600/20 text-red-400 rounded hover:bg-red-600/40"><X size={12} /></button>
                            </div>
                          ) : (
                            <>
                              <StatusBadge status={sub.status} />
                              {canEditStatus && (
                                <button onClick={() => startStatusEdit(sub.id, 'sub_requirement', sub.status)} className="p-0.5 hover:bg-slate-600 rounded" title="تحديث الحالة">
                                  <Edit size={10} className="text-slate-400" />
                                </button>
                              )}
                            </>
                          )}
                          {canEdit && (
                            <button onClick={() => setDeleteTarget({ table: 'sub_requirements', id: sub.id, name: sub.name })} className="p-0.5 hover:bg-red-600/20 rounded" title="حذف">
                              <Trash2 size={10} className="text-red-400" />
                            </button>
                          )}
                          <button onClick={() => setEvidenceForm({ open: true, subRequirementId: sub.id })} className="p-0.5 hover:bg-green-600/20 rounded" title="إضافة دليل">
                            <Paperclip size={10} className="text-green-400" />
                          </button>
                        </div>
                      ))}
                      {/* Evidence for this requirement */}
                      {expanded.has(req.id) && req.evidence && req.evidence.length > 0 && (
                        <div className="mr-6 mt-2 space-y-1">
                          <p className="text-slate-500 text-xs font-medium mb-1">الأدلة:</p>
                          {req.evidence.map(ev => (
                            <div key={ev.id} className="flex items-center gap-2 p-2 bg-green-900/10 rounded border-r-2 border-green-500/30">
                              <Paperclip size={10} className="text-green-400 flex-shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-green-300 text-xs">{ev.title}</p>
                                {ev.file_name && <p className="text-slate-500 text-xs">{ev.file_name}</p>}
                                {ev.link_url && <a href={ev.link_url} target="_blank" rel="noopener noreferrer" className="text-blue-400 text-xs hover:underline truncate block">{ev.link_url}</a>}
                              </div>
                              <button onClick={async () => {
                                await supabase.from('evidence').delete().eq('id', ev.id);
                                refresh();
                              }} className="p-0.5 hover:bg-red-600/20 text-red-400 rounded flex-shrink-0" title="حذف الدليل">
                                <Trash2 size={10} />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {(!sec.requirements || sec.requirements.length === 0) && expanded.has(sec.id) && (
                    <p className="text-slate-500 text-xs text-center py-3 mr-12">لا توجد متطلبات</p>
                  )}
                </div>
              ))}
              {(!ch.sections || ch.sections.length === 0) && expanded.has(ch.id) && (
                <p className="text-slate-500 text-xs text-center py-3 mr-12">لا توجد أقسام</p>
              )}
            </div>
          ))}
          {(!standard.chapters || standard.chapters.length === 0) && <p className="text-slate-400 text-center py-8">لا توجد فصول</p>}
        </div>
      )}

      {/* Documents Tab */}
      {activeTab === 'documents' && (
        <div className="space-y-4">
          {canEdit && (
            <button onClick={async () => {
              const { data } = await supabase.from('documents').select('id, document_number, name').order('name');
              setLinkForm({ open: true, documents: data || [] });
              setLinkData({ document_id: '', link_type: 'policy' });
            }} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
              <LinkIcon size={16} /> ربط مستند
            </button>
          )}
          {standard.document_links?.map(dl => (
            <div key={dl.id} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-600/10 rounded-lg">
                  <FileText className="w-4 h-4 text-blue-400" />
                </div>
                <div>
                  <p className="text-white font-medium text-sm">{dl.document?.name || 'مستند غير معروف'}</p>
                  <p className="text-slate-400 text-xs">{dl.document?.document_number} | الإصدار {dl.document?.version}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="px-2 py-1 bg-slate-700 rounded text-xs text-slate-300">{LINK_TYPE_LABELS[dl.link_type]}</span>
                {canEdit && (
                  <button onClick={async () => {
                    await supabase.from('document_links').delete().eq('id', dl.id);
                    refresh();
                  }} className="p-1 hover:bg-red-600/20 text-red-400 rounded" title="إزالة الربط">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
          {(!standard.document_links || standard.document_links.length === 0) && <p className="text-slate-400 text-center py-8">لا توجد مستندات مرتبطة</p>}
        </div>
      )}

      {/* Team Tab */}
      {activeTab === 'team' && (
        <div className="space-y-3">
          {standard.team_members?.map(m => (
            <div key={m.id} className="flex items-center justify-between p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
              <div>
                <p className="text-white font-medium">{m.user?.full_name || 'غير معروف'}</p>
                <p className="text-slate-400 text-sm">{m.role === 'lead' ? 'قائد الفريق' : 'عضو'}</p>
              </div>
              {canEdit && (
                <button onClick={async () => {
                  await supabase.from('team_members').delete().eq('id', m.id);
                  refresh();
                }} className="p-2 hover:bg-red-600/20 text-red-400 rounded transition" title="إزالة">
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          ))}
          {(!standard.team_members || standard.team_members.length === 0) && <p className="text-slate-400 text-center py-8">لا يوجد فريق عمل</p>}
        </div>
      )}

      {/* Comments Tab */}
      {activeTab === 'comments' && (
        <div className="space-y-4">
          {standard.comments?.map(c => (
            <div key={c.id} className="p-4 bg-slate-800/50 rounded-lg border border-slate-700/50">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <p className="text-white font-medium text-sm">{c.user?.full_name || 'غير معروف'}</p>
                  <p className="text-slate-500 text-xs">{new Date(c.created_at).toLocaleDateString('ar-SA')}</p>
                </div>
                {(profile?.id === c.user_id || canEdit) && (
                  <button onClick={() => handleDeleteComment(c.id)} className="p-1 hover:bg-red-600/20 text-red-400 rounded" title="حذف">
                    <Trash2 size={12} />
                  </button>
                )}
              </div>
              <p className="text-slate-300 text-sm">{c.content}</p>
            </div>
          ))}
          <div className="p-4 bg-slate-800/50 rounded-lg border border-slate-700/50 space-y-3">
            <textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="أضف ملاحظة جديدة" rows={3}
              className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 resize-none text-sm" />
            <button onClick={handleAddComment} disabled={!commentText.trim()}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm">إرسال</button>
          </div>
          {(!standard.comments || standard.comments.length === 0) && <p className="text-slate-400 text-center py-4">لا توجد ملاحظات بعد</p>}
        </div>
      )}

      {/* Modals */}
      <StandardForm isOpen={showStandardForm} onClose={() => setShowStandardForm(false)} onSave={() => { setShowStandardForm(false); refresh(); }} standard={standard as any} />
      <HierarchyForm isOpen={hierarchyForm.open} onClose={() => setHierarchyForm(h => ({ ...h, open: false }))} onSave={() => { setHierarchyForm(h => ({ ...h, open: false })); refresh(); }} level={hierarchyForm.level} parentId={hierarchyForm.parentId} />
      <EvidenceForm
        isOpen={evidenceForm.open}
        onClose={() => setEvidenceForm({ open: false })}
        requirementId={evidenceForm.requirementId}
        subRequirementId={evidenceForm.subRequirementId}
        onSuccess={() => { setEvidenceForm({ open: false }); refresh(); }}
      />
      {/* Document Link Form Modal */}
      {linkForm.open && (
        <Modal isOpen={linkForm.open} onClose={() => setLinkForm({ open: false, documents: [] })} title="ربط مستند بالمعيار">
          <form onSubmit={async (e) => {
            e.preventDefault();
            if (!linkData.document_id || !id || !profile) return;
            const { error } = await supabase.from('document_links').insert({
              document_id: linkData.document_id,
              standard_id: id,
              link_type: linkData.link_type,
              created_by: profile.id,
            });
            if (!error) { setLinkForm({ open: false, documents: [] }); refresh(); }
          }} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">المستند</label>
              <select value={linkData.document_id} onChange={(e) => setLinkData({ ...linkData, document_id: e.target.value })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500" required>
                <option value="">اختر مستند</option>
                {linkForm.documents.map(d => <option key={d.id} value={d.id}>{d.document_number} - {d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">نوع الربط</label>
              <select value={linkData.link_type} onChange={(e) => setLinkData({ ...linkData, link_type: e.target.value as LinkType })}
                className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500">
                {Object.entries(LINK_TYPE_LABELS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
            </div>
            <div className="flex gap-3 justify-end pt-4 border-t border-slate-700">
              <button type="button" onClick={() => setLinkForm({ open: false, documents: [] })} className="px-4 py-2 bg-slate-700 text-white rounded-lg hover:bg-slate-600">إلغاء</button>
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">ربط</button>
            </div>
          </form>
        </Modal>
      )}
      <ConfirmDialog
        isOpen={!!deleteTarget}
        title="تأكيد الحذف"
        message={`هل أنت متأكد من حذف "${deleteTarget?.name}"؟ سيتم حذف جميع العناصر الفرعية المرتبطة أيضاً.`}
        confirmLabel="حذف"
        cancelLabel="إلغاء"
        isDestructive
        onConfirm={handleDeleteItem}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
