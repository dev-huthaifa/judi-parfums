import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Download,
  Heart,
  Instagram,
  Menu,
  MessageCircle,
  Scale,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Truck,
  X,
} from 'lucide-react';
import type {
  OfferBundle,
  Order,
  OrderItem,
  Product,
  ProductVariant,
  ScentFamily,
} from '../../shared/types';
import { storefrontApi, type PublicStorefrontPayload } from '../lib/api';
import { assetUrl } from '../lib/assets';
import {
  buildQuickWhatsAppUrl,
  formatPrice,
  SCENT_FAMILY_LABELS,
} from '../lib/utils';
import { HeroStage } from '../components/HeroStage';
import { TiltFlaconCard } from '../components/TiltFlaconCard';
import { ProductAtelierModal } from '../components/ProductAtelierModal';
import { ScentSommelier } from '../components/ScentSommelier';
import { GiftBoxBuilder } from '../components/GiftBoxBuilder';
import { CartCheckoutDrawer } from '../components/CartCheckoutDrawer';
import { OrderTrackingModal } from '../components/OrderTrackingModal';
import { CompareModal } from '../components/CompareModal';
import { MobileAppBar } from '../components/MobileAppBar';
import { InstallAppSheet } from '../components/InstallAppSheet';
import { usePWAInstall } from '../hooks/usePWAInstall';

const CART_STORAGE_KEY = 'judi_cart_items_v1';
const FAVORITES_STORAGE_KEY = 'judi_favorites_v1';

const MARQUEE_NOTES = [
  'جودي مجد Extrait de Parfum',
  'عود كمبودي معتّق',
  'سر البوح الفاتن',
  'بخور المسافر الأصلي',
  'عنبر ذهبي ملكي',
  'مسك جودي النقي',
  'جودي إيل الأنثوي',
  'جودي قولد الفاخر',
  'عطر الأصالة الشرقي',
  'جودي بيل الكريستالي',
];

