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
import { createInitialSeedData } from '../../shared/seedData';
import { assetUrl } from './assets';

const LOCAL_DB_KEY = 'judi_parfums_cloud_db_v1';

function normalizeDbAssets(db: StoreDatabase): StoreDatabase {
  return {
    ...db,
    products: db.products.map((p) => ({
      ...p,
      image: assetUrl(p.image),
    })),
    offers: db.offers.map((o) => ({
      ...o,
      image: assetUrl(o.image),
    })),
    orders: db.orders.map((ord) => ({
      ...ord,
      items: ord.items.map((it) => ({
        ...it,
        image: assetUrl(it.image),
      })),
    })),
  };
}

function loadLocalDb(): StoreDatabase {
  try {
    const raw = localStorage.getItem(LOCAL_DB_KEY);
    if (raw) {
      return JSON.parse(raw) as StoreDatabase;
    }
  } catch {
    // Fall through to seed
  }
  const seeded = createInitialSeedData();
  saveLocalDb(seeded);
  return seeded;
}

function saveLocalDb(db: StoreDatabase) {
  try {
    localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db));
  } catch {
    // Storage quota exceeded silently ignored
  }
}

function genId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}_${Date.now().toString(36)}`;
}

function genOrderNum(): string {
  return `JUDI-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
}

function computeStats(db: StoreDatabase): AdminStats {
  const validOrders = db.orders.filter((o) => o.status !== 'cancelled');
  const totalRevenue = validOrders.reduce((sum, o) => sum + o.total, 0);
  const totalOrders = db.orders.length;
  const pendingOrders = db.orders.filter((o) =>
    ['new', 'confirmed', 'preparing'].includes(o.status)
  ).length;
  const deliveredOrders = db.orders.filter((o) => o.status === 'delivered').length;
  const avgOrderValue = validOrders.length ? Math.round(totalRevenue / validOrders.length) : 0;

  let lowStockCount = 0;
  for (const p of db.products) {
    if (p.variants.some((v) => v.stock <= 5)) lowStockCount += 1;
  }

  const revenueByDay: AdminStats['revenueByDay'] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('ar-YE', { weekday: 'short', day: 'numeric' });
    const dayOrders = validOrders.filter((o) => o.createdAt.slice(0, 10) === key);
    revenueByDay.push({
      date: label,
      revenue: dayOrders.reduce((s, o) => s + o.total, 0),
      orders: dayOrders.length,
    });
  }

  const catMap = new Map<string, number>();
  for (const c of db.categories) catMap.set(c.nameAr, 0);
  for (const p of db.products) {
    const cat = db.categories.find((c) => c.id === p.categoryId);
    const name = cat ? cat.nameAr : 'أخرى';
    const basePrice = p.variants[0]?.price || 10000;
    catMap.set(name, (catMap.get(name) || 0) + p.salesCount * basePrice);
  }

  const topProducts = [...db.products]
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      nameAr: p.nameAr,
      salesCount: p.salesCount,
      revenue: p.salesCount * (p.variants[p.variants.length - 1]?.price || p.variants[0]?.price || 0),
      image: assetUrl(p.image),
    }));

  return {
    totalRevenue,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    avgOrderValue,
    totalProducts: db.products.length,
    lowStockCount,
    pendingReviewsCount: db.reviews.filter((r) => !r.approved).length,
    revenueByDay,
    salesByCategory: Array.from(catMap.entries()).map(([name, value]) => ({ name, value })),
    topProducts,
  };
}

