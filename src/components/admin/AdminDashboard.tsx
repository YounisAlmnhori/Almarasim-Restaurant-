import { useCallback, useEffect, useState } from 'react';
import {
  LayoutDashboard,
  UtensilsCrossed,
  FolderKanban,
  ShoppingBag,
  MessageCircle,
  Tag,
  FileText,
  Settings,
  LogOut,
  AlertTriangle,
  ExternalLink,
  Menu,
  X,
  ClipboardList,
  Bot,
  Users,
  Globe,
} from 'lucide-react';
import type {
  AdminBranch,
  AdminProfile,
  CategoryItem,
  CustomerRecord,
  Language,
  OfferItem,
  OrderRecord,
  ProductItem,
  WebsiteSettingsMap,
} from '../../lib/types.ts';
import { LOGO_PATH, ORDER_STATUS_LABELS, t } from '../../lib/i18n.ts';
import { formatYer } from '../../lib/whatsapp.ts';
import { authFetch, logOut } from '../../lib/firebase.ts';
import { AdminWhatsAppTab } from './AdminWhatsAppTab.tsx';
import { AdminCategoriesTab, AdminOffersTab, AdminProductsTab } from './AdminMenuTabs.tsx';
import { AdminMenuStudio } from './AdminMenuStudio.tsx';
import { AdminAiAgentTab } from './AdminAiAgentTab.tsx';
import {
  AdminContentAndMessagesTab,
  AdminCustomersTab,
  AdminOrdersTab,
  AdminSeoTab,
  AdminSettingsTab,
} from './AdminOrdersAndSettings.tsx';

type AdminTab =
  | 'overview'
  | 'orders'
  | 'customers'
  | 'whatsapp'
  | 'menu_studio'
  | 'products'
  | 'categories'
  | 'offers'
  | 'ai_agent'
  | 'seo'
  | 'content'
  | 'settings';

interface OverviewData {
  kpis: {
    totalOrders: number;
    pendingOrders: number;
    preparingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalSalesYer: number;
    totalProducts: number;
    totalCategories: number;
    unreadMessages: number;
  };
  branchStats: Array<{
    branchId: number;
    nameAr: string;
    nameEn: string;
    ordersCount: number;
    salesYer: number;
  }>;
  dailyTrend: Array<{ date: string; orders: number; sales: number }>;
  recentOrders: OrderRecord[];
  whatsappAlerts: Array<{ branchId: number; nameAr: string; nameEn: string; slug: string }>;
}

