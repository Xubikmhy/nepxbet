'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  RotateCcw,
  TrendingUp,
  Plane,
  Clock,
} from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { apiFetch } from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

type GamePhase = 'waiting' | 'running' | 'crashed';

interface Pt { x: number; y: number; }

// ─── Crash Point Generator (House-Friendly Distribution) ──────────────────
// Distribution:
//   3%  → Instant Crash (1.00x)
//   40% → Small Wins (1.01x – 1.50x)
//   55% → Medium (1.51x – 10.00x)
//   2%  → Moon Shots (10.01x – 99.99x)

function generateCrashPoint(): number {
  const bytes = crypto.getRandomValues(new Uint32Array(2));
 const r = (bytes[0] % 10000) / 100;       // 0.00 – 99.99
  const inner = (bytes[1] % 10000) / 10000;  // 0.0000 – 0.9999

  // 3% instant crash
  if (r < 3) return 1.00;

  // 40% small wins (1.01 – 1.50)
  if (r < 43) return 1.01 + inner * 0.49;

  // 2% moon shots (10.00+)
  if (r > 98) return 10.00 + inner * 90;

  // 55% medium (1.51 – 10.00)
  return 1.51 + inner * 8.49;
}

// ─── Crash Chip ───────────────────────────────────────────────────────────────

