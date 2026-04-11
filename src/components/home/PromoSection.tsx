'use client';

import { useEffect, useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { Gift, ChevronRight, Clock, Sparkles, Zap } from 'lucide-react';
import { promoBanners } from '@/lib/mockData';
import type { PromoBanner } from '@/types';
import { SPRING_CONFIGS } from '@/lib/constants';
import { useUIStore } from '@/store/useUIStore';

// ─── Badge text for each promo card ──────────────────────────────────────────
const PROMO_BADGES = ['100%', '10%', '60%', '₹500', '₹500'];
const PROMO_HOT_BADGES: (string | null)[] = ['HOT', null, null, null, null];

// ─── Countdown Timer Hook ────────────────────────────────────────────────────
function useCountdown(totalSeconds: number) {
  const [remaining, setRemaining] = useState(totalSeconds);

  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatted = useMemo(() => {
    const d = Math.floor(remaining / 86400);
    const h = Math.floor((remaining % 86400) / 3600);
    const m = Math.floor((remaining % 3600) / 60);
    const parts: string[] = [];
    if (d > 0) parts.push(`${d}d`);
    if (h > 0) parts.push(`${h}h`);
    parts.push(`${m}m`);
    return parts.join(' ');
  }, [remaining]);

  return formatted;
}

// ─── Promo Card ──────────────────────────────────────────────────────────────

function PromoCard({ banner, index, isFeatured }: { banner: PromoBanner; index: number; isFeatured: boolean }) {
  const addToast = useUIStore((s) => s.addToast);
  const totalSeconds = useMemo(() => {
    // Deterministic random based on index: between 1–7 days
    const days = 1 + ((index * 37 + 13) % 7);
    return days * 86400;
  }, [index]);

  const timeLeft = useCountdown(totalSeconds);
  const badge = PROMO_BADGES[index] ?? 'NEW';
  const hotBadge = PROMO_HOT_BADGES[index] ?? null;

  const handleClaim = () => {
    addToast({
      type: 'success',
      title: 'Bonus Claimed! 🎉',
      message: `${banner.title} has been activated on your account.`,
    });
  };

  return (
    <motion.div
      whileTap={{ scale: 0.97 }}
      className="min-w-[280px] sm:min-w-[320px] flex-shrink-0 snap-start"
    >
      <div
        className={`
          card-hover-lift
          bg-gradient-to-br ${banner.gradient} rounded-xl h-[130px] flex flex-col justify-between
          overflow-hidden relative promo-shimmer
          ${isFeatured ? 'promo-featured-glow' : ''}
          backdrop-blur-sm border border-white/10
          shadow-lg shadow-black/20
        `}
      >
        {/* Decorative glassmorphism circles */}
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/[0.07]" />
        <div className="absolute right-12 -bottom-4 w-20 h-20 rounded-full bg-white/[0.05]" />
        <div className="absolute left-1/3 top-1/2 -translate-y-1/2 w-36 h-36 rounded-full bg-white/[0.03] blur-xl" />

        {/* Featured ribbon */}
        {isFeatured && (
          <div className="absolute top-0 right-0 bg-[#3B9EFF] text-white text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-bl-lg rounded-tr-xl flex items-center gap-1">
            <Sparkles className="w-2.5 h-2.5" />
            Featured
          </div>
        )}

        {/* HOT / NEW badge on first card */}
        {hotBadge && (
          <div className="absolute top-8 left-3 bg-[#FF4444] text-white text-[8px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md badge-pulse flex items-center gap-0.5 shadow-md shadow-[#FF4444]/30">
            <Zap className="w-2 h-2" />
            {hotBadge}
          </div>
        )}

        {/* Promo badge overlay */}
        <div className={`
          ${hotBadge ? 'top-[52px]' : 'top-3'} absolute left-3 bg-white/20 backdrop-blur-md border border-white/20
          text-white text-xs font-extrabold rounded-lg px-2 py-0.5 shadow-lg
        `}>
          {badge}
        </div>

        {/* Content */}
        <div className="relative z-10 flex-1 flex flex-col justify-center gap-1 pt-8 px-4">
          <h3 className="text-sm font-bold text-white leading-tight drop-shadow-sm">
            {banner.title}
          </h3>
          <p className="text-[10px] text-white/70 leading-relaxed max-w-[85%]">
            {banner.subtitle}
          </p>
        </div>

        {/* Bottom row: Claim button with shimmer + Timer */}
        <div className="relative z-10 flex items-center justify-between px-4 pb-3">
          <button
            onClick={handleClaim}
            className="cta-shimmer bg-white/20 backdrop-blur-md border border-white/15 text-white text-[10px] font-semibold rounded-full px-3 py-1.5 hover:bg-white/30 transition-all duration-200 active:scale-[0.95] flex items-center gap-1 shadow-sm"
          >
            <Zap className="w-2.5 h-2.5 text-[#3B9EFF]" />
            Claim Bonus
          </button>

          <div className="flex items-center gap-1 text-[9px] text-white/50">
            <Clock className="w-2.5 h-2.5" />
            <span className="font-mono tabular-nums">{timeLeft} left</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

// ─── Section Component ───────────────────────────────────────────────────────

export default function PromoSection() {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: 0.25 }}
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-[#3B9EFF] to-[#2B7FD4] shadow-md shadow-[#3B9EFF]/20">
            <Gift className="w-3.5 h-3.5 text-black" />
          </div>
          <div className="flex flex-col">
            <h2 className="text-sm font-bold text-white leading-tight">Promotions</h2>
            <span className="text-[9px] text-[#64748B] leading-tight">Exclusive offers for you</span>
          </div>
        </div>
        <button className="flex items-center gap-0.5 text-xs text-[#94A3B8] hover:text-[#1C6FBF] transition-colors duration-150">
          See All
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable promo cards */}
      <div className="flex gap-3 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
        {promoBanners.map((banner, i) => (
          <motion.div
            key={banner.id}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{
              ...SPRING_CONFIGS.gentle,
              delay: i * 0.06,
            }}
          >
            <PromoCard banner={banner} index={i} isFeatured={i === 0} />
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
