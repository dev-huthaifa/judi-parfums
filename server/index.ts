import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import cors from 'cors';
import multer from 'multer';
import { loadDatabase, saveDatabase, resetDatabaseToSeed } from './db.ts';
import type {
  AdminStats,
  Category,
  Coupon,
  CustomerReview,
  OfferBundle,
  Order,
  OrderStatus,
  Product,
  StoreSettings,
} from '../shared/types.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = process.env.DATA_DIR
  ? path.join(path.resolve(process.env.DATA_DIR), 'uploads')
  : path.join(__dirname, 'uploads');

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Signed stateless HMAC admin tokens so admin sessions survive server restarts
const TOKEN_SECRET = process.env.ADMIN_TOKEN_SECRET || 'judi-haute-parfumerie-secret-2026';

function signAdminToken(username: string): string {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: Date.now() + 1000 * 60 * 60 * 24 * 14 })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      exp?: number;
    };
    return Boolean(parsed.exp && parsed.exp > Date.now());
  } catch {
    return false;
  }
}

function generateId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}_${Date.now().toString(36)}`;
}

function generateOrderNumber(): string {
  const year = new Date().getFullYear();
  const num = Math.floor(1000 + Math.random() * 9000);
  return `JUDI-${year}-${num}`;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token || !verifyAdminToken(token)) {
    res.status(401).json({ error: 'غير مصرح لك بالوصول — يرجى تسجيل الدخول للوحة الإدارة' });
    return;
  }
  next();
}

// Configure Multer for real product/offer image uploads
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    const safeName = `judi-${Date.now()}-${crypto.randomBytes(3).toString('hex')}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 8 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('يرجى اختيار ملف صورة صالح فقط'));
    }
  },
});

function sanitizeSettingsForPublic(settings: StoreSettings) {
  const { adminPassword: _pw, adminUsername: _user, ...publicSettings } = settings;
  return publicSettings;
}

// ======================= PUBLIC STOREFRONT ROUTES =======================

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'judi-parfums-api', timestamp: new Date().toISOString() });
});

app.get('/api/storefront', (_req, res) => {
  const db = loadDatabase();
  res.json({
    settings: sanitizeSettingsForPublic(db.settings),
    categories: db.categories.filter((c) => c.active).sort((a, b) => a.order - b.order),
    products: db.products.filter((p) => p.active),
    offers: db.offers.filter((o) => o.active),
    reviews: db.reviews.filter((r) => r.approved),
  });
});

app.post('/api/coupons/validate', (req, res) => {
  const { code, subtotal } = req.body as { code?: string; subtotal?: number };
  if (!code || typeof subtotal !== 'number') {
    res.status(400).json({ error: 'يرجى إدخال كود الخصم' });
    return;
  }
  const db = loadDatabase();
  const normalized = code.trim().toUpperCase();
  const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized);

  if (!coupon || !coupon.active) {
    res.status(404).json({ error: 'كود الخصم غير صالح أو منتهي الصلاحية' });
    return;
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < Date.now()) {
    res.status(400).json({ error: 'انتهت صلاحية هذا الكوبون' });
    return;
  }
  if (coupon.maxUses > 0 && coupon.usedCount >= coupon.maxUses) {
    res.status(400).json({ error: 'تم استنفاد الحد الأقصى لاستخدام هذا الكوبون' });
    return;
  }
  if (subtotal < coupon.minOrder) {
    res.status(400).json({
      error: `الحد الأدنى لتفعيل الكوبون هو ${coupon.minOrder.toLocaleString('ar-YE')} ${db.settings.currencySymbol}`,
    });
    return;
  }

  const discount =
    coupon.type === 'percent'
      ? Math.round((subtotal * coupon.value) / 100)
      : Math.min(coupon.value, subtotal);

  res.json({
    valid: true,
    coupon: {
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      description: coupon.description,
    },
    discount,
  });
});

