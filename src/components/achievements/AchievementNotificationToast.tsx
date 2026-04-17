'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Trophy, Sparkles } from 'lucide-react';
import { useAchievementStore, TIER_COLORS } from '@/store/useAchievementStore';
import { useUIStore } from '@/store/useUIStore';
import { Z_INDEX } from '@/lib/constants';

// ─── Confetti Particle ──────────────────────────────────────────────────────

function ConfettiParticle({ delay }: { delay: number }) {
  const colors = ['#FFB800', '#FF6B6B', '#3B9EFF', '#22C55E', '#C0C0C0', '#E5E4E2'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  const left = 10 + Math.random() * 80;
  const size = 4 + Math.random() * 6;
  const drift = -30 + Math.random() * 60;

  return (
    <motion.div
      className="absolute pointer-events-none"
      style={{
        left: `${left}%`,
        top: '50%',
        width: size,
        height: size,
        borderRadius: Math.random() > 0.5 ? '50%' : '2px',
        background: color,
      }}
      initial={{ opacity: 1, y: 0, x: 0, rotate: 0 }}
      animate={{
        opacity: 0,
        y: [0, -40 - Math.random() * 30, 30 + Math.random() * 20],
        x: [0, drift, drift * 0.5],
        rotate: [0, 180 + Math.random() * 360],
      }}
      transition={{
        duration: 1.5 + Math.random() * 0.5,
        delay,
        ease: 'easeOut' as const,
      }}
    />
  );
}

// ─── Achievement Notification Toast ──────────────────────────────────────────

export default function AchievementNotificationToast() {
  const notifications = useAchievementStore((s) => s.notifications);
  const dismissNotification = useAchievementStore((s) => s.dismissNotification);
  const openAchievementCenter = useUIStore((s) => s.openAchievementCenter);
  const [visibleNotif, setVisibleNotif] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Get the first non-dismissed notification to show (one at a time)
  const currentNotif = notifications.find((n) => !n.dismissed && n.id !== visibleNotif);

  // Show notification with queue logic
  useEffect(() => {
    if (!currentNotif) return;

    // Clear previous timer
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }

    // Show this notification — syncing UI state from store external system
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVisibleNotif(currentNotif.id);

    // Auto-dismiss after 5 seconds
    timerRef.current = setTimeout(() => {
      dismissNotification(currentNotif.id);
      setVisibleNotif(null);
    }, 5000);

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
    };
  }, [currentNotif?.id, dismissNotification]);

  if (!visibleNotif) return null;

  const notification = notifications.find((n) => n.id === visibleNotif);
  if (!notification) return null;

  const { achievement } = notification;
  const tier = TIER_COLORS[achievement.tier];

  const handleDismiss = () => {
    dismissNotification(notification.id);
    setVisibleNotif(null);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
  };

  const handleViewAll = () => {
    handleDismiss();
    setTimeout(openAchievementCenter, 200);
  };

  return (
    <div
      className="fixed top-16 left-4 right-4 z-[110] pointer-events-none"
      style={{ zIndex: Z_INDEX.modal + 10 }}
    >
      <AnimatePresence>
        <motion.div
          key={notification.id}
          initial={{ opacity: 0, y: -20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.9, transition: { duration: 0.3 } }}
          transition={{ ...{ type: 'spring' as const, stiffness: 300, damping: 25 } }}
          className="pointer-events-auto relative overflow-hidden rounded-xl mx-auto max-w-sm"
          style={{
            background: 'linear-gradient(135deg, rgba(255,184,0,0.15) 0%, rgba(255,140,0,0.08) 100%)',
            border: `1px solid ${tier.color}44`,
            boxShadow: `0 0 30px ${tier.glow}, 0 8px 32px rgba(0,0,0,0.4)`,
          }}
        >
          {/* Confetti particles */}
          {Array.from({ length: 12 }).map((_, i) => (
            <ConfettiParticle key={i} delay={0.1 + i * 0.05} />
          ))}

          {/* Content */}
          <div className="relative z-10 p-4">
            <div className="flex items-start gap-3">
              {/* Achievement Icon */}
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl flex-shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${tier.bg} 0%, ${tier.color}22 100%)`,
                  boxShadow: `0 0 16px ${tier.glow}`,
                }}
              >
                {achievement.icon}
              </div>

              {/* Text */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 mb-0.5">
                  <Trophy className="w-3.5 h-3.5 flex-shrink-0" style={{ color: tier.color }} />
                  <p className="text-[10px] font-bold uppercase tracking-widest" style={{ color: tier.color }}>
                    Achievement Unlocked!
                  </p>
                </div>
                <p className="text-sm font-bold text-white truncate">
                  {achievement.name}
                </p>
                <p className="text-xs text-[#94A3B8] truncate mt-0.5">
                  {achievement.description}
                </p>

                {/* Points */}
                <div className="flex items-center gap-2 mt-2">
                  <span
                    className="inline-flex items-center gap-1 text-xs font-bold px-2 py-0.5 rounded-full tabular-nums"
                    style={{
                      background: `${tier.color}22`,
                      color: tier.color,
                      border: `1px solid ${tier.color}33`,
                    }}
                  >
                    <Sparkles className="w-3 h-3" />
                    +{achievement.points} pts
                  </span>
                  <button
                    onClick={handleViewAll}
                    className="text-[10px] font-semibold text-[#3B9EFF] hover:text-[#5BB5FF] transition-colors cursor-pointer"
                  >
                    View All →
                  </button>
                </div>
              </div>

              {/* Dismiss */}
              <button
                onClick={handleDismiss}
                className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-white/30 hover:text-white/60 hover:bg-white/10 transition-colors cursor-pointer"
                aria-label="Dismiss"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Auto-dismiss progress bar */}
            <motion.div
              className="absolute bottom-0 left-0 right-0 h-0.5"
              style={{ background: tier.color }}
              initial={{ scaleX: 1, transformOrigin: 'left' }}
              animate={{ scaleX: 0 }}
              transition={{ duration: 5, ease: 'linear' as const }}
            />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
