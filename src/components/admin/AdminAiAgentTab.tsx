import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Send, Bot, CheckCircle2, Upload, Loader2, Sparkles } from 'lucide-react';
import type { AiProposedAction, Language } from '../../lib/types.ts';
import { t } from '../../lib/i18n.ts';
import { authFetch } from '../../lib/firebase.ts';

interface ChatTurn {
  role: 'admin' | 'assistant';
  text: string;
  actions?: AiProposedAction[];
}

export function AdminAiAgentTab({
  lang,
  onReload,
}: {
  lang: Language;
  onReload: () => Promise<void>;
}) {
  const [prompt, setPrompt] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      role: 'assistant',
      text: t(
        lang,
        'مرحبًا! أنا مساعد إدارة المحتوى والوكيل الذكي لمنصة المراسيم. يمكنك أن تطلب مني: اقتراح أوصاف احترافية للأصناف، كشف الأصناف المكررة، اقتراح تصنيفات، أو تعديل نصوص الواجهة. لن يتم تنفيذ أي تعديل في قاعدة البيانات إلا بعد موافقتك الصريحة.',
        'Welcome! I am the Al Marasim AI Menu Assistant. Ask me to write dish descriptions, detect duplicates, propose categories, or update site copy. Every database action requires your explicit confirmation.',
      ),
    },
  ]);
  const [executedIds, setExecutedIds] = useState<Record<string, boolean>>({});
  const [analyzing, setAnalyzing] = useState(false);
  const [extractedItems, setExtractedItems] = useState<
    Array<{
      nameAr: string;
      nameEn: string;
      suggestedCategoryAr: string;
      mealTimes: string;
      priceYer: number;
      needsReview: boolean;
    }>
  >([]);

  const handleSend = async (e: FormEvent) => {
    e.preventDefault();
    const text = prompt.trim();
    if (!text) return;
    setError('');
    setTurns((prev) => [...prev, { role: 'admin', text }]);
    setPrompt('');
    setBusy(true);
    try {
      const res = await authFetch('/api/admin/ai/chat', {
        method: 'POST',
        body: JSON.stringify({ prompt: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t(lang, 'تعذر تشغيل المساعد الذكي.', 'AI request failed.'));
        return;
      }
      setTurns((prev) => [
        ...prev,
        {
          role: 'assistant',
          text: data.replyAr,
          actions: data.proposedActions || [],
        },
      ]);
    } catch {
      setError(t(lang, 'حدث خطأ في الاتصال بالخادم.', 'Network error.'));
    } finally {
      setBusy(false);
    }
  };

  const confirmAction = async (action: AiProposedAction) => {
    setError('');
    try {
      const res = await authFetch('/api/admin/ai/execute', {
        method: 'POST',
        body: JSON.stringify({ type: action.type, payload: action.payload }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Failed to apply action.');
        return;
      }
      setExecutedIds((prev) => ({ ...prev, [action.id]: true }));
      await onReload();
    } catch {
      setError(t(lang, 'تعذر تنفيذ الإجراء.', 'Execution error.'));
    }
  };

  const handleAnalyzePhoto = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setAnalyzing(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await authFetch('/api/admin/ai/analyze-image', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Image analysis failed.');
      } else {
        setExtractedItems(data.items || []);
      }
    } catch {
      setError(t(lang, 'تعذر تحليل الصورة.', 'Network error.'));
    } finally {
      setAnalyzing(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
          {t(lang, 'الوكيل الذكي ومحلل صور المنيو', 'AI Control Agent & Menu Analyzer')}
        </h2>
        <p className="text-sm text-[#6E4F3D]">
          {t(
            lang,
            'متصل فعليًا بنموذج Gemini على الخادم لتنظيم المنيو واقتراح الأوصاف وتحليل صور القوائم المطبوعة. يتطلب تأكيدًا صريحًا قبل أي تعديل في قاعدة البيانات ولا يعدل ملفات الكود أو GitHub.',
            'Connected server-side to Gemini for menu organization, copywriting, and menu photo extraction. Requires explicit confirmation before modifying database records (does not edit source files or GitHub).',
          )}
        </p>
      </div>

      {error && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chat Panel */}
        <div className="lg:col-span-7 bg-white border border-[#E5DAC8] rounded-2xl flex flex-col h-[520px]">
          <div className="px-5 py-3.5 border-b border-[#E5DAC8] flex items-center gap-2 text-sm font-bold text-[#3F2312]">
            <Bot className="w-4 h-4 text-[#9E7405]" />
            <span>{t(lang, 'محادثة المساعد الإداري', 'Admin Assistant Chat')}</span>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {turns.map((turn, idx) => (
              <div
                key={idx}
                className={`space-y-2 ${turn.role === 'admin' ? 'text-end' : 'text-start'}`}
              >
                <div
                  className={`inline-block max-w-[90%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    turn.role === 'admin'
                      ? 'bg-[#3F2312] text-[#FAF7F2]'
                      : 'bg-[#FAF7F2] border border-[#E5DAC8] text-[#24140B]'
                  }`}
                >
                  {turn.text}
                </div>

                {turn.actions && turn.actions.length > 0 && (
                  <div className="space-y-2 pt-1 max-w-[90%]">
                    {turn.actions.map((action) => {
                      const done = Boolean(executedIds[action.id]);
                      return (
                        <div
                          key={action.id}
                          className="p-3 bg-white border border-[#EBB827] rounded-xl flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="text-start">
                            <div className="font-bold text-[#3F2312]">{action.summaryAr}</div>
                            <div className="text-[#6E4F3D]">{action.type}</div>
                          </div>
                          {done ? (
                            <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold shrink-0">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>{t(lang, 'تم التنفيذ', 'Applied')}</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => confirmAction(action)}
                              className="px-3 py-1.5 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold rounded-lg cursor-pointer shrink-0"
                            >
                              {t(lang, 'تأكيد وتنفيذ', 'Confirm')}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
            {busy && (
              <div className="flex items-center gap-2 text-xs text-[#6E4F3D]">
                <Loader2 className="w-4 h-4 animate-spin text-[#9E7405]" />
                <span>{t(lang, 'جارٍ التحليل...', 'Analyzing...')}</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="p-4 border-t border-[#E5DAC8] flex gap-2">
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={t(
                lang,
                'مثال: راجع المنيو واكتشف التكرارات، أو اقترح وصفًا لكنافة ساخنة...',
                'e.g., Check menu duplicates or suggest a description...',
              )}
              className="flex-1 px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
            />
            <button
              type="submit"
              disabled={busy}
              className="px-4 py-2.5 bg-[#3F2312] text-[#EBB827] rounded-lg cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Multimodal Menu Photo Analyzer */}
        <div className="lg:col-span-5 bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#3F2312]">
            <Sparkles className="w-4 h-4 text-[#9E7405]" />
            <span>{t(lang, 'تحليل صورة منيو جديدة', 'Analyze New Menu Photo')}</span>
          </div>
          <p className="text-xs text-[#6E4F3D] leading-relaxed">
            {t(
              lang,
              'ارفع أي صورة إضافية لقائمة الطعام ليستخرج النظام الأصناف الظاهرة ويقترح تصنيفها دون اختراع أسعار غير ظاهرة.',
              'Upload another menu photo to extract visible items without inventing missing prices.',
            )}
          </p>
          <label className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-xs font-semibold rounded-lg cursor-pointer">
            {analyzing ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#EBB827]" />
            ) : (
              <Upload className="w-4 h-4 text-[#EBB827]" />
            )}
            <span>
              {analyzing
                ? t(lang, 'جارٍ قراءة الصورة...', 'Reading photo...')
                : t(lang, 'اختر صورة المنيو للتحليل', 'Choose Menu Photo')}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAnalyzePhoto}
              className="hidden"
              disabled={analyzing}
            />
          </label>

          {extractedItems.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-[#E5DAC8] max-h-72 overflow-y-auto">
              <div className="text-xs font-bold text-[#3F2312]">
                {t(lang, 'الأصناف المستخرجة:', 'Extracted Items:')} ({extractedItems.length})
              </div>
              {extractedItems.map((it, idx) => (
                <div key={idx} className="p-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs">
                  <div className="font-semibold text-[#3F2312]">{it.nameAr}</div>
                  <div className="text-[#6E4F3D]">
                    {it.nameEn} · {it.suggestedCategoryAr}
                    {it.needsReview && ` · ${t(lang, 'يحتاج مراجعة', 'Review')}`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
