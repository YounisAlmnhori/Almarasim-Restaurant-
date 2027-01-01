import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Plus,
  Minus,
  Clock,
  ArrowLeft,
  ArrowRight,
  UtensilsCrossed,
  Sun,
  Sunset,
  Moon,
  RotateCcw,
} from 'lucide-react';
import type { CategoryItem, Language, MealTime, ProductItem } from '../../lib/types.ts';
import { t } from '../../lib/i18n.ts';
import { formatYer } from '../../lib/whatsapp.ts';
import { SmartImage } from '../ui/SmartImage.tsx';

interface MenuPageProps {
  lang: Language;
  categories: CategoryItem[];
  products: ProductItem[];
  selectedCategoryId: number | 'all';
  onSelectCategory: (id: number | 'all') => void;
  onAddToCart: (product: ProductItem, qty?: number, note?: string) => void;
  onNavigate: (path: string) => void;
}

const MEAL_TIME_TABS: Array<{
  id: MealTime | 'all';
  ar: string;
  en: string;
  icon: typeof Sun;
}> = [
  { id: 'all', ar: 'كل الأصناف', en: 'All Items', icon: UtensilsCrossed },
  { id: 'breakfast', ar: 'الإفطار', en: 'Breakfast', icon: Sun },
  { id: 'lunch', ar: 'الغداء', en: 'Lunch', icon: Sunset },
  { id: 'dinner', ar: 'العشاء', en: 'Dinner', icon: Moon },
];

function hasMealTime(product: ProductItem, meal: MealTime | 'all'): boolean {
  if (meal === 'all') return true;
  return (product.mealTimes || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .includes(meal);
}

function normalizeSearchText(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '') // strip Arabic diacritics & tatweel
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isOrderableProduct(p: ProductItem): boolean {
  return p.isAvailable && p.priceYer > 0 && p.priceConfirmed;
}

export function renderPriceMeta(p: ProductItem, lang: Language) {
  if (p.priceYer > 0 && p.priceConfirmed) {
    return {
      approved: true,
      label: formatYer(p.priceYer, lang),
      sub: '',
    };
  }
  if (p.suggestedPriceYer > 0) {
    return {
      approved: false,
      label: `${t(lang, 'سعر مقترح:', 'Proposed:')} ${formatYer(p.suggestedPriceYer, lang)}`,
      sub: t(lang, 'مقترح – بانتظار اعتماد الإدارة', 'Proposed – Awaiting Admin Approval'),
    };
  }
  return {
    approved: false,
    label: t(lang, 'بانتظار اعتماد السعر', 'Pending price approval'),
    sub: t(lang, 'لم يُعتمد السعر الرسمي بعد', 'Official price awaiting confirmation'),
  };
}

function isAllDayProduct(p: ProductItem): boolean {
  const parts = (p.mealTimes || '')
    .split(',')
    .map((s) => s.trim().toLowerCase());
  return parts.includes('breakfast') && parts.includes('lunch') && parts.includes('dinner');
}

function parseJsonOptions(raw?: string): Array<{ labelAr: string; labelEn: string; priceYer: number }> {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item) =>
        item &&
        typeof item === 'object' &&
        (typeof item.labelAr === 'string' || typeof item.labelEn === 'string'),
    );
  } catch {
    return [];
  }
}

