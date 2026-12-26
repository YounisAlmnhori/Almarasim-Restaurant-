import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Minus, Trash2, ShoppingBag, ArrowLeft, ArrowRight } from 'lucide-react';
import type { CartItem, Language } from '../../lib/types.ts';
import { t } from '../../lib/i18n.ts';
import { formatYer } from '../../lib/whatsapp.ts';
import { SmartImage } from '../ui/SmartImage.tsx';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  items: CartItem[];
  onUpdateQty: (productId: number, qty: number) => void;
  onRemove: (productId: number) => void;
  onUpdateNote: (productId: number, note: string) => void;
  onGoToCart: () => void;
  onGoToCheckout: () => void;
}

export function CartDrawer({
  open,
  onClose,
  lang,
  items,
  onUpdateQty,
  onRemove,
  onUpdateNote,
  onGoToCart,
  onGoToCheckout,
}: CartDrawerProps) {
  const subtotal = items.reduce((sum, item) => sum + item.priceYer * item.quantity, 0);
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex justify-end no-print">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#24140B]/60 backdrop-blur-xs"
          />

          <motion.aside
            initial={{ x: lang === 'ar' ? '-100%' : '100%' }}
            animate={{ x: 0 }}
            exit={{ x: lang === 'ar' ? '-100%' : '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative w-full max-w-md bg-[#FAF7F2] h-full shadow-2xl flex flex-col border-s border-[#E5DAC8]"
            aria-label={t(lang, 'سلة المشتريات', 'Shopping Cart')}
          >
            <div className="px-6 py-5 border-b border-[#E5DAC8] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-[#9E7405]" />
                <h2 className="font-display text-xl font-bold text-[#3F2312]">
                  {t(lang, 'سلة الطلبات', 'Your Order')}
                </h2>
                <span className="text-xs text-[#6E4F3D] tabular-nums">
                  ({items.reduce((s, i) => s + i.quantity, 0)})
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-lg text-[#3F2312] hover:bg-[#F3EDE2] transition-colors cursor-pointer"
                aria-label={t(lang, 'إغلاق السلة', 'Close cart')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {items.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <div className="w-16 h-16 rounded-full bg-[#F3EDE2] flex items-center justify-center mb-4">
                    <ShoppingBag className="w-7 h-7 text-[#9E7405]" />
                  </div>
                  <p className="text-base font-semibold text-[#3F2312]">
                    {t(lang, 'سلتك فارغة حاليًا', 'Your cart is empty')}
                  </p>
                  <p className="text-sm text-[#6E4F3D] mt-1 max-w-xs">
                    {t(
                      lang,
                      'اختر أشهى الأطباق من قائمة المراسيم وأضفها إلى طلبك.',
                      'Explore our Yemeni dishes and add your favorites to begin.',
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-6 px-6 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-sm font-medium rounded-lg hover:bg-[#24140B] transition-colors cursor-pointer"
                  >
                    {t(lang, 'تصفح القائمة', 'Browse Menu')}
                  </button>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={item.productId}
                    className="bg-white border border-[#E5DAC8] rounded-xl p-3.5 space-y-3"
                  >
                    <div className="flex gap-3.5">
                      <SmartImage
                        src={item.imageUrl}
                        alt={t(lang, item.nameAr, item.nameEn)}
                        fallbackTitle={t(lang, item.nameAr, item.nameEn)}
                        className="w-20 h-20 rounded-lg object-cover shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-semibold text-[#3F2312] leading-snug line-clamp-2">
                            {t(lang, item.nameAr, item.nameEn)}
                          </h3>
                          <button
                            type="button"
                            onClick={() => onRemove(item.productId)}
                            className="text-[#6E4F3D] hover:text-rose-700 p-1 transition-colors cursor-pointer shrink-0"
                            aria-label={t(lang, 'حذف الصنف', 'Remove item')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        <div className="text-xs text-[#6E4F3D] mt-1 tabular-nums">
                          {formatYer(item.priceYer, lang)}
                        </div>
                        <div className="flex items-center justify-between mt-3">
                          <div className="flex items-center gap-2 bg-[#F3EDE2] rounded-lg p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                              className="w-7 h-7 flex items-center justify-center rounded-md text-[#3F2312] hover:bg-white transition-colors cursor-pointer"
                              aria-label={t(lang, 'إنقاص الكمية', 'Decrease quantity')}
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-6 text-center text-sm font-semibold text-[#3F2312] tabular-nums">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                              className="w-7 h-7 flex items-center justify-center rounded-md text-[#3F2312] hover:bg-white transition-colors cursor-pointer"
                              aria-label={t(lang, 'زيادة الكمية', 'Increase quantity')}
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          <span className="text-sm font-bold text-[#3F2312] tabular-nums">
                            {formatYer(item.priceYer * item.quantity, lang)}
                          </span>
                        </div>
                      </div>
                    </div>
                    <input
                      type="text"
                      value={item.itemNotes}
                      onChange={(e) => onUpdateNote(item.productId, e.target.value)}
                      placeholder={t(
                        lang,
                        'ملاحظة خاصة للطبق (اختياري)...',
                        'Special note for this dish (optional)...',
                      )}
                      className="w-full px-3 py-1.5 text-xs bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-[#24140B] placeholder:text-[#6E4F3D]/60 focus:outline-none focus:border-[#EBB827]"
                    />
                  </div>
                ))
              )}
            </div>

            {items.length > 0 && (
              <div className="px-6 py-5 border-t border-[#E5DAC8] bg-white space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-[#6E4F3D]">
                    {t(lang, 'المجموع الفرعي', 'Subtotal')}
                  </span>
                  <span className="text-lg font-bold text-[#3F2312] tabular-nums">
                    {formatYer(subtotal, lang)}
                  </span>
                </div>
                <p className="text-xs text-[#6E4F3D]">
                  {t(
                    lang,
                    'تُحسب رسوم التوصيل والفرع المختار في صفحة إتمام الطلب.',
                    'Branch routing and delivery fee are calculated at checkout.',
                  )}
                </p>
                <div className="grid grid-cols-1 gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToCheckout();
                    }}
                    className="w-full py-3 px-4 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <span>{t(lang, 'إتمام الطلب الآن', 'Proceed to Checkout')}</span>
                    <ArrowIcon className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onGoToCart();
                    }}
                    className="w-full py-2.5 px-4 border border-[#E5DAC8] hover:bg-[#FAF7F2] text-[#3F2312] font-medium text-sm rounded-lg transition-colors cursor-pointer"
                  >
                    {t(lang, 'عرض صفحة السلة الكاملة', 'View Full Cart')}
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