app.post('/api/orders', (req, res) => {
  const body = req.body as {
    customerName?: string;
    customerPhone?: string;
    city?: string;
    address?: string;
    notes?: string;
    paymentMethod?: Order['paymentMethod'];
    items?: Order['items'];
    couponCode?: string;
  };

  if (!body.customerName?.trim() || !body.customerPhone?.trim() || !body.city?.trim()) {
    res.status(400).json({ error: 'يرجى تعبئة الاسم الكامل ورقم الجوال والمدينة' });
    return;
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    res.status(400).json({ error: 'سلة المشتريات فارغة' });
    return;
  }

  const db = loadDatabase();
  const subtotal = body.items.reduce(
    (sum, item) => sum + Number(item.unitPrice) * Number(item.quantity),
    0
  );

  let discount = 0;
  let appliedCouponCode: string | undefined;

  if (body.couponCode?.trim()) {
    const normalized = body.couponCode.trim().toUpperCase();
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === normalized && c.active);
    if (
      coupon &&
      subtotal >= coupon.minOrder &&
      (coupon.maxUses === 0 || coupon.usedCount < coupon.maxUses)
    ) {
      discount =
        coupon.type === 'percent'
          ? Math.round((subtotal * coupon.value) / 100)
          : Math.min(coupon.value, subtotal);
      coupon.usedCount += 1;
      appliedCouponCode = coupon.code;
    }
  }

  const afterDiscount = Math.max(0, subtotal - discount);
  const shippingFee =
    afterDiscount >= db.settings.freeShippingThreshold ? 0 : db.settings.shippingFee;
  const total = afterDiscount + shippingFee;

  // Decrement stock & increment sales for catalog products
  for (const item of body.items) {
    if (item.productId) {
      const product = db.products.find((p) => p.id === item.productId);
      if (product) {
        product.salesCount += item.quantity;
        const variant = product.variants.find((v) => v.label === item.variantLabel);
        if (variant) {
          variant.stock = Math.max(0, variant.stock - item.quantity);
        }
      }
    }
  }

  const now = new Date().toISOString();
  const newOrder: Order = {
    id: generateId('ord'),
    orderNumber: generateOrderNumber(),
    customerName: body.customerName.trim(),
    customerPhone: body.customerPhone.trim(),
    city: body.city.trim(),
    address: (body.address || '').trim(),
    notes: (body.notes || '').trim(),
    paymentMethod: body.paymentMethod || 'cod',
    items: body.items,
    subtotal,
    discount,
    couponCode: appliedCouponCode,
    shippingFee,
    total,
    status: 'new',
    createdAt: now,
    updatedAt: now,
  };

  db.orders.unshift(newOrder);
  saveDatabase(db);

  res.status(201).json({ order: newOrder });
});

app.get('/api/orders/track', (req, res) => {
  const query = String(req.query.q || '').trim().toLowerCase();
  if (!query) {
    res.status(400).json({ error: 'يرجى إدخال رقم الطلب أو رقم الجوال' });
    return;
  }
  const db = loadDatabase();
  const cleanPhone = query.replace(/\D/g, '');
  const matches = db.orders.filter(
    (o) =>
      o.orderNumber.toLowerCase() === query ||
      (cleanPhone.length >= 6 && o.customerPhone.replace(/\D/g, '').includes(cleanPhone))
  );
  res.json({ orders: matches });
});

app.post('/api/reviews', (req, res) => {
  const { productId, authorName, city, rating, comment } = req.body as Partial<CustomerReview>;
  if (!productId || !authorName?.trim() || !comment?.trim()) {
    res.status(400).json({ error: 'يرجى إدخال اسمك وتعليقك وتحديد العطر' });
    return;
  }
  const db = loadDatabase();
  const product = db.products.find((p) => p.id === productId);
  const review: CustomerReview = {
    id: generateId('rev'),
    productId,
    productName: product ? product.nameAr : 'عطور جودي',
    authorName: authorName.trim(),
    city: (city || 'اليمن').trim(),
    rating: Math.min(5, Math.max(1, Number(rating) || 5)),
    comment: comment.trim(),
    approved: true, // Instant showcase while fully editable/hidable from Admin
    createdAt: new Date().toISOString(),
  };
  db.reviews.unshift(review);

  if (product) {
    const productReviews = db.reviews.filter((r) => r.productId === product.id && r.approved);
    const avg =
      productReviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, productReviews.length);
    product.rating = Number(avg.toFixed(1));
    product.reviewCount = productReviews.length;
  }

  saveDatabase(db);
  res.status(201).json({ review });
});

