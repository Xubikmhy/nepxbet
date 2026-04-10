'use client';

import { motion } from 'framer-motion';
import { Gift, ChevronRight } from 'lucide-react';
import { promoBanners } from '@/lib/mockData';
import type { PromoBanner } from '@/types';
import { SPRING_CONFIGS } from '@/lib/constants';

// ─── Promo Card ──────────────────────────────────────────────────────────────

function PromoCard({ banner }: { banner: PromoBanner }) {
  return (
    <motion.div
      whileTap={{ scale: 0.98 }}
      className="min-w-[280px] sm:min-w-[320px] flex-shrink-0 snap-start"
    >
      <div
        className={`bg-gradient-to-br ${banner.gradient} rounded-xl p-4 h-[110px] flex flex-col justify-between overflow-hidden relative`}
      >
        {/* Decorative elements */}
        <div className="absolute -right-6 -top-6 w-28 h-28 rounded-full bg-white/5" />
        <div className="absolute right-12 -bottom-4 w-20 h-20 rounded-full bg-white/5" />

        <div className="relative z-10 flex-1 flex flex-col justify-center gap-1">
          <h3 className="text-sm font-bold text-white leading-tight">
            {banner.title}
          </h3>
          <p className="text-[10px] text-white/70 leading-relaxed max-w-[80%]">
            {banner.subtitle}
          </p>
        </div>

        <div className="relative z-10 flex items-center justify-between">
          <button className="bg-white/20 backdrop-blur-sm text-white text-[10px] font-semibold rounded-full px-3 py-1 hover:bg-white/30 transition-colors duration-150 active:scale-[0.97]">
            {banner.ctaText}
          </button>
          <span className="text-[9px] text-white/40 uppercase tracking-wider">
            Promo
          </span>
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
        <div className="flex items-center gap-2">
          <Gift className="w-4 h-4 text-brand-secondary" />
          <h2 className="text-sm font-bold text-text-primary">Promotions</h2>
        </div>
        <button className="flex items-center gap-0.5 text-xs text-text-secondary hover:text-brand-primary transition-colors duration-150">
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
            <PromoCard banner={banner} />
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}
