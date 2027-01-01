import type {
  AdminStats,
  Category,
  Coupon,
  CustomerReview,
  OfferBundle,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  StoreDatabase,
  StoreSettings,
} from '../../shared/types';
import { localStoreEngine } from './localStoreEngine';

export interface PublicStorefrontPayload {
  settings: Omit<StoreSettings, 'adminPassword' | 'adminUsername'>;
  categories: Category[];
  products: Product[];
  offers: OfferBundle[];
  reviews: CustomerReview[];
}

const ADMIN_TOKEN_KEY = 'judi_admin_token';

export function getAdminToken(): string | null {
  return localStorage.getItem(ADMIN_TOKEN_KEY);
}

export function setAdminToken(token: string | null) {
  if (token) {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } else {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }
}

// Automatically detects whether an Express backend API is available (local/Render/VPS)
// or whether the app is hosted on static HTTPS CDN (GitHub Pages), falling back seamlessly.
let backendMode: 'unknown' | 'server' | 'local' = 'unknown';

async function detectBackendMode(): Promise<'server' | 'local'> {
  if (backendMode !== 'unknown') return backendMode;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timer);
    const ct = res.headers.get('content-type') || '';
    if (res.ok && ct.includes('application/json')) {
      const json = await res.json();
      if (json && json.ok) {
        backendMode = 'server';
        return 'server';
      }
    }
  } catch {
    // No backend server reachable
  }
  backendMode = 'local';
  return 'local';
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  requireAuth = false
): Promise<T> {
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (requireAuth) {
    const token = getAdminToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(path, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || 'حدث خطأ أثناء الاتصال بالخادم') as Error & {
      status?: number;
    };
    err.status = res.status;
    throw err;
  }
  return data as T;
}

async function withMode<T>(serverFn: () => Promise<T>, localFn: () => T | Promise<T>): Promise<T> {
  const mode = await detectBackendMode();
  if (mode === 'local') {
    return await localFn();
  }
  return await serverFn();
}

