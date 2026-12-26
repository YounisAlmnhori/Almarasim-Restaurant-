import { useState, type FormEvent } from 'react';
import { Printer, Search, Save, UserPlus, Check, X, Download, Users, Globe } from 'lucide-react';
import type {
  AdminBranch,
  AdminProfile,
  CustomerRecord,
  Language,
  OrderRecord,
  OrderStatus,
  WebsiteSettingsMap,
} from '../../lib/types.ts';
import { ORDER_STATUS_LABELS, t } from '../../lib/i18n.ts';
import { formatYer } from '../../lib/whatsapp.ts';
import { authFetch } from '../../lib/firebase.ts';
import { ImageUploadInput } from './ImageUploadInput.tsx';

export function AdminOrdersTab({
  lang,
  orders,
  branches,
  onReload,
}: {
  lang: Language;
  orders: OrderRecord[];
  branches: AdminBranch[];
  onReload: () => Promise<void>;
}) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [branchFilter, setBranchFilter] = useState('all');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);

  const filtered = orders.filter((o) => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (branchFilter !== 'all' && String(o.branchId) !== branchFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (!`${o.orderNumber} ${o.customerName} ${o.customerPhone}`.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  const handleStatusChange = async (orderId: number, status: OrderStatus) => {
    const res = await authFetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      await onReload();
      if (selectedOrder?.id === orderId) {
        setSelectedOrder((prev) => (prev ? { ...prev, status } : null));
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="no-print space-y-1">
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
          {t(lang, 'إدارة الطلبات والفواتير', 'Orders Management')}
        </h2>
        <p className="text-sm text-[#6E4F3D]">
          {t(
            lang,
            'تتبع جميع الطلبات، تحديث حالاتها، التصفية حسب الفرع، وطباعة الفواتير.',
            'Filter orders by branch or status, advance fulfillment pipeline, and print invoices.',
          )}
        </p>
      </div>

      {/* Filters */}
      <div className="no-print flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6E4F3D] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t(lang, 'بحث برقم الطلب أو اسم العميل أو الهاتف...', 'Search order #, customer, phone...')}
            className="w-full ps-9 pe-3 py-2.5 bg-white border border-[#E5DAC8] rounded-lg text-sm"
          />
        </div>
        <select
          value={branchFilter}
          onChange={(e) => setBranchFilter(e.target.value)}
          className="px-3.5 py-2.5 bg-white border border-[#E5DAC8] rounded-lg text-sm"
        >
          <option value="all">{t(lang, 'جميع الفروع', 'All Branches')}</option>
          {branches.map((b) => (
            <option key={b.id} value={String(b.id)}>
              {t(lang, b.nameAr, b.nameEn)}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2.5 bg-white border border-[#E5DAC8] rounded-lg text-sm"
        >
          <option value="all">{t(lang, 'جميع الحالات', 'All Statuses')}</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([key, meta]) => (
            <option key={key} value={key}>
              {t(lang, meta.ar, meta.en)}
            </option>
          ))}
        </select>
      </div>

      <div className="no-print bg-white border border-[#E5DAC8] rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[780px]">
          <thead className="bg-[#F3EDE2] text-xs text-[#3F2312]">
            <tr>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'رقم الطلب', 'Order #')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'العميل', 'Customer')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'الفرع', 'Branch')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'الإجمالي', 'Total')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'الحالة', 'Status')}</th>
              <th className="py-3 px-4 text-end font-semibold">{t(lang, 'التفاصيل', 'Details')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DAC8]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} className="py-12 text-center text-sm text-[#6E4F3D]">
                  {t(lang, 'لا توجد طلبات مطابقة حاليًا.', 'No matching orders yet.')}
                </td>
              </tr>
            ) : (
              filtered.map((o) => {
                const st = ORDER_STATUS_LABELS[o.status] || ORDER_STATUS_LABELS.pending;
                return (
                  <tr key={o.id} className="hover:bg-[#FAF7F2]">
                    <td className="py-3 px-4 font-mono font-bold text-[#3F2312] tabular-nums" dir="ltr">
                      #{o.orderNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-[#3F2312]">{o.customerName}</div>
                      <div className="text-xs text-[#6E4F3D] tabular-nums" dir="ltr">
                        {o.customerPhone}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#3F2312]">
                      {t(lang, o.branchNameAr || '', o.branchNameEn || '')}
                    </td>
                    <td className="py-3 px-4 font-bold text-[#9E7405] tabular-nums">
                      {formatYer(o.totalYer, lang)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={o.status}
                        onChange={(e) =>
                          handleStatusChange(o.id, e.target.value as OrderStatus)
                        }
                        className={`text-xs font-semibold px-2 py-1 rounded-lg cursor-pointer ${st.colorClass}`}
                      >
                        {Object.entries(ORDER_STATUS_LABELS).map(([k, m]) => (
                          <option key={k} value={k}>
                            {t(lang, m.ar, m.en)}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => setSelectedOrder(o)}
                        className="px-3 py-1.5 text-xs font-semibold border border-[#E5DAC8] rounded-lg hover:bg-[#F3EDE2] cursor-pointer"
                      >
                        {t(lang, 'عرض / طباعة', 'View / Print')}
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Printable Invoice Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-[#24140B]/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 sm:p-8 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#E5DAC8] pb-4">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#3F2312]">
                  {t(lang, 'فاتورة طلب', 'Order Invoice')} #{selectedOrder.orderNumber}
                </h3>
                <p className="text-xs text-[#6E4F3D] mt-1">
                  {t(lang, selectedOrder.branchNameAr || '', selectedOrder.branchNameEn || '')}
                  {' · '}
                  {new Date(selectedOrder.createdAt).toLocaleString(lang === 'ar' ? 'ar-YE' : 'en-US')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-1.5 text-[#6E4F3D] hover:text-[#3F2312] cursor-pointer no-print"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-[#6E4F3D] block">{t(lang, 'العميل', 'Customer')}</span>
                <span className="font-semibold">{selectedOrder.customerName}</span>
              </div>
              <div>
                <span className="text-xs text-[#6E4F3D] block">{t(lang, 'الهاتف', 'Phone')}</span>
                <span className="font-semibold tabular-nums" dir="ltr">
                  {selectedOrder.customerPhone}
                </span>
              </div>
              <div>
                <span className="text-xs text-[#6E4F3D] block">{t(lang, 'الاستلام', 'Fulfillment')}</span>
                <span className="font-semibold">
                  {selectedOrder.fulfillmentType === 'delivery'
                    ? t(lang, 'توصيل', 'Delivery')
                    : t(lang, 'استلام من المطعم', 'Pickup')}
                </span>
              </div>
              {selectedOrder.deliveryAddress && (
                <div>
                  <span className="text-xs text-[#6E4F3D] block">{t(lang, 'العنوان', 'Address')}</span>
                  <span className="font-semibold">{selectedOrder.deliveryAddress}</span>
                </div>
              )}
            </div>

            <div className="border-t border-[#E5DAC8] pt-3 divide-y divide-[#E5DAC8]">
              {selectedOrder.items.map((item) => (
                <div key={item.id} className="py-2 flex justify-between text-sm">
                  <div>
                    <div className="font-medium text-[#3F2312]">
                      {t(lang, item.productNameArSnapshot, item.productNameEnSnapshot)}
                    </div>
                    <div className="text-xs text-[#6E4F3D] tabular-nums">
                      {item.quantity} × {formatYer(item.unitPriceYerSnapshot, lang)}
                    </div>
                    {item.itemNotes && <div className="text-xs text-[#9E7405]">{item.itemNotes}</div>}
                  </div>
                  <div className="font-bold tabular-nums">{formatYer(item.lineTotalYer, lang)}</div>
                </div>
              ))}
            </div>

            <div className="border-t border-[#E5DAC8] pt-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-[#6E4F3D]">{t(lang, 'المجموع', 'Subtotal')}</span>
                <span className="tabular-nums">{formatYer(selectedOrder.subtotalYer, lang)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E4F3D]">{t(lang, 'رسوم التوصيل', 'Delivery Fee')}</span>
                <span className="tabular-nums">{formatYer(selectedOrder.deliveryFeeYer, lang)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#3F2312] pt-2 border-t border-[#E5DAC8]">
                <span>{t(lang, 'الإجمالي النهائي', 'Total')}</span>
                <span className="text-[#9E7405] tabular-nums">{formatYer(selectedOrder.totalYer, lang)}</span>
              </div>
            </div>

            <div className="flex gap-2 pt-2 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 bg-[#3F2312] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-[#EBB827]" />
                <span>{t(lang, 'طباعة الفاتورة', 'Print Invoice')}</span>
              </button>
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-2 border border-[#E5DAC8] text-xs rounded-lg cursor-pointer"
              >
                {t(lang, 'إغلاق', 'Close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminContentAndMessagesTab({
  lang,
  settings,
  messages,
  onReload,
}: {
  lang: Language;
  settings: Partial<WebsiteSettingsMap>;
  messages: Array<{
    id: number;
    name: string;
    phone: string;
    branchSlug: string;
    message: string;
    isRead: boolean;
    createdAt: string;
  }>;
  onReload: () => Promise<void>;
}) {
  const [form, setForm] = useState<Partial<WebsiteSettingsMap>>(settings);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({ settings: form }),
    });
    if (res.ok) {
      setSavedMsg(t(lang, 'تم حفظ محتوى الموقع بنجاح.', 'Website content saved.'));
      await onReload();
    }
  };

  const markRead = async (id: number) => {
    await authFetch(`/api/admin/messages/${id}/read`, { method: 'PUT' });
    await onReload();
  };

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-5">
        <h2 className="font-display text-2xl font-bold text-[#3F2312]">
          {t(lang, 'محتوى الموقع الرئيسي', 'Website Content')}
        </h2>
        {savedMsg && <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">{savedMsg}</div>}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            value={form.hero_title_ar || ''}
            onChange={(e) => setForm((p) => ({ ...p, hero_title_ar: e.target.value }))}
            placeholder="عنوان الواجهة الرئيسية (عربي)"
            className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
          />
          <input
            type="text"
            value={form.hero_title_en || ''}
            onChange={(e) => setForm((p) => ({ ...p, hero_title_en: e.target.value }))}
            placeholder="Hero Title (EN)"
            dir="ltr"
            className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
          />
          <textarea
            rows={2}
            value={form.hero_subtitle_ar || ''}
            onChange={(e) => setForm((p) => ({ ...p, hero_subtitle_ar: e.target.value }))}
            placeholder="الوصف الترحيبي (عربي)"
            className="px-3.5 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
          />
          <textarea
            rows={2}
            value={form.hero_subtitle_en || ''}
            onChange={(e) => setForm((p) => ({ ...p, hero_subtitle_en: e.target.value }))}
            placeholder="Hero Subtitle (EN)"
            dir="ltr"
            className="px-3.5 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
          />
          <textarea
            rows={3}
            value={form.about_story_ar || ''}
            onChange={(e) => setForm((p) => ({ ...p, about_story_ar: e.target.value }))}
            placeholder="نبذة عن المطعم (عربي)"
            className="px-3.5 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
          />
          <textarea
            rows={3}
            value={form.about_story_en || ''}
            onChange={(e) => setForm((p) => ({ ...p, about_story_en: e.target.value }))}
            placeholder="About Story (EN)"
            dir="ltr"
            className="px-3.5 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
          />
          <input
            type="text"
            value={form.contact_phone || ''}
            onChange={(e) => setForm((p) => ({ ...p, contact_phone: e.target.value }))}
            placeholder={t(lang, 'هاتف التواصل العام', 'General Phone')}
            dir="ltr"
            className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
          />
          <input
            type="email"
            value={form.contact_email || ''}
            onChange={(e) => setForm((p) => ({ ...p, contact_email: e.target.value }))}
            placeholder={t(lang, 'البريد الإلكتروني العام', 'General Email')}
            dir="ltr"
            className="px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
          />
        </div>
        <ImageUploadInput
          lang={lang}
          value={form.hero_image_url || ''}
          onChange={(url) => setForm((p) => ({ ...p, hero_image_url: url }))}
          label={t(lang, 'صورة الغلاف الرئيسية', 'Hero Banner Image')}
        />
        <button
          type="submit"
          className="px-5 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#EBB827]" />
          <span>{t(lang, 'حفظ التغييرات', 'Save Changes')}</span>
        </button>
      </form>

      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
        <h3 className="font-display text-xl font-bold text-[#3F2312]">
          {t(lang, 'رسائل العملاء', 'Customer Inquiries')} ({messages.length})
        </h3>
        {messages.length === 0 ? (
          <p className="text-sm text-[#6E4F3D]">
            {t(lang, 'لا توجد رسائل واردة حاليًا.', 'No inquiries received yet.')}
          </p>
        ) : (
          <div className="divide-y divide-[#E5DAC8]">
            {messages.map((m) => (
              <div key={m.id} className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-sm font-bold text-[#3F2312]">
                    {m.name}
                    <span className="mx-2 text-xs font-normal text-[#6E4F3D] tabular-nums" dir="ltr">
                      {m.phone}
                    </span>
                    {!m.isRead && (
                      <span className="text-xs text-[#9E7405] font-semibold">
                        · {t(lang, 'جديد', 'New')}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-[#6E4F3D]">{m.message}</p>
                </div>
                {!m.isRead && (
                  <button
                    type="button"
                    onClick={() => markRead(m.id)}
                    className="px-3 py-1.5 text-xs border border-[#E5DAC8] rounded-lg inline-flex items-center gap-1 hover:bg-[#FAF7F2] cursor-pointer shrink-0"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{t(lang, 'تمت القراءة', 'Mark Read')}</span>
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export function AdminSettingsTab({
  lang,
  settings,
  adminUsers,
  auditLogs,
  currentAdmin,
  onReload,
  onOpenMenuStudio,
}: {
  lang: Language;
  settings: Partial<WebsiteSettingsMap>;
  adminUsers: AdminProfile[];
  auditLogs: Array<{
    id: number;
    actorEmail: string;
    action: string;
    entityType: string;
    entityId: string;
    createdAt: string;
  }>;
  currentAdmin: AdminProfile | null;
  onReload: () => Promise<void>;
  onOpenMenuStudio?: () => void;
}) {
  const [deliveryFee, setDeliveryFee] = useState(settings.delivery_fee_yer || '1500');
  const [orderingEnabled, setOrderingEnabled] = useState(settings.ordering_enabled !== 'false');
  const [menuApproved, setMenuApproved] = useState(settings.menu_approved === 'true');
  const [showUnpricedItems, setShowUnpricedItems] = useState(settings.show_unpriced_items !== 'false');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'manager' | 'orders_staff' | 'super_admin'>('manager');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [backingUp, setBackingUp] = useState(false);

  const handleDownloadBackup = async () => {
    setErr('');
    setMsg('');
    setBackingUp(true);
    try {
      const res = await authFetch('/api/admin/backup');
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErr(d.error || t(lang, 'تعذر إنشاء النسخة الاحتياطية.', 'Backup failed.'));
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `al-marasim-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setMsg(t(lang, 'تم تحميل نسخة احتياطية JSON من قاعدة البيانات بنجاح.', 'Database JSON backup downloaded.'));
    } catch {
      setErr(t(lang, 'خطأ في الاتصال أثناء النسخ الاحتياطي.', 'Network error during backup.'));
    } finally {
      setBackingUp(false);
    }
  };

  const saveGeneral = async () => {
    setMsg('');
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        settings: {
          delivery_fee_yer: deliveryFee,
          ordering_enabled: String(orderingEnabled),
          menu_approved: String(menuApproved),
          show_unpriced_items: String(showUnpricedItems),
        },
      }),
    });
    if (res.ok) {
      setMsg(t(lang, 'تم حفظ إعدادات النظام.', 'System settings saved.'));
      await onReload();
    }
  };

  const handleInvite = async (e: FormEvent) => {
    e.preventDefault();
    setErr('');
    setMsg('');
    const res = await authFetch('/api/admin/users', {
      method: 'POST',
      body: JSON.stringify({ email: inviteEmail, role: inviteRole }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErr(data.error || 'Could not add admin.');
      return;
    }
    setInviteEmail('');
    setMsg(t(lang, 'تمت إضافة المسؤول بنجاح.', 'Admin added successfully.'));
    await onReload();
  };

  return (
    <div className="space-y-8">
      <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312]">
        {t(lang, 'إعدادات النظام والأمان', 'System Settings & Security')}
      </h2>
      {msg && <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">{msg}</div>}
      {err && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900">{err}</div>}

      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
        <h3 className="font-bold text-base text-[#3F2312]">
          {t(lang, 'إعدادات الطلبات والتوصيل', 'Ordering & Delivery')}
        </h3>
        <div className="max-w-xs">
          <label className="block text-xs text-[#6E4F3D] mb-1">
            {t(lang, 'رسوم التوصيل (بالريال اليمني)', 'Delivery Fee (YER)')}
          </label>
          <input
            type="number"
            min={0}
            value={deliveryFee}
            onChange={(e) => setDeliveryFee(e.target.value)}
            className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm tabular-nums"
          />
        </div>
        <label className="flex items-center gap-2 text-sm text-[#3F2312] cursor-pointer">
          <input
            type="checkbox"
            checked={orderingEnabled}
            onChange={(e) => setOrderingEnabled(e.target.checked)}
            className="accent-[#3F2312]"
          />
          <span>{t(lang, 'تفعيل استقبال الطلبات من الموقع', 'Accept online orders')}</span>
        </label>
        <div className="space-y-1">
          <label className="flex items-center gap-2 text-sm text-[#3F2312] cursor-pointer">
            <input
              type="checkbox"
              checked={menuApproved}
              onChange={(e) => setMenuApproved(e.target.checked)}
              className="accent-[#3F2312]"
            />
            <span>
              {t(
                lang,
                'إخفاء إشعار العينات التجريبية من واجهة الموقع',
                'Hide sample menu notice banner on the storefront',
              )}
            </span>
          </label>
          <p className="text-xs text-amber-800 ps-6 leading-relaxed">
            {t(
              lang,
              'ملاحظة مهمة: هذا الخيار يخفي التنبيه فقط ولا يعتمد أسعار الأصناف تلقائيًا. لتفعيل زر الإضافة للسلة، يجب إدخال السعر الرسمي وتفعيل «اعتماد» لكل صنف من ',
              'Important: This only hides the notice banner and does not approve dish prices. To enable Add to Cart, enter an official price and check "Approved" for each item in ',
            )}
            {onOpenMenuStudio ? (
              <button
                type="button"
                onClick={onOpenMenuStudio}
                className="font-bold underline text-[#3F2312] hover:text-[#9E7405] cursor-pointer"
              >
                {t(lang, 'استوديو المنيو والتسعير', 'Menu Studio')}
              </button>
            ) : (
              <strong>{t(lang, 'استوديو المنيو والتسعير', 'Menu Studio')}</strong>
            )}
            .
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm text-[#3F2312] cursor-pointer">
          <input
            type="checkbox"
            checked={showUnpricedItems}
            onChange={(e) => setShowUnpricedItems(e.target.checked)}
            className="accent-[#3F2312]"
          />
          <span>
            {t(
              lang,
              'إظهار الأصناف غير المسعّرة في المنيو للعملاء (مع منع الطلب حتى يُعتمد السعر)',
              'Show unpriced menu items to customers (ordering stays disabled until priced)',
            )}
          </span>
        </label>
        <button
          type="button"
          onClick={saveGeneral}
          className="px-5 py-2.5 bg-[#EBB827] text-[#24140B] text-xs font-bold rounded-lg cursor-pointer"
        >
          {t(lang, 'حفظ الإعدادات', 'Save Settings')}
        </button>
      </div>

      {/* Database Backup */}
      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-bold text-base text-[#3F2312]">
            {t(lang, 'النسخ الاحتياطي لقاعدة البيانات (JSON)', 'Database Backup (JSON)')}
          </h3>
          <p className="text-xs text-[#6E4F3D]">
            {t(
              lang,
              'تنزيل نسخة فورية من الفروع والتصنيفات والأصناف والعروض والطلبات والعملاء وإعدادات الموقع (دون أي مفاتيح سرية).',
              'Download an instant snapshot of branches, categories, products, offers, orders, customers, and settings (secrets excluded).',
            )}
          </p>
        </div>
        <button
          type="button"
          disabled={backingUp}
          onClick={handleDownloadBackup}
          className="px-4 py-2.5 bg-[#3F2312] hover:bg-[#24140B] disabled:opacity-50 text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-2 cursor-pointer shrink-0"
        >
          <Download className="w-4 h-4 text-[#EBB827]" />
          <span>
            {backingUp
              ? t(lang, 'جارٍ التجهيز...', 'Preparing...')
              : t(lang, 'تنزيل نسخة احتياطية', 'Download Backup')}
          </span>
        </button>
      </div>

      {/* Admin Users */}
      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
        <h3 className="font-bold text-base text-[#3F2312]">
          {t(lang, 'المسؤولون وصلاحيات الإدارة', 'Admin Users & Roles')}
        </h3>
        {currentAdmin?.role === 'super_admin' && (
          <form onSubmit={handleInvite} className="flex flex-wrap gap-3">
            <input
              required
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="staff@example.com"
              dir="ltr"
              className="flex-1 min-w-[200px] px-3.5 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
            <select
              value={inviteRole}
              onChange={(e) =>
                setInviteRole(e.target.value as 'manager' | 'orders_staff' | 'super_admin')
              }
              className="px-3 py-2 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            >
              <option value="manager">{t(lang, 'مدير', 'Manager')}</option>
              <option value="orders_staff">{t(lang, 'موظف طلبات', 'Orders Staff')}</option>
              <option value="super_admin">{t(lang, 'مدير رئيسي', 'Super Admin')}</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 bg-[#3F2312] text-[#FAF7F2] text-xs font-semibold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-[#EBB827]" />
              <span>{t(lang, 'إضافة مسؤول', 'Add Admin')}</span>
            </button>
          </form>
        )}
        <div className="divide-y divide-[#E5DAC8] text-sm">
          {adminUsers.map((u) => (
            <div key={u.id} className="py-3 flex items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-[#3F2312]" dir="ltr">{u.email}</div>
                <div className="text-xs text-[#6E4F3D]">{u.role}</div>
              </div>
              <span className="text-xs text-emerald-800">
                {u.isActive ? t(lang, 'نشط', 'Active') : t(lang, 'معطّل', 'Disabled')}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Audit Logs */}
      <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
        <h3 className="font-bold text-base text-[#3F2312]">
          {t(lang, 'سجل العمليات الإدارية (Audit Log)', 'Audit Logs')}
        </h3>
        <div className="max-h-72 overflow-y-auto divide-y divide-[#E5DAC8] text-xs">
          {auditLogs.map((l) => (
            <div key={l.id} className="py-2.5 flex items-center justify-between gap-3">
              <div>
                <span className="font-semibold text-[#3F2312]">{l.action}</span>
                <span className="mx-1.5 text-[#6E4F3D]">·</span>
                <span className="text-[#6E4F3D]">{l.actorEmail}</span>
              </div>
              <span className="text-[#6E4F3D] tabular-nums shrink-0" dir="ltr">
                {new Date(l.createdAt).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function AdminCustomersTab({
  lang,
  customers,
}: {
  lang: Language;
  customers: CustomerRecord[];
}) {
  const [search, setSearch] = useState('');
  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return `${c.fullName} ${c.phone} ${c.defaultAddress}`.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312] flex items-center gap-2">
            <Users className="w-6 h-6 text-[#9E7405]" />
            <span>{t(lang, 'دليل العملاء (CRM)', 'Customers Directory')}</span>
          </h2>
          <p className="text-sm text-[#6E4F3D]">
            {t(
              lang,
              'يُضاف العملاء تلقائيًا من الطلبات المسجلة عبر الموقع مع إجمالي عدد الطلبات لكل عميل.',
              'Customers are automatically aggregated from online orders with order count history.',
            )}
          </p>
        </div>
        <div className="text-sm font-bold text-[#3F2312] tabular-nums">
          {customers.length} {t(lang, 'عميل مسجل', 'customers')}
        </div>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 text-[#6E4F3D] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t(lang, 'ابحث بالاسم أو الهاتف أو العنوان...', 'Search name, phone, address...')}
          className="w-full ps-9 pe-3 py-2.5 bg-white border border-[#E5DAC8] rounded-lg text-sm"
        />
      </div>

      <div className="bg-white border border-[#E5DAC8] rounded-2xl overflow-x-auto">
        <table className="w-full text-sm min-w-[680px]">
          <thead className="bg-[#F3EDE2] text-xs text-[#3F2312]">
            <tr>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'اسم العميل', 'Customer Name')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'الهاتف', 'Phone')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'العنوان الافتراضي', 'Default Address')}</th>
              <th className="py-3 px-4 text-start font-semibold">{t(lang, 'عدد الطلبات', 'Orders')}</th>
              <th className="py-3 px-4 text-end font-semibold">{t(lang, 'آخر تحديث', 'Updated')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5DAC8]">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-12 text-center text-sm text-[#6E4F3D]">
                  {t(lang, 'لا توجد بيانات عملاء بعد. ستظهر هنا بعد تسجيل أول طلب.', 'No customers yet. Records appear after the first order.')}
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id} className="hover:bg-[#FAF7F2]">
                  <td className="py-3 px-4 font-semibold text-[#3F2312]">{c.fullName}</td>
                  <td className="py-3 px-4 text-xs text-[#3F2312] tabular-nums" dir="ltr">
                    {c.phone}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#6E4F3D]">
                    {c.defaultAddress || t(lang, '—', '—')}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#9E7405] tabular-nums">
                    {c.totalOrders}
                  </td>
                  <td className="py-3 px-4 text-end text-xs text-[#6E4F3D] tabular-nums" dir="ltr">
                    {new Date(c.updatedAt).toLocaleDateString('en-US')}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function AdminSeoTab({
  lang,
  settings,
  onReload,
}: {
  lang: Language;
  settings: Partial<WebsiteSettingsMap>;
  onReload: () => Promise<void>;
}) {
  const [seoTitleAr, setSeoTitleAr] = useState(
    settings.seo_title_ar || 'مطاعم ومطابخ المراسيم — عدن | المذاق اليمني الأصيل',
  );
  const [seoTitleEn, setSeoTitleEn] = useState(
    settings.seo_title_en || 'Al Marasim Restaurants — Aden | Authentic Yemeni Cuisine',
  );
  const [seoDescAr, setSeoDescAr] = useState(
    settings.seo_description_ar ||
      'المنصة الرسمية لمطاعم ومطابخ المراسيم في عدن (خور مكسر والمنصورة – جولة كالتكس). تصفح قائمة الطعام واطلب مباشرة عبر واتساب الفرع.',
  );
  const [seoDescEn, setSeoDescEn] = useState(
    settings.seo_description_en ||
      'Official digital ordering platform for Al Marasim Restaurants in Aden (Khormaksar & Al Mansoura - Caltex Roundabout).',
  );
  const [savedMsg, setSavedMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSavedMsg('');
    setErrMsg('');
    const res = await authFetch('/api/admin/settings', {
      method: 'PUT',
      body: JSON.stringify({
        settings: {
          seo_title_ar: seoTitleAr,
          seo_title_en: seoTitleEn,
          seo_description_ar: seoDescAr,
          seo_description_en: seoDescEn,
        },
      }),
    });
    if (res.ok) {
      setSavedMsg(t(lang, 'تم حفظ إعدادات محركات البحث (SEO) بنجاح.', 'SEO settings saved.'));
      await onReload();
    } else {
      const data = await res.json().catch(() => ({}));
      setErrMsg(data.error || t(lang, 'تعذر حفظ إعدادات SEO.', 'Failed to save SEO settings.'));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#3F2312] flex items-center gap-2">
          <Globe className="w-6 h-6 text-[#9E7405]" />
          <span>{t(lang, 'إعدادات تحسين محركات البحث (SEO)', 'Search Engine Optimization (SEO)')}</span>
        </h2>
        <p className="text-sm text-[#6E4F3D]">
          {t(
            lang,
            'تُطبق هذه العناوين والأوصاف تلقائيًا على الموقع العام لتحسين الظهور في Google ومواقع التواصل.',
            'These bilingual titles and descriptions are applied automatically to improve search visibility.',
          )}
        </p>
      </div>

      {savedMsg && <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900">{savedMsg}</div>}
      {errMsg && <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-900">{errMsg}</div>}

      <form onSubmit={handleSave} className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-5">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#3F2312]">
              {t(lang, 'عنوان الموقع (Meta Title AR)', 'Arabic Meta Title')}
            </label>
            <input
              type="text"
              value={seoTitleAr}
              onChange={(e) => setSeoTitleAr(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#3F2312]">
              {t(lang, 'عنوان الموقع بالإنجليزية (Meta Title EN)', 'English Meta Title')}
            </label>
            <input
              type="text"
              value={seoTitleEn}
              onChange={(e) => setSeoTitleEn(e.target.value)}
              dir="ltr"
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#3F2312]">
              {t(lang, 'وصف محركات البحث (Meta Description AR)', 'Arabic Meta Description')}
            </label>
            <textarea
              rows={3}
              value={seoDescAr}
              onChange={(e) => setSeoDescAr(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-[#3F2312]">
              {t(lang, 'وصف محركات البحث بالإنجليزية (Meta Description EN)', 'English Meta Description')}
            </label>
            <textarea
              rows={3}
              value={seoDescEn}
              onChange={(e) => setSeoDescEn(e.target.value)}
              dir="ltr"
              className="w-full px-3.5 py-2.5 bg-[#FAF7F2] border border-[#E5DAC8] rounded-lg text-sm"
            />
          </div>
        </div>

        {/* Google Snippet Preview */}
        <div className="p-4 bg-[#FAF7F2] border border-[#E5DAC8] rounded-xl space-y-1">
          <div className="text-[11px] text-[#6E4F3D]">{t(lang, 'معاينة النتيجة في Google', 'Google Preview')}</div>
          <div className="text-base font-semibold text-[#1a0dab] truncate">
            {lang === 'ar' ? seoTitleAr : seoTitleEn}
          </div>
          <div className="text-xs text-[#4d5156] line-clamp-2">
            {lang === 'ar' ? seoDescAr : seoDescEn}
          </div>
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] text-xs font-bold rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{t(lang, 'حفظ إعدادات SEO', 'Save SEO Settings')}</span>
        </button>
      </form>
    </div>
  );
}
