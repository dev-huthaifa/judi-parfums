import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface Droplet {
  id: number;
  angle: number;
  distance: number;
  size: number;
  delay: number;
  duration: number;
  isGold: boolean;
}

interface SprayBurstOverlayProps {
  triggerKey: number;
  accentColor?: string;
}

export function SprayBurstOverlay({
  triggerKey,
  accentColor = '#D8B56C',
}: SprayBurstOverlayProps) {
  const [droplets, setDroplets] = useState<Droplet[]>([]);

  useEffect(() => {
    if (triggerKey === 0) return;
    const generated: Droplet[] = Array.from({ length: 44 }, (_, i) => {
      // Fan upward & outward like a luxury perfume atomizer cone
      const angleDeg = -145 + Math.random() * 110;
      const angle = (angleDeg * Math.PI) / 180;
      return {
        id: triggerKey * 100 + i,
        angle,
        distance: 45 + Math.random() * 145,
        size: 2.5 + Math.random() * 6,
        delay: Math.random() * 0.12,
        duration: 0.75 + Math.random() * 0.65,
        isGold: Math.random() > 0.35,
      };
    });
    setDroplets(generated);
    const timer = setTimeout(() => setDroplets([]), 1600);
    return () => clearTimeout(timer);
  }, [triggerKey]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
    >
      <AnimatePresence>
        {triggerKey > 0 && droplets.length > 0 && (
          <motion.div
            key={`halo-${triggerKey}`}
            initial={{ opacity: 0.55, scale: 0.25 }}
            animate={{ opacity: 0, scale: 1.9 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.95, ease: 'easeOut' }}
            style={{
              background: `radial-gradient(circle, ${accentColor}55 0%, rgba(216,181,108,0.22) 45%, transparent 72%)`,
            }}
            className="absolute left-1/2 top-[24%] h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full blur-xl"
          />
        )}
        {droplets.map((d) => (
          <motion.span
            key={d.id}
            initial={{
              x: 0,
              y: 0,
              opacity: 0.95,
              scale: 0.3,
            }}
            animate={{
              x: Math.cos(d.angle) * d.distance,
              y: Math.sin(d.angle) * d.distance - 18,
              opacity: 0,
              scale: 1.25,
            }}
            exit={{ opacity: 0 }}
            transition={{
              duration: d.duration,
              delay: d.delay,
              ease: [0.16, 1, 0.3, 1],
            }}
            style={{
              width: d.size,
              height: d.size,
              backgroundColor: d.isGold ? '#F2DA9B' : accentColor,
              boxShadow: d.isGold
                ? '0 0 12px rgba(242,218,155,0.85)'
                : `0 0 12px ${accentColor}`,
            }}
            className="absolute left-1/2 top-[25%] rounded-full"
          />
        ))}
      </AnimatePresence>
    </div>
  );
}
