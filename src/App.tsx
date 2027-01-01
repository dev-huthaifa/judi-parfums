import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { StorefrontPage } from './pages/StorefrontPage';
import { assetUrl } from './lib/assets';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((mod) => ({ default: mod.AdminPage }))
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#071110]">
      <img
        src={assetUrl('/brand/logo-gold.png')}
        alt="JUDI"
        className="h-16 w-auto animate-pulse object-contain"
      />
      <p className="mt-3 text-xs text-[#D8B56C]">جارٍ تحميل لوحة إدارة دار جودي...</p>
    </div>
  );
}

export function App() {
  const base = import.meta.env.BASE_URL || '/';
  const basename = base.endsWith('/') && base.length > 1 ? base.slice(0, -1) : base;

  return (
    <BrowserRouter basename={basename}>
      <Routes>
        <Route path="/" element={<StorefrontPage />} />
        <Route
          path="/admin"
          element={
            <Suspense fallback={<RouteFallback />}>
              <AdminPage />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
