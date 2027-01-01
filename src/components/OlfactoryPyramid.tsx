import { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Droplets, Flame, Flower2 } from 'lucide-react';
import type { OlfactoryPyramid as PyramidType } from '../../shared/types';

interface OlfactoryPyramidProps {
  pyramid: PyramidType;
  accentColor?: string;
}

const TIERS = [
  {
    key: 'top' as const,
    title: 'الافتتاحية العطرية',
    subtitle: 'Top Notes — الانطباع الأول',
    duration: 'أول 15 إلى 30 دقيقة',
    widthClass: 'w-[62%]',
    icon: Droplets,
    description: 'النوتات المنعشة الأولى التي تأسر الحواس فور الرشّة الأولى.',
  },
  {
    key: 'heart' as const,
    title: 'قلب العطر',
    subtitle: 'Heart Notes — روح التكوين',
    duration: 'من ساعة إلى 4 ساعات',
    widthClass: 'w-[82%]',
    icon: Flower2,
    description: 'جوهر العطر وهويته الحقيقية التي تمنحه شخصيته المتفردة.',
  },
  {
    key: 'base' as const,
    title: 'القاعدة العطرية',
    subtitle: 'Base Notes — الثبات والأثر الخالد',
    duration: 'يدوم 12 ساعة وأكثر',
    widthClass: 'w-full',
    icon: Flame,
    description: 'النفحات العميقة الدافئة التي تلتصق بالملابس وتترك أثراً لا يُنسى.',
  },
];

export function OlfactoryPyramid({ pyramid, accentColor = '#D8B56C' }: OlfactoryPyramidProps) {
  const [activeTier, setActiveTier] = useState<'top' | 'heart' | 'base'>('heart');
  const currentMeta = TIERS.find((t) => t.key === activeTier) || TIERS[1];

  return (
    <div className="rounded-md border border-[#D8B56C]/20 bg-[#0A1816]/80 p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h4 className="font-editorial text-lg font-bold text-[#F4ECE0]">الهرم العطري التفاعلي</h4>
          <p className="text-xs text-[#9FB5B1]">اضغط على كل طبقة لاستكشاف تدرّج النوتات عبر الوقت</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-sm border border-[#D8B56C]/25 bg-[#D8B56C]/10 px-2.5 py-1 text-xs text-[#F2DA9B]">
          <Clock className="h-3.5 w-3.5" />
          {currentMeta.duration}
        </span>
      </div>

      {/* Interactive Pyramid Layers */}
      <div className="flex flex-col items-center gap-2.5 py-2">
        {TIERS.map((tier) => {
          const Icon = tier.icon;
          const isSelected = activeTier === tier.key;
          const notes = pyramid[tier.key] || [];
          return (
            <motion.button
              key={tier.key}
              type="button"
              onClick={() => setActiveTier(tier.key)}
              onMouseEnter={() => setActiveTier(tier.key)}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.99 }}
              className={`${tier.widthClass} relative overflow-hidden rounded-sm border px-4 py-3 text-right transition-all ${
                isSelected
                  ? 'border-[#D8B56C] bg-gradient-to-l from-[#335350]/65 via-[#17302D]/85 to-[#0D1E1C] shadow-[0_0_24px_-8px_rgba(216,181,108,0.45)]'
                  : 'border-white/10 bg-white/[0.03] hover:border-[#D8B56C]/40'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Icon
                    className={`h-4 w-4 ${isSelected ? 'text-[#F2DA9B]' : 'text-[#9FB5B1]'}`}
                  />
                  <span className="text-sm font-bold text-[#F4ECE0]">{tier.title}</span>
                </div>
                <span className="font-latin text-[11px] text-[#9FB5B1]">{tier.subtitle}</span>
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {notes.map((n) => (
                  <span
                    key={n}
                    style={
                      isSelected
                        ? { borderColor: `${accentColor}66`, backgroundColor: `${accentColor}1E` }
                        : undefined
                    }
                    className={`rounded-sm border px-2 py-0.5 text-xs ${
                      isSelected
                        ? 'text-[#F4ECE0]'
                        : 'border-white/10 bg-black/25 text-[#9FB5B1]'
                    }`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Selected Layer Explanation */}
      <motion.div
        key={activeTier}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="mt-3 rounded-sm border border-white/10 bg-black/25 px-3.5 py-2.5 text-xs leading-relaxed text-[#CDE0DC]"
      >
        <strong className="ml-1.5 text-[#F2DA9B]">{currentMeta.title}:</strong>
        {currentMeta.description}
      </motion.div>
    </div>
  );
}
