import { useState, useEffect } from 'react';
import { Plus, Edit2, Trash2, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { DOCUMENT_STATUS_LABELS, canWrite, type Document, type Department, type DocumentStatus } from '../types';
import { StatusBadge } from '../components/StatusBadge';
import Modal from '../components/Modal';
import { ConfirmDialog } from '../components/ConfirmDialog';

export default function DocumentsPage() {
  const { profile } = useAuth();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<DocumentStatus | ''>('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; name: string } | null>(null);
  const [formError, setFormError] = useState('');
  const [formLoading, setFormLoading] = useState(false);

  const [formData, setFormData] = useState({
    document_number: '',
    name: '',
    description: '',
    version: '',
    issue_date: '',
    status: 'draft' as DocumentStatus,
    owning_department_id: '',
    file_url: '',
    file_name: '',
  });

  useEffect(() => {
    fetchDocuments();
    fetchDepartments();
  }, []);

  const fetchDocuments = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('documents')
      .select('*, owning_department(*)')
      .order('created_at', { ascending: false });
    setDocuments(data || []);
    setLoading(false);
  };

  const fetchDepartments = async () => {
    const { data } = await supabase.from('departments').select('*').order('name');
    setDepartments(data || []);
  };

  const filteredDocuments = documents.filter((doc) => {
    const matchesSearch =
      doc.document_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || doc.status === statusFilter;
    const matchesDepartment = !departmentFilter || doc.owning_department_id === departmentFilter;
    return matchesSearch && matchesStatus && matchesDepartment;
  });

  const handleOpenForm = (doc?: Document) => {
    if (doc) {
      setSelectedDocument(doc);
      setFormData({
        document_number: doc.document_number,
        name: doc.name,
        description: doc.description || '',
        version: doc.version,
        issue_date: doc.issue_date || '',
        status: doc.status,
        owning_department_id: doc.owning_department_id || '',
        file_url: doc.file_url || '',
        file_name: doc.file_name || '',
      });
    } else {
      setSelectedDocument(null);
      setFormData({
        document_number: '',
        name: '',
        description: '',
        version: '',
        issue_date: '',
        status: 'draft',
        owning_department_id: '',
        file_url: '',
        file_name: '',
      });
    }
    setFormError('');
    setIsFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    setFormLoading(true);

    try {
      if (selectedDocument) {
        const { error } = await supabase
          .from('documents')
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', selectedDocument.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from('documents').insert({
          ...formData,
          created_by: profile?.id || '',
        });
        if (error) throw error;
      }
      setIsFormOpen(false);
      await fetchDocuments();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'خطأ في الحفظ');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const { error } = await supabase.from('documents').delete().eq('id', id);
      if (error) throw error;
      await fetchDocuments();
      setConfirmDelete(null);
    } catch (err) {
      console.error('Delete error:', err);
    }
  };

  const handleRowClick = (doc: Document) => {
    setSelectedDocument(doc);
    setIsDetailOpen(true);
  };

  return (
    <div className="p-6 space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <h1 className="text-3xl font-bold text-white">إدارة المستندات</h1>
        {profile && canWrite(profile.role) && (
          <button
            onClick={() => handleOpenForm()}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-medium rounded-lg transition"
          >
            <Plus size={18} />
            إضافة مستند
          </button>
        )}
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
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as DocumentStatus | '')}
          className="px-4 py-2 bg-slate-800 border border-slate-700 rounded-lg text-white focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600"
        >
          <option value="">جميع الحالات</option>
          {Object.entries(DOCUMENT_STATUS_LABELS).map(([key, label]) => (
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
        ) : filteredDocuments.length === 0 ? (
          <div className="flex items-center justify-center h-64">
            <p className="text-slate-400">لا توجد مستندات</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-700/50 border-b border-slate-700">
                <tr>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">رقم المستند</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">الاسم</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">الإصدار</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">الحالة</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">تاريخ الإصدار</th>
                  <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">القسم</th>
                  {profile && canWrite(profile.role) && (
                    <th className="px-6 py-3 text-right text-sm font-semibold text-slate-300">الإجراءات</th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700">
                {filteredDocuments.map((doc) => (
                  <tr
                    key={doc.id}
                    onClick={() => handleRowClick(doc)}
                    className="hover:bg-slate-700/30 cursor-pointer transition"
                  >
                    <td className="px-6 py-4 text-sm text-blue-400 font-medium">{doc.document_number}</td>
                    <td className="px-6 py-4 text-sm text-white">{doc.name}</td>
                    <td className="px-6 py-4 text-sm text-slate-300">{doc.version}</td>
                    <td className="px-6 py-4 text-sm">
                      <StatusBadge status={doc.status as any} />
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {doc.issue_date
                        ? new Date(doc.issue_date).toLocaleDateString('ar-EG')
                        : '-'}
                    </td>
                    <td className="px-6 py-4 text-sm text-slate-300">
                      {doc.owning_department?.name || '-'}
                    </td>
                    {profile && canWrite(profile.role) && (
                      <td className="px-6 py-4 text-sm">
                        <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => handleOpenForm(doc)}
                            className="p-2 hover:bg-blue-600/20 text-blue-400 rounded transition"
                            title="تعديل"
                          >
                            <Edit2 size={16} />
                          </button>
                          <button
                            onClick={() => setConfirmDelete({ id: doc.id, name: doc.name })}
                            className="p-2 hover:bg-red-600/20 text-red-400 rounded transition"
                            title="حذف"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Document Detail Modal */}
      {selectedDocument && (
        <Modal
          isOpen={isDetailOpen}
          onClose={() => setIsDetailOpen(false)}
          title={selectedDocument.name}
        >
          <div className="space-y-4">
            <div>
              <label className="text-sm text-slate-400">رقم المستند</label>
              <p className="text-white">{selectedDocument.document_number}</p>
            </div>
            {selectedDocument.description && (
              <div>
                <label className="text-sm text-slate-400">الوصف</label>
                <p className="text-white">{selectedDocument.description}</p>
              </div>
            )}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm text-slate-400">الإصدار</label>
                <p className="text-white">{selectedDocument.version}</p>
              </div>
              <div>
                <label className="text-sm text-slate-400">الحالة</label>
                <div className="mt-1">
                  <StatusBadge status={selectedDocument.status as any} />
                </div>
              </div>
            </div>
            <div>
              <label className="text-sm text-slate-400">تاريخ الإصدار</label>
              <p className="text-white">
                {selectedDocument.issue_date
                  ? new Date(selectedDocument.issue_date).toLocaleDateString('ar-EG')
                  : '-'}
              </p>
            </div>
            <div>
              <label className="text-sm text-slate-400">القسم</label>
              <p className="text-white">{selectedDocument.owning_department?.name || '-'}</p>
            </div>
            {selectedDocument.file_name && (
              <div>
                <label className="text-sm text-slate-400">الملف</label>
                <p className="text-blue-400">{selectedDocument.file_name}</p>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Document Form Modal */}
      <Modal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        title={selectedDocument ? 'تعديل مستند' : 'إضافة مستند جديد'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-lg">
              <p className="text-sm text-red-400">{formError}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">رقم المستند</label>
            <input
              type="text"
              value={formData.document_number}
              onChange={(e) => setFormData({ ...formData, document_number: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">الاسم</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">الوصف</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">الإصدار</label>
              <input
                type="text"
                value={formData.version}
                onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">تاريخ الإصدار</label>
              <input
                type="date"
                value={formData.issue_date}
                onChange={(e) => setFormData({ ...formData, issue_date: e.target.value })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">الحالة</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as DocumentStatus })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              >
                {Object.entries(DOCUMENT_STATUS_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>{label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">القسم</label>
              <select
                value={formData.owning_department_id}
                onChange={(e) => setFormData({ ...formData, owning_department_id: e.target.value })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              >
                <option value="">اختر قسماً</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>{dept.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">اسم الملف</label>
            <input
              type="text"
              value={formData.file_name}
              onChange={(e) => setFormData({ ...formData, file_name: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              placeholder="مثال: document.pdf"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">رابط الملف</label>
            <input
              type="url"
              value={formData.file_url}
              onChange={(e) => setFormData({ ...formData, file_url: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              placeholder="https://..."
            />
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <button
              type="button"
              onClick={() => setIsFormOpen(false)}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={formLoading}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition"
            >
              {formLoading ? 'جاري الحفظ...' : 'حفظ'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={!!confirmDelete}
        title="حذف مستند"
        message={`هل أنت متأكد من حذف المستند "${confirmDelete?.name}"؟`}
        confirmLabel="حذف"
        cancelLabel="إلغاء"
        isDestructive
        onConfirm={() => confirmDelete && handleDelete(confirmDelete.id)}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