export function MenuPage({
  lang,
  categories,
  products,
  selectedCategoryId,
  onSelectCategory,
  onAddToCart,
  onNavigate,
}: MenuPageProps) {
  const [search, setSearch] = useState('');
  const [mealTime, setMealTime] = useState<MealTime | 'all'>('all');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [onlyApproved, setOnlyApproved] = useState(false);
  const contentStartRef = useRef<HTMLDivElement | null>(null);
  const hasMountedRef = useRef(false);

  const scrollToMenuContent = () => {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        const el = contentStartRef.current;
        if (!el) return;
        const headerEl = document.querySelector('header');
        const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 80;
        const targetTop = Math.max(
          0,
          el.getBoundingClientRect().top + window.scrollY - headerHeight - 16,
        );
        window.scrollTo({ top: targetTop, behavior: 'smooth' });
      }, 30);
    });
  };

  // Deduplicate categories defensively by ID and exclude any empty category when browsing
  const uniqueCategories = useMemo(() => {
    const seen = new Set<number>();
    return categories.filter((c) => {
      if (seen.has(c.id)) return false;
      seen.add(c.id);
      return true;
    });
  }, [categories]);

  const categoryMap = useMemo(
    () => new Map(uniqueCategories.map((c) => [c.id, c])),
    [uniqueCategories],
  );

  // Apply secondary toggles & normalized Arabic/English search once so every row count stays synchronized
  const baseMatchingProducts = useMemo(() => {
    const q = normalizeSearchText(search);
    return products.filter((p) => {
      if (onlyFeatured && !p.isFeatured && !p.isPopular) return false;
      if (onlyApproved && !(p.priceYer > 0 && p.priceConfirmed)) return false;
      if (q) {
        const hay = normalizeSearchText(
          `${p.nameAr} ${p.nameEn} ${p.descriptionAr} ${p.descriptionEn} ${p.categoryNameAr || ''} ${p.categoryNameEn || ''}`,
        );
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, onlyFeatured, onlyApproved, search]);

  // Filter strictly by meal time first so food-type categories show ONLY categories with real items in this meal period
  const mealScopedProducts = useMemo(
    () => baseMatchingProducts.filter((p) => hasMealTime(p, mealTime)),
    [baseMatchingProducts, mealTime],
  );

  const visibleCategoriesWithCounts = useMemo(() => {
    const counts = new Map<number, number>();
    for (const p of mealScopedProducts) {
      counts.set(p.categoryId, (counts.get(p.categoryId) || 0) + 1);
    }
    return uniqueCategories
      .filter((c) => (counts.get(c.id) || 0) > 0)
      .map((c) => ({ ...c, itemCount: counts.get(c.id) || 0 }));
  }, [uniqueCategories, mealScopedProducts]);

  // If the selected category has no items in the newly chosen meal time, gracefully fall back to 'all'
  const effectiveCategoryId = useMemo(() => {
    if (selectedCategoryId === 'all') return 'all';
    const exists = visibleCategoriesWithCounts.some((c) => c.id === selectedCategoryId);
    return exists ? selectedCategoryId : 'all';
  }, [selectedCategoryId, visibleCategoriesWithCounts]);

  const activeCategory = useMemo(
    () =>
      effectiveCategoryId === 'all'
        ? null
        : visibleCategoriesWithCounts.find((c) => c.id === effectiveCategoryId) ?? null,
    [effectiveCategoryId, visibleCategoriesWithCounts],
  );

  // Counts on each Meal Time tab update automatically to reflect the active food-type filter (or all matching items)
  const mealCounts = useMemo(() => {
    const scoped =
      effectiveCategoryId === 'all'
        ? baseMatchingProducts
        : baseMatchingProducts.filter((p) => p.categoryId === effectiveCategoryId);
    return {
      all: scoped.length,
      breakfast: scoped.filter((p) => hasMealTime(p, 'breakfast')).length,
      lunch: scoped.filter((p) => hasMealTime(p, 'lunch')).length,
      dinner: scoped.filter((p) => hasMealTime(p, 'dinner')).length,
    };
  }, [baseMatchingProducts, effectiveCategoryId]);

  const filtered = useMemo(
    () =>
      effectiveCategoryId === 'all'
        ? mealScopedProducts
        : mealScopedProducts.filter((p) => p.categoryId === effectiveCategoryId),
    [mealScopedProducts, effectiveCategoryId],
  );

  const activeMealObj = MEAL_TIME_TABS.find((m) => m.id === mealTime) ?? MEAL_TIME_TABS[0];

  const hasActiveFilters =
    mealTime !== 'all' ||
    effectiveCategoryId !== 'all' ||
    search.trim().length > 0 ||
    onlyFeatured ||
    onlyApproved;

  const resetAll = () => {
    setMealTime('all');
    onSelectCategory('all');
    setSearch('');
    setOnlyFeatured(false);
    setOnlyApproved(false);
    scrollToMenuContent();
  };

  // Scroll smoothly to the selected category showcase when navigating from another page with a preset category
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      if (selectedCategoryId !== 'all') {
        scrollToMenuContent();
      }
      return;
    }
    if (selectedCategoryId !== 'all') {
      scrollToMenuContent();
    }
  }, [selectedCategoryId]);

  const handleMealSelect = (nextMeal: MealTime | 'all') => {
    setMealTime(nextMeal);
    scrollToMenuContent();
  };

  const handleCategorySelect = (id: number | 'all') => {
    onSelectCategory(id);
    scrollToMenuContent();
  };

  const activeParentCategory =
    activeCategory && activeCategory.parentCategoryId
      ? categoryMap.get(activeCategory.parentCategoryId) ?? null
      : null;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#E5DAC8] pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-[#9E7405]">
            {t(lang, 'مطاعم ومطابخ المراسيم · عدن', 'Al Marasim Restaurants · Aden')}
          </p>
          <h1 className="font-display text-4xl font-bold text-[#3F2312]">
            {t(lang, 'قائمة الطعام', 'Our Menu')}
          </h1>
          <p className="text-sm text-[#6E4F3D] max-w-2xl">
            {t(
              lang,
              'اختر وقت الوجبة (الإفطار، الغداء، العشاء) أو تصفّح مباشرة حسب نوع الطعام. لا يُسمح بالطلب الإلكتروني إلا للأصناف المعتمدة رسميًا من الإدارة.',
              'Filter by meal period (Breakfast, Lunch, Dinner) or browse directly by food category. Online ordering is enabled only for admin-approved official prices.',
            )}
          </p>
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#6E4F3D] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={
              activeCategory
                ? t(
                    lang,
                    `ابحث داخل ${activeCategory.nameAr}...`,
                    `Search in ${activeCategory.nameEn}...`,
                  )
                : t(lang, 'ابحث عن أي صنف...', 'Search dishes...')
            }
            className="w-full ps-9 pe-3 py-2.5 bg-white border border-[#E5DAC8] rounded-lg text-sm text-[#24140B] placeholder:text-[#6E4F3D]/60 focus:outline-none focus:border-[#EBB827]"
          />
        </div>
      </div>

      {/* Separated Filter Panel: Row 1 = Meal Time | Row 2 = Food Categories */}
      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-4 sm:p-5 space-y-4">
        {/* Row 1: Meal Times */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 sm:gap-4">
          <span className="text-xs font-bold text-[#3F2312] shrink-0 sm:w-24">
            {t(lang, 'وقت الوجبة:', 'Meal Time:')}
          </span>
          <div className="flex items-center gap-1.5 bg-[#F3EDE2] p-1 rounded-xl overflow-x-auto max-w-full">
            {MEAL_TIME_TABS.map((mt) => {
              const Icon = mt.icon;
              const active = mealTime === mt.id;
              const count = mealCounts[mt.id];
              return (
                <button
                  key={mt.id}
                  type="button"
                  onClick={() => handleMealSelect(mt.id)}
                  className={`flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#3F2312] text-[#EBB827] shadow-sm'
                      : 'text-[#3F2312] hover:bg-white/75'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{t(lang, mt.ar, mt.en)}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      active ? 'text-[#FAF7F2]/85' : 'text-[#6E4F3D]'
                    }`}
                  >
                    ({count})
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Row 2: Food Type Categories */}
        <div className="pt-4 border-t border-[#E5DAC8]/80 flex flex-col sm:flex-row sm:items-start gap-2.5 sm:gap-4">
          <span className="text-xs font-bold text-[#3F2312] shrink-0 sm:w-24 sm:pt-2">
            {t(lang, 'نوع الطعام:', 'Category:')}
          </span>
          <div className="flex items-center gap-2 overflow-x-auto sm:flex-wrap pb-1 sm:pb-0 max-w-full">
            <button
              type="button"
              onClick={() => handleCategorySelect('all')}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                effectiveCategoryId === 'all'
                  ? 'bg-[#EBB827] text-[#24140B] font-bold shadow-sm'
                  : 'bg-[#FAF7F2] border border-[#E5DAC8] text-[#3F2312] hover:bg-[#F3EDE2]'
              }`}
            >
              {t(lang, 'جميع الأقسام', 'All Categories')}{' '}
              <span className="tabular-nums opacity-85">({mealScopedProducts.length})</span>
            </button>
            {visibleCategoriesWithCounts.map((cat) => {
              const isSelected = effectiveCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleCategorySelect(cat.id)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EBB827] text-[#24140B] font-bold shadow-sm'
                      : 'bg-[#FAF7F2] border border-[#E5DAC8] text-[#3F2312] hover:bg-[#F3EDE2]'
                  }`}
                >
                  {t(lang, cat.nameAr, cat.nameEn)}{' '}
                  <span className={`tabular-nums ${isSelected ? 'opacity-80' : 'text-[#6E4F3D]'}`}>
                    ({cat.itemCount})
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Anchor target for smooth category navigation scroll */}
      <div ref={contentStartRef} id="menu-category-content" className="scroll-mt-24 space-y-5">
        {/* Selected Category Showcase Card (Image + Title + Description) */}
        {activeCategory && (
          <div className="bg-white border border-[#E5DAC8] rounded-2xl overflow-hidden flex flex-col sm:flex-row items-stretch shadow-sm">
            {activeCategory.imageUrl && (
              <div className="sm:w-52 aspect-[16/10] sm:aspect-auto bg-[#24140B] shrink-0 overflow-hidden">
                <SmartImage
                  src={activeCategory.imageUrl}
                  alt={t(lang, activeCategory.nameAr, activeCategory.nameEn)}
                  fallbackTitle={t(lang, activeCategory.nameAr, activeCategory.nameEn)}
                  categoryHint={`${activeCategory.nameAr} ${activeCategory.nameEn}`}
                  className="w-full h-full object-cover"
                />
              </div>
            )}
            <div className="p-5 flex-1 flex flex-col justify-center space-y-1.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-[#9E7405]">
                {activeParentCategory && (
                  <>
                    <span>{t(lang, activeParentCategory.nameAr, activeParentCategory.nameEn)}</span>
                    <span>/</span>
                  </>
                )}
                <span>{t(lang, activeMealObj.ar, activeMealObj.en)}</span>
                <span>·</span>
                <span className="tabular-nums text-[#6E4F3D]">
                  {filtered.length} {t(lang, 'صنف', 'items')}
                </span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
                {t(lang, activeCategory.nameAr, activeCategory.nameEn)}
              </h2>
              {(activeCategory.descriptionAr || activeCategory.descriptionEn) && (
                <p className="text-sm text-[#6E4F3D] leading-relaxed max-w-2xl">
                  {t(lang, activeCategory.descriptionAr, activeCategory.descriptionEn)}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Selected Section Heading & Secondary Toggles */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {!activeCategory && (
              <h2 className="font-display text-2xl font-bold text-[#3F2312]">
                {t(lang, activeMealObj.ar, activeMealObj.en)}
              </h2>
            )}
            <span className="text-xs text-[#6E4F3D] tabular-nums">
              ({filtered.length} {t(lang, 'صنف', 'items')})
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAll}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E7405] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>{t(lang, 'عرض كل الأصناف', 'Show All Items')}</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#6E4F3D]">
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyFeatured}
                onChange={(e) => setOnlyFeatured(e.target.checked)}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'المميزة فقط', 'Featured only')}</span>
            </label>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <input
                type="checkbox"
                checked={onlyApproved}
                onChange={(e) => setOnlyApproved(e.target.checked)}
                className="accent-[#3F2312]"
              />
              <span>{t(lang, 'المعتمدة للطلب فقط', 'Orderable (approved price)')}</span>
            </label>
          </div>
        </div>

        {/* Smooth Animated Product Grid (min-height prevents footer jumping into view) */}
        <div className="min-h-[55vh]">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${mealTime}-${effectiveCategoryId}-${onlyFeatured}-${onlyApproved}-${normalizeSearchText(search)}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
          {filtered.length === 0 ? (
            <div className="bg-white border border-[#E5DAC8] rounded-2xl p-14 text-center space-y-3">
              <UtensilsCrossed className="w-10 h-10 text-[#9E7405] mx-auto" strokeWidth={1.5} />
              <h3 className="text-lg font-bold text-[#3F2312]">
                {t(lang, 'لا توجد أصناف مطابقة داخل هذا القسم', 'No dishes match your selection')}
              </h3>
              <p className="text-xs text-[#6E4F3D]">
                {t(
                  lang,
                  'جرّب اختيار وقت وجبة آخر أو مسح كلمة البحث لعرض جميع الأصناف المتوفرة.',
                  'Try selecting another meal period or clearing search terms to view available dishes.',
                )}
              </p>
              <button
                type="button"
                onClick={resetAll}
                className="px-5 py-2.5 bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] text-xs font-semibold rounded-lg cursor-pointer"
              >
                {t(lang, 'عرض جميع الأصناف', 'View All Items')}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((product) => {
                const priceInfo = renderPriceMeta(product, lang);
                const canOrder = isOrderableProduct(product);
                return (
                  <article
                    key={product.id}
                    className="group bg-white border border-[#E5DAC8] rounded-xl overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-md"
                  >
                    <button
                      type="button"
                      onClick={() => onNavigate(`/dish/${product.slug}`)}
                      className="relative aspect-[4/3] w-full overflow-hidden bg-[#24140B] cursor-pointer text-start"
                    >
                      <SmartImage
                        src={product.imageUrl}
                        alt={t(lang, product.nameAr, product.nameEn)}
                        fallbackTitle={t(lang, product.nameAr, product.nameEn)}
                        categoryHint={`${product.categoryNameAr || ''} ${product.categoryNameEn || ''} ${product.nameAr}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                      {!product.isAvailable && (
                        <div className="absolute inset-0 bg-[#24140B]/65 flex items-center justify-center">
                          <span className="text-sm font-semibold text-[#FAF7F2]">
                            {t(lang, 'غير متوفر حاليًا', 'Currently Unavailable')}
                          </span>
                        </div>
                      )}
                    </button>
                    <div className="p-5 flex-1 flex flex-col">
                      <div className="text-xs text-[#6E4F3D] mb-1.5 flex flex-wrap items-center gap-x-1.5">
                        <span>{t(lang, product.categoryNameAr || '', product.categoryNameEn || '')}</span>
                        {isAllDayProduct(product) && (
                          <>
                            <span>·</span>
                            <span className="text-[#6E4F3D] font-medium">{t(lang, 'طوال اليوم', 'All Day')}</span>
                          </>
                        )}
                        {product.isNew && (
                          <>
                            <span>·</span>
                            <span className="text-emerald-800 font-semibold">{t(lang, 'جديد', 'New')}</span>
                          </>
                        )}
                        {product.isPopular && (
                          <>
                            <span>·</span>
                            <span className="text-[#9E7405] font-semibold">{t(lang, 'الأكثر طلبًا', 'Popular')}</span>
                          </>
                        )}
                        {product.isDraftSample && (
                          <>
                            <span>·</span>
                            <span>{t(lang, 'عينة توضيحية', 'Sample')}</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onNavigate(`/dish/${product.slug}`)}
                        className="text-start cursor-pointer"
                      >
                        <h3 className="text-base font-bold text-[#3F2312] group-hover:text-[#9E7405] transition-colors">
                          {t(lang, product.nameAr, product.nameEn)}
                        </h3>
                      </button>
                      <p className="text-sm text-[#6E4F3D] mt-1.5 line-clamp-2 flex-1 leading-relaxed">
                        {t(lang, product.descriptionAr, product.descriptionEn)}
                      </p>
                      <div className="mt-5 pt-4 border-t border-[#E5DAC8]/80 flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          {priceInfo.approved ? (
                            <span className="text-base font-bold text-[#3F2312] tabular-nums block">
                              {priceInfo.label}
                            </span>
                          ) : (
                            <>
                              <span className="text-xs font-semibold text-amber-900 tabular-nums block">
                                {priceInfo.label}
                              </span>
                              <span className="text-[10px] text-[#6E4F3D] block">
                                {priceInfo.sub}
                              </span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={!canOrder}
                          onClick={() => onAddToCart(product)}
                          className="px-3.5 py-2 bg-[#3F2312] hover:bg-[#24140B] disabled:opacity-35 disabled:cursor-not-allowed text-[#FAF7F2] text-xs font-semibold rounded-lg transition-colors inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-3.5 h-3.5 text-[#EBB827]" />
                          <span>
                            {canOrder
                              ? t(lang, 'إضافة للسلة', 'Add to Cart')
                              : t(lang, 'بانتظار الاعتماد', 'Pending')}
                          </span>
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </motion.div>
      </AnimatePresence>
      </div>
      </div>
    </div>
  );
}

interface CategoriesPageProps {
  lang: Language;
  categories: CategoryItem[];
  products: ProductItem[];
  onSelectCategory: (id: number) => void;
  onNavigate: (path: string) => void;
}

export function CategoriesPage({
  lang,
  categories,
  products,
  onSelectCategory,
  onNavigate,
}: CategoriesPageProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      <div className="space-y-2 border-b border-[#E5DAC8] pb-6">
        <p className="text-xs font-medium text-[#9E7405]">
          {t(lang, 'تصفح حسب التصنيف', 'Browse by Section')}
        </p>
        <h1 className="font-display text-4xl font-bold text-[#3F2312]">
          {t(lang, 'أقسام الطعام', 'Food Categories')}
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {categories
          .map((cat) => {
            const childIds = new Set(
              categories.filter((c) => c.parentCategoryId === cat.id).map((c) => c.id),
            );
            const count = products.filter(
              (p) => p.categoryId === cat.id || childIds.has(p.categoryId),
            ).length;
            return { cat, count };
          })
          .filter(({ count }) => count > 0)
          .map(({ cat, count }) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                onSelectCategory(cat.id);
                onNavigate('/menu');
              }}
              className="group bg-white border border-[#E5DAC8] rounded-2xl overflow-hidden text-start cursor-pointer hover:shadow-md transition-shadow flex flex-col"
            >
              <div className="aspect-[16/10] bg-[#24140B] overflow-hidden">
                <SmartImage
                  src={cat.imageUrl}
                  alt={t(lang, cat.nameAr, cat.nameEn)}
                  fallbackTitle={t(lang, cat.nameAr, cat.nameEn)}
                  categoryHint={`${cat.nameAr} ${cat.nameEn}`}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5 space-y-1.5">
                <div className="text-xs text-[#9E7405] tabular-nums">
                  {count} {t(lang, 'أصناف', 'dishes')}
                </div>
                <h2 className="font-display text-xl font-bold text-[#3F2312] group-hover:text-[#9E7405] transition-colors">
                  {t(lang, cat.nameAr, cat.nameEn)}
                </h2>
                <p className="text-xs text-[#6E4F3D] line-clamp-2">
                  {t(lang, cat.descriptionAr, cat.descriptionEn)}
                </p>
              </div>
            </button>
          ))}
      </div>
    </div>
  );
}

interface FoodDetailsPageProps {
  lang: Language;
  product: ProductItem | undefined;
  related: ProductItem[];
  onAddToCart: (product: ProductItem, qty: number, note: string) => void;
  onNavigate: (path: string) => void;
}

export function FoodDetailsPage({
  lang,
  product,
  related,
  onAddToCart,
  onNavigate,
}: FoodDetailsPageProps) {
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState('');
  const [selectedSizeIdx, setSelectedSizeIdx] = useState(0);
  const [selectedAddons, setSelectedAddons] = useState<number[]>([]);
  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  if (!product) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold text-[#3F2312]">
          {t(lang, 'الصنف غير موجود', 'Dish Not Found')}
        </h1>
        <button
          type="button"
          onClick={() => onNavigate('/menu')}
          className="px-6 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-sm font-medium rounded-lg cursor-pointer"
        >
          {t(lang, 'العودة إلى القائمة', 'Back to Menu')}
        </button>
      </div>
    );
  }

  const priceInfo = renderPriceMeta(product, lang);
  const canOrder = isOrderableProduct(product);
  const sizeOptions = parseJsonOptions(product.sizesJson);
  const addonOptions = parseJsonOptions(product.addonsJson);
  const chosenSize = sizeOptions[selectedSizeIdx];
  const toggleAddon = (idx: number) =>
    setSelectedAddons((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx],
    );
  const buildCombinedNote = () => {
    const parts: string[] = [];
    if (chosenSize) {
      parts.push(`${t(lang, 'الحجم', 'Size')}: ${t(lang, chosenSize.labelAr, chosenSize.labelEn)}`);
    }
    if (selectedAddons.length > 0) {
      const labels = selectedAddons
        .map((i) => addonOptions[i])
        .filter(Boolean)
        .map((a) => t(lang, a.labelAr, a.labelEn));
      if (labels.length > 0) {
        parts.push(`${t(lang, 'إضافات', 'Add-ons')}: ${labels.join('، ')}`);
      }
    }
    if (note.trim()) parts.push(note.trim());
    return parts.join(' | ');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
      <button
        type="button"
        onClick={() => onNavigate('/menu')}
        className="inline-flex items-center gap-2 text-sm text-[#6E4F3D] hover:text-[#3F2312] cursor-pointer"
      >
        <BackIcon className="w-4 h-4" />
        <span>{t(lang, 'العودة إلى قائمة الطعام', 'Back to Menu')}</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 items-start">
        <div className="rounded-2xl overflow-hidden border border-[#E5DAC8] bg-[#24140B] aspect-[4/3]">
          <SmartImage
            src={product.imageUrl}
            alt={t(lang, product.nameAr, product.nameEn)}
            fallbackTitle={t(lang, product.nameAr, product.nameEn)}
            categoryHint={`${product.categoryNameAr || ''} ${product.categoryNameEn || ''} ${product.nameAr}`}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="text-xs text-[#6E4F3D]">
            <span>{t(lang, product.categoryNameAr || '', product.categoryNameEn || '')}</span>
            {isAllDayProduct(product) && (
              <>
                <span className="mx-1.5">·</span>
                <span>{t(lang, 'طوال اليوم', 'All Day')}</span>
              </>
            )}
            {product.prepTimeMinutes > 0 && (
              <>
                <span className="mx-1.5">·</span>
                <span className="inline-flex items-center gap-1 tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#9E7405]" />
                  {product.prepTimeMinutes} {t(lang, 'دقيقة تحضير', 'min prep')}
                </span>
              </>
            )}
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#3F2312]">
            {t(lang, product.nameAr, product.nameEn)}
          </h1>

          {priceInfo.approved ? (
            <div className="text-2xl font-bold text-[#9E7405] tabular-nums">
              {priceInfo.label}
            </div>
          ) : (
            <div className="text-sm font-semibold text-amber-900 bg-amber-50 border border-amber-200 px-4 py-3 rounded-lg space-y-0.5">
              <div className="tabular-nums">{priceInfo.label}</div>
              <div className="text-xs font-normal text-amber-800">
                {t(
                  lang,
                  'السعر مقترح وقيد اعتماد إدارة المطعم — لا يمكن إتمام الطلب بهذا السعر قبل الاعتماد الرسمي.',
                  'Proposed price pending management approval — online ordering is locked until confirmed.',
                )}
              </div>
            </div>
          )}

          <p className="text-base text-[#6E4F3D] leading-relaxed">
            {t(lang, product.descriptionAr, product.descriptionEn)}
          </p>

          {sizeOptions.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-[#3F2312]">
                {t(lang, 'الأحجام المتوفرة', 'Available Sizes')}
              </div>
              <div className="flex flex-wrap gap-2">
                {sizeOptions.map((sz, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedSizeIdx(idx)}
                    className={`px-3.5 py-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      selectedSizeIdx === idx
                        ? 'bg-[#3F2312] border-[#3F2312] text-[#EBB827]'
                        : 'bg-[#FAF7F2] border-[#E5DAC8] text-[#3F2312] hover:bg-[#F3EDE2]'
                    }`}
                  >
                    {t(lang, sz.labelAr, sz.labelEn)}
                    {sz.priceYer > 0 && (
                      <span className="ms-1.5 tabular-nums opacity-85">
                        (+{formatYer(sz.priceYer, lang)})
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {addonOptions.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-semibold text-[#3F2312]">
                {t(lang, 'الإضافات الاختيارية', 'Optional Add-ons')}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {addonOptions.map((ad, idx) => {
                  const active = selectedAddons.includes(idx);
                  return (
                    <label
                      key={idx}
                      className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#FAF7F2] border-[#EBB827] text-[#3F2312] font-semibold'
                          : 'bg-white border-[#E5DAC8] text-[#6E4F3D] hover:bg-[#FAF7F2]'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={active}
                          onChange={() => toggleAddon(idx)}
                          className="accent-[#3F2312]"
                        />
                        {t(lang, ad.labelAr, ad.labelEn)}
                      </span>
                      {ad.priceYer > 0 && (
                        <span className="tabular-nums text-[#9E7405]">
                          +{formatYer(ad.priceYer, lang)}
                        </span>
                      )}
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          {(product.notesAr || product.notesEn) && (
            <div className="text-xs text-[#6E4F3D] bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg px-4 py-3">
              {t(lang, product.notesAr, product.notesEn)}
            </div>
          )}

          {canOrder && (
            <>
              <div className="space-y-2">
                <label className="block text-sm font-medium text-[#3F2312]">
                  {t(lang, 'ملاحظات خاصة على الطلب (اختياري)', 'Special Notes (Optional)')}
                </label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  rows={2}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <div className="flex items-center gap-3 bg-[#F3EDE2] rounded-lg p-1">
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.max(1, q - 1))}
                    className="w-9 h-9 flex items-center justify-center rounded-md text-[#3F2312] hover:bg-white cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-8 text-center font-bold text-[#3F2312] tabular-nums">{qty}</span>
                  <button
                    type="button"
                    onClick={() => setQty((q) => Math.min(50, q + 1))}
                    className="w-9 h-9 flex items-center justify-center rounded-md text-[#3F2312] hover:bg-white cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, qty, buildCombinedNote());
                    setQty(1);
                    setNote('');
                    setSelectedAddons([]);
                  }}
                  className="flex-1 py-3 px-6 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold text-sm rounded-lg transition-colors cursor-pointer tabular-nums"
                >
                  {`${t(lang, 'أضف إلى السلة', 'Add to Cart')} · ${formatYer(product.priceYer * qty, lang)}`}
                </button>
              </div>
            </>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <section className="space-y-6 pt-8 border-t border-[#E5DAC8]">
          <h2 className="font-display text-2xl font-bold text-[#3F2312]">
            {t(lang, 'أطباق أخرى في نفس القسم', 'More in This Section')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {related.slice(0, 3).map((item) => {
              const rPrice = renderPriceMeta(item, lang);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(`/dish/${item.slug}`)}
                  className="bg-white border border-[#E5DAC8] rounded-xl overflow-hidden text-start hover:shadow-md transition-shadow cursor-pointer"
                >
                  <div className="aspect-[4/3] bg-[#24140B]">
                    <SmartImage
                      src={item.imageUrl}
                      alt={t(lang, item.nameAr, item.nameEn)}
                      fallbackTitle={t(lang, item.nameAr, item.nameEn)}
                      categoryHint={`${item.categoryNameAr || ''} ${item.categoryNameEn || ''} ${item.nameAr}`}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-4 flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-[#3F2312] line-clamp-1">
                      {t(lang, item.nameAr, item.nameEn)}
                    </span>
                    <span className="text-xs font-bold text-[#9E7405] tabular-nums shrink-0">
                      {rPrice.approved ? rPrice.label : t(lang, 'قيد الاعتماد', 'Pending')}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