// ======================= ADMIN AUTH ROUTES =======================

app.post('/api/admin/login', (req, res) => {
  const { username, password } = req.body as { username?: string; password?: string };
  const db = loadDatabase();
  if (
    username?.trim() === db.settings.adminUsername &&
    password === db.settings.adminPassword
  ) {
    const token = signAdminToken(db.settings.adminUsername);
    res.json({ token, username: db.settings.adminUsername });
    return;
  }
  res.status(401).json({ error: 'اسم المستخدم أو كلمة المرور غير صحيحة' });
});

app.post('/api/admin/logout', requireAdmin, (_req, res) => {
  res.json({ ok: true });
});

// ======================= ADMIN PROTECTED ROUTES =======================

app.get('/api/admin/bootstrap', requireAdmin, (_req, res) => {
  const db = loadDatabase();

  // Compute live analytics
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
    if (p.variants.some((v) => v.stock <= 5)) {
      lowStockCount += 1;
    }
  }

  // Last 7 days revenue breakdown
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

  // Category revenue/sales breakdown
  const categoryMap = new Map<string, number>();
  for (const cat of db.categories) {
    categoryMap.set(cat.nameAr, 0);
  }
  for (const p of db.products) {
    const cat = db.categories.find((c) => c.id === p.categoryId);
    const catName = cat ? cat.nameAr : 'أخرى';
    const basePrice = p.variants[0]?.price || 10000;
    categoryMap.set(catName, (categoryMap.get(catName) || 0) + p.salesCount * basePrice);
  }
  const salesByCategory = Array.from(categoryMap.entries()).map(([name, value]) => ({
    name,
    value,
  }));

  const topProducts = [...db.products]
    .sort((a, b) => b.salesCount - a.salesCount)
    .slice(0, 5)
    .map((p) => ({
      id: p.id,
      nameAr: p.nameAr,
      salesCount: p.salesCount,
      revenue: p.salesCount * (p.variants[p.variants.length - 1]?.price || p.variants[0]?.price || 0),
      image: p.image,
    }));

  const stats: AdminStats = {
    totalRevenue,
    totalOrders,
    pendingOrders,
    deliveredOrders,
    avgOrderValue,
    totalProducts: db.products.length,
    lowStockCount,
    pendingReviewsCount: db.reviews.filter((r) => !r.approved).length,
    revenueByDay,
    salesByCategory,
    topProducts,
  };

  res.json({
    db,
    stats,
  });
});

// Image upload endpoint
app.post('/api/admin/upload', requireAdmin, upload.single('image'), (req, res) => {
  if (!req.file) {
    res.status(400).json({ error: 'لم يتم إرفاق أي صورة' });
    return;
  }
  res.json({ url: `/uploads/${req.file.filename}` });
});