function CrashChip({ point }: { point: number }) {
  const color = point >= 2 ? 'bg-[#22C55E] text-black' : point > 1 ? 'bg-[#3B9EFF] text-white' : 'bg-red-500 text-white';
  return (
    <span className={`${color} text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums whitespace-nowrap`}>
      {point.toFixed(2)}x
    </span>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function CrashGame() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const userId = useUserStore((s) => s.userId);
  const username = useUserStore((s) => s.username);
  const balance = useUserStore((s) => s.balance);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const closeCasinoGame = useUIStore((s) => s.closeCasinoGame);
  const addToast = useUIStore((s) => s.addToast);

  // Display state
  const [displayMultiplier, setDisplayMultiplier] = useState(1.0);
  const [displayPhase, setDisplayPhase] = useState<GamePhase>('waiting');
  const [countdown, setCountdown] = useState(5);
  const [betAmount, setBetAmount] = useState(100);
  const [hasBet, setHasBet] = useState(false);
  const [cashedOut, setCashedOut] = useState(false);
  const [cashOutMultiplier, setCashOutMultiplier] = useState(0);
  const [lastCrashPoint, setLastCrashPoint] = useState<number | null>(null);
  const [recentCrashes, setRecentCrashes] = useState<Array<{ crashPoint: number }>>([]);

  // Refs for all mutable game state
  const phaseRef = useRef<GamePhase>('waiting');
  const crashPointRef = useRef(1.0);
  const multiplierRef = useRef(1.0);
  const startTimeRef = useRef(0);
  const betRef = useRef(0);
  const cashedOutRef = useRef(false);
  const rafRef = useRef<number>(0);
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pointsRef = useRef<Pt[]>([]);

  // ─── Load recent crashes from server ───────────────────────────────────
  useEffect(() => {
    async function loadHistory() {
      const { data } = await apiFetch('/api/casino/game?gameType=crash&limit=15');
      if (Array.isArray(data)) {
        const history = data.map((g: { crashPoint: number | null }) => ({ crashPoint: g.crashPoint ?? 1.0 }));
        setRecentCrashes(history);
      }
    }
    loadHistory();
  }, []);

  // ─── Draw Canvas ────────────────────────────────────────────────────────
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const w = rect.width;
    const h = rect.height;
    const pad = 40;

    ctx.fillStyle = '#0D1117';
    ctx.fillRect(0, 0, w, h);

    // Grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 5; i++) {
      const y = pad + ((h - 2 * pad) / 5) * i;
      ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(w - pad, y); ctx.stroke();
      const x = pad + ((w - 2 * pad) / 5) * i;
      ctx.beginPath(); ctx.moveTo(x, pad); ctx.lineTo(x, h - pad); ctx.stroke();
    }

    // Baseline
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(pad, h - pad); ctx.lineTo(w - pad, h - pad); ctx.stroke();

    const pts = pointsRef.current;
    if (pts.length < 2) return;

    const maxM = Math.max(2, ...pts.map((p) => p.y)) * 1.15;
    const maxT = Math.max(2, ...pts.map((p) => p.x)) * 1.1;
    const mapX = (t: number) => pad + (t / maxT) * (w - 2 * pad);
    const mapY = (m: number) => (h - pad) - (m / maxM) * (h - 2 * pad);

    const crashed = phaseRef.current === 'crashed';

    // Gradient fill under curve
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, crashed ? 'rgba(255,68,68,0.18)' : 'rgba(34,197,94,0.18)');
    grad.addColorStop(1, crashed ? 'rgba(255,68,68,0.0)' : 'rgba(34,197,94,0.0)');
    ctx.beginPath();
    ctx.moveTo(mapX(pts[0].x), h - pad);
    for (const p of pts) ctx.lineTo(mapX(p.x), mapY(p.y));
    ctx.lineTo(mapX(pts[pts.length - 1].x), h - pad);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Curve line
    ctx.strokeStyle = crashed ? '#FF4444' : '#22C55E';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = crashed ? 'rgba(255,68,68,0.6)' : 'rgba(34,197,94,0.6)';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(mapX(pts[0].x), mapY(pts[0].y));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(mapX(pts[i].x), mapY(pts[i].y));
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Plane emoji at current position
    const last = pts[pts.length - 1];
    ctx.font = '28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('✈️', mapX(last.x), mapY(last.y) - 8);
  }, []);

  // ─── Store references for callbacks needed by game loop ─────────────────
  const userIdRef = useRef(userId);
  const usernameRef = useRef(username);
  const addToastRef = useRef(addToast);
  const updateBalanceRef = useRef(updateBalance);
  const betAmountRef = useRef(betAmount);

  useEffect(() => { userIdRef.current = userId; }, [userId]);
  useEffect(() => { usernameRef.current = username; }, [username]);
  useEffect(() => { addToastRef.current = addToast; }, [addToast]);
  useEffect(() => { updateBalanceRef.current = updateBalance; }, [updateBalance]);
  useEffect(() => { betAmountRef.current = betAmount; }, [betAmount]);

  // ─── Game Loop (step-based: current * 1.005 every 100ms) ───────────────
  const lastTickRef = useRef(0);
  const gameLoopRef = useRef<() => void>(() => {});

  gameLoopRef.current = () => {
    if (phaseRef.current !== 'running') return;

    const now = performance.now();
    const elapsed = (now - startTimeRef.current) / 1000;

    // Step-based multiplier: current * 1.005 every 100ms
    const steps = Math.floor((now - startTimeRef.current) / 100);
    const mult = Math.pow(1.005, steps);
    multiplierRef.current = mult;

    const lastPt = pointsRef.current[pointsRef.current.length - 1];
    if (!lastPt || elapsed - lastPt.x > 0.06) {
      pointsRef.current.push({ x: elapsed, y: mult });
    }

    setDisplayMultiplier(mult);
    drawCanvas();

    if (mult >= crashPointRef.current) {
      // CRASH
      phaseRef.current = 'crashed';
      setDisplayPhase('crashed');
      setLastCrashPoint(crashPointRef.current);
      multiplierRef.current = crashPointRef.current;
      pointsRef.current.push({ x: elapsed, y: crashPointRef.current });
      drawCanvas();

      setRecentCrashes((prev) => [{ crashPoint: crashPointRef.current }, ...prev.slice(0, 19)]);

      // Handle lost bet
      if (betRef.current > 0 && !cashedOutRef.current) {
        apiFetch('/api/casino/game', {
          method: 'POST',
          body: JSON.stringify({
            gameType: 'crash',
            betAmount: betRef.current,
            multiplier: 0,
            payout: 0,
            crashPoint: crashPointRef.current,
            won: false,
          }),
        });
        useUserStore.getState().refreshBalance();
        addToastRef.current({
          type: 'error',
          title: 'Crashed!',
          message: `Crashed at ${crashPointRef.current.toFixed(2)}x — Lost ₹${betRef.current}`,
        });
      }

      setTimeout(() => beginWaitingPhase(), 2500);
      return;
    }

    rafRef.current = requestAnimationFrame(gameLoopRef.current);
  };

  // ─── Begin Running Phase ────────────────────────────────────────────────
  const beginRunningPhase = useCallback(() => {
    crashPointRef.current = generateCrashPoint();
    phaseRef.current = 'running';
    setDisplayPhase('running');
    multiplierRef.current = 1.0;
    startTimeRef.current = performance.now();
    pointsRef.current = [{ x: 0, y: 1.0 }];
    drawCanvas();
    rafRef.current = requestAnimationFrame(gameLoopRef.current);
  }, [drawCanvas]);

  // ─── Begin Waiting Phase ────────────────────────────────────────────────
  const beginWaitingPhase = useCallback(() => {
    phaseRef.current = 'waiting';
    setDisplayPhase('waiting');
    setDisplayMultiplier(1.0);
    setHasBet(false);
    setCashedOut(false);
    setCashOutMultiplier(0);
    betRef.current = 0;
    cashedOutRef.current = false;
    pointsRef.current = [];
    drawCanvas();

    let count = 5;
    setCountdown(count);
    countdownRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      if (count <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        beginRunningPhase();
      }
    }, 1000);
  }, [drawCanvas, beginRunningPhase]);

  // ─── Start the game cycle on mount ──────────────────────────────────────
  useEffect(() => {
    let count = 5;
    setCountdown(count);
    countdownRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      if (count <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        // Use the ref-based approach
        crashPointRef.current = generateCrashPoint();
        phaseRef.current = 'running';
        setDisplayPhase('running');
        multiplierRef.current = 1.0;
        startTimeRef.current = performance.now();
        pointsRef.current = [{ x: 0, y: 1.0 }];
        drawCanvas();
        rafRef.current = requestAnimationFrame(gameLoopRef.current);
      }
    }, 1000);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [drawCanvas]);

  // ─── Place Bet ──────────────────────────────────────────────────────────
  const handlePlaceBet = useCallback(() => {
    if (!isAuthenticated) {
      addToast({ type: 'warning', title: 'Login Required', message: 'Please sign in to play' });
      return;
    }
    if (balance < betAmount) {
      addToast({ type: 'error', title: 'Insufficient Balance', message: `Need ₹${betAmount}, have ₹${balance}` });
      return;
    }
    if (phaseRef.current !== 'waiting') return;

    updateBalance(balance - betAmount);
    betRef.current = betAmount;
    setHasBet(true);
    addToast({ type: 'info', title: 'Bet Placed', message: `₹${betAmount} on Crash` });
  }, [isAuthenticated, balance, betAmount, updateBalance, addToast]);

  // ─── Cash Out ───────────────────────────────────────────────────────────
  const handleCashOut = useCallback(() => {
    if (phaseRef.current !== 'running' || betRef.current === 0 || cashedOutRef.current) return;

    const mult = multiplierRef.current;
    const payout = Math.floor(betRef.current * mult * 100) / 100;

    cashedOutRef.current = true;
    setCashedOut(true);
    setCashOutMultiplier(mult);
    updateBalance(balance + payout);

    apiFetch('/api/casino/game', {
      method: 'POST',
      body: JSON.stringify({
        gameType: 'crash',
        betAmount: betRef.current,
        multiplier: mult,
        payout,
        crashPoint: crashPointRef.current,
        won: true,
      }),
    });
    useUserStore.getState().refreshBalance();
    addToast({
      type: 'success',
      title: 'Cashed Out!',
      message: `₹${betRef.current} × ${mult.toFixed(2)}x = ₹${payout.toFixed(0)}`,
    });
  }, [userId, username, balance, updateBalance, addToast]);

  const quickBets = [10, 50, 100, 500, 1000];
  const potentialWin = hasBet && !cashedOut
    ? Math.floor(betAmount * displayMultiplier * 100) / 100 : 0;

  // ─── Not Authenticated ──────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
        <Wallet className="w-12 h-12 text-[#64748B]" />
        <p className="text-sm text-[#94A3B8]">Login to play Crash</p>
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
          <Plane className="w-4 h-4 text-[#FF4444]" />
          <span className="text-sm font-bold text-white">CRASH</span>
        </div>
        <div className="flex items-center gap-1.5 bg-[#1E293B] px-3 py-1.5 rounded-lg">
          <Wallet className="w-3.5 h-3.5 text-[#3B9EFF]" />
          <span className="text-xs font-bold text-[#3B9EFF] tabular-nums">₹{balance.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative flex-1 min-h-0 p-2">
        <canvas ref={canvasRef} className="w-full h-full rounded-xl" style={{ background: '#0D1117' }} />
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            {displayPhase === 'waiting' && (
              <motion.div key="w" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="flex flex-col items-center gap-2">
                <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="text-4xl font-black text-white tabular-nums">{countdown}</motion.div>
                <div className="flex items-center gap-1.5 text-[#94A3B8] text-xs">
                  <Clock className="w-3.5 h-3.5" /> Next round starting...
                </div>
              </motion.div>
            )}
            {displayPhase === 'running' && (
              <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-1">
                {cashedOut ? (
                  <>
                    <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-4xl sm:text-5xl font-black text-[#22C55E] tabular-nums">{cashOutMultiplier.toFixed(2)}x</motion.div>
                    <div className="bg-[#22C55E]/20 px-3 py-1 rounded-full">
                      <span className="text-xs font-bold text-[#22C55E]">Cashed Out ₹{Math.floor(betAmount * cashOutMultiplier).toLocaleString('en-IN')}</span>
                    </div>
                  </>
                ) : (
                  <motion.div className="text-4xl sm:text-5xl font-black tabular-nums" style={{ color: '#22C55E' }}>{displayMultiplier.toFixed(2)}x</motion.div>
                )}
              </motion.div>
            )}
            {displayPhase === 'crashed' && (
              <motion.div key="c" initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2">
                <div className="text-4xl sm:text-5xl font-black text-[#FF4444] tabular-nums">{lastCrashPoint?.toFixed(2)}x</div>
                <div className="bg-red-500/20 px-3 py-1 rounded-full">
                  <span className="text-xs font-bold text-red-400">{cashedOut ? 'You survived!' : 'You crashed!'}</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Recent Crashes */}
      {recentCrashes.length > 0 && (
        <div className="px-4 py-2">
          <div className="flex items-center gap-2 mb-1.5">
            <RotateCcw className="w-3 h-3 text-[#64748B]" />
            <span className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider">Recent Crashes</span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {recentCrashes.slice(0, 15).map((c, i) => <CrashChip key={`${c.crashPoint}-${i}`} point={c.crashPoint} />)}
          </div>
        </div>
      )}

      {/* Bet Controls */}
      <div className="p-4 pt-2 border-t border-white/5 bg-[#0F172A]/80 backdrop-blur-sm space-y-3">
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748B]">₹</span>
            <input
              type="number"
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))}
              disabled={hasBet && displayPhase !== 'waiting'}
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

        <AnimatePresence mode="wait">
          {displayPhase === 'waiting' && !hasBet && (
            <motion.button key="pb" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} onClick={handlePlaceBet} disabled={balance < betAmount}
              className="w-full h-12 bg-emerald-600 hover:bg-emerald-500 disabled:bg-white/5 disabled:text-[#64748B] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2">
              <TrendingUp className="w-4 h-4" /> PLACE BET ₹{betAmount.toLocaleString('en-IN')}
            </motion.button>
          )}
          {displayPhase === 'waiting' && hasBet && (
            <motion.div key="bp" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
              className="w-full h-12 bg-[#1C6FBF]/20 border border-[#1C6FBF]/30 rounded-xl flex items-center justify-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#1C6FBF] animate-pulse" />
              <span className="text-sm font-semibold text-[#1C6FBF]">₹{betAmount.toLocaleString('en-IN')} — Waiting for round...</span>
            </motion.div>
          )}
          {displayPhase === 'running' && hasBet && !cashedOut && (
            <motion.button key="co" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} onClick={handleCashOut}
              className="w-full h-14 bg-[#3B9EFF] hover:bg-[#5CB8FF] text-white text-base font-black rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2 shadow-lg shadow-[#3B9EFF]/20">
              <motion.span animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 0.8 }}>CASH OUT</motion.span>
              <span className="tabular-nums">₹{Math.floor(potentialWin).toLocaleString('en-IN')}</span>
            </motion.button>
          )}
          {displayPhase === 'running' && !hasBet && (
            <motion.div key="nb" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-12 bg-white/5 rounded-xl flex items-center justify-center">
              <span className="text-xs text-[#64748B]">Round in progress — Place bet next round</span>
            </motion.div>
          )}
          {(displayPhase === 'crashed' || cashedOut) && (
            <motion.div key="rs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-12 bg-white/5 rounded-xl flex items-center justify-center">
              <span className="text-xs text-[#64748B]">Next round starting soon...</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
