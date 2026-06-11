import { useState, useEffect } from 'react';
import Modal from './Modal';
import { supabase } from '../lib/supabase';
import { STATUS_LABELS, type Profile } from '../types';
import type { Status } from '../types';

interface HierarchyFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
  level: 'chapter' | 'section' | 'requirement' | 'sub_requirement';
  parentId: string;
}

const levelConfig = {
  chapter: {
    tableName: 'chapters',
    parentField: 'standard_id',
    numberField: 'chapter_number',
    title: 'إضافة فصل جديد',
    numberLabel: 'رقم الفصل',
    numberPlaceholder: 'مثال: 1',
  },
  section: {
    tableName: 'sections',
    parentField: 'chapter_id',
    numberField: 'section_number',
    title: 'إضافة قسم جديد',
    numberLabel: 'رقم القسم',
    numberPlaceholder: 'مثال: 1.1',
  },
  requirement: {
    tableName: 'requirements',
    parentField: 'section_id',
    numberField: 'requirement_number',
    title: 'إضافة متطلب جديد',
    numberLabel: 'رقم المتطلب',
    numberPlaceholder: 'مثال: 1.1.1',
  },
  sub_requirement: {
    tableName: 'sub_requirements',
    parentField: 'requirement_id',
    numberField: 'sub_requirement_number',
    title: 'إضافة متطلب فرعي جديد',
    numberLabel: 'رقم المتطلب الفرعي',
    numberPlaceholder: 'مثال: 1.1.1.1',
  },
};

export default function HierarchyForm({ isOpen, onClose, onSave, level, parentId }: HierarchyFormProps) {
  const [loading, setLoading] = useState(false);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [formData, setFormData] = useState({
    number: '',
    name: '',
    description: '',
    status: 'not_started' as Status,
    responsible_user_id: '',
    due_date: '',
  });

  const config = levelConfig[level];
  const isRequirementLevel = ['requirement', 'sub_requirement'].includes(level);

  useEffect(() => {
    setFormData({
      number: '',
      name: '',
      description: '',
      status: 'not_started',
      responsible_user_id: '',
      due_date: '',
    });
  }, [isOpen]);

  useEffect(() => {
    if (isRequirementLevel && isOpen) {
      supabase
        .from('profiles')
        .select('*')
        .then(({ data }) => {
          if (data) setProfiles(data);
        });
    }
  }, [isOpen, isRequirementLevel]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const payload: any = {
        [config.parentField]: parentId,
        [config.numberField]: formData.number,
        name: formData.name,
        description: formData.description,
        sort_order: 0,
      };

      if (isRequirementLevel) {
        payload.status = formData.status;
        payload.completion_percentage = 0;
        if (formData.responsible_user_id) {
          payload.responsible_user_id = formData.responsible_user_id;
        }
        if (formData.due_date) {
          payload.due_date = formData.due_date;
        }
      }

      const { error } = await supabase
        .from(config.tableName)
        .insert([payload]);

      if (error) throw error;
      onSave();
      onClose();
    } catch (error) {
      console.error('Error saving hierarchy item:', error);
      alert('خطأ في حفظ البيان');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={config.title}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Number */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            {config.numberLabel} *
          </label>
          <input
            type="text"
            value={formData.number}
            onChange={(e) => setFormData({ ...formData, number: e.target.value })}
            required
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
            placeholder={config.numberPlaceholder}
          />
        </div>

        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">
            الاسم *
          </label>
          <input
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            required
            className="w-full px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:outline-none focus:border-blue-500"
            placeholder="أدخل الاسم"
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
            placeholder="أدخل الوصف"
          />
        </div>

        {/* Requirement-specific fields */}
        {isRequirementLevel && (
          <>
            {/* Status */}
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

            {/* Responsible User */}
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

            {/* Due Date */}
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
          </>
        )}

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
