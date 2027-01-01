import { motion } from 'framer-motion';
import {
  Compass,
  Download,
  Gift,
  Home,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';

interface MobileAppBarProps {
  cartCount: number;
  activeSection: string;
  showInstallAction: boolean;
  onOpenCart: () => void;
  onOpenInstall: () => void;
}

export function MobileAppBar({
  cartCount,
  activeSection,
  showInstallAction,
  onOpenCart,
  onOpenInstall,
}: MobileAppBarProps) {
  const scrollTo = (id: string) => {
    if (id === 'top') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  const renderTab = (
    key: string,
    label: string,
    Icon: typeof Home,
    onClick: () => void,
    highlight = false
  ) => {
    const isActive = activeSection === key;
    return (
      <button
        type="button"
        onClick={onClick}
        className={`relative flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-medium transition-colors ${
          isActive
            ? 'text-[#F2DA9B]'
            : highlight
            ? 'text-[#D8B56C]'
            : 'text-[#9FB5B1]'
        }`}
      >
        <Icon className="h-[19px] w-[19px]" strokeWidth={isActive ? 2.1 : 1.65} />
        <span>{label}</span>
        {isActive && (
          <motion.span
            layoutId="judiDockActiveDot"
            className="absolute bottom-0.5 h-1 w-4 rounded-full bg-[#D8B56C]"
          />
        )}
      </button>
    );
  };

  return (
    <div className="safe-pb pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-2.5 lg:hidden">
      <nav
        aria-label="شريط التطبيق السفلي"
        className="pointer-events-auto mx-auto grid h-[62px] max-w-md grid-cols-5 items-center rounded-2xl border border-[#D8B56C]/30 bg-[#081513]/92 px-1.5 shadow-[0_14px_40px_rgba(0,0,0,0.78)] backdrop-blur-xl"
      >
        {renderTab('top', 'الرئيسية', Home, () => scrollTo('top'))}
        {renderTab('collection', 'العطور', Sparkles, () => scrollTo('collection'))}

        {/* Center Jewel Cart Action */}
        <button
          type="button"
          onClick={onOpenCart}
          aria-label="فتح السلة"
          className="relative -mt-6 flex flex-col items-center justify-center active:scale-95"
        >
          <span className="btn-gold-luxury flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-[#081513] shadow-[0_8px_24px_rgba(216,181,108,0.5)]">
            <ShoppingBag className="h-5 w-5" strokeWidth={2} />
          </span>
          {cartCount > 0 && (
            <span className="absolute -top-0.5 right-2.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-[#081513]">
              {cartCount}
            </span>
          )}
          <span className="mt-0.5 text-[10px] font-bold text-[#F2DA9B]">السلة</span>
        </button>

        {renderTab('sommelier', 'المستشار', Compass, () => scrollTo('sommelier'))}

        {showInstallAction
          ? renderTab('install', 'تثبيت', Download, onOpenInstall, true)
          : renderTab('gift-atelier', 'الهدايا', Gift, () => scrollTo('gift-atelier'))}
      </nav>
    </div>
  );
}
