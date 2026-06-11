import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { PriorityBadge } from '../components/PriorityBadge';
import { ProgressBar } from '../components/ProgressBar';
import StandardForm from '../components/StandardForm';
import { supabase } from '../lib/supabase';
import { STATUS_LABELS, PRIORITY_LABELS, canWrite, type Status, type Priority } from '../types';
import { useAuth } from '../contexts/AuthContext';

interface StandardRow {
  id: string;
  standard_number: string;
  name: string;
  description?: string;
  priority: Priority;
  status: Status;
  completion_percentage: number;
  due_date?: string;
  responsible_user?: { id: string; full_name: string };
  owning_department?: { id: string; name: string };
}

export default function StandardsPage() {
  const navigate = useNavigate();
  const { profile } = useAuth();
  const [standards, setStandards] = useState<StandardRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<Status | ''>('');
  const [priorityFilter, setPriorityFilter] = useState<Priority | ''>('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [departments, setDepartments] = useState<Array<{ id: string; name: string }>>([]);

  const fetchStandards = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('standards')
        .select(`*, owning_department:departments!owning_department_id(id, name), responsible_user:profiles!responsible_user_id(id, full_name)`)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setStandards((data as StandardRow[]) || []);
    } catch (error) {
      console.error('Error fetching standards:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchStandards(); }, []);

  useEffect(() => {
    supabase.from('departments').select('id, name')
      .then(({ data }) => { if (data) setDepartments(data); });
  }, []);

  const filteredStandards = standards.filter((s) => {
    const q = searchTerm.toLowerCase();
    const matchSearch = s.standard_number.toLowerCase().includes(q) || s.name.toLowerCase().includes(q);
    const matchStatus = !statusFilter || s.status === statusFilter;
    const matchPriority = !priorityFilter || s.priority === priorityFilter;
    const matchDept = !departmentFilter || s.owning_department?.id === departmentFilter;
    return matchSearch && matchStatus && matchPriority && matchDept;
  });

  return (
    <div className="p-6 space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold text-white">إدارة المعايير</h1>
        {profile && canWrite(profile.role) && (
          <button onClick={() => setShowForm(true)} className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors">
            <Plus size={20} />
            إضافة معيار
          </button>
        )}
      </div>

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute right-3 top-3 text-slate-400" size={20} />
          <input type="text" placeholder="ابحث برقم المعيار أو الاسم" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-4 pr-10 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as Status | '')}
            className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-500">
            <option value="">جميع الحالات</option>
            {Object.entries(STATUS_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>

          <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as Priority | '')}
            className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-500">
            <option value="">جميع الأولويات</option>
            {Object.entries(PRIORITY_LABELS).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select>

          <select value={departmentFilter} onChange={(e) => setDepartmentFilter(e.target.value)}
            className="px-3 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-500">
            <option value="">جميع الأقسام</option>
            {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="bg-slate-800 rounded-lg p-6 h-48 animate-pulse">
              <div className="bg-slate-700 h-4 rounded mb-4 w-1/3" />
              <div className="bg-slate-700 h-3 rounded mb-2 w-full" />
              <div className="bg-slate-700 h-3 rounded mb-4 w-2/3" />
            </div>
          ))}
        </div>
      ) : filteredStandards.length === 0 ? (
        <div className="text-center py-12"><p className="text-slate-400 text-lg">لا توجد معايير متاحة</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStandards.map((s) => (
            <div key={s.id} onClick={() => navigate(`/standards/${s.id}`)}
              className="bg-slate-800/50 rounded-xl p-6 cursor-pointer border border-slate-700/50 hover:border-blue-500/50 transition-colors">
              <div className="mb-3">
                <h3 className="text-blue-400 font-semibold text-sm">{s.standard_number}</h3>
                <p className="text-white font-medium mt-1">{s.name}</p>
              </div>
              <div className="flex gap-2 mb-4">
                <PriorityBadge priority={s.priority} />
                <StatusBadge status={s.status} />
              </div>
              <ProgressBar percentage={s.completion_percentage} />
              {s.responsible_user && <p className="text-slate-400 text-sm mt-3">المسؤول: {s.responsible_user.full_name}</p>}
              {s.due_date && <p className="text-slate-500 text-xs mt-1">الاستحقاق: {new Date(s.due_date).toLocaleDateString('ar-SA')}</p>}
            </div>
          ))}
        </div>
      )}

      <StandardForm isOpen={showForm} onClose={() => setShowForm(false)} onSave={() => { setShowForm(false); fetchStandards(); }} />
    </div>
  );
}
