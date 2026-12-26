import { useEffect, useState, type FormEvent } from 'react';
import {
  Plus,
  Minus,
  Trash2,
  MapPin,
  AlertTriangle,
  CheckCircle2,
  MessageCircle,
  Printer,
  Search,
  ShoppingBag,
} from 'lucide-react';
import type {
  CartItem,
  Language,
  OrderRecord,
  PublicBranch,
  WebsiteSettingsMap,
} from '../../lib/types.ts';
import { ORDER_STATUS_LABELS, t } from '../../lib/i18n.ts';
import { formatYer } from '../../lib/whatsapp.ts';
import { SmartImage } from '../ui/SmartImage.tsx';

export function CartPage({
  lang,
  items,
  onUpdateQty,
  onRemove,
  onUpdateNote,
  onNavigate,
}: {
  lang: Language;
  items: CartItem[];
  onUpdateQty: (productId: number, qty: number) => void;
  onRemove: (productId: number) => void;
  onUpdateNote: (productId: number, note: string) => void;
  onNavigate: (path: string) => void;
}) {
  const subtotal = items.reduce((s, i) => s + i.priceYer * i.quantity, 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-8">
      <div className="border-b border-[#E5DAC8] pb-5">
        <h1 className="font-display text-4xl font-bold text-[#3F2312]">
          {t(lang, 'سلة المشتريات', 'Shopping Cart')}
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E5DAC8] rounded-2xl p-16 text-center space-y-4">
          <ShoppingBag className="w-12 h-12 text-[#9E7405] mx-auto" strokeWidth={1.5} />
          <h2 className="text-xl font-bold text-[#3F2312]">
            {t(lang, 'سلتك فارغة حاليًا', 'Your cart is empty')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('/menu')}
            className="px-6 py-3 bg-[#3F2312] text-[#FAF7F2] text-sm font-semibold rounded-lg cursor-pointer"
          >
            {t(lang, 'تصفح قائمة الطعام', 'Explore the Menu')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.productId}
                className="bg-white border border-[#E5DAC8] rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  <SmartImage
                    src={item.imageUrl}
                    alt={t(lang, item.nameAr, item.nameEn)}
                    fallbackTitle={t(lang, item.nameAr, item.nameEn)}
                    className="w-full sm:w-28 h-28 rounded-lg object-cover shrink-0"
                  />
                  <div className="flex-1 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-[#3F2312]">
                          {t(lang, item.nameAr, item.nameEn)}
                        </h3>
                        <p className="text-xs text-[#6E4F3D] mt-0.5 tabular-nums">
                          {t(lang, 'سعر الوحدة:', 'Unit price:')}{' '}
                          {formatYer(item.priceYer, lang)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemove(item.productId)}
                        className="text-[#6E4F3D] hover:text-rose-700 p-1.5 cursor-pointer"
                        aria-label="Remove"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 bg-[#F3EDE2] rounded-lg p-1">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.quantity - 1)}
                          className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-7 text-center text-sm font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, item.quantity + 1)}
                          className="w-8 h-8 flex items-center justify-center rounded-md hover:bg-white cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <span className="text-base font-bold text-[#3F2312] tabular-nums">
                        {formatYer(item.priceYer * item.quantity, lang)}
                      </span>
                    </div>
                  </div>
                </div>
                <input
                  type="text"
                  value={item.itemNotes}
                  onChange={(e) => onUpdateNote(item.productId, e.target.value)}
                  placeholder={t(lang, 'ملاحظات خاصة لهذا الصنف...', 'Notes for this item...')}
                  className="w-full px-3.5 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-xs focus:outline-none focus:border-[#EBB827]"
                />
              </div>
            ))}
          </div>

          <aside className="lg:col-span-4 bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-5 sticky top-24">
            <h2 className="font-display text-2xl font-bold text-[#3F2312]">
              {t(lang, 'ملخص الطلب', 'Order Summary')}
            </h2>
            <div className="flex justify-between text-sm py-3 border-y border-[#E5DAC8]">
              <span className="text-[#6E4F3D]">{t(lang, 'المجموع', 'Subtotal')}</span>
              <span className="font-bold text-[#3F2312] tabular-nums">
                {formatYer(subtotal, lang)}
              </span>
            </div>
            <p className="text-xs text-[#6E4F3D]">
              {t(
                lang,
                'ستختار الفرع وطريقة الاستلام في الخطوة التالية، مع إعادة التحقق من جميع الأسعار على الخادم.',
                'Choose your branch and fulfillment method next. All prices are re-verified server-side.',
              )}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/checkout')}
              className="w-full py-3 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold text-sm rounded-lg transition-colors cursor-pointer"
            >
              {t(lang, 'الانتقال إلى إتمام الطلب', 'Proceed to Checkout')}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/menu')}
              className="w-full py-2.5 border border-[#E5DAC8] hover:bg-[#FAF7F2] text-[#3F2312] text-sm font-medium rounded-lg cursor-pointer"
            >
              {t(lang, 'متابعة التسوق', 'Continue Shopping')}
            </button>
          </aside>
        </div>
      )}
    </div>
  );
}

