import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Eye,
  Heart,
  Scale,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import type { Product, ProductVariant } from '../../shared/types';
import { formatPrice, GENDER_LABELS, SCENT_FAMILY_LABELS } from '../lib/utils';

interface TiltFlaconCardProps {
  product: Product;
  currencySymbol: string;
  isFavorite: boolean;
  isCompared: boolean;
  featuredLarge?: boolean;
  onToggleFavorite: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onInspect: (product: Product) => void;
  onAddToCart: (product: Product, variant: ProductVariant) => void;
}

export function TiltFlaconCard({
  product,
  currencySymbol,
  isFavorite,
  isCompared,
  featuredLarge = false,
  onToggleFavorite,
  onToggleCompare,
  onInspect,
  onAddToCart,
}: TiltFlaconCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(
    product.variants.length > 1 ? product.variants.length - 1 : 0
  );
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });

  const activeVariant = product.variants[selectedVariantIdx] || product.variants[0];
  const outOfStock = !activeVariant || activeVariant.stock <= 0;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 9,
      ry: (px - 0.5) * 9,
      gx: px * 100,
      gy: py * 100,
      hovering: true,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50, hovering: false });
  };

  return (
    <motion.article
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        transform: `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: tilt.hovering ? 'transform 110ms ease-out' : 'transform 450ms ease-out',
      }}
      className={`group relative flex flex-col overflow-hidden rounded-xl border border-[#D8B56C]/20 bg-gradient-to-b from-[#112422]/90 via-[#0B1917]/95 to-[#071110] sm:rounded-md ${
        featuredLarge ? 'lg:flex-row' : ''
      }`}
    >
      {/* Dynamic specular gold reflection following cursor (desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 hidden opacity-0 transition-opacity duration-300 group-hover:opacity-100 sm:block"
        style={{
          background: `radial-gradient(360px circle at ${tilt.gx}% ${tilt.gy}%, rgba(216,181,108,0.14), transparent 65%)`,
        }}
      />

      {/* Image Showcase Stage */}
      <div
        className={`relative overflow-hidden bg-[#060E0D] ${
          featuredLarge
            ? 'aspect-[3/3.4] sm:aspect-[4/4] lg:w-[46%] lg:aspect-auto'
            : 'aspect-[3/3.45] sm:aspect-[4/4.2]'
        }`}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-40 transition-opacity duration-500 group-hover:opacity-65"
          style={{
            background: `radial-gradient(circle at 50% 60%, ${product.accentColor}66 0%, transparent 72%)`,
          }}
        />
        <img
          src={product.image}
          alt={`${product.nameAr} - ${product.nameEn}`}
          loading="lazy"
          onClick={() => onInspect(product)}
          className="h-full w-full cursor-pointer object-cover transition-transform duration-700 ease-out group-hover:scale-105"
        />

        {/* Top badges — Minimal pill on mobile, full duo on sm+ */}
        <div className="absolute right-2 top-2 z-20 flex flex-wrap gap-1 sm:right-3 sm:top-3 sm:gap-1.5">
          {product.badge && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[#D8B56C]/45 bg-[#071110]/85 px-2 py-0.5 text-[9px] font-medium text-[#F2DA9B] backdrop-blur-md sm:rounded-sm sm:px-2.5 sm:py-1 sm:text-[11px]">
              <Sparkles className="hidden h-3 w-3 sm:inline" />
              {product.badge}
            </span>
          )}
          <span className="hidden rounded-sm border border-white/10 bg-[#071110]/75 px-2 py-1 text-[11px] text-[#9FB5B1] backdrop-blur-md sm:inline">
            {GENDER_LABELS[product.gender]}
          </span>
        </div>

        {/* Floating Quick Actions — Clean single Heart circle on mobile, full 3-stack on sm+ */}
        <div className="absolute left-2 top-2 z-20 flex flex-col gap-1.5 sm:left-3 sm:top-3 sm:gap-2">
          <button
            type="button"
            onClick={() => onToggleFavorite(product.id)}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            className={`flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur-md transition-colors sm:h-9 sm:w-9 sm:rounded-sm ${
              isFavorite
                ? 'border-rose-400/60 bg-rose-500/25 text-rose-300'
                : 'border-white/15 bg-[#071110]/75 text-[#F4ECE0]/85 hover:border-[#D8B56C]/50 hover:text-[#F2DA9B]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 sm:h-4 sm:w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => onToggleCompare(product.id)}
            aria-label={isCompared ? 'إزالة من المقارنة' : 'إضافة للمقارنة'}
            title="مقارنة العطر"
            className={`hidden h-9 w-9 items-center justify-center rounded-sm border backdrop-blur-md transition-colors sm:flex ${
              isCompared
                ? 'border-[#D8B56C] bg-[#D8B56C]/25 text-[#F2DA9B]'
                : 'border-white/15 bg-[#071110]/75 text-[#F4ECE0]/80 hover:border-[#D8B56C]/50 hover:text-[#F2DA9B]'
            }`}
          >
            <Scale className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onInspect(product)}
            aria-label="استكشف الهرم العطري والتفاصيل"
            title="الهرم العطري والتفاصيل"
            className="hidden h-9 w-9 items-center justify-center rounded-sm border border-white/15 bg-[#071110]/75 text-[#F4ECE0]/80 backdrop-blur-md transition-colors hover:border-[#D8B56C]/50 hover:text-[#F2DA9B] sm:flex"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>

        {/* Bottom rating badge on mobile image corner */}
        <div className="absolute bottom-2 right-2 z-20 inline-flex items-center gap-0.5 rounded-full bg-[#071110]/75 px-2 py-0.5 text-[10px] text-[#F2DA9B] backdrop-blur-md sm:hidden">
          <Star className="h-2.5 w-2.5 fill-current" />
          <span>{product.rating.toFixed(1)}</span>
        </div>

        {/* Bottom gradient veil */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-[#0B1917] via-[#0B1917]/40 to-transparent sm:h-20" />
      </div>

      {/* Product Body */}
      <div className={`relative z-10 flex flex-1 flex-col justify-between p-3 sm:p-5 ${featuredLarge ? 'lg:p-7' : ''}`}>
        <div>
          <div className="mb-1.5 hidden items-center justify-between gap-2 text-xs text-[#9FB5B1] sm:flex">
            <span>{SCENT_FAMILY_LABELS[product.scentFamily]}</span>
            <span className="inline-flex items-center gap-1 text-[#D8B56C]">
              <Star className="h-3.5 w-3.5 fill-current" />
              <span>{product.rating.toFixed(1)}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onInspect(product)}
            className="block w-full text-right transition-colors hover:text-[#F2DA9B]"
          >
            <h3
              className={`truncate font-editorial font-bold text-[#F4ECE0] ${
                featuredLarge ? 'text-lg sm:text-2xl lg:text-3xl' : 'text-[15px] sm:text-xl'
              }`}
            >
              {product.nameAr}
            </h3>
            <p className="font-latin truncate text-[10px] uppercase tracking-[0.14em] text-[#D8B56C]/85 sm:text-xs sm:tracking-[0.18em]">
              {product.nameEn}
            </p>
          </button>

          <p className="mt-2 hidden line-clamp-2 text-sm leading-relaxed text-[#9FB5B1] sm:block">
            {product.tagline}
          </p>

          {/* Top notes preview (sm+) */}
          <div className="mt-3 hidden flex-wrap gap-1.5 sm:flex">
            {product.pyramid.top.slice(0, 3).map((note) => (
              <span
                key={note}
                className="rounded-sm border border-[#335350]/60 bg-[#335350]/20 px-2 py-0.5 text-[11px] text-[#CDE0DC]"
              >
                {note}
              </span>
            ))}
          </div>

          {/* Longevity + Sillage thin luxury gauge (sm+) */}
          <div className="mt-4 hidden grid-cols-2 gap-3 text-[11px] text-[#9FB5B1] sm:grid">
            <div>
              <div className="mb-1 flex justify-between">
                <span>الثبات</span>
                <span className="text-[#D8B56C]">{product.longevity}%</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#F2DA9B] to-[#335350]"
                  style={{ width: `${product.longevity}%` }}
                />
              </div>
            </div>
            <div>
              <div className="mb-1 flex justify-between">
                <span>الفوحان</span>
                <span className="text-[#D8B56C]">{product.sillage}%</span>
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-l from-[#F2DA9B] to-[#335350]"
                  style={{ width: `${product.sillage}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Variants & Add to Cart Footer */}
        <div className="mt-2.5 border-t border-white/10 pt-2.5 sm:mt-5 sm:pt-4">
          {product.variants.length > 0 && (
            <div className="mb-2 flex flex-wrap items-center gap-1 sm:mb-3 sm:gap-1.5">
              {product.variants.map((variant, idx) => {
                const isSelected = idx === selectedVariantIdx;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    onClick={() => setSelectedVariantIdx(idx)}
                    className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition-all sm:rounded-sm sm:px-2.5 sm:py-1 sm:text-xs ${
                      isSelected
                        ? 'border-[#D8B56C] bg-[#D8B56C]/15 text-[#F2DA9B]'
                        : 'border-white/15 bg-white/[0.03] text-[#9FB5B1] hover:border-white/30 hover:text-[#F4ECE0]'
                    }`}
                  >
                    {variant.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <div>
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="text-sm font-bold text-[#F2DA9B] sm:text-lg">
                  {formatPrice(activeVariant?.price || 0, currencySymbol)}
                </span>
                {activeVariant?.compareAtPrice && activeVariant.compareAtPrice > activeVariant.price && (
                  <span className="text-[10px] text-[#9FB5B1]/70 line-through sm:text-xs">
                    {formatPrice(activeVariant.compareAtPrice, currencySymbol)}
                  </span>
                )}
              </div>
              <span className="hidden text-[11px] text-[#9FB5B1] sm:block">
                {outOfStock ? 'نفدت الكمية مؤقتاً' : product.concentration}
              </span>
            </div>

            <button
              type="button"
              disabled={outOfStock}
              onClick={() => activeVariant && onAddToCart(product, activeVariant)}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold transition-all sm:w-auto sm:gap-2 sm:rounded-sm sm:px-4 sm:py-2.5 sm:text-sm ${
                outOfStock
                  ? 'cursor-not-allowed border border-white/10 bg-white/5 text-white/40'
                  : 'btn-gold-luxury active:scale-[0.97]'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>{outOfStock ? 'نفدت' : 'أضف للسلة'}</span>
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
