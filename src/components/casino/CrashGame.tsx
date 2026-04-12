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
  Zap,
  ChevronDown,
  ChevronUp,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { apiFetch } from '@/lib/api';

// ─── Types ────────────────────────────────────────────────────────────────────

type GamePhase = 'waiting' | 'running' | 'crashed';

interface Pt { x: number; y: number; }
interface Particle { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string; }
interface Star { x: number; y: number; size: number; alpha: number; speed: number; }

interface FakePlayer {
  id: string;
  name: string;
  bet: number;
  cashedOut: boolean;
  multiplier: number;
}

// ─── Color Utilities ──────────────────────────────────────────────────────────

function getMultiplierColor(mult: number): string {
  if (mult < 1.5) return '#22C55E';
  if (mult < 3) return '#84CC16';
  if (mult < 5) return '#EAB308';
  if (mult < 10) return '#F97316';
  if (mult < 20) return '#EF4444';
  return '#EC4899';
}

function getMultiplierColorRGB(mult: number): [number, number, number] {
  if (mult < 1.5) return [34, 197, 94];
  if (mult < 3) return [132, 204, 22];
  if (mult < 5) return [234, 179, 8];
  if (mult < 10) return [249, 115, 22];
  if (mult < 20) return [239, 68, 68];
  return [236, 72, 153];
}

function lerpColor(mult: number, alpha: number): string {
  const [r, g, b] = getMultiplierColorRGB(mult);
  return `rgba(${r},${g},${b},${alpha})`;
}

// ─── Sound Engine (Web Audio API) ─────────────────────────────────────────────

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private getCtx(): AudioContext {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  toggle(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  isMuted(): boolean { return this.muted; }

  tick() {
    if (this.muted) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 800;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.1);
    } catch { /* silent fail */ }
  }

  cashOut() {
    if (this.muted) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 1200;
      osc.frequency.linearRampToValueAtTime(1800, ctx.currentTime + 0.15);
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.25);
    } catch { /* silent fail */ }
  }

  crash() {
    if (this.muted) return;
    try {
      const ctx = this.getCtx();
      const bufferSize = ctx.sampleRate * 0.4;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      const gain = ctx.createGain();
      source.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
      source.start(ctx.currentTime);
    } catch { /* silent fail */ }
  }

  countdown() {
    if (this.muted) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.frequency.value = 600;
      osc.type = 'triangle';
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + 0.15);
    } catch { /* silent fail */ }
  }
}

// ─── Crash Point Generator (House-Friendly Distribution) ──────────────────

function generateCrashPoint(): number {
  const bytes = crypto.getRandomValues(new Uint32Array(2));
  const r = (bytes[0] % 10000) / 100;
  const inner = (bytes[1] % 10000) / 10000;

  if (r < 3) return 1.00;
  if (r < 43) return 1.01 + inner * 0.49;
  if (r > 98) return 10.00 + inner * 90;
  return 1.51 + inner * 8.49;
}

// ─── Fake Player Names ─────────────────────────────────────────────────────

const FAKE_NAMES = [
  'RajeshK', 'PriyaM', 'AmitS_99', 'SnehaP', 'VikramR',
  'NehaG', 'ArjunB', 'Deepika_7', 'RohanM', 'AnanyaK',
  'SureshJ', 'PoojaD', 'Karan_S', 'MeeraV', 'NikhilP',
  'DivyaR', 'VarunM', 'SwatiN', 'RahulG', 'IshaK',
  'Aditya_5', 'KavithaS', 'ManishT', 'RituA', 'SanjayK',
];

function generateFakePlayers(): FakePlayer[] {
  const count = 8 + Math.floor(Math.random() * 12);
  const shuffled = [...FAKE_NAMES].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count).map((name) => ({
    id: Math.random().toString(36).slice(2, 8),
    name,
    bet: [10, 20, 50, 100, 200, 500, 1000, 2000, 5000][Math.floor(Math.random() * 9)],
    cashedOut: false,
    multiplier: 0,
  }));
}

// ─── Crash Chip ───────────────────────────────────────────────────────────────

