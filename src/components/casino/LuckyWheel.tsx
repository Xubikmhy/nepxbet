'use client';

import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Wallet, RotateCcw, Sparkles, Zap, Clock } from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { addCasinoGameResult } from '@/lib/localStorage';

// ─── Constants ───────────────────────────────────────────────────────────────

const SPIN_COST = 50;
const SPIN_DURATION = 4500; // ms
const MAX_HISTORY = 10;

// ─── Wheel Segments (8 segments, 45° each) ──────────────────────────────────

interface Segment {
  emoji: string;
  label: string;
  value: number;
  color: string;
  darkColor: string;
  chance: number;
}

const segments: Segment[] = [
  { emoji: '🎁', label: '₹100', value: 100, color: '#22C55E', darkColor: '#166534', chance: 10 },
  { emoji: '💎', label: '₹250', value: 250, color: '#06B6D4', darkColor: '#0E7490', chance: 10 },
  { emoji: '🎰', label: '₹500', value: 500, color: '#EAB308', darkColor: '#A16207', chance: 8 },
  { emoji: '💰', label: '₹1K', value: 1000, color: '#10B981', darkColor: '#047857', chance: 5 },
  { emoji: '💀', label: '₹2K', value: 2000, color: '#1C6FBF', darkColor: '#1E3A5F', chance: 3 },
  { emoji: '🏆', label: '₹5K', value: 5000, color: '#A855F7', darkColor: '#7E22CE', chance: 2 },
  { emoji: '🚀', label: '₹10K', value: 10000, color: '#EF4444', darkColor: '#B91C1C', chance: 1 },
  { emoji: '❌', label: '₹0', value: 0, color: '#4B5563', darkColor: '#1F2937', chance: 51 },
];

const SEG_ANGLE = 360 / segments.length; // 45°

// ─── Weighted Result Picker ─────────────────────────────────────────────────

function pickResult(): Segment {
  // Probabilities: 51 + 10 + 10 + 8 + 5 + 3 + 2 + 1 = 90
  // Scale to 100: BET LOST gets the remaining 10% → 61% total
  const r = Math.floor(Math.random() * 100);
  if (r < 51) return segments[7];   // BET LOST (51%)
  if (r < 61) return segments[0];   // ₹100 (10%)
  if (r < 71) return segments[1];   // ₹250 (10%)
  if (r < 79) return segments[2];   // ₹500 (8%)
  if (r < 84) return segments[3];   // ₹1K (5%)
  if (r < 87) return segments[4];   // ₹2K (3%)
  if (r < 89) return segments[5];   // ₹5K (2%)
  if (r < 90) return segments[6];   // ₹10K (1%)
  return segments[7];               // BET LOST (remaining 10%)
}

// ─── Rotation Calculator ────────────────────────────────────────────────────

function calculateNewRotation(prevRotation: number, segmentIndex: number): number {
  const segmentCenter = segmentIndex * SEG_ANGLE + SEG_ANGLE / 2;
  const offsetRange = SEG_ANGLE - 12; // stay within segment bounds
  const offset = (Math.random() - 0.5) * offsetRange;
  const target = ((segmentCenter + offset) % 360 + 360) % 360;
  const currentMod = ((prevRotation % 360) + 360) % 360;
  const fullSpins = 5 + Math.floor(Math.random() * 3); // 5–7 full spins
  let diff = target - currentMod;
  if (diff < 0) diff += 360;
  return fullSpins * 360 + diff;
}

// ─── Confetti Component ─────────────────────────────────────────────────────

function Confetti() {
  const particles = useMemo(() => {
    return Array.from({ length: 50 }, (_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 280,
      y: -(Math.random() * 250 + 80),
      rotate: Math.random() * 720 - 360,
      scale: Math.random() * 0.6 + 0.4,
      color: ['#3B9EFF', '#EF4444', '#22C55E', '#06B6D4', '#A855F7', '#F59E0B', '#EC4899'][Math.floor(Math.random() * 7)],
      delay: Math.random() * 0.6,
      duration: 1.5 + Math.random() * 1.5,
      shape: Math.random() > 0.5 ? 'rounded-sm' : 'rounded-full',
    }));
  }, []);

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none z-50">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 1, x: 0, y: 0, rotate: 0, scale: 0 }}
          animate={{
            opacity: [1, 1, 0],
            x: p.x,
            y: [p.y, p.y * 0.3, p.y + 400],
            rotate: p.rotate,
            scale: [0, p.scale, p.scale],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: 'easeOut',
          }}
          className={`absolute left-1/2 top-1/2 w-2 h-3 ${p.shape}`}
          style={{ backgroundColor: p.color, marginLeft: '-4px', marginTop: '-6px' }}
        />
      ))}
    </div>
  );
}

