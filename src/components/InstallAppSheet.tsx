import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  ShieldAlert,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import type { PWAInstallState } from '../hooks/usePWAInstall';
import { assetUrl } from '../lib/assets';

interface InstallAppSheetProps {
  isOpen: boolean;
  pwa: PWAInstallState;
  onClose: () => void;
  onInstalledToast: (msg: string) => void;
}

export function InstallAppSheet({
  isOpen,
  pwa,
  onClose,
  onInstalledToast,
}: InstallAppSheetProps) {
  const [installing, setInstalling] = useState(false);

  const handleNativeClick = async () => {
    setInstalling(true);
    try {
      const result = await pwa.triggerNativeInstall();
      if (result === 'accepted') {
        onInstalledToast('تم تثبيت تطبيق جودي للعطور على جهازك بنجاح!');
        onClose();
      }
    } finally {
      setInstalling(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="تثبيت تطبيق جودي للعطور"
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 p-0 backdrop-blur-md sm:items-center sm:p-4"
        >
          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 40 }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="safe-pb w-full max-w-md overflow-hidden rounded-t-2xl border-t border-[#D8B56C]/35 bg-gradient-to-b from-[#122624] via-[#0B1917] to-[#071110] p-6 shadow-2xl sm:rounded-md sm:border"
          >
            {/* Mobile Sheet Drag Indicator */}
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/20 sm:hidden" />

            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src={assetUrl('/icons/icon-192.png')}
                  alt="أيقونة تطبيق جودي"
                  className="h-14 w-14 rounded-2xl border border-[#D8B56C]/45 shadow-lg"
                />
                <div>
                  <h3 className="font-editorial text-xl font-bold text-[#F4ECE0]">
                    تطبيق جودي للعطور
                  </h3>
                  <p className="text-xs text-[#D8B56C]">تجربة تطبيق أصلي سريع بكامل الشاشة</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="إغلاق"
                className="flex h-9 w-9 items-center justify-center rounded-sm border border-white/15 text-[#F4ECE0] hover:border-[#D8B56C]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* App Benefits */}
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-sm border border-white/10 bg-black/25 p-3 text-center text-[11px] text-[#CDE0DC]">
              <div>
                <Smartphone className="mx-auto mb-1 h-4 w-4 text-[#D8B56C]" />
                <span>بدون شريط متصفح</span>
              </div>
              <div className="border-x border-white/10">
                <Sparkles className="mx-auto mb-1 h-4 w-4 text-[#D8B56C]" />
                <span>أيقونة فاخرة</span>
              </div>
              <div>
                <CheckCircle2 className="mx-auto mb-1 h-4 w-4 text-[#D8B56C]" />
                <span>تشغيل فوري</span>
              </div>
            </div>

            <div className="mt-5 space-y-4 text-xs">
              {pwa.isStandalone ? (
                <div className="rounded-sm border border-emerald-400/35 bg-emerald-500/15 p-4 text-center text-emerald-200">
                  التطبيق مثبّت بالفعل ويعمل الآن بوضع التطبيق الأصلي الكامل.
                </div>
              ) : pwa.canNativePrompt ? (
                <div className="space-y-3">
                  <p className="leading-relaxed text-[#CDE0DC]">
                    جهازك يدعم التثبيت المباشر بنقرة واحدة! سيتم إضافة تطبيق{' '}
                    <strong className="text-[#F2DA9B]">جودي للعطور</strong> إلى شاشتك الرئيسية كأي
                    تطبيق أصلي.
                  </p>
                  <button
                    type="button"
                    disabled={installing}
                    onClick={handleNativeClick}
                    className="btn-gold-luxury flex w-full items-center justify-center gap-2 rounded-sm py-3.5 text-sm font-bold"
                  >
                    <Download className="h-4 w-4" />
                    <span>{installing ? 'جارٍ التثبيت...' : 'تثبيت التطبيق الآن'}</span>
                  </button>
                </div>
              ) : pwa.isIOS ? (
                <div className="space-y-3 rounded-sm border border-[#D8B56C]/25 bg-[#0A1816] p-4">
                  <div className="font-bold text-[#F2DA9B]">خطوات التثبيت على آيفون (Safari):</div>
                  <ol className="space-y-2.5 text-[#CDE0DC]">
                    <li className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#335350] text-[11px] font-bold text-[#F2DA9B]">
                        1
                      </span>
                      <span className="inline-flex flex-wrap items-center gap-1">
                        اضغط على زر المشاركة
                        <Share className="inline h-3.5 w-3.5 text-[#D8B56C]" />
                        في أسفل المتصفح.
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#335350] text-[11px] font-bold text-[#F2DA9B]">
                        2
                      </span>
                      <span className="inline-flex flex-wrap items-center gap-1">
                        اختر
                        <strong className="text-[#F4ECE0]">إضافة إلى الشاشة الرئيسية</strong>
                        <PlusSquare className="inline h-3.5 w-3.5 text-[#D8B56C]" />
                        ثم اضغط «إضافة».
                      </span>
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="space-y-3 rounded-sm border border-[#D8B56C]/25 bg-[#0A1816] p-4">
                  <div className="font-bold text-[#F2DA9B]">خطوات التثبيت على أندرويد (Chrome):</div>
                  <ol className="space-y-2.5 text-[#CDE0DC]">
                    <li className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#335350] text-[11px] font-bold text-[#F2DA9B]">
                        1
                      </span>
                      <span className="inline-flex flex-wrap items-center gap-1">
                        اضغط قائمة المتصفح
                        <MoreVertical className="inline h-3.5 w-3.5 text-[#D8B56C]" />
                        في أعلى الزاوية.
                      </span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#335350] text-[11px] font-bold text-[#F2DA9B]">
                        2
                      </span>
                      <span>
                        اختر <strong className="text-[#F4ECE0]">تثبيت التطبيق</strong> أو{' '}
                        <strong className="text-[#F4ECE0]">الإضافة إلى الشاشة الرئيسية</strong>.
                      </span>
                    </li>
                  </ol>

                  {!pwa.isSecureContext && (
                    <div className="mt-2 flex items-start gap-2 rounded-sm border border-amber-400/30 bg-amber-500/10 p-2.5 text-[11px] leading-relaxed text-amber-200">
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>
                        تتصفح حالياً عبر رابط شبكة محلي (HTTP). لتفعيل نافذة التثبيت التلقائي
                        الكاملة افتح الموقع عبر رابط HTTPS آمن عند النشر أو عبر نفق آمن.
                      </span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
