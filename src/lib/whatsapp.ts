/**
 * Shared WhatsApp normalization, privacy masking, validation, and Arabic order message builder.
 * Never hardcodes restaurant WhatsApp numbers.
 */

export function normalizeWhatsAppNumber(raw: string): string {
  // Strip spaces, dashes, parentheses, and leading + or 00
  let digits = raw.replace(/[^\d]/g, '');
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }
  return digits;
}

export function isValidWhatsAppNumber(raw: string): boolean {
  const digits = normalizeWhatsAppNumber(raw);
  // International E.164 digits only: 8 to 15 digits, cannot start with 0
  if (!/^[1-9]\d{7,14}$/.test(digits)) {
    return false;
  }
  // If Yemen country code (967), enforce 12 digits total (967 + 9 digits)
  if (digits.startsWith('967') && digits.length !== 12) {
    return false;
  }
  return true;
}

export function maskPhoneNumber(raw: string): string {
  const digits = normalizeWhatsAppNumber(raw);
  if (!digits) return '';
  if (digits.length <= 6) {
    return digits.slice(0, 2) + '****';
  }
  const head = digits.slice(0, 4);
  const tail = digits.slice(-3);
  const middle = '*'.repeat(Math.max(3, digits.length - 7));
  return `${head}${middle}${tail}`;
}

export function formatYer(amount: number, lang: 'ar' | 'en' = 'ar'): string {
  const formatted = new Intl.NumberFormat(lang === 'ar' ? 'ar-YE' : 'en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return lang === 'ar' ? `${formatted} ر.ي` : `${formatted} YER`;
}

export function formatPlainNumber(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export interface WhatsAppOrderLine {
  nameAr: string;
  quantity: number;
  unitPriceYer: number;
  lineTotalYer: number;
  itemNotes?: string;
}

export interface BuildWhatsAppOrderMessageInput {
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  branchNameAr: string;
  fulfillmentType: 'delivery' | 'pickup';
  deliveryAddress?: string;
  customerNotes?: string;
  items: WhatsAppOrderLine[];
  subtotalYer: number;
  deliveryFeeYer: number;
  totalYer: number;
}

export function buildArabicOrderWhatsAppMessage(
  input: BuildWhatsAppOrderMessageInput,
): string {
  const fulfillmentLabel =
    input.fulfillmentType === 'delivery' ? 'توصيل إلى العنوان' : 'استلام من المطعم';

  const lines: string[] = [
    'مرحبًا مطاعم ومطابخ المراسيم.',
    'طلب جديد من الموقع الإلكتروني.',
    `رقم الطلب: #${input.orderNumber}`,
    '',
    'بيانات العميل:',
    `الاسم: ${input.customerName}`,
    `الهاتف: ${input.customerPhone}`,
    `الفرع: ${input.branchNameAr}`,
    `طريقة الاستلام: ${fulfillmentLabel}`,
  ];

  if (input.fulfillmentType === 'delivery' && input.deliveryAddress?.trim()) {
    lines.push(`عنوان التوصيل: ${input.deliveryAddress.trim()}`);
  }

  lines.push('', 'تفاصيل الطلب:');

  input.items.forEach((item, index) => {
    lines.push(
      `${index + 1}. ${item.nameAr}`,
      `   الكمية: ${item.quantity}`,
      `   سعر الوحدة: ${formatPlainNumber(item.unitPriceYer)} ر.ي`,
      `   الإجمالي: ${formatPlainNumber(item.lineTotalYer)} ر.ي`,
    );
    if (item.itemNotes?.trim()) {
      lines.push(`   ملاحظة: ${item.itemNotes.trim()}`);
    }
  });

  lines.push('');
  if (input.customerNotes?.trim()) {
    lines.push(`ملاحظات العميل: ${input.customerNotes.trim()}`, '');
  }

  lines.push(
    `المجموع: ${formatPlainNumber(input.subtotalYer)} ر.ي`,
    `رسوم التوصيل: ${formatPlainNumber(input.deliveryFeeYer)} ر.ي`,
    `الإجمالي النهائي: ${formatPlainNumber(input.totalYer)} ر.ي`,
    '',
    'شكرًا لاختياركم مطاعم المراسيم.',
  );

  return lines.join('\n');
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const digits = normalizeWhatsAppNumber(whatsappNumber);
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function isSafeHttpUrl(url: string): boolean {
  if (!url || !url.trim()) return true;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
