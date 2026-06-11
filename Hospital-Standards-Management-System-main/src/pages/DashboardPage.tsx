import { useEffect, useState } from 'react';
import { Shield, CheckCircle, Clock, AlertTriangle, FileText, Users, TrendingUp, Calendar } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { supabase } from '../lib/supabase';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { ProgressBar } from '../components/ProgressBar';
import { useNavigate } from 'react-router-dom';

interface StandardRow {
  id: string;
  standard_number: string;
  name: string;
  priority: 'high' | 'medium' | 'low';
  status: 'not_started' | 'in_progress' | 'completed' | 'overdue' | 'needs_review';
  completion_percentage: number;
  due_date?: string;
}

interface DepartmentRow {
  id: string;
  name: string;
}

interface ProfileRow {
  id: string;
  full_name: string;
  role: string;
  department?: string;
}

export default function DashboardPage() {
  const navigate = useNavigate();
  const [standards, setStandards] = useState<StandardRow[]>([]);
  const [departments, setDepartments] = useState<DepartmentRow[]>([]);
  const [profiles, setProfiles] = useState<ProfileRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [stdRes, deptRes, profileRes] = await Promise.all([
        supabase.from('standards').select('*').order('created_at', { ascending: false }),
        supabase.from('departments').select('id, name'),
        supabase.from('profiles').select('id, full_name, role, department'),
      ]);
      if (stdRes.data) setStandards(stdRes.data);
      if (deptRes.data) setDepartments(deptRes.data);
      if (profileRes.data) setProfiles(profileRes.data);
    } catch (err) {
      console.error('Failed to fetch data:', err);
    } finally {
      setLoading(false);
    }
  };

  const stats = {
    total: standards.length,
    completed: standards.filter((s) => s.status === 'completed').length,
    inProgress: standards.filter((s) => s.status === 'in_progress').length,
    overdue: standards.filter((s) => s.status === 'overdue').length,
    needsReview: standards.filter((s) => s.status === 'needs_review').length,
    notStarted: standards.filter((s) => s.status === 'not_started').length,
    highPriority: standards.filter((s) => s.priority === 'high').length,
    documents: 0,
    users: profiles.length,
    departments: departments.length,
  };

  const completionRate = stats.total > 0 ? Math.round((stats.completed / stats.total) * 100) : 0;

  const statusData = [
    { name: 'لم يبدأ', value: stats.notStarted, fill: '#64748b' },
    { name: 'جاري التنفيذ', value: stats.inProgress, fill: '#3b82f6' },
    { name: 'مكتمل', value: stats.completed, fill: '#10b981' },
    { name: 'متأخر', value: stats.overdue, fill: '#ef4444' },
    { name: 'يحتاج مراجعة', value: stats.needsReview, fill: '#eab308' },
  ].filter((item) => item.value > 0);

  const priorityData = [
    { name: 'عالية', value: stats.highPriority, fill: '#ef4444' },
    { name: 'متوسطة', value: standards.filter((s) => s.priority === 'medium').length, fill: '#eab308' },
    { name: 'منخفضة', value: standards.filter((s) => s.priority === 'low').length, fill: '#10b981' },
  ];

  const recentStandards = standards.slice(0, 5);

  const overdueStandards = standards
    .filter((s) => s.status === 'overdue' || (s.due_date && new Date(s.due_date) < new Date() && s.status !== 'completed'))
    .slice(0, 5);

  // Department completion data
  const deptCompletionData = departments.map((dept) => {
    const deptStandards = standards.filter((s) => {
      // We don't have owning_department_id in our select, use a rough count
      return true; // Will be refined when we have the join
    });
    const total = standards.length;
    const completed = standards.filter((s) => s.status === 'completed').length;
    return { name: dept.name, value: total > 0 ? Math.round((completed / total) * 100) : 0 };
  }).slice(0, 6);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700/50 hover:border-blue-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">إجمالي المعايير</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.total}</p>
            </div>
            <div className="p-3 bg-blue-600/10 rounded-lg">
              <Shield className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700/50 hover:border-green-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">مكتملة</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.completed}</p>
            </div>
            <div className="p-3 bg-green-600/10 rounded-lg">
              <CheckCircle className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700/50 hover:border-yellow-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">جاري التنفيذ</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.inProgress}</p>
            </div>
            <div className="p-3 bg-yellow-600/10 rounded-lg">
              <Clock className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-slate-800/50 rounded-xl p-5 border border-slate-700/50 hover:border-red-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">متأخرة</p>
              <p className="text-2xl font-bold text-white mt-1">{stats.overdue}</p>
            </div>
            <div className="p-3 bg-red-600/10 rounded-lg">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-5 h-5 text-green-500" />
            <div>
              <p className="text-slate-400 text-xs">نسبة الإنجاز</p>
              <p className="text-lg font-bold text-white">{completionRate}%</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <div>
              <p className="text-slate-400 text-xs">أولوية عالية</p>
              <p className="text-lg font-bold text-white">{stats.highPriority}</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
          <div className="flex items-center gap-3">
            <Users className="w-5 h-5 text-blue-400" />
            <div>
              <p className="text-slate-400 text-xs">المستخدمون</p>
              <p className="text-lg font-bold text-white">{stats.users}</p>
            </div>
          </div>
        </div>
        <div className="bg-slate-800/50 rounded-xl p-4 border border-slate-700/50">
          <div className="flex items-center gap-3">
            <Calendar className="w-5 h-5 text-yellow-400" />
            <div>
              <p className="text-slate-400 text-xs">تحتاج مراجعة</p>
              <p className="text-lg font-bold text-white">{stats.needsReview}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
          <h2 className="text-lg font-semibold text-white mb-4">المعايير حسب الحالة</h2>
          {statusData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={statusData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {statusData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }}
                  labelStyle={{ color: '#e2e8f0' }}
                  formatter={(value) => [value, 'العدد']}
                />
                <Legend
                  layout="vertical"
                  align="right"
                  verticalAlign="middle"
                  wrapperStyle={{ paddingRight: '10px' }}
                  labelStyle={{ color: '#e2e8f0', marginRight: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px]">
              <p className="text-slate-400">لا توجد بيانات</p>
            </div>
          )}
        </div>

        <div className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50">
          <h2 className="text-lg font-semibold text-white mb-4">المعايير حسب الأولوية</h2>
          {priorityData.some((d) => d.value > 0) ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={priorityData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#475569" />
                <XAxis dataKey="name" stroke="#94a3b8" />
                <YAxis stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #475569', borderRadius: '8px' }} />
                <Bar dataKey="value" fill="#3b82f6" radius={[8, 8, 0, 0]}>
                  {priorityData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-[300px]">
              <p className="text-slate-400">لا توجد بيانات</p>
            </div>
          )}
        </div>
      </div>

      {/* Tables Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Overdue Standards */}
        <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden">
          <div className="p-5 border-b border-slate-700/50 flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-400" />
            <h2 className="text-lg font-semibold text-white">معايير متأخرة</h2>
          </div>
          {overdueStandards.length > 0 ? (
            <div className="divide-y divide-slate-700/50">
              {overdueStandards.map((s) => (
                <div key={s.id} onClick={() => navigate(`/standards/${s.id}`)} className="p-4 hover:bg-slate-700/20 cursor-pointer transition">
                  <div className="flex items-center justify-between">
                    <div className="min-w-0">
                      <p className="text-blue-400 text-sm font-medium">{s.standard_number}</p>
                      <p className="text-white text-sm truncate">{s.name}</p>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                  {s.due_date && <p className="text-red-400 text-xs mt-1">الاستحقاق: {new Date(s.due_date).toLocaleDateString('ar-SA')}</p>}
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center"><p className="text-slate-400">لا توجد معايير متأخرة</p></div>
          )}
        </div>

        {/* Recent Standards */}
        <div className="bg-slate-800/50 rounded-xl border border-slate-700/50 overflow-hidden">
          <div className="p-5 border-b border-slate-700/50 flex items-center gap-2">
            <FileText className="w-5 h-5 text-blue-400" />
            <h2 className="text-lg font-semibold text-white">أحدث المعايير</h2>
          </div>
          {recentStandards.length > 0 ? (
            <div className="divide-y divide-slate-700/50">
              {recentStandards.map((s) => (
                <div key={s.id} onClick={() => navigate(`/standards/${s.id}`)} className="p-4 hover:bg-slate-700/20 cursor-pointer transition">
                  <div className="flex items-center justify-between mb-2">
                    <div className="min-w-0">
                      <p className="text-blue-400 text-sm font-medium">{s.standard_number}</p>
                      <p className="text-white text-sm truncate">{s.name}</p>
                    </div>
                    <PriorityBadge priority={s.priority} />
                  </div>
                  <ProgressBar percentage={s.completion_percentage} />
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center"><p className="text-slate-400">لا توجد معايير حتى الآن</p></div>
          )}
        </div>
      </div>
    </div>
  );
}
