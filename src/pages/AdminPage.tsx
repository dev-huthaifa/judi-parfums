import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  Gift,
  LayoutDashboard,
  LogOut,
  Package,
  RefreshCw,
  Settings,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type { AdminStats, OrderStatus, StoreDatabase } from '../../shared/types';
import { adminApi, getAdminToken, setAdminToken } from '../lib/api';
import { assetUrl } from '../lib/assets';
import { AdminLogin } from './admin/AdminLogin';
import { AdminOverview } from './admin/AdminOverview';
import { AdminProductsTab } from './admin/AdminProductsTab';
import { AdminOrdersTab } from './admin/AdminOrdersTab';
import { AdminMarketingTab } from './admin/AdminMarketingTab';
import { AdminSettingsTab } from './admin/AdminSettingsTab';

type AdminTab = 'overview' | 'products' | 'orders' | 'marketing' | 'settings';

export function AdminPage() {
  const [authenticated, setAuthenticated] = useState(Boolean(getAdminToken()));
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [db, setDb] = useState<StoreDatabase | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 3000);
  };

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.bootstrap();
      setDb(res.db);
      setStats(res.stats);
      setAuthenticated(true);
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401) {
        setAdminToken(null);
        setAuthenticated(false);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (authenticated) {
      loadBootstrap();
    } else {
      setLoading(false);
    }
  }, [authenticated, loadBootstrap]);

  const handleLogout = async () => {
    try {
      await adminApi.logout();
    } finally {
      setAdminToken(null);
      setAuthenticated(false);
      setDb(null);
    }
  };

  const handleQuickOrderStatus = async (orderId: string, status: OrderStatus) => {
    await adminApi.updateOrderStatus(orderId, status);
    await loadBootstrap();
    notify('تم تحديث حالة الطلب بنجاح');
  };

  if (!authenticated) {
    return <AdminLogin onSuccess={() => setAuthenticated(true)} />;
  }

  if (loading || !db || !stats) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#071110]">
        <img src={assetUrl('/brand/logo-gold.png')} alt="JUDI" className="h-16 animate-pulse object-contain" />
        <p className="mt-3 text-xs text-[#D8B56C]">جارٍ تحميل لوحة إدارة دار جودي...</p>
      </div>
    );
  }

  const navItems: {
    key: AdminTab;
    label: string;
    shortLabel: string;
    icon: typeof LayoutDashboard;
    badge?: number;
  }[] = [
    { key: 'overview', label: 'الإحصائيات والملخص', shortLabel: 'الرئيسية', icon: LayoutDashboard },
    { key: 'products', label: 'الأصناف والمخزون', shortLabel: 'الأصناف', icon: Package, badge: db.products.length },
    { key: 'orders', label: 'الطلبات والمبيعات', shortLabel: 'الطلبات', icon: ShoppingBag, badge: stats.pendingOrders },
    { key: 'marketing', label: 'العروض، الكوبونات والتقييمات', shortLabel: 'العروض', icon: Gift },
    { key: 'settings', label: 'إعدادات المتجر والهوية', shortLabel: 'الإعدادات', icon: Settings },
  ];

  return (
    <div className="flex min-h-[100dvh] flex-col bg-[#071110] text-[#F4ECE0] lg:flex-row">
      {/* Top Mobile Compact Admin Header / Desktop Sidebar */}
      <aside className="safe-pt flex w-full shrink-0 flex-col justify-between border-b border-[#D8B56C]/20 bg-[#0A1816] px-4 py-3 sm:p-5 lg:w-72 lg:border-b-0 lg:border-l">
        <div>
          <div className="flex items-center justify-between lg:border-b lg:border-white/10 lg:pb-5">
            <div className="flex items-center gap-2.5 sm:gap-3">
              <img src={assetUrl('/brand/logo-white.png')} alt="JUDI" className="h-9 w-auto object-contain sm:h-11" />
              <div>
                <div className="font-editorial text-base font-bold text-[#F4ECE0] sm:text-lg">إدارة جودي</div>
                <div className="font-latin text-[9px] tracking-[0.2em] text-[#D8B56C] sm:text-[10px]">
                  ADMIN SUITE
                </div>
              </div>
            </div>

            {/* Quick Mobile Actions in Header */}
            <div className="flex items-center gap-1.5 lg:hidden">
              <Link
                to="/"
                className="inline-flex items-center gap-1 rounded-sm border border-[#D8B56C]/40 bg-[#D8B56C]/10 px-2.5 py-1.5 text-[11px] font-bold text-[#F2DA9B]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>المتجر</span>
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                aria-label="تسجيل الخروج"
                className="flex h-8 w-8 items-center justify-center rounded-sm border border-rose-500/30 bg-rose-500/10 text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <nav className="mt-5 hidden flex-col gap-1.5 lg:flex">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`flex shrink-0 items-center justify-between gap-3 rounded-sm px-3.5 py-2.5 text-xs font-medium transition-all ${
                    active
                      ? 'border border-[#D8B56C]/45 bg-[#335350]/55 text-[#F2DA9B] font-bold'
                      : 'border border-transparent text-[#CDE0DC] hover:bg-white/[0.04]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="rounded-full bg-[#D8B56C]/20 px-2 py-0.5 text-[10px] font-bold text-[#F2DA9B]">
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="mt-6 hidden flex-col gap-2 border-t border-white/10 pt-4 lg:flex">
          <Link
            to="/"
            className="flex flex-1 items-center justify-center gap-2 rounded-sm border border-[#D8B56C]/40 bg-[#D8B56C]/10 px-3 py-2 text-xs font-bold text-[#F2DA9B] hover:bg-[#D8B56C]/20"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>عرض المتجر الحي</span>
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            className="flex items-center justify-center gap-2 rounded-sm border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-300 hover:bg-rose-500/20"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>تسجيل الخروج</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 pb-24 sm:p-8 lg:pb-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h1 className="font-editorial text-2xl font-bold text-[#F4ECE0] sm:text-3xl">
              {navItems.find((n) => n.key === activeTab)?.label}
            </h1>
            <p className="mt-0.5 text-xs text-[#9FB5B1]">
              جميع التعديلات تُحفظ مباشرة في قاعدة البيانات وتنعكس فوراً على المتجر
            </p>
          </div>
          <button
            type="button"
            onClick={loadBootstrap}
            className="inline-flex items-center gap-1.5 rounded-sm border border-white/15 bg-[#0B1917] px-3.5 py-2 text-xs text-[#CDE0DC] hover:border-[#D8B56C]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>تحديث البيانات</span>
          </button>
        </div>

        {activeTab === 'overview' && (
          <AdminOverview
            stats={stats}
            recentOrders={db.orders}
            currencySymbol={db.settings.currencySymbol}
            onQuickStatusChange={handleQuickOrderStatus}
            onNavigateTab={(t) => setActiveTab(t)}
          />
        )}

        {activeTab === 'products' && (
          <AdminProductsTab
            products={db.products}
            categories={db.categories}
            currencySymbol={db.settings.currencySymbol}
            onRefresh={loadBootstrap}
            onNotify={notify}
          />
        )}

        {activeTab === 'orders' && (
          <AdminOrdersTab
            orders={db.orders}
            currencySymbol={db.settings.currencySymbol}
            onRefresh={loadBootstrap}
            onNotify={notify}
          />
        )}

        {activeTab === 'marketing' && (
          <AdminMarketingTab
            offers={db.offers}
            coupons={db.coupons}
            categories={db.categories}
            reviews={db.reviews}
            currencySymbol={db.settings.currencySymbol}
            onRefresh={loadBootstrap}
            onNotify={notify}
          />
        )}

        {activeTab === 'settings' && (
          <AdminSettingsTab
            settings={db.settings}
            products={db.products}
            onRefresh={loadBootstrap}
            onNotify={notify}
          />
        )}
      </main>

      {/* Native Mobile Bottom Admin Tab Bar */}
      <nav
        aria-label="تنقل لوحة الإدارة"
        className="safe-pb fixed inset-x-0 bottom-0 z-40 border-t border-[#D8B56C]/25 bg-[#071110]/95 backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-5 items-center px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`relative flex flex-col items-center justify-center gap-1 py-1 text-[10px] font-medium transition-colors ${
                  active ? 'text-[#F2DA9B]' : 'text-[#9FB5B1]'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span>{item.shortLabel}</span>
                {item.badge !== undefined && item.badge > 0 && (
                  <span className="absolute right-3 top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#D8B56C] px-1 text-[9px] font-bold text-[#071110]">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Admin Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-20 left-4 right-4 z-50 flex items-center gap-2 rounded-sm border border-[#D8B56C]/50 bg-[#0E2220] px-4 py-3 text-xs font-medium text-[#F4ECE0] shadow-2xl sm:right-auto lg:bottom-5 lg:left-5"
        >
          <Sparkles className="h-4 w-4 shrink-0 text-[#F2DA9B]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