export const localStoreEngine = {
  getStorefront() {
    const db = normalizeDbAssets(loadLocalDb());
    const { adminPassword: _pw, adminUsername: _u, ...publicSettings } = db.settings;
    return {
      settings: publicSettings,
      categories: db.categories.filter((c) => c.active).sort((a, b) => a.order - b.order),
      products: db.products.filter((p) => p.active),
      offers: db.offers.filter((o) => o.active),
      reviews: db.reviews.filter((r) => r.approved),
    };
  },

  validateCoupon(code: string, subtotal: number) {
    const db = loadLocalDb();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === code.trim().toUpperCase());
    if (!coupon || !coupon.active) {
      throw new Error('كود الخصم غير صالح أو منتهي الصلاحية');
    }
    if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
      throw new Error('تم استنفاد الحد الأقصى لاستخدام هذا الكوبون');
    }
    if (subtotal < coupon.minOrder) {
      throw new Error(
        `الحد الأدنى لتفعيل الكوبون هو ${coupon.minOrder.toLocaleString('en-US')} ${db.settings.currencySymbol}`
      );
    }
    const discount =
      coupon.type === 'percent'
        ? Math.round((subtotal * coupon.value) / 100)
        : Math.min(coupon.value, subtotal);
    return {
      valid: true,
      coupon: {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        description: coupon.description,
      },
      discount,
    };
  },

  createOrder(payload: {
    customerName: string;
    customerPhone: string;
    city: string;
    address: string;
    notes?: string;
    paymentMethod: Order['paymentMethod'];
    items: OrderItem[];
    couponCode?: string;
  }) {
    const db = loadLocalDb();
    const subtotal = payload.items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
    let discount = 0;
    let appliedCode: string | undefined;

    if (payload.couponCode?.trim()) {
      const coupon = db.coupons.find(
        (c) => c.code.toUpperCase() === payload.couponCode!.trim().toUpperCase() && c.active
      );
      if (coupon && subtotal >= coupon.minOrder) {
        discount =
          coupon.type === 'percent'
            ? Math.round((subtotal * coupon.value) / 100)
            : Math.min(coupon.value, subtotal);
        coupon.usedCount += 1;
        appliedCode = coupon.code;
      }
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const shippingFee =
      afterDiscount >= db.settings.freeShippingThreshold ? 0 : db.settings.shippingFee;

    for (const item of payload.items) {
      if (item.productId) {
        const prod = db.products.find((p) => p.id === item.productId);
        if (prod) {
          prod.salesCount += item.quantity;
          const v = prod.variants.find((x) => x.label === item.variantLabel);
          if (v) v.stock = Math.max(0, v.stock - item.quantity);
        }
      }
    }

    const now = new Date().toISOString();
    const order: Order = {
      id: genId('ord'),
      orderNumber: genOrderNum(),
      customerName: payload.customerName.trim(),
      customerPhone: payload.customerPhone.trim(),
      city: payload.city.trim(),
      address: payload.address.trim(),
      notes: (payload.notes || '').trim(),
      paymentMethod: payload.paymentMethod,
      items: payload.items,
      subtotal,
      discount,
      couponCode: appliedCode,
      shippingFee,
      total: afterDiscount + shippingFee,
      status: 'new',
      createdAt: now,
      updatedAt: now,
    };

    db.orders.unshift(order);
    saveLocalDb(db);
    return { order };
  },

  trackOrders(query: string) {
    const db = normalizeDbAssets(loadLocalDb());
    const q = query.trim().toLowerCase();
    const digits = q.replace(/\D/g, '');
    return {
      orders: db.orders.filter(
        (o) =>
          o.orderNumber.toLowerCase() === q ||
          (digits.length >= 6 && o.customerPhone.replace(/\D/g, '').includes(digits))
      ),
    };
  },

  submitReview(payload: {
    productId: string;
    authorName: string;
    city: string;
    rating: number;
    comment: string;
  }) {
    const db = loadLocalDb();
    const prod = db.products.find((p) => p.id === payload.productId);
    const review: CustomerReview = {
      id: genId('rev'),
      productId: payload.productId,
      productName: prod ? prod.nameAr : 'عطور جودي',
      authorName: payload.authorName.trim(),
      city: payload.city.trim() || 'اليمن',
      rating: Math.min(5, Math.max(1, payload.rating)),
      comment: payload.comment.trim(),
      approved: true,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    if (prod) {
      const revs = db.reviews.filter((r) => r.productId === prod.id && r.approved);
      prod.rating = Number(
        (revs.reduce((s, r) => s + r.rating, 0) / Math.max(1, revs.length)).toFixed(1)
      );
      prod.reviewCount = revs.length;
    }
    saveLocalDb(db);
    return { review };
  },

  adminLogin(username: string, password: string) {
    const db = loadLocalDb();
    if (username.trim() === db.settings.adminUsername && password === db.settings.adminPassword) {
      return { token: `local_admin_${Date.now()}`, username: db.settings.adminUsername };
    }
    throw new Error('اسم المستخدم أو كلمة المرور غير صحيحة');
  },

  adminBootstrap() {
    const db = normalizeDbAssets(loadLocalDb());
    return { db, stats: computeStats(db) };
  },

  async uploadImage(file: File): Promise<{ url: string }> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 900;
          const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve({ url: canvas.toDataURL('image/jpeg', 0.82) });
        };
        img.onerror = () => reject(new Error('تعذّر معالجة الصورة'));
        img.src = String(reader.result);
      };
      reader.onerror = () => reject(new Error('تعذّر قراءة ملف الصورة'));
      reader.readAsDataURL(file);
    });
  },

  createProduct(payload: Partial<Product>) {
    const db = loadLocalDb();
    const product: Product = {
      id: genId('prod'),
      slug: payload.slug || `judi-${Date.now().toString(36)}`,
      nameAr: payload.nameAr?.trim() || 'عطر جديد',
      nameEn: payload.nameEn?.trim() || 'Judi Edition',
      tagline: payload.tagline?.trim() || 'رائحة فريدة لا تُنسى',
      description: payload.description?.trim() || '',
      categoryId: payload.categoryId || db.categories[0]?.id || 'cat_signature',
      concentration: payload.concentration || 'Extrait de Parfum',
      scentFamily: payload.scentFamily || 'oriental',
      gender: payload.gender || 'unisex',
      accentColor: payload.accentColor || '#335350',
      image: payload.image || '/images/judi-majd.jpg',
      badge: payload.badge || '',
      featured: Boolean(payload.featured),
      active: payload.active !== false,
      longevity: Number(payload.longevity) || 92,
      sillage: Number(payload.sillage) || 88,
      uniqueness: Number(payload.uniqueness) || 92,
      bestTime: payload.bestTime?.length ? payload.bestTime : ['evening', 'occasions'],
      seasons: payload.seasons?.length ? payload.seasons : ['all'],
      pyramid: payload.pyramid || { top: ['برغموت'], heart: ['ورد'], base: ['عود'] },
      variants: payload.variants?.length
        ? payload.variants
        : [{ id: genId('var'), label: '50 مل', sizeMl: 50, price: 13000, stock: 20, sku: 'JD-NEW' }],
      rating: 5.0,
      reviewCount: 0,
      salesCount: 0,
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    saveLocalDb(db);
    return { product };
  },

  updateProduct(id: string, patch: Partial<Product>) {
    const db = loadLocalDb();
    const idx = db.products.findIndex((p) => p.id === id);
    if (idx === -1) throw new Error('المنتج غير موجود');
    db.products[idx] = { ...db.products[idx], ...patch, id };
    saveLocalDb(db);
    return { product: db.products[idx] };
  },

  deleteProduct(id: string) {
    const db = loadLocalDb();
    db.products = db.products.filter((p) => p.id !== id);
    saveLocalDb(db);
    return { ok: true };
  },

  createCategory(body: Partial<Category>) {
    const db = loadLocalDb();
    const category: Category = {
      id: genId('cat'),
      nameAr: body.nameAr?.trim() || 'تصنيف جديد',
      nameEn: body.nameEn?.trim() || 'Collection',
      description: body.description?.trim() || '',
      order: db.categories.length + 1,
      active: true,
    };
    db.categories.push(category);
    saveLocalDb(db);
    return { category };
  },

  updateCategory(id: string, patch: Partial<Category>) {
    const db = loadLocalDb();
    const idx = db.categories.findIndex((c) => c.id === id);
    if (idx !== -1) db.categories[idx] = { ...db.categories[idx], ...patch, id };
    saveLocalDb(db);
    return { category: db.categories[idx] };
  },

  deleteCategory(id: string) {
    const db = loadLocalDb();
    db.categories = db.categories.filter((c) => c.id !== id);
    saveLocalDb(db);
    return { ok: true };
  },

  createOffer(body: Partial<OfferBundle>) {
    const db = loadLocalDb();
    const offer: OfferBundle = {
      id: genId('off'),
      titleAr: body.titleAr?.trim() || 'عرض خاص',
      titleEn: body.titleEn?.trim() || 'Judi Offer',
      subtitle: body.subtitle?.trim() || '',
      description: body.description?.trim() || '',
      badge: body.badge?.trim() || 'عرض خاص',
      price: Number(body.price) || 17000,
      originalPrice: Number(body.originalPrice) || 20000,
      image: body.image || '/images/pink-day-bundle.jpg',
      includedItems: body.includedItems || [],
      accentColor: body.accentColor || '#9B3A5E',
      active: body.active !== false,
      featured: Boolean(body.featured),
    };
    db.offers.unshift(offer);
    saveLocalDb(db);
    return { offer };
  },

  updateOffer(id: string, patch: Partial<OfferBundle>) {
    const db = loadLocalDb();
    const idx = db.offers.findIndex((o) => o.id === id);
    if (idx !== -1) db.offers[idx] = { ...db.offers[idx], ...patch, id };
    saveLocalDb(db);
    return { offer: db.offers[idx] };
  },

  deleteOffer(id: string) {
    const db = loadLocalDb();
    db.offers = db.offers.filter((o) => o.id !== id);
    saveLocalDb(db);
    return { ok: true };
  },

  createCoupon(body: Partial<Coupon>) {
    const db = loadLocalDb();
    const coupon: Coupon = {
      id: genId('cpn'),
      code: (body.code || 'JUDI10').trim().toUpperCase(),
      type: body.type || 'percent',
      value: Number(body.value) || 10,
      minOrder: Number(body.minOrder) || 0,
      maxUses: Number(body.maxUses) || 100,
      usedCount: 0,
      active: true,
      description: body.description?.trim() || 'كوبون خصم',
    };
    db.coupons.unshift(coupon);
    saveLocalDb(db);
    return { coupon };
  },

  updateCoupon(id: string, patch: Partial<Coupon>) {
    const db = loadLocalDb();
    const idx = db.coupons.findIndex((c) => c.id === id);
    if (idx !== -1) db.coupons[idx] = { ...db.coupons[idx], ...patch, id };
    saveLocalDb(db);
    return { coupon: db.coupons[idx] };
  },

  deleteCoupon(id: string) {
    const db = loadLocalDb();
    db.coupons = db.coupons.filter((c) => c.id !== id);
    saveLocalDb(db);
    return { ok: true };
  },

  updateOrderStatus(id: string, status: OrderStatus) {
    const db = loadLocalDb();
    const ord = db.orders.find((o) => o.id === id);
    if (!ord) throw new Error('الطلب غير موجود');
    ord.status = status;
    ord.updatedAt = new Date().toISOString();
    saveLocalDb(db);
    return { order: ord };
  },

  deleteOrder(id: string) {
    const db = loadLocalDb();
    db.orders = db.orders.filter((o) => o.id !== id);
    saveLocalDb(db);
    return { ok: true };
  },

  updateReview(id: string, patch: Partial<CustomerReview>) {
    const db = loadLocalDb();
    const idx = db.reviews.findIndex((r) => r.id === id);
    if (idx !== -1) db.reviews[idx] = { ...db.reviews[idx], ...patch, id };
    saveLocalDb(db);
    return { review: db.reviews[idx] };
  },

  deleteReview(id: string) {
    const db = loadLocalDb();
    db.reviews = db.reviews.filter((r) => r.id !== id);
    saveLocalDb(db);
    return { ok: true };
  },

  updateSettings(patch: Partial<StoreSettings>) {
    const db = loadLocalDb();
    db.settings = { ...db.settings, ...patch };
    saveLocalDb(db);
    return { settings: db.settings };
  },

  resetSeed() {
    const seeded = createInitialSeedData();
    saveLocalDb(seeded);
    return { ok: true, db: normalizeDbAssets(seeded) };
  },
};
