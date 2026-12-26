import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, authFetch } from './lib/firebase.ts';
import type {
  AdminProfile,
  CartItem,
  CategoryItem,
  Language,
  OfferItem,
  OrderRecord,
  ProductItem,
  PublicBranch,
  WebsiteSettingsMap,
} from './lib/types.ts';
import { StoreHeader } from './components/layout/StoreHeader.tsx';
import { StoreFooter } from './components/layout/StoreFooter.tsx';
import { CartDrawer } from './components/store/CartDrawer.tsx';
import { HomePage } from './components/store/HomePage.tsx';
import { CategoriesPage, FoodDetailsPage, MenuPage } from './components/store/MenuPage.tsx';
import {
  AboutPage,
  BranchesPage,
  ContactPage,
  GalleryPage,
  LegalPage,
  NotFoundPage,
  OffersPage,
} from './components/store/StoreInfoPages.tsx';
import {
  CartPage,
  CheckoutPage,
  OrderStatusPage,
} from './components/store/CartAndCheckout.tsx';
import { AdminLoginPage } from './components/admin/AdminLoginPage.tsx';
import { AdminDashboard } from './components/admin/AdminDashboard.tsx';

const CART_STORAGE_KEY = 'almarasim_cart_v1';

export default function App() {
  const [lang, setLang] = useState<Language>(() => {
    const saved = localStorage.getItem('almarasim_lang');
    return saved === 'en' ? 'en' : 'ar';
  });
  const [currentPath, setCurrentPath] = useState<string>(
    () => window.location.pathname || '/',
  );

  // Public Store Data from PostgreSQL
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [settings, setSettings] = useState<Partial<WebsiteSettingsMap>>({});
  const [branches, setBranches] = useState<PublicBranch[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [offers, setOffers] = useState<OfferItem[]>([]);

  // Cart State (UI convenience — server always recomputes prices!)
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [cartOpen, setCartOpen] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [lastCreatedOrder, setLastCreatedOrder] = useState<OrderRecord | null>(null);
  const [lastWhatsappUrl, setLastWhatsappUrl] = useState('');
  const [toast, setToast] = useState('');

  // Admin Auth State
  const [adminAuth, setAdminAuth] = useState<{
    loading: boolean;
    signedIn: boolean;
    isAdmin: boolean;
    needsBootstrap: boolean;
    email: string;
    displayName: string;
    adminUser: AdminProfile | null;
  }>({
    loading: true,
    signedIn: false,
    isAdmin: false,
    needsBootstrap: false,
    email: '',
    displayName: '',
    adminUser: null,
  });

  // Sync RTL / LTR direction & SEO meta tags on <html>
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    localStorage.setItem('almarasim_lang', lang);

    const seoTitle =
      lang === 'ar' ? settings.seo_title_ar : settings.seo_title_en;
    if (seoTitle) {
      document.title = seoTitle;
    }
    const seoDesc =
      lang === 'ar' ? settings.seo_description_ar : settings.seo_description_en;
    if (seoDesc) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', seoDesc);
    }
  }, [lang, settings.seo_title_ar, settings.seo_title_en, settings.seo_description_ar, settings.seo_description_en]);

  // Persist cart in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  // Browser history navigation
  useEffect(() => {
    const onPop = () => setCurrentPath(window.location.pathname || '/');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Load storefront bootstrap from PostgreSQL API
  const fetchPublicData = useCallback(async () => {
    try {
      setLoadError('');
      const res = await fetch('/api/public/bootstrap');
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error || 'تعذر تحميل بيانات المطعم.');
        return;
      }
      setSettings(data.settings || {});
      setBranches(data.branches || []);
      setCategories(data.categories || []);
      setProducts(data.products || []);
      setOffers(data.offers || []);
    } catch {
      setLoadError('تعذر الاتصال بالخادم. يرجى تحديث الصفحة.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPublicData();
  }, [fetchPublicData]);

  // Verify Firebase Auth & Admin Role
  const refreshAdminAuth = useCallback(async () => {
    const user = auth.currentUser;
    if (!user) {
      setAdminAuth({
        loading: false,
        signedIn: false,
        isAdmin: false,
        needsBootstrap: false,
        email: '',
        displayName: '',
        adminUser: null,
      });
      return;
    }
    try {
      const res = await authFetch('/api/admin/me');
      if (!res.ok) {
        setAdminAuth({
          loading: false,
          signedIn: true,
          isAdmin: false,
          needsBootstrap: false,
          email: user.email || '',
          displayName: user.displayName || '',
          adminUser: null,
        });
        return;
      }
      const data = await res.json();
      setAdminAuth({
        loading: false,
        signedIn: true,
        isAdmin: Boolean(data.isAdmin),
        needsBootstrap: Boolean(data.needsBootstrap),
        email: data.email || user.email || '',
        displayName: data.displayName || user.displayName || '',
        adminUser: data.adminUser || null,
      });
    } catch {
      setAdminAuth({
        loading: false,
        signedIn: true,
        isAdmin: false,
        needsBootstrap: false,
        email: user.email || '',
        displayName: user.displayName || '',
        adminUser: null,
      });
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, () => {
      refreshAdminAuth();
    });
    return () => unsub();
  }, [refreshAdminAuth]);

  const showToast = (text: string) => {
    setToast(text);
    setTimeout(() => setToast(''), 2500);
  };

  const handleAddToCart = (product: ProductItem, qty = 1, note = '') => {
    if (!(product.priceYer > 0 && product.priceConfirmed)) {
      showToast(
        lang === 'ar'
          ? 'لا يمكن إضافة هذا الصنف للسلة قبل اعتماد السعر الرسمي من الإدارة.'
          : 'This item cannot be ordered until its official price is approved.',
      );
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = {
          ...next[idx],
          quantity: Math.min(50, next[idx].quantity + qty),
          itemNotes: note.trim() ? note.trim() : next[idx].itemNotes,
        };
        return next;
      }
      return [
        ...prev,
        {
          productId: product.id,
          slug: product.slug,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          priceYer: product.priceYer,
          imageUrl: product.imageUrl,
          quantity: qty,
          itemNotes: note.trim(),
        },
      ];
    });
    showToast(
      lang === 'ar'
        ? `تمت إضافة "${product.nameAr}" إلى السلة`
        : `Added "${product.nameEn}" to cart`,
    );
    setCartOpen(true);
  };

  const handleUpdateQty = (productId: number, qty: number) => {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.productId !== productId));
      return;
    }
    setCart((prev) =>
      prev.map((i) =>
        i.productId === productId ? { ...i, quantity: Math.min(50, qty) } : i,
      ),
    );
  };

  const handleRemoveCart = (productId: number) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  };

  const handleUpdateNote = (productId: number, note: string) => {
    setCart((prev) =>
      prev.map((i) => (i.productId === productId ? { ...i, itemNotes: note } : i)),
    );
  };

  const handleOrderCreated = (order: OrderRecord, whatsappUrl: string) => {
    setLastCreatedOrder(order);
    setLastWhatsappUrl(whatsappUrl);
    setCart([]);
    navigate(`/order/${order.orderNumber}`);
  };

  // =========================================================================
  // SEPARATE PROTECTED ADMIN ROUTES (/admin and /admin/login)
  // =========================================================================
  if (currentPath === '/admin/login' || currentPath.startsWith('/admin/login/')) {
    return (
      <AdminLoginPage
        lang={lang}
        authState={adminAuth}
        onRefreshAuth={refreshAdminAuth}
        onNavigate={navigate}
      />
    );
  }

  if (currentPath === '/admin' || currentPath.startsWith('/admin/')) {
    if (adminAuth.loading) {
      return (
        <div className="min-h-screen bg-[#24140B] text-[#FAF7F2] flex items-center justify-center text-sm">
          {lang === 'ar' ? 'جارٍ التحقق من الصلاحيات...' : 'Verifying access...'}
        </div>
      );
    }
    if (!adminAuth.signedIn || !adminAuth.isAdmin || !adminAuth.adminUser) {
      return (
        <AdminLoginPage
          lang={lang}
          authState={adminAuth}
          onRefreshAuth={refreshAdminAuth}
          onNavigate={navigate}
        />
      );
    }
    return (
      <AdminDashboard
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
        currentAdmin={adminAuth.adminUser}
        onNavigate={navigate}
        onRefreshPublic={fetchPublicData}
      />
    );
  }

  // =========================================================================
  // CUSTOMER STOREFRONT ROUTES
  // =========================================================================
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const renderPage = () => {
    if (loading) {
      return (
        <div className="min-h-[60vh] flex items-center justify-center text-sm text-[#6E4F3D]">
          {lang === 'ar' ? 'جارٍ تحميل مطاعم ومطابخ المراسيم...' : 'Loading Al Marasim...'}
        </div>
      );
    }

    if (loadError) {
      return (
        <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-4">
          <p className="text-rose-800 font-medium">{loadError}</p>
          <button
            type="button"
            onClick={fetchPublicData}
            className="px-6 py-2.5 bg-[#3F2312] text-[#FAF7F2] text-sm font-semibold rounded-lg cursor-pointer"
          >
            {lang === 'ar' ? 'إعادة المحاولة' : 'Retry'}
          </button>
        </div>
      );
    }

    const publicProducts =
      settings.show_unpriced_items === 'false'
        ? products.filter((p) => p.priceYer > 0 && p.priceConfirmed)
        : products;

    if (currentPath === '/') {
      return (
        <HomePage
          lang={lang}
          settings={settings}
          categories={categories}
          products={publicProducts}
          offers={offers}
          branches={branches}
          onNavigate={navigate}
          onAddToCart={(p) => handleAddToCart(p, 1)}
          onSelectCategory={(id) => setSelectedCategoryId(id)}
        />
      );
    }

    if (currentPath === '/menu') {
      return (
        <MenuPage
          lang={lang}
          categories={categories}
          products={publicProducts}
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={setSelectedCategoryId}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/categories') {
      return (
        <CategoriesPage
          lang={lang}
          categories={categories}
          products={publicProducts}
          onSelectCategory={(id) => setSelectedCategoryId(id)}
          onNavigate={navigate}
        />
      );
    }

    if (currentPath.startsWith('/dish/')) {
      const slug = decodeURIComponent(currentPath.slice('/dish/'.length));
      const product = products.find((p) => p.slug === slug);
      const related = products.filter(
        (p) => p.id !== product?.id && p.categoryId === product?.categoryId,
      );
      return (
        <FoodDetailsPage
          lang={lang}
          product={product}
          related={related.length ? related : products.filter((p) => p.id !== product?.id)}
          onAddToCart={handleAddToCart}
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/offers') {
      return <OffersPage lang={lang} offers={offers} onNavigate={navigate} />;
    }

    if (currentPath === '/about') {
      return <AboutPage lang={lang} settings={settings} onNavigate={navigate} />;
    }

    if (currentPath === '/branches') {
      return <BranchesPage lang={lang} branches={branches} onNavigate={navigate} />;
    }

    if (currentPath === '/gallery') {
      return <GalleryPage lang={lang} settings={settings} />;
    }

    if (currentPath === '/contact') {
      return <ContactPage lang={lang} branches={branches} settings={settings} />;
    }

    if (currentPath === '/cart') {
      return (
        <CartPage
          lang={lang}
          items={cart}
          onUpdateQty={handleUpdateQty}
          onRemove={handleRemoveCart}
          onUpdateNote={handleUpdateNote}
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/checkout') {
      return (
        <CheckoutPage
          lang={lang}
          items={cart}
          branches={branches}
          settings={settings}
          onOrderCreated={handleOrderCreated}
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/order' || currentPath.startsWith('/order/')) {
      const num = currentPath.startsWith('/order/')
        ? decodeURIComponent(currentPath.slice('/order/'.length))
        : undefined;
      return (
        <OrderStatusPage
          lang={lang}
          orderNumberFromUrl={num}
          lastCreatedOrder={lastCreatedOrder}
          lastWhatsappUrl={lastWhatsappUrl}
          onNavigate={navigate}
        />
      );
    }

    if (currentPath === '/privacy') {
      return <LegalPage lang={lang} type="privacy" />;
    }

    if (currentPath === '/terms') {
      return <LegalPage lang={lang} type="terms" />;
    }

    return <NotFoundPage lang={lang} onNavigate={navigate} />;
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#24140B]">
      <StoreHeader
        lang={lang}
        onToggleLang={() => setLang((l) => (l === 'ar' ? 'en' : 'ar'))}
        currentPath={currentPath}
        onNavigate={navigate}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
      />

      <main className="flex-1">{renderPage()}</main>

      <StoreFooter
        lang={lang}
        branches={branches}
        settings={settings}
        onNavigate={navigate}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        lang={lang}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemove={handleRemoveCart}
        onUpdateNote={handleUpdateNote}
        onGoToCart={() => navigate('/cart')}
        onGoToCheckout={() => navigate('/checkout')}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 bg-[#24140B] text-[#FAF7F2] border border-[#EBB827]/60 px-5 py-2.5 rounded-lg shadow-xl text-xs font-medium no-print"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
