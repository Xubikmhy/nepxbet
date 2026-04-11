'use client';

import { motion } from 'framer-motion';
import { Target, TrendingUp, Shield, Zap, CircleDot } from 'lucide-react';

interface MatchStatsWidgetProps {
  homeTeam: string;
  awayTeam: string;
  sport?: string;
}

// Stat bar component - shows two team stats side by side
function StatBar({ label, homeValue, awayValue, homeColor, awayColor }: {
  label: string;
  homeValue: number;
  awayValue: number;
  homeColor?: string;
  awayColor?: string;
}) {
  const total = homeValue + awayValue || 1;
  const homePct = (homeValue / total) * 100;
  const awayPct = (awayValue / total) * 100;
  const hColor = homeColor || '#1C6FBF';
  const aColor = awayColor || '#FF4444';

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-white tabular-nums w-8 text-right">{homeValue}</span>
        <span className="text-[10px] text-[#64748B] font-medium uppercase tracking-wider flex-1 text-center">{label}</span>
        <span className="font-bold text-white tabular-nums w-8 text-left">{awayValue}</span>
      </div>
      <div className="flex h-1.5 rounded-full overflow-hidden bg-[#0F172A] gap-[2px]">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${homePct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="h-full rounded-l-full"
          style={{ backgroundColor: hColor }}
        />
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${awayPct}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
          className="h-full rounded-r-full"
          style={{ backgroundColor: aColor }}
        />
      </div>
    </div>
  );
}

export default function MatchStatsWidget({ homeTeam, awayTeam, sport = 'football' }: MatchStatsWidgetProps) {
  // Stats vary by sport
  const isFootball = sport === 'football';

  const stats = isFootball ? [
    { label: 'Possession', homeValue: 58, awayValue: 42 },
    { label: 'Shots', homeValue: 12, awayValue: 7 },
    { label: 'Shots on Target', homeValue: 5, awayValue: 3 },
    { label: 'Corners', homeValue: 6, awayValue: 4 },
    { label: 'Fouls', homeValue: 9, awayValue: 11 },
    { label: 'Passes', homeValue: 342, awayValue: 287 },
    { label: 'Pass Accuracy', homeValue: 87, awayValue: 81 },
    { label: 'Offsides', homeValue: 2, awayValue: 4 },
  ] : [
    { label: 'Points Q1', homeValue: 28, awayValue: 31 },
    { label: 'Points Q2', homeValue: 32, awayValue: 25 },
    { label: 'Points Q3', homeValue: 27, awayValue: 35 },
    { label: 'Total Rebounds', homeValue: 38, awayValue: 42 },
    { label: 'Assists', homeValue: 22, awayValue: 19 },
    { label: 'Steals', homeValue: 7, awayValue: 5 },
  ];

  return (
    <div className="bg-[#1E293B] rounded-xl border border-white/5 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#0F172A]/50 border-b border-white/5">
        <span className="text-xs font-bold text-[#1C6FBF]">{homeTeam}</span>
        <div className="flex items-center gap-1.5">
          <CircleDot className="w-3 h-3 text-[#FF4444] animate-pulse" />
          <span className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider">Live Stats</span>
        </div>
        <span className="text-xs font-bold text-[#FF4444]">{awayTeam}</span>
      </div>

      {/* Stats */}
      <div className="flex flex-col gap-3 p-4">
        {stats.map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: i * 0.05 }}
          >
            <StatBar
              label={stat.label}
              homeValue={stat.homeValue}
              awayValue={stat.awayValue}
            />
          </motion.div>
        ))}
      </div>

      {/* Key Highlights */}
      <div className="px-4 pb-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="bg-[#0F172A] rounded-lg p-2.5 flex flex-col items-center gap-1">
            <Target className="w-4 h-4 text-[#1C6FBF]" />
            <span className="text-xs font-bold text-white tabular-nums">{isFootball ? '19' : '87'}</span>
            <span className="text-[8px] text-[#64748B]">Total Shots</span>
          </div>
          <div className="bg-[#0F172A] rounded-lg p-2.5 flex flex-col items-center gap-1">
            <Shield className="w-4 h-4 text-[#22C55E]" />
            <span className="text-xs font-bold text-white tabular-nums">{isFootball ? '8' : '12'}</span>
            <span className="text-[8px] text-[#64748B]">On Target</span>
          </div>
          <div className="bg-[#0F172A] rounded-lg p-2.5 flex flex-col items-center gap-1">
            <Zap className="w-4 h-4 text-[#3B9EFF]" />
            <span className="text-xs font-bold text-white tabular-nums">{isFootball ? '3' : '2'}</span>
            <span className="text-[8px] text-[#64748B]">Yellow Cards</span>
          </div>
        </div>
      </div>
    </div>
  );
}
