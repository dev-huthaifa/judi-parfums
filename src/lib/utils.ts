import type { GenderTarget, Order, OrderStatus, ScentFamily } from '../../shared/types';

export function formatPrice(amount: number, currencySymbol = 'ريال'): string {
  return `${Number(amount || 0).toLocaleString('en-US')} ${currencySymbol}`;
}

export const SCENT_FAMILY_LABELS: Record<ScentFamily, string> = {
  oriental: 'شرقي فاخر',
  floral: 'زهري ناعم',
  woody: 'خشبي وعود',
  amber: 'عنبري دافئ',
  musk: 'مسكي نقي',
  bakhoor: 'بخور ولبان',
};

export const GENDER_LABELS: Record<GenderTarget, string> = {
  unisex: 'للجنسين',
  women: 'نسائي',
  men: 'رجالي',
};

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string; stepIndex: number }
> = {
  new: {
    label: 'طلب جديد',
    colorClass: 'bg-amber-500/15 text-amber-300 border-amber-400/30',
    stepIndex: 0,
  },
  confirmed: {
    label: 'تم التأكيد',
    colorClass: 'bg-sky-500/15 text-sky-300 border-sky-400/30',
    stepIndex: 1,
  },
  preparing: {
    label: 'جاري التجهيز والتغليف',
    colorClass: 'bg-purple-500/15 text-purple-300 border-purple-400/30',
    stepIndex: 2,
  },
  shipped: {
    label: 'خرج للتوصيل',
    colorClass: 'bg-teal-500/15 text-teal-300 border-teal-400/30',
    stepIndex: 3,
  },
  delivered: {
    label: 'تم التسليم',
    colorClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30',
    stepIndex: 4,
  },
  cancelled: {
    label: 'ملغي',
    colorClass: 'bg-rose-500/15 text-rose-300 border-rose-400/30',
    stepIndex: -1,
  },
};

export const PAYMENT_METHOD_LABELS: Record<Order['paymentMethod'], string> = {
  cod: 'الدفع عند الاستلام',
  kuraimi: 'حوالة عبر بنك الكريمي',
  bank_transfer: 'تحويل بنكي / صرافة',
};

export function formatWhatsAppNumber(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('967')) return digits;
  if (digits.startsWith('00967')) return digits.slice(2);
  if (digits.startsWith('7') && digits.length === 9) return `967${digits}`;
  return digits;
}

export function buildOrderWhatsAppUrl(
  whatsappNumber: string,
  order: Order,
  currencySymbol = 'ريال'
): string {
  const lines: string[] = [
    `✨ *طلب جديد من متجر جودي للعطور (JUDI)* ✨`,
    `رقم الطلب: *${order.orderNumber}*`,
    `العميل: ${order.customerName}`,
    `الجوال: ${order.customerPhone}`,
    `المدينة: ${order.city}${order.address ? ` — ${order.address}` : ''}`,
    `طريقة الدفع: ${PAYMENT_METHOD_LABELS[order.paymentMethod]}`,
    ``,
    `🛍️ *الأصناف المطلوبة:*`,
  ];

  order.items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.nameAr} (${item.variantLabel}) × ${item.quantity} = ${formatPrice(
        item.unitPrice * item.quantity,
        currencySymbol
      )}`
    );
    if (item.giftMeta) {
      lines.push(`   🎁 تغليف: ${item.giftMeta.boxStyle} | شريط: ${item.giftMeta.ribbonColor}`);
      if (item.giftMeta.cardMessage) {
        lines.push(`   💌 بطاقة الإهداء: "${item.giftMeta.cardMessage}"`);
      }
    }
  });

  lines.push(``);
  lines.push(`المجموع الفرعي: ${formatPrice(order.subtotal, currencySymbol)}`);
  if (order.discount > 0) {
    lines.push(
      `الخصم${order.couponCode ? ` (${order.couponCode})` : ''}: -${formatPrice(
        order.discount,
        currencySymbol
      )}`
    );
  }
  lines.push(
    `التوصيل: ${order.shippingFee === 0 ? 'مجاني ✨' : formatPrice(order.shippingFee, currencySymbol)}`
  );
  lines.push(`*الإجمالي النهائي: ${formatPrice(order.total, currencySymbol)}*`);

  if (order.notes) {
    lines.push(``);
    lines.push(`ملاحظات: ${order.notes}`);
  }

  const target = formatWhatsAppNumber(whatsappNumber);
  return `https://wa.me/${target}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export function buildQuickWhatsAppUrl(whatsappNumber: string, text: string): string {
  const target = formatWhatsAppNumber(whatsappNumber);
  return `https://wa.me/${target}?text=${encodeURIComponent(text)}`;
}
