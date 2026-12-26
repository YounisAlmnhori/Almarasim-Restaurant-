import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, MapPin, Clock, Plus, ExternalLink, Utensils } from 'lucide-react';
import type {
  CategoryItem,
  GalleryPhoto,
  Language,
  OfferItem,
  ProductItem,
  PublicBranch,
  WebsiteSettingsMap,
} from '../../lib/types.ts';
import { LOGO_PATH, t } from '../../lib/i18n.ts';
import { formatYer } from '../../lib/whatsapp.ts';
import { SmartImage } from '../ui/SmartImage.tsx';
import { isOrderableProduct, renderPriceMeta } from './MenuPage.tsx';

interface HomePageProps {
  lang: Language;
  settings: Partial<WebsiteSettingsMap>;
  categories: CategoryItem[];
  products: ProductItem[];
  offers: OfferItem[];
  branches: PublicBranch[];
  onNavigate: (path: string) => void;
  onAddToCart: (product: ProductItem) => void;
  onSelectCategory: (categoryId: number) => void;
}

export function HomePage({
  lang,
  settings,
  categories,
  products,
  offers,
  branches,
  onNavigate,
  onAddToCart,
  onSelectCategory,
}: HomePageProps) {
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const featured = products.filter((p) => p.isFeatured && p.isAvailable).slice(0, 6);
  const displayFeatured = featured.length > 0 ? featured : products.slice(0, 6);
  const activeOffer = offers[0];
  const hasDraftItems = products.some((p) => p.isDraftSample) && settings.menu_approved !== 'true';

  let gallery: GalleryPhoto[] = [];
  try {
    gallery = settings.gallery_json ? JSON.parse(settings.gallery_json) : [];
  } catch {
    gallery = [];
  }

  return (
    <div className="space-y-20 md:space-y-24 pb-20">
      {/* HERO SECTION */}
      <section className="relative min-h-[78vh] flex items-center overflow-hidden bg-[#24140B]">
        <img
          src={settings.hero_image_url || '/src/assets/images/hero_yemeni_feast_1798320384362.jpg'}
          alt={t(lang, 'مائدة مطاعم ومطابخ المراسيم في عدن', 'Al Marasim Restaurants Royal Feast')}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          className={`absolute inset-0 ${
            lang === 'ar'
              ? 'bg-gradient-to-l from-[#24140B]/92 via-[#24140B]/72 to-[#24140B]/28'
              : 'bg-gradient-to-r from-[#24140B]/92 via-[#24140B]/72 to-[#24140B]/28'
          }`}
        />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 w-full">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl space-y-6"
          >
            <div className="flex items-center gap-4">
              <img
                src={LOGO_PATH}
                alt="AL MARASIM"
                className="w-16 h-16 md:w-20 md:h-20 rounded-full object-cover bg-white border-2 border-[#EBB827] shadow-lg"
              />
              <div className="text-sm text-[#EBB827] font-medium">
                {t(lang, 'مطاعم ومطابخ المراسيم · عدن', 'Al Marasim Restaurants · Aden')}
              </div>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold text-[#FAF7F2] leading-[1.2] text-balance">
              {t(
                lang,
                settings.hero_title_ar || 'يحبها قلبك.. أصالة المطبخ اليمني بطابع فاخر',
                settings.hero_title_en || 'Authentic Yemeni Hospitality, Crafted to Be Loved',
              )}
            </h1>

            <p className="text-base sm:text-lg text-[#E5DAC8] leading-relaxed max-w-xl">
              {t(
                lang,
                settings.hero_subtitle_ar ||
                  'في قلب محافظة عدن، نجمع بين عراقة مطابخ المراسيم وفخامة الضيافة المعاصرة في فرعي خور مكسر والمنصورة.',
                settings.hero_subtitle_en ||
                  'In the heart of Aden, Al Marasim unites centuries-old Yemeni culinary craft with refined dining across Khormaksar and Al Mansoura.',
              )}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/menu')}
                className="px-7 py-3.5 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold text-sm rounded-lg transition-colors flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <span>{t(lang, 'استعراض قائمة الطعام', 'Explore the Menu')}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/checkout')}
                className="px-7 py-3.5 border border-[#FAF7F2]/40 hover:border-[#EBB827] hover:text-[#EBB827] text-[#FAF7F2] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                {t(lang, 'اطلب الآن عبر واتساب', 'Order Now via WhatsApp')}
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Subtle draft menu disclosure when owner hasn't approved menu yet */}
      {hasDraftItems && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20">
          <div className="bg-white border border-[#EBB827]/60 rounded-xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#3F2312] shadow-sm">
            <span>
              {t(
                lang,
                'ملاحظة: الأصناف والأسعار المعروضة حاليًا هي نماذج استرشادية أولية لحين اعتماد المنيو الرسمي من الإدارة.',
                'Notice: Listed dishes and prices are illustrative sample entries pending official menu approval by management.',
              )}
            </span>
            <button
              type="button"
              onClick={() => onNavigate('/admin/login')}
              className="text-[#9E7405] font-semibold hover:underline shrink-0 self-start sm:self-auto cursor-pointer"
            >
              {t(lang, 'إدارة القائمة', 'Manage Menu')}
            </button>
          </div>
        </div>
      )}

      {/* FEATURED DISHES */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10 pb-5 border-b border-[#E5DAC8]">
          <div>
            <p className="text-xs font-medium text-[#9E7405] mb-1.5">
              {t(lang, 'مختارات المراسيم · الأكثر طلبًا', 'Chef Signatures · Most Requested')}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3F2312]">
              {t(lang, 'أشهر الوجبات', 'Signature Dishes')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/menu')}
            className="text-sm font-semibold text-[#3F2312] hover:text-[#9E7405] flex items-center gap-1.5 transition-colors cursor-pointer self-start sm:self-auto"
          >
            <span>{t(lang, 'عرض القائمة الكاملة', 'View Full Menu')}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {displayFeatured.map((product) => {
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
                </button>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs text-[#6E4F3D] mb-1.5">
                    {t(lang, product.categoryNameAr || '', product.categoryNameEn || '')}
                    {product.prepTimeMinutes > 0 && (
                      <>
                        <span className="mx-1.5">·</span>
                        <span className="tabular-nums">
                          {product.prepTimeMinutes} {t(lang, 'دقيقة', 'min')}
                        </span>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/dish/${product.slug}`)}
                    className="text-start cursor-pointer"
                  >
                    <h3 className="text-base font-bold text-[#3F2312] group-hover:text-[#9E7405] transition-colors line-clamp-1">
                      {t(lang, product.nameAr, product.nameEn)}
                    </h3>
                  </button>
                  <p className="text-sm text-[#6E4F3D] mt-2 line-clamp-2 leading-relaxed flex-1">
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
                      className="px-4 py-2 bg-[#3F2312] hover:bg-[#24140B] disabled:opacity-35 disabled:cursor-not-allowed text-[#FAF7F2] text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#EBB827]" />
                      <span>
                        {canOrder
                          ? t(lang, 'أضف للسلة', 'Add to Cart')
                          : t(lang, 'بانتظار الاعتماد', 'Pending')}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* FOOD CATEGORIES */}
      <section className="bg-[#F3EDE2] py-16 md:py-20 border-y border-[#E5DAC8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-medium text-[#9E7405] mb-1.5">
                {t(lang, 'تشكيلة المطبخ اليمني', 'Culinary Sections')}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3F2312]">
                {t(lang, 'أقسام الطعام', 'Food Categories')}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/categories')}
              className="text-sm font-semibold text-[#3F2312] hover:text-[#9E7405] flex items-center gap-1.5 cursor-pointer"
            >
              <span>{t(lang, 'جميع الأقسام', 'All Categories')}</span>
              <ArrowIcon className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  onSelectCategory(cat.id);
                  onNavigate('/menu');
                }}
                className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-[#24140B] text-start cursor-pointer"
              >
                <SmartImage
                  src={cat.imageUrl}
                  alt={t(lang, cat.nameAr, cat.nameEn)}
                  fallbackTitle={t(lang, cat.nameAr, cat.nameEn)}
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#24140B]/90 via-[#24140B]/30 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5">
                  <h3 className="font-display text-xl font-bold text-[#FAF7F2] group-hover:text-[#EBB827] transition-colors">
                    {t(lang, cat.nameAr, cat.nameEn)}
                  </h3>
                  <p className="text-xs text-[#E5DAC8]/90 mt-1 line-clamp-1">
                    {t(lang, cat.descriptionAr, cat.descriptionEn)}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ACTIVE OFFER HIGHLIGHT & STORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {activeOffer && (
          <div className="bg-[#3F2312] text-[#FAF7F2] rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch">
            <div className="relative min-h-[280px] lg:min-h-full">
              <SmartImage
                src={activeOffer.imageUrl}
                alt={t(lang, activeOffer.titleAr, activeOffer.titleEn)}
                fallbackTitle={t(lang, activeOffer.titleAr, activeOffer.titleEn)}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="p-8 sm:p-12 flex flex-col justify-center space-y-5">
              <div className="text-xs font-medium text-[#EBB827]">
                {t(lang, 'العروض الحالية', 'Featured Offer')}
                {activeOffer.isDraftSample && (
                  <>
                    <span className="mx-1.5">·</span>
                    <span>{t(lang, 'عرض تجريبي', 'Sample')}</span>
                  </>
                )}
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-snug">
                {t(lang, activeOffer.titleAr, activeOffer.titleEn)}
              </h2>
              <p className="text-sm sm:text-base text-[#E5DAC8] leading-relaxed">
                {t(lang, activeOffer.descriptionAr, activeOffer.descriptionEn)}
              </p>
              <div className="flex items-baseline gap-4 pt-1">
                <span className="text-2xl font-bold text-[#EBB827] tabular-nums">
                  {formatYer(activeOffer.offerPriceYer, lang)}
                </span>
                {activeOffer.originalPriceYer > activeOffer.offerPriceYer && (
                  <span className="text-sm text-[#E5DAC8]/60 line-through tabular-nums">
                    {formatYer(activeOffer.originalPriceYer, lang)}
                  </span>
                )}
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('/offers')}
                  className="px-6 py-3 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold text-sm rounded-lg transition-colors cursor-pointer"
                >
                  {t(lang, 'استعراض جميع العروض', 'View All Offers')}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ABOUT STORY */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 flex justify-center">
            <div className="p-8 bg-white border border-[#E5DAC8] rounded-2xl max-w-sm w-full text-center space-y-4">
              <img
                src={LOGO_PATH}
                alt="AL MARASIM"
                className="w-40 h-40 mx-auto rounded-full object-cover bg-white border-4 border-[#EBB827]"
              />
              <div className="font-display text-2xl font-bold text-[#3F2312]">
                {t(lang, 'يحبها قلبك', 'Loved by Heart')}
              </div>
              <div className="text-xs text-[#6E4F3D]">
                {t(lang, 'خور مكسر · المنصورة · محافظة عدن', 'Khormaksar · Al Mansoura · Aden')}
              </div>
            </div>
          </div>
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#9E7405]">
              <Utensils className="w-4 h-4" />
              <span>{t(lang, 'عن مطاعم ومطابخ المراسيم', 'Our Heritage')}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3F2312]">
              {t(
                lang,
                settings.about_title_ar || 'حكاية المراسيم في عدن',
                settings.about_title_en || 'The Story of Al Marasim in Aden',
              )}
            </h2>
            <p className="text-base text-[#6E4F3D] leading-relaxed max-w-2xl">
              {t(
                lang,
                settings.about_story_ar || '',
                settings.about_story_en || '',
              )}
            </p>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="text-sm font-semibold text-[#3F2312] hover:text-[#9E7405] border-b-2 border-[#EBB827] pb-1 transition-colors cursor-pointer"
              >
                {t(lang, 'اعرف المزيد عن المراسيم', 'Read Our Full Story')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BRANCHES SECTION */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="pb-5 mb-8 border-b border-[#E5DAC8] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#9E7405] mb-1.5">
              {t(lang, 'خدمة وتوصيل في عدن', 'Serving Across Aden')}
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-[#3F2312]">
              {t(lang, 'فروعنا', 'Our Branches')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/branches')}
            className="text-sm font-semibold text-[#3F2312] hover:text-[#9E7405] flex items-center gap-1.5 cursor-pointer"
          >
            <span>{t(lang, 'تفاصيل الفروع والخرائط', 'Branch Details & Maps')}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          {branches.map((branch) => (
            <div
              key={branch.id}
              className="bg-white border border-[#E5DAC8] rounded-xl p-6 sm:p-8 flex flex-col justify-between space-y-5"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-2xl font-bold text-[#3F2312]">
                    {t(lang, branch.nameAr, branch.nameEn)}
                  </h3>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      branch.whatsappReady ? 'text-emerald-800' : 'text-amber-800'
                    }`}
                  >
                    {branch.whatsappReady
                      ? t(lang, 'الطلب عبر واتساب متاح', 'WhatsApp Ready')
                      : t(lang, 'قيد إعداد رقم واتساب', 'WhatsApp Setup Pending')}
                  </span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-[#6E4F3D]">
                  <MapPin className="w-4 h-4 text-[#9E7405] shrink-0 mt-0.5" />
                  <span>{t(lang, branch.addressAr, branch.addressEn)}</span>
                </div>
                <div className="flex items-start gap-2.5 text-sm text-[#6E4F3D]">
                  <Clock className="w-4 h-4 text-[#9E7405] shrink-0 mt-0.5" />
                  <span>{t(lang, branch.openingHoursAr, branch.openingHoursEn)}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#E5DAC8] flex flex-wrap items-center gap-3">
                {branch.mapsUrl && (
                  <a
                    href={branch.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2 text-xs font-semibold text-[#3F2312] border border-[#E5DAC8] hover:border-[#3F2312] rounded-lg transition-colors inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>{t(lang, 'الموقع على الخريطة', 'Open in Maps')}</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => onNavigate('/menu')}
                  className="px-4 py-2 text-xs font-semibold bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] rounded-lg transition-colors cursor-pointer"
                >
                  {t(lang, 'اطلب من هذا الفرع', 'Order from Branch')}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* GALLERY PREVIEW */}
      {gallery.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4 mb-8 pb-4 border-b border-[#E5DAC8]">
            <h2 className="font-display text-3xl font-bold text-[#3F2312]">
              {t(lang, 'معرض الصور', 'Gallery')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('/gallery')}
              className="text-sm font-semibold text-[#3F2312] hover:text-[#9E7405] cursor-pointer"
            >
              {t(lang, 'عرض المعرض كاملًا', 'View Full Gallery')}
            </button>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {gallery.slice(0, 6).map((photo, idx) => (
              <div
                key={idx}
                className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#F3EDE2] group"
              >
                <SmartImage
                  src={photo.url}
                  alt={t(lang, photo.captionAr, photo.captionEn)}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
