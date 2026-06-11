import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { VerifyCodePage } from './pages/VerifyCodePage';
import DashboardPage from './pages/DashboardPage';
import StandardsPage from './pages/StandardsPage';
import StandardDetailPage from './pages/StandardDetailPage';
import DocumentsPage from './pages/DocumentsPage';
import UsersPage from './pages/UsersPage';
import RegistrationReviewPage from './pages/RegistrationReviewPage';
import DepartmentsPage from './pages/DepartmentsPage';
import { isSupabaseConfigured } from './lib/supabase';

function MissingConfigPage() {
  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-6" dir="rtl">
      <div className="max-w-lg w-full bg-slate-900 rounded-2xl p-8 border border-red-500/20 space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="p-4 bg-red-500/10 rounded-xl">
            <svg className="w-10 h-10 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h1 className="text-xl font-bold text-white">إعداد مطلوب</h1>
          <p className="text-slate-400 text-sm">
            يجب إضافة متغيرات البيئة على Vercel حتى يعمل التطبيق.
          </p>
        </div>

        <div className="bg-slate-800 rounded-xl p-5 space-y-4 text-sm">
          <p className="text-slate-300 font-semibold">خطوات الإصلاح على Vercel:</p>
          <ol className="space-y-2 text-slate-400 list-decimal list-inside">
            <li>افتح مشروعك على <span className="text-blue-400">vercel.com</span></li>
            <li>اذهب إلى <span className="text-white font-mono text-xs bg-slate-700 px-1.5 py-0.5 rounded">Settings → Environment Variables</span></li>
            <li>أضف المتغيرات التالية لكل البيئات:</li>
          </ol>
          <div className="space-y-2">
            <div className="bg-slate-700/50 rounded-lg p-3 border border-slate-600/50">
              <p className="text-green-400 font-mono text-xs font-bold">VITE_SUPABASE_URL</p>
              <p className="text-slate-500 text-xs mt-1">رابط مشروع Supabase الخاص بك</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-3 border border-slate-600/50">
              <p className="text-green-400 font-mono text-xs font-bold">VITE_SUPABASE_ANON_KEY</p>
              <p className="text-slate-500 text-xs mt-1">المفتاح العام (anon) من Supabase → Settings → API</p>
            </div>
          </div>
          <div className="p-3 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
            <p className="text-yellow-400 text-xs">بعد إضافة المتغيرات، اضغط <strong>Redeploy</strong> في Vercel</p>
          </div>
        </div>

        <button
          onClick={() => window.location.reload()}
          className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition text-sm font-medium"
        >
          إعادة التحميل
        </button>
      </div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (!session) return <Navigate to="/login" replace />;
  return <Layout>{children}</Layout>;
}

function PublicRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }
  if (session) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function App() {
  if (!isSupabaseConfigured) {
    return <MissingConfigPage />;
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<PublicRoute><LoginPage /></PublicRoute>} />
          <Route path="/register" element={<PublicRoute><RegisterPage /></PublicRoute>} />
          <Route path="/verify-code" element={<PublicRoute><VerifyCodePage /></PublicRoute>} />
          <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
          <Route path="/standards" element={<ProtectedRoute><StandardsPage /></ProtectedRoute>} />
          <Route path="/standards/:id" element={<ProtectedRoute><StandardDetailPage /></ProtectedRoute>} />
          <Route path="/documents" element={<ProtectedRoute><DocumentsPage /></ProtectedRoute>} />
          <Route path="/departments" element={<ProtectedRoute><DepartmentsPage /></ProtectedRoute>} />
          <Route path="/users" element={<ProtectedRoute><UsersPage /></ProtectedRoute>} />
          <Route path="/registration-requests" element={<ProtectedRoute><RegistrationReviewPage /></ProtectedRoute>} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
