export type ScentFamily = 'oriental' | 'floral' | 'woody' | 'amber' | 'musk' | 'bakhoor';

export type GenderTarget = 'unisex' | 'women' | 'men';

export type OrderStatus =
  | 'new'
  | 'confirmed'
  | 'preparing'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface ProductVariant {
  id: string;
  label: string; // e.g., "30 مل", "50 مل", "عبوة فاخرة"
  sizeMl?: number;
  price: number;
  compareAtPrice?: number;
  stock: number;
  sku: string;
}

export interface OlfactoryPyramid {
  top: string[];
  heart: string[];
  base: string[];
}

export interface Product {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  tagline: string;
  description: string;
  categoryId: string;
  concentration: string; // e.g., "Extrait de Parfum" | "بخور فاخر" | "مسك نقي"
  scentFamily: ScentFamily;
  gender: GenderTarget;
  accentColor: string; // Subtle bottle aura color
  image: string;
  gallery?: string[];
  badge?: string; // e.g., "الأكثر مبيعاً", "إصدار محدود", "جديد"
  featured: boolean;
  active: boolean;
  longevity: number; // 1-100
  sillage: number; // 1-100
  uniqueness: number; // 1-100
  bestTime: ('morning' | 'evening' | 'occasions' | 'daily')[];
  seasons: ('winter' | 'summer' | 'all')[];
  pyramid: OlfactoryPyramid;
  variants: ProductVariant[];
  rating: number;
  reviewCount: number;
  salesCount: number;
  createdAt: string;
}

export interface Category {
  id: string;
  nameAr: string;
  nameEn: string;
  description: string;
  order: number;
  active: boolean;
}

export interface OfferBundle {
  id: string;
  titleAr: string;
  titleEn: string;
  subtitle: string;
  description: string;
  badge: string;
  price: number;
  originalPrice: number;
  image: string;
  includedItems: string[];
  accentColor: string;
  active: boolean;
  featured: boolean;
  expiresAt?: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  minOrder: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  description: string;
  expiresAt?: string;
}

export interface OrderItem {
  id: string;
  productId?: string;
  bundleId?: string;
  isCustomGift?: boolean;
  nameAr: string;
  nameEn?: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  image: string;
  giftMeta?: {
    boxStyle: string;
    ribbonColor: string;
    cardMessage: string;
    senderName?: string;
    recipientName?: string;
    extras: string[];
  };
}

export interface Order {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: 'cod' | 'bank_transfer' | 'kuraimi';
  items: OrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerReview {
  id: string;
  productId: string;
  productName: string;
  authorName: string;
  city: string;
  rating: number;
  comment: string;
  approved: boolean;
  adminReply?: string;
  createdAt: string;
}

export interface StoreSettings {
  brandNameAr: string;
  brandNameEn: string;
  sloganAr: string;
  announcementText: string;
  announcementActive: boolean;
  heroTitleAr: string;
  heroSubtitleAr: string;
  heroFeaturedProductId: string;
  currency: string;
  currencySymbol: string;
  whatsappPrimary: string;
  whatsappSecondary: string;
  instagramHandle: string;
  instagramUrl: string;
  cityCountry: string;
  shippingFee: number;
  freeShippingThreshold: number;
  freeGiftThreshold: number;
  freeGiftDescription: string;
  adminUsername: string;
  adminPassword: string;
}

export interface StoreDatabase {
  settings: StoreSettings;
  categories: Category[];
  products: Product[];
  offers: OfferBundle[];
  coupons: Coupon[];
  orders: Order[];
  reviews: CustomerReview[];
}

export interface AdminStats {
  totalRevenue: number;
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  avgOrderValue: number;
  totalProducts: number;
  lowStockCount: number;
  pendingReviewsCount: number;
  revenueByDay: { date: string; revenue: number; orders: number }[];
  salesByCategory: { name: string; value: number }[];
  topProducts: { id: string; nameAr: string; salesCount: number; revenue: number; image: string }[];
}
