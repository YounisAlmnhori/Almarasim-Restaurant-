import { useState } from 'react';
import {
  MessageCircle,
  Save,
  CheckCircle2,
  AlertTriangle,
  ExternalLink,
  MapPin,
  Edit3,
} from 'lucide-react';
import type { AdminBranch, Language } from '../../lib/types.ts';
import { t } from '../../lib/i18n.ts';
import { authFetch } from '../../lib/firebase.ts';

interface AdminWhatsAppTabProps {
  lang: Language;
  branches: AdminBranch[];
  onReload: () => Promise<void>;
}

export function AdminWhatsAppTab({
  lang,
  branches,
  onReload,
}: AdminWhatsAppTabProps) {
  const [editingWaId, setEditingWaId] = useState<number | null>(null);
  const [waInput, setWaInput] = useState('');
  const [waEnabled, setWaEnabled] = useState<Record<number, boolean>>(() => {
    const map: Record<number, boolean> = {};
    for (const b of branches) map[b.id] = b.whatsappEnabled;
    return map;
  });

  const [editingBranchId, setEditingBranchId] = useState<number | null>(null);
  const [branchForm, setBranchForm] = useState<Partial<AdminBranch>>({});
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [testLink, setTestLink] = useState<{ branchId: number; url: string } | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const handleSaveWhatsApp = async (branch: AdminBranch, toggleEnabled?: boolean) => {
    setStatusMsg(null);
    setBusyId(branch.id);
    const isEditingThis = editingWaId === branch.id;
    const payloadNumber = isEditingThis ? waInput.trim() : '__KEEP__';
    const nextEnabled =
      typeof toggleEnabled === 'boolean'
        ? toggleEnabled
        : (waEnabled[branch.id] ?? branch.whatsappEnabled);

    try {
      const res = await authFetch(`/api/admin/branches/${branch.id}/whatsapp`, {
        method: 'PUT',
        body: JSON.stringify({
          whatsappNumber: payloadNumber,
          isEnabled: nextEnabled,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: 'err',
          text: data.error || t(lang, 'تعذر حفظ رقم واتساب.', 'Failed to save WhatsApp number.'),
        });
        return;
      }
      setEditingWaId(null);
      setWaInput('');
      setWaEnabled((prev) => ({ ...prev, [branch.id]: data.whatsapp.whatsappEnabled }));
      setStatusMsg({
        type: 'ok',
        text: t(
          lang,
          `تم تحديث إعدادات واتساب (${branch.nameAr}) بنجاح.`,
          `WhatsApp settings saved for ${branch.nameEn}.`,
        ),
      });
      await onReload();
    } catch {
      setStatusMsg({
        type: 'err',
        text: t(lang, 'حدث خطأ في الاتصال بالخادم.', 'Network error.'),
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleTestWhatsApp = async (branch: AdminBranch) => {
    setStatusMsg(null);
    setBusyId(branch.id);
    try {
      const res = await authFetch(`/api/admin/branches/${branch.id}/whatsapp/test`, {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({
          type: 'err',
          text: data.error || t(lang, 'تعذر اختبار الرقم.', 'Could not test number.'),
        });
        return;
      }
      setTestLink({ branchId: branch.id, url: data.testUrl });
      setStatusMsg({
        type: 'ok',
        text: t(
          lang,
          `تم تجهيز رسالة اختبار لفرع (${branch.nameAr}). اضغط على رابط الفتح أدناه للتحقق من واتساب.`,
          `Test link generated for ${branch.nameEn}. Click below to verify on WhatsApp.`,
        ),
      });
      await onReload();
    } catch {
      setStatusMsg({
        type: 'err',
        text: t(lang, 'تعذر تجهيز رابط الاختبار.', 'Failed to generate test link.'),
      });
    } finally {
      setBusyId(null);
    }
  };

  const startEditBranch = (branch: AdminBranch) => {
    setEditingBranchId(branch.id);
    setBranchForm({
      nameAr: branch.nameAr,
      nameEn: branch.nameEn,
      addressAr: branch.addressAr,
      addressEn: branch.addressEn,
      phone: branch.phone,
      mapsUrl: branch.mapsUrl,
      openingHoursAr: branch.openingHoursAr,
      openingHoursEn: branch.openingHoursEn,
      isAcceptingOrders: branch.isAcceptingOrders,
    });
  };

  const saveBranchInfo = async (branchId: number) => {
    setStatusMsg(null);
    setBusyId(branchId);
    try {
      const res = await authFetch(`/api/admin/branches/${branchId}`, {
        method: 'PUT',
        body: JSON.stringify(branchForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg({ type: 'err', text: data.error || 'Failed to update branch.' });
        return;
      }
      setEditingBranchId(null);
      setStatusMsg({
        type: 'ok',
        text: t(lang, 'تم حفظ بيانات الفرع بنجاح.', 'Branch details updated.'),
      });
      await onReload();
    } catch {
      setStatusMsg({ type: 'err', text: t(lang, 'حدث خطأ في الاتصال.', 'Network error.') });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
          {t(lang, 'إعدادات الفروع وواتساب', 'Branch & WhatsApp Settings')}
        </h2>
        <p className="text-sm text-[#6E4F3D]">
          {t(
            lang,
            'أضف أو عدّل رقم واتساب كل فرع بصيغة دولية (مثال: 967XXXXXXXXX). تنعكس التغييرات فورًا على توجيه جميع الطلبات الجديدة دون أي تعديل في الكود.',
            'Configure each branch WhatsApp number in international format (e.g. 967XXXXXXXXX). Changes immediately govern routing for all new orders.',
          )}
        </p>
      </div>

      {statusMsg && (
        <div
          className={`p-4 rounded-xl text-sm border ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-rose-50 border-rose-300 text-rose-900'
          }`}
        >
          {statusMsg.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {branches.map((branch) => {
          const isEditingWa = editingWaId === branch.id;
          const isEditingInfo = editingBranchId === branch.id;
          const configured = branch.whatsappConfigured;
          const enabled = branch.whatsappEnabled;

          return (
            <section
              key={branch.id}
              className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-5"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 border-b border-[#E5DAC8] pb-4">
                <div>
                  <h3 className="font-display text-xl font-bold text-[#3F2312]">
                    {t(lang, branch.nameAr, branch.nameEn)}
                  </h3>
                  <p className="text-xs text-[#6E4F3D] mt-0.5 flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#9E7405]" />
                    <span>{t(lang, branch.addressAr, branch.addressEn)}</span>
                  </p>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-lg border whitespace-nowrap ${
                    configured && enabled
                      ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                      : configured && !enabled
                        ? 'bg-amber-50 text-amber-900 border-amber-300'
                        : 'bg-rose-50 text-rose-900 border-rose-300'
                  }`}
                >
                  {configured && enabled ? (
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5" />
                  )}
                  <span>
                    {configured && enabled
                      ? t(lang, 'مضبوط ونشط', 'Configured & Active')
                      : configured && !enabled
                        ? t(lang, 'معطّل مؤقتًا', 'Paused')
                        : t(lang, 'غير مضبوط', 'Not Configured')}
                  </span>
                </span>
              </div>

              {/* WhatsApp Section */}
              <div className="bg-[#FAF7F2] border border-[#E5DAC8] rounded-xl p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#3F2312]">
                    <MessageCircle className="w-4 h-4 text-[#9E7405]" />
                    <span>{t(lang, 'رقم واتساب الفرع', 'Branch WhatsApp Number')}</span>
                  </div>
                  <span className="text-xs text-[#6E4F3D] font-mono tabular-nums" dir="ltr">
                    {branch.whatsappNumberMasked || t(lang, 'لم يتم الإعداد', 'Not set')}
                  </span>
                </div>

                {isEditingWa ? (
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs text-[#6E4F3D] mb-1">
                        {t(
                          lang,
                          'أدخل الرقم بالصيغة الدولية (مثال تنسيقي: 967XXXXXXXXX) أو اتركه فارغًا لمسحه',
                          'Enter international digits (e.g. 967XXXXXXXXX) or leave blank to clear',
                        )}
                      </label>
                      <input
                        type="text"
                        value={waInput}
                        onChange={(e) => setWaInput(e.target.value)}
                        placeholder="967XXXXXXXXX"
                        dir="ltr"
                        className="w-full px-3.5 py-2.5 bg-white border border-[#E5DAC8] rounded-lg text-sm font-mono focus:outline-none focus:border-[#EBB827]"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-[#3F2312] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={waEnabled[branch.id] ?? true}
                        onChange={(e) =>
                          setWaEnabled((prev) => ({
                            ...prev,
                            [branch.id]: e.target.checked,
                          }))
                        }
                        className="accent-[#3F2312]"
                      />
                      <span>
                        {t(lang, 'تفعيل توجيه الطلبات إلى هذا الرقم', 'Enable order routing to this number')}
                      </span>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busyId === branch.id}
                        onClick={() => handleSaveWhatsApp(branch)}
                        className="px-4 py-2 bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5 text-[#EBB827]" />
                        <span>{t(lang, 'حفظ الرقم', 'Save Number')}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingWaId(null);
                          setWaInput('');
                        }}
                        className="px-4 py-2 border border-[#E5DAC8] bg-white text-[#3F2312] text-xs font-medium rounded-lg cursor-pointer"
                      >
                        {t(lang, 'إلغاء', 'Cancel')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWaId(branch.id);
                        setWaInput('');
                        setWaEnabled((prev) => ({ ...prev, [branch.id]: true }));
                      }}
                      className="px-3.5 py-2 bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#EBB827]" />
                      <span>
                        {configured
                          ? t(lang, 'تعديل الرقم', 'Edit Number')
                          : t(lang, 'إضافة رقم واتساب', 'Add Number')}
                      </span>
                    </button>

                    {configured && (
                      <>
                        <button
                          type="button"
                          disabled={busyId === branch.id}
                          onClick={() => handleTestWhatsApp(branch)}
                          className="px-3.5 py-2 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] text-xs font-bold rounded-lg cursor-pointer"
                        >
                          {t(lang, 'اختبار الرقم', 'Test Number')}
                        </button>
                        <button
                          type="button"
                          disabled={busyId === branch.id}
                          onClick={() => handleSaveWhatsApp(branch, !enabled)}
                          className="px-3.5 py-2 border border-[#E5DAC8] bg-white hover:bg-[#F3EDE2] text-[#3F2312] text-xs font-medium rounded-lg cursor-pointer"
                        >
                          {enabled
                            ? t(lang, 'تعطيل مؤقت', 'Pause Routing')
                            : t(lang, 'إعادة التفعيل', 'Resume Routing')}
                        </button>
                      </>
                    )}
                  </div>
                )}

                {testLink?.branchId === branch.id && (
                  <a
                    href={testLink.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#9E7405] hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t(lang, 'فتح رسالة الاختبار في WhatsApp', 'Open WhatsApp Test Message')}</span>
                  </a>
                )}

                {branch.whatsappLastTestedAt && (
                  <p className="text-[11px] text-[#6E4F3D] tabular-nums">
                    {t(lang, 'آخر اختبار:', 'Last tested:')}{' '}
                    {new Date(branch.whatsappLastTestedAt).toLocaleString(
                      lang === 'ar' ? 'ar-YE' : 'en-US',
                    )}
                  </p>
                )}
              </div>

              {/* Branch Details Edit */}
              {isEditingInfo ? (
                <div className="space-y-3 pt-2 border-t border-[#E5DAC8]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={branchForm.nameAr || ''}
                      onChange={(e) => setBranchForm((p) => ({ ...p, nameAr: e.target.value }))}
                      placeholder="اسم الفرع بالعربية"
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={branchForm.nameEn || ''}
                      onChange={(e) => setBranchForm((p) => ({ ...p, nameEn: e.target.value }))}
                      placeholder="Branch Name (EN)"
                      dir="ltr"
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={branchForm.addressAr || ''}
                      onChange={(e) => setBranchForm((p) => ({ ...p, addressAr: e.target.value }))}
                      placeholder="العنوان بالعربية"
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={branchForm.addressEn || ''}
                      onChange={(e) => setBranchForm((p) => ({ ...p, addressEn: e.target.value }))}
                      placeholder="Address (EN)"
                      dir="ltr"
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={branchForm.phone || ''}
                      onChange={(e) => setBranchForm((p) => ({ ...p, phone: e.target.value }))}
                      placeholder={t(lang, 'هاتف الفرع', 'Branch phone')}
                      dir="ltr"
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs"
                    />
                    <input
                      type="url"
                      value={branchForm.mapsUrl || ''}
                      onChange={(e) => setBranchForm((p) => ({ ...p, mapsUrl: e.target.value }))}
                      placeholder="Google Maps URL"
                      dir="ltr"
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={branchForm.openingHoursAr || ''}
                      onChange={(e) =>
                        setBranchForm((p) => ({ ...p, openingHoursAr: e.target.value }))
                      }
                      placeholder="ساعات العمل بالعربية"
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs"
                    />
                    <input
                      type="text"
                      value={branchForm.openingHoursEn || ''}
                      onChange={(e) =>
                        setBranchForm((p) => ({ ...p, openingHoursEn: e.target.value }))
                      }
                      placeholder="Opening Hours (EN)"
                      dir="ltr"
                      className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-[#3F2312] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(branchForm.isAcceptingOrders)}
                      onChange={(e) =>
                        setBranchForm((p) => ({ ...p, isAcceptingOrders: e.target.checked }))
                      }
                      className="accent-[#3F2312]"
                    />
                    <span>{t(lang, 'الفرع يستقبل الطلبات حاليًا', 'Accepting orders')}</span>
                  </label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => saveBranchInfo(branch.id)}
                      className="px-4 py-2 bg-[#3F2312] text-[#FAF7F2] text-xs font-semibold rounded-lg cursor-pointer"
                    >
                      {t(lang, 'حفظ بيانات الفرع', 'Save Branch Details')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingBranchId(null)}
                      className="px-4 py-2 border border-[#E5DAC8] text-[#3F2312] text-xs rounded-lg cursor-pointer"
                    >
                      {t(lang, 'إلغاء', 'Cancel')}
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between pt-2 border-t border-[#E5DAC8] text-xs text-[#6E4F3D]">
                  <span>
                    {branch.isAcceptingOrders
                      ? t(lang, 'حالة الفرع: مفتوح للطلبات', 'Branch Status: Open')
                      : t(lang, 'حالة الفرع: مغلق مؤقتًا', 'Branch Status: Closed')}
                  </span>
                  <button
                    type="button"
                    onClick={() => startEditBranch(branch)}
                    className="text-[#9E7405] font-semibold hover:underline cursor-pointer"
                  >
                    {t(lang, 'تعديل بيانات الفرع والخريطة', 'Edit Branch Info')}
                  </button>
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
