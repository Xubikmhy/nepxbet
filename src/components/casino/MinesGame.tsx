'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Wallet, Bomb, Diamond, RotateCcw, Minus, Plus, Trophy, Sparkles,
} from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { apiFetch } from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

type CellState = 'hidden' | 'revealed' | 'exploded';

interface CellData {
  id: number;
  isMine: boolean;
  state: CellState;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const GRID_SIZE = 5;
const TOTAL_CELLS = GRID_SIZE * GRID_SIZE;
const MIN_MINES = 1;
const MAX_MINES = 24;

// ─── Payout Calculator ───────────────────────────────────────────────────────

function calculateMultiplier(revealed: number, totalMines: number): number {
  const safeTiles = TOTAL_CELLS - totalMines;
  if (revealed === 0 || safeTiles === 0) return 1.0;
  // House edge: 3%
  const raw = safeTiles / (safeTiles - revealed + 1);
  return Math.floor(raw * 97) / 100;
}

// ─── Generate Grid ────────────────────────────────────────────────────────────

function generateGrid(mineCount: number): CellData[] {
  const cells: CellData[] = Array.from({ length: TOTAL_CELLS }, (_, i) => ({
    id: i,
    isMine: false,
    state: 'hidden',
  }));

  // Place mines randomly
  const indices = Array.from({ length: TOTAL_CELLS }, (_, i) => i);
  for (let i = indices.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indices[i], indices[j]] = [indices[j], indices[i]];
  }
  const mineIndices = new Set(indices.slice(0, mineCount));
  cells.forEach((cell) => {
    if (mineIndices.has(cell.id)) cell.isMine = true;
  });

  return cells;
}

// ─── Gem/Safe Tile Component ─────────────────────────────────────────────────

