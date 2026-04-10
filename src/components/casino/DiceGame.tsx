'use client';

import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  Dice1,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Trophy,
  Zap,
} from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { addCasinoGameResult } from '@/lib/localStorage';

// ─── Types ────────────────────────────────────────────────────────────────────

type Direction = 'over' | 'under';

interface RollResult {
  target: number;
  direction: Direction;
  bet: number;
  roll: number;
  payout: number;
  multiplier: number;
  won: boolean;
}

// ─── Crypto RNG ──────────────────────────────────────────────────────────────

function rollDice(): number {
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return (arr[0] / 0xFFFFFFFF) * 100;
}

// ─── Payout Calculator ───────────────────────────────────────────────────────

function calcPayout(target: number, direction: Direction): number {
  const winChance = direction === 'over'
    ? (100 - target) / 100
    : target / 100;
  if (winChance <= 0) return 0;
  return Math.floor((99 / (winChance * 100)) * 10000) / 10000;
}

function calcWinChance(target: number, direction: Direction): number {
  return direction === 'over'
    ? Math.max(0, 100 - target)
    : Math.max(0, target);
}

// ─── Roll Chip ───────────────────────────────────────────────────────────────

function RollChip({ result }: { result: RollResult }) {
  return (
    <div className={`shrink-0 flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg ${
      result.won ? 'bg-[#22C55E]/10 border border-[#22C55E]/20' : 'bg-red-500/10 border border-red-500/20'
    }`}>
      <span className={`text-[11px] font-bold tabular-nums ${result.won ? 'text-[#22C55E]' : 'text-red-400'}`}>
        {result.roll.toFixed(2)}
      </span>
      <span className="text-[8px] text-[#64748B]">
        {result.direction === 'over' ? '>' : '<'}{result.target}
      </span>
    </div>
  );
}

// ─── Custom Slider ───────────────────────────────────────────────────────────

