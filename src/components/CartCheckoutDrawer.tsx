import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Gift,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type { Order, OrderItem } from '../../shared/types';
import { storefrontApi } from '../lib/api';
import { assetUrl } from '../lib/assets';
import {
  buildOrderWhatsAppUrl,
  formatPrice,
  PAYMENT_METHOD_LABELS,
} from '../lib/utils';

interface CartCheckoutDrawerProps {
  isOpen: boolean;
  items: OrderItem[];
  currencySymbol: string;
  shippingFee: number;
  freeShippingThreshold: number;
  freeGiftThreshold: number;
  freeGiftDescription: string;
  whatsappPrimary: string;
  whatsappSecondary: string;
  onClose: () => void;
  onUpdateQty: (itemId: string, delta: number) => void;
  onRemoveItem: (itemId: string) => void;
  onClearCart: () => void;
  onOrderCreated: (order: Order) => void;
}

export function CartCheckoutDrawer({
  isOpen,
  items,
  currencySymbol,
  shippingFee,
  freeShippingThreshold,
  freeGiftThreshold,
  freeGiftDescription,
  whatsappPrimary,
  whatsappSecondary,
  onClose,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  onOrderCreated,
}: CartCheckoutDrawerProps) {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discount: number;
    description: string;
  } | null>(null);
  const [couponError, setCouponError] = useState('');
  const [checkingCoupon, setCheckingCoupon] = useState(false);

  // Checkout form fields
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [city, setCity] = useState('صنعاء');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<Order['paymentMethod']>('cod');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [completedOrder, setCompletedOrder] = useState<Order | null>(null);

  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const discount = appliedCoupon ? Math.min(appliedCoupon.discount, subtotal) : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const effectiveShipping =
    items.length === 0 ? 0 : afterDiscount >= freeShippingThreshold ? 0 : shippingFee;
  const total = afterDiscount + effectiveShipping;

  const freeShippingProgress = Math.min(100, Math.round((afterDiscount / Math.max(1, freeShippingThreshold)) * 100));
  const qualifiesForFreeGift = subtotal >= freeGiftThreshold;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponError('');
    setCheckingCoupon(true);
    try {
      const res = await storefrontApi.validateCoupon(couponInput.trim(), subtotal);
      setAppliedCoupon({
        code: res.coupon.code,
        discount: res.discount,
        description: res.coupon.description,
      });
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err instanceof Error ? err.message : 'كود الخصم غير صالح');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await storefrontApi.createOrder({
        customerName,
        customerPhone,
        city,
        address,
        notes,
        paymentMethod,
        items,
        couponCode: appliedCoupon?.code,
      });
      setCompletedOrder(res.order);
      onOrderCreated(res.order);
      onClearCart();
      setAppliedCoupon(null);
      setCouponInput('');
      setStep('success');
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'تعذّر إتمام الطلب حالياً');
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    if (step === 'success') {
      setStep('cart');
      setCompletedOrder(null);
    }
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/75 backdrop-blur-sm">
          <div className="flex-1" onClick={handleClose} />
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 260 }}
            role="dialog"
            aria-modal="true"
            aria-label="سلة المشتريات"
            className="flex h-[100dvh] w-full max-w-lg flex-col border-r border-[#D8B56C]/25 bg-gradient-to-b from-[#0E201E] via-[#091614] to-[#071110] shadow-2xl"
          >
            {/* Header */}
            <div className="safe-pt flex items-center justify-between border-b border-white/10 px-4 py-3.5 sm:px-6 sm:py-4">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#D8B56C]" />
                <div>
                  <h3 className="font-editorial text-xl font-bold text-[#F4ECE0]">
                    {step === 'cart'
                      ? 'سلة جودي الفاخرة'
                      : step === 'checkout'
                      ? 'تأكيد الطلب والتوصيل'
                      : 'تم استلام طلبك بنجاح'}
                  </h3>
                  {step === 'cart' && (
                    <p className="text-xs text-[#9FB5B1]">{items.length} أصناف في السلة</p>
                  )}
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="إغلاق السلة"
                className="flex h-9 w-9 items-center justify-center rounded-sm border border-white/15 text-[#F4ECE0] hover:border-[#D8B56C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5">
              {step === 'cart' && (
                <>
                  {items.length === 0 ? (
                    <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                      <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#D8B56C]/25 bg-[#335350]/20 text-[#D8B56C]">
                        <ShoppingBag className="h-7 w-7" />
                      </div>
                      <h4 className="font-editorial text-xl font-bold text-[#F4ECE0]">
                        سلتك لا تزال فارغة
                      </h4>
                      <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#9FB5B1]">
                        تصفّح إصدارات جودي الحصرية أو صمّم صندوق هديتك الملكية لتبدأ رحلتك العطرية.
                      </p>
                      <button
                        type="button"
                        onClick={handleClose}
                        className="btn-gold-luxury mt-6 rounded-sm px-6 py-2.5 text-sm font-bold"
                      >
                        تصفّح العطور الآن
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {/* Free Shipping & Complimentary Musk Gift Progress */}
                      <div className="space-y-2.5 rounded-sm border border-[#D8B56C]/20 bg-[#0A1816]/85 p-3.5 text-xs">
                        <div className="flex items-center justify-between text-[#CDE0DC]">
                          <span className="inline-flex items-center gap-1.5">
                            <Truck className="h-3.5 w-3.5 text-[#D8B56C]" />
                            {effectiveShipping === 0
                              ? 'تهانينا! حصلت على توصيل مجاني ✨'
                              : `أضف ${formatPrice(
                                  freeShippingThreshold - afterDiscount,
                                  currencySymbol
                                )} للتوصيل المجاني`}
                          </span>
                          <span className="text-[#D8B56C]">{freeShippingProgress}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-l from-[#F2DA9B] to-[#335350] transition-all duration-500"
                            style={{ width: `${freeShippingProgress}%` }}
                          />
                        </div>
                        {qualifiesForFreeGift && (
                          <div className="flex items-center gap-1.5 pt-1 text-emerald-300">
                            <Gift className="h-3.5 w-3.5 shrink-0" />
                            <span>{freeGiftDescription}</span>
                          </div>
                        )}
                      </div>

                      {/* Cart Items List */}
                      <div className="space-y-3">
                        {items.map((item) => (
                          <div
                            key={item.id}
                            className="flex gap-3.5 rounded-sm border border-white/10 bg-black/25 p-3.5"
                          >
                            <img
                              src={item.image}
                              alt={item.nameAr}
                              className="h-20 w-16 shrink-0 rounded-sm object-cover"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <h4 className="truncate font-editorial text-base font-bold text-[#F4ECE0]">
                                    {item.nameAr}
                                  </h4>
                                  <p className="text-[11px] text-[#9FB5B1]">{item.variantLabel}</p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onRemoveItem(item.id)}
                                  aria-label="حذف من السلة"
                                  className="text-[#9FB5B1] hover:text-rose-400"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </div>

                              {item.giftMeta && (
                                <div className="mt-1.5 rounded-sm border border-[#D8B56C]/20 bg-[#335350]/15 px-2 py-1 text-[11px] text-[#CDE0DC]">
                                  🎁 شريط {item.giftMeta.ribbonColor}
                                  {item.giftMeta.cardMessage && (
                                    <span className="block truncate opacity-85">
                                      💌 &ldquo;{item.giftMeta.cardMessage}&rdquo;
                                    </span>
                                  )}
                                </div>
                              )}

                              <div className="mt-3 flex items-center justify-between">
                                <div className="flex items-center rounded-sm border border-white/15 bg-black/30">
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.id, -1)}
                                    aria-label="إنقاص"
                                    className="px-2 py-1 text-[#F4ECE0] hover:text-[#F2DA9B]"
                                  >
                                    <Minus className="h-3.5 w-3.5" />
                                  </button>
                                  <span className="w-7 text-center text-xs font-bold">
                                    {item.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => onUpdateQty(item.id, 1)}
                                    aria-label="زيادة"
                                    className="px-2 py-1 text-[#F4ECE0] hover:text-[#F2DA9B]"
                                  >
                                    <Plus className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                                <span className="text-sm font-bold text-[#F2DA9B]">
                                  {formatPrice(item.unitPrice * item.quantity, currencySymbol)}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Coupon Form */}
                      <form
                        onSubmit={handleApplyCoupon}
                        className="rounded-sm border border-white/10 bg-[#0A1816]/80 p-3.5"
                      >
                        <div className="mb-2 flex items-center justify-between text-xs">
                          <span className="inline-flex items-center gap-1.5 text-[#F4ECE0]">
                            <Tag className="h-3.5 w-3.5 text-[#D8B56C]" />
                            هل لديك كود خصم؟
                          </span>
                          <span className="text-[11px] text-[#9FB5B1]">جرّب: JUDI10 أو PINKDAY</span>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value)}
                            placeholder="أدخل الكود هنا..."
                            className="flex-1 rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-xs uppercase text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={checkingCoupon}
                            className="rounded-sm border border-[#D8B56C]/50 bg-[#D8B56C]/15 px-4 py-2 text-xs font-bold text-[#F2DA9B] hover:bg-[#D8B56C]/25"
                          >
                            {checkingCoupon ? '...' : 'تفعيل'}
                          </button>
                        </div>
                        {couponError && (
                          <p className="mt-1.5 text-xs text-rose-400">{couponError}</p>
                        )}
                        {appliedCoupon && (
                          <div className="mt-2 flex items-center justify-between rounded-sm bg-emerald-500/15 px-2.5 py-1.5 text-xs text-emerald-300">
                            <span className="inline-flex items-center gap-1">
                              <Check className="h-3.5 w-3.5" />
                              تم تفعيل {appliedCoupon.code} (-
                              {formatPrice(appliedCoupon.discount, currencySymbol)})
                            </span>
                            <button
                              type="button"
                              onClick={() => setAppliedCoupon(null)}
                              className="text-[11px] underline"
                            >
                              إلغاء
                            </button>
                          </div>
                        )}
                      </form>
                    </div>
                  )}
                </>
              )}

              {step === 'checkout' && (
                <form id="judi-checkout-form" onSubmit={handlePlaceOrder} className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setStep('cart')}
                    className="inline-flex items-center gap-1.5 text-xs text-[#D8B56C] hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5 rotate-180" />
                    <span>العودة لمراجعة السلة</span>
                  </button>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#CDE0DC]">
                      الاسم الكامل *
                    </label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="الاسم الثلاثي"
                      className="w-full rounded-sm border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#CDE0DC]">
                        رقم الجوال (واتساب) *
                      </label>
                      <input
                        type="tel"
                        required
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="7XXXXXXXX"
                        className="w-full rounded-sm border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-xs font-medium text-[#CDE0DC]">
                        المدينة / المحافظة *
                      </label>
                      <select
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        className="w-full rounded-sm border border-white/15 bg-[#0A1816] px-3.5 py-2.5 text-sm text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
                      >
                        {['صنعاء', 'عدن', 'تعز', 'المكلا', 'إب', 'الحديدة', 'مأرب', 'ذمار', 'سيئون', 'أخرى'].map(
                          (c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          )
                        )}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#CDE0DC]">
                      العنوان التفصيلي
                    </label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="الحي / الشارع / أقرب معلم للتوصيل"
                      className="w-full rounded-sm border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-xs font-medium text-[#CDE0DC]">
                      طريقة الدفع المفضلة
                    </label>
                    <div className="grid grid-cols-1 gap-2">
                      {(['cod', 'kuraimi', 'bank_transfer'] as const).map((method) => (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`flex items-center justify-between rounded-sm border px-4 py-3 text-right text-xs font-medium transition-all ${
                            paymentMethod === method
                              ? 'border-[#D8B56C] bg-[#D8B56C]/15 text-[#F2DA9B]'
                              : 'border-white/12 bg-white/[0.02] text-[#9FB5B1]'
                          }`}
                        >
                          <span>{PAYMENT_METHOD_LABELS[method]}</span>
                          {paymentMethod === method && <Check className="h-4 w-4" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-[#CDE0DC]">
                      ملاحظات إضافية (مثلاً: نوع العطر المختار داخل العرض أو نوع المسك الهدية)
                    </label>
                    <textarea
                      rows={2}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="اكتب ملاحظاتك هنا..."
                      className="w-full rounded-sm border border-white/15 bg-black/30 px-3.5 py-2.5 text-sm text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
                    />
                  </div>

                  {submitError && (
                    <div className="rounded-sm border border-rose-500/40 bg-rose-500/15 p-3 text-xs text-rose-200">
                      {submitError}
                    </div>
                  )}
                </form>
              )}

              {step === 'success' && completedOrder && (
                <div className="space-y-5">
                  <div className="rounded-md border border-emerald-400/35 bg-emerald-500/10 p-5 text-center">
                    <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-400" />
                    <h4 className="mt-3 font-editorial text-2xl font-bold text-[#F4ECE0]">
                      شكراً لثقتك بدار جودي للعطور
                    </h4>
                    <p className="mt-1 text-xs text-[#CDE0DC]">
                      تم تسجيل طلبك في النظام بنجاح ويمكنك تتبّعه في أي وقت برقم الطلب:
                    </p>
                    <div className="mt-3 inline-block rounded-sm border border-[#D8B56C]/50 bg-[#071110] px-4 py-1.5 font-latin text-lg font-bold tracking-widest text-[#F2DA9B]">
                      {completedOrder.orderNumber}
                    </div>
                  </div>

                  {/* Printable Luxury Receipt */}
                  <div
                    id="judi-printable-invoice"
                    className="space-y-3 rounded-sm border border-[#D8B56C]/25 bg-[#0A1816] p-4 text-xs"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                      <img
                        src={assetUrl('/brand/logo-gold.png')}
                        alt="JUDI"
                        className="h-9 w-auto object-contain"
                      />
                      <div className="text-left">
                        <div className="font-bold text-[#F2DA9B]">{completedOrder.orderNumber}</div>
                        <div className="text-[11px] text-[#9FB5B1]">
                          {new Date(completedOrder.createdAt).toLocaleDateString('ar-YE')}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[#CDE0DC]">
                      <div>العميل: {completedOrder.customerName}</div>
                      <div>الجوال: {completedOrder.customerPhone}</div>
                      <div>المدينة: {completedOrder.city}</div>
                      <div>الدفع: {PAYMENT_METHOD_LABELS[completedOrder.paymentMethod]}</div>
                    </div>

                    <div className="space-y-1.5 border-y border-white/10 py-2.5">
                      {completedOrder.items.map((it) => (
                        <div key={it.id} className="flex justify-between">
                          <span>
                            {it.nameAr} ({it.variantLabel}) × {it.quantity}
                          </span>
                          <span className="font-bold text-[#F2DA9B]">
                            {formatPrice(it.unitPrice * it.quantity, currencySymbol)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex justify-between text-sm font-bold text-[#F2DA9B]">
                      <span>الإجمالي النهائي</span>
                      <span>{formatPrice(completedOrder.total, currencySymbol)}</span>
                    </div>
                  </div>

                  {/* Instant WhatsApp Confirmation + Print */}
                  <div className="space-y-2.5">
                    <a
                      href={buildOrderWhatsAppUrl(whatsappPrimary, completedOrder, currencySymbol)}
                      target="_blank"
                      rel="noreferrer"
                      className="flex w-full items-center justify-center gap-2 rounded-sm bg-emerald-600 px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-emerald-500"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>تأكيد الطلب فوراً عبر واتساب ({whatsappPrimary})</span>
                    </a>
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={buildOrderWhatsAppUrl(whatsappSecondary, completedOrder, currencySymbol)}
                        target="_blank"
                        rel="noreferrer"
                        className="flex items-center justify-center gap-1.5 rounded-sm border border-emerald-500/35 bg-emerald-500/10 py-2.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>الرقم البديل ({whatsappSecondary})</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="flex items-center justify-center gap-1.5 rounded-sm border border-white/15 bg-white/5 py-2.5 text-xs font-medium text-[#F4ECE0] hover:border-[#D8B56C]"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        <span>طباعة الفاتورة</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Totals & Action Button */}
            {items.length > 0 && step !== 'success' && (
              <div className="safe-pb border-t border-white/10 bg-[#071110]/95 px-4 py-4 sm:px-6">
                <div className="mb-3 space-y-1.5 text-xs">
                  <div className="flex justify-between text-[#9FB5B1]">
                    <span>المجموع الفرعي</span>
                    <span>{formatPrice(subtotal, currencySymbol)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-400">
                      <span>خصم الكوبون ({appliedCoupon?.code})</span>
                      <span>-{formatPrice(discount, currencySymbol)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#9FB5B1]">
                    <span>رسوم التوصيل</span>
                    <span>
                      {effectiveShipping === 0
                        ? 'مجاني ✨'
                        : formatPrice(effectiveShipping, currencySymbol)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-white/10 pt-2 text-base font-bold text-[#F2DA9B]">
                    <span>الإجمالي</span>
                    <span>{formatPrice(total, currencySymbol)}</span>
                  </div>
                </div>

                {step === 'cart' ? (
                  <button
                    type="button"
                    onClick={() => setStep('checkout')}
                    className="btn-gold-luxury flex w-full items-center justify-center gap-2 rounded-sm py-3 text-sm font-bold"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>إتمام الطلب الآن</span>
                  </button>
                ) : (
                  <button
                    type="submit"
                    form="judi-checkout-form"
                    disabled={submitting}
                    className="btn-gold-luxury flex w-full items-center justify-center gap-2 rounded-sm py-3 text-sm font-bold disabled:opacity-60"
                  >
                    <Check className="h-4 w-4" />
                    <span>{submitting ? 'جارٍ تسجيل الطلب...' : 'تأكيد وإرسال الطلب'}</span>
                  </button>
                )}
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
