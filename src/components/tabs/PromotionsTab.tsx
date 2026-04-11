'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Gift, Star, ArrowRight, Crown, Users, Search, Clock, Zap,
  Flame, Trophy, ChevronDown, Tag, TrendingUp, AlertTriangle
} from 'lucide-react';
import { promoBanners } from '@/lib/mockData';
import { useUIStore } from '@/store/useUIStore';
import type { PromoBanner } from '@/types';

// ─── Promo Category ───────────────────────────────────────────────────────────

type PromoCategory = 'all' | 'sports' | 'casino' | 'welcome' | 'loyalty';

interface EnhancedPromo extends PromoBanner {
  category: PromoCategory;
  expiresAt: Date;
  isLimited: boolean;
}

// ─── Enhanced promo data with categories and expiry ───────────────────────────
// Use fixed future dates (epoch millis) to avoid hydration mismatch from Date.now()

const EXPIRY_TIMES = {
  p1: new Date('2025-09-01T00:00:00Z').getTime(),
  p2: new Date('2025-08-28T00:00:00Z').getTime(),
  p3: new Date('2025-09-08T00:00:00Z').getTime(),
  p4: new Date('2025-08-30T00:00:00Z').getTime(),
  p5: new Date('2025-09-25T00:00:00Z').getTime(),
};

function getExpiryDate(key: keyof typeof EXPIRY_TIMES): Date {
  const ts = EXPIRY_TIMES[key];
  // If the fixed date has already passed, extend it by 30 days from now
  const now = Date.now();
  if (ts < now) {
    return new Date(now + 30 * 24 * 60 * 60 * 1000);
  }
  return new Date(ts);
}

const enhancedPromos: EnhancedPromo[] = [
  {
    ...promoBanners[0],
    category: 'welcome',
    expiresAt: getExpiryDate('p1'),
    isLimited: true,
  },
  {
    ...promoBanners[1],
    category: 'sports',
    expiresAt: getExpiryDate('p2'),
    isLimited: true,
  },
  {
    ...promoBanners[2],
    category: 'sports',
    expiresAt: getExpiryDate('p3'),
    isLimited: true,
  },
  {
    ...promoBanners[3],
    category: 'casino',
    expiresAt: getExpiryDate('p4'),
    isLimited: true,
  },
  {
    ...promoBanners[4],
    category: 'loyalty',
    expiresAt: getExpiryDate('p5'),
    isLimited: false,
  },
];

const CATEGORIES: { value: PromoCategory; label: string; icon: React.ReactNode }[] = [
  { value: 'all', label: 'All', icon: <Tag className="w-3.5 h-3.5" /> },
  { value: 'sports', label: 'Sports', icon: <Trophy className="w-3.5 h-3.5" /> },
  { value: 'casino', label: 'Casino', icon: <Zap className="w-3.5 h-3.5" /> },
  { value: 'welcome', label: 'Welcome', icon: <Flame className="w-3.5 h-3.5" /> },
  { value: 'loyalty', label: 'Loyalty', icon: <Crown className="w-3.5 h-3.5" /> },
];

// ─── Loyalty Tier Data ────────────────────────────────────────────────────────

const LOYALTY_TIERS = [
  { name: 'Bronze', minPoints: 0, maxPoints: 999, color: '#CD7F32', icon: '🥉', benefits: '1x points, 2% cashback' },
  { name: 'Silver', minPoints: 1000, maxPoints: 4999, color: '#C0C0C0', icon: '🥈', benefits: '1.5x points, 5% cashback' },
  { name: 'Gold', minPoints: 5000, maxPoints: 19999, color: '#3B9EFF', icon: '🥇', benefits: '2x points, 8% cashback' },
  { name: 'Platinum', minPoints: 20000, maxPoints: Infinity, color: '#E5E4E2', icon: '💎', benefits: '3x points, 12% cashback, VIP support' },
];

// ─── 3D Tilt Card Wrapper ─────────────────────────────────────────────────

function TiltCard({ children, className }: { children: React.ReactNode; className?: string }) {
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rotateX: -y * 6, rotateY: x * 6 });
  }, []);

  const handleMouseLeave = useCallback(() => {
    setTilt({ rotateX: 0, rotateY: 0 });
  }, []);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={className}
      style={{
        transform: `perspective(600px) rotateX(${tilt.rotateX}deg) rotateY(${tilt.rotateY}deg) scale3d(1, 1, 1)`,
        transition: 'transform 0.15s ease-out',
      }}
    >
      {children}
    </div>
  );
}

