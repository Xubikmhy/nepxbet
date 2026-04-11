'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useUIStore } from '@/store/useUIStore';
import CrashGame from '@/components/casino/CrashGame';
import DiceGame from '@/components/casino/DiceGame';
import MinesGame from '@/components/casino/MinesGame';
import PlinkoGame from '@/components/casino/PlinkoGame';
import LuckyWheel from '@/components/casino/LuckyWheel';

export default function CasinoGameOverlay() {
  const activeGame = useUIStore((s) => s.activeCasinoGame);
  return (
    <AnimatePresence>
      {activeGame && (
        <motion.div
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 300 }}
          className="fixed inset-0 z-[95] bg-[#0D1117] flex flex-col"
        >
          {/* Game Content */}
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {activeGame === 'crash' && <CrashGame />}
            {activeGame === 'dice' && <DiceGame />}
            {activeGame === 'mines' && <MinesGame />}
            {activeGame === 'plinko' && <PlinkoGame />}
            {activeGame === 'lucky-wheel' && <LuckyWheel />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
