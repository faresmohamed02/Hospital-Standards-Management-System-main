import { useState } from 'react';
import { Upload, Link as LinkIcon } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import Modal from './Modal';

interface EvidenceFormProps {
  isOpen: boolean;
  onClose: () => void;
  requirementId?: string;
  subRequirementId?: string;
  onSuccess?: () => void;
}

export default function EvidenceForm({
  isOpen,
  onClose,
  requirementId,
  subRequirementId,
  onSuccess,
}: EvidenceFormProps) {
  const { profile } = useAuth();
  const [mode, setMode] = useState<'file' | 'link'>('file');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    file_url: '',
    file_name: '',
    link_url: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!formData.title.trim()) {
      setError('العنوان مطلوب');
      return;
    }

    if (mode === 'file') {
      if (!formData.file_url || !formData.file_name) {
        setError('اسم الملف ورابط الملف مطلوبان');
        return;
      }
    } else {
      if (!formData.link_url) {
        setError('رابط الإنترنت مطلوب');
        return;
      }
    }

    setLoading(true);

    try {
      const insertData: any = {
        title: formData.title,
        description: formData.description || null,
        uploaded_by: profile?.id || '',
      };

      if (requirementId) {
        insertData.requirement_id = requirementId;
      }
      if (subRequirementId) {
        insertData.sub_requirement_id = subRequirementId;
      }

      if (mode === 'file') {
        insertData.file_url = formData.file_url;
        insertData.file_name = formData.file_name;
      } else {
        insertData.link_url = formData.link_url;
      }

      const { error: insertError } = await supabase.from('evidence').insert([insertData]);

      if (insertError) throw insertError;

      setFormData({
        title: '',
        description: '',
        file_url: '',
        file_name: '',
        link_url: '',
      });
      setMode('file');
      onClose();
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'خطأ في الإضافة');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="إضافة دليل"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 bg-red-600/10 border border-red-600/20 rounded-lg">
            <p className="text-sm text-red-400">{error}</p>
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">العنوان</label>
          <input
            type="text"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-slate-300 mb-1">الوصف</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600 resize-none"
            rows={3}
          />
        </div>

        {/* Mode Selector */}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setMode('file')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition ${
              mode === 'file'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            <Upload size={18} />
            ملف
          </button>
          <button
            type="button"
            onClick={() => setMode('link')}
            className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition ${
              mode === 'link'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
            }`}
          >
            <LinkIcon size={18} />
            رابط
          </button>
        </div>

        {/* File Mode */}
        {mode === 'file' && (
          <>
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-1">اسم الملف</label>
              <input
                type="text"
                value={formData.file_name}
                onChange={(e) => setFormData({ ...formData, file_name: e.target.value })}
                className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
                placeholder="مثال: document.pdf"
                required={mode === 'file'}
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
                required={mode === 'file'}
              />
            </div>
          </>
        )}

        {/* Link Mode */}
        {mode === 'link' && (
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-1">رابط الإنترنت</label>
            <input
              type="url"
              value={formData.link_url}
              onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
              className="w-full px-4 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white focus:outline-none focus:border-blue-600"
              placeholder="https://..."
              required={mode === 'link'}
            />
          </div>
        )}

        <div className="flex gap-3 justify-end pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition"
          >
            إلغاء
          </button>
          <button
            type="submit"
            disabled={loading}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-600/50 text-white rounded-lg transition"
          >
            {loading ? 'جاري الإضافة...' : 'إضافة'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
