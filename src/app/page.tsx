'use client';

import { useEffect } from 'react';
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
import ReferralModal from '@/components/wallet/ReferralModal';
import DailyRewardsModal from '@/components/rewards/DailyRewardsModal';
import WithdrawModal from '@/components/wallet/WithdrawModal';
import TopUpRequestModal from '@/components/wallet/TopUpRequestModal';
import AccountSheet from '@/components/account/AccountSheet';
import BetslipDrawer from '@/components/betting/BetslipDrawer';
import SearchOverlay from '@/components/search/SearchOverlay';
import MatchDetail from '@/components/match/MatchDetail';
import NotificationCenter from '@/components/notification/NotificationCenter';
import CasinoGameOverlay from '@/components/casino/CasinoGameOverlay';
import LiveActivityFeed from '@/components/live/LiveActivityFeed';
import AchievementCenter from '@/components/achievements/AchievementCenter';
import AchievementNotificationToast from '@/components/achievements/AchievementNotificationToast';
import SportsTab from '@/components/tabs/SportsTab';
import LiveTab from '@/components/tabs/LiveTab';
import FavoritesTab from '@/components/tabs/FavoritesTab';
import CasinoTab from '@/components/tabs/CasinoTab';
import PromotionsTab from '@/components/tabs/PromotionsTab';
import MyBetsTab from '@/components/tabs/MyBetsTab';
import AgentTab from '@/components/tabs/AgentTab';
import SuperAdminTab from '@/components/tabs/SuperAdminTab';
import { useMatchStore } from '@/store/useMatchStore';
import { useBettingStore } from '@/store/useBettingStore';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore, hydrateLiveActivityPref } from '@/store/useUIStore';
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
    hydrateLiveActivityPref();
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
    case 'favorites':
      return <FavoritesTab />;
    case 'casino':
      return <CasinoTab />;
    case 'promotions':
      return <PromotionsTab />;
    case 'my-bets':
      return <MyBetsTab />;
    case 'agent':
      return <AgentTab />;
    case 'admin':
      return <SuperAdminTab />;
    default:
      return <SportsTab />;
  }
}

// ─── Role Redirect Guard ───────────────────────────────────────────────────
// Prevents unauthorized users from viewing admin/agent tabs.

function RoleRedirectGuard({ children }: { children: React.ReactNode }) {
  const activeTab = useUIStore((s) => s.activeTab);
  const setActiveTab = useUIStore((s) => s.setActiveTab);
  const role = useUserStore((s) => s.role);

  useEffect(() => {
    // Players can't access admin or agent tabs
    if (role === 'PLAYER' && (activeTab === 'admin' || activeTab === 'agent')) {
      setActiveTab('sports');
    }
    // Agents can't access admin tab
    if (role === 'AGENT' && activeTab === 'admin') {
      setActiveTab('agent');
    }
  }, [activeTab, role, setActiveTab]);

  return <>{children}</>;
}

// ─── Floating Betslip Button ───────────────────────────────────────────────

function FloatingBetslipButton() {
  const selectionCount = useBettingStore((s) => s.selections.length);
  const isBetslipOpen = useUIStore((s) => s.isBetslipOpen);
  const openBetslip = useUIStore((s) => s.openBetslip);

  if (selectionCount === 0 || isBetslipOpen) return null;

  return (
    <motion.button
      onClick={openBetslip}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      exit={{ scale: 0 }}
      className="fixed bottom-[72px] right-4 z-[80] flex items-center gap-2 h-12 px-4 rounded-full bg-[#1C6FBF] text-white font-semibold shadow-lg shadow-[#1C6FBF]/30 btn-press cursor-pointer"
      aria-label={`Open betslip (${selectionCount} selections)`}
    >
      <ShoppingCart className="w-5 h-5" />
      <span className="bg-[#3B9EFF] text-white text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">
        {selectionCount > 99 ? '99+' : selectionCount}
      </span>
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
        <RoleRedirectGuard>
          <AnimatePresence mode="sync">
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
        </RoleRedirectGuard>
      </AppShell>

      {/* Global Modals (outside AppShell) */}
      <LoginModal />
      <RegisterModal />
      <DepositModal />
      <ReferralModal />
      <DailyRewardsModal />
      <WithdrawModal />
      <TopUpRequestModal />
      <AccountSheet />
      <BetslipDrawer />
      <SearchOverlay />
      <MatchDetail />
      <NotificationCenter />
      <ToastContainer />
      <AchievementCenter />
      <AchievementNotificationToast />
      <LiveActivityFeed />
      <CasinoGameOverlay />
      <AnimatePresence>
        <FloatingBetslipButton />
      </AnimatePresence>
    </>
  );
}