// ─── Promo Badge: Trending / Expiring Soon ──────────────────────────────────

function PromoBadge({ type }: { type: 'trending' | 'expiring' }) {
  if (type === 'trending') {
    return (
      <span className="absolute top-3 left-3 z-20 flex items-center gap-1 bg-[#3B9EFF]/90 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
        <TrendingUp className="w-3 h-3" />
        Trending
      </span>
    );
  }
  return (
    <span className="absolute top-3 left-3 z-20 flex items-center gap-1 bg-[#FF4444]/90 backdrop-blur-sm text-white text-[9px] font-bold px-2 py-0.5 rounded-full live-glow">
      <AlertTriangle className="w-3 h-3" />
      Expiring Soon
    </span>
  );
}

// ─── Countdown Timer Hook ─────────────────────────────────────────────────────

function useCountdown(targetDate: Date) {
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number; total: number } | null>(null);

  useEffect(() => {
    // Set initial value and start interval
    const tick = () => setTimeLeft(getTimeLeft(targetDate));
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [targetDate]);

  return timeLeft;
}

function getTimeLeft(target: Date) {
  const diff = Math.max(0, target.getTime() - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    minutes: Math.floor((diff / (1000 * 60)) % 60),
    seconds: Math.floor((diff / 1000) % 60),
    total: diff,
  };
}

function CountdownTimer({ targetDate }: { targetDate: Date }) {
  const timeLeft = useCountdown(targetDate);

  // Don't render during SSR to avoid hydration mismatch
  if (!timeLeft) {
    return <div className="flex items-center gap-1 min-h-[22px]" />;
  }

  const { days, hours, minutes, seconds, total } = timeLeft;
  if (total <= 0) return null;

  const isUrgent = total < 24 * 60 * 60 * 1000; // < 24h

  const parts = [
    { value: days, label: 'd' },
    { value: hours, label: 'h' },
    { value: minutes, label: 'm' },
    { value: seconds, label: 's' },
  ];

  return (
    <div className="flex items-center gap-1">
      {parts.map((p, i) => (
        <span key={i} className="flex items-center gap-0.5">
          <span
            className={`inline-flex items-center justify-center rounded px-1 py-0.5 text-[10px] font-bold tabular-nums min-w-[22px] ${
              isUrgent && p.value <= 1 && i >= 2
                ? 'bg-[#FF4444]/30 text-[#FF4444]'
                : 'bg-black/30 text-white'
            }`}
          >
            {String(p.value).padStart(2, '0')}
          </span>
          <span className="text-[9px] text-white/60">{p.label}</span>
        </span>
      ))}
    </div>
  );
}

// ─── Favorites Star Button ────────────────────────────────────────────────────

function FavoriteButton({
  promoId,
  isFav,
  onToggle,
}: {
  promoId: string;
  isFav: boolean;
  onToggle: (id: string) => void;
}) {
  return (
    <button
      onClick={(e) => {
        e.stopPropagation();
        onToggle(promoId);
      }}
      className="btn-press absolute top-3 right-3 z-20 w-8 h-8 rounded-full bg-black/20 backdrop-blur-sm
                 flex items-center justify-center transition-colors cursor-pointer"
      aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
    >
      <Star
        className={`w-4 h-4 transition-colors ${isFav ? 'fill-[#3B9EFF] text-[#3B9EFF]' : 'text-white/60'}`}
      />
    </button>
  );
}

// ─── Hero Promo Card ──────────────────────────────────────────────────────────