// Public API
export const storefrontApi = {
  getAll: () =>
    withMode(
      () => apiRequest<PublicStorefrontPayload>('/api/storefront'),
      () => localStoreEngine.getStorefront()
    ),

  validateCoupon: (code: string, subtotal: number) =>
    withMode(
      () =>
        apiRequest<{
          valid: boolean;
          coupon: { code: string; type: 'percent' | 'fixed'; value: number; description: string };
          discount: number;
        }>('/api/coupons/validate', {
          method: 'POST',
          body: JSON.stringify({ code, subtotal }),
        }),
      () => localStoreEngine.validateCoupon(code, subtotal)
    ),

  createOrder: (payload: {
    customerName: string;
    customerPhone: string;
    city: string;
    address: string;
    notes?: string;
    paymentMethod: Order['paymentMethod'];
    items: OrderItem[];
    couponCode?: string;
  }) =>
    withMode(
      () =>
        apiRequest<{ order: Order }>('/api/orders', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => localStoreEngine.createOrder(payload)
    ),

  trackOrders: (query: string) =>
    withMode(
      () => apiRequest<{ orders: Order[] }>(`/api/orders/track?q=${encodeURIComponent(query)}`),
      () => localStoreEngine.trackOrders(query)
    ),

  submitReview: (payload: {
    productId: string;
    authorName: string;
    city: string;
    rating: number;
    comment: string;
  }) =>
    withMode(
      () =>
        apiRequest<{ review: CustomerReview }>('/api/reviews', {
          method: 'POST',
          body: JSON.stringify(payload),
        }),
      () => localStoreEngine.submitReview(payload)
    ),
};

// Admin API
export const adminApi = {
  login: (username: string, password: string) =>
    withMode(
      () =>
        apiRequest<{ token: string; username: string }>('/api/admin/login', {
          method: 'POST',
          body: JSON.stringify({ username, password }),
        }),
      () => localStoreEngine.adminLogin(username, password)
    ),

  logout: () =>
    withMode(
      () => apiRequest<{ ok: boolean }>('/api/admin/logout', { method: 'POST' }, true),
      () => ({ ok: true })
    ),

  bootstrap: () =>
    withMode(
      () => apiRequest<{ db: StoreDatabase; stats: AdminStats }>('/api/admin/bootstrap', {}, true),
      () => localStoreEngine.adminBootstrap()
    ),

  uploadImage: (file: File) =>
    withMode(
      () => {
        const form = new FormData();
        form.append('image', file);
        return apiRequest<{ url: string }>('/api/admin/upload', { method: 'POST', body: form }, true);
      },
      () => localStoreEngine.uploadImage(file)
    ),

  createProduct: (product: Partial<Product>) =>
    withMode(
      () =>
        apiRequest<{ product: Product }>(
          '/api/admin/products',
          { method: 'POST', body: JSON.stringify(product) },
          true
        ),
      () => localStoreEngine.createProduct(product)
    ),

  updateProduct: (id: string, product: Partial<Product>) =>
    withMode(
      () =>
        apiRequest<{ product: Product }>(
          `/api/admin/products/${id}`,
          { method: 'PUT', body: JSON.stringify(product) },
          true
        ),
      () => localStoreEngine.updateProduct(id, product)
    ),

  deleteProduct: (id: string) =>
    withMode(
      () => apiRequest<{ ok: boolean }>(`/api/admin/products/${id}`, { method: 'DELETE' }, true),
      () => localStoreEngine.deleteProduct(id)
    ),

  createCategory: (category: Partial<Category>) =>
    withMode(
      () =>
        apiRequest<{ category: Category }>(
          '/api/admin/categories',
          { method: 'POST', body: JSON.stringify(category) },
          true
        ),
      () => localStoreEngine.createCategory(category)
    ),

  updateCategory: (id: string, category: Partial<Category>) =>
    withMode(
      () =>
        apiRequest<{ category: Category }>(
          `/api/admin/categories/${id}`,
          { method: 'PUT', body: JSON.stringify(category) },
          true
        ),
      () => localStoreEngine.updateCategory(id, category)
    ),

  deleteCategory: (id: string) =>
    withMode(
      () => apiRequest<{ ok: boolean }>(`/api/admin/categories/${id}`, { method: 'DELETE' }, true),
      () => localStoreEngine.deleteCategory(id)
    ),

  createOffer: (offer: Partial<OfferBundle>) =>
    withMode(
      () =>
        apiRequest<{ offer: OfferBundle }>(
          '/api/admin/offers',
          { method: 'POST', body: JSON.stringify(offer) },
          true
        ),
      () => localStoreEngine.createOffer(offer)
    ),

  updateOffer: (id: string, offer: Partial<OfferBundle>) =>
    withMode(
      () =>
        apiRequest<{ offer: OfferBundle }>(
          `/api/admin/offers/${id}`,
          { method: 'PUT', body: JSON.stringify(offer) },
          true
        ),
      () => localStoreEngine.updateOffer(id, offer)
    ),

  deleteOffer: (id: string) =>
    withMode(
      () => apiRequest<{ ok: boolean }>(`/api/admin/offers/${id}`, { method: 'DELETE' }, true),
      () => localStoreEngine.deleteOffer(id)
    ),

  createCoupon: (coupon: Partial<Coupon>) =>
    withMode(
      () =>
        apiRequest<{ coupon: Coupon }>(
          '/api/admin/coupons',
          { method: 'POST', body: JSON.stringify(coupon) },
          true
        ),
      () => localStoreEngine.createCoupon(coupon)
    ),

  updateCoupon: (id: string, coupon: Partial<Coupon>) =>
    withMode(
      () =>
        apiRequest<{ coupon: Coupon }>(
          `/api/admin/coupons/${id}`,
          { method: 'PUT', body: JSON.stringify(coupon) },
          true
        ),
      () => localStoreEngine.updateCoupon(id, coupon)
    ),

  deleteCoupon: (id: string) =>
    withMode(
      () => apiRequest<{ ok: boolean }>(`/api/admin/coupons/${id}`, { method: 'DELETE' }, true),
      () => localStoreEngine.deleteCoupon(id)
    ),

  updateOrderStatus: (id: string, status: OrderStatus) =>
    withMode(
      () =>
        apiRequest<{ order: Order }>(
          `/api/admin/orders/${id}/status`,
          { method: 'PATCH', body: JSON.stringify({ status }) },
          true
        ),
      () => localStoreEngine.updateOrderStatus(id, status)
    ),

  deleteOrder: (id: string) =>
    withMode(
      () => apiRequest<{ ok: boolean }>(`/api/admin/orders/${id}`, { method: 'DELETE' }, true),
      () => localStoreEngine.deleteOrder(id)
    ),

  updateReview: (id: string, review: Partial<CustomerReview>) =>
    withMode(
      () =>
        apiRequest<{ review: CustomerReview }>(
          `/api/admin/reviews/${id}`,
          { method: 'PUT', body: JSON.stringify(review) },
          true
        ),
      () => localStoreEngine.updateReview(id, review)
    ),

  deleteReview: (id: string) =>
    withMode(
      () => apiRequest<{ ok: boolean }>(`/api/admin/reviews/${id}`, { method: 'DELETE' }, true),
      () => localStoreEngine.deleteReview(id)
    ),

  updateSettings: (settings: Partial<StoreSettings>) =>
    withMode(
      () =>
        apiRequest<{ settings: StoreSettings }>(
          '/api/admin/settings',
          { method: 'PUT', body: JSON.stringify(settings) },
          true
        ),
      () => localStoreEngine.updateSettings(settings)
    ),

  resetSeed: () =>
    withMode(
      () => apiRequest<{ ok: boolean; db: StoreDatabase }>('/api/admin/reset-seed', { method: 'POST' }, true),
      () => localStoreEngine.resetSeed()
    ),
};
