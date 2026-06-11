import { useState, useEffect } from 'react';
import { Shield, Check, X, Clock, Eye, Loader2, ChevronDown } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABELS, REQUEST_STATUS_LABELS, type RegistrationRequest, type UserRole, type RequestStatus } from '../types';

export default function RegistrationReviewPage() {
  const { profile } = useAuth();
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [approvedRole, setApprovedRole] = useState<Record<string, UserRole>>({});
  const [approvedDept, setApprovedDept] = useState<Record<string, string>>({});
  const [adminPassword, setAdminPassword] = useState<Record<string, string>>({});
  const [reviewNotes, setReviewNotes] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<RequestStatus | ''>('pending_approval');
  const [error, setError] = useState<string | null>(null);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('registration_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      setRequests((data as RegistrationRequest[]) || []);
    } catch (err) {
      console.error('Error fetching requests:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchRequests(); }, []);

  const handleApprove = async (req: RegistrationRequest) => {
    const pwd = adminPassword[req.id];
    if (!pwd) {
      setError('يرجى إدخال كلمة المرور المؤقتة للمستخدم الجديد');
      return;
    }
    if (pwd.length < 6) {
      setError('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
      return;
    }

    setActionLoading(req.id);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const res = await fetch(`${supabaseUrl}/functions/v1/approve-registration`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || supabaseAnonKey}`,
          apikey: supabaseAnonKey,
        },
        body: JSON.stringify({
          request_id: req.id,
          action: 'approve',
          approved_role: approvedRole[req.id] || req.desired_role,
          approved_department: approvedDept[req.id] || req.desired_department,
          review_notes: reviewNotes[req.id] || null,
          admin_password: pwd,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ أثناء الموافقة');

      await fetchRequests();
      setExpandedId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (req: RegistrationRequest) => {
    setActionLoading(req.id);
    setError(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const res = await fetch(`${supabaseUrl}/functions/v1/approve-registration`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || supabaseAnonKey}`,
          apikey: supabaseAnonKey,
        },
        body: JSON.stringify({
          request_id: req.id,
          action: 'reject',
          review_notes: reviewNotes[req.id] || null,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ أثناء الرفض');

      await fetchRequests();
      setExpandedId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ');
    } finally {
      setActionLoading(null);
    }
  };

  const getStatusIcon = (status: RequestStatus) => {
    switch (status) {
      case 'pending_verification': return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'pending_approval': return <Eye className="w-4 h-4 text-blue-400" />;
      case 'approved': return <Check className="w-4 h-4 text-green-500" />;
      case 'rejected': return <X className="w-4 h-4 text-red-500" />;
    }
  };

  const getStatusBg = (status: RequestStatus) => {
    switch (status) {
      case 'pending_verification': return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
      case 'pending_approval': return 'bg-blue-400/10 text-blue-400 border-blue-400/20';
      case 'approved': return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'rejected': return 'bg-red-500/10 text-red-400 border-red-500/20';
    }
  };

  if (!profile || profile.role !== 'admin') {
    return (
      <div className="p-6 text-center" dir="rtl">
        <p className="text-slate-400">ليس لديك صلاحية للوصول إلى هذه الصفحة</p>
      </div>
    );
  }

  const filteredRequests = filter
    ? requests.filter((r) => r.status === filter)
    : requests;

  const roles: UserRole[] = ['admin', 'quality_manager', 'department_head', 'owner', 'auditor', 'viewer'];

  return (
    <div className="p-6 space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Shield className="w-8 h-8 text-blue-400" />
          <h1 className="text-3xl font-bold text-white">مراجعة طلبات التسجيل</h1>
        </div>
        <select
          value={filter}
          onChange={(e) => setFilter(e.target.value as RequestStatus | '')}
          className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-500"
        >
          <option value="">جميع الحالات</option>
          {Object.entries(REQUEST_STATUS_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>
      </div>

      {error && (
        <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-lg">
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
        </div>
      ) : filteredRequests.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-slate-400 text-lg">لا توجد طلبات تسجيل</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredRequests.map((req) => (
            <div key={req.id} className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden">
              <button
                onClick={() => setExpandedId(expandedId === req.id ? null : req.id)}
                className="w-full flex items-center gap-4 p-4 hover:bg-slate-700/30 transition-colors"
              >
                {getStatusIcon(req.status)}
                <div className="flex-1 text-right min-w-0">
                  <p className="text-white font-medium">{req.full_name}</p>
                  <p className="text-slate-400 text-sm">{req.email}</p>
                </div>
                <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs border ${getStatusBg(req.status)}`}>
                  {REQUEST_STATUS_LABELS[req.status]}
                </span>
                <ChevronDown className={`w-5 h-5 text-slate-400 transition-transform ${expandedId === req.id ? 'rotate-180' : ''}`} />
              </button>

              {expandedId === req.id && (
                <div className="p-4 border-t border-slate-700/50 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs text-slate-400 mb-1">الاسم الكامل</p>
                      <p className="text-white">{req.full_name}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">البريد الإلكتروني</p>
                      <p className="text-white">{req.email}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">الدور المطلوب</p>
                      <p className="text-blue-400">{ROLE_LABELS[req.desired_role]}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">القسم المطلوب</p>
                      <p className="text-white">{req.desired_department || 'غير محدد'}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">تاريخ الطلب</p>
                      <p className="text-white">{new Date(req.created_at).toLocaleDateString('ar-SA')}</p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-400 mb-1">التحقق من البريد</p>
                      <p className={req.is_email_verified ? 'text-green-400' : 'text-yellow-400'}>
                        {req.is_email_verified ? 'تم التحقق' : 'لم يتم التحقق'}
                      </p>
                    </div>
                  </div>

                  {req.status === 'pending_approval' && (
                    <div className="space-y-3 pt-3 border-t border-slate-700/50">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">الدور المعتمد</label>
                          <select
                            value={approvedRole[req.id] || req.desired_role}
                            onChange={(e) => setApprovedRole({ ...approvedRole, [req.id]: e.target.value as UserRole })}
                            className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white focus:outline-none focus:border-blue-500 text-sm"
                          >
                            {roles.map((r) => (
                              <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs text-slate-400 mb-1">القسم المعتمد</label>
                          <input
                            type="text"
                            value={approvedDept[req.id] || req.desired_department || ''}
                            onChange={(e) => setApprovedDept({ ...approvedDept, [req.id]: e.target.value })}
                            placeholder="القسم"
                            className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs text-slate-400 mb-1">كلمة المرور المؤقتة للمستخدم الجديد</label>
                        <input
                          type="password"
                          value={adminPassword[req.id] || ''}
                          onChange={(e) => setAdminPassword({ ...adminPassword, [req.id]: e.target.value })}
                          placeholder="أدخل كلمة مرور مؤقتة (6 أحرف على الأقل)"
                          className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm"
                        />
                        <p className="text-xs text-slate-500 mt-1">سيستخدم المستخدم هذه كلمة المرور لتسجيل الدخول لأول مرة</p>
                      </div>

                      <div>
                        <label className="block text-xs text-slate-400 mb-1">ملاحظات (اختياري)</label>
                        <textarea
                          value={reviewNotes[req.id] || ''}
                          onChange={(e) => setReviewNotes({ ...reviewNotes, [req.id]: e.target.value })}
                          placeholder="ملاحظات إدارية"
                          rows={2}
                          className="w-full px-3 py-2 bg-slate-700/50 border border-slate-600/50 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-500 text-sm resize-none"
                        />
                      </div>

                      <div className="flex gap-3">
                        <button
                          onClick={() => handleApprove(req)}
                          disabled={actionLoading === req.id}
                          className="flex-1 py-2 bg-green-600 hover:bg-green-700 disabled:bg-green-600/50 text-white rounded-lg transition flex items-center justify-center gap-2 text-sm"
                        >
                          {actionLoading === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                          الموافقة وإنشاء الحساب
                        </button>
                        <button
                          onClick={() => handleReject(req)}
                          disabled={actionLoading === req.id}
                          className="flex-1 py-2 bg-red-600 hover:bg-red-700 disabled:bg-red-600/50 text-white rounded-lg transition flex items-center justify-center gap-2 text-sm"
                        >
                          {actionLoading === req.id ? <Loader2 className="w-4 h-4 animate-spin" /> : <X className="w-4 h-4" />}
                          رفض الطلب
                        </button>
                      </div>
                    </div>
                  )}

                  {req.status === 'approved' && (
                    <div className="pt-3 border-t border-slate-700/50 space-y-2">
                      <div className="grid grid-cols-2 gap-4">
                        {req.approved_role && <div><p className="text-xs text-slate-400 mb-1">الدور المعتمد</p><p className="text-green-400">{ROLE_LABELS[req.approved_role]}</p></div>}
                        {req.approved_department && <div><p className="text-xs text-slate-400 mb-1">القسم المعتمد</p><p className="text-white">{req.approved_department}</p></div>}
                      </div>
                      {req.review_notes && <div><p className="text-xs text-slate-400 mb-1">ملاحظات</p><p className="text-slate-300">{req.review_notes}</p></div>}
                    </div>
                  )}

                  {req.status === 'rejected' && (
                    <div className="pt-3 border-t border-slate-700/50">
                      {req.review_notes && <div><p className="text-xs text-slate-400 mb-1">سبب الرفض</p><p className="text-red-400">{req.review_notes}</p></div>}
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