// ─── Result Overlay ─────────────────────────────────────────────────────────

function ResultOverlay({ result, onClose }: { result: { value: number; emoji: string; won: boolean; seg: Segment }; onClose: () => void }) {
  useEffect(() => {
    const timer = setTimeout(onClose, 3500);
    return () => clearTimeout(timer);
  }, [onClose]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center"
      onClick={onClose}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Result Card */}
      <motion.div
        initial={{ scale: 0.3, opacity: 0, y: 30 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ scale: 0.8, opacity: 0, y: -20 }}
        transition={{ type: 'spring', damping: 15, stiffness: 200, delay: 0.1 }}
        className="relative z-10 mx-6"
      >
        {result.won ? (
          <div className="relative bg-gradient-to-b from-[#3B9EFF] to-[#F59E0B] rounded-2xl p-6 text-center shadow-2xl shadow-[#3B9EFF]/30 overflow-hidden">
            <Confetti />
            {/* Shimmer */}
            <div className="absolute inset-0 overflow-hidden rounded-2xl">
              <motion.div
                animate={{ x: ['-100%', '200%'] }}
                transition={{ repeat: Infinity, duration: 2, ease: 'linear' }}
                className="absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              />
            </div>
            <div className="relative">
              <motion.span
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.3 }}
                className="text-5xl block mb-2"
              >
                {result.emoji}
              </motion.span>
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="text-black/60 text-xs font-semibold uppercase tracking-wider"
              >
                You Won!
              </motion.p>
              <motion.p
                initial={{ opacity: 0, scale: 0.5 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: 'spring', delay: 0.5 }}
                className="text-3xl font-black text-black mt-1"
              >
                ₹{result.value.toLocaleString('en-IN')}
              </motion.p>
            </div>
          </div>
        ) : (
          <div className="relative bg-gradient-to-b from-[#374151] to-[#1F2937] rounded-2xl p-6 text-center shadow-2xl border border-white/10 overflow-hidden">
            <motion.span
              initial={{ scale: 0, rotate: -20 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', delay: 0.2 }}
              className="text-5xl block mb-2"
            >
              😔
            </motion.span>
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="text-white/50 text-xs font-semibold uppercase tracking-wider"
            >
              BET LOST
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="text-lg font-bold text-white/80 mt-1"
            >
              Better luck next time!
            </motion.p>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="text-xs text-[#64748B] mt-2"
            >
              −₹{SPIN_COST}
            </motion.p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}

// ─── History Chip ───────────────────────────────────────────────────────────

function HistoryChip({ entry }: { entry: { value: number; emoji: string; won: boolean } }) {
  return (
    <span
      className={`shrink-0 text-[10px] font-bold px-2 py-1 rounded-full tabular-nums whitespace-nowrap ${
        entry.won
          ? 'bg-[#3B9EFF]/15 text-[#3B9EFF] border border-[#3B9EFF]/20'
          : 'bg-white/5 text-[#64748B] border border-white/5'
      }`}
    >
      {entry.emoji} {entry.won ? `+₹${entry.value.toLocaleString('en-IN')}` : 'LOST'}
    </span>
  );
}

// ─── Wheel Label ────────────────────────────────────────────────────────────

function WheelLabel({ seg, index, wheelSize }: { seg: Segment; index: number; wheelSize: number }) {
  const angle = index * SEG_ANGLE + SEG_ANGLE / 2;
  const radius = wheelSize * 0.33;
  const isBottom = angle > 90 && angle <= 270;

  return (
    <div
      className="absolute"
      style={{
        left: '50%',
        top: '50%',
        width: 0,
        height: 0,
        transform: `rotate(${angle}deg)`,
      }}
    >
      <div
        style={{
          position: 'absolute',
          top: `-${radius}px`,
          left: 0,
          transform: 'translateX(-50%)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            transform: `rotate(${isBottom ? 180 : 0}deg)`,
          }}
        >
          <span className="text-base sm:text-lg leading-none drop-shadow-lg">{seg.emoji}</span>
          <div
            className={`text-[8px] sm:text-[9px] font-bold leading-none mt-0.5 whitespace-nowrap ${
              seg.value === 0 ? 'text-white/50' : 'text-white/90'
            }`}
          >
            {seg.label}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────────────

export default function LuckyWheel() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const userId = useUserStore((s) => s.userId);
  const username = useUserStore((s) => s.username);
  const balance = useUserStore((s) => s.balance);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const closeCasinoGame = useUIStore((s) => s.closeCasinoGame);
  const addToast = useUIStore((s) => s.addToast);

  const [rotation, setRotation] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const [resultData, setResultData] = useState<{ value: number; emoji: string; won: boolean; seg: Segment } | null>(null);
  const [spinHistory, setSpinHistory] = useState<Array<{ value: number; emoji: string; won: boolean }>>([]);
  const [wheelTransition, setWheelTransition] = useState('none');
  const [canSpin, setCanSpin] = useState(true);

  const balanceRef = useRef(balance);
  useEffect(() => { balanceRef.current = balance; }, [balance]);

  // ─── Conic Gradient ──────────────────────────────────────────────────────

  const conicGradient = useMemo(() => {
    return segments
      .map((seg, i) => {
        const start = i * SEG_ANGLE;
        const end = (i + 1) * SEG_ANGLE;
        return `${seg.color} ${start}deg ${end}deg`;
      })
      .join(', ');
  }, []);

  // ─── Handle Spin ─────────────────────────────────────────────────────────

  const handleSpin = useCallback(() => {
    if (isSpinning || !canSpin || balance < SPIN_COST) return;

    const currentBalance = balanceRef.current;
    if (currentBalance < SPIN_COST) return;

    // Deduct cost immediately
    updateBalance(currentBalance - SPIN_COST);
    setIsSpinning(true);
    setShowResult(false);
    setResultData(null);
    setCanSpin(false);

    // Pick result and calculate rotation
    const winningSeg = pickResult();
    const segIndex = segments.findIndex((s) => s.value === winningSeg.value);
    const newRot = calculateNewRotation(rotation, segIndex);

    // Enable CSS transition for the spin animation
    setWheelTransition(`transform ${SPIN_DURATION}ms cubic-bezier(0.17, 0.67, 0.12, 0.99)`);

    // Small delay to ensure the transition is set before changing rotation
    requestAnimationFrame(() => {
      setRotation((prev) => prev + newRot);
    });

    // Show result after spin completes
    setTimeout(() => {
      const won = winningSeg.value > 0;
      const finalBalance = balanceRef.current - SPIN_COST;

      if (won) {
        updateBalance(finalBalance + winningSeg.value);
      }

      setResultData({ value: winningSeg.value, emoji: winningSeg.emoji, won, seg: winningSeg });
      setShowResult(true);

      // Log the casino result
      addCasinoGameResult({
        userId,
        username,
        game: 'lucky-wheel',
        bet: SPIN_COST,
        multiplier: won ? winningSeg.value / SPIN_COST : 0,
        payout: winningSeg.value,
        won,
      });

      // Update spin history
      setSpinHistory((prev) => [
        { value: winningSeg.value, emoji: winningSeg.emoji, won },
        ...prev.slice(0, MAX_HISTORY - 1),
      ]);

      // Show toast
      if (won) {
        addToast({
          type: 'success',
          title: 'You Won! 🎉',
          message: `₹${winningSeg.value.toLocaleString('en-IN')} added to your balance!`,
        });
      } else {
        addToast({
          type: 'error',
          title: 'BET LOST',
          message: `Better luck next spin! Lost ₹${SPIN_COST}`,
        });
      }

      setIsSpinning(false);
      setWheelTransition('none');

      // Cooldown before next spin
      setTimeout(() => setCanSpin(true), 1500);
    }, SPIN_DURATION + 300);
  }, [isSpinning, canSpin, balance, rotation, userId, username, updateBalance, addToast]);

  const wheelSize = typeof window !== 'undefined' && window.innerWidth < 640 ? 260 : 320;

  // ─── Not Authenticated ───────────────────────────────────────────────────

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
        <Wallet className="w-12 h-12 text-[#64748B]" />
        <p className="text-sm text-[#94A3B8]">Login to play Lucky Wheel</p>
        <button
          onClick={() => {
            closeCasinoGame();
            useUIStore.getState().openLogin();
          }}
          className="px-6 py-2.5 bg-[#1C6FBF] hover:bg-[#165AA7] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full relative overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0D1117]/80 backdrop-blur-sm">
        <button
          onClick={closeCasinoGame}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 text-[#94A3B8]" />
        </button>
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#3B9EFF]" />
          <span className="text-sm font-bold text-white tracking-wide">LUCKY WHEEL</span>
        </div>
        <div className="flex items-center gap-1.5 bg-[#1E293B] px-3 py-1.5 rounded-lg">
          <Wallet className="w-3.5 h-3.5 text-[#3B9EFF]" />
          <span className="text-xs font-bold text-[#3B9EFF] tabular-nums">
            ₹{balance.toLocaleString('en-IN')}
          </span>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center gap-4 px-4 py-4 min-h-0">
        {/* Wheel Container */}
        <div className="relative" style={{ width: wheelSize, height: wheelSize }}>
          {/* Outer Glow Ring */}
          <motion.div
            className="absolute inset-0 rounded-full"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 8, ease: 'linear' }}
            style={{
              background: 'conic-gradient(from 0deg, #3B9EFF33, #3B9EFF00, #3B9EFF33, #3B9EFF00, #3B9EFF33, #3B9EFF00, #3B9EFF33, #3B9EFF00)',
            }}
          />

          {/* Pointer (static, at top) */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-20">
            <div
              className="w-0 h-0"
              style={{
                borderLeft: '14px solid transparent',
                borderRight: '14px solid transparent',
                borderTop: '22px solid #3B9EFF',
                filter: 'drop-shadow(0 2px 4px rgba(59, 158, 255, 0.5))',
              }}
            />
          </div>

          {/* Spinning Wheel */}
          <div
            className="absolute inset-2 rounded-full overflow-hidden shadow-xl"
            style={{
              background: conicGradient,
              transform: `rotate(${rotation}deg)`,
              transition: wheelTransition,
            }}
          >
            {/* Segment Dividers */}
            {segments.map((_, i) => (
              <div
                key={`div-${i}`}
                className="absolute left-1/2 top-1/2 bg-black/25 origin-[0_0]"
                style={{
                  width: '1.5px',
                  height: '50%',
                  transform: `translateX(-0.75px) rotate(${i * SEG_ANGLE}deg)`,
                  marginLeft: '-0.75px',
                }}
              />
            ))}

            {/* Segment Labels */}
            {segments.map((seg, i) => (
              <WheelLabel key={i} seg={seg} index={i} wheelSize={wheelSize - 16} />
            ))}

            {/* Inner Dark Ring */}
            <div
              className="absolute left-1/2 top-1/2 rounded-full border-2 border-[#3B9EFF]/20"
              style={{
                width: '40%',
                height: '40%',
                transform: 'translate(-50%, -50%)',
                background: 'radial-gradient(circle, #0F172A 60%, #1E293B 100%)',
              }}
            />

            {/* Center Hub */}
            <div
              className="absolute left-1/2 top-1/2 rounded-full flex items-center justify-center border-2 border-[#3B9EFF]/50 shadow-lg shadow-[#3B9EFF]/20"
              style={{
                width: '28%',
                height: '28%',
                transform: 'translate(-50%, -50%)',
                background: 'linear-gradient(135deg, #1E293B, #0F172A)',
              }}
            >
              <Zap className="w-5 h-5 text-[#3B9EFF]" />
            </div>
          </div>

          {/* Outer Border Ring */}
          <div
            className="absolute inset-0 rounded-full border-[3px] border-[#3B9EFF]/30"
            style={{ boxShadow: '0 0 20px rgba(59, 158, 255, 0.15), inset 0 0 20px rgba(59, 158, 255, 0.05)' }}
          />

          {/* LED dots around the wheel */}
          {Array.from({ length: 24 }, (_, i) => {
            const angle = (i * 360) / 24;
            const rad = (angle * Math.PI) / 180;
            const outerR = wheelSize / 2 - 2;
            const x = Math.sin(rad) * outerR;
            const y = -Math.cos(rad) * outerR;
            return (
              <div
                key={`led-${i}`}
                className="absolute w-1.5 h-1.5 rounded-full"
                style={{
                  left: `calc(50% + ${x}px - 3px)`,
                  top: `calc(50% + ${y}px - 3px)`,
                  backgroundColor: i % 2 === 0 ? '#3B9EFF' : '#3B9EFF66',
                  boxShadow: i % 2 === 0 ? '0 0 4px #3B9EFF' : 'none',
                  transition: 'background-color 0.3s',
                }}
              />
            );
          })}
        </div>

        {/* Cost Label */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-[#64748B]">Cost per spin:</span>
          <span className="text-sm font-bold text-[#3B9EFF] tabular-nums">₹{SPIN_COST}</span>
        </div>
      </div>

      {/* Spin History */}
      {spinHistory.length > 0 && (
        <div className="px-4 pb-2">
          <div className="flex items-center gap-2 mb-1.5">
            <RotateCcw className="w-3 h-3 text-[#64748B]" />
            <span className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider">
              Recent Spins
            </span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
            {spinHistory.map((entry, i) => (
              <HistoryChip key={`${entry.value}-${i}`} entry={entry} />
            ))}
          </div>
        </div>
      )}

      {/* Spin Button */}
      <div className="p-4 pt-2 border-t border-white/5 bg-[#0F172A]/80 backdrop-blur-sm">
        <AnimatePresence mode="wait">
          {!isSpinning && canSpin && (
            <motion.button
              key="spin-btn"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={handleSpin}
              disabled={balance < SPIN_COST}
              className="relative w-full h-14 rounded-xl font-black text-base tracking-wide transition-all cursor-pointer disabled:cursor-not-allowed overflow-hidden"
            >
              {/* Animated pulsing background */}
              {balance >= SPIN_COST && (
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-[#3B9EFF] via-[#4DAAFF] to-[#3B9EFF]"
                  animate={{
                    scale: [1, 1.02, 1],
                  }}
                  transition={{
                    repeat: Infinity,
                    duration: 2,
                    ease: 'easeInOut',
                  }}
                />
              )}

              {/* Shimmer effect */}
              {balance >= SPIN_COST && (
                <motion.div
                  className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                  animate={{ x: ['-100%', '200%'] }}
                  transition={{ repeat: Infinity, duration: 2.5, ease: 'linear' }}
                />
              )}

              {/* Button content */}
              <span
                className={`relative z-10 flex items-center justify-center gap-2 ${
                  balance < SPIN_COST ? 'text-[#64748B]' : 'text-black'
                }`}
              >
                {balance < SPIN_COST ? (
                  <>Insufficient Balance</>
                ) : (
                  <>
                    <Sparkles className="w-5 h-5" />
                    SPIN FOR ₹{SPIN_COST}
                    <Sparkles className="w-5 h-5" />
                  </>
                )}
              </span>

              {/* Disabled state background */}
              {balance < SPIN_COST && (
                <div className="absolute inset-0 bg-[#1E293B] border border-white/5 rounded-xl" />
              )}
            </motion.button>
          )}

          {(isSpinning || !canSpin) && (
            <motion.div
              key="spinning"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="w-full h-14 bg-[#1E293B] border border-white/5 rounded-xl flex items-center justify-center gap-2"
            >
              {isSpinning ? (
                <>
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                  >
                    <Sparkles className="w-4 h-4 text-[#3B9EFF]" />
                  </motion.div>
                  <span className="text-sm font-semibold text-[#94A3B8]">Spinning...</span>
                </>
              ) : (
                <>
                  <Clock className="w-4 h-4 text-[#64748B]" />
                  <span className="text-sm font-semibold text-[#64748B]">Get ready...</span>
                </>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Result Overlay */}
      <AnimatePresence>
        {showResult && resultData && (
          <ResultOverlay result={resultData} onClose={() => setShowResult(false)} />
        )}
      </AnimatePresence>

    </div>
  );
}
