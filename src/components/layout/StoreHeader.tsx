import { useState } from 'react';
import { ShoppingBag, Menu, X, Globe } from 'lucide-react';
import type { Language } from '../../lib/types.ts';
import { LOGO_PATH, t } from '../../lib/i18n.ts';

interface StoreHeaderProps {
  lang: Language;
  onToggleLang: () => void;
  currentPath: string;
  onNavigate: (path: string) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export function StoreHeader({
  lang,
  onToggleLang,
  currentPath,
  onNavigate,
  cartCount,
  onOpenCart,
}: StoreHeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { path: '/', label: t(lang, 'الرئيسية', 'Home') },
    { path: '/menu', label: t(lang, 'القائمة', 'Menu') },
    { path: '/offers', label: t(lang, 'العروض', 'Offers') },
    { path: '/branches', label: t(lang, 'الفروع', 'Branches') },
    { path: '/about', label: t(lang, 'من نحن', 'About') },
  ];

  const handleLink = (path: string) => {
    setMobileOpen(false);
    onNavigate(path);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E5DAC8] no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-between gap-6">
        {/* Zone 1: Original Al Marasim Logo + Single-line Wordmark */}
        <button
          type="button"
          onClick={() => handleLink('/')}
          className="flex items-center gap-3 shrink-0 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#EBB827] rounded-lg"
        >
          <img
            src={LOGO_PATH}
            alt={t(lang, 'شعار مطاعم ومطابخ المراسيم', 'Al Marasim Restaurants Logo')}
            className="w-10 h-10 md:w-12 md:h-12 rounded-full object-cover bg-white shrink-0 border border-[#EBB827]/60"
          />
          <span className="font-display text-lg md:text-xl font-bold text-[#3F2312] tracking-tight whitespace-nowrap shrink-0">
            {t(lang, 'المراسيم', 'Al Marasim')}
          </span>
        </button>

        {/* Zone 2: 5 Concise Single-Line Navigation Links */}
        <nav
          aria-label={t(lang, 'التنقل الرئيسي', 'Primary Navigation')}
          className="hidden lg:flex items-center gap-7"
        >
          {navItems.map((item) => {
            const active =
              item.path === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'text-[#3F2312] border-[#EBB827]'
                    : 'text-[#6E4F3D] border-transparent hover:text-[#3F2312] hover:border-[#E5DAC8]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switch, Cart & Mobile Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={onToggleLang}
            className="flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-[#3F2312] hover:bg-[#F3EDE2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={t(lang, 'Switch to English', 'التبديل إلى العربية')}
          >
            <Globe className="w-4 h-4 text-[#9E7405]" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="relative flex items-center gap-2 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#FAF7F2] bg-[#3F2312] hover:bg-[#24140B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
          >
            <ShoppingBag className="w-4 h-4 text-[#EBB827]" />
            <span className="hidden sm:inline">{t(lang, 'السلة', 'Cart')}</span>
            {cartCount > 0 && (
              <span className="tabular-nums text-[#EBB827] font-bold">
                ({cartCount})
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="lg:hidden p-2 text-[#3F2312] hover:bg-[#F3EDE2] rounded-lg transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label={t(lang, 'فتح القائمة', 'Toggle menu')}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <nav className="lg:hidden border-t border-[#E5DAC8] bg-[#FAF7F2] px-4 py-4 space-y-1">
          {navItems.map((item) => {
            const active =
              item.path === '/'
                ? currentPath === '/'
                : currentPath.startsWith(item.path);
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleLink(item.path)}
                className={`w-full text-start px-4 py-3 rounded-lg text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#3F2312] text-[#EBB827]'
                    : 'text-[#3F2312] hover:bg-[#F3EDE2]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-[#E5DAC8] grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handleLink('/gallery')}
              className="text-start px-4 py-2.5 text-sm text-[#6E4F3D] hover:bg-[#F3EDE2] rounded-lg"
            >
              {t(lang, 'المعرض', 'Gallery')}
            </button>
            <button
              type="button"
              onClick={() => handleLink('/contact')}
              className="text-start px-4 py-2.5 text-sm text-[#6E4F3D] hover:bg-[#F3EDE2] rounded-lg"
            >
              {t(lang, 'تواصل معنا', 'Contact')}
            </button>
            <button
              type="button"
              onClick={() => handleLink('/categories')}
              className="text-start px-4 py-2.5 text-sm text-[#6E4F3D] hover:bg-[#F3EDE2] rounded-lg"
            >
              {t(lang, 'الأقسام', 'Categories')}
            </button>
            <button
              type="button"
              onClick={() => handleLink('/order')}
              className="text-start px-4 py-2.5 text-sm text-[#6E4F3D] hover:bg-[#F3EDE2] rounded-lg"
            >
              {t(lang, 'تتبع طلبك', 'Track Order')}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