function CrashChip({ point }: { point: number }) {
  const color = point >= 10 ? 'bg-[#EC4899] text-white'
    : point >= 2 ? 'bg-[#22C55E] text-black'
    : point > 1 ? 'bg-[#3B9EFF] text-white'
    : 'bg-red-500 text-white';
  return (
    <span className={`${color} text-[10px] font-bold px-1.5 py-0.5 rounded-full tabular-nums whitespace-nowrap`}>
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
  const [autoCashOut, setAutoCashOut] = useState(false);
  const [autoCashOutValue, setAutoCashOutValue] = useState(2.0);
  const [showHistory, setShowHistory] = useState(false);
  const [fakePlayers, setFakePlayers] = useState<FakePlayer[]>([]);
  const [isMuted, setIsMuted] = useState(false);
  const [showBetPanel, setShowBetPanel] = useState(true);

  // Refs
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
  const particlesRef = useRef<Particle[]>([]);
  const starsRef = useRef<Star[]>([]);
  const explosionRef = useRef<Particle[]>([]);
  const soundRef = useRef(new SoundEngine());
  const fakePlayersRef = useRef<FakePlayer[]>([]);
  const shakeRef = useRef(0);
  const prevCountdownRef = useRef(5);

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

  // ─── Initialize stars ──────────────────────────────────────────────────
  useEffect(() => {
    const stars: Star[] = [];
    for (let i = 0; i < 60; i++) {
      stars.push({
        x: Math.random(),
        y: Math.random(),
        size: 0.5 + Math.random() * 1.5,
        alpha: 0.1 + Math.random() * 0.4,
        speed: 0.0002 + Math.random() * 0.0005,
      });
    }
    starsRef.current = stars;
  }, []);

  // ─── Initialize fake players ───────────────────────────────────────────
  useEffect(() => {
    const players = generateFakePlayers();
    setFakePlayers(players);
    fakePlayersRef.current = players;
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
    const pad = { left: 45, right: 20, top: 20, bottom: 35 };
    const plotW = w - pad.left - pad.right;
    const plotH = h - pad.top - pad.bottom;

    // Screen shake
    const shake = shakeRef.current;
    if (shake > 0) {
      const sx = (Math.random() - 0.5) * shake * 6;
      const sy = (Math.random() - 0.5) * shake * 6;
      ctx.translate(sx, sy);
      shakeRef.current *= 0.9;
      if (shakeRef.current < 0.01) shakeRef.current = 0;
    }

    // Background gradient
    const bgGrad = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w * 0.7);
    bgGrad.addColorStop(0, '#131A27');
    bgGrad.addColorStop(1, '#0A0E14');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-10, -10, w + 20, h + 20);

    // Draw stars
    const stars = starsRef.current;
    for (const star of stars) {
      const alpha = 0.1 + 0.2 * Math.sin(Date.now() * star.speed * 10);
      ctx.beginPath();
      ctx.arc(star.x * w, star.y * h, star.size, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(148,163,184,${alpha})`;
      ctx.fill();
    }

    // Grid lines
    ctx.strokeStyle = 'rgba(148,163,184,0.06)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.top + (plotH / 5) * i;
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(w - pad.right, y); ctx.stroke();
    }
    for (let i = 0; i <= 6; i++) {
      const x = pad.left + (plotW / 6) * i;
      ctx.beginPath(); ctx.moveTo(x, pad.top); ctx.lineTo(x, h - pad.bottom); ctx.stroke();
    }

    // Baseline
    ctx.strokeStyle = 'rgba(148,163,184,0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad.left, h - pad.bottom);
    ctx.lineTo(w - pad.right, h - pad.bottom);
    ctx.stroke();

    const pts = pointsRef.current;
    const phase = phaseRef.current;

    if (pts.length < 2) {
      // Draw axis labels even without data
      ctx.fillStyle = 'rgba(148,163,184,0.3)';
      ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let i = 0; i <= 5; i++) {
        const y = pad.top + (plotH / 5) * i;
        ctx.fillText(`${((5 - i) * 0.4).toFixed(1)}x`, pad.left - 6, y);
      }
      return;
    }

    const currentMult = multiplierRef.current;
    const maxM = Math.max(2.0, currentMult * 1.2, ...pts.map((p) => p.y)) * 1.15;
    const maxT = Math.max(3, ...pts.map((p) => p.x)) * 1.05;
    const mapX = (t: number) => pad.left + (t / maxT) * plotW;
    const mapY = (m: number) => (h - pad.bottom) - (m / maxM) * plotH;

    // Axis labels
    ctx.fillStyle = 'rgba(148,163,184,0.35)';
    ctx.font = '10px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= 5; i++) {
      const val = ((5 - i) / 5) * maxM;
      const y = pad.top + (plotH / 5) * i;
      ctx.fillText(`${val.toFixed(1)}x`, pad.left - 6, y);
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= 6; i++) {
      const val = (i / 6) * maxT;
      const x = pad.left + (plotW / 6) * i;
      ctx.fillText(`${val.toFixed(1)}s`, x, h - pad.bottom + 6);
    }

    const crashed = phase === 'crashed';
    const lineColor = crashed ? '#EF4444' : getMultiplierColor(currentMult);
    const [lr, lg, lb] = crashed ? [239, 68, 68] : getMultiplierColorRGB(currentMult);

    // Gradient fill under curve
    const grad = ctx.createLinearGradient(0, pad.top, 0, h - pad.bottom);
    grad.addColorStop(0, `rgba(${lr},${lg},${lb},0.2)`);
    grad.addColorStop(0.5, `rgba(${lr},${lg},${lb},0.08)`);
    grad.addColorStop(1, `rgba(${lr},${lg},${lb},0.0)`);
    ctx.beginPath();
    ctx.moveTo(mapX(pts[0].x), h - pad.bottom);
    for (const p of pts) ctx.lineTo(mapX(p.x), mapY(p.y));
    ctx.lineTo(mapX(pts[pts.length - 1].x), h - pad.bottom);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Curve line with dynamic gradient
    ctx.lineWidth = 3.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    // Draw curve segments with varying color
    for (let i = 1; i < pts.length; i++) {
      const prevMult = pts[i - 1].y;
      const segColor = crashed ? '#EF4444' : getMultiplierColor(prevMult);
      ctx.strokeStyle = segColor;
      ctx.shadowColor = segColor;
      ctx.shadowBlur = 15;
      ctx.beginPath();
      ctx.moveTo(mapX(pts[i - 1].x), mapY(pts[i - 1].y));
      ctx.lineTo(mapX(pts[i].x), mapY(pts[i].y));
      ctx.stroke();
    }
    ctx.shadowBlur = 0;

    // Glow line overlay
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 8;
    ctx.strokeStyle = lineColor;
    ctx.filter = 'blur(6px)';
    ctx.beginPath();
    ctx.moveTo(mapX(pts[0].x), mapY(pts[0].y));
    for (let i = 1; i < pts.length; i++) ctx.lineTo(mapX(pts[i].x), mapY(pts[i].y));
    ctx.stroke();
    ctx.filter = 'none';
    ctx.globalAlpha = 1;

    // Trail particles
    const particles = particlesRef.current;
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.02;
      p.life -= 1;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      const alpha = p.life / p.maxLife;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fillStyle = p.color.replace(')', `,${alpha * 0.7})`).replace('rgb', 'rgba');
      ctx.fill();
    }

    // Explosion particles
    const explosions = explosionRef.current;
    for (let i = explosions.length - 1; i >= 0; i--) {
      const p = explosions[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08;
      p.vx *= 0.99;
      p.life -= 1;
      if (p.life <= 0) { explosions.splice(i, 1); continue; }
      const alpha = p.life / p.maxLife;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${p.color === 'red' ? '239,68,68' : '251,191,36'},${alpha})`;
      ctx.fill();
    }

    // Plane at current position
    const last = pts[pts.length - 1];
    const px = mapX(last.x);
    const py = mapY(last.y);

    // Calculate plane rotation from curve
    let angle = 0;
    if (pts.length >= 2) {
      const prev = pts[pts.length - 2];
      angle = Math.atan2(
        mapY(prev.y) - mapY(last.y),
        mapX(last.x) - mapX(prev.x)
      );
    }

    if (!crashed) {
      // Engine glow
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(angle);
      const glowGrad = ctx.createRadialGradient(-20, 0, 0, -20, 0, 25);
      glowGrad.addColorStop(0, `rgba(${lr},${lg},${lb},0.6)`);
      glowGrad.addColorStop(0.5, `rgba(${lr},${lg},${lb},0.2)`);
      glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(-20, 0, 25, 0, Math.PI * 2);
      ctx.fill();

      // Draw plane
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1.5;
      ctx.shadowColor = lineColor;
      ctx.shadowBlur = 10;

      // Fuselage
      ctx.beginPath();
      ctx.ellipse(0, 0, 22, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Nose
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.lineTo(28, 0);
      ctx.lineTo(18, 5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Wings
      ctx.beginPath();
      ctx.moveTo(-4, -5);
      ctx.lineTo(4, -5);
      ctx.lineTo(8, -22);
      ctx.lineTo(-2, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-4, 5);
      ctx.lineTo(4, 5);
      ctx.lineTo(8, 22);
      ctx.lineTo(-2, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Tail
      ctx.beginPath();
      ctx.moveTo(-18, -4);
      ctx.lineTo(-14, -4);
      ctx.lineTo(-12, -14);
      ctx.lineTo(-18, -10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-18, 4);
      ctx.lineTo(-14, 4);
      ctx.lineTo(-12, 14);
      ctx.lineTo(-18, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.restore();

      // Emit trail particles
      if (phase === 'running' && Math.random() > 0.4) {
        const trailAngle = angle + Math.PI;
        particles.push({
          x: px + Math.cos(trailAngle) * 20,
          y: py + Math.sin(trailAngle) * 20,
          vx: Math.cos(trailAngle) * (0.5 + Math.random()),
          vy: Math.sin(trailAngle) * (0.5 + Math.random()) - 0.5,
          life: 30 + Math.random() * 20,
          maxLife: 50,
          size: 2 + Math.random() * 3,
          color: `rgb(${lr},${lg},${lb})`,
        });
      }
    } else {
      // Draw explosion
      ctx.fillStyle = '#FFFFFF';
      ctx.shadowColor = '#EF4444';
      ctx.shadowBlur = 20;
      ctx.font = 'bold 28px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('💥', px, py);
      ctx.shadowBlur = 0;
    }

    // Border overlay
    ctx.strokeStyle = 'rgba(148,163,184,0.08)';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad.left, pad.top, plotW, plotH);
  }, []);

  // ─── Store references ──────────────────────────────────────────────────
  const userIdRef = useRef(userId);
  const usernameRef = useRef(username);
  const addToastRef = useRef(addToast);
  const updateBalanceRef = useRef(updateBalance);
  const betAmountRef = useRef(betAmount);
  const autoCashOutRef = useRef(autoCashOut);
  const autoCashOutValueRef = useRef(autoCashOutValue);

  useEffect(() => { userIdRef.current = userId; }, [userId]);
  useEffect(() => { usernameRef.current = username; }, [username]);
  useEffect(() => { addToastRef.current = addToast; }, [addToast]);
  useEffect(() => { updateBalanceRef.current = updateBalance; }, [updateBalance]);
  useEffect(() => { betAmountRef.current = betAmount; }, [betAmount]);
  useEffect(() => { autoCashOutRef.current = autoCashOut; }, [autoCashOut]);
  useEffect(() => { autoCashOutValueRef.current = autoCashOutValue; }, [autoCashOutValue]);

  // ─── Fake player simulation ────────────────────────────────────────────
  const fakeSimIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (displayPhase === 'running') {
      fakeSimIntervalRef.current = setInterval(() => {
        const players = fakePlayersRef.current;
        if (!players.length) return;
        const uncancelled = players.filter((p) => !p.cashedOut);
        if (!uncancelled.length) return;
        const player = uncancelled[Math.floor(Math.random() * uncancelled.length)];
        const mult = multiplierRef.current;
        if (mult >= 1.1 && Math.random() > 0.4) {
          player.cashedOut = true;
          player.multiplier = mult;
          setFakePlayers([...players]);
        }
      }, 1500);
    }
    return () => {
      if (fakeSimIntervalRef.current) clearInterval(fakeSimIntervalRef.current);
    };
  }, [displayPhase]);

  // ─── Game Loop ──────────────────────────────────────────────────────────
  const gameLoopRef = useRef<() => void>(() => {});

  gameLoopRef.current = () => {
    if (phaseRef.current !== 'running') return;

    const now = performance.now();
    const elapsed = (now - startTimeRef.current) / 1000;
    const steps = Math.floor((now - startTimeRef.current) / 100);
    const mult = Math.pow(1.005, steps);
    multiplierRef.current = mult;

    const lastPt = pointsRef.current[pointsRef.current.length - 1];
    if (!lastPt || elapsed - lastPt.x > 0.06) {
      pointsRef.current.push({ x: elapsed, y: mult });
    }

    setDisplayMultiplier(mult);
    drawCanvas();

    // Auto cash-out check
    if (autoCashOutRef.current && mult >= autoCashOutValueRef.current && betRef.current > 0 && !cashedOutRef.current) {
      handleCashOutRef.current();
      return;
    }

    if (mult >= crashPointRef.current) {
      // CRASH
      phaseRef.current = 'crashed';
      setDisplayPhase('crashed');
      setLastCrashPoint(crashPointRef.current);
      multiplierRef.current = crashPointRef.current;
      pointsRef.current.push({ x: elapsed, y: crashPointRef.current });

      // Explosion particles
      const pts = pointsRef.current;
      const canvas = canvasRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        const cw = rect.width;
        const ch = rect.height;
        const maxM = Math.max(2.0, crashPointRef.current * 1.2) * 1.15;
        const maxT = Math.max(3) * 1.05;
        const padL = 45;
        const plotW = cw - 45 - 20;
        const plotH = ch - 20 - 35;
        const last = pts[pts.length - 1];
        const ex = padL + (last.x / maxT) * plotW;
        const ey = (ch - 35) - (last.y / maxM) * plotH;
        for (let i = 0; i < 40; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 1 + Math.random() * 4;
          explosionRef.current.push({
            x: ex,
            y: ey,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 30 + Math.random() * 30,
            maxLife: 60,
            size: 2 + Math.random() * 4,
            color: Math.random() > 0.5 ? 'red' : 'yellow',
          });
        }
      }

      shakeRef.current = 1;
      soundRef.current.crash();
      drawCanvas();

      setRecentCrashes((prev) => [{ crashPoint: crashPointRef.current }, ...prev.slice(0, 19)]);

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

  // ─── Cash out ref-based handler ────────────────────────────────────────
  const handleCashOutRef = useRef<() => void>(() => {});
  handleCashOutRef.current = () => {
    if (phaseRef.current !== 'running' || betRef.current === 0 || cashedOutRef.current) return;
    const mult = multiplierRef.current;
    const payout = Math.floor(betRef.current * mult * 100) / 100;
    cashedOutRef.current = true;
    setCashedOut(true);
    setCashOutMultiplier(mult);
    updateBalanceRef.current(useUserStore.getState().balance + payout);
    soundRef.current.cashOut();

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
    addToastRef.current({
      type: 'success',
      title: 'Cashed Out!',
      message: `₹${betRef.current} × ${mult.toFixed(2)}x = ₹${payout.toFixed(0)}`,
    });
  };

  // ─── Begin Running Phase ────────────────────────────────────────────────
  const beginRunningPhase = useCallback(() => {
    crashPointRef.current = generateCrashPoint();
    phaseRef.current = 'running';
    setDisplayPhase('running');
    multiplierRef.current = 1.0;
    startTimeRef.current = performance.now();
    pointsRef.current = [{ x: 0, y: 1.0 }];
    particlesRef.current = [];
    explosionRef.current = [];

    // Reset fake players
    const players = generateFakePlayers();
    setFakePlayers(players);
    fakePlayersRef.current = players;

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
    particlesRef.current = [];
    explosionRef.current = [];
    shakeRef.current = 0;
    drawCanvas();

    let count = 5;
    setCountdown(count);
    prevCountdownRef.current = count;
    countdownRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      if (count <= 3 && count > 0) soundRef.current.countdown();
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
    prevCountdownRef.current = count;
    countdownRef.current = setInterval(() => {
      count -= 1;
      setCountdown(count);
      if (count <= 3 && count > 0) soundRef.current.countdown();
      if (count <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current);
        crashPointRef.current = generateCrashPoint();
        phaseRef.current = 'running';
        setDisplayPhase('running');
        multiplierRef.current = 1.0;
        startTimeRef.current = performance.now();
        pointsRef.current = [{ x: 0, y: 1.0 }];
        particlesRef.current = [];
        explosionRef.current = [];

        const players = generateFakePlayers();
        setFakePlayers(players);
        fakePlayersRef.current = players;

        drawCanvas();
        rafRef.current = requestAnimationFrame(gameLoopRef.current);
      }
    }, 1000);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (countdownRef.current) clearInterval(countdownRef.current);
    };
  }, [drawCanvas]);

  // ─── Animation loop for waiting/crashed states ─────────────────────────
  useEffect(() => {
    let idleRaf: number;
    function idleDraw() {
      if (phaseRef.current !== 'running') {
        drawCanvas();
      }
      idleRaf = requestAnimationFrame(idleDraw);
    }
    idleRaf = requestAnimationFrame(idleDraw);
    return () => cancelAnimationFrame(idleRaf);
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
    soundRef.current.tick();
    updateBalance(balance - betAmount);
    betRef.current = betAmount;
    setHasBet(true);
    addToast({ type: 'info', title: 'Bet Placed', message: `₹${betAmount} on Crash` });
  }, [isAuthenticated, balance, betAmount, updateBalance, addToast]);

  // ─── Cash Out ───────────────────────────────────────────────────────────
  const handleCashOut = useCallback(() => {
    handleCashOutRef.current();
  }, []);

  // ─── Sound toggle ───────────────────────────────────────────────────────
  const toggleSound = useCallback(() => {
    const muted = soundRef.current.toggle();
    setIsMuted(muted);
  }, []);

  const quickBets = [10, 50, 100, 500, 1000];
  const potentialWin = hasBet && !cashedOut
    ? Math.floor(betAmount * displayMultiplier * 100) / 100 : 0;

  // ─── Not Authenticated ──────────────────────────────────────────────────
  if (!isAuthenticated) {
    return (
      <div className="flex flex-col items-center justify-center h-full min-h-[400px] gap-4">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#22C55E] to-[#16A34A] flex items-center justify-center shadow-lg shadow-[#22C55E]/20">
          <Plane className="w-10 h-10 text-white" />
        </div>
        <p className="text-sm text-[#94A3B8]">Login to play Aviator</p>
        <button
          onClick={() => { closeCasinoGame(); useUIStore.getState().openLogin(); }}
          className="px-6 py-2.5 bg-gradient-to-r from-[#1C6FBF] to-[#3B9EFF] hover:from-[#165AA7] hover:to-[#2B8AE8] text-white text-sm font-semibold rounded-xl transition-all cursor-pointer shadow-lg shadow-[#1C6FBF]/20"
        >
          Sign In
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#0A0E14]">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/5 bg-[#0D1117]/90 backdrop-blur-sm">
        <button onClick={closeCasinoGame} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
          <X className="w-4 h-4 text-[#94A3B8]" />
        </button>
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#22C55E] to-[#16A34A] flex items-center justify-center">
            <Plane className="w-3.5 h-3.5 text-white" />
          </div>
          <span className="text-sm font-bold text-white tracking-wide">AVIATOR</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggleSound} className="w-8 h-8 flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 transition-colors cursor-pointer">
            {isMuted ? <VolumeX className="w-3.5 h-3.5 text-[#94A3B8]" /> : <Volume2 className="w-3.5 h-3.5 text-[#94A3B8]" />}
          </button>
          <div className="flex items-center gap-1.5 bg-[#1E293B] px-2.5 py-1.5 rounded-lg">
            <Wallet className="w-3 h-3 text-[#3B9EFF]" />
            <span className="text-[11px] font-bold text-[#3B9EFF] tabular-nums">₹{balance.toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Recent Crashes + History Toggle */}
      <div className="px-3 py-2 border-b border-white/5 bg-[#0D1117]/50">
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-1.5">
            <RotateCcw className="w-3 h-3 text-[#64748B]" />
            <span className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider">History</span>
            {recentCrashes.length > 0 && (
              <span className="text-[10px] text-[#64748B]">
                ({recentCrashes.filter((c) => c.crashPoint > 2).length}/{recentCrashes.length} &gt;2x)
              </span>
            )}
          </div>
          <button onClick={() => setShowHistory(!showHistory)} className="flex items-center gap-1 text-[10px] text-[#64748B] hover:text-[#94A3B8] cursor-pointer">
            {showHistory ? 'Hide' : 'Show'}
            {showHistory ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
        {recentCrashes.length > 0 && (
          <AnimatePresence>
            {showHistory ? (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="flex flex-wrap gap-1.5 pb-1">
                  {recentCrashes.slice(0, 30).map((c, i) => (
                    <motion.span
                      key={`${c.crashPoint}-${i}`}
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: i * 0.02 }}
                    >
                      <CrashChip point={c.crashPoint} />
                    </motion.span>
                  ))}
                </div>
              </motion.div>
            ) : (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5"
              >
                {recentCrashes.slice(0, 10).map((c, i) => (
                  <motion.span
                    key={`${c.crashPoint}-${i}`}
                    initial={{ scale: 0.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ delay: i * 0.03 }}
                  >
                    <CrashChip point={c.crashPoint} />
                  </motion.span>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Canvas Area */}
      <div className="relative flex-1 min-h-0">
        <canvas ref={canvasRef} className="w-full h-full" style={{ background: '#0A0E14' }} />

        {/* Center Overlay */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <AnimatePresence mode="wait">
            {displayPhase === 'waiting' && (
              <motion.div key="w" initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} className="flex flex-col items-center gap-3">
                {/* Countdown Circle */}
                <div className="relative w-20 h-20 flex items-center justify-center">
                  <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 80 80">
                    <circle cx="40" cy="40" r="36" stroke="rgba(148,163,184,0.1)" strokeWidth="3" fill="none" />
                    <circle
                      cx="40" cy="40" r="36"
                      stroke="#1C6FBF"
                      strokeWidth="3"
                      fill="none"
                      strokeLinecap="round"
                      strokeDasharray={`${2 * Math.PI * 36}`}
                      strokeDashoffset={`${2 * Math.PI * 36 * (1 - countdown / 5)}`}
                      className="transition-all duration-1000 ease-linear"
                    />
                  </svg>
                  <motion.div
                    animate={{ scale: [1, 1.15, 1] }}
                    transition={{ repeat: Infinity, duration: 1 }}
                    className="text-3xl font-black text-white tabular-nums"
                  >
                    {countdown}
                  </motion.div>
                </div>
                <div className="flex items-center gap-1.5 text-[#94A3B8] text-xs bg-black/30 px-3 py-1.5 rounded-full backdrop-blur-sm">
                  <Clock className="w-3 h-3" /> Next round starting...
                </div>
              </motion.div>
            )}
            {displayPhase === 'running' && (
              <motion.div key="r" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-1">
                {cashedOut ? (
                  <>
                    <motion.div
                      initial={{ scale: 0.5, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-5xl sm:text-6xl font-black text-[#22C55E] tabular-nums drop-shadow-[0_0_20px_rgba(34,197,94,0.5)]"
                    >
                      {cashOutMultiplier.toFixed(2)}x
                    </motion.div>
                    <motion.div
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.1 }}
                      className="bg-[#22C55E]/20 backdrop-blur-sm border border-[#22C55E]/30 px-4 py-1.5 rounded-full"
                    >
                      <span className="text-sm font-bold text-[#22C55E] tabular-nums">
                        Cashed Out ₹{Math.floor(betAmount * cashOutMultiplier).toLocaleString('en-IN')}
                      </span>
                    </motion.div>
                  </>
                ) : (
                  <motion.div
                    className="text-5xl sm:text-7xl font-black tabular-nums"
                    style={{
                      color: getMultiplierColor(displayMultiplier),
                      textShadow: `0 0 30px ${getMultiplierColor(displayMultiplier)}80, 0 0 60px ${getMultiplierColor(displayMultiplier)}40`,
                    }}
                  >
                    {displayMultiplier.toFixed(2)}x
                  </motion.div>
                )}
              </motion.div>
            )}
            {displayPhase === 'crashed' && (
              <motion.div key="c" initial={{ opacity: 0, scale: 1.3 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="flex flex-col items-center gap-2">
                <div
                  className="text-5xl sm:text-6xl font-black text-[#EF4444] tabular-nums drop-shadow-[0_0_20px_rgba(239,68,68,0.5)]"
                >
                  {lastCrashPoint?.toFixed(2)}x
                </div>
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.15 }}
                  className={`backdrop-blur-sm px-4 py-1.5 rounded-full border ${cashedOut ? 'bg-[#22C55E]/20 border-[#22C55E]/30' : 'bg-red-500/20 border-red-500/30'}`}
                >
                  <span className={`text-sm font-bold ${cashedOut ? 'text-[#22C55E]' : 'text-red-400'}`}>
                    {cashedOut ? `✓ Survived! +₹${Math.floor(betAmount * cashOutMultiplier).toLocaleString('en-IN')}` : '✕ Crashed!'}
                  </span>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Fake Multiplayer Panel */}
      <div className="border-t border-white/5 bg-[#0D1117]/80 backdrop-blur-sm">
        <button
          onClick={() => setShowBetPanel(!showBetPanel)}
          className="w-full flex items-center justify-between px-3 py-2 cursor-pointer hover:bg-white/5 transition-colors"
        >
          <div className="flex items-center gap-1.5">
            <Users className="w-3 h-3 text-[#64748B]" />
            <span className="text-[10px] font-medium text-[#64748B] uppercase tracking-wider">
              Live Bets
            </span>
            <span className="text-[10px] text-[#94A3B8] tabular-nums">
              ({fakePlayers.filter((p) => p.cashedOut).length}/{fakePlayers.length})
            </span>
          </div>
          {showBetPanel ? <ChevronDown className="w-3 h-3 text-[#64748B]" /> : <ChevronUp className="w-3 h-3 text-[#64748B]" />}
        </button>
        <AnimatePresence>
          {showBetPanel && fakePlayers.length > 0 && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden"
            >
              <div className="max-h-24 overflow-y-auto px-3 pb-2 space-y-0.5">
                {fakePlayers
                  .filter((p) => p.cashedOut || displayPhase === 'waiting')
                  .sort((a, b) => (b.cashedOut ? b.multiplier : 0) - (a.cashedOut ? a.multiplier : 0))
                  .slice(0, 8)
                  .map((p) => (
                    <div key={p.id} className="flex items-center justify-between py-0.5">
                      <div className="flex items-center gap-1.5">
                        <div className="w-4 h-4 rounded-full bg-gradient-to-br from-[#334155] to-[#1E293B] flex items-center justify-center">
                          <span className="text-[7px] font-bold text-[#94A3B8]">{p.name[0]}</span>
                        </div>
                        <span className="text-[10px] text-[#94A3B8] tabular-nums">{p.name}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#64748B] tabular-nums">₹{p.bet}</span>
                        {p.cashedOut ? (
                          <span className="text-[10px] font-bold text-[#22C55E] tabular-nums">{p.multiplier.toFixed(2)}x</span>
                        ) : (
                          <span className="text-[10px] text-[#64748B]">•••</span>
                        )}
                      </div>
                    </div>
                  ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bet Controls */}
      <div className="p-3 border-t border-white/5 bg-[#0F172A]/90 backdrop-blur-sm space-y-2.5">
        {/* Bet Amount Row */}
        <div className="flex gap-2">
          <div className="flex-1 relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[#64748B] font-semibold">₹</span>
            <input
              type="number"
              value={betAmount}
              onChange={(e) => setBetAmount(Math.max(1, parseInt(e.target.value) || 0))}
              disabled={hasBet && displayPhase !== 'waiting'}
              className="w-full h-11 bg-[#0A0E14] border border-white/10 rounded-xl pl-7 pr-3 text-sm text-white font-semibold tabular-nums focus:outline-none focus:border-[#1C6FBF]/50 focus:ring-1 focus:ring-[#1C6FBF]/30 disabled:opacity-40 transition-all"
            />
          </div>
          <button onClick={() => setBetAmount(Math.floor(balance / 2))} className="px-2.5 h-11 bg-white/5 hover:bg-white/10 text-[10px] font-bold text-[#94A3B8] rounded-xl transition-colors cursor-pointer">½</button>
          <button onClick={() => setBetAmount(Math.min(balance, betAmount * 2))} className="px-2.5 h-11 bg-white/5 hover:bg-white/10 text-[10px] font-bold text-[#94A3B8] rounded-xl transition-colors cursor-pointer">2×</button>
          <button onClick={() => setBetAmount(Math.floor(balance))} className="px-3 h-11 bg-white/5 hover:bg-white/10 text-[10px] font-bold text-[#94A3B8] rounded-xl transition-colors cursor-pointer">MAX</button>
        </div>

        {/* Quick Bets */}
        <div className="flex gap-1.5">
          {quickBets.map((amt) => (
            <button
              key={amt}
              onClick={() => setBetAmount(amt)}
              className={`flex-1 h-8 rounded-lg text-xs font-semibold transition-all cursor-pointer ${betAmount === amt ? 'bg-[#1C6FBF] text-white shadow-md shadow-[#1C6FBF]/20' : 'bg-white/5 text-[#94A3B8] hover:bg-white/10 hover:text-white'}`}
            >
              {amt >= 1000 ? `${amt / 1000}K` : amt}
            </button>
          ))}
        </div>

        {/* Auto Cash-Out Toggle */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="w-3.5 h-3.5 text-[#64748B]" />
            <span className="text-[11px] font-medium text-[#94A3B8]">Auto Cash-Out</span>
          </div>
          <div className="flex items-center gap-2">
            {autoCashOut && (
              <div className="flex items-center gap-1 bg-[#0A0E14] rounded-lg px-2 py-1">
                <input
                  type="number"
                  step="0.1"
                  min="1.1"
                  value={autoCashOutValue}
                  onChange={(e) => setAutoCashOutValue(Math.max(1.1, parseFloat(e.target.value) || 1.1))}
                  className="w-12 bg-transparent text-xs text-white font-bold tabular-nums focus:outline-none text-right"
                />
                <span className="text-[10px] text-[#64748B] font-semibold">x</span>
              </div>
            )}
            <button
              onClick={() => setAutoCashOut(!autoCashOut)}
              className={`w-10 h-6 rounded-full transition-all cursor-pointer relative ${autoCashOut ? 'bg-[#1C6FBF]' : 'bg-white/10'}`}
            >
              <div className={`w-4 h-4 rounded-full bg-white absolute top-1 transition-all shadow-sm ${autoCashOut ? 'left-5' : 'left-1'}`} />
            </button>
          </div>
        </div>

        {/* Action Buttons */}
        <AnimatePresence mode="wait">
          {displayPhase === 'waiting' && !hasBet && (
            <motion.button key="pb" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} onClick={handlePlaceBet} disabled={balance < betAmount}
              className="w-full h-12 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 disabled:from-white/5 disabled:to-white/5 disabled:text-[#64748B] text-white text-sm font-bold rounded-xl transition-all cursor-pointer disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 disabled:shadow-none">
              <TrendingUp className="w-4 h-4" /> PLACE BET ₹{betAmount.toLocaleString('en-IN')}
            </motion.button>
          )}
          {displayPhase === 'waiting' && hasBet && (
            <motion.div key="bp" initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }}
              className="w-full h-12 bg-[#1C6FBF]/10 border border-[#1C6FBF]/20 rounded-xl flex items-center justify-center gap-2">
              <div className="w-2 h-2 rounded-full bg-[#1C6FBF] animate-pulse" />
              <span className="text-sm font-semibold text-[#1C6FBF]">₹{betAmount.toLocaleString('en-IN')} — Waiting for round...</span>
            </motion.div>
          )}
          {displayPhase === 'running' && hasBet && !cashedOut && (
            <motion.button key="co" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }} onClick={handleCashOut}
              className="w-full h-14 bg-gradient-to-r from-[#3B9EFF] to-[#1C6FBF] hover:from-[#5CB8FF] hover:to-[#2B8AE8] text-white text-base font-black rounded-xl transition-all cursor-pointer flex items-center justify-center gap-3 shadow-lg shadow-[#3B9EFF]/30 relative overflow-hidden">
              {/* Pulsing glow */}
              <motion.div
                className="absolute inset-0 bg-gradient-to-r from-[#5CB8FF] to-[#3B9EFF]"
                animate={{ opacity: [0.3, 0.6, 0.3] }}
                transition={{ repeat: Infinity, duration: 1.5 }}
              />
              <motion.span animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 0.8 }} className="relative z-10">CASH OUT</motion.span>
              <motion.span className="relative z-10 tabular-nums font-black" animate={{ scale: [1, 1.05, 1] }} transition={{ repeat: Infinity, duration: 0.8 }}>
                ₹{Math.floor(potentialWin).toLocaleString('en-IN')}
              </motion.span>
            </motion.button>
          )}
          {displayPhase === 'running' && !hasBet && (
            <motion.div key="nb" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-12 bg-white/5 rounded-xl flex items-center justify-center">
              <span className="text-xs text-[#64748B]">Round in progress — Place bet next round</span>
            </motion.div>
          )}
          {(displayPhase === 'crashed' || cashedOut) && displayPhase !== 'waiting' && (
            <motion.div key="rs" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="w-full h-12 bg-white/5 rounded-xl flex items-center justify-center">
              <span className="text-xs text-[#64748B]">Next round starting soon...</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