export function StorefrontPage() {
  const [data, setData] = useState<PublicStorefrontPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Storefront interactive states
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeFamily, setActiveFamily] = useState<ScentFamily | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'popular' | 'price_asc' | 'price_desc' | 'rating'>('popular');
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  const [inspectedProduct, setInspectedProduct] = useState<Product | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [trackingOpen, setTrackingOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [installSheetOpen, setInstallSheetOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('top');
  const pwa = usePWAInstall();

  const [cartItems, setCartItems] = useState<OrderItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as OrderItem[]) : [];
    } catch {
      return [];
    }
  });

  const [favorites, setFavorites] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(FAVORITES_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  const fetchStorefront = async () => {
    try {
      setError('');
      const payload = await storefrontApi.getAll();
      setData(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تحميل بيانات المتجر');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStorefront();
  }, []);

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 320) {
        setActiveSection('top');
        return;
      }
      const sections = ['gift-atelier', 'sommelier', 'collection', 'offers'];
      for (const id of sections) {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= 240) {
          setActiveSection(id);
          return;
        }
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const filteredProducts = useMemo(() => {
    if (!data) return [];
    let list = [...data.products];

    if (showFavoritesOnly) {
      list = list.filter((p) => favorites.includes(p.id));
    }
    if (activeCategory !== 'all') {
      list = list.filter((p) => p.categoryId === activeCategory);
    }
    if (activeFamily !== 'all') {
      list = list.filter((p) => p.scentFamily === activeFamily);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (p) =>
          p.nameAr.toLowerCase().includes(q) ||
          p.nameEn.toLowerCase().includes(q) ||
          p.tagline.toLowerCase().includes(q) ||
          p.pyramid.top.some((n) => n.toLowerCase().includes(q)) ||
          p.pyramid.heart.some((n) => n.toLowerCase().includes(q)) ||
          p.pyramid.base.some((n) => n.toLowerCase().includes(q))
      );
    }

    list.sort((a, b) => {
      const aPrice = a.variants[0]?.price || 0;
      const bPrice = b.variants[0]?.price || 0;
      if (sortBy === 'price_asc') return aPrice - bPrice;
      if (sortBy === 'price_desc') return bPrice - aPrice;
      if (sortBy === 'rating') return b.rating - a.rating;
      return b.salesCount - a.salesCount;
    });

    return list;
  }, [data, activeCategory, activeFamily, searchQuery, sortBy, showFavoritesOnly, favorites]);

  const featuredSpotlight = useMemo(() => {
    if (!data) return [];
    const flagged = data.products.filter((p) => p.featured);
    return flagged.length > 0 ? flagged : data.products.slice(0, 4);
  }, [data]);

  const comparedProducts = useMemo(() => {
    if (!data) return [];
    return data.products.filter((p) => compareIds.includes(p.id));
  }, [data, compareIds]);

  const totalCartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  const handleAddToCart = (product: Product, variant: ProductVariant, quantity = 1) => {
    const key = `${product.id}__${variant.id}`;
    setCartItems((prev) => {
      const existing = prev.find((i) => i.id === key);
      if (existing) {
        return prev.map((i) =>
          i.id === key ? { ...i, quantity: i.quantity + quantity } : i
        );
      }
      return [
        ...prev,
        {
          id: key,
          productId: product.id,
          nameAr: product.nameAr,
          nameEn: product.nameEn,
          variantLabel: variant.label,
          unitPrice: variant.price,
          quantity,
          image: product.image,
        },
      ];
    });
    showToast(`تمت إضافة "${product.nameAr}" (${variant.label}) إلى السلة`);
  };

  const handleAddOfferToCart = (offer: OfferBundle) => {
    const key = `offer__${offer.id}`;
    setCartItems((prev) => {
      const existing = prev.find((i) => i.id === key);
      if (existing) {
        return prev.map((i) => (i.id === key ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          id: key,
          bundleId: offer.id,
          nameAr: offer.titleAr,
          nameEn: offer.titleEn,
          variantLabel: offer.badge || 'باقة حصرية',
          unitPrice: offer.price,
          quantity: 1,
          image: offer.image,
        },
      ];
    });
    showToast(`تمت إضافة "${offer.titleAr}" إلى السلة`);
    setCartOpen(true);
  };

  const handleAddCustomGift = (giftItem: OrderItem) => {
    setCartItems((prev) => [...prev, giftItem]);
    showToast('تمت إضافة هديتك المصمّمة إلى السلة بنجاح');
    setCartOpen(true);
  };

  const handleUpdateQty = (itemId: string, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((i) => (i.id === itemId ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleRemoveCartItem = (itemId: string) => {
    setCartItems((prev) => prev.filter((i) => i.id !== itemId));
  };

  const handleToggleFavorite = (id: string) => {
    setFavorites((prev) => {
      if (prev.includes(id)) {
        showToast('تمت الإزالة من المفضلة');
        return prev.filter((x) => x !== id);
      }
      showToast('تمت الإضافة إلى المفضلة');
      return [...prev, id];
    });
  };

  const handleToggleCompare = (id: string) => {
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 3) {
        showToast('يمكن مقارنة 3 عطور كحد أقصى في نفس الوقت');
        return prev;
      }
      showToast('تمت إضافة العطر إلى جدول المقارنة');
      return [...prev, id];
    });
  };

  const handleOrderCreated = (_order: Order) => {
    fetchStorefront();
  };

  const handleSubmitReview = async (payload: {
    productId: string;
    authorName: string;
    city: string;
    rating: number;
    comment: string;
  }) => {
    await storefrontApi.submitReview(payload);
    await fetchStorefront();
    showToast('تم حفظ تقييمك بنجاح — شكراً لك!');
  };

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#071110] px-4">
        <img
          src={assetUrl('/brand/logo-gold.png')}
          alt="JUDI"
          className="h-24 w-auto animate-pulse object-contain"
        />
        <p className="mt-4 font-editorial text-lg text-[#D8B56C]">
          دار جودي للعطور… جارٍ تجهيز التجربة العطرية
        </p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#071110] px-4 text-center">
        <img src={assetUrl('/brand/logo-white.png')} alt="JUDI" className="h-20 w-auto opacity-80" />
        <h2 className="mt-5 font-editorial text-2xl font-bold text-[#F4ECE0]">
          تعذّر الاتصال بخادم متجر جودي
        </h2>
        <p className="mt-2 text-sm text-[#9FB5B1]">{error}</p>
        <button
          type="button"
          onClick={fetchStorefront}
          className="btn-gold-luxury mt-5 rounded-sm px-6 py-2.5 text-sm font-bold"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const { settings, categories, products, offers, reviews } = data;

  return (
    <div className="min-h-screen bg-[#071110] text-[#F4ECE0]">
      {/* Announcement Banner — Ultra-Slim Refined Single Line */}
      {settings.announcementActive && settings.announcementText && (
        <div className="safe-pt border-b border-[#D8B56C]/20 bg-gradient-to-l from-[#142A27] via-[#274340] to-[#142A27] px-3 py-1.5 text-center text-[10px] font-medium text-[#F5EFE6]/95 sm:px-4 sm:py-2 sm:text-xs">
          <span className="inline-flex max-w-full items-center gap-1.5 sm:gap-2">
            <Sparkles className="h-3 w-3 shrink-0 text-[#F2DA9B] sm:h-3.5 sm:w-3.5" />
            <span className="truncate">{settings.announcementText}</span>
          </span>
        </div>
      )}

      {/* Floating Glass-Emerald Navbar */}
      <header className="sticky top-0 z-40 border-b border-[#D8B56C]/15 bg-[#071110]/85 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3.5 sm:h-20 sm:gap-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <a href="#" className="flex min-w-0 items-center gap-2 sm:gap-3">
            <img
              src={assetUrl('/brand/logo-white.png')}
              alt="جودي للعطور JUDI"
              className="h-9 w-auto shrink-0 object-contain sm:h-12"
            />
            <div className="min-w-0">
              <div className="truncate font-editorial text-base font-bold leading-none text-[#F4ECE0] sm:text-lg">
                {settings.brandNameAr}
              </div>
              <div className="font-latin mt-0.5 text-[8.5px] uppercase tracking-[0.24em] text-[#D8B56C] sm:text-[10px] sm:tracking-[0.26em]">
                HAUTE PARFUMERIE
              </div>
            </div>
          </a>

          {/* Primary Navigation Links */}
          <nav aria-label="التنقل الرئيسي" className="hidden items-center gap-6 text-sm lg:flex">
            <a href="#collection" className="text-[#CDE0DC] transition-colors hover:text-[#F2DA9B]">
              المجموعة العطرية
            </a>
            <a href="#offers" className="text-[#CDE0DC] transition-colors hover:text-[#F2DA9B]">
              عروض اليوم الوردي
            </a>
            <a href="#sommelier" className="text-[#CDE0DC] transition-colors hover:text-[#F2DA9B]">
              مستشار العطور
            </a>
            <a href="#gift-atelier" className="text-[#CDE0DC] transition-colors hover:text-[#F2DA9B]">
              صمّم هديتك
            </a>
            <button
              type="button"
              onClick={() => setTrackingOpen(true)}
              className="text-[#CDE0DC] transition-colors hover:text-[#F2DA9B]"
            >
              تتبّع طلبك
            </button>
          </nav>

          {/* Utility Icons & Admin Link */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {!pwa.isStandalone && (
              <button
                type="button"
                onClick={() => setInstallSheetOpen(true)}
                title="تثبيت تطبيق جودي على جهازك"
                className="hidden h-10 items-center gap-1.5 rounded-sm border border-[#D8B56C]/45 bg-[#D8B56C]/12 px-3 text-xs font-bold text-[#F2DA9B] transition-colors hover:bg-[#D8B56C]/25 lg:inline-flex"
              >
                <Download className="h-3.5 w-3.5" />
                <span>تثبيت التطبيق</span>
              </button>
            )}

            <Link
              to="/admin"
              title="لوحة الإدارة الكاملة"
              className="hidden items-center gap-1.5 rounded-sm border border-[#D8B56C]/30 bg-[#335350]/30 px-3 py-2 text-xs font-medium text-[#F2DA9B] transition-colors hover:bg-[#335350]/60 md:inline-flex"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>الإدارة</span>
            </Link>

            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              aria-label="مقارنة العطور"
              className="relative hidden h-10 w-10 items-center justify-center rounded-sm border border-white/15 bg-white/[0.03] text-[#F4ECE0] transition-colors hover:border-[#D8B56C] hover:text-[#F2DA9B] sm:flex"
            >
              <Scale className="h-4 w-4" />
              {compareIds.length > 0 && (
                <span className="absolute -left-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#335350] text-[10px] font-bold text-[#F2DA9B] ring-1 ring-[#D8B56C]">
                  {compareIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                document.getElementById('catalog-search')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                setTimeout(() => document.getElementById('catalog-search')?.focus(), 400);
              }}
              aria-label="بحث سريع"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-[#F4ECE0]/90 transition-colors hover:border-[#D8B56C] lg:hidden"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                setShowFavoritesOnly((v) => !v);
                document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
              }}
              aria-label="المفضلة"
              className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-colors sm:h-10 sm:w-10 sm:rounded-sm ${
                showFavoritesOnly
                  ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
                  : 'border-white/12 bg-white/[0.04] text-[#F4ECE0] hover:border-[#D8B56C]'
              }`}
            >
              <Heart className={`h-4 w-4 ${showFavoritesOnly ? 'fill-current' : ''}`} />
              {favorites.length > 0 && (
                <span className="absolute -left-1 -top-1 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white sm:h-5 sm:w-5">
                  {favorites.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label="فتح سلة المشتريات"
              className="btn-gold-luxury relative hidden h-10 items-center gap-2 rounded-sm px-3.5 text-xs font-bold lg:inline-flex"
            >
              <ShoppingBag className="h-4 w-4" />
              <span>السلة</span>
              <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#071110] px-1 text-[11px] font-bold text-[#F2DA9B]">
                {totalCartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="القائمة"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-white/[0.04] sm:h-10 sm:w-10 lg:hidden"
            >
              {mobileMenuOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Nav */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden border-t border-white/10 bg-[#0A1816] px-4 py-4 lg:hidden"
            >
              <div className="flex flex-col gap-3 text-sm">
                <a href="#collection" onClick={() => setMobileMenuOpen(false)} className="py-1">
                  المجموعة العطرية
                </a>
                <a href="#offers" onClick={() => setMobileMenuOpen(false)} className="py-1">
                  عروض اليوم الوردي
                </a>
                <a href="#sommelier" onClick={() => setMobileMenuOpen(false)} className="py-1">
                  مستشار العطور
                </a>
                <a href="#gift-atelier" onClick={() => setMobileMenuOpen(false)} className="py-1">
                  صمّم هديتك
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setCompareOpen(true);
                  }}
                  className="flex items-center justify-between py-1 text-right"
                >
                  <span>مقارنة العطور</span>
                  {compareIds.length > 0 && (
                    <span className="rounded-full bg-[#335350] px-2 py-0.5 text-[11px] text-[#F2DA9B]">
                      {compareIds.length}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setTrackingOpen(true);
                  }}
                  className="py-1 text-right"
                >
                  تتبّع طلبك
                </button>
                {!pwa.isStandalone && (
                  <button
                    type="button"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      setInstallSheetOpen(true);
                    }}
                    className="inline-flex items-center gap-2 py-1 text-[#F2DA9B]"
                  >
                    <Download className="h-4 w-4" />
                    <span>تثبيت تطبيق جودي على الجوال</span>
                  </button>
                )}
                <a
                  href={buildQuickWhatsAppUrl(
                    settings.whatsappPrimary,
                    'مرحباً دار جودي للعطور، أحتاج مساعدة في اختيار عطري المناسب.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-2 py-1 text-emerald-300"
                >
                  <MessageCircle className="h-4 w-4" />
                  <span>تواصل مباشر عبر واتساب</span>
                </a>
                <Link
                  to="/admin"
                  onClick={() => setMobileMenuOpen(false)}
                  className="inline-flex items-center gap-2 py-1 text-[#F2DA9B]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>لوحة الإدارة الكاملة</span>
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* Asymmetric Interactive Haute-Parfumerie Hero */}
        <HeroStage
          settings={settings}
          featuredProducts={featuredSpotlight}
          onInspect={setInspectedProduct}
          onAddToCart={(p, v) => handleAddToCart(p, v, 1)}
        />

        {/* Subtle Olfactory Heritage Marquee Strip */}
        <div className="overflow-hidden border-y border-[#D8B56C]/15 bg-[#0A1816]/90 py-3.5">
          <div className="animate-marquee-rtl flex items-center gap-10">
            {[...MARQUEE_NOTES, ...MARQUEE_NOTES].map((note, idx) => (
              <div key={idx} className="flex items-center gap-10 whitespace-nowrap">
                <span className="font-editorial text-base text-[#CDE0DC]">{note}</span>
                <span className="h-1.5 w-1.5 rotate-45 bg-[#D8B56C]/70" />
              </div>
            ))}
          </div>
        </div>

        {/* Active Offers & Pink Day Bundles — Horizontal Snap Carousel on Mobile */}
        {offers.length > 0 && (
          <section id="offers" className="relative py-12 sm:py-20">
            <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
              <div className="mb-6 flex flex-col items-start justify-between gap-2 sm:mb-10 sm:flex-row sm:items-end sm:gap-4">
                <div>
                  <div className="mb-1.5 inline-flex items-center gap-1.5 text-[11px] text-[#D8B56C] sm:mb-2 sm:text-xs">
                    <Sparkles className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    <span>باقات حصرية من دار جودي</span>
                  </div>
                  <h2 className="fluid-section-title font-editorial font-bold text-[#F4ECE0]">
                    عروض جودي واليوم الوردي
                  </h2>
                </div>
                <p className="hidden max-w-md text-xs leading-relaxed text-[#9FB5B1] sm:block">
                  استفد من باقات التوفير الحصرية والهدايا المجانية — جميع العروض قابلة للإدارة
                  والتحديث الفوري من لوحة التحكم.
                </p>
              </div>

              <div className="no-scrollbar -mx-3.5 flex snap-x snap-mandatory gap-3.5 overflow-x-auto px-3.5 pb-2 lg:mx-0 lg:grid lg:grid-cols-3 lg:gap-6 lg:overflow-visible lg:px-0 lg:pb-0">
                {offers.map((offer) => {
                  const savings = Math.max(0, offer.originalPrice - offer.price);
                  return (
                    <div
                      key={offer.id}
                      className="group relative flex w-[82vw] max-w-[325px] shrink-0 snap-center flex-col overflow-hidden rounded-2xl border border-[#D8B56C]/25 bg-gradient-to-b from-[#132825] via-[#0B1917] to-[#071110] transition-all hover:border-[#D8B56C]/60 sm:rounded-md lg:w-auto lg:max-w-none"
                    >
                      <div className="relative h-48 overflow-hidden bg-[#060E0D] sm:h-56">
                        <img
                          src={offer.image}
                          alt={offer.titleAr}
                          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <div className="absolute right-3 top-3 rounded-full bg-[#071110]/90 px-3 py-1 text-[11px] font-bold text-[#F2DA9B] ring-1 ring-[#D8B56C]/45 sm:rounded-sm sm:text-xs">
                          {offer.badge}
                        </div>
                        {savings > 0 && (
                          <div className="absolute left-3 top-3 rounded-full bg-emerald-600/90 px-2.5 py-1 text-[10px] font-bold text-white sm:rounded-sm sm:text-[11px]">
                            وفّر {formatPrice(savings, settings.currencySymbol)}
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-4 sm:p-6">
                        <div>
                          <div className="text-[11px] text-[#D8B56C] sm:text-xs">{offer.subtitle}</div>
                          <h3 className="mt-1 font-editorial text-xl font-bold text-[#F4ECE0] sm:mt-1.5 sm:text-2xl">
                            {offer.titleAr}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#9FB5B1] sm:mt-2 sm:line-clamp-none">
                            {offer.description}
                          </p>

                          <ul className="mt-3 space-y-1.5 text-[11px] text-[#CDE0DC] sm:mt-4 sm:text-xs">
                            {offer.includedItems.map((item) => (
                              <li key={item} className="flex items-start gap-2">
                                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#D8B56C]" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3.5 sm:mt-6 sm:pt-4">
                          <div>
                            <div className="text-lg font-bold text-[#F2DA9B] sm:text-xl">
                              {formatPrice(offer.price, settings.currencySymbol)}
                            </div>
                            {offer.originalPrice > offer.price && (
                              <div className="text-[11px] text-[#9FB5B1] line-through sm:text-xs">
                                {formatPrice(offer.originalPrice, settings.currencySymbol)}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => handleAddOfferToCart(offer)}
                            className="btn-gold-luxury inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-bold sm:gap-2 sm:rounded-sm"
                          >
                            <ShoppingBag className="h-3.5 w-3.5" />
                            <span>احجز العرض</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Main Editorial Collection Catalog */}
        <section id="collection" className="relative border-t border-white/10 py-12 sm:py-20">
          <div className="mx-auto max-w-7xl px-3.5 sm:px-6 lg:px-8">
            <div className="mb-6 flex flex-col justify-between gap-4 sm:mb-8 md:flex-row md:items-end">
              <div>
                <span className="font-latin text-[10px] uppercase tracking-[0.25em] text-[#D8B56C] sm:text-xs">
                  THE JUDI COLLECTION
                </span>
                <h2 className="fluid-section-title mt-1 font-editorial font-bold text-[#F4ECE0]">
                  أصناف دار جودي الفاخرة
                </h2>
                <p className="mt-1.5 hidden text-sm text-[#9FB5B1] sm:block">
                  تصفّح التشكيلة الكاملة من عطور جودي، بخور المسافر، المسك النقي والمباخر الملكية —
                  اضغط على أي عطر لاستكشاف هرمه العطري وتجربة الرشّة التفاعلية.
                </p>
              </div>

              {/* Search & Sort Controls */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-64 sm:flex-initial">
                  <Search className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9FB5B1]" />
                  <input
                    id="catalog-search"
                    name="catalogSearch"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث بالاسم أو النوتة (عود، ورد، مسك...)"
                    aria-label="ابحث في عطور جودي"
                    className="w-full rounded-sm border border-white/15 bg-[#0A1816] py-2.5 pl-3 pr-9 text-xs text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
                  />
                </div>
                <select
                  id="catalog-sort"
                  name="catalogSort"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="ترتيب المنتجات"
                  className="rounded-sm border border-white/15 bg-[#0A1816] px-3 py-2.5 text-xs text-[#F4ECE0] focus:border-[#D8B56C] focus:outline-none"
                >
                  <option value="popular">الأكثر طلباً</option>
                  <option value="rating">الأعلى تقييماً</option>
                  <option value="price_asc">السعر: من الأقل</option>
                  <option value="price_desc">السعر: من الأعلى</option>
                </select>
              </div>
            </div>

            {/* Category & Scent Family Filter Bar — Horizontal Touch Rail on Mobile */}
            <div className="mb-6 space-y-3 sm:mb-8">
              <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setShowFavoritesOnly(false);
                  }}
                  className={`shrink-0 rounded-sm border px-3.5 py-2 text-xs font-bold transition-all sm:px-4 ${
                    activeCategory === 'all' && !showFavoritesOnly
                      ? 'border-[#D8B56C] bg-[#D8B56C] text-[#071110]'
                      : 'border-white/15 bg-white/[0.03] text-[#CDE0DC] hover:border-[#D8B56C]/50'
                  }`}
                >
                  جميع الأصناف ({products.length})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setActiveCategory(cat.id);
                      setShowFavoritesOnly(false);
                    }}
                    className={`shrink-0 rounded-sm border px-3.5 py-2 text-xs font-medium transition-all sm:px-4 ${
                      activeCategory === cat.id && !showFavoritesOnly
                        ? 'border-[#D8B56C] bg-[#D8B56C] text-[#071110] font-bold'
                        : 'border-white/15 bg-white/[0.03] text-[#CDE0DC] hover:border-[#D8B56C]/50'
                    }`}
                  >
                    {cat.nameAr}
                  </button>
                ))}
                {showFavoritesOnly && (
                  <button
                    type="button"
                    onClick={() => setShowFavoritesOnly(false)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-sm border border-rose-400/50 bg-rose-500/20 px-3 py-2 text-xs text-rose-200"
                  >
                    <Heart className="h-3.5 w-3.5 fill-current" />
                    <span>المفضلة فقط</span>
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Scent Family Sub-chips */}
              <div className="no-scrollbar -mx-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto px-4 pb-1 text-xs sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
                <span className="ml-1 shrink-0 text-[#9FB5B1]">العائلة العطرية:</span>
                <button
                  type="button"
                  onClick={() => setActiveFamily('all')}
                  className={`shrink-0 rounded-sm px-2.5 py-1 transition-colors ${
                    activeFamily === 'all'
                      ? 'bg-[#335350] text-[#F2DA9B]'
                      : 'text-[#9FB5B1] hover:text-[#F4ECE0]'
                  }`}
                >
                  الكل
                </button>
                {(Object.keys(SCENT_FAMILY_LABELS) as ScentFamily[]).map((fam) => (
                  <button
                    key={fam}
                    type="button"
                    onClick={() => setActiveFamily(fam)}
                    className={`shrink-0 rounded-sm px-2.5 py-1 transition-colors ${
                      activeFamily === fam
                        ? 'bg-[#335350] text-[#F2DA9B]'
                        : 'text-[#9FB5B1] hover:text-[#F4ECE0]'
                    }`}
                  >
                    {SCENT_FAMILY_LABELS[fam]}
                  </button>
                ))}
              </div>
            </div>

            {/* Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-md border border-white/10 bg-[#0A1816]/80 py-16 text-center">
                <p className="font-editorial text-xl text-[#F4ECE0]">
                  لا توجد أصناف مطابقة لخيارات البحث الحالية
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setActiveCategory('all');
                    setActiveFamily('all');
                    setSearchQuery('');
                    setShowFavoritesOnly(false);
                  }}
                  className="mt-4 rounded-sm border border-[#D8B56C]/50 px-5 py-2 text-xs text-[#F2DA9B] hover:bg-[#D8B56C]/15"
                >
                  عرض جميع أصناف جودي
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
                {filteredProducts.map((product) => (
                  <TiltFlaconCard
                    key={product.id}
                    product={product}
                    currencySymbol={settings.currencySymbol}
                    isFavorite={favorites.includes(product.id)}
                    isCompared={compareIds.includes(product.id)}
                    onToggleFavorite={handleToggleFavorite}
                    onToggleCompare={handleToggleCompare}
                    onInspect={setInspectedProduct}
                    onAddToCart={(p, v) => handleAddToCart(p, v, 1)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Interactive Scent Sommelier / Fragrance Finder */}
        <ScentSommelier
          products={products}
          currencySymbol={settings.currencySymbol}
          onInspect={setInspectedProduct}
          onAddToCart={(p, v) => handleAddToCart(p, v, 1)}
        />

        {/* Custom Luxury Gift Box Configurator */}
        <GiftBoxBuilder
          products={products}
          currencySymbol={settings.currencySymbol}
          onAddCustomGift={handleAddCustomGift}
        />

        {/* Verified Customer Voices */}
        {reviews.length > 0 && (
          <section className="border-t border-white/10 bg-[#0A1816]/60 py-20">
            <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-10 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <span className="font-latin text-xs uppercase tracking-[0.22em] text-[#D8B56C]">
                    VOICES OF JUDI
                  </span>
                  <h2 className="mt-1 font-editorial text-3xl font-bold text-[#F4ECE0]">
                    انطباعات عملاء دار جودي
                  </h2>
                </div>
                <p className="text-xs text-[#9FB5B1]">
                  تقييمات حقيقية — يمكنك مشاركة تجربتك من صفحة أي عطر مباشرة.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
                {reviews.slice(0, 4).map((rev) => (
                  <blockquote
                    key={rev.id}
                    className="flex flex-col justify-between rounded-md border border-white/10 bg-[#071110]/85 p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="rounded-sm border border-[#335350] bg-[#335350]/25 px-2 py-0.5 text-[11px] text-[#F2DA9B]">
                          {rev.productName}
                        </span>
                        <div className="flex items-center gap-0.5 text-[#D8B56C]">
                          {Array.from({ length: rev.rating }).map((_, i) => (
                            <Star key={i} className="h-3.5 w-3.5 fill-current" />
                          ))}
                        </div>
                      </div>
                      <p className="mt-3.5 text-xs leading-6 text-[#CDE0DC]">
                        &ldquo;{rev.comment}&rdquo;
                      </p>
                    </div>
                    <footer className="mt-4 border-t border-white/10 pt-3 text-xs">
                      <span className="font-bold text-[#F4ECE0]">{rev.authorName}</span>
                      <span className="mr-1.5 text-[#9FB5B1]">— {rev.city}</span>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Luxury Maison Footer */}
      <footer className="border-t border-[#D8B56C]/20 bg-[#050C0B] pt-14 pb-28 sm:pt-16 lg:pb-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
            <div className="space-y-4 md:col-span-5">
              <img
                src={assetUrl('/brand/logo-white.png')}
                alt="شعار دار جودي للعطور"
                className="h-16 w-auto object-contain"
              />
              <p className="max-w-sm text-xs leading-6 text-[#9FB5B1]">
                {settings.brandNameAr} — {settings.sloganAr}. عطور مركّزة فاخرة، بخور المسافر
                الأصلي، مسك نقي وهدايا مُنسّقة بعناية لكل لحظة استثنائية.
              </p>
              <div className="text-xs text-[#D8B56C]">{settings.cityCountry}</div>
            </div>

            <div className="space-y-3 md:col-span-3">
              <h4 className="font-editorial text-lg font-bold text-[#F4ECE0]">روابط سريعة</h4>
              <ul className="space-y-2 text-xs text-[#9FB5B1]">
                <li>
                  <a href="#collection" className="hover:text-[#F2DA9B]">
                    المجموعة العطرية
                  </a>
                </li>
                <li>
                  <a href="#offers" className="hover:text-[#F2DA9B]">
                    عروض اليوم الوردي
                  </a>
                </li>
                <li>
                  <a href="#sommelier" className="hover:text-[#F2DA9B]">
                    مستشار جودي للعطور
                  </a>
                </li>
                <li>
                  <a href="#gift-atelier" className="hover:text-[#F2DA9B]">
                    صمّم هديتك الفاخرة
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setTrackingOpen(true)}
                    className="hover:text-[#F2DA9B]"
                  >
                    تتبّع طلبك
                  </button>
                </li>
                <li>
                  <Link to="/admin" className="text-[#D8B56C] hover:underline">
                    الدخول إلى لوحة الإدارة الكاملة
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3 md:col-span-4">
              <h4 className="font-editorial text-lg font-bold text-[#F4ECE0]">
                التواصل والحجز المباشر
              </h4>
              <div className="space-y-2.5 text-xs">
                <a
                  href={buildQuickWhatsAppUrl(
                    settings.whatsappPrimary,
                    'مرحباً دار جودي للعطور، أرغب في الاستفسار عن الأصناف والعروض المتوفرة.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-sm border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-emerald-300 hover:bg-emerald-500/20"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageCircle className="h-4 w-4" />
                    <span>واتساب جودي الرسمي (1)</span>
                  </span>
                  <span className="font-latin tracking-wider" dir="ltr">
                    {settings.whatsappPrimary}
                  </span>
                </a>
                <a
                  href={buildQuickWhatsAppUrl(
                    settings.whatsappSecondary,
                    'مرحباً دار جودي للعطور، أرغب في حجز عطر من تشكيلتكم الفاخرة.'
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-sm border border-emerald-500/25 bg-emerald-500/5 px-4 py-2.5 text-emerald-300 hover:bg-emerald-500/15"
                >
                  <span className="inline-flex items-center gap-2">
                    <MessageCircle className="h-4 w-4" />
                    <span>واتساب جودي الرسمي (2)</span>
                  </span>
                  <span className="font-latin tracking-wider" dir="ltr">
                    {settings.whatsappSecondary}
                  </span>
                </a>
                <a
                  href={settings.instagramUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center justify-between rounded-sm border border-[#D8B56C]/30 bg-[#335350]/20 px-4 py-2.5 text-[#F2DA9B] hover:bg-[#335350]/40"
                >
                  <span className="inline-flex items-center gap-2">
                    <Instagram className="h-4 w-4" />
                    <span>تابعنا على إنستقرام</span>
                  </span>
                  <span className="font-latin" dir="ltr">
                    {settings.instagramHandle}
                  </span>
                </a>
              </div>
            </div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#9FB5B1] sm:flex-row">
            <span>
              © {new Date().getFullYear()} {settings.brandNameAr} ({settings.brandNameEn}). جميع
              الحقوق محفوظة.
            </span>
            <button
              type="button"
              onClick={() => setTrackingOpen(true)}
              className="inline-flex items-center gap-1.5 text-[#D8B56C] hover:underline"
            >
              <Truck className="h-3.5 w-3.5" />
              <span>تتبّع حالة شحنتك</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Concierge (Desktop only — on mobile, cleanly accessible via Menu, Product Sheet, Checkout & Footer without occluding cards) */}
      <a
        href={buildQuickWhatsAppUrl(
          settings.whatsappPrimary,
          'مرحباً دار جودي للعطور، أحتاج مساعدة في اختيار عطري المناسب.'
        )}
        target="_blank"
        rel="noreferrer"
        aria-label="تواصل مباشر عبر واتساب"
        className="fixed bottom-5 left-5 z-30 hidden h-13 w-13 items-center justify-center rounded-full bg-emerald-600 text-white shadow-[0_10px_28px_rgba(16,185,129,0.45)] transition-transform hover:scale-105 hover:bg-emerald-500 lg:flex"
      >
        <MessageCircle className="h-6 w-6" />
      </a>

      {/* Live Toast Feedback */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            role="status"
            className="fixed bottom-24 right-3.5 left-16 z-50 flex items-center gap-2 rounded-xl border border-[#D8B56C]/50 bg-[#0E2220]/95 px-4 py-3 text-xs font-medium text-[#F4ECE0] shadow-2xl backdrop-blur-md sm:left-auto sm:rounded-sm lg:bottom-5 lg:right-5"
          >
            <Sparkles className="h-4 w-4 shrink-0 text-[#F2DA9B]" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Native Mobile Bottom App Navigation Bar */}
      <MobileAppBar
        cartCount={totalCartCount}
        activeSection={activeSection}
        showInstallAction={!pwa.isStandalone}
        onOpenCart={() => setCartOpen(true)}
        onOpenInstall={() => setInstallSheetOpen(true)}
      />

      {/* Smart PWA Install App Sheet */}
      <InstallAppSheet
        isOpen={installSheetOpen}
        pwa={pwa}
        onClose={() => setInstallSheetOpen(false)}
        onInstalledToast={showToast}
      />

      {/* Modals & Drawers */}
      <ProductAtelierModal
        product={inspectedProduct}
        reviews={reviews}
        currencySymbol={settings.currencySymbol}
        whatsappPrimary={settings.whatsappPrimary}
        isFavorite={inspectedProduct ? favorites.includes(inspectedProduct.id) : false}
        onClose={() => setInspectedProduct(null)}
        onToggleFavorite={handleToggleFavorite}
        onAddToCart={handleAddToCart}
        onSubmitReview={handleSubmitReview}
      />

      <CartCheckoutDrawer
        isOpen={cartOpen}
        items={cartItems}
        currencySymbol={settings.currencySymbol}
        shippingFee={settings.shippingFee}
        freeShippingThreshold={settings.freeShippingThreshold}
        freeGiftThreshold={settings.freeGiftThreshold}
        freeGiftDescription={settings.freeGiftDescription}
        whatsappPrimary={settings.whatsappPrimary}
        whatsappSecondary={settings.whatsappSecondary}
        onClose={() => setCartOpen(false)}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCartItems([])}
        onOrderCreated={handleOrderCreated}
      />

      <OrderTrackingModal
        isOpen={trackingOpen}
        currencySymbol={settings.currencySymbol}
        onClose={() => setTrackingOpen(false)}
      />

      <CompareModal
        isOpen={compareOpen}
        products={comparedProducts}
        currencySymbol={settings.currencySymbol}
        onClose={() => setCompareOpen(false)}
        onRemove={(id) => setCompareIds((prev) => prev.filter((x) => x !== id))}
        onClear={() => setCompareIds([])}
        onAddToCart={(p, v) => handleAddToCart(p, v, 1)}
      />
    </div>
  );
}
