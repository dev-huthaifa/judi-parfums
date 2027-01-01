import { useState } from 'react';
import { Check, Package, Search, Truck, X } from 'lucide-react';
import type { Order } from '../../shared/types';
import { storefrontApi } from '../lib/api';
import { formatPrice, ORDER_STATUS_META } from '../lib/utils';

interface OrderTrackingModalProps {
  isOpen: boolean;
  currencySymbol: string;
  onClose: () => void;
}

const TIMELINE_STEPS = [
  'طلب جديد',
  'تم التأكيد',
  'جاري التجهيز والتغليف',
  'خرج للتوصيل',
  'تم التسليم',
];

export function OrderTrackingModal({
  isOpen,
  currencySymbol,
  onClose,
}: OrderTrackingModalProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await storefrontApi.trackOrders(query.trim());
      setOrders(res.orders);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر البحث عن الطلب');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="تتبع طلبك في جودي"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="safe-pb max-h-[92dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl border-t border-[#D8B56C]/35 bg-[#0A1816] p-5 shadow-2xl sm:max-h-[90vh] sm:rounded-md sm:border sm:p-6"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
        <div className="mb-5 flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <Truck className="h-5 w-5 text-[#D8B56C]" />
            <div>
              <h3 className="font-editorial text-2xl font-bold text-[#F4ECE0]">تتبّع طلبك مباشرة</h3>
              <p className="text-xs text-[#9FB5B1]">
                أدخل رقم الطلب (مثلاً: JUDI-2026-4910) أو رقم جوالك لمعرفة الحالة لحظياً
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-9 w-9 items-center justify-center rounded-sm border border-white/15 text-[#F4ECE0] hover:border-[#D8B56C]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="JUDI-2026-4910 أو رقم الجوال..."
            className="flex-1 rounded-sm border border-white/15 bg-black/30 px-4 py-2.5 text-sm text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="btn-gold-luxury inline-flex items-center gap-2 rounded-sm px-5 py-2.5 text-sm font-bold"
          >
            <Search className="h-4 w-4" />
            <span>{loading ? 'جارٍ البحث...' : 'تتبّع'}</span>
          </button>
        </form>

        {error && <p className="mt-3 text-xs text-rose-400">{error}</p>}

        {orders !== null && (
          <div className="mt-6 space-y-4">
            {orders.length === 0 ? (
              <div className="rounded-sm border border-white/10 bg-black/25 p-8 text-center text-xs text-[#9FB5B1]">
                لم يتم العثور على طلبات مطابقة للبيانات المدخلة. تأكد من رقم الطلب أو الجوال.
              </div>
            ) : (
              orders.map((order) => {
                const statusMeta = ORDER_STATUS_META[order.status];
                return (
                  <div
                    key={order.id}
                    className="space-y-4 rounded-sm border border-[#D8B56C]/25 bg-[#071110]/85 p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-latin text-base font-bold text-[#F2DA9B]">
                          {order.orderNumber}
                        </span>
                        <div className="text-xs text-[#9FB5B1]">
                          {order.customerName} — {order.city}
                        </div>
                      </div>
                      <span
                        className={`rounded-sm border px-3 py-1 text-xs font-bold ${statusMeta.colorClass}`}
                      >
                        {statusMeta.label}
                      </span>
                    </div>

                    {/* Visual Progress Steps */}
                    {order.status !== 'cancelled' && (
                      <div className="grid grid-cols-5 gap-1.5 pt-2">
                        {TIMELINE_STEPS.map((label, idx) => {
                          const completed = idx <= statusMeta.stepIndex;
                          return (
                            <div key={label} className="text-center">
                              <div
                                className={`mx-auto flex h-7 w-7 items-center justify-center rounded-full border text-[11px] ${
                                  completed
                                    ? 'border-[#D8B56C] bg-[#D8B56C] text-[#071110]'
                                    : 'border-white/15 bg-white/5 text-[#9FB5B1]'
                                }`}
                              >
                                {completed ? <Check className="h-3.5 w-3.5" /> : idx + 1}
                              </div>
                              <div
                                className={`mt-1.5 text-[10px] leading-tight ${
                                  completed ? 'text-[#F4ECE0]' : 'text-[#9FB5B1]/60'
                                }`}
                              >
                                {label}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}

                    <div className="space-y-1.5 border-t border-white/10 pt-3 text-xs">
                      {order.items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between text-[#CDE0DC]">
                          <span className="inline-flex items-center gap-1.5">
                            <Package className="h-3.5 w-3.5 text-[#D8B56C]" />
                            {item.nameAr} ({item.variantLabel}) × {item.quantity}
                          </span>
                          <span>{formatPrice(item.unitPrice * item.quantity, currencySymbol)}</span>
                        </div>
                      ))}
                      <div className="flex justify-between pt-2 font-bold text-[#F2DA9B]">
                        <span>الإجمالي</span>
                        <span>{formatPrice(order.total, currencySymbol)}</span>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}
