'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Wallet,
  CircleDot,
  TrendingUp,
  History,
} from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { addCasinoGameResult } from '@/lib/localStorage';

// ─── Types ────────────────────────────────────────────────────────────────────

type RiskLevel = 'low' | 'medium' | 'high';

interface BallPhysics {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  active: boolean;
}

interface PlinkoResult {
  multiplier: number;
  payout: number;
  won: boolean;
}

// ─── Multiplier Tables ──────────────────────────────────────────────────────

const RISK_CONFIG: Record<RiskLevel, { rows: number; multipliers: number[] }> = {
  low: {
    rows: 8,
    multipliers: [5.6, 2.1, 1.1, 1.0, 0.5, 1.0, 1.1, 2.1, 5.6],
  },
  medium: {
    rows: 12,
    multipliers: [11, 3.3, 1.6, 1.2, 1.1, 1.0, 0.5, 1.0, 1.1, 1.2, 1.6, 3.3, 11],
  },
  high: {
    rows: 16,
    multipliers: [1100, 130, 26, 9, 4, 2, 0.2, 0.2, 0.2, 0.2, 2, 4, 9, 26, 130, 1100],
  },
};

// ─── Plinko Result Chip ──────────────────────────────────────────────────────

function PlinkoChip({ multiplier }: { multiplier: number }) {
  const color =
    multiplier >= 10
      ? 'bg-[#FF4444] text-white'
      : multiplier >= 2
        ? 'bg-[#22C55E] text-black'
        : multiplier >= 1
          ? 'bg-[#3B9EFF] text-white'
          : 'bg-[#64748B] text-white';
  return (
    <span
      className={`${color} text-[10px] font-bold px-1.5 py-0.5 rounded tabular-nums whitespace-nowrap`}
    >
      {multiplier < 10 ? multiplier.toFixed(1) : multiplier.toFixed(0)}x
    </span>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────

export default function PlinkoGame() {
  const isAuthenticated = useUserStore((s) => s.isAuthenticated);
  const userId = useUserStore((s) => s.userId);
  const username = useUserStore((s) => s.username);
  const balance = useUserStore((s) => s.balance);
  const updateBalance = useUserStore((s) => s.updateBalance);
  const closeCasinoGame = useUIStore((s) => s.closeCasinoGame);
  const addToast = useUIStore((s) => s.addToast);

  // Game state
  const [betAmount, setBetAmount] = useState(100);
  const [risk, setRisk] = useState<RiskLevel>('medium');
  const [isDropping, setIsDropping] = useState(false);
  const [lastResult, setLastResult] = useState<PlinkoResult | null>(null);
  const [recentResults, setRecentResults] = useState<PlinkoResult[]>([]);

  // Canvas & physics refs
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const ballsRef = useRef<BallPhysics[]>([]);
  const pegsRef = useRef<{ x: number; y: number }[]>([]);
  const bucketMultipliersRef = useRef<number[]>([]);
  const bucketRectsRef = useRef<{ x: number; y: number; w: number; h: number; mult: number }[]>([]);
  const configRef = useRef(RISK_CONFIG.medium);
  const canvasSizeRef = useRef({ w: 0, h: 0 });

  // Refs for callbacks
  const userIdRef = useRef(userId);
  const usernameRef = useRef(username);
  const addToastRef = useRef(addToast);
  const updateBalanceRef = useRef(updateBalance);
  const betAmountRef = useRef(betAmount);
  const riskRef = useRef(risk);

  useEffect(() => { userIdRef.current = userId; }, [userId]);
  useEffect(() => { usernameRef.current = username; }, [username]);
  useEffect(() => { addToastRef.current = addToast; }, [addToast]);
  useEffect(() => { updateBalanceRef.current = updateBalance; }, [updateBalance]);
  useEffect(() => { betAmountRef.current = betAmount; }, [betAmount]);
  useEffect(() => { riskRef.current = risk; }, [risk]);

  // ─── Board Layout Calculation ────────────────────────────────────────────

  const calculateBoard = useCallback(
    (riskLevel: RiskLevel, canvasW: number, canvasH: number) => {
      const config = RISK_CONFIG[riskLevel];
      configRef.current = config;
      const rows = config.rows;
      const multipliers = config.multipliers;

      const padding = 24;
      const bucketHeight = 40;
      const topMargin = 40;
      const boardW = canvasW - padding * 2;
      const boardH = canvasH - topMargin - bucketHeight - padding;

      const pegSpacingX = boardW / (rows + 1);
      const pegSpacingY = boardH / rows;

      // Calculate pegs
      const pegs: { x: number; y: number }[] = [];
      for (let row = 0; row < rows; row++) {
        const numPegs = row + 1;
        const rowWidth = numPegs * pegSpacingX;
        const startX = (canvasW - rowWidth) / 2 + pegSpacingX / 2;
        for (let col = 0; col < numPegs; col++) {
          pegs.push({
            x: startX + col * pegSpacingX,
            y: topMargin + (row + 0.5) * pegSpacingY,
          });
        }
      }
      pegsRef.current = pegs;

      // Calculate buckets
      const numBuckets = rows + 1;
      const bucketWidth = boardW / numBuckets;
      const bucketY = topMargin + boardH;
      const buckets: { x: number; y: number; w: number; h: number; mult: number }[] = [];
      for (let i = 0; i < numBuckets; i++) {
        buckets.push({
          x: padding + i * bucketWidth,
          y: bucketY,
          w: bucketWidth,
          h: bucketHeight,
          mult: multipliers[i],
        });
      }
      bucketRectsRef.current = buckets;
      bucketMultipliersRef.current = multipliers;
      canvasSizeRef.current = { w: canvasW, h: canvasH };
    },
    [],
  );

  // ─── Draw Board ──────────────────────────────────────────────────────────

  const drawBoard = useCallback(() => {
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

    // Background
    ctx.fillStyle = '#0D1117';
    ctx.fillRect(0, 0, w, h);

    const config = configRef.current;
    const pegs = pegsRef.current;
    const buckets = bucketRectsRef.current;
    const balls = ballsRef.current;

    if (pegs.length === 0 || buckets.length === 0) return;

    // Draw subtle vertical guide lines from last row pegs to buckets
    const lastRowCount = config.rows;
    const lastRowPegs = pegs.slice(pegs.length - lastRowCount);
    ctx.strokeStyle = 'rgba(255,255,255,0.03)';
    ctx.lineWidth = 1;
    for (const peg of lastRowPegs) {
      ctx.beginPath();
      ctx.moveTo(peg.x, peg.y + 4);
      ctx.lineTo(peg.x, buckets[0].y);
      ctx.stroke();
    }

    // Draw buckets with gradient (green center → red edges)
    const numBuckets = buckets.length;
    const centerIdx = (numBuckets - 1) / 2;
    for (let i = 0; i < numBuckets; i++) {
      const b = buckets[i];
      const dist = Math.abs(i - centerIdx) / centerIdx; // 0 = center, 1 = edge

      let r: number, g: number, bVal: number;
      if (dist < 0.5) {
        // Green zone
        const t = dist / 0.5;
        r = Math.round(34 + t * 200);
        g = Math.round(197 - t * 80);
        bVal = Math.round(94 - t * 50);
      } else {
        // Red zone
        const t = (dist - 0.5) / 0.5;
        r = Math.round(234 + t * 21);
        g = Math.round(117 - t * 60);
        bVal = Math.round(44 + t * 24);
      }

      const grad = ctx.createLinearGradient(b.x, b.y, b.x, b.y + b.h);
      grad.addColorStop(0, `rgba(${r}, ${g}, ${bVal}, 0.35)`);
      grad.addColorStop(1, `rgba(${r}, ${g}, ${bVal}, 0.15)`);
      ctx.fillStyle = grad;
      ctx.fillRect(b.x + 0.5, b.y, b.w - 1, b.h);

      // Bucket borders
      ctx.strokeStyle = `rgba(${r}, ${g}, ${bVal}, 0.3)`;
      ctx.lineWidth = 0.5;
      ctx.strokeRect(b.x + 0.5, b.y, b.w - 1, b.h);

      // Multiplier text
      const mult = b.mult;
      const text = mult >= 100 ? `${mult.toFixed(0)}` : mult < 10 ? mult.toFixed(1) : mult.toFixed(0);
      ctx.fillStyle = mult >= 10 ? '#FF6666' : mult >= 2 ? '#22C55E' : mult >= 1 ? '#3B9EFF' : '#94A3B8';
      ctx.font = `bold ${numBuckets > 13 ? 9 : numBuckets > 10 ? 10 : 11}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${text}x`, b.x + b.w / 2, b.y + b.h / 2);
    }

    // Draw pegs
    for (const peg of pegs) {
      // Outer glow
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.fill();

      // Inner peg
      ctx.beginPath();
      ctx.arc(peg.x, peg.y, 3, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.fill();
    }

    // Draw balls
    for (const ball of balls) {
      if (!ball.active) continue;
      // Ball shadow
      ctx.beginPath();
      ctx.arc(ball.x + 2, ball.y + 2, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
      ctx.fill();

      // Ball glow
      const glow = ctx.createRadialGradient(
        ball.x, ball.y, 0,
        ball.x, ball.y, ball.radius * 2.5,
      );
      glow.addColorStop(0, 'rgba(59, 158, 255, 0.4)');
      glow.addColorStop(1, 'rgba(59, 158, 255, 0.0)');
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius * 2.5, 0, Math.PI * 2);
      ctx.fillStyle = glow;
      ctx.fill();

      // Ball body
      const ballGrad = ctx.createRadialGradient(
        ball.x - ball.radius * 0.3, ball.y - ball.radius * 0.3, 0,
        ball.x, ball.y, ball.radius,
      );
      ballGrad.addColorStop(0, '#4DAAFF');
      ballGrad.addColorStop(0.7, '#3B9EFF');
      ballGrad.addColorStop(1, '#2563EB');
      ctx.beginPath();
      ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
      ctx.fillStyle = ballGrad;
      ctx.fill();

      // Highlight
      ctx.beginPath();
      ctx.arc(ball.x - ball.radius * 0.25, ball.y - ball.radius * 0.25, ball.radius * 0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      ctx.fill();
    }

    // Drop zone indicator at top
    ctx.fillStyle = 'rgba(59, 158, 255, 0.1)';
    ctx.fillRect(w / 2 - 20, 8, 40, 20);
    ctx.strokeStyle = 'rgba(59, 158, 255, 0.2)';
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(w / 2, 28);
    ctx.lineTo(w / 2, 38);
    ctx.stroke();
    ctx.setLineDash([]);

    // Small triangle
    ctx.fillStyle = 'rgba(59, 158, 255, 0.5)';
    ctx.beginPath();
    ctx.moveTo(w / 2, 36);
    ctx.lineTo(w / 2 - 4, 30);
    ctx.lineTo(w / 2 + 4, 30);
    ctx.closePath();
    ctx.fill();
  }, []);

  // ─── Physics Simulation ──────────────────────────────────────────────────

  const physicsLoopRef = useRef<() => void>(() => {});

  // Update the physics loop closure on every render via useEffect
  // (React 19 strict-mode requires refs not be assigned during render)
  useEffect(() => {
    physicsLoopRef.current = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      const w = rect.width;
      const h = rect.height;

      // Resize canvas if needed (but don't reset scale)
      const targetW = rect.width * dpr;
      const targetH = rect.height * dpr;
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      const balls = ballsRef.current;
      const pegs = pegsRef.current;
      const buckets = bucketRectsRef.current;
      const gravity = 0.35;
      const friction = 0.98;
      const bounciness = 0.5;
      const pegRadius = 4;
      let anyActive = false;

      for (let bi = balls.length - 1; bi >= 0; bi--) {
        const ball = balls[bi];
        if (!ball.active) continue;
        anyActive = true;

        // Apply gravity
        ball.vy += gravity;

        // Apply friction
        ball.vx *= friction;
        ball.vy *= friction;

        // Update position
        ball.x += ball.vx;
        ball.y += ball.vy;

        // Bounce off left/right walls
        if (ball.x - ball.radius < 0) {
          ball.x = ball.radius;
          ball.vx = Math.abs(ball.vx) * bounciness;
        }
        if (ball.x + ball.radius > w) {
          ball.x = w - ball.radius;
          ball.vx = -Math.abs(ball.vx) * bounciness;
        }

        // Bounce off top
        if (ball.y - ball.radius < 0) {
          ball.y = ball.radius;
          ball.vy = Math.abs(ball.vy) * bounciness;
        }

        // Peg collision
        for (const peg of pegs) {
          const dx = ball.x - peg.x;
          const dy = ball.y - peg.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const minDist = ball.radius + pegRadius;

          if (dist < minDist && dist > 0) {
            // Normalize
            const nx = dx / dist;
            const ny = dy / dist;

            // Push ball out
            ball.x = peg.x + nx * minDist;
            ball.y = peg.y + ny * minDist;

            // Reflect velocity
            const dotProduct = ball.vx * nx + ball.vy * ny;
            ball.vx -= 2 * dotProduct * nx;
            ball.vy -= 2 * dotProduct * ny;

            // Apply bounciness
            ball.vx *= bounciness;
            ball.vy *= bounciness;

            // Add slight random deflection
            ball.vx += (Math.random() - 0.5) * 1.5;
          }
        }

        // Check bucket collision
        for (const bucket of buckets) {
          if (
            ball.y + ball.radius >= bucket.y &&
            ball.y - ball.radius <= bucket.y + bucket.h &&
            ball.x >= bucket.x &&
            ball.x <= bucket.x + bucket.w
          ) {
            ball.active = false;

            // Determine result
            const multiplier = bucket.mult;
            const payout = Math.floor(betAmountRef.current * multiplier * 100) / 100;
            const won = multiplier >= 1;

            setLastResult({ multiplier, payout, won });
            setRecentResults((prev) => [{ multiplier, payout, won }, ...prev.slice(0, 14)]);

            if (won) {
              updateBalanceRef.current(
                useUserStore.getState().balance + payout,
              );
              addToastRef.current({
                type: 'success',
                title: `${multiplier.toFixed(1)}x Win!`,
                message: `₹${payout.toLocaleString('en-IN')}`,
              });
            } else {
              addToastRef.current({
                type: 'error',
                title: `${multiplier.toFixed(1)}x`,
                message: `Lost ₹${betAmountRef.current.toLocaleString('en-IN')}`,
              });
            }

            addCasinoGameResult({
              userId: userIdRef.current,
              username: usernameRef.current,
              game: 'plinko',
              bet: betAmountRef.current,
              multiplier,
              payout,
              won,
            });

            setIsDropping(false);
            break;
          }
        }

        // Safety: if ball goes below canvas, deactivate
        if (ball.y > h + 50) {
          ball.active = false;
          setIsDropping(false);
        }
      }

      // Clean up inactive balls
      ballsRef.current = balls.filter((b) => b.active);

      drawBoard();

      if (anyActive || ballsRef.current.length > 0) {
        rafRef.current = requestAnimationFrame(physicsLoopRef.current);
      }
    };
  });

  // ─── Initialize Board ────────────────────────────────────────────────────

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const handleResize = () => {
      const rect = canvas.getBoundingClientRect();
      calculateBoard(riskRef.current, rect.width, rect.height);
      drawBoard();
    };

    handleResize();

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(canvas);

    return () => {
      resizeObserver.disconnect();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [calculateBoard, drawBoard]);

  // Recalculate on risk change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    calculateBoard(risk, rect.width, rect.height);
    drawBoard();
  }, [risk, calculateBoard, drawBoard]);

  // ─── Drop Ball ───────────────────────────────────────────────────────────

  const handleDrop = useCallback(() => {
    if (!isAuthenticated) {
      addToast({ type: 'warning', title: 'Login Required', message: 'Please sign in to play' });
      return;
    }
    if (balance < betAmount) {
      addToast({ type: 'error', title: 'Insufficient Balance', message: `Need ₹${betAmount}, have ₹${balance}` });
      return;
    }
    if (isDropping) return;

    // Deduct balance
    updateBalance(balance - betAmount);
    setIsDropping(true);

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const ball: BallPhysics = {
      x: rect.width / 2 + (Math.random() - 0.5) * 8,
      y: 12,
      vx: (Math.random() - 0.5) * 2,
      vy: 0,
      radius: 6,
      active: true,
    };

    ballsRef.current.push(ball);
    rafRef.current = requestAnimationFrame(physicsLoopRef.current);
  }, [isAuthenticated, balance, betAmount, isDropping, updateBalance, addToast]);

  // ─── Quick Bet Amounts ──────────────────────────────────────────────────

  const quickBets = [10, 50, 100, 500, 1000];

  // ─── Not Authenticated ──────────────────────────────────────────────────

  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
        <CircleDot className="w-12 h-12 text-[#64748B]" />
        <p className="text-sm text-[#94A3B8]">Login to play Plinko</p>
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
          <CircleDot className="w-4 h-4 text-[#3B9EFF]" />
          <span className="text-sm font-bold text-white">PLINKO</span>
        </div>
        <div className="flex items-center gap-1.5 bg-[#1E293B] px-3 py-1.5 rounded-lg">
          <Wallet className="w-3.5 h-3.5 text-[#3B9EFF]" />
          <span className="text-xs font-bold text-[#3B9EFF] tabular-nums">₹{balance.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* Last Result */}
      <AnimatePresence mode="wait">
        {lastResult && (
          <motion.div
            key={`result-${lastResult.multiplier}`}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="px-4 py-2 flex items-center justify-center gap-3"
          >
            <div className="flex items-center gap-2">
              <span
                className={`text-2xl font-black tabular-nums ${lastResult.won ? 'text-[#22C55E]' : 'text-[#FF4444]'}`}
              >
                {lastResult.multiplier >= 100
                  ? lastResult.multiplier.toFixed(0)
                  : lastResult.multiplier.toFixed(1)}
                x
              </span>
              <span
                className={`text-sm font-bold tabular-nums ${lastResult.won ? 'text-[#22C55E]' : 'text-[#FF4444]'}`}
              >
                {lastResult.won ? '+' : ''}₹{Math.floor(lastResult.payout).toLocaleString('en-IN')}
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Canvas */}
      <div className="relative flex-1 min-h-0 px-1 pb-1">
        <canvas
          ref={canvasRef}
          className="w-full h-full rounded-xl"
          style={{ background: '#0D1117' }}
        />
      </div>

      {/* Recent Results */}
      {recentResults.length > 0 && (
        <div className="px-4 py-2">
          <div className="flex items-center gap-2 mb-1.5">
            <History className="w-3 h-3 text-[#64748B]" />
            <span className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider">
              Recent
            </span>
          </div>
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
            {recentResults.slice(0, 15).map((r, i) => (
              <PlinkoChip key={`plinko-${i}-${r.multiplier}`} multiplier={r.multiplier} />
            ))}
          </div>
        </div>
      )}

      {/* Bet Controls */}
      <div className="p-4 pt-2 border-t border-white/5 bg-[#0F172A]/80 backdrop-blur-sm space-y-3">
        {/* Risk Selector */}
        <div className="flex gap-1.5">
          {(['low', 'medium', 'high'] as RiskLevel[]).map((level) => (
            <button
              key={level}
              onClick={() => setRisk(level)}
              disabled={isDropping}
              className={`flex-1 h-9 rounded-lg text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                risk === level
                  ? 'bg-[#1C6FBF] text-white'
                  : 'bg-white/5 text-[#94A3B8] hover:bg-white/10 hover:text-white disabled:opacity-50'
              }`}
            >
              {level}
            </button>
          ))}
        </div>

        {/* Rows info */}
        <div className="flex items-center justify-between px-1">
          <span className="text-[10px] text-[#64748B]">
            Rows: <span className="text-[#94A3B8] font-semibold">{RISK_CONFIG[risk].rows}</span>
          </span>
          <span className="text-[10px] text-[#64748B]">
            Max: <span className="text-[#22C55E] font-semibold">{RISK_CONFIG[risk].multipliers[RISK_CONFIG[risk].multipliers.length - 1]}x</span>
          </span>
        </div>

        {/* Bet Amount */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748B]">₹</span>
            <input
              type="number"
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))}
              disabled={isDropping}
              className="w-full h-11 bg-[#0F172A] border border-white/10 rounded-lg pl-7 pr-3 text-sm text-white font-semibold tabular-nums focus:outline-none focus:border-[#1C6FBF]/50 disabled:opacity-50"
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

        {/* Drop Button */}
        <AnimatePresence mode="wait">
          {isDropping ? (
            <motion.div
              key="dropping"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              className="w-full h-12 bg-[#1C6FBF]/20 border border-[#1C6FBF]/30 rounded-xl flex items-center justify-center gap-2"
            >
              <div className="w-2 h-2 rounded-full bg-[#1C6FBF] animate-pulse" />
              <span className="text-sm font-semibold text-[#1C6FBF]">Ball dropping...</span>
            </motion.div>
          ) : (
            <motion.button
              key="drop"
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              onClick={handleDrop}
              disabled={balance < betAmount}
              className="w-full h-12 bg-[#3B9EFF] hover:bg-[#5CB8FF] disabled:bg-white/5 disabled:text-[#64748B] text-white text-sm font-bold rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-[#3B9EFF]/20"
            >
              <TrendingUp className="w-4 h-4" />
              DROP BALL — ₹{betAmount.toLocaleString('en-IN')}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
