import { useState, useEffect } from 'react';
import Modal from './Modal';
import { supabase } from '../lib/supabase';
import { STATUS_LABELS, PRIORITY_LABELS, type Standard, type Department, type Profile } from '../types';
import type { Priority, Status } from '../types';

interface StandardFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  standard?: Standard | null;
}

export default function StandardForm({ isOpen, onClose, onSave, standard }: StandardFormProps) {
  const [loading, setLoading] = useState(false);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [formData, setFormData] = useState({
    standard_number: '',
    name: '',
    description: '',
    owning_department_id: '',
    status: 'not_started' as Status,
    priority: 'medium' as Priority,
    responsible_user_id: '',
    alternate_user_id: '',
    start_date: '',
    due_date: '',
    notes: '',
  });

  useEffect(() => {
    if (standard) {
      setFormData({
        standard_number: standard.standard_number,
        name: standard.name,
        description: standard.description || '',
        owning_department_id: standard.owning_department_id || '',
        status: standard.status,
        priority: standard.priority,
        responsible_user_id: standard.responsible_user_id || '',
        alternate_user_id: standard.alternate_user_id || '',
        start_date: standard.start_date || '',
        due_date: standard.due_date || '',
        notes: standard.notes || '',
      });
    } else {
      setFormData({
        standard_number: '',
        name: '',
        description: '',
        owning_department_id: '',
        status: 'not_started',
        priority: 'medium',
        responsible_user_id: '',
        alternate_user_id: '',
        start_date: '',
        due_date: '',
        notes: '',
      });
    }
  }, [standard, isOpen]);

  useEffect(() => {
    const fetchData = async () => {
      const [deptRes, profileRes] = await Promise.all([
        supabase.from('departments').select('*'),
        supabase.from('profiles').select('*'),
      ]);
      if (deptRes.data) setDepartments(deptRes.data);
      if (profileRes.data) setProfiles(profileRes.data);
    };
    if (isOpen) {
      fetchData();
    }
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const { start_date, due_date, ...rest } = formData;
      const payload = {
        ...rest,
        completion_percentage: 0,
        ...(start_date && { start_date }),
        ...(due_date && { due_date }),
      };

      if (standard) {
        // Update
        const { error } = await supabase
          .from('standards')
          .update(payload)
          .eq('id', standard.id);
        if (error) throw error;
      } else {
        // Create
        const { data, error } = await supabase
          .from('standards')
          .insert([payload])
          .select('*')
          .single();
        if (error) throw error;
        if (data) onSave(data);
      }

      onClose();
    } catch (error) {
      console.error('Error saving standard:', error);
      alert('خطأ في حفظ المعيار');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={standard ? 'تعديل المعيار' : 'إضافة معيار جديد'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Standard Number */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            رقم المعيار *
          </label>
          <input
            type="text"
            value={formData.standard_number}
            onChange={(e) => setFormData({ ...formData, standard_number: e.target.value })}
            required
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
            placeholder="مثال: STD-001"
          />
        </div>

        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            اسم المعيار *
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
            placeholder="أدخل اسم المعيار"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            الوصف
          </label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 resize-none"
            placeholder="أدخل وصف المعيار"
          />
        </div>

        {/* Department */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            القسم المسؤول
          </label>
          <select
            value={formData.owning_department_id}
            onChange={(e) => setFormData({ ...formData, owning_department_id: e.target.value })}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          >
            <option value="">اختر القسم</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>
                {dept.name}
              </option>
            ))}
          </select>
        </div>

        {/* Status & Priority */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              الحالة *
            </label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value as Status })}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              {Object.entries(STATUS_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              الأولوية *
            </label>
            <select
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: e.target.value as Priority })}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              {Object.entries(PRIORITY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Responsible & Alternate Users */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              المسؤول
            </label>
            <select
              value={formData.responsible_user_id}
              onChange={(e) => setFormData({ ...formData, responsible_user_id: e.target.value })}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="">اختر المسؤول</option>
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.full_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              مسؤول بديل
            </label>
            <select
              value={formData.alternate_user_id}
              onChange={(e) => setFormData({ ...formData, alternate_user_id: e.target.value })}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="">اختر مسؤول بديل</option>
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.full_name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Dates */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              تاريخ البداية
            </label>
            <input
              type="date"
              value={formData.start_date}
              onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">
              تاريخ الاستحقاق
            </label>
            <input
              type="date"
              value={formData.due_date}
              onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
              className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            ملاحظات
          </label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={2}
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 resize-none"
            placeholder="أدخل أي ملاحظات إضافية"
          />
        </div>

        {/* Actions */}
        <div className="flex gap-3 justify-end pt-4 border-t border-slate-700">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-slate-700 text-white hover:bg-slate-600 transition-colors"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 rounded-lg bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'جاري الحفظ...' : 'حفظ'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