function SafeTile({ revealed, onClick, delay }: { revealed: boolean; onClick: () => void; delay: number }) {
  return (
    <motion.button
      initial={{ opacity: 0, scale: 0.8 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.2, delay: delay * 0.03 }}
      whileTap={{ scale: 0.9 }}
      onClick={onClick}
      disabled={revealed}
      className={`w-full aspect-square rounded-lg flex items-center justify-center transition-all duration-200 cursor-pointer
        ${revealed
          ? 'bg-[#22C55E]/20 border border-[#22C55E]/40'
          : 'bg-[#1E293B] border border-white/10 hover:border-[#22C55E]/40 hover:bg-[#22C55E]/10'
        }`}
    >
      {revealed ? (
        <motion.div initial={{ scale: 0, rotate: -180 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', damping: 15 }}>
          <Diamond className="w-5 h-5 sm:w-6 sm:h-6 text-[#22C55E]" />
        </motion.div>
      ) : (
        <div className="w-3 h-3 rounded-sm bg-white/10" />
      )}
    </motion.button>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function MinesGame() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const balance = useUserStore((s) => s.balance);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const closeCasinoGame = useUIStore((s) => s.closeCasinoGame);
  const addToast = useUIStore((s) => s.addToast);

  // Game state
  const [mineCount, setMineCount] = useState(3);
  const [betAmount, setBetAmount] = useState(100);
  const [grid, setGrid] = useState<CellData[]>([]);
  const [gamePhase, setGamePhase] = useState<'betting' | 'playing' | 'won' | 'lost'>('betting');
  const [revealedCount, setRevealedCount] = useState(0);
  const [history, setHistory] = useState<Array<{ mines: number; revealed: number; won: boolean; payout: number; multiplier?: number }>>([]);

  // Derived state - no useEffect needed
  const multiplier = gamePhase === 'playing' ? calculateMultiplier(revealedCount, mineCount) : 1.0;
  const nextPayout = gamePhase === 'playing' ? Math.floor(betAmount * multiplier * 100) / 100 : 0;

  // Refs for game loop
  const balanceRef = useRef(balance);
  const betAmountRef = useRef(betAmount);
  const mineCountRef = useRef(mineCount);
  useEffect(() => { balanceRef.current = balance; }, [balance]);
  useEffect(() => { betAmountRef.current = betAmount; }, [betAmount]);
  useEffect(() => { mineCountRef.current = mineCount; }, [mineCount]);

  // ─── Start Game ─────────────────────────────────────────────────────────
  const handleStartGame = useCallback(() => {
    if (!isAuthenticated) {
      addToast({ type: 'warning', title: 'Login Required', message: 'Please sign in to play' });
      return;
    }
    if (balance < betAmount) {
      addToast({ type: 'error', title: 'Insufficient Balance', message: `Need ₹${betAmount}, have ₹${balance}` });
      return;
    }

    updateBalance(balance - betAmount);
    const newGrid = generateGrid(mineCount);
    setGrid(newGrid);
    setRevealedCount(0);
    setGamePhase('playing');
    addToast({ type: 'info', title: 'Game Started', message: `${mineCount} mines hidden. Good luck!` });
  }, [isAuthenticated, balance, betAmount, mineCount, updateBalance, addToast]);

  // ─── Reveal Tile ─────────────────────────────────────────────────────────
  const handleReveal = useCallback((cellId: number) => {
    if (gamePhase !== 'playing') return;
    const cell = grid[cellId];
    if (!cell || cell.state !== 'hidden') return;

    if (cell.isMine) {
      // BOOM! Player lost
      const newGrid = grid.map((c) => {
        if (c.isMine) return { ...c, state: 'exploded' as CellState };
        return c;
      });
      setGrid(newGrid);
      setGamePhase('lost');

      addToast({ type: 'error', title: '💥 Boom!', message: `Hit a mine! Lost ₹${betAmountRef.current}` });

      setHistory((prev) => [{ mines: mineCountRef.current, revealed: revealedCount, won: false, payout: 0 }, ...prev.slice(0, 14)]);

      // Save result to server (fire-and-forget)
      apiFetch('/api/casino/game', {
        method: 'POST',
        body: JSON.stringify({
          gameType: 'mines',
          betAmount: betAmountRef.current,
          multiplier: 0,
          payout: 0,
          won: false,
        }),
      });
      useUserStore.getState().refreshBalance();
      return;
    }

    // Safe tile revealed
    const newRevealed = revealedCount + 1;
    setGrid((prev) => prev.map((c) => c.id === cellId ? { ...c, state: 'revealed' as CellState } : c));
    setRevealedCount(newRevealed);

    // Check if all safe tiles revealed
    const safeTiles = TOTAL_CELLS - mineCountRef.current;
    if (newRevealed >= safeTiles) {
      const mult = calculateMultiplier(newRevealed, mineCountRef.current);
      const payout = Math.floor(betAmountRef.current * mult * 100) / 100;
      updateBalance(balanceRef.current + payout);
      setGamePhase('won');

      addToast({ type: 'success', title: '🏆 All Clear!', message: `Won ₹${payout.toFixed(0)} (${mult.toFixed(2)}x)` });

      setHistory((prev) => [{ mines: mineCountRef.current, revealed: newRevealed, won: true, payout, multiplier: mult }, ...prev.slice(0, 14)]);

      // Save result to server (fire-and-forget)
      apiFetch('/api/casino/game', {
        method: 'POST',
        body: JSON.stringify({
          gameType: 'mines',
          betAmount: betAmountRef.current,
          multiplier: mult,
          payout,
          won: true,
        }),
      });
      useUserStore.getState().refreshBalance();
    }
  }, [gamePhase, grid, revealedCount, mineCount, betAmount, updateBalance, addToast]);

  // ─── Cash Out ────────────────────────────────────────────────────────────
  const handleCashOut = useCallback(() => {
    if (gamePhase !== 'playing' || revealedCount === 0) return;
    const payout = nextPayout;
    if (payout <= 0) return;

    updateBalance(balanceRef.current + payout);
    setGamePhase('won');

    addToast({ type: 'success', title: 'Cashed Out!', message: `₹${payout.toFixed(0)} at ${multiplier.toFixed(2)}x` });

    setHistory((prev) => [{ mines: mineCountRef.current, revealed: revealedCount, won: true, payout, multiplier }, ...prev.slice(0, 14)]);

    // Save result to server (fire-and-forget)
    apiFetch('/api/casino/game', {
      method: 'POST',
      body: JSON.stringify({
        gameType: 'mines',
        betAmount: betAmountRef.current,
        multiplier,
        payout,
        won: true,
      }),
    });
    useUserStore.getState().refreshBalance();
  }, [gamePhase, revealedCount, nextPayout, multiplier, updateBalance, addToast]);

  // ─── Reset Game ─────────────────────────────────────────────────────────
  const handleNewGame = useCallback(() => {
    setGrid([]);
    setRevealedCount(0);
    setGamePhase('betting');
  }, []);

  const quickBets = [10, 50, 100, 500, 1000];
  const safeTiles = TOTAL_CELLS - mineCount;
  const progressPct = safeTiles > 0 ? (revealedCount / safeTiles) * 100 : 0;

  // ─── Not Authenticated ────────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
        <Wallet className="w-12 h-12 text-[#64748B]" />
        <p className="text-sm text-[#94A3B8]">Login to play Mines</p>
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
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
        <button onClick={closeCasinoGame} className="w-9 h-9 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
          <X className="w-4 h-4 text-[#94A3B8]" />
        </button>
        <div className="flex items-center gap-2">
          <Bomb className="w-4 h-4 text-[#FF4444]" />
          <span className="text-sm font-bold text-white">MINES</span>
        </div>
        <div className="flex items-center gap-1.5 bg-[#1E293B] px-3 py-1.5 rounded-lg">
          <Wallet className="w-3.5 h-3.5 text-[#3B9EFF]" />
          <span className="text-xs font-bold text-[#3B9EFF] tabular-nums">₹{balance.toLocaleString('en-IN')}</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 py-4 space-y-4">

        {/* Multiplier & Cash Out Display */}
        {gamePhase === 'playing' && (
          <div className="bg-[#1E293B] rounded-xl border border-white/5 p-4">
            <div className="flex items-center justify-between mb-2">
              <div>
                <p className="text-[10px] text-[#64748B] uppercase tracking-wider">Current Multiplier</p>
                <p className="text-3xl font-black tabular-nums" style={{ color: '#22C55E' }}>{multiplier.toFixed(2)}x</p>
              </div>
              <motion.button
                whileTap={{ scale: 0.95 }}
                onClick={handleCashOut}
                disabled={revealedCount === 0}
                className="px-5 h-12 rounded-xl flex items-center justify-center gap-2 font-bold text-black transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                style={{ background: 'linear-gradient(135deg, #3B9EFF, #2B7FD4)' }}
              >
                <Sparkles className="w-5 h-5" />
                ₹{nextPayout.toFixed(0)}
              </motion.button>
            </div>
            {/* Progress bar */}
            <div className="h-1.5 bg-[#0F172A] rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-[#22C55E] rounded-full"
                animate={{ width: `${Math.min(progressPct, 100)}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <p className="text-[10px] text-[#64748B] mt-1">{revealedCount}/{safeTiles} safe tiles revealed</p>
          </div>
        )}

        {/* Won/Lost Overlay */}
        <AnimatePresence mode="wait">
          {gamePhase === 'won' && (
            <motion.div
              key="won"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="bg-[#22C55E]/10 border border-[#22C55E]/20 rounded-xl p-6 flex flex-col items-center gap-2"
            >
              <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', damping: 12 }}>
                <Trophy className="w-12 h-12 text-[#22C55E]" />
              </motion.div>
              <p className="text-lg font-black text-[#22C55E]">YOU WON!</p>
              <p className="text-sm text-white">₹{nextPayout.toFixed(0)} at {multiplier.toFixed(2)}x</p>
              <button onClick={handleNewGame} className="mt-2 px-6 py-2 bg-[#22C55E] text-black font-bold rounded-lg cursor-pointer hover:bg-[#1FAD58] transition-colors">
                Play Again
              </button>
            </motion.div>
          )}
          {gamePhase === 'lost' && (
            <motion.div
              key="lost"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="bg-red-500/10 border border-red-500/20 rounded-xl p-6 flex flex-col items-center gap-2"
            >
              <Bomb className="w-12 h-12 text-[#FF4444]" />
              <p className="text-lg font-black text-[#FF4444]">BOOM!</p>
              <p className="text-sm text-white">Hit a mine on tile #{revealedCount + 1}</p>
              <button onClick={handleNewGame} className="mt-2 px-6 py-2 bg-[#FF4444] text-white font-bold rounded-lg cursor-pointer hover:bg-[#E53E3E] transition-colors">
                Try Again
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mine Counter */}
        <div className="bg-[#1E293B] rounded-xl border border-white/5 p-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bomb className="w-4 h-4 text-[#FF4444]" />
              <span className="text-xs font-medium text-[#94A3B8]">Mines</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMineCount(Math.max(MIN_MINES, mineCount - 1))}
                disabled={gamePhase !== 'betting'}
                className="w-8 h-8 rounded-lg bg-[#0F172A] flex items-center justify-center text-white disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="text-lg font-bold text-white tabular-nums w-8 text-center">{mineCount}</span>
              <button
                onClick={() => setMineCount(Math.min(MAX_MINES, mineCount + 1))}
                disabled={gamePhase !== 'betting'}
                className="w-8 h-8 rounded-lg bg-[#0F172A] flex items-center justify-center text-white disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="mt-2 h-1 bg-[#0F172A] rounded-full overflow-hidden">
            <div className="h-full bg-[#FF4444] rounded-full transition-all duration-200" style={{ width: `${(mineCount / TOTAL_CELLS) * 100}%` }} />
          </div>
          <div className="flex justify-between mt-1">
            <span className="text-[9px] text-[#64748B]">Safe: {safeTiles}</span>
            <span className="text-[9px] text-[#64748B]">House Edge: 3%</span>
          </div>
        </div>

        {/* Game Grid */}
        <div className="grid grid-cols-5 gap-2 max-w-[320px] mx-auto">
          {gamePhase === 'betting' ? (
            // Show placeholder grid
            Array.from({ length: TOTAL_CELLS }).map((_, i) => (
              <div key={i} className="w-full aspect-square rounded-lg bg-[#1E293B] border border-white/5 flex items-center justify-center">
                <div className="w-3 h-3 rounded-sm bg-white/5" />
              </div>
            ))
          ) : (
            grid.map((cell) => {
              if (cell.state === 'exploded') {
                return (
                  <motion.div
                    key={cell.id}
                    initial={{ scale: 0.5 }}
                    animate={{ scale: 1 }}
                    className="w-full aspect-square rounded-lg bg-red-500/30 border-2 border-red-500 flex items-center justify-center"
                  >
                    <Bomb className="w-5 h-5 sm:w-6 sm:h-6 text-[#FF4444]" />
                  </motion.div>
                );
              }
              return (
                <SafeTile
                  key={cell.id}
                  revealed={cell.state === 'revealed'}
                  onClick={() => handleReveal(cell.id)}
                  delay={cell.id}
                />
              );
            })
          )}
        </div>

        {/* Bet Controls */}
        <div className="space-y-3">
          <div className="flex gap-2">
            <div className="flex-1 relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748B]">₹</span>
              <input
                type="number"
                value={betAmount}
                onChange={(e) => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))}
                disabled={gamePhase !== 'betting'}
                className="w-full h-11 bg-[#0F172A] border border-white/10 rounded-lg pl-7 pr-3 text-sm text-white font-semibold tabular-nums focus:outline-none focus:border-[#1C6FBF]/50 disabled:opacity-50"
              />
            </div>
            <button onClick={() => setBetAmount(Math.floor(balance))} className="px-3 h-11 bg-white/5 hover:bg-white/10 text-[10px] font-semibold text-[#94A3B8] rounded-lg transition-colors cursor-pointer">MAX</button>
          </div>

          <div className="flex gap-1.5">
            {quickBets.map((amt) => (
              <button
                key={amt}
                onClick={() => setBetAmount(amt)}
                className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${betAmount === amt ? 'bg-[#1C6FBF] text-white' : 'bg-white/5 text-[#94A3B8] hover:bg-white/10 hover:text-white'}`}
              >
                {amt >= 1000 ? `${amt / 1000}K` : amt}
              </button>
            ))}
          </div>

          <motion.button
            whileTap={{ scale: 0.98 }}
            onClick={handleStartGame}
            disabled={gamePhase !== 'betting' || balance < betAmount}
            className={`w-full h-14 rounded-xl flex items-center justify-center gap-2 text-sm font-bold transition-colors cursor-pointer disabled:cursor-not-allowed ${
              gamePhase !== 'betting'
                ? 'bg-[#334155] text-[#64748B]'
                : 'bg-emerald-600 hover:bg-emerald-500 text-white disabled:bg-white/5 disabled:text-[#64748B]'
            }`}
          >
            {gamePhase === 'betting' ? (
              <>
                <Bomb className="w-5 h-5" />
                START GAME ₹{betAmount.toLocaleString('en-IN')}
              </>
            ) : (
              <>
                <RotateCcw className="w-5 h-5 animate-spin" />
                GAME IN PROGRESS...
              </>
            )}
          </motion.button>

          {/* Next payout preview */}
          <div className="flex items-center justify-center gap-4 text-[10px] text-[#64748B]">
            <span>
              Next: <span className="text-[#22C55E] font-semibold">+₹{Math.floor(betAmount * calculateMultiplier((revealedCount || 1) + 1, mineCount)).toLocaleString('en-IN')}</span>
            </span>
            <span>
              Max: <span className="text-[#3B9EFF] font-semibold">{calculateMultiplier(safeTiles, mineCount).toFixed(2)}x</span>
            </span>
          </div>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div>
            <div className="flex items-center gap-2 mb-2 px-1">
              <RotateCcw className="w-3 h-3 text-[#64748B]" />
              <span className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider">Recent Games</span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {history.map((h, i) => (
                <div key={`${i}-${h.revealed}`} className={`shrink-0 flex flex-col items-center gap-0.5 px-2 py-1 rounded-lg text-[10px] font-bold ${
                  h.won ? 'bg-[#22C55E]/10 border border-[#22C55E]/20 text-[#22C55E]' : 'bg-red-500/10 border border-red-500/20 text-red-400'
                }`}>
                  <span>{h.won ? `${h.multiplier || 'W'}` : `${h.revealed}/${h.mines}`}</span>
                  <span className="text-[8px] text-[#64748B]">{h.mines}💣</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
