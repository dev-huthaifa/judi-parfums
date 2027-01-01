import { useState } from 'react';
import { MessageCircle, Printer, Search, Trash2 } from 'lucide-react';
import type { Order, OrderStatus } from '../../../shared/types';
import { adminApi } from '../../lib/api';
import {
  buildQuickWhatsAppUrl,
  formatPrice,
  ORDER_STATUS_META,
  PAYMENT_METHOD_LABELS,
} from '../../lib/utils';

interface AdminOrdersTabProps {
  orders: Order[];
  currencySymbol: string;
  onRefresh: () => Promise<void>;
  onNotify: (msg: string) => void;
}

export function AdminOrdersTab({
  orders,
  currencySymbol,
  onRefresh,
  onNotify,
}: AdminOrdersTabProps) {
  const [statusFilter, setStatusFilter] = useState<OrderStatus | 'all'>('all');
  const [search, setSearch] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(orders[0]?.id || null);

  const filtered = orders.filter((o) => {
    const matchStatus = statusFilter === 'all' || o.status === statusFilter;
    const matchSearch =
      !search.trim() ||
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.customerPhone.includes(search);
    return matchStatus && matchSearch;
  });

  const handleStatusChange = async (orderId: string, status: OrderStatus) => {
    await adminApi.updateOrderStatus(orderId, status);
    await onRefresh();
    onNotify(`تم تحديث حالة الطلب إلى "${ORDER_STATUS_META[status].label}"`);
  };

  const handleDelete = async (order: Order) => {
    if (!window.confirm(`حذف الطلب ${order.orderNumber} نهائياً؟`)) return;
    await adminApi.deleteOrder(order.id);
    await onRefresh();
    onNotify(`تم حذف الطلب ${order.orderNumber}`);
  };

  return (
    <div className="space-y-5">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded-sm border px-3 py-1.5 text-xs ${
              statusFilter === 'all'
                ? 'border-[#D8B56C] bg-[#D8B56C] font-bold text-[#071110]'
                : 'border-white/15 bg-[#0B1917] text-[#CDE0DC]'
            }`}
          >
            الكل ({orders.length})
          </button>
          {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => {
            const count = orders.filter((o) => o.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded-sm border px-3 py-1.5 text-xs ${
                  statusFilter === st
                    ? 'border-[#D8B56C] bg-[#D8B56C] font-bold text-[#071110]'
                    : 'border-white/15 bg-[#0B1917] text-[#CDE0DC]'
                }`}
              >
                {ORDER_STATUS_META[st].label} ({count})
              </button>
            );
          })}
        </div>

        <div className="relative w-64">
          <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9FB5B1]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث برقم الطلب أو الاسم..."
            className="w-full rounded-sm border border-white/15 bg-[#0B1917] py-2 pl-3 pr-9 text-xs text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
          />
        </div>
      </div>

      {/* Orders List */}
      <div className="space-y-3">
        {filtered.length === 0 ? (
          <div className="rounded-md border border-white/10 bg-[#0B1917] py-12 text-center text-xs text-[#9FB5B1]">
            لا توجد طلبات مطابقة للتصفية الحالية.
          </div>
        ) : (
          filtered.map((order) => {
            const expanded = expandedId === order.id;
            const meta = ORDER_STATUS_META[order.status];
            return (
              <div
                key={order.id}
                className="overflow-hidden rounded-md border border-white/10 bg-[#0B1917]/90"
              >
                <div
                  onClick={() => setExpandedId(expanded ? null : order.id)}
                  className="flex cursor-pointer flex-wrap items-center justify-between gap-4 p-4 hover:bg-white/[0.02]"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-latin text-sm font-bold text-[#F2DA9B]">
                        {order.orderNumber}
                      </span>
                      <span className="text-sm font-bold text-[#F4ECE0]">{order.customerName}</span>
                      <span className="text-xs text-[#9FB5B1]" dir="ltr">
                        {order.customerPhone}
                      </span>
                    </div>
                    <div className="text-xs text-[#9FB5B1]">
                      {order.city} {order.address ? `— ${order.address}` : ''} •{' '}
                      {PAYMENT_METHOD_LABELS[order.paymentMethod]} •{' '}
                      {new Date(order.createdAt).toLocaleString('ar-YE')}
                    </div>
                  </div>

                  <div
                    className="flex items-center gap-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="text-left">
                      <div className="text-sm font-bold text-[#F2DA9B]">
                        {formatPrice(order.total, currencySymbol)}
                      </div>
                      <div className="text-[11px] text-[#9FB5B1]">{order.items.length} أصناف</div>
                    </div>

                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                      className={`rounded-sm border px-2.5 py-1.5 text-xs font-bold focus:outline-none ${meta.colorClass}`}
                    >
                      {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                        <option key={st} value={st} className="bg-[#0A1816] text-[#F4ECE0]">
                          {ORDER_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {expanded && (
                  <div className="border-t border-white/10 bg-black/25 p-4 text-xs">
                    <div className="space-y-2">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-white/10 bg-[#071110]/80 p-3"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={item.image}
                              alt={item.nameAr}
                              className="h-11 w-11 rounded-sm object-cover"
                            />
                            <div>
                              <div className="font-bold text-[#F4ECE0]">{item.nameAr}</div>
                              <div className="text-[11px] text-[#9FB5B1]">
                                {item.variantLabel} × {item.quantity}
                              </div>
                              {item.giftMeta && (
                                <div className="mt-1 text-[11px] text-[#D8B56C]">
                                  🎁 تغليف: {item.giftMeta.boxStyle} | شريط:{' '}
                                  {item.giftMeta.ribbonColor} | بطاقة: &ldquo;
                                  {item.giftMeta.cardMessage}&rdquo;
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="font-bold text-[#F2DA9B]">
                            {formatPrice(item.unitPrice * item.quantity, currencySymbol)}
                          </div>
                        </div>
                      ))}
                    </div>

                    {order.notes && (
                      <div className="mt-3 rounded-sm border border-[#D8B56C]/25 bg-[#335350]/15 p-3 text-[#CDE0DC]">
                        <strong className="text-[#F2DA9B]">ملاحظات العميل:</strong> {order.notes}
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3">
                      <div className="flex flex-wrap gap-4 text-[#9FB5B1]">
                        <span>المجموع: {formatPrice(order.subtotal, currencySymbol)}</span>
                        {order.discount > 0 && (
                          <span className="text-emerald-400">
                            الخصم ({order.couponCode}): -{formatPrice(order.discount, currencySymbol)}
                          </span>
                        )}
                        <span>
                          التوصيل:{' '}
                          {order.shippingFee === 0
                            ? 'مجاني'
                            : formatPrice(order.shippingFee, currencySymbol)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={buildQuickWhatsAppUrl(
                            order.customerPhone,
                            `مرحباً ${order.customerName}، نتواصل معك من دار جودي للعطور بخصوص طلبك رقم ${order.orderNumber} — حالته الحالية: ${meta.label}.`
                          )}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-sm bg-emerald-600/25 px-3 py-1.5 text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-600/40"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>مراسلة العميل واتساب</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="inline-flex items-center gap-1.5 rounded-sm border border-white/15 px-3 py-1.5 text-[#F4ECE0] hover:border-[#D8B56C]"
                        >
                          <Printer className="h-3.5 w-3.5" />
                          <span>طباعة</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(order)}
                          className="inline-flex items-center gap-1 rounded-sm border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-rose-300 hover:bg-rose-500/25"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
