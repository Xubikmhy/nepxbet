'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { useUIStore } from '@/store/useUIStore';
import CrashGame from '@/components/casino/CrashGame';
import DiceGame from '@/components/casino/DiceGame';

export default function CasinoGameOverlay() {
  const activeGame = useUIStore((s) => s.activeCasinoGame);
  const closeCasinoGame = useUIStore((s) => s.closeCasinoGame);

  return (
    <AnimatePresence>
      {activeGame && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[95] bg-[#0D1117] flex flex-col"
        >
          {/* Close backdrop area - tap top-left */}
          <div className="absolute inset-0 -z-10" />

          {/* Game Content */}
          <div className="flex-1 flex flex-col min-h-0">
            {activeGame === 'crash' && <CrashGame />}
            {activeGame === 'dice' && <DiceGame />}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
