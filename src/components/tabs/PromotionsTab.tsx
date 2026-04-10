'use client';

import { motion } from 'framer-motion';
import { Gift, Users, Crown, ArrowRight, Zap, Star } from 'lucide-react';
import { promoBanners } from '@/lib/mockData';
import type { PromoBanner } from '@/types';

// ─── Hero Promo Card ────────────────────────────────────────────────────────

function HeroPromoCard({ promo }: { promo: PromoBanner }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className={`rounded-xl bg-gradient-to-br ${promo.gradient} p-5 relative overflow-hidden`}
    >
      {/* Decorative circles */}
      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10" />
      <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-white/5" />

      <div className="relative z-10">
        <p className="text-xs text-white/60 font-medium mb-1">FEATURED OFFER</p>
        <h3 className="text-xl font-bold text-white mb-1">{promo.title}</h3>
        <p className="text-xs text-white/70 mb-4">{promo.subtitle}</p>
        <button className="bg-white/20 backdrop-blur rounded-full px-5 py-2 text-xs text-white font-semibold
                         hover:bg-white/30 transition-colors cursor-pointer flex items-center gap-1.5">
          {promo.ctaText}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Promo Card ─────────────────────────────────────────────────────────────

function PromoGridCard({ promo, index }: { promo: PromoBanner; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.06 }}
      className={`rounded-xl bg-gradient-to-br ${promo.gradient} p-5 relative overflow-hidden min-h-[140px] flex flex-col justify-between`}
    >
      {/* Decorative */}
      <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-white/10" />

      <div className="relative z-10">
        <h3 className="text-base font-bold text-white mb-1">{promo.title}</h3>
        <p className="text-xs text-white/70">{promo.subtitle}</p>
      </div>

      <button className="relative z-10 self-start bg-white/20 backdrop-blur rounded-full px-4 py-1.5
                       text-xs text-white font-semibold hover:bg-white/30 transition-colors cursor-pointer
                       flex items-center gap-1 mt-3">
        {promo.ctaText}
        <ArrowRight className="w-3 h-3" />
      </button>
    </motion.div>
  );
}

// ─── Special Section Card ───────────────────────────────────────────────────

function SpecialSection({
  icon,
  title,
  description,
  gradient,
  cta,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  gradient: string;
  cta: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={`rounded-xl bg-gradient-to-br ${gradient} p-5 relative overflow-hidden`}
    >
      <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
      <div className="relative z-10">
        <div className="flex items-center gap-2 mb-2">
          {icon}
          <h3 className="text-base font-bold text-white">{title}</h3>
        </div>
        <p className="text-xs text-white/70 mb-3">{description}</p>
        <button className="bg-white/20 backdrop-blur rounded-full px-4 py-1.5 text-xs text-white font-semibold
                         hover:bg-white/30 transition-colors cursor-pointer flex items-center gap-1.5">
          {cta}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Promotions Tab Component ───────────────────────────────────────────────

export default function PromotionsTab() {
  const heroPromo = promoBanners[0];
  const gridPromos = promoBanners.slice(1);

  return (
    <div className="flex flex-col gap-5">
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <Gift className="w-5 h-5 text-[#FFB800]" />
        <h2 className="text-lg font-bold text-white">Promotions</h2>
      </div>

      {/* Hero Promo */}
      {heroPromo && <HeroPromoCard promo={heroPromo} />}

      {/* Promo Grid */}
      <div className="grid grid-cols-2 gap-3">
        {gridPromos.map((promo, i) => (
          <PromoGridCard key={promo.id} promo={promo} index={i} />
        ))}
      </div>

      {/* Refer & Earn */}
      <SpecialSection
        icon={<Users className="w-5 h-5 text-white" />}
        title="Refer & Earn ₹500"
        description="Invite your friends to Nepxbet and earn ₹500 for every successful referral. Your friend gets ₹300 too!"
        gradient="from-emerald-600 to-emerald-800"
        cta="Invite Friends"
      />

      {/* Loyalty Program */}
      <SpecialSection
        icon={<Crown className="w-5 h-5 text-[#FFB800]" />}
        title="Loyalty Program"
        description="Earn points with every bet. Bronze, Silver, Gold, and Platinum tiers with exclusive rewards, cashback, and VIP perks."
        gradient="from-[#FFB800]/80 to-amber-700"
        cta="Learn More"
      />
    </div>
  );
}
