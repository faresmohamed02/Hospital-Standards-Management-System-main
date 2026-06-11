import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search, Building2, Users } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { canWrite, type Department, type Profile } from '../types';
import Modal from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export default function DepartmentsPage() {
  const { profile } = useAuth();
  const [departments, setDepartments] = useState<(Department & { head?: Profile; memberCount?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);
  const [users, setUsers] = useState<Profile[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    head_user_id: '',
  });

  const canEdit = profile && canWrite(profile.role);

  useEffect(() => {
    fetchDepartments();
    fetchUsers();
  }, []);

  const fetchDepartments = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('departments')
        .select('*, head_user:profiles!head_user_id(id, full_name, email, role)')
        .order('name');
      if (error) throw error;

      // Get member counts
      const deptIds = (data || []).map((d: Department) => d.id);
      if (deptIds.length > 0) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('department');
        const counts: Record<string, number> = {};
        (profileData || []).forEach((p) => {
          if (p.department) {
            counts[p.department] = (counts[p.department] || 0) + 1;
          }
        });
        const enriched = (data || []).map((d: (Department & { head_user?: Profile })) => ({
          ...d,
          head: d.head_user,
          memberCount: counts[d.name] || 0,
        }));
        setDepartments(enriched);
      } else {
        setDepartments(data || []);
      }
    } catch (err) {
      console.error('Error fetching departments:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchUsers = async () => {
    const { data } = await supabase.from('profiles').select('*').order('full_name');
    setUsers(data || []);
  };

  const filteredDepartments = departments.filter((d) =>
    d.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleOpenCreate = () => {
    setEditingDept(null);
    setFormData({ name: '', head_user_id: '' });
    setFormError('');
    setShowForm(true);
  };

  const handleOpenEdit = (dept: Department) => {
    setEditingDept(dept);
    setFormData({ name: dept.name, head_user_id: dept.head_user_id || '' });
    setFormError('');
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!formData.name.trim()) {
      setFormError('اسم القسم مطلوب');
      return;
    }

    setFormLoading(true);
    try {
      if (editingDept) {
        const { error } = await supabase
          .from('departments')
          .update({
            name: formData.name.trim(),
            head_user_id: formData.head_user_id || null,
          })
          .eq('id', editingDept.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('departments')
          .insert({
            name: formData.name.trim(),
            head_user_id: formData.head_user_id || null,
          });
        if (error) throw error;
      }

      setShowForm(false);
      await fetchDepartments();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'حدث خطأ');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('departments').delete().eq('id', id);
      if (error) throw error;
      await fetchDepartments();
    } catch (err) {
      console.error('Delete error:', err);
    } finally {
      setConfirmDelete(null);
    }
  };

  const getInitials = (name: string) =>
    name.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase();

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]" dir="rtl">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Building2 className="w-8 h-8 text-blue-400" />
          <h1 className="text-3xl font-bold text-white">إدارة الأقسام</h1>
        </div>
        {canEdit && (
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} />
            إضافة قسم
          </button>
        )}
      </div>

      <div className="relative">
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        <input
          type="text"
          placeholder="ابحث عن قسم..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-4 pr-10 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
        />
      </div>

      {filteredDepartments.length === 0 ? (
        <div className="text-center py-12">
          <Building2 className="w-16 h-16 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400 text-lg">لا توجد أقسام</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDepartments.map((dept) => (
            <div
              key={dept.id}
              className="bg-slate-800/50 rounded-xl p-6 border border-slate-700/50 hover:border-blue-500/30 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-blue-600/10 rounded-lg">
                    <Building2 className="w-5 h-5 text-blue-400" />
                  </div>
                  <div>
                    <h3 className="text-white font-semibold">{dept.name}</h3>
                    <p className="text-slate-500 text-xs mt-0.5">
                      أُنشئ في {new Date(dept.created_at).toLocaleDateString('ar-SA')}
                    </p>
                  </div>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => handleOpenEdit(dept)}
                      className="p-1.5 hover:bg-blue-600/20 text-blue-400 rounded transition"
                      title="تعديل"
                    >
                      <Edit2 size={14} />
                    </button>
                    <button
                      onClick={() => setConfirmDelete({ id: dept.id, name: dept.name })}
                      className="p-1.5 hover:bg-red-600/20 text-red-400 rounded transition"
                      title="حذف"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                {dept.head && (
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-full bg-green-600/20 flex items-center justify-center text-xs font-bold text-green-400">
                      {getInitials(dept.head.full_name)}
                    </div>
                    <div>
                      <p className="text-xs text-slate-400">رئيس القسم</p>
                      <p className="text-sm text-white">{dept.head.full_name}</p>
                    </div>
                  </div>
                )}

                <div className="flex items-center gap-2 text-slate-400">
                  <Users size={16} />
                  <span className="text-sm">{dept.memberCount || 0} أعضاء</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Department Form Modal */}
      <Modal
        isOpen={showForm}
        onClose={() => setShowForm(false)}
        title={editingDept ? 'تعديل القسم' : 'إضافة قسم جديد'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-lg">
              <p className="text-sm text-red-400">{formError}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">اسم القسم</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="قسم الجودة"
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-600"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">رئيس القسم</label>
            <select
              value={formData.head_user_id}
              onChange={(e) => setFormData({ ...formData, head_user_id: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
            >
              <option value="">بدون رئيس</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>{u.full_name} - {u.email}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition"
            >
              {formLoading ? 'جاري الحفظ...' : editingDept ? 'تحديث' : 'إضافة'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={!!confirmDelete}
        title="حذف القسم"
        message={`هل أنت متأكد من حذف القسم "${confirmDelete?.name}"؟`}
        confirmLabel="حذف"
        cancelLabel="إلغاء"
        isDestructive
        onConfirm={() => confirmDelete && handleDelete(confirmDelete.id)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
