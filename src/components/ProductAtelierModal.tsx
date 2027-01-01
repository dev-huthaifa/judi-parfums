import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  Heart,
  MessageCircle,
  Minus,
  Plus,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import type { CustomerReview, Product, ProductVariant } from '../../shared/types';
import {
  buildQuickWhatsAppUrl,
  formatPrice,
  GENDER_LABELS,
  SCENT_FAMILY_LABELS,
} from '../lib/utils';
import { playPerfumeSpraySound } from '../lib/sound';
import { OlfactoryPyramid } from './OlfactoryPyramid';
import { SprayBurstOverlay } from './SprayBurstOverlay';

interface ProductAtelierModalProps {
  product: Product | null;
  reviews: CustomerReview[];
  currencySymbol: string;
  whatsappPrimary: string;
  isFavorite: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
  onSubmitReview: (payload: {
    productId: string;
    authorName: string;
    city: string;
    rating: number;
    comment: string;
  }) => Promise<void>;
}

export function ProductAtelierModal({
  product,
  reviews,
  currencySymbol,
  whatsappPrimary,
  isFavorite,
  onClose,
  onToggleFavorite,
  onAddToCart,
  onSubmitReview,
}: ProductAtelierModalProps) {
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [sprayKey, setSprayKey] = useState(0);
  const [muted, setMuted] = useState(false);
  const [addedFeedback, setAddedFeedback] = useState(false);

  // Review form state
  const [authorName, setAuthorName] = useState('');
  const [city, setCity] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewSubmitted, setReviewSubmitted] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedVariantIdx(product.variants.length > 1 ? product.variants.length - 1 : 0);
      setQuantity(1);
      setSprayKey(0);
      setAddedFeedback(false);
      setReviewSubmitted(false);
    }
  }, [product]);

  useEffect(() => {
    if (!product) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [product, onClose]);

  if (!product) return null;

  const activeVariant = product.variants[selectedVariantIdx] || product.variants[0];
  const outOfStock = !activeVariant || activeVariant.stock <= 0;
  const productReviews = reviews.filter((r) => r.productId === product.id);

  const handleSpray = () => {
    setSprayKey((k) => k + 1);
    playPerfumeSpraySound(muted);
  };

  const handleAdd = () => {
    if (!activeVariant || outOfStock) return;
    onAddToCart(product, activeVariant, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authorName.trim() || !comment.trim()) return;
    setSubmittingReview(true);
    try {
      await onSubmitReview({
        productId: product.id,
        authorName,
        city: city || 'اليمن',
        rating,
        comment,
      });
      setAuthorName('');
      setCity('');
      setRating(5);
      setComment('');
      setReviewSubmitted(true);
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <AnimatePresence>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={product.nameAr}
        className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-6"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, y: 36 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 36 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
          className="safe-pb relative max-h-[94dvh] w-full max-w-5xl overflow-y-auto rounded-t-2xl border-t border-[#D8B56C]/35 bg-gradient-to-b from-[#0F211F] via-[#0A1715] to-[#071110] shadow-2xl sm:max-h-[92vh] sm:rounded-md sm:border"
        >
          {/* Mobile Sheet Handle */}
          <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-white/20 sm:hidden" />
          {/* Close & Top Controls */}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة العطر"
            className="absolute left-4 top-4 z-30 flex h-10 w-10 items-center justify-center rounded-sm border border-white/15 bg-[#071110]/85 text-[#F4ECE0] transition-colors hover:border-[#D8B56C] hover:text-[#F2DA9B]"
          >
            <X className="h-5 w-5" />
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Visual Flacon & Interactive Spray Stage */}
            <div className="relative flex flex-col justify-start gap-4 overflow-hidden border-b border-white/10 bg-[#060E0D] p-4 sm:p-6 lg:sticky lg:top-0 lg:col-span-5 lg:self-start lg:border-b-0 lg:border-l">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-45"
                style={{
                  background: `radial-gradient(circle at 50% 45%, ${product.accentColor}77 0%, transparent 72%)`,
                }}
              />

              <div className="relative z-10 flex items-center justify-between">
                <span className="rounded-sm border border-[#D8B56C]/35 bg-[#071110]/80 px-2.5 py-1 text-xs text-[#F2DA9B]">
                  {product.concentration}
                </span>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  aria-label={muted ? 'تفعيل صوت الرشّ' : 'كتم صوت الرشّ'}
                  className="flex h-8 w-8 items-center justify-center rounded-sm border border-white/15 bg-[#071110]/70 text-[#9FB5B1] hover:text-[#F2DA9B]"
                >
                  {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                </button>
              </div>

              <div className="relative my-4 flex items-center justify-center">
                <SprayBurstOverlay triggerKey={sprayKey} accentColor={product.accentColor} />
                <motion.img
                  key={sprayKey}
                  animate={sprayKey > 0 ? { scale: [1, 0.97, 1.02, 1] } : undefined}
                  transition={{ duration: 0.4 }}
                  src={product.image}
                  alt={product.nameAr}
                  className="relative z-10 max-h-[240px] w-full rounded-sm object-cover shadow-[0_25px_55px_-15px_rgba(0,0,0,0.85)] sm:max-h-[340px]"
                />
              </div>

              {/* Interactive Spray Trigger + Metrics */}
              <div className="relative z-10 space-y-4">
                <button
                  type="button"
                  onClick={handleSpray}
                  className="flex w-full items-center justify-center gap-2 rounded-sm border border-[#D8B56C]/50 bg-[#335350]/45 px-4 py-2.5 text-sm font-medium text-[#F2DA9B] transition-all hover:bg-[#335350]/75 active:scale-[0.98]"
                >
                  <Wind className="h-4 w-4" />
                  <span>جرّب الرشّة التفاعلية وشاهد هالة العطر</span>
                </button>

                <div className="grid grid-cols-3 gap-2 rounded-sm border border-white/10 bg-[#0A1816]/85 p-3 text-center">
                  <div>
                    <div className="text-xs text-[#9FB5B1]">الثبات</div>
                    <div className="mt-0.5 text-base font-bold text-[#F2DA9B]">
                      {product.longevity}%
                    </div>
                  </div>
                  <div className="border-x border-white/10">
                    <div className="text-xs text-[#9FB5B1]">الفوحان</div>
                    <div className="mt-0.5 text-base font-bold text-[#F2DA9B]">
                      {product.sillage}%
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#9FB5B1]">التفرّد</div>
                    <div className="mt-0.5 text-base font-bold text-[#F2DA9B]">
                      {product.uniqueness}%
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Details, Pyramid & Ordering Column */}
            <div className="space-y-6 p-6 lg:col-span-7 lg:p-8">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#9FB5B1]">
                  <span className="rounded-sm border border-[#335350] bg-[#335350]/25 px-2.5 py-0.5 text-[#CDE0DC]">
                    {SCENT_FAMILY_LABELS[product.scentFamily]}
                  </span>
                  <span className="rounded-sm border border-white/10 bg-white/5 px-2.5 py-0.5">
                    {GENDER_LABELS[product.gender]}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#D8B56C]">
                    <Star className="h-3.5 w-3.5 fill-current" />
                    {product.rating.toFixed(1)} ({productReviews.length || product.reviewCount} تقييم)
                  </span>
                </div>

                <h2 className="mt-3 font-editorial text-3xl font-bold text-[#F4ECE0] sm:text-4xl">
                  {product.nameAr}
                </h2>
                <p className="font-latin text-sm uppercase tracking-[0.22em] text-[#D8B56C]">
                  {product.nameEn}
                </p>

                <p className="mt-3 text-sm leading-7 text-[#CDE0DC]">{product.description}</p>
              </div>

              {/* Variants & Pricing */}
              <div className="rounded-md border border-[#D8B56C]/25 bg-[#0A1816]/85 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm font-medium text-[#F4ECE0]">اختر الحجم المناسب:</span>
                  {activeVariant && (
                    <span
                      className={`text-xs ${
                        activeVariant.stock > 5
                          ? 'text-emerald-400'
                          : activeVariant.stock > 0
                          ? 'text-amber-300'
                          : 'text-rose-400'
                      }`}
                    >
                      {activeVariant.stock > 5
                        ? 'متوفر للتوصيل الفوري'
                        : activeVariant.stock > 0
                        ? `بقي ${activeVariant.stock} عبوات فقط`
                        : 'نفدت الكمية مؤقتاً'}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  {product.variants.map((variant, idx) => (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantIdx(idx)}
                      className={`flex items-center gap-2 rounded-sm border px-4 py-2 text-sm transition-all ${
                        idx === selectedVariantIdx
                          ? 'border-[#D8B56C] bg-[#D8B56C]/15 text-[#F2DA9B]'
                          : 'border-white/15 bg-white/[0.03] text-[#9FB5B1] hover:border-white/30'
                      }`}
                    >
                      <span className="font-bold">{variant.label}</span>
                      <span className="text-xs opacity-85">
                        — {formatPrice(variant.price, currencySymbol)}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-white/10 pt-4">
                  <div>
                    <div className="text-2xl font-bold text-[#F2DA9B]">
                      {formatPrice((activeVariant?.price || 0) * quantity, currencySymbol)}
                    </div>
                    {activeVariant?.compareAtPrice &&
                      activeVariant.compareAtPrice > activeVariant.price && (
                        <div className="text-xs text-[#9FB5B1] line-through">
                          {formatPrice(activeVariant.compareAtPrice * quantity, currencySymbol)}
                        </div>
                      )}
                  </div>

                  {/* Quantity + CTA */}
                  <div className="flex flex-wrap items-center gap-2.5">
                    <div className="flex items-center rounded-sm border border-white/15 bg-black/30">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="تقليل الكمية"
                        className="px-3 py-2 text-[#F4ECE0] hover:text-[#F2DA9B]"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity((q) =>
                            Math.min(activeVariant?.stock || 10, q + 1)
                          )
                        }
                        aria-label="زيادة الكمية"
                        className="px-3 py-2 text-[#F4ECE0] hover:text-[#F2DA9B]"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={handleAdd}
                      className="btn-gold-luxury inline-flex items-center gap-2 rounded-sm px-6 py-2.5 text-sm font-bold disabled:opacity-50"
                    >
                      {addedFeedback ? (
                        <>
                          <Check className="h-4 w-4" />
                          <span>تمت الإضافة للسلة</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="h-4 w-4" />
                          <span>أضف إلى السلة</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(product.id)}
                      aria-label="المفضلة"
                      className={`flex h-10 w-10 items-center justify-center rounded-sm border transition-colors ${
                        isFavorite
                          ? 'border-rose-400/60 bg-rose-500/20 text-rose-300'
                          : 'border-white/15 bg-white/5 text-[#F4ECE0] hover:border-[#D8B56C]'
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                    </button>

                    <a
                      href={buildQuickWhatsAppUrl(
                        whatsappPrimary,
                        `مرحباً دار جودي للعطور، أرغب في الاستفسار أو حجز: ${product.nameAr} (${
                          activeVariant?.label || ''
                        }) — الكمية: ${quantity}`
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-10 items-center gap-1.5 rounded-sm border border-emerald-500/40 bg-emerald-600/20 px-3.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-600/35"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>اطلب واتساب</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Interactive Olfactory Pyramid */}
              <OlfactoryPyramid pyramid={product.pyramid} accentColor={product.accentColor} />

              {/* Product Reviews + Add Review */}
              <div className="space-y-4 rounded-md border border-white/10 bg-[#0A1816]/60 p-5">
                <div className="flex items-center justify-between">
                  <h4 className="font-editorial text-lg font-bold text-[#F4ECE0]">
                    تجارب العملاء مع {product.nameAr}
                  </h4>
                  <span className="text-xs text-[#9FB5B1]">
                    {productReviews.length} تقييم موثّق
                  </span>
                </div>

                {productReviews.length > 0 ? (
                  <div className="space-y-3">
                    {productReviews.slice(0, 4).map((rev) => (
                      <div
                        key={rev.id}
                        className="rounded-sm border border-white/10 bg-black/20 p-3.5"
                      >
                        <div className="flex items-center justify-between">
                          <div className="text-sm font-bold text-[#F4ECE0]">
                            {rev.authorName}{' '}
                            <span className="font-normal text-xs text-[#9FB5B1]">— {rev.city}</span>
                          </div>
                          <div className="flex items-center gap-0.5 text-[#D8B56C]">
                            {Array.from({ length: rev.rating }).map((_, i) => (
                              <Star key={i} className="h-3.5 w-3.5 fill-current" />
                            ))}
                          </div>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#CDE0DC]">
                          {rev.comment}
                        </p>
                        {rev.adminReply && (
                          <div className="mt-2 rounded-sm border-r-2 border-[#D8B56C] bg-[#335350]/20 px-3 py-1.5 text-xs text-[#F2DA9B]">
                            رد دار جودي: {rev.adminReply}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#9FB5B1]">
                    كن أول من يشارك تجربته مع هذا العطر الفريد.
                  </p>
                )}

                {/* Quick Review Form */}
                <form
                  onSubmit={handleReviewSubmit}
                  className="space-y-3 border-t border-white/10 pt-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#F2DA9B]">أضف تقييمك لهذا العطر</span>
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map((starVal) => (
                        <button
                          key={starVal}
                          type="button"
                          onClick={() => setRating(starVal)}
                          aria-label={`تقييم ${starVal} نجوم`}
                          className="text-[#D8B56C]"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              starVal <= rating ? 'fill-current' : 'opacity-30'
                            }`}
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      required
                      value={authorName}
                      onChange={(e) => setAuthorName(e.target.value)}
                      placeholder="اسمك الكريم"
                      className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-xs text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
                    />
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="المدينة (مثلاً: صنعاء، عدن، تعز...)"
                      className="rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-xs text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
                    />
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="شاركنا انطباعك عن الثبات والرائحة..."
                      className="flex-1 rounded-sm border border-white/15 bg-black/30 px-3 py-2 text-xs text-[#F4ECE0] placeholder:text-[#9FB5B1]/60 focus:border-[#D8B56C] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={submittingReview}
                      className="inline-flex items-center gap-1.5 rounded-sm border border-[#D8B56C]/50 bg-[#D8B56C]/15 px-4 py-2 text-xs font-bold text-[#F2DA9B] hover:bg-[#D8B56C]/25 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      <span>نشر</span>
                    </button>
                  </div>
                  {reviewSubmitted && (
                    <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>شكراً لمشاركتك! تم حفظ ونشر تقييمك بنجاح.</span>
                    </div>
                  )}
                </form>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
