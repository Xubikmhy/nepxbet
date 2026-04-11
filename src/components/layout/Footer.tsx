'use client';

import { motion } from 'framer-motion';
import {
  ShieldCheck,
  FileText,
  Lock,
  HelpCircle,
  Info,
  Phone,
  Wallet,
  Building2,
  Bitcoin,
  Zap,
  Smartphone,
} from 'lucide-react';
import { BOTTOM_NAV_HEIGHT } from '@/lib/constants';

// ─── Quick Link definitions ────────────────────────────────────────────────────

interface QuickLink {
  label: string;
  icon: typeof ShieldCheck;
}

const QUICK_LINKS: QuickLink[] = [
  { label: 'Responsible Gaming', icon: ShieldCheck },
  { label: 'Terms', icon: FileText },
  { label: 'Privacy Policy', icon: Lock },
  { label: 'FAQ', icon: HelpCircle },
  { label: 'About Us', icon: Info },
  { label: 'Contact', icon: Phone },
];

// ─── Payment method definitions ────────────────────────────────────────────────

interface PaymentMethod {
  label: string;
  icon: typeof Wallet;
}

const PAYMENT_METHODS: PaymentMethod[] = [
  { label: 'UPI', icon: Smartphone },
  { label: 'Bank Transfer', icon: Building2 },
  { label: 'Crypto', icon: Bitcoin },
  { label: 'IMPS', icon: Zap },
  { label: 'Paytm', icon: Wallet },
];

// ─── Stats definition ──────────────────────────────────────────────────────────

const STATS = [
  '50,000+ Active Players',
  '1M+ Bets Placed',
  '24/7 Support',
] as const;

// ─── Footer Component ──────────────────────────────────────────────────────────

export default function Footer() {
  return (
    <footer
      className="relative bg-[#0B1120] w-full"
      style={{ paddingBottom: `${BOTTOM_NAV_HEIGHT + 8}px` }}
    >
      {/* ── Animated gradient top border ── */}
      <div className="relative h-[2px] w-full overflow-hidden">
        <motion.div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #3B9EFF 30%, #1C6FBF 70%, transparent 100%)',
          }}
          animate={{
            x: ['-100%', '100%'],
          }}
          transition={{
            duration: 4,
            repeat: Infinity,
            ease: 'linear',
          }}
        />
        {/* Static subtle border underneath */}
        <div className="absolute inset-0 border-t border-white/5" />
      </div>

      <div className="px-4 pt-4 pb-2 max-w-5xl mx-auto">
        {/* ── Social proof stats ── */}
        <div className="flex items-center justify-center gap-3 flex-wrap mb-3">
          {STATS.map((stat, i) => (
            <span key={stat} className="flex items-center gap-3">
              {i > 0 && (
                <span className="w-1 h-1 rounded-full bg-[#334155]" />
              )}
              <span className="text-[11px] text-[#64748B] font-medium whitespace-nowrap">
                {stat}
              </span>
            </span>
          ))}
        </div>

        {/* ── Quick Links ── */}
        <div className="flex items-center gap-1 overflow-x-auto scrollbar-hide mb-3 -mx-1 px-1">
          {QUICK_LINKS.map((link) => {
            const Icon = link.icon;
            return (
              <button
                key={link.label}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/[0.03] border border-white/[0.04] text-[#94A3B8] hover:text-[#3B9EFF] hover:bg-white/[0.06] hover:border-[#3B9EFF]/20 transition-colors duration-200 whitespace-nowrap cursor-pointer shrink-0"
              >
                <Icon className="w-3 h-3" />
                <span className="text-[10px] font-medium">{link.label}</span>
              </button>
            );
          })}
        </div>

        {/* ── Payment Methods ── */}
        <div className="flex items-center justify-center gap-3 mb-3">
          {PAYMENT_METHODS.map((method, i) => {
            const Icon = method.icon;
            return (
              <span key={method.label} className="flex items-center gap-3">
                {i > 0 && (
                  <span className="w-px h-3 bg-white/10" />
                )}
                <span className="flex items-center gap-1.5 text-[#475569] hover:text-[#94A3B8] transition-colors duration-200">
                  <Icon className="w-3 h-3" />
                  <span className="text-[10px] font-medium">{method.label}</span>
                </span>
              </span>
            );
          })}
        </div>

        {/* ── Divider ── */}
        <div className="w-full h-px bg-white/[0.04] mb-2" />

        {/* ── Copyright ── */}
        <p className="text-center text-[9px] text-[#334155] leading-relaxed">
          © 2025 NepxBet. Licensed and Regulated. All rights reserved. Gambling can be addictive. Play responsibly.
        </p>
      </div>
    </footer>
  );
}