function DiceSlider({
  value,
  onChange,
  direction,
  disabled,
}: {
  value: number;
  onChange: (v: number) => void;
  direction: Direction;
  disabled: boolean;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const winChance = calcWinChance(value, direction);

  const handleInteraction = useCallback((clientX: number) => {
    if (!trackRef.current || disabled) return;
    const rect = trackRef.current.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    onChange(Math.round(pct));
  }, [disabled, onChange]);

  useEffect(() => {
    const handleMove = (e: MouseEvent | TouchEvent) => {
      if (!dragging.current) return;
      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      handleInteraction(clientX);
    };
    const handleUp = () => { dragging.current = false; };

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseup', handleUp);
    window.addEventListener('touchmove', handleMove);
    window.addEventListener('touchend', handleUp);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchmove', handleMove);
      window.removeEventListener('touchend', handleUp);
    };
  }, [handleInteraction]);

  // Win zone: green, lose zone: red
  const winStart = direction === 'over' ? value : 0;
  const winEnd = direction === 'over' ? 100 : value;

  return (
    <div className="relative px-1 py-3">
      <div
        ref={trackRef}
        className="relative h-3 rounded-full cursor-pointer select-none"
        onMouseDown={(e) => { dragging.current = true; handleInteraction(e.clientX); }}
        onTouchStart={(e) => { dragging.current = true; handleInteraction(e.touches[0].clientX); }}
      >
        {/* Base track (lose zone) */}
        <div className="absolute inset-0 rounded-full bg-red-500/30" />
        {/* Win zone */}
        <div
          className="absolute inset-y-0 rounded-full bg-[#22C55E]/40"
          style={{ left: `${winStart}%`, right: `${100 - winEnd}%` }}
        />
        {/* Target line */}
        <div
          className="absolute top-1/2 -translate-y-1/2 w-0.5 h-5 bg-white rounded-full -translate-x-1/2"
          style={{ left: `${value}%` }}
        />
        {/* Thumb */}
        <div
          className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-6 h-6 rounded-full bg-white
                     shadow-lg shadow-black/30 border-2 border-[#1C6FBF] flex items-center justify-center
                     transition-transform active:scale-110"
          style={{ left: `${value}%` }}
        >
          <span className="text-[8px] font-black text-[#1C6FBF]">{value}</span>
        </div>
      </div>
      {/* Labels */}
      <div className="flex justify-between mt-2 px-0.5">
        <span className="text-[10px] text-[#64748B] tabular-nums">0</span>
        <span className="text-[10px] font-bold text-white tabular-nums">
          Target: {value}
        </span>
        <span className="text-[10px] text-[#64748B] tabular-nums">100</span>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function DiceGame() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const userId = useUserStore((s) => s.userId);
  const username = useUserStore((s) => s.username);
  const balance = useUserStore((s) => s.balance);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const closeCasinoGame = useUIStore((s) => s.closeCasinoGame);
  const addToast = useUIStore((s) => s.addToast);

  // Game state
  const [target, setTarget] = useState(50);
  const [direction, setDirection] = useState<Direction>('over');
  const [betAmount, setBetAmount] = useState(100);
  const [isRolling, setIsRolling] = useState(false);
  const [displayRoll, setDisplayRoll] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<RollResult | null>(null);
  const [history, setHistory] = useState<RollResult[]>([]);

  const rollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Derived values
  const payout = useMemo(() => calcPayout(target, direction), [target, direction]);
  const winChance = useMemo(() => calcWinChance(target, direction), [target, direction]);

  // ─── Perform Roll ──────────────────────────────────────────────────────
  const performRoll = useCallback(() => {
    if (!isAuthenticated || balance < betAmount) return;

    // Deduct bet
    updateBalance(balance - betAmount);
    setIsRolling(true);
    setLastResult(null);
    setDisplayRoll(0);

    // Animate rolling numbers
    let ticks = 0;
    rollIntervalRef.current = setInterval(() => {
      setDisplayRoll(Math.random() * 100);
      ticks++;
      if (ticks >= 25) {
        if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);

        // Final roll
        const result = rollDice();
        setDisplayRoll(result);

        const won = direction === 'over'
          ? result > target
          : result < target;

        const finalPayout = won ? Math.floor(betAmount * payout * 100) / 100 : 0;

        const rollResult: RollResult = {
          target,
          direction,
          bet: betAmount,
          roll: result,
          payout: finalPayout,
          multiplier: payout,
          won,
        };

        setLastResult(rollResult);
        setHistory((prev) => [rollResult, ...prev.slice(0, 19)]);
        setIsRolling(false);

        if (won) {
          updateBalance(balance - betAmount + finalPayout);
          addToast({
            type: 'success',
            title: 'You Won!',
            message: `Rolled ${result.toFixed(2)} — Won ₹${finalPayout.toLocaleString('en-IN')}`,
          });
        } else {
          addToast({
            type: 'error',
            title: 'You Lost',
            message: `Rolled ${result.toFixed(2)} — Lost ₹${betAmount}`,
          });
        }

        // Save result
        addCasinoGameResult({
          userId,
          username,
          game: 'dice',
          bet: betAmount,
          multiplier: won ? payout : 0,
          payout: finalPayout,
          diceTarget: target,
          diceDirection: direction,
          diceRoll: result,
          won,
        });
      }
    }, 60);
  }, [isAuthenticated, balance, betAmount, target, direction, payout, userId, username, updateBalance, addToast]);

  // Cleanup interval
  useEffect(() => {
    return () => {
      if (rollIntervalRef.current) clearInterval(rollIntervalRef.current);
    };
  }, []);

  // ─── Quick bets ────────────────────────────────────────────────────────
  const quickBets = [10, 50, 100, 500, 1000];

  // ─── Not Authenticated Guard ────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
        <Wallet className="w-12 h-12 text-[#64748B]" />
        <p className="text-sm text-[#94A3B8]">Login to play Dice</p>
        <button
          onClick={() => { closeCasinoGame(); useUIStore.getState().openLogin(); }}
          className="px-6 py-2.5 bg-[#1C6FBF] hover:bg-[#165AA7] text-white text-sm font-semibold rounded-lg transition-colors cursor-pointer"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full">
      {/* ─── Header ─────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <button
          onClick={closeCasinoGame}
          className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4 text-[#94A3B8]" />
        </button>
        <div className="flex items-center gap-2">
          <Dice1 className="w-4 h-4 text-[#FFB800]" />
          <span className="text-sm font-bold text-white">DICE</span>
        </div>
        <div className="flex items-center gap-1.5 bg-[#1E293B] px-3 py-1.5 rounded-lg">
          <Wallet className="w-3.5 h-3.5 text-[#FFB800]" />
          <span className="text-xs font-bold text-[#FFB800] tabular-nums">₹{balance.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* ─── Main Area ──────────────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 space-y-5">

        {/* Roll Result Display */}
        <motion.div
          className="relative bg-[#1E293B] rounded-2xl border border-white/5 p-6 flex flex-col items-center gap-3 min-h-[160px] justify-center overflow-hidden"
        >
          {/* Background decoration */}
          <div className="absolute inset-0 opacity-30">
            <div className={`absolute inset-0 bg-gradient-to-b ${
              lastResult?.won ? 'from-[#22C55E]/5 to-transparent' : lastResult ? 'from-red-500/5 to-transparent' : 'from-white/[0.02] to-transparent'
            }`} />
          </div>

          <div className="relative z-10 flex flex-col items-center gap-2">
            {/* Main number */}
            <AnimatePresence mode="wait">
              {displayRoll !== null ? (
                <motion.div
                  key={isRolling ? 'rolling' : 'result'}
                  initial={{ scale: 0.5, opacity: 0 }}
                  animate={{
                    scale: isRolling ? 1 : [0.5, 1.15, 1],
                    opacity: 1,
                  }}
                  transition={{ duration: isRolling ? 0.1 : 0.4, ease: 'easeOut' }}
                  className={`text-5xl sm:text-6xl font-black tabular-nums ${
                    isRolling
                      ? 'text-white'
                      : lastResult?.won
                        ? 'text-[#22C55E]'
                        : lastResult
                          ? 'text-red-400'
                          : 'text-white'
                  }`}
                >
                  {displayRoll.toFixed(2)}
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="text-5xl sm:text-6xl font-black text-[#475569] tabular-nums"
                >
                  0.00
                </motion.div>
              )}
            </AnimatePresence>

            {/* Win/Loss Banner */}
            <AnimatePresence>
              {lastResult && !isRolling && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="flex flex-col items-center gap-1"
                >
                  {lastResult.won ? (
                    <>
                      <div className="flex items-center gap-1.5 bg-[#22C55E]/20 px-3 py-1 rounded-full">
                        <Trophy className="w-3.5 h-3.5 text-[#22C55E]" />
                        <span className="text-xs font-bold text-[#22C55E]">
                          YOU WON +₹{lastResult.payout.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </>
                  ) : (
                    <div className="flex items-center gap-1.5 bg-red-500/20 px-3 py-1 rounded-full">
                      <X className="w-3.5 h-3.5 text-red-400" />
                      <span className="text-xs font-bold text-red-400">
                        YOU LOST -₹{lastResult.bet.toLocaleString('en-IN')}
                      </span>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {displayRoll === null && (
              <span className="text-xs text-[#64748B]">Set your target and roll the dice</span>
            )}
          </div>
        </motion.div>

        {/* ─── Direction Toggle ─────────────────────────────────────────── */}
        <div className="grid grid-cols-2 gap-2">
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setDirection('over')}
            className={`h-12 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer border ${
              direction === 'over'
                ? 'bg-[#1C6FBF] border-[#1C6FBF] text-white'
                : 'bg-[#1E293B] border-white/5 text-[#94A3B8] hover:border-white/10'
            }`}
          >
            <ChevronUp className="w-4 h-4" />
            <span className="text-sm font-bold">ROLL OVER</span>
          </motion.button>
          <motion.button
            whileTap={{ scale: 0.97 }}
            onClick={() => setDirection('under')}
            className={`h-12 rounded-xl flex items-center justify-center gap-2 transition-all cursor-pointer border ${
              direction === 'under'
                ? 'bg-[#1C6FBF] border-[#1C6FBF] text-white'
                : 'bg-[#1E293B] border-white/5 text-[#94A3B8] hover:border-white/10'
            }`}
          >
            <ChevronDown className="w-4 h-4" />
            <span className="text-sm font-bold">ROLL UNDER</span>
          </motion.button>
        </div>

        {/* ─── Target Slider ────────────────────────────────────────────── */}
        <div className="bg-[#1E293B] rounded-xl border border-white/5 p-4">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-[#94A3B8]">Target Number</span>
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-[#22C55E]" />
                <span className="text-[10px] text-[#64748B]">Win: {winChance.toFixed(1)}%</span>
              </div>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 rounded-full bg-red-500" />
                <span className="text-[10px] text-[#64748B]">Lose: {(100 - winChance).toFixed(1)}%</span>
              </div>
            </div>
          </div>

          <DiceSlider
            value={target}
            onChange={setTarget}
            direction={direction}
            disabled={isRolling}
          />

          {/* Payout display */}
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-white/5">
            <div className="flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-[#FFB800]" />
              <span className="text-xs text-[#94A3B8]">Payout</span>
            </div>
            <span className="text-lg font-black text-[#FFB800] tabular-nums">{payout.toFixed(2)}x</span>
          </div>
        </div>

        {/* ─── Bet Controls ─────────────────────────────────────────────── */}
        <div className="space-y-3">
          {/* Bet Input */}
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748B]">₹</span>
              <input
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))}
                disabled={isRolling}
                className="w-full h-11 bg-[#0F172A] border border-white/10 rounded-lg pl-7 pr-3 text-sm text-white font-semibold
                           tabular-nums focus:outline-none focus:border-[#1C6FBF]/50 disabled:opacity-50"
              />
            </div>
            <button
              onClick={() => setBetAmount(Math.floor(balance))}
              className="px-3 h-11 bg-white/5 hover:bg-white/10 text-[10px] font-semibold text-[#94A3B8] rounded-lg transition-colors cursor-pointer"
            >
              MAX
            </button>
          </div>

          {/* Quick Bets */}
          <div className="flex gap-1.5">
            {quickBets.map((amt) => (
              <button
                key={amt}
                onClick={() => setBetAmount(amt)}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  betAmount === amt
                    ? 'bg-[#1C6FBF] text-white'
                    : 'bg-white/5 text-[#94A3B8] hover:bg-white/10 hover:text-white'
                }`}
              >
                {amt >= 1000 ? `${amt / 1000}K` : amt}
              </button>
            ))}
          </div>

          {/* Roll Button */}
          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={performRoll}
            disabled={isRolling || balance < betAmount}
            className={`w-full h-14 rounded-xl flex items-center justify-center gap-2 text-sm font-bold
                       transition-colors cursor-pointer disabled:cursor-not-allowed ${
              isRolling
                ? 'bg-[#1C6FBF]/50 text-white/70'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
            } disabled:bg-white/5 disabled:text-[#64748B]`}
          >
            {isRolling ? (
              <>
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
                >
                  <RotateCcw className="w-5 h-5" />
                </motion.div>
                ROLLING...
              </>
            ) : (
              <>
                <Dice1 className="w-5 h-5" />
                ROLL ₹{betAmount.toLocaleString('en-IN')}
                <span className="text-xs opacity-70 ml-1">
                  ({direction === 'over' ? '>' : '<'}{target})
                </span>
              </>
            )}
          </motion.button>

          {/* Potential Win Preview */}
          {!isRolling && betAmount > 0 && (
            <div className="flex items-center justify-center gap-4 text-[10px] text-[#64748B]">
              <span>
                Win: <span className="text-[#22C55E] font-semibold">+₹{Math.floor(betAmount * payout).toLocaleString('en-IN')}</span>
              </span>
              <span>
                Chance: <span className="text-white font-semibold">{winChance.toFixed(1)}%</span>
              </span>
            </div>
          )}
        </div>

        {/* ─── Recent Rolls ─────────────────────────────────────────────── */}
        {history.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2 px-1">
              <RotateCcw className="w-3 h-3 text-[#64748B]" />
              <span className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider">
                Recent Rolls
              </span>
              <span className="text-[10px] font-bold text-[#64748B] bg-white/5 px-1.5 py-0.5 rounded-full tabular-nums">
                {history.length}
              </span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {history.slice(0, 15).map((r, i) => (
                <RollChip key={`${r.roll}-${i}`} result={r} />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