function HeroPromoCard({
  promo,
  isFav,
  onToggleFav,
}: {
  promo: EnhancedPromo;
  isFav: boolean;
  onToggleFav: (id: string) => void;
}) {
  const addToast = useUIStore((s) => s.addToast);

  const handleClaim = useCallback(() => {
    addToast({ type: 'success', title: 'Promotion claimed!', message: `"${promo.title}" has been added to your account.` });
  }, [addToast, promo.title]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="promo-shimmer rounded-xl relative overflow-hidden"
    >
      <TiltCard className="w-full">
        <div className={`rounded-xl bg-gradient-to-br ${promo.gradient} p-5 relative overflow-hidden`}>
          <FavoriteButton promoId={promo.id} isFav={isFav} onToggle={onToggleFav} />
          {/* Expiring Soon badge */}
          {promo.isLimited && getTimeLeft(promo.expiresAt).total < 24 * 60 * 60 * 1000 && (
            <PromoBadge type="expiring" />
          )}
          {/* Decorative circles */}
          <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full bg-white/10" />
          <div className="absolute -bottom-4 -right-4 w-16 h-16 rounded-full bg-white/5" />
          <div className="absolute top-1/2 left-1/4 w-32 h-32 rounded-full bg-white/5" />

          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[10px] text-white/60 font-bold tracking-wider uppercase bg-white/10 px-2 py-0.5 rounded-full">
                Featured Offer
              </span>
              {promo.isLimited && (
                <span className="flex items-center gap-1 text-[10px] text-white/60">
                  <Clock className="w-3 h-3" />
                  Limited time
                </span>
              )}
            </div>
            <h3 className="text-xl font-bold text-white mb-1">{promo.title}</h3>
            <p className="text-xs text-white/70 mb-2">{promo.subtitle}</p>
            {promo.isLimited && (
              <div className="mb-3">
                <p className="text-[10px] text-white/50 mb-1">Ends in</p>
                <CountdownTimer targetDate={promo.expiresAt} />
              </div>
            )}
            <button
              onClick={handleClaim}
              className="btn-press bg-white/20 backdrop-blur rounded-full px-5 py-2 text-xs text-white font-semibold
                         hover:bg-white/30 transition-colors cursor-pointer flex items-center gap-1.5"
            >
              Claim Now
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </TiltCard>
    </motion.div>
  );
}

// ─── Promo Grid Card ──────────────────────────────────────────────────────────

function PromoGridCard({
  promo,
  index,
  isFav,
  onToggleFav,
}: {
  promo: EnhancedPromo;
  index: number;
  isFav: boolean;
  onToggleFav: (id: string) => void;
}) {
  const addToast = useUIStore((s) => s.addToast);

  const handleClaim = useCallback(() => {
    addToast({ type: 'success', title: 'Promotion claimed!', message: `"${promo.title}" has been added to your account.` });
  }, [addToast, promo.title]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, delay: index * 0.06 }}
      className="promo-shimmer rounded-xl relative overflow-hidden"
    >
      <TiltCard className="w-full">
        <div className={`rounded-xl bg-gradient-to-br ${promo.gradient} p-4 relative overflow-hidden min-h-[150px] flex flex-col justify-between`}>
          <FavoriteButton promoId={promo.id} isFav={isFav} onToggle={onToggleFav} />
          {/* Expiring Soon badge */}
          {promo.isLimited && getTimeLeft(promo.expiresAt).total < 24 * 60 * 60 * 1000 && (
            <PromoBadge type="expiring" />
          )}
          {/* Decorative */}
          <div className="absolute -top-4 -right-4 w-16 h-16 rounded-full bg-white/10" />
          <div className="absolute bottom-2 right-2 w-12 h-12 rounded-full bg-white/5" />

          <div className="relative z-10">
            <h3 className="text-sm font-bold text-white mb-0.5 pr-8">{promo.title}</h3>
            <p className="text-[11px] text-white/70 line-clamp-2">{promo.subtitle}</p>
          </div>

          <div className="relative z-10 flex flex-col gap-2 mt-2">
            {promo.isLimited && <CountdownTimer targetDate={promo.expiresAt} />}
            <button
              onClick={handleClaim}
              className="btn-press self-start bg-white/20 backdrop-blur rounded-full px-4 py-1.5
                         text-[11px] text-white font-semibold hover:bg-white/30 transition-colors cursor-pointer
                         flex items-center gap-1"
            >
              Claim
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </TiltCard>
    </motion.div>
  );
}

// ─── Loyalty Tier Card ────────────────────────────────────────────────────────

