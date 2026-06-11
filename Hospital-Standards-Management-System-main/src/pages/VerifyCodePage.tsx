import { useState, useRef, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Shield, Loader2, CheckCircle, ArrowRight } from 'lucide-react';

export function VerifyCodePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as {
    email?: string;
    fullName?: string;
    desiredRole?: string;
    desiredDepartment?: string;
    requestId?: string;
    devCode?: string;
  } | null;

  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verified, setVerified] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (!state?.email) {
      navigate('/register', { replace: true });
    }
  }, [state, navigate]);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  const focusInput = (index: number) => {
    inputRefs.current[index]?.focus();
  };

  const handleCodeChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value.slice(-1);
    setCode(newCode);

    if (value && index < 5) {
      focusInput(index + 1);
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      focusInput(index - 1);
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const newCode = [...code];
    for (let i = 0; i < pasted.length; i++) {
      newCode[i] = pasted[i];
    }
    setCode(newCode);
    focusInput(Math.min(pasted.length, 5));
  };

  const handleVerify = async () => {
    const fullCode = code.join('');
    if (fullCode.length !== 6) {
      setError('يرجى إدخال كود التحقق كاملاً');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      // First verify the code
      const res = await fetch(`${supabaseUrl}/functions/v1/verify-registration-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        body: JSON.stringify({ email: state?.email, code: fullCode }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error === 'code_expired') {
          setError('انتهت صلاحية كود التحقق. يرجى إرسال كود جديد');
        } else if (data.error === 'invalid_code') {
          setError('كود التحقق غير صحيح');
        } else {
          throw new Error(data.error || 'حدث خطأ أثناء التحقق');
        }
        return;
      }

      // Now update the registration request with desired role and department
      if (state?.requestId) {
        await fetch(`${supabaseUrl}/rest/v1/registration_requests?id=eq.${state.requestId}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
          body: JSON.stringify({
            desired_role: state.desiredRole || 'viewer',
            desired_department: state.desiredDepartment || null,
          }),
        });
      }

      setVerified(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء التحقق');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (countdown > 0 || !state?.email) return;

    setResendLoading(true);
    setError('');

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      const res = await fetch(`${supabaseUrl}/functions/v1/send-verification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${supabaseAnonKey}`,
        },
        body: JSON.stringify({ email: state.email, full_name: state.fullName }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'حدث خطأ');

      setCode(['', '', '', '', '', '']);
      setCountdown(60);
      focusInput(0);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'حدث خطأ أثناء إعادة الإرسال');
    } finally {
      setResendLoading(false);
    }
  };

  if (verified) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4" dir="rtl">
        <div className="w-full max-w-md bg-slate-900 rounded-2xl shadow-2xl p-8 text-center space-y-6">
          <div className="p-4 bg-green-600/10 rounded-2xl inline-block">
            <CheckCircle className="w-12 h-12 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-white">تم التحقق من بريدك الإلكتروني</h2>
          <p className="text-slate-400 leading-relaxed">
            تم التحقق من ملكية بريدك الإلكتروني بنجاح. سيتم مراجعة طلبك من قبل مدير النظام وسيتم إعلامك بالنتيجة.
          </p>
          <div className="p-4 bg-blue-600/10 border border-blue-600/20 rounded-lg">
            <p className="text-blue-400 text-sm">حالة طلبك الآن: <span className="font-bold">بانتظار الموافقة</span></p>
          </div>
          <button
            onClick={() => navigate('/login')}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
          >
            العودة لتسجيل الدخول
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4 relative overflow-hidden" dir="rtl">
      <div className="absolute top-0 right-0 w-96 h-96 bg-blue-600/10 rounded-full blur-3xl -mr-48 -mt-48"></div>
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-blue-600/5 rounded-full blur-3xl -ml-48 -mb-48"></div>

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-slate-900 rounded-2xl shadow-2xl p-8 space-y-6">
          <div className="flex flex-col items-center space-y-3">
            <div className="p-3 bg-blue-600/10 rounded-xl">
              <Shield className="w-8 h-8 text-blue-600" />
            </div>
            <h1 className="text-2xl font-bold text-white">التحقق من البريد الإلكتروني</h1>
            <p className="text-slate-400 text-sm text-center">
              تم إرسال كود التحقق إلى <span className="text-blue-400">{state?.email}</span>
            </p>
          </div>

          {state?.devCode && (
            <div className="p-3 bg-yellow-600/10 border border-yellow-600/20 rounded-lg text-center">
              <p className="text-yellow-400 text-sm">كود التحقق (للتجربة): <span className="font-mono font-bold text-lg">{state.devCode}</span></p>
            </div>
          )}

          <div className="flex justify-center gap-3" dir="ltr">
            {code.map((digit, index) => (
              <input
                key={index}
                ref={(el) => { inputRefs.current[index] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleCodeChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={index === 0 ? handlePaste : undefined}
                className="w-12 h-14 text-center text-xl font-bold bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 transition"
              />
            ))}
          </div>

          {error && (
            <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-lg text-center">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <button
            onClick={handleVerify}
            disabled={loading || code.join('').length !== 6}
            className="w-full py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white font-medium rounded-lg transition flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                جاري التحقق...
              </>
            ) : (
              'تحقق من الكود'
            )}
          </button>

          <div className="text-center">
            <button
              onClick={handleResend}
              disabled={resendLoading || countdown > 0}
              className="text-blue-400 hover:text-blue-300 disabled:text-slate-500 text-sm transition"
            >
              {resendLoading ? 'جاري الإرسال...' : countdown > 0 ? `إعادة الإرسال بعد ${countdown} ثانية` : 'إعادة إرسال الكود'}
            </button>
          </div>

          <div className="text-center">
            <button
              onClick={() => navigate('/register')}
              className="flex items-center gap-1 text-slate-400 hover:text-slate-300 text-sm transition mx-auto"
            >
              <ArrowRight size={16} /> تعديل البيانات
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
