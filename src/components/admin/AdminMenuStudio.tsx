import { useMemo, useState, type ChangeEvent } from 'react';
import { Download, Upload, Save, CheckCircle2, AlertTriangle, Search } from 'lucide-react';
import type { CategoryItem, Language, ProductItem } from '../../lib/types.ts';
import { t } from '../../lib/i18n.ts';
import { authFetch } from '../../lib/firebase.ts';

function getMissingFields(p: ProductItem, catMap: Map<number, CategoryItem>, lang: Language): string[] {
  const missing: string[] = [];
  if (!p.imageUrl?.trim()) missing.push(t(lang, 'صورة مستقلة', 'Photo'));
  if (!p.descriptionAr?.trim() || !p.descriptionEn?.trim()) {
    missing.push(t(lang, 'وصف مكتمل', 'Description'));
  }
  if (!catMap.has(p.categoryId)) missing.push(t(lang, 'تصنيف', 'Category'));
  if (!(p.priceYer > 0 && p.priceConfirmed)) {
    missing.push(t(lang, 'سعر رسمي معتمد', 'Approved price'));
  }
  if (p.needsReview) missing.push(t(lang, 'مراجعة الإدارة', 'Review'));
  return missing;
}

export function AdminMenuStudio({
  lang,
  products,
  categories,
  onReload,
}: {
  lang: Language;
  products: ProductItem[];
  categories: CategoryItem[];
  onReload: () => Promise<void>;
}) {
  const [sourceFilter, setSourceFilter] = useState<
    | 'all'
    | 'incomplete'
    | 'no_image'
    | 'no_desc'
    | 'no_translation'
    | 'unpriced'
    | 'no_cat'
    | 'review'
    | 'user_menu_photo'
    | 'web_research'
  >('incomplete');
  const [mealFilter, setMealFilter] = useState<'all' | 'breakfast' | 'lunch' | 'dinner'>('all');
  const [search, setSearch] = useState('');
  const [edits, setEdits] = useState<
    Record<
      number,
      { priceYer: number; suggestedPriceYer: number; priceConfirmed: boolean; isVisible: boolean }
    >
  >({});
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories]);

  const completeness = useMemo(() => {
    const total = products.length || 1;
    let withName = 0;
    let withDesc = 0;
    let withImage = 0;
    let withCategory = 0;
    let withApprovedPrice = 0;
    let incompleteCount = 0;
    let reviewCount = 0;

    let fieldChecksPassed = 0;
    const totalFieldChecks = total * 5;

    let missingTranslation = 0;

    for (const p of products) {
      const okName = Boolean(p.nameAr?.trim() && p.nameEn?.trim());
      const okDesc = Boolean(p.descriptionAr?.trim() && p.descriptionEn?.trim());
      const okImg = Boolean(p.imageUrl?.trim());
      const okCat = catMap.has(p.categoryId);
      const okPrice = p.priceYer > 0 && p.priceConfirmed;

      if (!okName || !okDesc) missingTranslation++;
      if (okName) {
        withName++;
        fieldChecksPassed++;
      }
      if (okDesc) {
        withDesc++;
        fieldChecksPassed++;
      }
      if (okImg) {
        withImage++;
        fieldChecksPassed++;
      }
      if (okCat) {
        withCategory++;
        fieldChecksPassed++;
      }
      if (okPrice) {
        withApprovedPrice++;
        fieldChecksPassed++;
      }
      if (p.needsReview) reviewCount++;
      if (!okName || !okDesc || !okImg || !okCat || !okPrice || p.needsReview) {
        incompleteCount++;
      }
    }

    const percent = Math.round((fieldChecksPassed / totalFieldChecks) * 100);
    return {
      total: products.length,
      percent,
      withName,
      withDesc,
      withImage,
      withCategory,
      withApprovedPrice,
      missingImage: products.length - withImage,
      missingDesc: products.length - withDesc,
      missingPrice: products.length - withApprovedPrice,
      missingTranslation,
      incompleteCount,
      reviewCount,
    };
  }, [products, catMap]);

  const normalizeQ = (s: string) =>
    (s || '')
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .trim();

  const filtered = useMemo(() => {
    const q = normalizeQ(search);
    return products.filter((p) => {
      const missing = getMissingFields(p, catMap, lang);
      if (sourceFilter === 'incomplete' && missing.length === 0) return false;
      if (sourceFilter === 'no_image' && p.imageUrl?.trim()) return false;
      if (sourceFilter === 'no_desc' && p.descriptionAr?.trim() && p.descriptionEn?.trim()) return false;
      if (
        sourceFilter === 'no_translation' &&
        p.nameAr?.trim() &&
        p.nameEn?.trim() &&
        p.descriptionAr?.trim() &&
        p.descriptionEn?.trim()
      ) {
        return false;
      }
      if (sourceFilter === 'unpriced' && p.priceYer > 0 && p.priceConfirmed) return false;
      if (sourceFilter === 'no_cat' && catMap.has(p.categoryId)) return false;
      if (sourceFilter === 'review' && !p.needsReview) return false;
      if (
        (sourceFilter === 'user_menu_photo' || sourceFilter === 'web_research') &&
        p.source !== sourceFilter
      ) {
        return false;
      }
      if (
        mealFilter !== 'all' &&
        !(p.mealTimes || '')
          .split(',')
          .map((s) => s.trim())
          .includes(mealFilter)
      ) {
        return false;
      }
      if (q && !normalizeQ(`${p.nameAr} ${p.nameEn} ${p.sourceNote}`).includes(q)) {
        return false;
      }
      return true;
    });
  }, [products, catMap, lang, sourceFilter, mealFilter, search]);

  const saveBulkPrices = async () => {
    const entries = Object.entries(edits);
    if (entries.length === 0) return;
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const updates = entries.map(([id, val]) => ({
        id: Number(id),
        priceYer: Math.max(0, Math.round(Number(val.priceYer) || 0)),
        suggestedPriceYer: Math.max(0, Math.round(Number(val.suggestedPriceYer) || 0)),
        priceConfirmed: Number(val.priceYer) > 0 && Boolean(val.priceConfirmed),
        isVisible: val.isVisible,
        needsReview: false,
      }));
      const res = await authFetch('/api/admin/products/bulk-price', {
        method: 'POST',
        body: JSON.stringify({ updates }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || 'Failed to update prices.');
        return;
      }
      setEdits({});
      setMsg(
        t(
          lang,
          `تم حفظ التعديلات وتحديث حالة اعتماد ${data.count} أصناف بنجاح.`,
          `Saved and updated approval status for ${data.count} items.`,
        ),
      );
      await onReload();
    } catch {
      setErr(t(lang, 'تعذر حفظ الأسعار.', 'Network error.'));
    } finally {
      setBusy(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const res = await authFetch('/api/admin/menu/export');
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'al-marasim-menu.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      setErr(t(lang, 'تعذر تصدير الملف.', 'Export failed.'));
    }
  };

  const handleImportCsv = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    setMsg('');
    setErr('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await authFetch('/api/admin/menu/import', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || 'Import failed.');
      } else {
        setMsg(
          t(lang, `تم استيراد ${data.importedCount} صنف بنجاح.`, `Imported ${data.importedCount} items.`),
        );
        await onReload();
      }
    } catch {
      setErr(t(lang, 'تعذر استيراد ملف CSV.', 'Network error.'));
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const editCount = Object.keys(edits).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
            {t(lang, 'استوديو استكمال المنيو والتسعير', 'Menu Completeness & Pricing Studio')}
          </h2>
          <p className="text-sm text-[#6E4F3D]">
            {t(
              lang,
              'مراقبة نسبة اكتمال البيانات، الفصل بين السعر المقترح والرسمي المعتمد، وتحديد الأصناف التي تحتاج إلى استكمال.',
              'Track menu completeness, manage suggested vs approved official prices, and resolve incomplete listings.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportCsv}
            className="px-3.5 py-2 border border-[#E5DAC8] bg-white hover:bg-[#F3EDE2] text-[#3F2312] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t(lang, 'تصدير Excel (CSV)', 'Export CSV')}</span>
          </button>
          <label className="px-3.5 py-2 bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-[#EBB827]" />
            <span>{t(lang, 'استيراد CSV', 'Import CSV')}</span>
            <input type="file" accept=".csv,text/csv" onChange={handleImportCsv} className="hidden" />
          </label>
        </div>
      </div>

      {/* Menu Completeness Progress Panel */}
      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <div className="text-xs font-semibold text-[#9E7405]">
              {t(lang, 'مؤشر نسبة اكتمال المنيو', 'Menu Completeness Score')}
            </div>
            <div className="text-3xl font-bold text-[#3F2312] tabular-nums">
              {completeness.percent}%
            </div>
          </div>
          <div className="text-xs text-[#6E4F3D] tabular-nums">
            {t(
              lang,
              `${completeness.incompleteCount} صنف يحتاج إلى استكمال من أصل ${completeness.total}`,
              `${completeness.incompleteCount} of ${completeness.total} items need completion`,
            )}
          </div>
        </div>
        <div className="h-3 bg-[#F3EDE2] rounded-full overflow-hidden">
          <div
            className="h-full bg-[#EBB827] rounded-full transition-all duration-500"
            style={{ width: `${completeness.percent}%` }}
          />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-1 text-xs">
          {[
            {
              key: 'unpriced' as const,
              label: t(lang, 'بانتظار اعتماد السعر', 'Pending Price Approval'),
              val: completeness.missingPrice,
              sub: `${completeness.withApprovedPrice}/${completeness.total} ${t(lang, 'معتمد', 'approved')}`,
            },
            {
              key: 'no_image' as const,
              label: t(lang, 'بدون صورة مستقلة', 'Missing Photo'),
              val: completeness.missingImage,
              sub: `${completeness.withImage}/${completeness.total} ${t(lang, 'مصوّر', 'with photo')}`,
            },
            {
              key: 'no_desc' as const,
              label: t(lang, 'بدون وصف مكتمل', 'Missing Description'),
              val: completeness.missingDesc,
              sub: `${completeness.withDesc}/${completeness.total} ${t(lang, 'مكتمل', 'complete')}`,
            },
            {
              key: 'no_translation' as const,
              label: t(lang, 'نقص في الترجمة', 'Missing Translation'),
              val: completeness.missingTranslation,
              sub: `${completeness.withName}/${completeness.total} ${t(lang, 'مترجم', 'bilingual')}`,
            },
            {
              key: 'incomplete' as const,
              label: t(lang, 'أصناف غير مكتملة', 'Incomplete Items'),
              val: completeness.incompleteCount,
              sub: `${completeness.total} ${t(lang, 'إجمالي الأصناف', 'total items')}`,
            },
          ].map((stat) => (
            <button
              key={stat.key}
              type="button"
              onClick={() => setSourceFilter(stat.key)}
              className={`text-start border rounded-xl p-3 transition-colors cursor-pointer ${
                sourceFilter === stat.key
                  ? 'bg-[#EBB827]/15 border-[#EBB827]'
                  : 'bg-[#FAF7F2] border-[#E5DAC8] hover:bg-[#F3EDE2]'
              }`}
            >
              <div className="text-[#6E4F3D] text-[11px]">{stat.label}</div>
              <div className="font-bold text-lg text-[#3F2312] tabular-nums mt-0.5">{stat.val}</div>
              <div className="text-[10px] text-[#9E7405] tabular-nums">{stat.sub}</div>
            </button>
          ))}
        </div>
      </div>

      {completeness.withApprovedPrice === 0 && (
        <div className="p-4 bg-amber-50 border border-amber-300 rounded-xl flex items-start gap-3 text-xs sm:text-sm text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <div className="font-bold">
              {t(
                lang,
                'لا يوجد حاليًا أي صنف بسعر رسمي معتمد — لذلك زر الإضافة للسلة متوقف في الموقع',
                'No items currently have an approved official price — Add to Cart is disabled on the storefront',
              )}
            </div>
            <p className="text-xs text-amber-900 leading-relaxed">
              {t(
                lang,
                'لتفعيل الطلب وإضافة الأصناف للسلة: أدخل السعر الرسمي (أكبر من 0)، فعّل مربع «اعتماد» بجانب كل صنف، تأكد من تفعيل «نشر»، ثم اضغط زر «حفظ واعتماد» الأصفر بالأعلى.',
                'To enable ordering: enter an Official YER price (> 0), check "Approved", ensure "Publish" is checked, and click the yellow "Save Changes" button above.',
              )}
            </p>
          </div>
        </div>
      )}

      {msg && <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">{msg}</div>}
      {err && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900">{err}</div>}

      {/* Filter Bar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6E4F3D] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'ابحث بالاسم أو المصدر...', 'Search item or source...')}
            className="w-full ps-9 pe-3 py-2 bg-white border border-[#E5DAC8] rounded-lg text-sm"
          />
        </div>
        <select
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value as typeof sourceFilter)}
          className="px-3 py-2 bg-white border border-[#E5DAC8] rounded-lg text-xs font-semibold text-[#3F2312]"
        >
          <option value="incomplete">
            {t(lang, `الأصناف التي تحتاج إلى استكمال (${completeness.incompleteCount})`, `Incomplete Items (${completeness.incompleteCount})`)}
          </option>
          <option value="all">{t(lang, `كل الأصناف (${completeness.total})`, `All Items (${completeness.total})`)}</option>
          <option value="no_image">{t(lang, `بدون صورة مستقلة (${completeness.missingImage})`, `Missing Photo (${completeness.missingImage})`)}</option>
          <option value="no_desc">{t(lang, `بدون وصف مكتمل (${completeness.missingDesc})`, `Missing Description (${completeness.missingDesc})`)}</option>
          <option value="no_translation">{t(lang, `نقص في الترجمة (${completeness.missingTranslation})`, `Missing Translation (${completeness.missingTranslation})`)}</option>
          <option value="unpriced">{t(lang, `بانتظار اعتماد السعر (${completeness.missingPrice})`, `Pending Price Approval (${completeness.missingPrice})`)}</option>
          <option value="no_cat">{t(lang, 'بدون تصنيف', 'Missing Category')}</option>
          <option value="review">{t(lang, `تحتاج مراجعة (${completeness.reviewCount})`, `Needs Review (${completeness.reviewCount})`)}</option>
          <option value="user_menu_photo">{t(lang, 'من صورة المنيو المطبوعة', 'Printed Menu Photo')}</option>
          <option value="web_research">{t(lang, 'من بحث الويب العام', 'Web Research')}</option>
        </select>
        <select
          value={mealFilter}
          onChange={(e) => setMealFilter(e.target.value as typeof mealFilter)}
          className="px-3 py-2 bg-white border border-[#E5DAC8] rounded-lg text-xs font-medium"
        >
          <option value="all">{t(lang, 'كل الأصناف', 'All Items')}</option>
          <option value="breakfast">{t(lang, 'الإفطار', 'Breakfast')}</option>
          <option value="lunch">{t(lang, 'الغداء', 'Lunch')}</option>
          <option value="dinner">{t(lang, 'العشاء', 'Dinner')}</option>
        </select>

        {editCount > 0 && (
          <button
            type="button"
            disabled={busy}
            onClick={saveBulkPrices}
            className="px-4 py-2 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <Save className="w-4 h-4" />
            <span>{t(lang, `حفظ واعتماد (${editCount})`, `Save Changes (${editCount})`)}</span>
          </button>
        )}
      </div>

      {/* Editable Table */}
      <div className="bg-white border border-[#E5DAC8] rounded-2xl overflow-x-auto">
        <table className="w-full text-xs sm:text-sm min-w-[920px]">
          <thead className="bg-[#F3EDE2] text-xs text-[#3F2312]">
            <tr>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'الصنف والنواقص', 'Item & Missing Data')}</th>
              <th className="py-3 px-3 text-start font-semibold">{t(lang, 'القسم والوقت', 'Section / Time')}</th>
              <th className="py-3 px-3 text-start font-semibold">{t(lang, 'السعر المقترح', 'Suggested YER')}</th>
              <th className="py-3 px-3 text-start font-semibold">{t(lang, 'السعر الرسمي', 'Official YER')}</th>
              <th className="py-3 px-3 text-center font-semibold">{t(lang, 'اعتماد', 'Approved')}</th>
              <th className="py-3 px-3 text-center font-semibold">{t(lang, 'نشر', 'Publish')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'الحالة', 'Status')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DAC8]">
            {filtered.map((p) => {
              const draft = edits[p.id] ?? {
                priceYer: p.priceYer,
                suggestedPriceYer: p.suggestedPriceYer || 0,
                priceConfirmed: p.priceConfirmed,
                isVisible: p.isVisible,
              };
              const cat = catMap.get(p.categoryId);
              const missing = getMissingFields(p, catMap, lang);
              return (
                <tr key={p.id} className="hover:bg-[#FAF7F2]">
                  <td className="py-2.5 px-4 max-w-[260px]">
                    <div className="font-semibold text-[#3F2312]">{p.nameAr}</div>
                    <div className="text-[11px] text-[#6E4F3D]" dir="ltr">{p.nameEn}</div>
                    {missing.length > 0 && (
                      <div className="text-[10px] text-amber-800 mt-1">
                        {t(lang, 'ناقص:', 'Missing:')} {missing.join(' · ')}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-[#6E4F3D]">
                    <div>{cat ? t(lang, cat.nameAr, cat.nameEn) : '-'}</div>
                    <div className="text-[11px] text-[#9E7405]">{p.mealTimes}</div>
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      min={0}
                      value={draft.suggestedPriceYer}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [p.id]: {
                            ...draft,
                            suggestedPriceYer: Math.max(0, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-24 px-2 py-1.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-md text-xs tabular-nums"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-col items-start gap-1">
                      <input
                        type="number"
                        min={0}
                        value={draft.priceYer}
                        onChange={(e) => {
                          const val = Math.max(0, Number(e.target.value) || 0);
                          setEdits((prev) => ({
                            ...prev,
                            [p.id]: {
                              ...draft,
                              priceYer: val,
                              priceConfirmed: val > 0 ? draft.priceConfirmed : false,
                            },
                          }));
                        }}
                        className="w-24 px-2 py-1.5 bg-white border border-[#EBB827]/70 rounded-md text-xs font-bold tabular-nums"
                      />
                      {draft.suggestedPriceYer > 0 && draft.priceYer <= 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEdits((prev) => ({
                              ...prev,
                              [p.id]: {
                                ...draft,
                                priceYer: draft.suggestedPriceYer,
                                priceConfirmed: true,
                              },
                            }))
                          }
                          className="text-[10px] font-semibold text-[#9E7405] hover:text-[#3F2312] underline cursor-pointer"
                        >
                          {t(lang, 'استخدام المقترح', 'Use suggested')}
                        </button>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <input
                      type="checkbox"
                      disabled={draft.priceYer <= 0}
                      checked={draft.priceYer > 0 && draft.priceConfirmed}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, priceConfirmed: e.target.checked },
                        }))
                      }
                      className="accent-emerald-700 cursor-pointer disabled:opacity-40"
                    />
                  </td>
                  <td className="py-2.5 px-3 text-center">
                    <input
                      type="checkbox"
                      checked={draft.isVisible}
                      onChange={(e) =>
                        setEdits((prev) => ({
                          ...prev,
                          [p.id]: { ...draft, isVisible: e.target.checked },
                        }))
                      }
                      className="accent-[#3F2312] cursor-pointer"
                    />
                  </td>
                  <td className="py-2.5 px-4 text-[11px] whitespace-nowrap">
                    {p.needsReview ? (
                      <span className="inline-flex items-center gap-1 text-rose-800 font-semibold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>{t(lang, 'مراجعة', 'Review')}</span>
                      </span>
                    ) : p.priceYer > 0 && p.priceConfirmed ? (
                      <span className="inline-flex items-center gap-1 text-emerald-800 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t(lang, 'سعر معتمد', 'Approved')}</span>
                      </span>
                    ) : (
                      <span className="text-amber-800 font-medium">
                        {t(lang, 'بانتظار الاعتماد', 'Pending')}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