export function AdminDashboard({
  lang,
  onToggleLang,
  currentAdmin,
  onNavigate,
  onRefreshPublic,
}: {
  lang: Language;
  onToggleLang: () => void;
  currentAdmin: AdminProfile;
  onNavigate: (path: string) => void;
  onRefreshPublic: () => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [branches, setBranches] = useState<AdminBranch[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<CustomerRecord[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);
  const [settings, setSettings] = useState<Partial<WebsiteSettingsMap>>({});
  const [messages, setMessages] = useState([]);
  const [adminUsers, setAdminUsers] = useState<AdminProfile[]>([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const loadAll = useCallback(async () => {
    setError('');
    try {
      const [ovR, brR, caR, prR, orR, cuR, ofR, seR, meR, usR, auR] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/branches'),
        authFetch('/api/admin/categories'),
        authFetch('/api/admin/products'),
        authFetch('/api/admin/orders'),
        authFetch('/api/admin/customers'),
        authFetch('/api/admin/offers'),
        authFetch('/api/admin/settings'),
        authFetch('/api/admin/messages'),
        authFetch('/api/admin/users'),
        authFetch('/api/admin/audit-logs'),
      ]);

      if (!ovR.ok) {
        setError(t(lang, 'تعذر تحميل بيانات الإدارة.', 'Failed to load admin data.'));
        return;
      }

      const [ov, br, ca, pr, or, cu, of, se, me, us, au] = await Promise.all([
        ovR.json(),
        brR.ok ? brR.json() : { branches: [] },
        caR.ok ? caR.json() : { categories: [] },
        prR.ok ? prR.json() : { products: [] },
        orR.ok ? orR.json() : { orders: [] },
        cuR.ok ? cuR.json() : { customers: [] },
        ofR.ok ? ofR.json() : { offers: [] },
        seR.ok ? seR.json() : { settings: {} },
        meR.ok ? meR.json() : { messages: [] },
        usR.ok ? usR.json() : { users: [] },
        auR.ok ? auR.json() : { logs: [] },
      ]);

      setOverview(ov);
      setBranches(br.branches || []);
      setCategories(ca.categories || []);
      setProducts(pr.products || []);
      setOrders(or.orders || []);
      setCustomers(cu.customers || []);
      setOffers(of.offers || []);
      setSettings(se.settings || {});
      setMessages(me.messages || []);
      setAdminUsers(us.users || []);
      setAuditLogs(au.logs || []);
      await onRefreshPublic();
    } catch {
      setError(t(lang, 'حدث خطأ أثناء تحديث البيانات.', 'Network error while refreshing data.'));
    } finally {
      setLoading(false);
    }
  }, [lang, onRefreshPublic]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const unpricedCount = products.filter((p) => !(p.priceYer > 0 && p.priceConfirmed)).length;
  const missingPhotosCount = products.filter((p) => !p.imageUrl?.trim()).length;
  const reviewCount = products.filter((p) => p.needsReview).length;

  const navItems: Array<{ id: AdminTab; label: string; icon: typeof LayoutDashboard }> = [
    { id: 'overview', label: t(lang, 'نظرة عامة', 'Overview'), icon: LayoutDashboard },
    { id: 'orders', label: t(lang, 'الطلبات', 'Orders'), icon: ShoppingBag },
    { id: 'customers', label: t(lang, 'العملاء (CRM)', 'Customers'), icon: Users },
    { id: 'whatsapp', label: t(lang, 'الفروع وواتساب', 'Branches & WhatsApp'), icon: MessageCircle },
    { id: 'menu_studio', label: t(lang, 'استوديو المنيو والتسعير', 'Menu Studio'), icon: ClipboardList },
    { id: 'products', label: t(lang, 'الأصناف والوجبات', 'Products'), icon: UtensilsCrossed },
    { id: 'categories', label: t(lang, 'التصنيفات (26 قسمًا)', 'Categories'), icon: FolderKanban },
    { id: 'offers', label: t(lang, 'العروض', 'Offers'), icon: Tag },
    { id: 'ai_agent', label: t(lang, 'الوكيل الذكي (AI)', 'AI Assistant'), icon: Bot },
    { id: 'seo', label: t(lang, 'تحسين البحث (SEO)', 'SEO Settings'), icon: Globe },
    { id: 'content', label: t(lang, 'المحتوى والرسائل', 'Content & Messages'), icon: FileText },
    { id: 'settings', label: t(lang, 'الإعدادات والنسخ الاحتياطي', 'Settings & Backup'), icon: Settings },
  ];

  const maxSales = Math.max(
    1,
    ...(overview?.branchStats.map((b) => b.salesYer) ?? [1]),
  );

  return (
    <div className="min-h-screen flex bg-[#FAF7F2] text-[#24140B]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#24140B] text-[#FAF7F2] flex-col shrink-0 border-e border-[#EBB827]/20 no-print">
        <div className="p-6 border-b border-[#E5DAC8]/15 flex items-center gap-3">
          <img
            src={LOGO_PATH}
            alt="AL MARASIM"
            className="w-11 h-11 rounded-full object-cover bg-white border border-[#EBB827]"
          />
          <div className="min-w-0">
            <div className="font-display text-lg font-bold text-[#EBB827] truncate">
              {t(lang, 'إدارة المراسيم', 'Al Marasim')}
            </div>
            <div className="text-[11px] text-[#E5DAC8]/70 truncate">
              {currentAdmin.email}
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EBB827] text-[#24140B] font-bold'
                    : 'text-[#E5DAC8]/85 hover:bg-[#3F2312] hover:text-[#FAF7F2]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#E5DAC8]/15 space-y-2">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-[#E5DAC8]/80 hover:text-[#EBB827] cursor-pointer"
          >
            <ExternalLink className="w-4 h-4" />
            <span>{t(lang, 'معاينة موقع العملاء', 'View Customer Site')}</span>
          </button>
          <button
            type="button"
            onClick={async () => {
              await logOut();
              onNavigate('/admin/login');
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs text-rose-300 hover:text-rose-200 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>{t(lang, 'تسجيل خروج', 'Sign Out')}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-black/50" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-64 bg-[#24140B] text-[#FAF7F2] h-full p-4 flex flex-col z-10">
            <div className="flex items-center justify-between pb-4 border-b border-[#E5DAC8]/15 mb-4">
              <span className="font-display text-lg font-bold text-[#EBB827]">
                {t(lang, 'إدارة المراسيم', 'Al Marasim')}
              </span>
              <button type="button" onClick={() => setSidebarOpen(false)} className="p-1 text-[#FAF7F2]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm cursor-pointer ${
                      activeTab === item.id
                        ? 'bg-[#EBB827] text-[#24140B] font-bold'
                        : 'text-[#E5DAC8]/85 hover:bg-[#3F2312]'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-[#E5DAC8] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#3F2312] hover:bg-[#F3EDE2]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="font-bold text-sm sm:text-base text-[#3F2312]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onToggleLang}
              className="px-3 py-1.5 text-xs font-medium border border-[#E5DAC8] rounded-lg hover:bg-[#FAF7F2] cursor-pointer"
            >
              {lang === 'ar' ? 'EN' : 'عربي'}
            </button>
            <span className="hidden sm:inline text-xs text-[#6E4F3D]">
              {currentAdmin.role}
            </span>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto space-y-6">
          {error && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-sm text-rose-900">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-sm text-[#6E4F3D]">
              {t(lang, 'جارٍ تحميل بيانات لوحة التحكم...', 'Loading dashboard...')}
            </div>
          ) : activeTab === 'overview' && overview ? (
            <div className="space-y-8">
              {/* WhatsApp Unconfigured Alerts */}
              {overview.whatsappAlerts.length > 0 && (
                <div className="bg-amber-50 border border-amber-300 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                    <div className="text-sm text-amber-950 space-y-1">
                      <div className="font-bold">
                        {t(
                          lang,
                          'تنبيه مهم: أرقام واتساب التالية غير مضبوطة بعد',
                          'Action Required: Branch WhatsApp numbers not configured',
                        )}
                      </div>
                      <p className="text-xs">
                        {overview.whatsappAlerts
                          .map((a) => t(lang, a.nameAr, a.nameEn))
                          .join(' · ')}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('whatsapp')}
                    className="px-4 py-2 bg-[#3F2312] text-[#EBB827] text-xs font-bold rounded-lg cursor-pointer shrink-0"
                  >
                    {t(lang, 'إعداد أرقام واتساب', 'Configure WhatsApp')}
                  </button>
                </div>
              )}

              {/* Unpriced & Needs Review Alert Banner */}
              {(unpricedCount > 0 || reviewCount > 0 || missingPhotosCount > 0) && (
                <div className="bg-white border border-[#EBB827] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1 text-sm text-[#3F2312]">
                    <div className="font-bold">
                      {t(
                        lang,
                        'مراجعة اكتمال المنيو: أصناف تحتاج إلى استكمال',
                        'Menu Completeness: Items requiring attention',
                      )}
                    </div>
                    <p className="text-xs text-[#6E4F3D] tabular-nums">
                      {t(
                        lang,
                        `${unpricedCount} بدون سعر رسمي معتمد · ${missingPhotosCount} بدون صورة مستقلة · ${reviewCount} تحتاج مراجعة`,
                        `${unpricedCount} pending approved price · ${missingPhotosCount} awaiting photo · ${reviewCount} need review`,
                      )}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('menu_studio')}
                    className="px-4 py-2 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] text-xs font-bold rounded-lg cursor-pointer shrink-0"
                  >
                    {t(lang, 'فتح استوديو التسعير', 'Open Menu Studio')}
                  </button>
                </div>
              )}

              {/* KPI Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  {
                    label: t(lang, 'إجمالي الطلبات', 'Total Orders'),
                    val: String(overview.kpis.totalOrders),
                  },
                  {
                    label: t(lang, 'طلبات جديدة (Pending)', 'Pending Orders'),
                    val: String(overview.kpis.pendingOrders),
                  },
                  {
                    label: t(lang, 'قيد التجهيز', 'Preparing'),
                    val: String(overview.kpis.preparingOrders),
                  },
                  {
                    label: t(lang, 'المبيعات المسجلة', 'Recorded Sales'),
                    val: formatYer(overview.kpis.totalSalesYer, lang),
                  },
                ].map((k, idx) => (
                  <div
                    key={idx}
                    className="bg-white border border-[#E5DAC8] rounded-xl p-5 space-y-1.5"
                  >
                    <div className="text-xs text-[#6E4F3D]">{k.label}</div>
                    <div className="text-2xl font-bold text-[#3F2312] tabular-nums">
                      {k.val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Branch Comparison Chart */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
                  <h3 className="font-bold text-base text-[#3F2312]">
                    {t(lang, 'إحصائيات الفروع', 'Branch Performance')}
                  </h3>
                  <div className="space-y-4">
                    {overview.branchStats.map((bs) => {
                      const pct = Math.round((bs.salesYer / maxSales) * 100);
                      return (
                        <div key={bs.branchId} className="space-y-1.5">
                          <div className="flex justify-between text-xs">
                            <span className="font-semibold text-[#3F2312]">
                              {t(lang, bs.nameAr, bs.nameEn)}
                            </span>
                            <span className="text-[#6E4F3D] tabular-nums">
                              {bs.ordersCount} {t(lang, 'طلب', 'orders')} ·{' '}
                              {formatYer(bs.salesYer, lang)}
                            </span>
                          </div>
                          <div className="h-3 bg-[#F3EDE2] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[#EBB827] rounded-full transition-all"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-white border border-[#E5DAC8] rounded-2xl p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base text-[#3F2312]">
                      {t(lang, 'أحدث الطلبات', 'Recent Orders')}
                    </h3>
                    <button
                      type="button"
                      onClick={() => setActiveTab('orders')}
                      className="text-xs font-semibold text-[#9E7405] hover:underline cursor-pointer"
                    >
                      {t(lang, 'عرض الكل', 'View all')}
                    </button>
                  </div>
                  {overview.recentOrders.length === 0 ? (
                    <p className="text-sm text-[#6E4F3D] py-6">
                      {t(lang, 'لا توجد طلبات مسجلة بعد.', 'No orders recorded yet.')}
                    </p>
                  ) : (
                    <div className="divide-y divide-[#E5DAC8] text-sm">
                      {overview.recentOrders.slice(0, 5).map((o) => {
                        const st = ORDER_STATUS_LABELS[o.status] || ORDER_STATUS_LABELS.pending;
                        return (
                          <div key={o.id} className="py-2.5 flex items-center justify-between gap-2">
                            <div>
                              <span className="font-mono font-bold text-xs text-[#3F2312]" dir="ltr">
                                #{o.orderNumber}
                              </span>
                              <span className="mx-1.5 text-[#6E4F3D]">·</span>
                              <span className="text-xs text-[#6E4F3D]">{o.customerName}</span>
                            </div>
                            <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${st.colorClass}`}>
                              {t(lang, st.ar, st.en)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeTab === 'whatsapp' ? (
            <AdminWhatsAppTab lang={lang} branches={branches} onReload={loadAll} />
          ) : activeTab === 'menu_studio' ? (
            <AdminMenuStudio
              lang={lang}
              products={products}
              categories={categories}
              onReload={loadAll}
            />
          ) : activeTab === 'products' ? (
            <AdminProductsTab
              lang={lang}
              products={products}
              categories={categories}
              onReload={loadAll}
            />
          ) : activeTab === 'categories' ? (
            <AdminCategoriesTab lang={lang} categories={categories} onReload={loadAll} />
          ) : activeTab === 'offers' ? (
            <AdminOffersTab lang={lang} offers={offers} onReload={loadAll} />
          ) : activeTab === 'orders' ? (
            <AdminOrdersTab
              lang={lang}
              orders={orders}
              branches={branches}
              onReload={loadAll}
            />
          ) : activeTab === 'customers' ? (
            <AdminCustomersTab lang={lang} customers={customers} />
          ) : activeTab === 'ai_agent' ? (
            <AdminAiAgentTab lang={lang} onReload={loadAll} />
          ) : activeTab === 'seo' ? (
            <AdminSeoTab lang={lang} settings={settings} onReload={loadAll} />
          ) : activeTab === 'content' ? (
            <AdminContentAndMessagesTab
              lang={lang}
              settings={settings}
              messages={messages}
              onReload={loadAll}
            />
          ) : activeTab === 'settings' ? (
            <AdminSettingsTab
              lang={lang}
              settings={settings}
              adminUsers={adminUsers}
              auditLogs={auditLogs}
              currentAdmin={currentAdmin}
              onReload={loadAll}
              onOpenMenuStudio={() => setActiveTab('menu_studio')}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}
