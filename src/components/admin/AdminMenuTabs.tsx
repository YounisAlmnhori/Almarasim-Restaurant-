import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2, Edit3, Eye, EyeOff, Search } from 'lucide-react';
import type { CategoryItem, Language, OfferItem, ProductAddonOption, ProductItem, ProductSizeOption } from '../../lib/types.ts';
import { t } from '../../lib/i18n.ts';
import { formatYer } from '../../lib/whatsapp.ts';
import { authFetch } from '../../lib/firebase.ts';
import { SmartImage } from '../ui/SmartImage.tsx';
import { ImageUploadInput } from './ImageUploadInput.tsx';

export function AdminProductsTab({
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
  const [editing, setEditing] = useState<Partial<ProductItem> | null>(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<number | 'all'>('all');
  const [sizesDraft, setSizesDraft] = useState<ProductSizeOption[]>([]);
  const [addonsDraft, setAddonsDraft] = useState<ProductAddonOption[]>([]);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const filteredProducts = useMemo(() => {
    const norm = (s: string) =>
      (s || '')
        .toLowerCase()
        .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
        .replace(/[أإآ]/g, 'ا')
        .replace(/ة/g, 'ه')
        .replace(/ى/g, 'ي')
        .trim();
    const q = norm(search);
    return products.filter((p) => {
      if (categoryFilter !== 'all' && p.categoryId !== categoryFilter) return false;
      if (q && !norm(`${p.nameAr} ${p.nameEn} ${p.slug}`).includes(q)) return false;
      return true;
    });
  }, [products, search, categoryFilter]);

  const parseOptionsSafe = (raw?: string): ProductSizeOption[] => {
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  };

  const openEdit = (p: ProductItem) => {
    setMsg('');
    setErr('');
    setEditing(p);
    setSizesDraft(parseOptionsSafe(p.sizesJson));
    setAddonsDraft(parseOptionsSafe(p.addonsJson));
  };

  const startNew = () => {
    setMsg('');
    setErr('');
    setEditing({
      categoryId: categories[0]?.id ?? 0,
      nameAr: '',
      nameEn: '',
      descriptionAr: '',
      descriptionEn: '',
      priceYer: 0,
      suggestedPriceYer: 0,
      imageUrl: '',
      isAvailable: true,
      isVisible: true,
      isFeatured: false,
      isNew: false,
      isPopular: false,
      needsReview: false,
      priceConfirmed: false,
      mealTimes: 'lunch,dinner',
      isDraftSample: false,
      prepTimeMinutes: 25,
      notesAr: '',
      notesEn: '',
      sourceNote: '',
      sortOrder: products.length + 1,
      sizesJson: '[]',
      addonsJson: '[]',
    });
    setSizesDraft([]);
    setAddonsDraft([]);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErr('');
    setMsg('');
    const isUpdate = Boolean(editing.id);
    const url = isUpdate ? `/api/admin/products/${editing.id}` : '/api/admin/products';
    const method = isUpdate ? 'PUT' : 'POST';

    const priceNum = Number(editing.priceYer) || 0;
    const res = await authFetch(url, {
      method,
      body: JSON.stringify({
        categoryId: Number(editing.categoryId),
        nameAr: editing.nameAr,
        nameEn: editing.nameEn,
        descriptionAr: editing.descriptionAr || '',
        descriptionEn: editing.descriptionEn || '',
        priceYer: priceNum,
        suggestedPriceYer: Math.max(0, Number(editing.suggestedPriceYer) || 0),
        priceConfirmed: priceNum > 0 ? Boolean(editing.priceConfirmed) : false,
        mealTimes: editing.mealTimes || 'lunch,dinner',
        imageUrl: editing.imageUrl || '',
        isAvailable: Boolean(editing.isAvailable),
        isVisible: Boolean(editing.isVisible),
        isFeatured: Boolean(editing.isFeatured),
        isNew: Boolean(editing.isNew),
        isPopular: Boolean(editing.isPopular),
        needsReview: Boolean(editing.needsReview),
        isDraftSample: Boolean(editing.isDraftSample),
        prepTimeMinutes: Number(editing.prepTimeMinutes) || 20,
        notesAr: editing.notesAr || '',
        notesEn: editing.notesEn || '',
        sourceNote: editing.sourceNote || '',
        sortOrder: Number(editing.sortOrder) || 0,
        sizesJson: JSON.stringify(sizesDraft.filter((s) => s.labelAr.trim() || s.labelEn.trim())),
        addonsJson: JSON.stringify(addonsDraft.filter((a) => a.labelAr.trim() || a.labelEn.trim())),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to save product.');
      return;
    }
    setEditing(null);
    setMsg(t(lang, 'تم حفظ الصنف بنجاح.', 'Product saved successfully.'));
    await onReload();
  };

  const handleDelete = async (p: ProductItem) => {
    setErr('');
    setMsg('');
    const res = await authFetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json();
      setErr(data.error || 'Failed to delete product.');
      return;
    }
    setMsg(t(lang, 'تم حذف الصنف.', 'Product deleted.'));
    await onReload();
  };

  const toggleVisible = async (p: ProductItem) => {
    await authFetch(`/api/admin/products/${p.id}`, {
      method: 'PUT',
      body: JSON.stringify({ ...p, isVisible: !p.isVisible }),
    });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
            {t(lang, 'إدارة الأصناف والوجبات', 'Products Management')}
          </h2>
          <p className="text-sm text-[#6E4F3D]">
            {t(
              lang,
              'أضف الأصناف الرسمية أو عدّل الأسعار والصور وحالة التوفر والظهور.',
              'Add official dishes, adjust YER pricing, upload persistent images, and control visibility.',
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="px-4 py-2.5 bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#EBB827]" />
          <span>{t(lang, 'إضافة صنف جديد', 'Add Product')}</span>
        </button>
      </div>

      {msg && <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">{msg}</div>}
      {err && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900">{err}</div>}

      {editing && (
        <form
          onSubmit={handleSave}
          className="bg-white border border-[#EBB827] rounded-2xl p-6 space-y-4"
        >
          <h3 className="font-bold text-base text-[#3F2312]">
            {editing.id
              ? t(lang, 'تعديل الصنف', 'Edit Product')
              : t(lang, 'إضافة صنف جديد', 'New Product')}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              required
              type="text"
              value={editing.nameAr || ''}
              onChange={(e) => setEditing((p) => ({ ...p, nameAr: e.target.value }))}
              placeholder={t(lang, 'الاسم بالعربية *', 'Arabic Name *')}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <input
              required
              type="text"
              value={editing.nameEn || ''}
              onChange={(e) => setEditing((p) => ({ ...p, nameEn: e.target.value }))}
              placeholder="English Name *"
              dir="ltr"
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <select
              required
              value={editing.categoryId || ''}
              onChange={(e) => setEditing((p) => ({ ...p, categoryId: Number(e.target.value) }))}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {t(lang, c.nameAr, c.nameEn)}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <input
                required
                type="number"
                min={0}
                value={editing.priceYer ?? 0}
                onChange={(e) => setEditing((p) => ({ ...p, priceYer: Number(e.target.value) }))}
                placeholder={t(lang, 'السعر الرسمي ر.ي', 'Official YER')}
                title={t(lang, 'السعر الرسمي المعتمد', 'Official Approved Price')}
                className="px-3 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={editing.suggestedPriceYer ?? 0}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, suggestedPriceYer: Number(e.target.value) }))
                }
                placeholder={t(lang, 'السعر المقترح', 'Suggested YER')}
                title={t(lang, 'السعر المقترح بانتظار الاعتماد', 'Suggested Price')}
                className="px-3 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={editing.prepTimeMinutes ?? 25}
                onChange={(e) =>
                  setEditing((p) => ({ ...p, prepTimeMinutes: Number(e.target.value) }))
                }
                placeholder={t(lang, 'دقائق التحضير', 'Prep min')}
                className="px-3 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm tabular-nums"
              />
              <input
                type="number"
                min={0}
                value={editing.sortOrder ?? 0}
                onChange={(e) => setEditing((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
                placeholder={t(lang, 'الترتيب', 'Order')}
                className="px-3 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm tabular-nums"
              />
            </div>
            <textarea
              rows={2}
              value={editing.descriptionAr || ''}
              onChange={(e) => setEditing((p) => ({ ...p, descriptionAr: e.target.value }))}
              placeholder={t(lang, 'الوصف بالعربية', 'Arabic description')}
              className="px-3.5 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <textarea
              rows={2}
              value={editing.descriptionEn || ''}
              onChange={(e) => setEditing((p) => ({ ...p, descriptionEn: e.target.value }))}
              placeholder="English description"
              dir="ltr"
              className="px-3.5 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-semibold text-[#3F2312]">
                  {t(lang, 'أوقات التقديم:', 'Meal times:')}
                </span>
                {(['breakfast', 'lunch', 'dinner'] as const).map((mt) => {
                  const list = (editing.mealTimes || '')
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean);
                  const active = list.includes(mt);
                  const label =
                    mt === 'breakfast'
                      ? t(lang, 'الإفطار', 'Breakfast')
                      : mt === 'lunch'
                      ? t(lang, 'الغداء', 'Lunch')
                      : t(lang, 'العشاء', 'Dinner');
                  return (
                    <button
                      key={mt}
                      type="button"
                      onClick={() => {
                        const next = active ? list.filter((x) => x !== mt) : [...list, mt];
                        setEditing((p) => ({ ...p, mealTimes: next.join(',') || 'lunch,dinner' }));
                      }}
                      className={`px-3 py-1.5 rounded-lg border font-medium cursor-pointer ${
                        active
                          ? 'bg-[#3F2312] border-[#3F2312] text-[#EBB827]'
                          : 'bg-[#FAF7F2] border-[#E5DAC8] text-[#3F2312]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() =>
                    setEditing((p) => ({ ...p, mealTimes: 'breakfast,lunch,dinner' }))
                  }
                  className="px-2.5 py-1.5 rounded-lg border border-[#EBB827] text-[#9E7405] hover:bg-[#EBB827]/15 font-semibold cursor-pointer"
                >
                  {t(lang, 'طوال اليوم', 'All Day')}
                </button>
              </div>
              <input
                type="text"
                value={editing.sourceNote || ''}
                onChange={(e) => setEditing((p) => ({ ...p, sourceNote: e.target.value }))}
                placeholder={t(lang, 'ملاحظة المصدر (اختياري)', 'Source note (optional)')}
                className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
              />
            </div>

            {/* Structured Sizes Editor */}
            <div className="md:col-span-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#3F2312]">
                  {t(lang, 'الأحجام الاختيارية (Sizes)', 'Optional Sizes')}
                </span>
                <button
                  type="button"
                  onClick={() => setSizesDraft((prev) => [...prev, { labelAr: '', labelEn: '', priceYer: 0 }])}
                  className="text-xs font-semibold text-[#9E7405] hover:underline cursor-pointer"
                >
                  + {t(lang, 'إضافة حجم', 'Add Size')}
                </button>
              </div>
              {sizesDraft.map((sz, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-7 gap-2 items-center">
                  <input
                    type="text"
                    placeholder={t(lang, 'الاسم بالعربي', 'Arabic')}
                    value={sz.labelAr}
                    onChange={(e) =>
                      setSizesDraft((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, labelAr: e.target.value } : row)),
                      )
                    }
                    className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-[#E5DAC8] rounded text-xs"
                  />
                  <input
                    type="text"
                    placeholder="English"
                    dir="ltr"
                    value={sz.labelEn}
                    onChange={(e) =>
                      setSizesDraft((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, labelEn: e.target.value } : row)),
                      )
                    }
                    className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-[#E5DAC8] rounded text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="+YER"
                    value={sz.priceYer}
                    onChange={(e) =>
                      setSizesDraft((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, priceYer: Math.max(0, Number(e.target.value) || 0) } : row,
                        ),
                      )
                    }
                    className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-[#E5DAC8] rounded text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setSizesDraft((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Structured Add-ons Editor */}
            <div className="md:col-span-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[#3F2312]">
                  {t(lang, 'الإضافات والصوصات (Add-ons)', 'Optional Add-ons & Extras')}
                </span>
                <button
                  type="button"
                  onClick={() => setAddonsDraft((prev) => [...prev, { labelAr: '', labelEn: '', priceYer: 0 }])}
                  className="text-xs font-semibold text-[#9E7405] hover:underline cursor-pointer"
                >
                  + {t(lang, 'إضافة خيار', 'Add Extra')}
                </button>
              </div>
              {addonsDraft.map((ad, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-7 gap-2 items-center">
                  <input
                    type="text"
                    placeholder={t(lang, 'الإضافة بالعربي', 'Arabic')}
                    value={ad.labelAr}
                    onChange={(e) =>
                      setAddonsDraft((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, labelAr: e.target.value } : row)),
                      )
                    }
                    className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-[#E5DAC8] rounded text-xs"
                  />
                  <input
                    type="text"
                    placeholder="English"
                    dir="ltr"
                    value={ad.labelEn}
                    onChange={(e) =>
                      setAddonsDraft((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, labelEn: e.target.value } : row)),
                      )
                    }
                    className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-[#E5DAC8] rounded text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="+YER"
                    value={ad.priceYer}
                    onChange={(e) =>
                      setAddonsDraft((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, priceYer: Math.max(0, Number(e.target.value) || 0) } : row,
                        ),
                      )
                    }
                    className="sm:col-span-2 px-2.5 py-1.5 bg-white border border-[#E5DAC8] rounded text-xs tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setAddonsDraft((prev) => prev.filter((_, i) => i !== idx))}
                    className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer justify-self-end"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <ImageUploadInput
            lang={lang}
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing((p) => ({ ...p, imageUrl: url }))}
            label={t(lang, 'صورة الوجبة', 'Dish Image')}
          />

          <div className="flex flex-wrap gap-5 text-xs text-[#3F2312]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isAvailable)}
                onChange={(e) => setEditing((p) => ({ ...p, isAvailable: e.target.checked }))}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'متوفر للطلب', 'Available')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isVisible)}
                onChange={(e) => setEditing((p) => ({ ...p, isVisible: e.target.checked }))}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'ظاهر للعملاء', 'Visible')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.priceConfirmed)}
                onChange={(e) => setEditing((p) => ({ ...p, priceConfirmed: e.target.checked }))}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'سعر معتمد رسميًا', 'Price confirmed')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isFeatured)}
                onChange={(e) => setEditing((p) => ({ ...p, isFeatured: e.target.checked }))}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'صنف مميز', 'Featured')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isPopular)}
                onChange={(e) => setEditing((p) => ({ ...p, isPopular: e.target.checked }))}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'الأكثر طلبًا', 'Popular')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isNew)}
                onChange={(e) => setEditing((p) => ({ ...p, isNew: e.target.checked }))}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'جديد', 'New')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.needsReview)}
                onChange={(e) => setEditing((p) => ({ ...p, needsReview: e.target.checked }))}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'يحتاج مراجعة', 'Needs review')}</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(editing.isDraftSample)}
                onChange={(e) => setEditing((p) => ({ ...p, isDraftSample: e.target.checked }))}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'وضع علامة تجريبي', 'Mark as sample')}</span>
            </label>
          </div>

          <div className="flex gap-2 pt-2">
            <button
              type="submit"
              className="px-5 py-2.5 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] text-xs font-bold rounded-lg cursor-pointer"
            >
              {t(lang, 'حفظ الصنف', 'Save Product')}
            </button>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2.5 border border-[#E5DAC8] text-[#3F2312] text-xs rounded-lg cursor-pointer"
            >
              {t(lang, 'إلغاء', 'Cancel')}
            </button>
          </div>
        </form>
      )}

      {/* Search & Category Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6E4F3D] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'ابحث عن أي صنف بالعربي أو الإنجليزي...', 'Search Arabic or English name...')}
            className="w-full ps-9 pe-3 py-2 bg-white border border-[#E5DAC8] rounded-lg text-sm"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) =>
            setCategoryFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
          }
          className="px-3 py-2 bg-white border border-[#E5DAC8] rounded-lg text-xs font-semibold text-[#3F2312]"
        >
          <option value="all">{t(lang, `جميع الأقسام (${products.length})`, `All Categories (${products.length})`)}</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {t(lang, c.nameAr, c.nameEn)}
            </option>
          ))}
        </select>
        <span className="text-xs text-[#6E4F3D] tabular-nums shrink-0">
          {filteredProducts.length} {t(lang, 'صنف', 'items')}
        </span>
      </div>

      <div className="bg-white border border-[#E5DAC8] rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="bg-[#F3EDE2] text-xs text-[#3F2312]">
            <tr>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'الصنف', 'Dish')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'القسم', 'Category')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'السعر', 'Price')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'الحالة', 'Status')}</th>
              <th className="py-3 px-4 text-end font-semibold">{t(lang, 'إجراءات', 'Actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DAC8]">
            {filteredProducts.map((p) => (
              <tr key={p.id} className="hover:bg-[#FAF7F2]">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-3">
                    <SmartImage
                      src={p.imageUrl}
                      alt={t(lang, p.nameAr, p.nameEn)}
                      categoryHint={`${p.categoryNameAr || ''} ${p.nameAr}`}
                      className="w-12 h-10 rounded-md object-cover shrink-0"
                    />
                    <div>
                      <div className="font-semibold text-[#3F2312]">
                        {t(lang, p.nameAr, p.nameEn)}
                      </div>
                      <div className="text-xs text-[#6E4F3D]">
                        #{p.sortOrder}
                        {p.isFeatured ? ` · ${t(lang, 'مميز', 'Featured')}` : ''}
                        {p.isDraftSample ? ` · ${t(lang, 'تجريبي', 'Sample')}` : ''}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 text-xs text-[#6E4F3D]">
                  {t(lang, p.categoryNameAr || '', p.categoryNameEn || '')}
                </td>
                <td className="py-3 px-4 tabular-nums">
                  {p.priceYer > 0 && p.priceConfirmed ? (
                    <span className="font-bold text-emerald-800">{formatYer(p.priceYer, lang)}</span>
                  ) : p.suggestedPriceYer > 0 ? (
                    <div className="text-xs">
                      <span className="font-semibold text-amber-800">
                        {t(lang, 'مقترح:', 'Proposed:')} {formatYer(p.suggestedPriceYer, lang)}
                      </span>
                      <div className="text-[10px] text-[#6E4F3D]">
                        {t(lang, 'بانتظار الاعتماد', 'Awaiting approval')}
                      </div>
                    </div>
                  ) : (
                    <span className="text-xs text-[#6E4F3D]">{t(lang, 'غير مسعّر', 'Unpriced')}</span>
                  )}
                </td>
                <td className="py-3 px-4 text-xs">
                  <span className={p.isAvailable ? 'text-emerald-800' : 'text-rose-800'}>
                    {p.isAvailable
                      ? t(lang, 'متوفر', 'Available')
                      : t(lang, 'غير متوفر', 'Unavailable')}
                  </span>
                  <span className="mx-1.5 text-[#6E4F3D]">·</span>
                  <span className={p.isVisible ? 'text-[#3F2312]' : 'text-[#6E4F3D]'}>
                    {p.isVisible ? t(lang, 'ظاهر', 'Visible') : t(lang, 'مخفي', 'Hidden')}
                  </span>
                </td>
                <td className="py-3 px-4 text-end">
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => toggleVisible(p)}
                      title={p.isVisible ? 'Hide' : 'Show'}
                      className="p-1.5 text-[#6E4F3D] hover:text-[#3F2312] rounded cursor-pointer"
                    >
                      {p.isVisible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-1.5 text-[#3F2312] hover:text-[#9E7405] rounded cursor-pointer"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
                      className="p-1.5 text-rose-700 hover:bg-rose-50 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminCategoriesTab({
  lang,
  categories,
  onReload,
}: {
  lang: Language;
  categories: CategoryItem[];
  onReload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Partial<CategoryItem> | null>(null);
  const [err, setErr] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setErr('');
    const url = editing.id
      ? `/api/admin/categories/${editing.id}`
      : '/api/admin/categories';
    const res = await authFetch(url, {
      method: editing.id ? 'PUT' : 'POST',
      body: JSON.stringify({
        nameAr: editing.nameAr,
        nameEn: editing.nameEn,
        descriptionAr: editing.descriptionAr || '',
        descriptionEn: editing.descriptionEn || '',
        imageUrl: editing.imageUrl || '',
        mealTimes: editing.mealTimes || 'breakfast,lunch,dinner',
        parentCategoryId: editing.parentCategoryId ? Number(editing.parentCategoryId) : null,
        sortOrder: Number(editing.sortOrder) || 0,
        isActive: Boolean(editing.isActive ?? true),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to save category.');
      return;
    }
    setEditing(null);
    await onReload();
  };

  const handleDelete = async (id: number) => {
    setErr('');
    const res = await authFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Failed to delete category.');
      return;
    }
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
          {t(lang, 'إدارة التصنيفات', 'Categories Management')}
        </h2>
        <button
          type="button"
          onClick={() =>
            setEditing({
              nameAr: '',
              nameEn: '',
              descriptionAr: '',
              descriptionEn: '',
              imageUrl: '',
              sortOrder: categories.length + 1,
              isActive: true,
            })
          }
          className="px-4 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#EBB827]" />
          <span>{t(lang, 'إضافة تصنيف', 'Add Category')}</span>
        </button>
      </div>

      {err && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900">{err}</div>}

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-[#EBB827] rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              required
              type="text"
              value={editing.nameAr || ''}
              onChange={(e) => setEditing((p) => ({ ...p, nameAr: e.target.value }))}
              placeholder={t(lang, 'اسم القسم بالعربية *', 'Arabic Name *')}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <input
              required
              type="text"
              value={editing.nameEn || ''}
              onChange={(e) => setEditing((p) => ({ ...p, nameEn: e.target.value }))}
              placeholder="English Name *"
              dir="ltr"
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <input
              type="text"
              value={editing.descriptionAr || ''}
              onChange={(e) => setEditing((p) => ({ ...p, descriptionAr: e.target.value }))}
              placeholder={t(lang, 'وصف قصير بالعربية', 'Arabic Description')}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <input
              type="number"
              min={0}
              value={editing.sortOrder ?? 0}
              onChange={(e) => setEditing((p) => ({ ...p, sortOrder: Number(e.target.value) }))}
              placeholder={t(lang, 'ترتيب الظهور', 'Sort Order')}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm tabular-nums"
            />
            <input
              type="text"
              value={editing.mealTimes || ''}
              onChange={(e) => setEditing((p) => ({ ...p, mealTimes: e.target.value }))}
              placeholder="breakfast,lunch,dinner"
              dir="ltr"
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <select
              value={editing.parentCategoryId ?? ''}
              onChange={(e) =>
                setEditing((p) => ({
                  ...p,
                  parentCategoryId: e.target.value ? Number(e.target.value) : null,
                }))
              }
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            >
              <option value="">{t(lang, 'تصنيف رئيسي (بدون أب)', 'Root category (no parent)')}</option>
              {categories
                .filter((c) => c.id !== editing.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {t(lang, c.nameAr, c.nameEn)}
                  </option>
                ))}
            </select>
          </div>
          <label className="flex items-center gap-2 text-xs text-[#3F2312] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editing.isActive ?? true)}
              onChange={(e) => setEditing((p) => ({ ...p, isActive: e.target.checked }))}
              className="accent-[#3F2312]"
            />
            <span>{t(lang, 'تصنيف نشط وظاهر في المتجر', 'Active & visible on storefront')}</span>
          </label>
          <ImageUploadInput
            lang={lang}
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing((p) => ({ ...p, imageUrl: url }))}
          />
          <div className="flex gap-2">
            <button type="submit" className="px-5 py-2 bg-[#EBB827] text-[#24140B] text-xs font-bold rounded-lg cursor-pointer">
              {t(lang, 'حفظ', 'Save')}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-[#E5DAC8] text-xs rounded-lg cursor-pointer">
              {t(lang, 'إلغاء', 'Cancel')}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {categories.map((c) => (
          <div
            key={c.id}
            className={`bg-white border rounded-xl overflow-hidden ${
              c.isActive ? 'border-[#E5DAC8]' : 'border-[#E5DAC8]/60 opacity-75'
            }`}
          >
            <div className="aspect-[16/9] bg-[#F3EDE2]">
              <SmartImage src={c.imageUrl} alt={t(lang, c.nameAr, c.nameEn)} className="w-full h-full object-cover" />
            </div>
            <div className="p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-[#3F2312] truncate">{t(lang, c.nameAr, c.nameEn)}</h3>
                <p className="text-xs text-[#6E4F3D] tabular-nums">
                  #{c.sortOrder} ·{' '}
                  <span className={c.isActive ? 'text-emerald-800' : 'text-amber-800'}>
                    {c.isActive ? t(lang, 'نشط', 'Active') : t(lang, 'معطّل', 'Inactive')}
                  </span>
                </p>
              </div>
              <div className="flex gap-1 shrink-0">
                <button type="button" onClick={() => setEditing(c)} className="p-1.5 text-[#3F2312] cursor-pointer">
                  <Edit3 className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => handleDelete(c.id)} className="p-1.5 text-rose-700 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminOffersTab({
  lang,
  offers,
  onReload,
}: {
  lang: Language;
  offers: OfferItem[];
  onReload: () => Promise<void>;
}) {
  const [editing, setEditing] = useState<Partial<OfferItem> | null>(null);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    const url = editing.id ? `/api/admin/offers/${editing.id}` : '/api/admin/offers';
    const res = await authFetch(url, {
      method: editing.id ? 'PUT' : 'POST',
      body: JSON.stringify({
        titleAr: editing.titleAr,
        titleEn: editing.titleEn,
        descriptionAr: editing.descriptionAr || '',
        descriptionEn: editing.descriptionEn || '',
        offerPriceYer: Number(editing.offerPriceYer) || 0,
        originalPriceYer: Number(editing.originalPriceYer) || 0,
        imageUrl: editing.imageUrl || '',
        startsAt: editing.startsAt || '',
        endsAt: editing.endsAt || '',
        isActive: Boolean(editing.isActive ?? true),
        isDraftSample: Boolean(editing.isDraftSample ?? false),
        sortOrder: Number(editing.sortOrder) || 0,
      }),
    });
    if (res.ok) {
      setEditing(null);
      await onReload();
    }
  };

  const handleDelete = async (id: number) => {
    await authFetch(`/api/admin/offers/${id}`, { method: 'DELETE' });
    await onReload();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
          {t(lang, 'إدارة العروض', 'Offers Management')}
        </h2>
        <button
          type="button"
          onClick={() =>
            setEditing({
              titleAr: '',
              titleEn: '',
              descriptionAr: '',
              descriptionEn: '',
              offerPriceYer: 0,
              originalPriceYer: 0,
              imageUrl: '',
              startsAt: '',
              endsAt: '',
              isActive: true,
              isDraftSample: false,
            })
          }
          className="px-4 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#EBB827]" />
          <span>{t(lang, 'إضافة عرض جديد', 'Add Offer')}</span>
        </button>
      </div>

      {editing && (
        <form onSubmit={handleSave} className="bg-white border border-[#EBB827] rounded-2xl p-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <input
              required
              type="text"
              value={editing.titleAr || ''}
              onChange={(e) => setEditing((p) => ({ ...p, titleAr: e.target.value }))}
              placeholder={t(lang, 'عنوان العرض بالعربية *', 'Arabic Title *')}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <input
              required
              type="text"
              value={editing.titleEn || ''}
              onChange={(e) => setEditing((p) => ({ ...p, titleEn: e.target.value }))}
              placeholder="English Title *"
              dir="ltr"
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <input
              required
              type="number"
              min={0}
              value={editing.offerPriceYer ?? 0}
              onChange={(e) => setEditing((p) => ({ ...p, offerPriceYer: Number(e.target.value) }))}
              placeholder={t(lang, 'سعر العرض ر.ي', 'Offer price YER')}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm tabular-nums"
            />
            <input
              type="number"
              min={0}
              value={editing.originalPriceYer ?? 0}
              onChange={(e) => setEditing((p) => ({ ...p, originalPriceYer: Number(e.target.value) }))}
              placeholder={t(lang, 'السعر قبل العرض ر.ي', 'Original price YER')}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm tabular-nums"
            />
            <input
              type="date"
              value={editing.startsAt || ''}
              onChange={(e) => setEditing((p) => ({ ...p, startsAt: e.target.value }))}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <input
              type="date"
              value={editing.endsAt || ''}
              onChange={(e) => setEditing((p) => ({ ...p, endsAt: e.target.value }))}
              className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
          </div>
          <ImageUploadInput
            lang={lang}
            value={editing.imageUrl || ''}
            onChange={(url) => setEditing((p) => ({ ...p, imageUrl: url }))}
          />
          <label className="flex items-center gap-2 text-xs text-[#3F2312] cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(editing.isActive)}
              onChange={(e) => setEditing((p) => ({ ...p, isActive: e.target.checked }))}
              className="accent-[#3F2312]"
            />
            <span>{t(lang, 'عرض نشط وظاهر للعملاء', 'Active & visible')}</span>
          </label>
          <div className="flex gap-2">
            <button type="submit" className="px-5 py-2 bg-[#EBB827] text-[#24140B] text-xs font-bold rounded-lg cursor-pointer">
              {t(lang, 'حفظ', 'Save')}
            </button>
            <button type="button" onClick={() => setEditing(null)} className="px-4 py-2 border border-[#E5DAC8] text-xs rounded-lg cursor-pointer">
              {t(lang, 'إلغاء', 'Cancel')}
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {offers.map((o) => (
          <div key={o.id} className="bg-white border border-[#E5DAC8] rounded-xl overflow-hidden flex flex-col">
            <div className="aspect-[16/9] bg-[#F3EDE2]">
              <SmartImage src={o.imageUrl} alt={t(lang, o.titleAr, o.titleEn)} className="w-full h-full object-cover" />
            </div>
            <div className="p-4 flex items-center justify-between gap-2">
              <div>
                <h3 className="font-bold text-sm text-[#3F2312]">{t(lang, o.titleAr, o.titleEn)}</h3>
                <div className="text-xs text-[#9E7405] font-semibold tabular-nums mt-0.5">
                  {formatYer(o.offerPriceYer, lang)}
                  {!o.isActive && ` · ${t(lang, 'غير نشط', 'Inactive')}`}
                </div>
              </div>
              <div className="flex gap-1">
                <button type="button" onClick={() => setEditing(o)} className="p-1.5 text-[#3F2312] cursor-pointer">
                  <Edit3 className="w-4 h-4" />
                </button>
                <button type="button" onClick={() => handleDelete(o.id)} className="p-1.5 text-rose-700 cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
