import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  Banknote,
  CheckCircle2,
  Clock,
  Package,
  ShoppingBag,
  TrendingUp,
} from 'lucide-react';
import type { AdminStats, Order, OrderStatus } from '../../../shared/types';
import { formatPrice, ORDER_STATUS_META } from '../../lib/utils';

interface AdminOverviewProps {
  stats: AdminStats;
  recentOrders: Order[];
  currencySymbol: string;
  onQuickStatusChange: (orderId: string, status: OrderStatus) => Promise<void>;
  onNavigateTab: (tab: 'orders' | 'products') => void;
}

export function AdminOverview({
  stats,
  recentOrders,
  currencySymbol,
  onQuickStatusChange,
  onNavigateTab,
}: AdminOverviewProps) {
  const kpis = [
    {
      label: 'إجمالي المبيعات',
      value: formatPrice(stats.totalRevenue, currencySymbol),
      sub: `متوسط الطلب: ${formatPrice(stats.avgOrderValue, currencySymbol)}`,
      icon: Banknote,
      accent: 'text-[#F2DA9B] bg-[#D8B56C]/15 border-[#D8B56C]/35',
    },
    {
      label: 'إجمالي الطلبات',
      value: `${stats.totalOrders}`,
      sub: `${stats.deliveredOrders} طلب تم تسليمه`,
      icon: ShoppingBag,
      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
    },
    {
      label: 'طلبات قيد المتابعة',
      value: `${stats.pendingOrders}`,
      sub: 'جديدة أو قيد التجهيز',
      icon: Clock,
      accent: 'text-amber-300 bg-amber-500/15 border-amber-400/30',
    },
    {
      label: 'الأصناف والمخزون',
      value: `${stats.totalProducts}`,
      sub:
        stats.lowStockCount > 0
          ? `${stats.lowStockCount} أصناف بمخزون منخفض`
          : 'المخزون بحالة ممتازة',
      icon: stats.lowStockCount > 0 ? AlertTriangle : Package,
      accent:
        stats.lowStockCount > 0
          ? 'text-rose-300 bg-rose-500/15 border-rose-400/30'
          : 'text-sky-300 bg-sky-500/15 border-sky-400/30',
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div
              key={kpi.label}
              className="rounded-md border border-white/10 bg-[#0B1917]/90 p-5"
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs text-[#9FB5B1]">{kpi.label}</p>
                  <p className="mt-2 font-editorial text-2xl font-bold text-[#F4ECE0]">
                    {kpi.value}
                  </p>
                </div>
                <div className={`flex h-10 w-10 items-center justify-center rounded-sm border ${kpi.accent}`}>
                  <Icon className="h-5 w-5" />
                </div>
              </div>
              <p className="mt-3 text-[11px] text-[#9FB5B1]">{kpi.sub}</p>
            </div>
          );
        })}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-md border border-white/10 bg-[#0B1917]/90 p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h3 className="font-editorial text-lg font-bold text-[#F4ECE0]">
                منحنى الإيرادات (آخر 7 أيام)
              </h3>
              <p className="text-xs text-[#9FB5B1]">تحديث فوري مع كل طلب جديد من المتجر</p>
            </div>
            <TrendingUp className="h-4 w-4 text-[#D8B56C]" />
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.revenueByDay}>
                <defs>
                  <linearGradient id="judiGoldGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D8B56C" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#335350" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis dataKey="date" stroke="#9FB5B1" fontSize={11} />
                <YAxis stroke="#9FB5B1" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1816',
                    borderColor: 'rgba(216,181,108,0.4)',
                    borderRadius: '4px',
                    fontSize: '12px',
                    color: '#F4ECE0',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  name="الإيرادات"
                  stroke="#D8B56C"
                  strokeWidth={2}
                  fill="url(#judiGoldGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-md border border-white/10 bg-[#0B1917]/90 p-5 lg:col-span-5">
          <div className="mb-4">
            <h3 className="font-editorial text-lg font-bold text-[#F4ECE0]">
              توزيع المبيعات حسب التصنيف
            </h3>
            <p className="text-xs text-[#9FB5B1]">أداء أقسام دار جودي التقديري</p>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.salesByCategory} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.07)" />
                <XAxis type="number" stroke="#9FB5B1" fontSize={11} />
                <YAxis type="category" dataKey="name" stroke="#CDE0DC" fontSize={11} width={96} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0A1816',
                    borderColor: 'rgba(216,181,108,0.4)',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="value" name="المبيعات" fill="#335350" stroke="#D8B56C" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Grid: Recent Orders & Top Products */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-md border border-white/10 bg-[#0B1917]/90 p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-editorial text-lg font-bold text-[#F4ECE0]">أحدث الطلبات</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs text-[#D8B56C] hover:underline"
            >
              إدارة جميع الطلبات
            </button>
          </div>
          <div className="space-y-2.5">
            {recentOrders.slice(0, 5).map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-white/10 bg-black/25 p-3 text-xs"
              >
                <div>
                  <div className="font-bold text-[#F4ECE0]">
                    {order.customerName}{' '}
                    <span className="font-latin mr-1 text-[#D8B56C]">{order.orderNumber}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#9FB5B1]">
                    {order.city} • {order.items.length} صنف •{' '}
                    {formatPrice(order.total, currencySymbol)}
                  </div>
                </div>
                <select
                  value={order.status}
                  onChange={(e) => onQuickStatusChange(order.id, e.target.value as OrderStatus)}
                  aria-label="تحديث حالة الطلب"
                  className={`rounded-sm border px-2.5 py-1 text-[11px] font-bold focus:outline-none ${
                    ORDER_STATUS_META[order.status].colorClass
                  }`}
                >
                  {(Object.keys(ORDER_STATUS_META) as OrderStatus[]).map((st) => (
                    <option key={st} value={st} className="bg-[#0A1816] text-[#F4ECE0]">
                      {ORDER_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-md border border-white/10 bg-[#0B1917]/90 p-5 lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-editorial text-lg font-bold text-[#F4ECE0]">الأصناف الأكثر مبيعاً</h3>
            <button
              type="button"
              onClick={() => onNavigateTab('products')}
              className="text-xs text-[#D8B56C] hover:underline"
            >
              إدارة الأصناف
            </button>
          </div>
          <div className="space-y-3">
            {stats.topProducts.map((tp, idx) => (
              <div
                key={tp.id}
                className="flex items-center justify-between gap-3 rounded-sm border border-white/10 bg-black/25 p-2.5"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#335350]/50 text-xs font-bold text-[#F2DA9B]">
                    {idx + 1}
                  </span>
                  <img
                    src={tp.image}
                    alt={tp.nameAr}
                    className="h-10 w-10 rounded-sm object-cover"
                  />
                  <div>
                    <div className="text-xs font-bold text-[#F4ECE0]">{tp.nameAr}</div>
                    <div className="text-[11px] text-[#9FB5B1]">{tp.salesCount} قطعة مباعة</div>
                  </div>
                </div>
                <div className="inline-flex items-center gap-1 text-xs font-bold text-[#F2DA9B]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                  <span>{formatPrice(tp.revenue, currencySymbol)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
