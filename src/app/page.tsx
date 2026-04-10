'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Info,
  ShoppingCart,
} from 'lucide-react';
import AppShell from '@/components/layout/AppShell';
import LoginModal from '@/components/auth/LoginModal';
import RegisterModal from '@/components/auth/RegisterModal';
import DepositModal from '@/components/wallet/DepositModal';
import WithdrawModal from '@/components/wallet/WithdrawModal';
import AccountSheet from '@/components/account/AccountSheet';
import BetslipDrawer from '@/components/betting/BetslipDrawer';
import SearchOverlay from '@/components/search/SearchOverlay';
import MatchDetail from '@/components/match/MatchDetail';
import NotificationCenter from '@/components/notification/NotificationCenter';
import SportsTab from '@/components/tabs/SportsTab';
import LiveTab from '@/components/tabs/LiveTab';
import CasinoTab from '@/components/tabs/CasinoTab';
import PromotionsTab from '@/components/tabs/PromotionsTab';
import MyBetsTab from '@/components/tabs/MyBetsTab';
import { useMatchStore } from '@/store/useMatchStore';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { useBettingStore } from '@/store/useBettingStore';
import { allMatches } from '@/lib/mockData';
import type { ActiveTab } from '@/types';
import { useLiveSimulation, hydrateSimulateLivePref } from '@/hooks/useLiveSimulation';

// ─── Toast Container ────────────────────────────────────────────────────────

function ToastContainer() {
  const toasts = useUIStore((s) => s.toasts);
  const removeToast = useUIStore((s) => s.removeToast);

  return (
    <div className="fixed top-16 left-4 right-4 z-[100] flex flex-col gap-2 pointer-events-none">
      <AnimatePresence>
        {toasts.map((toast) => {
          const iconMap = {
            success: <CheckCircle2 className="h-4 w-4 text-green-400 flex-shrink-0" />,
            error: <XCircle className="h-4 w-4 text-red-400 flex-shrink-0" />,
            warning: <AlertTriangle className="h-4 w-4 text-yellow-400 flex-shrink-0" />,
            info: <Info className="h-4 w-4 text-blue-400 flex-shrink-0" />,
          };

          return (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, y: -10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-xl shadow-lg backdrop-blur-sm"
              style={{
                background: 'rgba(22,27,34,0.95)',
                border: '1px solid rgba(255,255,255,0.1)',
              }}
            >
              {iconMap[toast.type]}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white">{toast.title}</p>
                {toast.message && (
                  <p className="text-xs text-[#94A3B8] mt-0.5">{toast.message}</p>
                )}
              </div>
              <button
                onClick={() => removeToast(toast.id)}
                className="flex-shrink-0 text-[#64748B] hover:text-white transition-colors cursor-pointer"
              >
                <XCircle className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

// ─── Session Hydrator ───────────────────────────────────────────────────────

function SessionHydrator() {
  const hydrateFromStorage = useUserStore((s) => s.hydrateFromStorage);

  useEffect(() => {
    hydrateFromStorage();
    hydrateSimulateLivePref();
  }, [hydrateFromStorage]);

  return null;
}

// ─── Tab Components Map ─────────────────────────────────────────────────────

function TabContent({ activeTab }: { activeTab: ActiveTab }) {
  switch (activeTab) {
    case 'sports':
      return <SportsTab />;
    case 'live':
      return <LiveTab />;
    case 'casino':
      return <CasinoTab />;
    case 'promotions':
      return <PromotionsTab />;
    case 'my-bets':
      return <MyBetsTab />;
    default:
      return <SportsTab />;
  }
}

// ─── Floating Betslip Button ────────────────────────────────────────────────

function FloatingBetslipButton() {
  const selectionCount = useBettingStore((s) => s.selections.length);
  const isBetslipOpen = useUIStore((s) => s.isBetslipOpen);
  const openBetslip = useUIStore((s) => s.openBetslip);
  const prevCountRef = useRef(0);
  const [isBouncing, setIsBouncing] = useState(false);

  // Detect when a new selection is added → trigger bounce
  useEffect(() => {
    if (selectionCount > prevCountRef.current && prevCountRef.current > 0) {
      setIsBouncing(true); // eslint-disable-line react-hooks/set-state-in-effect
      const timer = setTimeout(() => setIsBouncing(false), 400);
      return () => clearTimeout(timer);
    }
    prevCountRef.current = selectionCount;
  }, [selectionCount]);

  if (selectionCount === 0 || isBetslipOpen) return null;

  return (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{
        scale: 1,
        opacity: 1,
      }}
      exit={{ scale: 0, opacity: 0 }}
      whileTap={{ scale: 0.92 }}
      onClick={openBetslip}
      className="fixed bottom-[68px] right-4 z-[35] bg-[#1C6FBF] text-white rounded-full
                 w-12 h-12 flex items-center justify-center shadow-lg shadow-[#1C6FBF]/30
                 hover:bg-[#1560D4] transition-colors cursor-pointer active:scale-[0.92]"
    >
      <motion.div
        animate={
          isBouncing
            ? { scale: [1, 1.3, 0.9, 1.1, 1] }
            : { scale: 1 }
        }
        transition={{ duration: 0.4, ease: 'easeInOut' }}
      >
        <ShoppingCart className="w-5 h-5" />
      </motion.div>
      <motion.span
        key={selectionCount}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        className="absolute -top-1 -right-1 bg-[#FFB800] text-black text-[10px] font-bold
                     w-5 h-5 rounded-full flex items-center justify-center tabular-nums
                     shadow-sm"
      >
        {selectionCount}
      </motion.span>
    </motion.button>
  );
}

// ─── Main Page ──────────────────────────────────────────────────────────────

export default function Home() {
  const loadMatches = useMatchStore((s) => s.loadMatches);
  const activeTab = useUIStore((s) => s.activeTab);

  // Drive the live score simulation (only runs when isSimulatingLive is true)
  useLiveSimulation();

  useEffect(() => {
    loadMatches(allMatches);
  }, [loadMatches]);

  return (
    <>
      <SessionHydrator />

      <AppShell>
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
          >
            <TabContent activeTab={activeTab} />
          </motion.div>
        </AnimatePresence>
      </AppShell>

      {/* Floating Betslip Counter */}
      <AnimatePresence>
        <FloatingBetslipButton />
      </AnimatePresence>

      {/* Global Modals (outside AppShell) */}
      <LoginModal />
      <RegisterModal />
      <DepositModal />
      <WithdrawModal />
      <AccountSheet />
      <BetslipDrawer />
      <SearchOverlay />
      <MatchDetail />
      <NotificationCenter />
      <ToastContainer />
    </>
  );
}
