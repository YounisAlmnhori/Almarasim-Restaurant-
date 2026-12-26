import type { Language } from './types.ts';

export const LOGO_PATH = '/assets/aistudio/IMG-20261227-WA0000_4b96e048.jpg';

export function t(lang: Language, ar: string, en: string): string {
  return lang === 'ar' ? ar : en;
}

export const ORDER_STATUS_LABELS: Record<
  string,
  { ar: string; en: string; colorClass: string }
> = {
  pending: {
    ar: 'بانتظار التأكيد',
    en: 'Pending',
    colorClass: 'bg-amber-100 text-amber-900 border border-amber-300',
  },
  confirmed: {
    ar: 'تم التأكيد',
    en: 'Confirmed',
    colorClass: 'bg-sky-100 text-sky-900 border border-sky-300',
  },
  preparing: {
    ar: 'قيد التجهيز',
    en: 'Preparing',
    colorClass: 'bg-orange-100 text-orange-900 border border-orange-300',
  },
  ready: {
    ar: 'جاهز للاستلام / التوصيل',
    en: 'Ready',
    colorClass: 'bg-indigo-100 text-indigo-900 border border-indigo-300',
  },
  completed: {
    ar: 'مكتمل',
    en: 'Completed',
    colorClass: 'bg-emerald-100 text-emerald-900 border border-emerald-300',
  },
  cancelled: {
    ar: 'ملغي',
    en: 'Cancelled',
    colorClass: 'bg-rose-100 text-rose-900 border border-rose-300',
  },
};
