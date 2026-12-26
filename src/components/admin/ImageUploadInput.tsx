import { useState, type ChangeEvent } from 'react';
import { Upload, Loader2 } from 'lucide-react';
import type { Language } from '../../lib/types.ts';
import { t } from '../../lib/i18n.ts';
import { authFetch } from '../../lib/firebase.ts';
import { SmartImage } from '../ui/SmartImage.tsx';

interface ImageUploadInputProps {
  lang: Language;
  value: string;
  onChange: (url: string) => void;
  label?: string;
}

export function ImageUploadInput({
  lang,
  value,
  onChange,
  label,
}: ImageUploadInputProps) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await authFetch('/api/admin/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t(lang, 'تعذر رفع الصورة.', 'Upload failed.'));
      } else {
        onChange(data.url);
      }
    } catch {
      setError(t(lang, 'حدث خطأ أثناء رفع الصورة.', 'Network upload error.'));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      {label && (
        <label className="block text-xs font-semibold text-[#3F2312]">{label}</label>
      )}
      <div className="flex items-start gap-3">
        <div className="w-20 h-20 rounded-lg overflow-hidden border border-[#E5DAC8] bg-[#F3EDE2] shrink-0">
          <SmartImage
            src={value}
            alt="Preview"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="flex-1 space-y-2">
          <label className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] text-xs font-semibold rounded-lg cursor-pointer transition-colors">
            {uploading ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-[#EBB827]" />
            ) : (
              <Upload className="w-3.5 h-3.5 text-[#EBB827]" />
            )}
            <span>
              {uploading
                ? t(lang, 'جارٍ الرفع إلى قاعدة البيانات...', 'Uploading...')
                : t(lang, 'رفع صورة دائمة', 'Upload Persistent Image')}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFile}
              className="hidden"
              disabled={uploading}
            />
          </label>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={t(lang, 'أو أدخل رابط الصورة...', 'Or paste image URL...')}
            dir="ltr"
            className="w-full px-3 py-1.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs focus:outline-none focus:border-[#EBB827]"
          />
          {error && <p className="text-xs text-rose-700">{error}</p>}
        </div>
      </div>
    </div>
  );
}