// ---- PRODUCTS CRUD ----
app.post('/api/admin/products', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const payload = req.body as Partial<Product>;
  const id = generateId('prod');
  const slug =
    payload.slug?.trim() ||
    `${(payload.nameEn || 'judi-scent').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;

  const product: Product = {
    id,
    slug,
    nameAr: payload.nameAr?.trim() || 'عطر جديد',
    nameEn: payload.nameEn?.trim() || 'Judi New Edition',
    tagline: payload.tagline?.trim() || 'رائحة فريدة لا تُنسى',
    description: payload.description?.trim() || '',
    categoryId: payload.categoryId || db.categories[0]?.id || 'cat_perfumes',
    concentration: payload.concentration || 'Extrait de Parfum',
    scentFamily: payload.scentFamily || 'oriental',
    gender: payload.gender || 'unisex',
    accentColor: payload.accentColor || '#335350',
    image: payload.image || '/images/judi-majd.png',
    badge: payload.badge || '',
    featured: Boolean(payload.featured),
    active: payload.active !== undefined ? Boolean(payload.active) : true,
    longevity: Number(payload.longevity) || 90,
    sillage: Number(payload.sillage) || 85,
    uniqueness: Number(payload.uniqueness) || 92,
    bestTime: payload.bestTime?.length ? payload.bestTime : ['evening', 'occasions'],
    seasons: payload.seasons?.length ? payload.seasons : ['all'],
    pyramid: payload.pyramid || {
      top: ['برغموت', 'زعفران'],
      heart: ['ورد دمشقي', 'عنبر'],
      base: ['عود فاخر', 'مسك أبيض'],
    },
    variants:
      payload.variants && payload.variants.length > 0
        ? payload.variants
        : [
            { id: generateId('var'), label: '30 مل', sizeMl: 30, price: 10000, stock: 25, sku: `JD-${Date.now()}-30` },
            { id: generateId('var'), label: '50 مل', sizeMl: 50, price: 13000, stock: 20, sku: `JD-${Date.now()}-50` },
          ],
    rating: 5.0,
    reviewCount: 0,
    salesCount: 0,
    createdAt: new Date().toISOString(),
  };

  db.products.unshift(product);
  saveDatabase(db);
  res.status(201).json({ product });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'المنتج غير موجود' });
    return;
  }
  db.products[idx] = {
    ...db.products[idx],
    ...req.body,
    id: db.products[idx].id,
  };
  saveDatabase(db);
  res.json({ product: db.products[idx] });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  db.products = db.products.filter((p) => p.id !== req.params.id);
  saveDatabase(db);
  res.json({ ok: true });
});

// ---- CATEGORIES CRUD ----
app.post('/api/admin/categories', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const body = req.body as Partial<Category>;
  const category: Category = {
    id: generateId('cat'),
    nameAr: body.nameAr?.trim() || 'تصنيف جديد',
    nameEn: body.nameEn?.trim() || 'Collection',
    description: body.description?.trim() || '',
    order: Number(body.order) || db.categories.length + 1,
    active: body.active !== undefined ? Boolean(body.active) : true,
  };
  db.categories.push(category);
  saveDatabase(db);
  res.status(201).json({ category });
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const idx = db.categories.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'التصنيف غير موجود' });
    return;
  }
  db.categories[idx] = { ...db.categories[idx], ...req.body, id: db.categories[idx].id };
  saveDatabase(db);
  res.json({ category: db.categories[idx] });
});

app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  db.categories = db.categories.filter((c) => c.id !== req.params.id);
  saveDatabase(db);
  res.json({ ok: true });
});

// ---- OFFERS / BUNDLES CRUD ----
app.post('/api/admin/offers', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const body = req.body as Partial<OfferBundle>;
  const offer: OfferBundle = {
    id: generateId('off'),
    titleAr: body.titleAr?.trim() || 'عرض خاص من جودي',
    titleEn: body.titleEn?.trim() || 'Judi Special Offer',
    subtitle: body.subtitle?.trim() || 'تشكيلة مختارة بعناية',
    description: body.description?.trim() || '',
    badge: body.badge?.trim() || 'عرض محدود',
    price: Number(body.price) || 17000,
    originalPrice: Number(body.originalPrice) || 21000,
    image: body.image || '/images/pink-day-bundle.png',
    includedItems: Array.isArray(body.includedItems) ? body.includedItems : [],
    accentColor: body.accentColor || '#9B3A5E',
    active: body.active !== undefined ? Boolean(body.active) : true,
    featured: Boolean(body.featured),
    expiresAt: body.expiresAt,
  };
  db.offers.unshift(offer);
  saveDatabase(db);
  res.status(201).json({ offer });
});

app.put('/api/admin/offers/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const idx = db.offers.findIndex((o) => o.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'العرض غير موجود' });
    return;
  }
  db.offers[idx] = { ...db.offers[idx], ...req.body, id: db.offers[idx].id };
  saveDatabase(db);
  res.json({ offer: db.offers[idx] });
});

app.delete('/api/admin/offers/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  db.offers = db.offers.filter((o) => o.id !== req.params.id);
  saveDatabase(db);
  res.json({ ok: true });
});

// ---- COUPONS CRUD ----
app.post('/api/admin/coupons', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const body = req.body as Partial<Coupon>;
  const coupon: Coupon = {
    id: generateId('cpn'),
    code: (body.code || 'JUDI10').trim().toUpperCase(),
    type: body.type || 'percent',
    value: Number(body.value) || 10,
    minOrder: Number(body.minOrder) || 0,
    maxUses: Number(body.maxUses) || 100,
    usedCount: 0,
    active: body.active !== undefined ? Boolean(body.active) : true,
    description: body.description?.trim() || 'كوبون خصم حصري من جودي',
    expiresAt: body.expiresAt,
  };
  db.coupons.unshift(coupon);
  saveDatabase(db);
  res.status(201).json({ coupon });
});

app.put('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const idx = db.coupons.findIndex((c) => c.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'الكوبون غير موجود' });
    return;
  }
  db.coupons[idx] = {
    ...db.coupons[idx],
    ...req.body,
    code: req.body.code ? String(req.body.code).trim().toUpperCase() : db.coupons[idx].code,
    id: db.coupons[idx].id,
  };
  saveDatabase(db);
  res.json({ coupon: db.coupons[idx] });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
  saveDatabase(db);
  res.json({ ok: true });
});

// ---- ORDERS MANAGEMENT ----
app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
  const { status } = req.body as { status?: OrderStatus };
  if (!status) {
    res.status(400).json({ error: 'يرجى تحديد الحالة الجديدة' });
    return;
  }
  const db = loadDatabase();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'الطلب غير موجود' });
    return;
  }
  order.status = status;
  order.updatedAt = new Date().toISOString();
  saveDatabase(db);
  res.json({ order });
});

app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  db.orders = db.orders.filter((o) => o.id !== req.params.id);
  saveDatabase(db);
  res.json({ ok: true });
});

// ---- REVIEWS MODERATION ----
app.put('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  const idx = db.reviews.findIndex((r) => r.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'التقييم غير موجود' });
    return;
  }
  db.reviews[idx] = { ...db.reviews[idx], ...req.body, id: db.reviews[idx].id };
  saveDatabase(db);
  res.json({ review: db.reviews[idx] });
});

app.delete('/api/admin/reviews/:id', requireAdmin, (req, res) => {
  const db = loadDatabase();
  db.reviews = db.reviews.filter((r) => r.id !== req.params.id);
  saveDatabase(db);
  res.json({ ok: true });
});

// ---- SETTINGS ----
app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const db = loadDatabase();
  db.settings = {
    ...db.settings,
    ...req.body,
  };
  saveDatabase(db);
  res.json({ settings: db.settings });
});

// ---- RESET DEMO DATA ----
app.post('/api/admin/reset-seed', requireAdmin, (_req, res) => {
  const db = resetDatabaseToSeed();
  res.json({ ok: true, db });
});

// Serve production build if present
const distDir = path.resolve(__dirname, '..', 'dist');
if (fs.existsSync(distDir)) {
  app.use(
    express.static(distDir, {
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('.webmanifest')) {
          res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
        }
        if (filePath.endsWith('sw.js')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
          res.setHeader('Service-Worker-Allowed', '/');
        }
      },
    })
  );
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`JUDI Parfums API server running on http://0.0.0.0:${PORT}`);
});
