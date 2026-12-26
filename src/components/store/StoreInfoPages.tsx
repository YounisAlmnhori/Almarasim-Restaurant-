import { useState, type FormEvent } from 'react';
import { MapPin, Clock, Phone, ExternalLink, Send, CheckCircle2 } from 'lucide-react';
import type {
  GalleryPhoto,
  Language,
  OfferItem,
  PublicBranch,
  WebsiteSettingsMap,
} from '../../lib/types.ts';
import { LOGO_PATH, t } from '../../lib/i18n.ts';
import { formatYer } from '../../lib/whatsapp.ts';
import { SmartImage } from '../ui/SmartImage.tsx';

export function OffersPage({
  lang,
  offers,
  onNavigate,
}: {
  lang: Language;
  offers: OfferItem[];
  onNavigate: (path: string) => void;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      <div className="space-y-2 border-b border-[#E5DAC8] pb-6">
        <p className="text-xs font-medium text-[#9E7405]">
          {t(lang, 'مزايا وباقات موسمية', 'Seasonal Promotions')}
        </p>
        <h1 className="font-display text-4xl font-bold text-[#3F2312]">
          {t(lang, 'العروض الحالية', 'Current Offers')}
        </h1>
      </div>

      {offers.length === 0 ? (
        <div className="bg-white border border-[#E5DAC8] rounded-2xl p-14 text-center space-y-3">
          <p className="text-lg font-bold text-[#3F2312]">
            {t(lang, 'لا توجد عروض نشطة حاليًا', 'No active offers at the moment')}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/menu')}
            className="px-6 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-sm font-medium rounded-lg cursor-pointer"
          >
            {t(lang, 'تصفح قائمة الطعام', 'Explore the Menu')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {offers.map((offer) => (
            <article
              key={offer.id}
              className="bg-white border border-[#E5DAC8] rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/9] bg-[#F3EDE2]">
                <SmartImage
                  src={offer.imageUrl}
                  alt={t(lang, offer.titleAr, offer.titleEn)}
                  fallbackTitle={t(lang, offer.titleAr, offer.titleEn)}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <div className="text-xs text-[#6E4F3D]">
                    {offer.startsAt && offer.endsAt
                      ? `${offer.startsAt} — ${offer.endsAt}`
                      : t(lang, 'عرض محدود', 'Limited Offer')}
                    {offer.isDraftSample && (
                      <>
                        <span className="mx-1.5">·</span>
                        <span>{t(lang, 'نموذج تجريبي', 'Sample')}</span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-2xl font-bold text-[#3F2312]">
                    {t(lang, offer.titleAr, offer.titleEn)}
                  </h2>
                  <p className="text-sm text-[#6E4F3D] leading-relaxed">
                    {t(lang, offer.descriptionAr, offer.descriptionEn)}
                  </p>
                </div>
                <div className="pt-4 border-t border-[#E5DAC8] flex items-center justify-between">
                  <div className="flex items-baseline gap-3">
                    <span className="text-xl font-bold text-[#3F2312] tabular-nums">
                      {formatYer(offer.offerPriceYer, lang)}
                    </span>
                    {offer.originalPriceYer > offer.offerPriceYer && (
                      <span className="text-sm text-[#6E4F3D]/70 line-through tabular-nums">
                        {formatYer(offer.originalPriceYer, lang)}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/menu')}
                    className="px-4 py-2 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] text-xs font-bold rounded-lg transition-colors cursor-pointer"
                  >
                    {t(lang, 'اطلب الآن', 'Order Now')}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function AboutPage({
  lang,
  settings,
  onNavigate,
}: {
  lang: Language;
  settings: Partial<WebsiteSettingsMap>;
  onNavigate: (path: string) => void;
}) {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-12">
      <div className="text-center space-y-4">
        <img
          src={LOGO_PATH}
          alt="AL MARASIM"
          className="w-28 h-28 mx-auto rounded-full object-cover bg-white border-4 border-[#EBB827]"
        />
        <p className="text-xs font-medium text-[#9E7405]">
          {t(lang, 'من نحن · عدن، اليمن', 'About Us · Aden, Yemen')}
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#3F2312]">
          {t(
            lang,
            settings.about_title_ar || 'حكاية المراسيم في عدن',
            settings.about_title_en || 'The Story of Al Marasim in Aden',
          )}
        </h1>
      </div>

      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-8 sm:p-12 space-y-6 text-base text-[#6E4F3D] leading-loose">
        <p>{t(lang, settings.about_story_ar || '', settings.about_story_en || '')}</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-[#E5DAC8]">
          <div>
            <h3 className="font-display text-xl font-bold text-[#3F2312] mb-2">
              {t(lang, 'جودة المكونات', 'Fresh Ingredients')}
            </h3>
            <p className="text-sm leading-relaxed">
              {t(
                lang,
                'نختار يوميًا أجود اللحوم الطازجة والأرز البسمتي طويل الحبة والتوابل اليمنية الأصيلة.',
                'Daily selection of fresh meats, long-grain basmati rice, and traditional Yemeni spice blends.',
              )}
            </p>
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-[#3F2312] mb-2">
              {t(lang, 'فرعان لخدمتكم', 'Two Aden Branches')}
            </h3>
            <p className="text-sm leading-relaxed">
              {t(
                lang,
                'نخدم ضيوفنا في كل من خور مكسر والمنصورة مع توجيه مستقل لكل طلب حسب الفرع المختار.',
                'Dedicated kitchens serving Khormaksar and Al Mansoura with independent branch-based ordering.',
              )}
            </p>
          </div>
          <div>
            <h3 className="font-display text-xl font-bold text-[#3F2312] mb-2">
              {t(lang, 'ضيافة عدنية أصيلة', 'Warm Hospitality')}
            </h3>
            <p className="text-sm leading-relaxed">
              {t(
                lang,
                'سواء كنت تطلب لوليمة عائلية أو وجبة يومية، نعتني بالتفاصيل لتصلك ساخنة ومتقنة.',
                'From grand family feasts to everyday dining, every dish is prepared with care.',
              )}
            </p>
          </div>
        </div>
        <div className="pt-4 text-center">
          <button
            type="button"
            onClick={() => onNavigate('/menu')}
            className="px-7 py-3 bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] text-sm font-semibold rounded-lg transition-colors cursor-pointer"
          >
            {t(lang, 'استعراض قائمة الطعام', 'Browse Our Menu')}
          </button>
        </div>
      </div>
    </div>
  );
}

export function BranchesPage({
  lang,
  branches,
  onNavigate,
}: {
  lang: Language;
  branches: PublicBranch[];
  onNavigate: (path: string) => void;
}) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      <div className="space-y-2 border-b border-[#E5DAC8] pb-6">
        <p className="text-xs font-medium text-[#9E7405]">
          {t(lang, 'محافظة عدن — اليمن', 'Aden Governorate — Yemen')}
        </p>
        <h1 className="font-display text-4xl font-bold text-[#3F2312]">
          {t(lang, 'فروعنا', 'Our Branches')}
        </h1>
        <p className="text-sm text-[#6E4F3D] max-w-2xl">
          {t(
            lang,
            'يتم توجيه كل طلب إلكتروني مباشرة إلى رقم واتساب الفرع الذي يختاره العميل لضمان سرعة التجهيز والتوصيل.',
            'Every online order is routed directly to the WhatsApp number of your selected branch for prompt preparation and delivery.',
          )}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {branches.map((b) => (
          <div
            key={b.id}
            className="bg-white border border-[#E5DAC8] rounded-2xl p-8 space-y-5"
          >
            <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E5DAC8]">
              <h2 className="font-display text-2xl font-bold text-[#3F2312]">
                {t(lang, b.nameAr, b.nameEn)}
              </h2>
              <span
                className={`text-xs font-semibold ${
                  b.whatsappReady ? 'text-emerald-800' : 'text-amber-800'
                }`}
              >
                {b.whatsappReady
                  ? t(lang, 'يستقبل الطلبات', 'Accepting Orders')
                  : t(lang, 'بانتظار ضبط واتساب', 'WhatsApp Pending')}
              </span>
            </div>

            <div className="space-y-3 text-sm text-[#6E4F3D]">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#9E7405] shrink-0 mt-1" />
                <span>{t(lang, b.addressAr, b.addressEn)}</span>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 text-[#9E7405] shrink-0 mt-1" />
                <span>{t(lang, b.openingHoursAr, b.openingHoursEn)}</span>
              </div>
              {b.phone && (
                <div className="flex items-center gap-3">
                  <Phone className="w-4 h-4 text-[#9E7405] shrink-0" />
                  <span dir="ltr" className="tabular-nums">{b.phone}</span>
                </div>
              )}
            </div>

            <div className="pt-4 flex flex-wrap gap-3">
              {b.mapsUrl && (
                <a
                  href={b.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2.5 border border-[#E5DAC8] hover:border-[#3F2312] text-[#3F2312] text-xs font-semibold rounded-lg inline-flex items-center gap-2 transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>{t(lang, 'خرائط Google', 'Google Maps')}</span>
                </a>
              )}
              <button
                type="button"
                onClick={() => onNavigate('/checkout')}
                className="px-5 py-2.5 bg-[#3F2312] hover:bg-[#24140B] text-[#FAF7F2] text-xs font-semibold rounded-lg transition-colors cursor-pointer"
              >
                {t(lang, 'اطلب من هذا الفرع', 'Order Here')}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GalleryPage({
  lang,
  settings,
}: {
  lang: Language;
  settings: Partial<WebsiteSettingsMap>;
}) {
  let gallery: GalleryPhoto[] = [];
  try {
    gallery = settings.gallery_json ? JSON.parse(settings.gallery_json) : [];
  } catch {
    gallery = [];
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      <div className="space-y-2 border-b border-[#E5DAC8] pb-6">
        <p className="text-xs font-medium text-[#9E7405]">
          {t(lang, 'صور توضيحية للضيافة والأطباق', 'Visual Showcase')}
        </p>
        <h1 className="font-display text-4xl font-bold text-[#3F2312]">
          {t(lang, 'معرض الصور', 'Gallery')}
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {gallery.map((photo, idx) => (
          <figure
            key={idx}
            className="bg-white border border-[#E5DAC8] rounded-xl overflow-hidden"
          >
            <div className="aspect-[4/3] bg-[#F3EDE2]">
              <SmartImage
                src={photo.url}
                alt={t(lang, photo.captionAr, photo.captionEn)}
                className="w-full h-full object-cover"
              />
            </div>
            {(photo.captionAr || photo.captionEn) && (
              <figcaption className="p-4 text-sm text-[#3F2312] font-medium">
                {t(lang, photo.captionAr, photo.captionEn)}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </div>
  );
}

export function ContactPage({
  lang,
  branches,
  settings,
}: {
  lang: Language;
  branches: PublicBranch[];
  settings: Partial<WebsiteSettingsMap>;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [branchSlug, setBranchSlug] = useState(branches[0]?.slug ?? '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, phone, branchSlug, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t(lang, 'تعذر إرسال الرسالة.', 'Failed to send message.'));
      } else {
        setDone(true);
        setName('');
        setPhone('');
        setMessage('');
      }
    } catch {
      setError(t(lang, 'حدث خطأ في الاتصال.', 'Network error. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-10">
      <div className="space-y-2 border-b border-[#E5DAC8] pb-6">
        <p className="text-xs font-medium text-[#9E7405]">
          {t(lang, 'يسعدنا تواصلكم', 'We Would Love to Hear From You')}
        </p>
        <h1 className="font-display text-4xl font-bold text-[#3F2312]">
          {t(lang, 'تواصل معنا', 'Contact Us')}
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 space-y-5">
          {branches.map((b) => (
            <div key={b.id} className="bg-white border border-[#E5DAC8] rounded-xl p-6 space-y-2">
              <h2 className="font-display text-xl font-bold text-[#3F2312]">
                {t(lang, b.nameAr, b.nameEn)}
              </h2>
              <p className="text-sm text-[#6E4F3D]">{t(lang, b.addressAr, b.addressEn)}</p>
              <p className="text-xs text-[#6E4F3D]">{t(lang, b.openingHoursAr, b.openingHoursEn)}</p>
              {b.phone && (
                <p className="text-sm font-medium text-[#3F2312] tabular-nums" dir="ltr">
                  {b.phone}
                </p>
              )}
            </div>
          ))}
          {(settings.contact_email || settings.contact_phone) && (
            <div className="bg-[#3F2312] text-[#FAF7F2] rounded-xl p-6 space-y-2 text-sm">
              <h3 className="font-semibold text-[#EBB827]">
                {t(lang, 'التواصل العام', 'General Contact')}
              </h3>
              {settings.contact_phone && <p dir="ltr">{settings.contact_phone}</p>}
              {settings.contact_email && <p dir="ltr">{settings.contact_email}</p>}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E5DAC8] rounded-2xl p-6 sm:p-8">
          {done ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-700 mx-auto" />
              <h2 className="text-xl font-bold text-[#3F2312]">
                {t(lang, 'تم استلام رسالتك بنجاح', 'Message Received')}
              </h2>
              <p className="text-sm text-[#6E4F3D]">
                {t(lang, 'سيتواصل معك فريق المراسيم قريبًا.', 'Our team will get back to you shortly.')}
              </p>
              <button
                type="button"
                onClick={() => setDone(false)}
                className="mt-4 px-5 py-2 text-xs font-semibold text-[#3F2312] border border-[#E5DAC8] rounded-lg cursor-pointer"
              >
                {t(lang, 'إرسال رسالة أخرى', 'Send Another Message')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#3F2312] mb-2">
                {t(lang, 'أرسل استفسارك أو طلب الولائم', 'Send an Inquiry')}
              </h2>
              {error && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-sm text-rose-800">
                  {error}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#3F2312] mb-1.5">
                    {t(lang, 'الاسم الكامل *', 'Full Name *')}
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#3F2312] mb-1.5">
                    {t(lang, 'رقم الهاتف *', 'Phone Number *')}
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3F2312] mb-1.5">
                  {t(lang, 'الفرع المعني', 'Preferred Branch')}
                </label>
                <select
                  value={branchSlug}
                  onChange={(e) => setBranchSlug(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
                >
                  {branches.map((b) => (
                    <option key={b.id} value={b.slug}>
                      {t(lang, b.nameAr, b.nameEn)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3F2312] mb-1.5">
                  {t(lang, 'نص الرسالة *', 'Message *')}
                </label>
                <textarea
                  required
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 bg-[#3F2312] hover:bg-[#24140B] disabled:opacity-50 text-[#FAF7F2] font-semibold text-sm rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4 text-[#EBB827]" />
                <span>{submitting ? t(lang, 'جارٍ الإرسال...', 'Sending...') : t(lang, 'إرسال الرسالة', 'Send Message')}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

export function LegalPage({
  lang,
  type,
}: {
  lang: Language;
  type: 'privacy' | 'terms';
}) {
  const isPrivacy = type === 'privacy';
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-6">
      <h1 className="font-display text-4xl font-bold text-[#3F2312] border-b border-[#E5DAC8] pb-5">
        {isPrivacy
          ? t(lang, 'سياسة الخصوصية', 'Privacy Policy')
          : t(lang, 'الشروط والأحكام', 'Terms & Conditions')}
      </h1>
      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-8 space-y-4 text-sm text-[#6E4F3D] leading-loose">
        {isPrivacy ? (
          <>
            <p>
              {t(
                lang,
                'تلتزم مطاعم ومطابخ المراسيم بحماية خصوصية بيانات العملاء وعدم مشاركتها مع أي أطراف خارجية غير معنية بتنفيذ الطلب.',
                'Al Marasim Restaurants is committed to safeguarding customer information and using it solely for order fulfillment and service support.',
              )}
            </p>
            <p>
              {t(
                lang,
                'تُستخدم بيانات الاسم ورقم الهاتف والعنوان فقط لتجهيز الطلب والتواصل عبر فرع خور مكسر أو فرع المنصورة.',
                'Name, phone number, and delivery address are used strictly to prepare and coordinate orders via your chosen Khormaksar or Al Mansoura branch.',
              )}
            </p>
          </>
        ) : (
          <>
            <p>
              {t(
                lang,
                'فتح محادثة واتساب لإرسال تفاصيل الطلب لا يُعد تأكيدًا نهائيًا إلا بعد مراجعة الطلب وتأكيده من قبل الفرع المختار.',
                'Opening WhatsApp with your order details does not constitute final acceptance until confirmed by the selected branch.',
              )}
            </p>
            <p>
              {t(
                lang,
                'تُحتسب جميع الأسعار والرسوم بالريال اليمني على الخادم وقت إنشاء الطلب لضمان الدقة والشفافية.',
                'All prices and delivery fees are calculated server-side in Yemeni Rials at the time of order placement.',
              )}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export function NotFoundPage({
  lang,
  onNavigate,
}: {
  lang: Language;
  onNavigate: (path: string) => void;
}) {
  return (
    <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
      <div className="font-display text-7xl font-bold text-[#EBB827] tabular-nums">404</div>
      <h1 className="font-display text-3xl font-bold text-[#3F2312]">
        {t(lang, 'الصفحة غير موجودة', 'Page Not Found')}
      </h1>
      <p className="text-sm text-[#6E4F3D]">
        {t(
          lang,
          'الرابط الذي تبحث عنه غير متوفر أو تم نقله.',
          'The page you are looking for does not exist or has been moved.',
        )}
      </p>
      <button
        type="button"
        onClick={() => onNavigate('/')}
        className="px-6 py-3 bg-[#3F2312] text-[#FAF7F2] text-sm font-semibold rounded-lg hover:bg-[#24140B] transition-colors cursor-pointer"
      >
        {t(lang, 'العودة إلى الرئيسية', 'Return Home')}
      </button>
    </div>
  );
}
