import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Compass,
  Eye,
  RotateCcw,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import type { GenderTarget, Product, ProductVariant, ScentFamily } from '../../shared/types';
import { formatPrice, SCENT_FAMILY_LABELS } from '../lib/utils';

interface ScentSommelierProps {
  products: Product[];
  currencySymbol: string;
  onInspect: (product: Product) => void;
  onAddToCart: (product: Product, variant: ProductVariant) => void;
}

interface QuizAnswers {
  occasion: 'occasions' | 'daily' | 'evening' | 'morning' | null;
  family: ScentFamily | null;
  gender: GenderTarget | 'any' | null;
  intensity: 'subtle' | 'balanced' | 'bold' | null;
}

const QUESTIONS = [
  {
    key: 'occasion' as const,
    title: 'ما هي الأجواء التي تبحث عن عطرها اليوم؟',
    options: [
      { value: 'occasions', label: 'مناسبات فاخرة وسهرات', desc: 'حضور ملكي يلفت الأنظار منذ اللحظة الأولى' },
      { value: 'daily', label: 'أناقة يومية متجددة', desc: 'رائحة راقية ومريحة ترافقك طوال اليوم' },
      { value: 'evening', label: 'أمسيات دافئة ولقاءات خاصة', desc: 'عمق عنبري وشرقي دافئ لا يُنسى' },
      { value: 'morning', label: 'إشراقة صباحية ونظافة', desc: 'نفحات مسك وزهور ناعمة ومنعشة' },
    ],
  },
  {
    key: 'family' as const,
    title: 'أي النوتات العطرية أقرب لذائقتك؟',
    options: [
      { value: 'oriental', label: 'الشرقي الفاخر والزعفران', desc: 'فخامة الأصالة بلمسة عصرية متوازنة' },
      { value: 'floral', label: 'الزهور والورد والياسمين', desc: 'رقة أنثوية آسرة وعذوبة مخملية' },
      { value: 'woody', label: 'العود والأخشاب والعنبر', desc: 'قوة وثبات مهيب ودفء فاخر' },
      { value: 'bakhoor', label: 'البخور والمسك النقي', desc: 'عبير المجالس العربية والسكينة الراقية' },
    ],
  },
  {
    key: 'gender' as const,
    title: 'لمن تختار هذا العطر؟',
    options: [
      { value: 'women', label: 'طابع نسائي أنيق', desc: 'عطور ناعمة، جذابة، وأنثوية راقية' },
      { value: 'men', label: 'طابع رجالي فخم', desc: 'حضور قوي، أخشاب وعود وتوابل دافئة' },
      { value: 'unisex', label: 'للجنسين (Unisex)', desc: 'توازن فني رفيع يليق بالجميع' },
      { value: 'any', label: 'فاجئني بأفضل ترشيح', desc: 'حسب التوافق العطري الأعلى فقط' },
    ],
  },
  {
    key: 'intensity' as const,
    title: 'ما مستوى الفوحان والثبات الذي تفضله؟',
    options: [
      { value: 'bold', label: 'فوحان ملكي وثبات خارق', desc: 'تركيز عالٍ يملأ المكان ويدوم لأيام' },
      { value: 'balanced', label: 'متوازن وأنيق', desc: 'هالة عطرية واضحة دون إثقال' },
      { value: 'subtle', label: 'هادئ وحميمي ناعم', desc: 'لمسة راقية قريبة ومنعشة' },
    ],
  },
];

