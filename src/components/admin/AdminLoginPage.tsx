import { useState } from 'react';
import { ShieldCheck, LogOut, ArrowRight, ArrowLeft } from 'lucide-react';
import type { Language } from '../../lib/types.ts';
import { LOGO_PATH, t } from '../../lib/i18n.ts';
import { signInWithGoogle, logOut, authFetch } from '../../lib/firebase.ts';

interface AdminLoginPageProps {
  lang: Language;
  authState: {
    loading: boolean;
    signedIn: boolean;
    isAdmin: boolean;
    needsBootstrap: boolean;
    email: string;
    displayName: string;
  };
  onRefreshAuth: () => Promise<void>;
  onNavigate: (path: string) => void;
}

export function AdminLoginPage({
  lang,
  authState,
  onRefreshAuth,
  onNavigate,
}: AdminLoginPageProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  const handleGoogleLogin = async () => {
    setError('');
    setBusy(true);
    try {
      await signInWithGoogle();
      await onRefreshAuth();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.includes('popup-closed')) {
        setError(t(lang, 'تعذر إتمام تسجيل الدخول. يرجى المحاولة مجددًا.', 'Sign-in failed. Please try again.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleBootstrap = async () => {
    setError('');
    setBusy(true);
    try {
      const res = await authFetch('/api/admin/bootstrap', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t(lang, 'تعذر تفعيل حساب المسؤول.', 'Could not activate admin account.'));
        return;
      }
      await onRefreshAuth();
      onNavigate('/admin');
    } catch {
      setError(t(lang, 'حدث خطأ في الاتصال.', 'Network error.'));
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    await logOut();
    await onRefreshAuth();
  };

  return (
    <div className="min-h-screen bg-[#24140B] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#FAF7F2] rounded-2xl p-8 border border-[#EBB827]/40 shadow-2xl space-y-6">
        <div className="text-center space-y-3">
          <img
            src={LOGO_PATH}
            alt="AL MARASIM"
            className="w-20 h-20 mx-auto rounded-full object-cover bg-white border-2 border-[#EBB827]"
          />
          <div>
            <h1 className="font-display text-2xl font-bold text-[#3F2312]">
              {t(lang, 'لوحة تحكم المراسيم', 'Al Marasim Admin Portal')}
            </h1>
            <p className="text-xs text-[#6E4F3D] mt-1">
              {t(
                lang,
                'بوابة إدارية محمية — الوصول مقتصر على المسؤولين المصرح لهم فقط',
                'Protected portal — authorized administrators only',
              )}
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
            {error}
          </div>
        )}

        {authState.loading ? (
          <div className="py-6 text-center text-sm text-[#6E4F3D]">
            {t(lang, 'جارٍ التحقق من الجلسة...', 'Checking session...')}
          </div>
        ) : !authState.signedIn ? (
          <div className="space-y-4">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleLogin}
              className="w-full py-3 px-4 bg-[#3F2312] hover:bg-[#24140B] disabled:opacity-50 text-[#FAF7F2] font-semibold text-sm rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#EBB827]" />
              <span>
                {busy
                  ? t(lang, 'جارٍ تسجيل الدخول...', 'Signing in...')
                  : t(lang, 'تسجيل الدخول الآمن عبر Google', 'Sign in with Google')}
              </span>
            </button>
            <p className="text-xs text-center text-[#6E4F3D] leading-relaxed">
              {t(
                lang,
                'يتم التحقق من هوية المسؤول عبر رموز مصادقة مشفرة على الخادم مع تسجيل كامل لجميع العمليات.',
                'Administrator identity is verified cryptographically on the server with full audit logging.',
              )}
            </p>
          </div>
        ) : authState.isAdmin ? (
          <div className="space-y-3 text-center">
            <p className="text-sm text-[#3F2312]">
              {t(lang, 'مرحبًا', 'Welcome')}, <strong>{authState.email}</strong>
            </p>
            <button
              type="button"
              onClick={() => onNavigate('/admin')}
              className="w-full py-3 px-4 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold text-sm rounded-lg cursor-pointer"
            >
              {t(lang, 'الدخول إلى لوحة التحكم', 'Open Admin Dashboard')}
            </button>
          </div>
        ) : authState.needsBootstrap ? (
          <div className="space-y-4">
            <div className="p-4 bg-white border border-[#EBB827] rounded-xl text-xs text-[#3F2312] leading-relaxed space-y-1">
              <div className="font-bold">
                {t(lang, 'الإعداد الأولي لحساب المدير الرئيسي', 'Initial Super Admin Setup')}
              </div>
              <p>
                {t(
                  lang,
                  `لا يوجد حساب مدير مسجل بعد. بالضغط أدناه سيتم اعتماد (${authState.email}) كمدير رئيسي أول وإغلاق الإعداد الأولي تلقائيًا.`,
                  `No administrator exists yet. Activating below grants super_admin access to (${authState.email}) and locks first-time setup.`,
                )}
              </p>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleBootstrap}
              className="w-full py-3 px-4 bg-[#EBB827] hover:bg-[#D4A115] text-[#24140B] font-bold text-sm rounded-lg cursor-pointer"
            >
              {busy
                ? t(lang, 'جارٍ التفعيل...', 'Activating...')
                : t(lang, 'تفعيل حساب المدير الرئيسي', 'Activate Super Admin')}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-2 text-xs text-[#6E4F3D] hover:text-[#3F2312] inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t(lang, 'تسجيل خروج', 'Sign out')}</span>
            </button>
          </div>
        ) : (
          <div className="space-y-4 text-center">
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 leading-relaxed">
              {t(
                lang,
                `الحساب (${authState.email}) غير مصرح له بالدخول إلى لوحة الإدارة. يرجى طلب إضافته من المدير الرئيسي.`,
                `The account (${authState.email}) is not authorized to access the admin dashboard.`,
              )}
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full py-2.5 border border-[#E5DAC8] hover:bg-white text-[#3F2312] text-sm font-medium rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>{t(lang, 'تبديل الحساب / تسجيل خروج', 'Switch Account / Sign Out')}</span>
            </button>
          </div>
        )}

        <div className="pt-4 border-t border-[#E5DAC8] text-center">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="text-xs text-[#6E4F3D] hover:text-[#3F2312] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <BackIcon className="w-3.5 h-3.5" />
            <span>{t(lang, 'العودة إلى موقع العملاء', 'Return to Storefront')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
