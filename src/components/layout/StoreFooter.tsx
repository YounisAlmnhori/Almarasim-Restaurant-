import { MapPin, Clock, Phone } from 'lucide-react';
import type { Language, PublicBranch, WebsiteSettingsMap } from '../../lib/types.ts';
import { LOGO_PATH, t } from '../../lib/i18n.ts';

interface StoreFooterProps {
  lang: Language;
  branches: PublicBranch[];
  settings: Partial<WebsiteSettingsMap>;
  onNavigate: (path: string) => void;
}

export function StoreFooter({
  lang,
  branches,
  settings,
  onNavigate,
}: StoreFooterProps) {
  return (
    <footer className="bg-[#24140B] text-[#FAF7F2] border-t border-[#EBB827]/25 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          {/* Brand Column */}
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={LOGO_PATH}
                alt="AL MARASIM"
                className="w-14 h-14 rounded-full object-cover bg-white border-2 border-[#EBB827]"
              />
              <div>
                <div className="font-display text-xl font-bold text-[#EBB827]">
                  {t(lang, 'مطاعم ومطابخ المراسيم', 'Al Marasim Restaurants')}
                </div>
                <div className="text-xs text-[#E5DAC8]/80">
                  {t(lang, 'يحبها قلبك · عدن، اليمن', 'Crafted to Be Loved · Aden, Yemen')}
                </div>
              </div>
            </div>
            <p className="text-sm text-[#E5DAC8]/80 leading-relaxed max-w-xs">
              {t(
                lang,
                'ضيافة يمنية أصيلة بطابع فاخر في محافظة عدن، نقدم لكم أشهى أطباق المندي والمظبي والمشاوي والإدامات الحجرية.',
                'Authentic Yemeni hospitality served across Aden, specializing in saffron mandi, charcoal madhbi, grills, and stone-pot classics.',
              )}
            </p>
          </div>

          {/* Explore Links */}
          <div>
            <h3 className="text-sm font-semibold text-[#EBB827] mb-4">
              {t(lang, 'استكشف المنصة', 'Explore')}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E5DAC8]/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/menu')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'قائمة الطعام', 'Full Menu')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/categories')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'أقسام الطعام', 'Food Categories')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/offers')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'العروض الحالية', 'Current Offers')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/gallery')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'معرض الصور', 'Gallery')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/order')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'تتبع حالة الطلب', 'Track Order Status')}
                </button>
              </li>
            </ul>
          </div>

          {/* Branches */}
          <div>
            <h3 className="text-sm font-semibold text-[#EBB827] mb-4">
              {t(lang, 'فروعنا في عدن', 'Our Aden Branches')}
            </h3>
            <div className="space-y-4 text-sm text-[#E5DAC8]/85">
              {branches.map((branch) => (
                <div key={branch.id} className="space-y-1">
                  <div className="font-medium text-[#FAF7F2]">
                    {t(lang, branch.nameAr, branch.nameEn)}
                  </div>
                  <div className="flex items-start gap-2 text-xs text-[#E5DAC8]/75">
                    <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#EBB827]" />
                    <span>{t(lang, branch.addressAr, branch.addressEn)}</span>
                  </div>
                  {branch.openingHoursAr && (
                    <div className="flex items-start gap-2 text-xs text-[#E5DAC8]/75">
                      <Clock className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#EBB827]" />
                      <span>{t(lang, branch.openingHoursAr, branch.openingHoursEn)}</span>
                    </div>
                  )}
                  {branch.phone && (
                    <div className="flex items-center gap-2 text-xs text-[#E5DAC8]/75">
                      <Phone className="w-3.5 h-3.5 shrink-0 text-[#EBB827]" />
                      <span dir="ltr" className="tabular-nums">{branch.phone}</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Information & Policies */}
          <div>
            <h3 className="text-sm font-semibold text-[#EBB827] mb-4">
              {t(lang, 'معلومات وروابط', 'Information')}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#E5DAC8]/85">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/about')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'عن مطاعم المراسيم', 'About Us')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/contact')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'تواصل معنا', 'Contact Us')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/privacy')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'سياسة الخصوصية', 'Privacy Policy')}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('/terms')}
                  className="hover:text-[#EBB827] transition-colors cursor-pointer"
                >
                  {t(lang, 'الشروط والأحكام', 'Terms & Conditions')}
                </button>
              </li>
              {settings.contact_phone && (
                <li className="pt-2 text-xs text-[#E5DAC8]/75" dir="ltr">
                  {settings.contact_phone}
                </li>
              )}
              {settings.contact_email && (
                <li className="text-xs text-[#E5DAC8]/75" dir="ltr">
                  {settings.contact_email}
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#E5DAC8]/15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#E5DAC8]/70">
          <div>
            © {new Date().getFullYear()}{' '}
            {t(
              lang,
              'مطاعم ومطابخ المراسيم — جميع الحقوق محفوظة.',
              'Al Marasim Restaurants — All rights reserved.',
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/admin/login')}
            className="text-[#E5DAC8]/60 hover:text-[#EBB827] transition-colors cursor-pointer"
          >
            {t(lang, 'دخول الإدارة', 'Admin Portal')}
          </button>
        </div>
      </div>
    </footer>
  );
}