function LoyaltyTierCard() {
  const [currentPoints] = useState(3200);
  const currentTier = LOYALTY_TIERS.find(
    (t) => currentPoints >= t.minPoints && currentPoints <= t.maxPoints
  ) || LOYALTY_TIERS[0];
  const nextTier = LOYALTY_TIERS[LOYALTY_TIERS.indexOf(currentTier) + 1];
  const progress = nextTier
    ? Math.round(((currentPoints - currentTier.minPoints) / (nextTier.minPoints - currentTier.minPoints)) * 100)
    : 100;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="rounded-xl bg-gradient-to-br from-[#3B9EFF]/90 to-amber-700 relative overflow-hidden"
    >
      <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full bg-white/10" />
      <div className="absolute bottom-0 left-0 w-20 h-20 rounded-full bg-white/5" />

      <div className="relative z-10 p-5">
        {/* Header */}
        <div className="flex items-center gap-2 mb-4">
          <Crown className="w-5 h-5 text-white" />
          <h3 className="text-base font-bold text-white">Loyalty Program</h3>
        </div>

        {/* Current tier badge */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-12 h-12 rounded-full flex items-center justify-center text-xl"
            style={{ backgroundColor: `${currentTier.color}30`, border: `2px solid ${currentTier.color}` }}
          >
            {currentTier.icon}
          </div>
          <div>
            <p className="text-sm font-bold text-white">{currentTier.name} Member</p>
            <p className="text-[11px] text-white/70">{currentPoints.toLocaleString()} points</p>
            <p className="text-[10px] text-white/50">{currentTier.benefits}</p>
          </div>
        </div>

        {/* Progress bar to next tier */}
        {nextTier && (
          <div className="mb-4">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-[10px] text-white/70 font-medium">{currentTier.name}</span>
              <span className="text-[10px] text-white/70 font-medium">{nextTier.name}</span>
            </div>
            <div className="h-2 bg-black/20 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${progress}%` }}
                transition={{ duration: 1, delay: 0.3, ease: 'easeOut' }}
                className="h-full rounded-full bg-white"
                style={{ boxShadow: '0 0 8px rgba(255,255,255,0.4)' }}
              />
            </div>
            <p className="text-[10px] text-white/60 mt-1 text-center">
              {(nextTier.minPoints - currentPoints).toLocaleString()} points to {nextTier.name}
            </p>
          </div>
        )}

        {/* All tiers */}
        <div className="grid grid-cols-4 gap-1.5">
          {LOYALTY_TIERS.map((tier) => {
            const isUnlocked = currentPoints >= tier.minPoints;
            const isCurrent = tier.name === currentTier.name;
            return (
              <div
                key={tier.name}
                className={`rounded-lg p-2 text-center transition-all ${
                  isCurrent
                    ? 'bg-white/20 ring-1 ring-white/40'
                    : isUnlocked
                      ? 'bg-white/10'
                      : 'bg-black/15 opacity-60'
                }`}
              >
                <span className="text-base">{tier.icon}</span>
                <p className="text-[9px] font-bold text-white mt-0.5">{tier.name}</p>
                <p className="text-[8px] text-white/50">{tier.minPoints === 0 ? '0' : `${(tier.minPoints / 1000).toFixed(0)}K`}+</p>
              </div>
            );
          })}
        </div>

        {/* CTA */}
        <button
          className="btn-press mt-4 bg-white/20 backdrop-blur rounded-full px-4 py-1.5 text-xs text-white font-semibold
                     hover:bg-white/30 transition-colors cursor-pointer flex items-center gap-1.5"
          onClick={() => {
            useUIStore.getState().addToast({ type: 'info', title: 'Loyalty Program', message: 'Place bets to earn loyalty points and climb tiers!' });
          }}
        >
          Learn More
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Refer & Earn Section ─────────────────────────────────────────────────────

function ReferSection() {
  const addToast = useUIStore((s) => s.addToast);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="promo-shimmer rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-800 relative overflow-hidden"
    >
      <div className="absolute -top-4 -right-4 w-20 h-20 rounded-full bg-white/10" />
      <div className="absolute bottom-2 right-8 w-14 h-14 rounded-full bg-white/5" />

      <div className="relative z-10 p-5">
        <div className="flex items-center gap-2 mb-2">
          <Users className="w-5 h-5 text-white" />
          <h3 className="text-base font-bold text-white">Refer & Earn ₹500</h3>
        </div>
        <p className="text-xs text-white/70 mb-4">
          Invite your friends to Nepxbet and earn ₹500 for every successful referral. Your friend gets ₹300 too!
        </p>
        <button
          onClick={() => addToast({ type: 'success', title: 'Referral link copied!', message: 'Share this link with your friends to earn rewards.' })}
          className="btn-press bg-white/20 backdrop-blur rounded-full px-4 py-1.5 text-xs text-white font-semibold
                     hover:bg-white/30 transition-colors cursor-pointer flex items-center gap-1.5"
        >
          Invite Friends
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </motion.div>
  );
}

// ─── Promotions Tab Component ─────────────────────────────────────────────────

export default function PromotionsTab() {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<PromoCategory>('all');
  const [favorites, setFavorites] = useState<Set<string>>(() => {
    if (typeof window === 'undefined') return new Set();
    try {
      const stored = localStorage.getItem('nepxbet_promo_favs');
      return stored ? new Set(JSON.parse(stored) as string[]) : new Set();
    } catch {
      return new Set();
    }
  });
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);

  // Persist favorites
  useEffect(() => {
    try {
      localStorage.setItem('nepxbet_promo_favs', JSON.stringify([...favorites]));
    } catch {
      // storage unavailable
    }
  }, [favorites]);

  const toggleFavorite = useCallback((id: string) => {
    setFavorites((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  // Filter promotions
  const filteredPromos = useMemo(() => {
    let result = enhancedPromos;

    if (showFavoritesOnly) {
      result = result.filter((p) => favorites.has(p.id));
    }

    if (activeCategory !== 'all') {
      result = result.filter((p) => p.category === activeCategory);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    return result;
  }, [activeCategory, searchQuery, favorites, showFavoritesOnly]);

  const heroPromo = filteredPromos[0];
  const gridPromos = filteredPromos.slice(1);
  const hasFavorites = favorites.size > 0;

  return (
    <div className="flex flex-col gap-5">
      {/* Section Header */}
      <div className="flex items-center gap-2">
        <Gift className="w-5 h-5 text-[#3B9EFF]" />
        <h2 className="text-lg font-bold text-white">Promotions</h2>
        <span className="text-xs font-bold text-[#1C6FBF] bg-[#1C6FBF]/10 px-2 py-0.5 rounded-full ml-1">
          {enhancedPromos.length}
        </span>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#64748B]" />
        <input
          type="text"
          placeholder="Search promotions..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-[#1E293B] border border-white/5 rounded-xl pl-10 pr-4 py-2.5
                     text-sm text-white placeholder-[#64748B] focus:outline-none focus:border-[#1C6FBF]/50
                     focus:ring-1 focus:ring-[#1C6FBF]/30 transition-colors"
        />
      </div>

      {/* Category Filter + Favorites Toggle */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-1.5">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setActiveCategory(cat.value)}
              className={`btn-press flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium
                         whitespace-nowrap transition-all cursor-pointer shrink-0 ${
                           activeCategory === cat.value
                             ? 'bg-[#1C6FBF] text-white'
                             : 'bg-[#1E293B] text-[#94A3B8] hover:text-white hover:bg-[#334155]'
                         }`}
            >
              {cat.icon}
              {cat.label}
            </button>
          ))}
        </div>
        {hasFavorites && (
          <button
            onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            className={`btn-press flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium
                       whitespace-nowrap transition-all cursor-pointer shrink-0 ml-auto ${
                         showFavoritesOnly
                           ? 'bg-[#3B9EFF] text-white'
                           : 'bg-[#1E293B] text-[#3B9EFF] hover:bg-[#3B9EFF]/10'
                       }`}
          >
            <Star className={`w-3.5 h-3.5 ${showFavoritesOnly ? 'fill-black' : ''}`} />
            Favs
          </button>
        )}
      </div>

      {/* Results info */}
      {searchQuery || activeCategory !== 'all' || showFavoritesOnly ? (
        <p className="text-xs text-[#64748B]">
          {filteredPromos.length} promotion{filteredPromos.length !== 1 ? 's' : ''} found
          {showFavoritesOnly && ' in favorites'}
        </p>
      ) : null}

      {/* Empty state for no results */}
      {filteredPromos.length === 0 && (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="w-16 h-16 rounded-full bg-[#1E293B] flex items-center justify-center mb-4">
            <Search className="w-6 h-6 text-[#64748B]" />
          </div>
          <p className="text-sm text-[#94A3B8] mb-1">No promotions found</p>
          <p className="text-xs text-[#64748B]">Try a different search or category</p>
        </div>
      )}

      {/* Hero Promo */}
      {heroPromo && !showFavoritesOnly && (
        <HeroPromoCard promo={heroPromo} isFav={favorites.has(heroPromo.id)} onToggleFav={toggleFavorite} />
      )}

      {/* Promo Grid */}
      {gridPromos.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {gridPromos.map((promo, i) => (
            <PromoGridCard
              key={promo.id}
              promo={promo}
              index={i}
              isFav={favorites.has(promo.id)}
              onToggleFav={toggleFavorite}
            />
          ))}
        </div>
      )}

      {/* Refer & Earn */}
      {!showFavoritesOnly && activeCategory === 'all' && <ReferSection />}

      {/* Loyalty Program */}
      {!showFavoritesOnly && activeCategory === 'all' && <LoyaltyTierCard />}
    </div>
  );
}
