import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, ChevronDown, Loader2, Mail } from 'lucide-react';
import { ROLE_LABELS, type UserRole } from '../types';

export function RegisterPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('viewer');
  const [department, setDepartment] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [devCode, setDevCode] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!fullName.trim()) {
      setError('الاسم الكامل مطلوب');
      return;
    }

    setLoading(true);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const res = await fetch(`${supabaseUrl}/functions/v1/send-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        body: JSON.stringify({ email, full_name: fullName }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'حدث خطأ أثناء إرسال كود التحقق');
      }

      // Store the dev code (in production this would be sent via email)
      if (data._dev_code) {
        setDevCode(data._dev_code);
      }

      // Navigate to verify code page with email info
      navigate('/verify-code', {
        state: {
          email,
          fullName,
          desiredRole: role,
          desiredDepartment: department || undefined,
          requestId: data.request_id,
          devCode: data._dev_code,
        },
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء إرسال الطلب');
    } finally {
      setLoading(false);
    }
  };

  const roles: UserRole[] = ['admin', 'quality_manager', 'department_head', 'owner', 'auditor', 'viewer'];

  if (submitted) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4" dir="rtl">
        <div className="w-full max-w-md bg-slate-900 rounded-2xl shadow-2xl p-8 text-center space-y-4">
          <div className="p-3 bg-green-600/10 rounded-xl inline-block">
            <Mail className="w-8 h-8 text-green-500" />
          </div>
          <h2 className="text-xl font-bold text-white">تم إرسال كود التحقق</h2>
          <p className="text-slate-400">تم إرسال كود التحقق إلى بريدك الإلكتروني. يرجى إدخاله للتحقق من ملكية الحساب.</p>
          {devCode && (
            <div className="p-3 bg-yellow-600/10 border border-yellow-600/20 rounded-lg">
              <p className="text-yellow-400 text-sm">كود التحقق (للتجربة): <span className="font-mono font-bold">{devCode}</span></p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden" dir="rtl">
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl -ml-48 -mb-48"></div>

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-slate-900 rounded-2xl shadow-2xl p-8 space-y-8">
          <div className="flex flex-col items-center space-y-3">
            <div className="p-3 bg-blue-600/10 rounded-xl">
              <Shield className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-white">طلب تسجيل جديد</h1>
            <p className="text-slate-400 text-sm text-center">سيتم مراجعة طلبك من قبل مدير النظام بعد التحقق من بريدك الإلكتروني</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="fullName" className="block text-sm font-medium text-slate-300">الاسم الكامل</label>
              <input
                id="fullName"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="أحمد محمد"
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="email" className="block text-sm font-medium text-slate-300">البريد الإلكتروني</label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-slate-300">الدور المطلوب</label>
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setRoleDropdownOpen(!roleDropdownOpen)}
                  className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white flex items-center justify-between hover:border-blue-600 transition"
                >
                  <span>{ROLE_LABELS[role]}</span>
                  <ChevronDown className={`w-4 h-4 transition transform ${roleDropdownOpen ? 'rotate-180' : ''}`} />
                </button>
                {roleDropdownOpen && (
                  <div className="absolute top-full right-0 mt-1 w-full bg-slate-800 border border-slate-700 rounded-lg shadow-lg z-50">
                    {roles.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => { setRole(r); setRoleDropdownOpen(false); }}
                        className={`w-full px-4 py-2 text-right hover:bg-slate-700 transition first:rounded-t-lg last:rounded-b-lg ${r === role ? 'bg-blue-600/20 text-blue-400' : 'text-slate-300'}`}
                      >
                        {ROLE_LABELS[r]}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label htmlFor="department" className="block text-sm font-medium text-slate-300">القسم (اختياري)</label>
              <input
                id="department"
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="قسم الجودة"
                className="w-full px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-lg">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white font-medium rounded-lg transition flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  جاري إرسال كود التحقق...
                </>
              ) : (
                <>
                  <Mail className="w-4 h-4" />
                  إرسال كود التحقق
                </>
              )}
            </button>
          </form>

          <div className="text-center">
            <p className="text-slate-400 text-sm">
              هل لديك حساب بالفعل؟{' '}
              <button onClick={() => navigate('/login')} className="text-blue-400 hover:text-blue-300 font-medium transition">
                تسجيل الدخول
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
