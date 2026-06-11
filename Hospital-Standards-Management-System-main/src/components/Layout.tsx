import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Menu, X, LayoutDashboard, Shield, FileText, Users, LogOut, ClipboardCheck, Building2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { ReactNode } from 'react';
import { canManageUsers, ROLE_LABELS } from '../types';

interface LayoutProps {
  children: ReactNode;
}

export function Layout({ children }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, signOut } = useAuth();

  const handleLogout = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const navigationLinks = [
    {
      label: 'لوحة التحكم',
      path: '/dashboard',
      icon: LayoutDashboard,
    },
    {
      label: 'المعايير',
      path: '/standards',
      icon: Shield,
    },
    {
      label: 'المستندات',
      path: '/documents',
      icon: FileText,
    },
    {
      label: 'الأقسام',
      path: '/departments',
      icon: Building2,
    },
    ...(profile && canManageUsers(profile.role)
      ? [
          {
            label: 'المستخدمون',
            path: '/users',
            icon: Users,
          },
          {
            label: 'طلبات التسجيل',
            path: '/registration-requests',
            icon: ClipboardCheck,
          },
        ]
      : []),
  ];

  const isLinkActive = (path: string) => location.pathname === path;

  // Get initials for avatar
  const getInitials = (fullName?: string): string => {
    if (!fullName) return '?';
    return fullName
      .split(' ')
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase();
  };

  return (
    <div className="flex h-screen bg-slate-900 text-white" dir="rtl">
      {/* Sidebar */}
      <aside
        className={`w-64 bg-slate-800 border-l border-slate-700 flex flex-col transition-all duration-300 ${
          isSidebarOpen ? 'translate-x-0' : 'max-md:-translate-x-full'
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-6 border-b border-slate-700">
          <h1 className="text-2xl font-bold text-blue-400">المستشفى</h1>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-4 py-6 space-y-2">
          {navigationLinks.map((link) => {
            const Icon = link.icon;
            const isActive = isLinkActive(link.path);
            return (
              <button
                key={link.path}
                onClick={() => {
                  navigate(link.path);
                  setIsSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-right ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-400'
                    : 'text-slate-300 hover:bg-slate-700/50'
                }`}
              >
                <span className="flex-1">{link.label}</span>
                <Icon size={20} />
              </button>
            );
          })}
        </nav>

        {/* User Info & Logout */}
        <div className="border-t border-slate-700 p-4 space-y-3">
          {profile && (
            <div className="px-4 py-3 bg-slate-700/50 rounded-lg">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-sm font-bold">
                  {getInitials(profile.full_name)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">{profile.full_name}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {ROLE_LABELS[profile.role]}
                  </p>
                </div>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 text-slate-300 hover:text-white hover:bg-red-600/10 rounded-lg transition-colors"
          >
            <span className="flex-1 text-right">تسجيل الخروج</span>
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Mobile overlay backdrop */}
      {isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 md:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top bar */}
        <header className="bg-slate-800 border-b border-slate-700 px-4 py-4 flex items-center gap-4">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="md:hidden p-2 hover:bg-slate-700 rounded-lg transition-colors"
            aria-label="Toggle sidebar"
          >
            {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
          <h1 className="text-lg font-semibold flex-1">نظام إدارة الامتثال</h1>
        </header>

        {/* Content area */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