export function ScentSommelier({
  products,
  currencySymbol,
  onInspect,
  onAddToCart,
}: ScentSommelierProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({
    occasion: null,
    family: null,
    gender: null,
    intensity: null,
  });
  const [showResults, setShowResults] = useState(false);

  const recommendations = useMemo(() => {
    if (!showResults) return [];
    return products
      .map((product) => {
        let score = 58; // Base brand harmony score

        if (answers.occasion && product.bestTime.includes(answers.occasion)) {
          score += 14;
        }
        if (answers.family) {
          if (product.scentFamily === answers.family) {
            score += 16;
          } else if (
            (answers.family === 'woody' && (product.scentFamily === 'oriental' || product.scentFamily === 'amber')) ||
            (answers.family === 'bakhoor' && product.scentFamily === 'musk')
          ) {
            score += 10;
          }
        }
        if (answers.gender && answers.gender !== 'any') {
          if (product.gender === answers.gender) score += 10;
          else if (product.gender === 'unisex') score += 6;
          else score -= 8;
        } else {
          score += 6;
        }
        if (answers.intensity === 'bold' && product.sillage >= 88) score += 8;
        if (answers.intensity === 'balanced' && product.sillage >= 75 && product.sillage <= 92) score += 8;
        if (answers.intensity === 'subtle' && product.sillage <= 86) score += 8;

        return {
          product,
          match: Math.min(99, Math.max(64, score)),
        };
      })
      .sort((a, b) => b.match - a.match)
      .slice(0, 3);
  }, [answers, products, showResults]);

  const currentQuestion = QUESTIONS[step];

  const handleSelect = (value: string) => {
    const nextAnswers = { ...answers, [currentQuestion.key]: value };
    setAnswers(nextAnswers);
    if (step < QUESTIONS.length - 1) {
      setStep((s) => s + 1);
    } else {
      setShowResults(true);
    }
  };

  const resetQuiz = () => {
    setAnswers({ occasion: null, family: null, gender: null, intensity: null });
    setStep(0);
    setShowResults(false);
  };

  return (
    <section
      id="sommelier"
      className="relative overflow-hidden border-y border-[#D8B56C]/15 bg-gradient-to-b from-[#0A1816] via-[#0E211F] to-[#071110] py-20"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 text-xs text-[#D8B56C]">
              <Compass className="h-4 w-4" />
              <span>تجربة تفاعلية لاختيار بصمتك العطرية</span>
            </div>
            <h2 className="font-editorial text-3xl font-bold text-[#F4ECE0] sm:text-4xl">
              مستشار جودي للعطور
            </h2>
            <p className="mt-2 max-w-xl text-sm text-[#9FB5B1]">
              أجب عن أربع أسئلة سريعة ليحلل نظام جودي تفضيلاتك ويرشّح لك العطور الأقرب لذائقتك من
              تشكيلتنا الفعلية.
            </p>
          </div>

          {!showResults && (
            <div className="flex items-center gap-2">
              {QUESTIONS.map((q, idx) => (
                <button
                  key={q.key}
                  type="button"
                  onClick={() => idx <= step && setStep(idx)}
                  aria-label={`السؤال ${idx + 1}`}
                  className={`h-2 rounded-full transition-all ${
                    idx === step
                      ? 'w-10 bg-[#D8B56C]'
                      : idx < step
                      ? 'w-4 bg-[#335350]'
                      : 'w-4 bg-white/15'
                  }`}
                />
              ))}
            </div>
          )}
        </div>

        <AnimatePresence mode="wait">
          {!showResults ? (
            <motion.div
              key={currentQuestion.key}
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 16 }}
              transition={{ duration: 0.25 }}
              className="rounded-md border border-[#D8B56C]/25 bg-[#071110]/70 p-6 backdrop-blur-md sm:p-8"
            >
              <div className="mb-6 flex items-center justify-between">
                <h3 className="font-editorial text-2xl font-bold text-[#F4ECE0]">
                  {currentQuestion.title}
                </h3>
                <span className="text-xs text-[#D8B56C]">
                  {step + 1} / {QUESTIONS.length}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {currentQuestion.options.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleSelect(opt.value)}
                    className="group flex flex-col items-start rounded-sm border border-white/12 bg-[#0E1F1D]/80 p-5 text-right transition-all hover:border-[#D8B56C] hover:bg-[#335350]/30"
                  >
                    <span className="text-base font-bold text-[#F4ECE0] transition-colors group-hover:text-[#F2DA9B]">
                      {opt.label}
                    </span>
                    <span className="mt-1.5 text-xs leading-relaxed text-[#9FB5B1]">
                      {opt.desc}
                    </span>
                  </button>
                ))}
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="results"
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-[#D8B56C]/30 bg-[#335350]/20 px-5 py-3.5">
                <div className="flex items-center gap-2 text-sm text-[#F2DA9B]">
                  <Sparkles className="h-4 w-4" />
                  <span>إليك أفضل 3 ترشيحات متوافقة مع ذائقتك العطرية من دار جودي:</span>
                </div>
                <button
                  type="button"
                  onClick={resetQuiz}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#CDE0DC] hover:text-[#F2DA9B]"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>إعادة الاختبار</span>
                </button>
              </div>

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {recommendations.map(({ product, match }, idx) => {
                  const defaultVariant =
                    product.variants[product.variants.length - 1] || product.variants[0];
                  return (
                    <div
                      key={product.id}
                      className={`relative flex flex-col overflow-hidden rounded-md border bg-[#0A1816]/90 ${
                        idx === 0
                          ? 'border-[#D8B56C] shadow-[0_0_32px_-12px_rgba(216,181,108,0.45)]'
                          : 'border-white/15'
                      }`}
                    >
                      <div className="relative h-52 overflow-hidden bg-[#060E0D]">
                        <img
                          src={product.image}
                          alt={product.nameAr}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute right-3 top-3 rounded-sm border border-[#D8B56C]/50 bg-[#071110]/90 px-2.5 py-1 text-xs font-bold text-[#F2DA9B]">
                          توافق {match}%
                        </div>
                        {idx === 0 && (
                          <div className="absolute left-3 top-3 rounded-sm bg-[#D8B56C] px-2.5 py-1 text-[11px] font-bold text-[#071110]">
                            الترشيح الأول لك
                          </div>
                        )}
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="text-[11px] text-[#9FB5B1]">
                            {SCENT_FAMILY_LABELS[product.scentFamily]}
                          </div>
                          <h4 className="mt-1 font-editorial text-xl font-bold text-[#F4ECE0]">
                            {product.nameAr}
                          </h4>
                          <p className="font-latin text-xs uppercase text-[#D8B56C]">
                            {product.nameEn}
                          </p>
                          <p className="mt-2 line-clamp-2 text-xs text-[#9FB5B1]">
                            {product.tagline}
                          </p>
                        </div>

                        <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5">
                          <span className="text-base font-bold text-[#F2DA9B]">
                            {formatPrice(defaultVariant?.price || 0, currencySymbol)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onInspect(product)}
                              className="rounded-sm border border-white/15 px-2.5 py-2 text-xs text-[#F4ECE0] hover:border-[#D8B56C]"
                              aria-label="معاينة التفاصيل"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => defaultVariant && onAddToCart(product, defaultVariant)}
                              className="btn-gold-luxury inline-flex items-center gap-1.5 rounded-sm px-3.5 py-2 text-xs font-bold"
                            >
                              <ShoppingBag className="h-3.5 w-3.5" />
                              <span>أضف للسلة</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
