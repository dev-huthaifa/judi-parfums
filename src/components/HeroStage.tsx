import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  Eye,
  Gift,
  ShoppingBag,
  Sparkles,
  Wind,
} from 'lucide-react';
import type { Product, ProductVariant, StoreSettings } from '../../shared/types';
import { formatPrice } from '../lib/utils';
import { assetUrl } from '../lib/assets';
import { playPerfumeSpraySound } from '../lib/sound';
import { AtmosphereCanvas } from './AtmosphereCanvas';
import { SprayBurstOverlay } from './SprayBurstOverlay';

interface HeroStageProps {
  settings: Omit<StoreSettings, 'adminPassword' | 'adminUsername'>;
  featuredProducts: Product[];
  onInspect: (product: Product) => void;
  onAddToCart: (product: Product, variant: ProductVariant) => void;
}

export function HeroStage({
  settings,
  featuredProducts,
  onInspect,
  onAddToCart,
}: HeroStageProps) {
  const showcaseList = featuredProducts.slice(0, 4);
  const initialIndex = Math.max(
    0,
    showcaseList.findIndex((p) => p.id === settings.heroFeaturedProductId)
  );
  const [activeIdx, setActiveIdx] = useState(initialIndex);
  const [sprayKey, setSprayKey] = useState(0);

  const spotlight = showcaseList[activeIdx] || showcaseList[0];
  const defaultVariant = spotlight
    ? spotlight.variants[spotlight.variants.length - 1] || spotlight.variants[0]
    : null;

  const triggerSpray = () => {
    setSprayKey((k) => k + 1);
    playPerfumeSpraySound(false);
  };

  return (
    <section className="relative overflow-hidden pt-3 pb-8 sm:pt-6 sm:pb-12 lg:flex lg:min-h-[calc(100dvh-116px)] lg:items-center lg:pt-8 lg:pb-12">
      {/* Real-time interactive golden mist & emerald light atmosphere */}
      <AtmosphereCanvas />

      {/* Subtle architectural vertical gold hairlines (desktop) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-[8%] hidden w-px bg-gradient-to-b from-transparent via-[#D8B56C]/15 to-transparent xl:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-[8%] hidden w-px bg-gradient-to-b from-transparent via-[#D8B56C]/15 to-transparent xl:block"
      />

      {/* ==================== ULTRA-ELEGANT MOBILE APP HERO (< lg) ==================== */}
      {spotlight && (
        <div className="relative z-10 mx-auto w-full max-w-xl px-3.5 sm:px-6 lg:hidden">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-2xl border border-[#D8B56C]/30 bg-[#081513] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]"
          >
            {/* Dynamic aura behind active flacon */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-45 blur-2xl transition-colors duration-700"
              style={{
                background: `radial-gradient(circle at 50% 35%, ${spotlight.accentColor}99 0%, transparent 65%)`,
              }}
            />

            {/* Full-bleed Editorial Flacon Image Stage */}
            <div className="relative h-[52dvh] min-h-[340px] max-h-[455px] w-full overflow-hidden bg-[#060E0D]">
              <SprayBurstOverlay triggerKey={sprayKey} accentColor={spotlight.accentColor} />

              <AnimatePresence mode="wait">
                <motion.img
                  key={spotlight.id}
                  src={spotlight.image}
                  alt={spotlight.nameAr}
                  initial={{ opacity: 0, scale: 1.05 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.98 }}
                  transition={{ duration: 0.45 }}
                  onClick={() => onInspect(spotlight)}
                  className="h-full w-full cursor-pointer object-cover"
                />
              </AnimatePresence>

              {/* Soft Top & Bottom Cinema Vignettes */}
              <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#071110]/80 to-transparent" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#081513] via-[#081513]/85 to-transparent" />

              {/* Floating Top Bar Inside Flacon Stage */}
              <div className="absolute inset-x-3.5 top-3.5 z-20 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#D8B56C]/35 bg-[#071110]/70 px-3 py-1 text-[10px] font-medium text-[#F2DA9B] backdrop-blur-md">
                  <Sparkles className="h-3 w-3" />
                  <span>{spotlight.concentration}</span>
                </span>

                <button
                  type="button"
                  onClick={triggerSpray}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#D8B56C]/50 bg-[#071110]/75 px-3 py-1.5 text-[11px] font-medium text-[#F2DA9B] backdrop-blur-md transition-transform active:scale-95"
                >
                  <Wind className="h-3.5 w-3.5" />
                  <span>رشّة تفاعلية</span>
                </button>
              </div>

              {/* Overlaid Editorial Title + Price at Bottom of Photo */}
              <div className="absolute inset-x-4 bottom-3.5 z-20">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="font-latin text-[10px] uppercase tracking-[0.26em] text-[#D8B56C]">
                      {spotlight.nameEn}
                    </div>
                    <h1 className="font-editorial text-3xl font-bold leading-tight text-[#F4ECE0]">
                      {spotlight.nameAr}
                    </h1>
                    <p className="mt-1 line-clamp-1 text-xs text-[#CDE0DC]/90">
                      {[...spotlight.pyramid.top.slice(0, 2), spotlight.pyramid.base[0]].join(' • ')}
                    </p>
                  </div>
                  <div className="shrink-0 rounded-xl border border-[#D8B56C]/35 bg-[#071110]/80 px-3 py-1.5 text-left backdrop-blur-md">
                    <div className="text-base font-bold text-[#F2DA9B]">
                      {formatPrice(defaultVariant?.price || 0, settings.currencySymbol)}
                    </div>
                    <div className="text-[10px] text-[#9FB5B1]">{defaultVariant?.label}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Controls & Signature Switcher inside Card */}
            <div className="relative z-20 space-y-3.5 bg-[#081513] p-4 pt-3">
              {/* Signature Swatch Switcher Pills */}
              {showcaseList.length > 1 && (
                <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-0.5">
                  {showcaseList.map((item, idx) => {
                    const active = idx === activeIdx;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setActiveIdx(idx);
                          setSprayKey(0);
                        }}
                        className={`flex shrink-0 items-center gap-2 rounded-full border px-2 py-1 pl-3 text-[11px] transition-all ${
                          active
                            ? 'border-[#D8B56C] bg-[#D8B56C]/15 font-bold text-[#F2DA9B]'
                            : 'border-white/12 bg-white/[0.03] text-[#9FB5B1]'
                        }`}
                      >
                        <img
                          src={item.image}
                          alt={item.nameAr}
                          className="h-6 w-6 rounded-full object-cover"
                        />
                        <span>{item.nameAr}</span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Primary Dual Actions */}
              <div className="grid grid-cols-12 gap-2">
                <button
                  type="button"
                  onClick={() => defaultVariant && onAddToCart(spotlight, defaultVariant)}
                  className="btn-gold-luxury col-span-7 inline-flex items-center justify-center gap-2 rounded-xl py-3 text-xs font-bold"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>أضف للسلة الآن</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspect(spotlight)}
                  className="col-span-5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#D8B56C]/35 bg-[#122624]/80 py-3 text-xs font-medium text-[#F4ECE0] active:scale-[0.98]"
                >
                  <Eye className="h-4 w-4 text-[#D8B56C]" />
                  <span>الهرم العطري</span>
                </button>
              </div>
            </div>
          </motion.div>

          {/* Refined Poetic Slogan + Quick Discovery Pills Below Stage */}
          <div className="mt-4 flex items-center justify-between gap-2 px-1">
            <p className="font-editorial text-base font-bold text-[#F4ECE0]">
              {settings.heroTitleAr}
            </p>
            <a
              href="#collection"
              className="shrink-0 text-xs font-bold text-[#D8B56C] underline-offset-4 hover:underline"
            >
              كل الأصناف
            </a>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <a
              href="#sommelier"
              className="flex items-center gap-2.5 rounded-xl border border-[#D8B56C]/25 bg-[#0D1E1C]/85 px-3.5 py-3 transition-colors active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#335350]/50 text-[#F2DA9B]">
                <Compass className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-[#F4ECE0]">مستشار العطور</div>
                <div className="truncate text-[10px] text-[#9FB5B1]">اكتشف عطرك بـ 4 أسئلة</div>
              </div>
            </a>

            <a
              href="#gift-atelier"
              className="flex items-center gap-2.5 rounded-xl border border-[#D8B56C]/25 bg-[#0D1E1C]/85 px-3.5 py-3 transition-colors active:scale-[0.98]"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#335350]/50 text-[#F2DA9B]">
                <Gift className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-[#F4ECE0]">صمّم هديتك</div>
                <div className="truncate text-[10px] text-[#9FB5B1]">تغليف وبطاقة إهداء</div>
              </div>
            </a>
          </div>
        </div>
      )}

      {/* ==================== DESKTOP ASYMMETRIC EDITORIAL HERO (lg+) ==================== */}
      <div className="relative z-10 mx-auto hidden w-full max-w-7xl grid-cols-12 items-center gap-12 px-8 lg:grid">
        {/* Editorial Narrative Column (RTL Primary) */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          className="col-span-7 space-y-5"
        >
          <div className="inline-flex items-center gap-3 rounded-sm border border-[#D8B56C]/30 bg-[#335350]/25 px-3.5 py-1.5 backdrop-blur-md">
            <img
              src={assetUrl('/brand/logo-gold.png')}
              alt="شعار دار جودي"
              className="h-6 w-auto object-contain"
            />
            <span className="h-3.5 w-px bg-[#D8B56C]/35" />
            <span className="text-xs font-medium text-[#F2DA9B]">
              {settings.sloganAr} • Extrait de Parfum
            </span>
          </div>

          <h1 className="fluid-hero-title font-editorial font-bold text-[#F4ECE0]">
            {settings.heroTitleAr}
          </h1>

          <p className="max-w-xl text-lg leading-8 text-[#B5C9C5]">
            {settings.heroSubtitleAr}
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-1">
            <a
              href="#collection"
              className="btn-gold-luxury inline-flex items-center gap-2.5 rounded-sm px-7 py-3.5 text-sm font-bold"
            >
              <Sparkles className="h-4 w-4" />
              <span>اكتشف مجموعة جودي</span>
            </a>

            <a
              href="#sommelier"
              className="inline-flex items-center gap-2 rounded-sm border border-[#D8B56C]/40 bg-[#0E201E]/80 px-6 py-3.5 text-sm font-medium text-[#F4ECE0] backdrop-blur-md transition-colors hover:border-[#D8B56C] hover:bg-[#335350]/40"
            >
              <Compass className="h-4 w-4 text-[#D8B56C]" />
              <span>اختر عطرك مع المستشار</span>
            </a>

            <a
              href="#gift-atelier"
              className="inline-flex items-center gap-2 rounded-sm border border-white/15 bg-white/[0.03] px-5 py-3.5 text-sm text-[#CDE0DC] transition-colors hover:border-[#D8B56C]/50 hover:text-[#F2DA9B]"
            >
              <Gift className="h-4 w-4 text-[#D8B56C]" />
              <span>صمّم هديتك</span>
            </a>
          </div>

          <div className="grid max-w-xl grid-cols-3 gap-4 border-t border-white/10 pt-6">
            <div>
              <div className="font-editorial text-xl font-bold text-[#F2DA9B]">Extrait</div>
              <div className="mt-0.5 text-xs text-[#9FB5B1]">تركيز عالٍ وثبات يدوم</div>
            </div>
            <div className="border-x border-white/10 px-4">
              <div className="font-editorial text-xl font-bold text-[#F2DA9B]">30 / 50 مل</div>
              <div className="mt-0.5 text-xs text-[#9FB5B1]">أحجام فاخرة بتغليف ملكي</div>
            </div>
            <div>
              <div className="font-editorial text-xl font-bold text-[#F2DA9B]">توصيل سريع</div>
              <div className="mt-0.5 text-xs text-[#9FB5B1]">ومتاح لجميع المحافظات</div>
            </div>
          </div>
        </motion.div>

        {/* Interactive Flacon Pedestal Column */}
        {spotlight && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.12 }}
            className="relative col-span-5"
          >
            <div className="relative overflow-hidden rounded-md border border-[#D8B56C]/30 bg-gradient-to-b from-[#132926]/85 via-[#0A1816]/90 to-[#071110] p-5 shadow-[0_32px_80px_-24px_rgba(0,0,0,0.9)]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 opacity-45 blur-3xl transition-colors duration-700"
                style={{
                  background: `radial-gradient(circle at 50% 42%, ${spotlight.accentColor}99 0%, transparent 65%)`,
                }}
              />

              <div className="relative z-20 mb-3 flex items-center justify-between">
                <div>
                  <span className="font-latin text-xs uppercase tracking-[0.24em] text-[#D8B56C]">
                    {spotlight.nameEn}
                  </span>
                  <h2 className="font-editorial text-2xl font-bold text-[#F4ECE0]">
                    {spotlight.nameAr}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={triggerSpray}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-[#D8B56C]/50 bg-[#071110]/85 px-3 py-1.5 text-xs font-medium text-[#F2DA9B] backdrop-blur-md transition-all hover:bg-[#335350]/70 active:scale-95"
                >
                  <Wind className="h-3.5 w-3.5" />
                  <span>رشّة تفاعلية</span>
                </button>
              </div>

              <div className="relative h-[360px] overflow-hidden rounded-sm bg-[#060E0D]">
                <SprayBurstOverlay triggerKey={sprayKey} accentColor={spotlight.accentColor} />
                <AnimatePresence mode="wait">
                  <motion.img
                    key={spotlight.id}
                    src={spotlight.image}
                    alt={spotlight.nameAr}
                    initial={{ opacity: 0, scale: 1.04 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.97 }}
                    transition={{ duration: 0.45 }}
                    onClick={() => onInspect(spotlight)}
                    className="h-full w-full cursor-pointer object-cover"
                  />
                </AnimatePresence>

                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#071110] via-[#071110]/80 to-transparent p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#9FB5B1]">أبرز النوتات العطرية</div>
                      <div className="mt-0.5 text-xs font-medium text-[#F4ECE0]">
                        {[...spotlight.pyramid.top.slice(0, 2), spotlight.pyramid.base[0]].join(' • ')}
                      </div>
                    </div>
                    <div className="text-left">
                      <div className="text-lg font-bold text-[#F2DA9B]">
                        {formatPrice(defaultVariant?.price || 0, settings.currencySymbol)}
                      </div>
                      <div className="text-[10px] text-[#9FB5B1]">{defaultVariant?.label}</div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative z-20 mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => defaultVariant && onAddToCart(spotlight, defaultVariant)}
                  className="btn-gold-luxury flex flex-1 items-center justify-center gap-2 rounded-sm py-2.5 text-xs font-bold"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>أضف {spotlight.nameAr} للسلة</span>
                </button>
                <button
                  type="button"
                  onClick={() => onInspect(spotlight)}
                  className="inline-flex items-center gap-1.5 rounded-sm border border-white/15 bg-white/[0.04] px-3.5 py-2.5 text-xs text-[#F4ECE0] hover:border-[#D8B56C]"
                >
                  <Eye className="h-4 w-4 text-[#D8B56C]" />
                  <span>الهرم العطري</span>
                </button>
              </div>

              {showcaseList.length > 1 && (
                <div className="relative z-20 mt-4 grid grid-cols-4 gap-2 border-t border-white/10 pt-3.5">
                  {showcaseList.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveIdx(idx);
                        setSprayKey(0);
                      }}
                      className={`group overflow-hidden rounded-sm border p-1 text-center transition-all ${
                        idx === activeIdx
                          ? 'border-[#D8B56C] bg-[#D8B56C]/15'
                          : 'border-white/10 bg-white/[0.02] opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={item.image}
                        alt={item.nameAr}
                        className="h-11 w-full rounded-[2px] object-cover"
                      />
                      <span className="mt-1 block truncate text-[10px] font-medium text-[#F4ECE0]">
                        {item.nameAr}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
