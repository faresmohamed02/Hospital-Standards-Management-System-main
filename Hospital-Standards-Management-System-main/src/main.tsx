import { StrictMode, Component, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

interface EBState { hasError: boolean; error: Error | null }

class ErrorBoundary extends Component<{ children: ReactNode }, EBState> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      const missingEnv = !import.meta.env.VITE_SUPABASE_URL;
      return (
        <div style={{ minHeight: '100vh', backgroundColor: '#0f172a', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px', fontFamily: 'system-ui, sans-serif', direction: 'rtl' }}>
          <div style={{ maxWidth: '480px', width: '100%', backgroundColor: '#1e293b', borderRadius: '16px', padding: '32px', border: '1px solid #334155' }}>
            <div style={{ textAlign: 'center', marginBottom: '24px' }}>
              <div style={{ width: '64px', height: '64px', backgroundColor: 'rgba(239,68,68,0.1)', borderRadius: '12px', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: '28px', marginBottom: '16px' }}>⚠</div>
              <h1 style={{ color: '#f1f5f9', fontSize: '20px', fontWeight: 700, margin: '0 0 8px' }}>حدث خطأ في التطبيق</h1>
              <p style={{ color: '#94a3b8', fontSize: '14px', margin: 0 }}>
                {missingEnv ? 'متغيرات البيئة مفقودة في Vercel' : (this.state.error?.message || 'خطأ غير متوقع')}
              </p>
            </div>
            {missingEnv && (
              <div style={{ backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '8px', padding: '16px', fontSize: '13px', color: '#fca5a5', marginBottom: '16px' }}>
                <p style={{ margin: '0 0 8px', fontWeight: 600 }}>أضف هذه المتغيرات في Vercel → Settings → Environment Variables:</p>
                <p style={{ margin: '4px 0', fontFamily: 'monospace' }}>• VITE_SUPABASE_URL</p>
                <p style={{ margin: '4px 0', fontFamily: 'monospace' }}>• VITE_SUPABASE_ANON_KEY</p>
                <p style={{ margin: '8px 0 0', color: '#fbbf24' }}>ثم أعد النشر (Redeploy)</p>
              </div>
            )}
            <button onClick={() => window.location.reload()} style={{ width: '100%', padding: '10px', backgroundColor: '#2563eb', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontSize: '14px', fontWeight: 500 }}>
              إعادة تحميل
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>
);
