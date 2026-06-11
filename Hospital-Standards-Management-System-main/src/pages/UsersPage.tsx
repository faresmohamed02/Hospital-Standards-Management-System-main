import { useState, useEffect } from 'react';
import { Edit2, Trash2, Search, Shield, Mail, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { ROLE_LABELS, canManageUsers, type Profile, type UserRole, type Department } from '../types';
import Modal from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export default function UsersPage() {
  const { profile } = useAuth();
  const [users, setUsers] = useState<Profile[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<UserRole | ''>('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<Profile | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [editError, setEditError] = useState('');
  const [editLoading, setEditLoading] = useState(false);

  const [editData, setEditData] = useState({
    full_name: '',
    role: 'viewer' as UserRole,
    department: '',
  });

  const deptNameMap = Object.fromEntries(departments.map((d) => [d.id, d.name]));

  useEffect(() => {
    if (!profile || !canManageUsers(profile.role)) {
      setLoading(false);
      return;
    }
    fetchUsers();
    fetchDepartments();
  }, [profile]);

  const fetchUsers = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .order('full_name');
    setUsers(data || []);
    setLoading(false);
  };

  const fetchDepartments = async () => {
    const { data } = await supabase.from('departments').select('*').order('name');
    setDepartments(data || []);
  };

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = !roleFilter || user.role === roleFilter;
    const matchesDepartment = !departmentFilter || user.department === departmentFilter;
    return matchesSearch && matchesRole && matchesDepartment;
  });

  const handleOpenEdit = (user: Profile) => {
    setSelectedUser(user);
    setEditData({
      full_name: user.full_name,
      role: user.role,
      department: user.department || '',
    });
    setEditError('');
    setIsEditOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    setEditLoading(true);

    try {
      if (!selectedUser) throw new Error('No user selected');

      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: editData.full_name,
          role: editData.role,
          department: editData.department || null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', selectedUser.id);

      if (error) throw error;
      setIsEditOpen(false);
      await fetchUsers();
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'خطأ في الحفظ');
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('profiles').delete().eq('id', id);
      if (error) throw error;
      await fetchUsers();
      setConfirmDelete(null);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const getInitials = (fullName: string): string => {
    return fullName
      .split(' ')
      .slice(0, 2)
      .map((word) => word[0])
      .join('')
      .toUpperCase();
  };

  const getAvatarColor = (userId: string): string => {
    const colors = [
      'bg-red-600',
      'bg-orange-600',
      'bg-yellow-600',
      'bg-green-600',
      'bg-blue-600',
      'bg-indigo-600',
      'bg-purple-600',
      'bg-pink-600',
    ];
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  };

  if (!profile || !canManageUsers(profile.role)) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]" dir="rtl">
        <div className="text-center space-y-4">
          <div className="inline-flex p-3 bg-red-600/10 rounded-lg">
            <Shield className="w-8 h-8 text-red-400" />
          </div>
          <h2 className="text-xl font-semibold text-white">الوصول مرفوع</h2>
          <p className="text-slate-400 max-w-md">
            فقط مديرو النظام يمكنهم الوصول إلى صفحة إدارة المستخدمين
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6" dir="rtl">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold text-white">إدارة المستخدمين</h1>
      </div>

      {/* Info Alert */}
      <div className="p-4 bg-blue-600/10 border border-blue-600/20 rounded-lg flex gap-3">
        <AlertCircle className="text-blue-400 flex-shrink-0 mt-0.5" size={20} />
        <div>
          <p className="text-sm text-blue-400">
            <strong>ملاحظة:</strong> يتم تسجيل المستخدمين الجدد عبر صفحة التسجيل. تُستخدم هذه الصفحة لإدارة أدوار والأقسام للمستخدمين الموجودين.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="بحث..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pr-10 pl-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white placeholder-slate-500 focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
          />
        </div>

        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as UserRole | '')}
          className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
        >
          <option value="">جميع الأدوار</option>
          {Object.entries(ROLE_LABELS).map(([key, label]) => (
            <option key={key} value={key}>{label}</option>
          ))}
        </select>

        <select
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
          className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
        >
          <option value="">جميع الأقسام</option>
          {departments.map((dept) => (
            <option key={dept.id} value={dept.id}>{dept.name}</option>
          ))}
        </select>
      </div>

      {/* Table */}
      <div className="bg-slate-800 rounded-lg overflow-hidden border border-slate-700">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-slate-400">جاري التحميل...</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-slate-400">لا توجد مستخدمون</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300"></th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">الاسم الكامل</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">البريد الإلكتروني</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">الدور</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">القسم</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filteredUsers.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-700/30 transition">
                    <td className="px-6 py-4">
                      <div className={`w-10 h-10 rounded-full ${getAvatarColor(user.id)} flex items-center justify-center text-sm font-bold text-white`}>
                        {getInitials(user.full_name)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-white font-medium">{user.full_name}</td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      <div className="flex items-center gap-2">
                        <Mail size={16} className="text-slate-500" />
                        {user.email}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-purple-600/20 text-purple-300">
                        {ROLE_LABELS[user.role]}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {user.department ? (deptNameMap[user.department] || user.department) : '-'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(user)}
                          className="p-2 hover:bg-blue-600/20 text-blue-400 rounded transition"
                          title="تعديل"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => setConfirmDelete({ id: user.id, name: user.full_name })}
                          className="p-2 hover:bg-red-600/20 text-red-400 rounded transition"
                          title="حذف"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Edit Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="تعديل مستخدم"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {editError && (
            <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-lg">
              <p className="text-sm text-red-400">{editError}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">الاسم الكامل</label>
            <input
              type="text"
              value={editData.full_name}
              onChange={(e) => setEditData({ ...editData, full_name: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">الدور</label>
            <select
              value={editData.role}
              onChange={(e) => setEditData({ ...editData, role: e.target.value as UserRole })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
            >
              {Object.entries(ROLE_LABELS).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">القسم</label>
            <select
              value={editData.department}
              onChange={(e) => setEditData({ ...editData, department: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
            >
              <option value="">بدون قسم</option>
              {departments.map((dept) => (
                <option key={dept.id} value={dept.id}>{dept.name}</option>
              ))}
            </select>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <button
              type="button"
              onClick={() => setIsEditOpen(false)}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={editLoading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition"
            >
              {editLoading ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={!!confirmDelete}
        title="حذف مستخدم"
        message={`هل أنت متأكد من حذف المستخدم "${confirmDelete?.name}"؟`}
        confirmLabel="حذف"
        cancelLabel="إلغاء"
        isDestructive
        onConfirm={() => confirmDelete && handleDelete(confirmDelete.id)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