export function CheckoutPage({
  lang,
  items,
  branches,
  settings,
  onOrderCreated,
  onNavigate,
}: {
  lang: Language;
  items: CartItem[];
  branches: PublicBranch[];
  settings: Partial<WebsiteSettingsMap>;
  onOrderCreated: (order: OrderRecord, whatsappUrl: string) => void;
  onNavigate: (path: string) => void;
}) {
  const [branchId, setBranchId] = useState<number>(branches[0]?.id ?? 0);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [fulfillmentType, setFulfillmentType] = useState<'delivery' | 'pickup'>('delivery');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!branchId && branches.length > 0) {
      setBranchId(branches[0].id);
    }
  }, [branches, branchId]);

  const selectedBranch = branches.find((b) => b.id === branchId);
  const subtotal = items.reduce((s, i) => s + i.priceYer * i.quantity, 0);
  const baseDeliveryFee = Math.max(0, parseInt(settings.delivery_fee_yer || '0', 10) || 0);
  const deliveryFee = fulfillmentType === 'delivery' ? baseDeliveryFee : 0;
  const total = subtotal + deliveryFee;

  if (items.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <ShoppingBag className="w-12 h-12 text-[#9E7405] mx-auto" strokeWidth={1.5} />
        <h1 className="font-display text-3xl font-bold text-[#3F2312]">
          {t(lang, 'سلة الطلبات فارغة', 'Your Cart is Empty')}
        </h1>
        <p className="text-sm text-[#6E4F3D]">
          {t(lang, 'أضف وجبات من القائمة أولاً لإتمام الطلب.', 'Add dishes from the menu before checking out.')}
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/menu')}
          className="px-6 py-3 bg-[#3F2312] text-[#FAF7F2] text-sm font-semibold rounded-lg cursor-pointer"
        >
          {t(lang, 'استعراض القائمة', 'Browse Menu')}
        </button>
      </div>
    );
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedBranch) {
      setError(t(lang, 'يرجى اختيار الفرع.', 'Please select a branch.'));
      return;
    }

    if (!selectedBranch.whatsappReady) {
      setError(
        t(
          lang,
          `نعتذر، رقم واتساب (${selectedBranch.nameAr}) غير مضبوط أو معطّل حاليًا. لا يمكن إرسال الطلب لضمان عدم توجيهه إلى رقم خاطئ.`,
          `Sorry, WhatsApp ordering for ${selectedBranch.nameEn} is not configured or temporarily disabled. No order was sent.`,
        ),
      );
      return;
    }

    if (fulfillmentType === 'delivery' && deliveryAddress.trim().length < 4) {
      setError(
        t(lang, 'يرجى إدخال عنوان التوصيل الكامل.', 'Please provide your delivery address.'),
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId: selectedBranch.id,
          customerName,
          customerPhone,
          fulfillmentType,
          deliveryAddress: fulfillmentType === 'delivery' ? deliveryAddress : '',
          customerNotes,
          items: items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            itemNotes: i.itemNotes,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(
          lang === 'ar'
            ? data.error || 'تعذر إرسال الطلب.'
            : data.errorEn || data.error || 'Could not place order.',
        );
        return;
      }
      onOrderCreated(data.order, data.whatsappUrl);
    } catch {
      setError(t(lang, 'حدث خطأ في الاتصال بالخادم.', 'Network error. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-8">
      <div className="border-b border-[#E5DAC8] pb-5 space-y-1">
        <p className="text-xs font-medium text-[#9E7405]">
          {t(lang, 'توجيه تلقائي عبر واتساب الفرع المختار', 'Direct Branch WhatsApp Routing')}
        </p>
        <h1 className="font-display text-4xl font-bold text-[#3F2312]">
          {t(lang, 'إتمام الطلب', 'Checkout')}
        </h1>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
      >
        <div className="lg:col-span-7 space-y-6">
          {/* BRANCH SELECTION (MANDATORY CORE FEATURE) */}
          <section className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold text-[#3F2312]">
              {t(lang, '1. اختر الفرع', '1. Select Branch')}
            </h2>
            <p className="text-xs text-[#6E4F3D]">
              {t(
                lang,
                'سيتم توجيه طلبك مباشرة إلى رقم واتساب الفرع الذي تختاره فقط.',
                'Your order will be routed exclusively to the WhatsApp number of the branch you pick.',
              )}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {branches.map((branch) => {
                const selected = branch.id === branchId;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => {
                      setBranchId(branch.id);
                      setError('');
                    }}
                    className={`p-4 rounded-xl border-2 text-start transition-all cursor-pointer space-y-2 ${
                      selected
                        ? 'border-[#EBB827] bg-[#FAF7F2]'
                        : 'border-[#E5DAC8] bg-white hover:border-[#3F2312]/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-bold text-sm text-[#3F2312]">
                        {t(lang, branch.nameAr, branch.nameEn)}
                      </span>
                      <MapPin className="w-4 h-4 text-[#9E7405] shrink-0" />
                    </div>
                    <p className="text-xs text-[#6E4F3D]">
                      {t(lang, branch.addressAr, branch.addressEn)}
                    </p>
                    <div
                      className={`text-xs font-medium ${
                        branch.whatsappReady ? 'text-emerald-800' : 'text-amber-800'
                      }`}
                    >
                      {branch.whatsappReady
                        ? t(lang, 'واتساب الفرع جاهز لاستقبال الطلب', 'WhatsApp Ready')
                        : !branch.whatsappConfigured
                          ? t(lang, 'رقم واتساب غير مضبوط بعد', 'WhatsApp Number Not Set')
                          : t(lang, 'الفرع متوقف مؤقتًا', 'Temporarily Unavailable')}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedBranch && !selectedBranch.whatsappReady && (
              <div className="flex items-start gap-3 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-amber-700" />
                <div className="space-y-1">
                  <div className="font-bold">
                    {t(
                      lang,
                      `تنبيه: رقم واتساب ${selectedBranch.nameAr} غير مضبوط حاليًا`,
                      `Notice: ${selectedBranch.nameEn} WhatsApp is not configured`,
                    )}
                  </div>
                  <p className="text-xs leading-relaxed">
                    {t(
                      lang,
                      'تم إيقاف الإرسال لهذا الفرع مؤقتًا لحماية طلبك من التوجيه إلى رقم غير صحيح. يمكنك ضبط الرقم من لوحة التحكم أو اختيار فرع آخر جاهز.',
                      'Ordering is paused for this branch so your request is never routed to an incorrect number. An admin can configure it in Branch WhatsApp Settings.',
                    )}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* CUSTOMER DETAILS */}
          <section className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-5">
            <h2 className="font-display text-2xl font-bold text-[#3F2312]">
              {t(lang, '2. بيانات العميل والاستلام', '2. Customer & Fulfillment Details')}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3F2312] mb-1.5">
                  {t(lang, 'اسم العميل *', 'Customer Name *')}
                </label>
                <input
                  required
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t(lang, 'الاسم الكامل', 'Full name')}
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
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="7XXXXXXXX"
                  dir="ltr"
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[#3F2312]">
                {t(lang, 'طريقة الاستلام *', 'Fulfillment Method *')}
              </span>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setFulfillmentType('delivery')}
                  className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    fulfillmentType === 'delivery'
                      ? 'bg-[#3F2312] text-[#EBB827] border-[#3F2312]'
                      : 'bg-[#FAF7F2] text-[#3F2312] border-[#E5DAC8]'
                  }`}
                >
                  {t(lang, 'توصيل إلى العنوان', 'Delivery')}
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillmentType('pickup')}
                  className={`py-2.5 px-4 text-sm font-medium rounded-lg border transition-colors cursor-pointer ${
                    fulfillmentType === 'pickup'
                      ? 'bg-[#3F2312] text-[#EBB827] border-[#3F2312]'
                      : 'bg-[#FAF7F2] text-[#3F2312] border-[#E5DAC8]'
                  }`}
                >
                  {t(lang, 'استلام من المطعم', 'Branch Pickup')}
                </button>
              </div>
            </div>

            {fulfillmentType === 'delivery' && (
              <div>
                <label className="block text-xs font-semibold text-[#3F2312] mb-1.5">
                  {t(lang, 'عنوان التوصيل *', 'Delivery Address *')}
                </label>
                <input
                  required
                  type="text"
                  value={deliveryAddress}
                  onChange={(e) => setDeliveryAddress(e.target.value)}
                  placeholder={t(
                    lang,
                    'المديرية، الحي، أقرب معلم بارز...',
                    'District, street, nearest landmark...',
                  )}
                  className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#3F2312] mb-1.5">
                {t(lang, 'ملاحظات إضافية (اختياري)', 'Additional Notes (Optional)')}
              </label>
              <textarea
                rows={3}
                value={customerNotes}
                onChange={(e) => setCustomerNotes(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
              />
            </div>
          </section>
        </div>

        {/* SUMMARY */}
        <aside className="lg:col-span-5 bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-5 sticky top-24">
          <h2 className="font-display text-2xl font-bold text-[#3F2312]">
            {t(lang, 'تفاصيل الطلب', 'Order Summary')}
          </h2>

          <div className="divide-y divide-[#E5DAC8] max-h-72 overflow-y-auto">
            {items.map((item) => (
              <div key={item.productId} className="py-3 flex justify-between gap-3 text-sm">
                <div className="min-w-0">
                  <div className="font-semibold text-[#3F2312] truncate">
                    {t(lang, item.nameAr, item.nameEn)}
                  </div>
                  <div className="text-xs text-[#6E4F3D] tabular-nums">
                    {item.quantity} × {formatYer(item.priceYer, lang)}
                  </div>
                  {item.itemNotes && (
                    <div className="text-xs text-[#9E7405] truncate">{item.itemNotes}</div>
                  )}
                </div>
                <span className="font-bold text-[#3F2312] tabular-nums shrink-0">
                  {formatYer(item.priceYer * item.quantity, lang)}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-[#E5DAC8] text-sm">
            <div className="flex justify-between">
              <span className="text-[#6E4F3D]">{t(lang, 'المجموع', 'Subtotal')}</span>
              <span className="font-semibold text-[#3F2312] tabular-nums">
                {formatYer(subtotal, lang)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E4F3D]">{t(lang, 'رسوم التوصيل', 'Delivery Fee')}</span>
              <span className="font-semibold text-[#3F2312] tabular-nums">
                {deliveryFee === 0
                  ? t(lang, 'مجانًا (استلام)', 'Free (Pickup)')
                  : formatYer(deliveryFee, lang)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#3F2312] pt-3 border-t border-[#E5DAC8]">
              <span>{t(lang, 'الإجمالي النهائي', 'Final Total')}</span>
              <span className="text-[#9E7405] tabular-nums">{formatYer(total, lang)}</span>
            </div>
          </div>

          {error && (
            <div className="p-3.5 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800 leading-relaxed">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !selectedBranch?.whatsappReady}
            className="w-full py-3.5 px-5 bg-[#EBB827] hover:bg-[#D4A115] disabled:opacity-50 disabled:cursor-not-allowed text-[#24140B] font-bold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <MessageCircle className="w-4 h-4" />
            <span>
              {submitting
                ? t(lang, 'جارٍ تسجيل الطلب...', 'Submitting Order...')
                : t(lang, 'تأكيد الطلب وإرساله عبر واتساب', 'Confirm & Send via WhatsApp')}
            </span>
          </button>

          <p className="text-xs text-[#6E4F3D] leading-relaxed">
            {t(
              lang,
              'ملاحظة: يتم حفظ الطلب بحالة "بانتظار التأكيد" ولا يُعتبر فتح واتساب تأكيدًا نهائيًا لاستلام المطعم للطلب حتى يؤكده الفرع.',
              'Note: Your order is saved as Pending. Opening WhatsApp does not confirm final acceptance until verified by the branch.',
            )}
          </p>
        </aside>
      </form>
    </div>
  );
}

export function OrderStatusPage({
  lang,
  orderNumberFromUrl,
  lastCreatedOrder,
  lastWhatsappUrl,
  onNavigate,
}: {
  lang: Language;
  orderNumberFromUrl?: string;
  lastCreatedOrder: OrderRecord | null;
  lastWhatsappUrl: string;
  onNavigate: (path: string) => void;
}) {
  const [searchNum, setSearchNum] = useState(orderNumberFromUrl || '');
  const [order, setOrder] = useState<OrderRecord | null>(
    orderNumberFromUrl && lastCreatedOrder?.orderNumber === orderNumberFromUrl
      ? lastCreatedOrder
      : lastCreatedOrder,
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchOrder = async (num: string) => {
    const clean = num.trim().toUpperCase().replace(/^#/, '');
    if (!clean) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/public/orders/${encodeURIComponent(clean)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t(lang, 'لم يتم العثور على الطلب.', 'Order not found.'));
        setOrder(null);
      } else {
        setOrder(data.order);
      }
    } catch {
      setError(t(lang, 'حدث خطأ أثناء جلب الطلب.', 'Failed to look up order.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (orderNumberFromUrl && orderNumberFromUrl !== order?.orderNumber) {
      fetchOrder(orderNumberFromUrl);
    }
  }, [orderNumberFromUrl]);

  const statusMeta =
    ORDER_STATUS_LABELS[order?.status || 'pending'] || ORDER_STATUS_LABELS.pending;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16 space-y-8">
      {/* Lookup Bar */}
      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-3 no-print">
        <h1 className="font-display text-3xl font-bold text-[#3F2312]">
          {t(lang, 'حالة الطلب وتتبع الفاتورة', 'Order Confirmation & Tracking')}
        </h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchOrder(searchNum);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6E4F3D] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchNum}
              onChange={(e) => setSearchNum(e.target.value)}
              placeholder={t(lang, 'أدخل رقم الطلب مثال: MR-261226-A1B2', 'Enter order # e.g. MR-261226-A1B2')}
              className="w-full ps-9 pe-3 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm focus:outline-none focus:border-[#EBB827]"
              dir="ltr"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-sm font-semibold rounded-lg cursor-pointer shrink-0"
          >
            {loading ? t(lang, 'بحث...', 'Searching...') : t(lang, 'تتبع', 'Track')}
          </button>
        </form>
        {error && <p className="text-xs text-rose-700">{error}</p>}
      </div>

      {order && (
        <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E5DAC8] pb-5">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <div className="text-xs text-[#6E4F3D]">
                  {t(lang, 'تم تسجيل طلبك في النظام', 'Order recorded in system')}
                </div>
                <h2 className="font-display text-2xl font-bold text-[#3F2312] tabular-nums" dir="ltr">
                  #{order.orderNumber}
                </h2>
              </div>
            </div>
            <span className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${statusMeta.colorClass}`}>
              {t(lang, statusMeta.ar, statusMeta.en)}
            </span>
          </div>

          {lastWhatsappUrl && lastCreatedOrder?.orderNumber === order.orderNumber && (
            <div className="bg-[#FAF7F2] border border-[#EBB827] rounded-xl p-5 space-y-3 no-print">
              <p className="text-sm text-[#3F2312] font-medium leading-relaxed">
                {t(
                  lang,
                  `اضغط على الزر أدناه لإرسال رسالة الطلب المنظمة مباشرة إلى واتساب (${order.branchNameAr}). تبقى حالة الطلب "بانتظار التأكيد" حتى يرد الفرع.`,
                  `Click below to send your structured order message directly to ${order.branchNameEn} on WhatsApp. Order status remains Pending until confirmed by staff.`,
                )}
              </p>
              <a
                href={lastWhatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-6 py-3 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold text-sm rounded-lg transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>{t(lang, 'إرسال الطلب عبر واتساب الآن', 'Open WhatsApp to Send Order')}</span>
              </a>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-xs text-[#6E4F3D]">{t(lang, 'العميل', 'Customer')}</div>
              <div className="font-semibold text-[#3F2312]">{order.customerName}</div>
            </div>
            <div>
              <div className="text-xs text-[#6E4F3D]">{t(lang, 'الفرع', 'Branch')}</div>
              <div className="font-semibold text-[#3F2312]">
                {t(lang, order.branchNameAr || '', order.branchNameEn || '')}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#6E4F3D]">{t(lang, 'طريقة الاستلام', 'Fulfillment')}</div>
              <div className="font-semibold text-[#3F2312]">
                {order.fulfillmentType === 'delivery'
                  ? t(lang, 'توصيل إلى العنوان', 'Delivery')
                  : t(lang, 'استلام من المطعم', 'Pickup')}
              </div>
            </div>
            {order.deliveryAddress && (
              <div>
                <div className="text-xs text-[#6E4F3D]">{t(lang, 'العنوان', 'Address')}</div>
                <div className="font-semibold text-[#3F2312]">{order.deliveryAddress}</div>
              </div>
            )}
          </div>

          <div className="border-t border-[#E5DAC8] pt-4">
            <h3 className="text-sm font-bold text-[#3F2312] mb-3">
              {t(lang, 'الأصناف المطلوبة', 'Ordered Items')}
            </h3>
            <div className="divide-y divide-[#E5DAC8]">
              {order.items.map((item) => (
                <div key={item.id} className="py-2.5 flex justify-between gap-4 text-sm">
                  <div>
                    <div className="font-medium text-[#3F2312]">
                      {t(lang, item.productNameArSnapshot, item.productNameEnSnapshot)}
                    </div>
                    <div className="text-xs text-[#6E4F3D] tabular-nums">
                      {item.quantity} × {formatYer(item.unitPriceYerSnapshot, lang)}
                    </div>
                    {item.itemNotes && (
                      <div className="text-xs text-[#9E7405]">{item.itemNotes}</div>
                    )}
                  </div>
                  <span className="font-semibold text-[#3F2312] tabular-nums shrink-0">
                    {formatYer(item.lineTotalYer, lang)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 text-sm border-t border-[#E5DAC8] pt-4">
            <div className="flex justify-between">
              <span className="text-[#6E4F3D]">{t(lang, 'المجموع', 'Subtotal')}</span>
              <span className="tabular-nums font-medium">{formatYer(order.subtotalYer, lang)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[#6E4F3D]">{t(lang, 'رسوم التوصيل', 'Delivery Fee')}</span>
              <span className="tabular-nums font-medium">{formatYer(order.deliveryFeeYer, lang)}</span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#3F2312] pt-2 border-t border-[#E5DAC8]">
              <span>{t(lang, 'الإجمالي النهائي', 'Final Total')}</span>
              <span className="text-[#9E7405] tabular-nums">{formatYer(order.totalYer, lang)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 border border-[#E5DAC8] hover:bg-[#FAF7F2] text-[#3F2312] text-xs font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>{t(lang, 'طباعة الفاتورة', 'Print Receipt')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/menu')}
              className="px-4 py-2 bg-[#3F2312] text-[#FAF7F2] text-xs font-semibold rounded-lg cursor-pointer"
            >
              {t(lang, 'طلب جديد', 'Start New Order')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
