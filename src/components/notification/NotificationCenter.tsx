'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  X,
  TrendingUp,
  TrendingDown,
  Gift,
  AlertCircle,
  CheckCircle2,
  Clock,
  Trophy,
} from 'lucide-react';
import { useUIStore } from '@/store/useUIStore';
import { Z_INDEX, ANIMATION_TIMING } from '@/lib/constants';

// ─── Types ──────────────────────────────────────────────────────────────────

type NotificationType = 'win' | 'loss' | 'odds' | 'promo';

interface Notification {
  id: number;
  type: NotificationType;
  title: string;
  desc: string;
  time: string;
  read: boolean;
}

type FilterTab = 'all' | 'bets' | 'promos';

// ─── Mock Data ──────────────────────────────────────────────────────────────

const mockNotifications: Notification[] = [
  { id: 1, type: 'win', title: 'Bet Won!', desc: 'Man City vs Arsenal \u2014 You won \u20b9450', time: '5 min ago', read: false },
  { id: 2, type: 'promo', title: '\ud83c\udf81 Bonus Credited', desc: '\u20b9500 welcome bonus added to your account', time: '1 hr ago', read: false },
  { id: 3, type: 'odds', title: 'Odds Changed', desc: 'CSK vs MI: CSK odds changed from 1.45 to 1.50', time: '2 hrs ago', read: true },
  { id: 4, type: 'loss', title: 'Bet Lost', desc: 'Lakers vs Warriors \u2014 Better luck next time', time: '3 hrs ago', read: true },
  { id: 5, type: 'win', title: 'Cash Out Successful', desc: 'BVB vs RBL \u2014 You cashed out \u20b9320', time: '5 hrs ago', read: true },
  { id: 6, type: 'promo', title: 'New Promotions', desc: 'Check out this week\'s IPL cashback offer!', time: '1d ago', read: true },
  { id: 7, type: 'win', title: 'Accumulator Won!', desc: '3-fold accumulator \u2014 You won \u20b91,250', time: '1d ago', read: true },
  { id: 8, type: 'loss', title: 'Bet Lost', desc: 'Djokovic vs Alcaraz \u2014 Better luck next time', time: '2d ago', read: true },
];

// ─── Helpers ────────────────────────────────────────────────────────────────

const TABS: { key: FilterTab; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'bets', label: 'Bets' },
  { key: 'promos', label: 'Promos' },
];

function notificationIcon(type: NotificationType) {
  switch (type) {
    case 'win':
      return <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />;
    case 'loss':
      return <TrendingDown className="w-4 h-4 text-red-400 shrink-0" />;
    case 'odds':
      return <TrendingUp className="w-4 h-4 text-blue-400 shrink-0" />;
    case 'promo':
      return <Gift className="w-4 h-4 text-[#FFB800] shrink-0" />;
    default:
      return <AlertCircle className="w-4 h-4 text-[#94A3B8] shrink-0" />;
  }
}

function filterNotifications(notifications: Notification[], tab: FilterTab): Notification[] {
  if (tab === 'all') return notifications;
  if (tab === 'bets') return notifications.filter((n) => n.type === 'win' || n.type === 'loss' || n.type === 'odds');
  if (tab === 'promos') return notifications.filter((n) => n.type === 'promo');
  return notifications;
}

// ─── Notification Card ─────────────────────────────────────────────────────

function NotificationCard({ notification }: { notification: Notification }) {
  return (
    <div
      className={`relative rounded-lg p-3 bg-[#0F172A] border border-white/5
                  transition-colors hover:bg-[#1a2435]`}
    >
      {/* Unread indicator */}
      {!notification.read && (
        <span className="absolute left-0 top-3 -translate-x-[5px] w-[3px] h-[10px] rounded-full bg-[#1C6FBF]" />
      )}

      <div className="flex gap-3">
        {/* Icon */}
        <div className="flex items-start justify-center w-8 h-8 rounded-full bg-white/5 shrink-0 mt-0.5">
          {notificationIcon(notification.type)}
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className={`text-sm leading-snug ${!notification.read ? 'font-bold text-white' : 'font-medium text-[#CBD5E1]'}`}>
              {notification.title}
            </p>
          </div>
          <p className="text-xs text-[#94A3B8] mt-0.5 line-clamp-2 leading-relaxed">
            {notification.desc}
          </p>
          <div className="flex items-center gap-1 mt-1.5">
            <Clock className="w-3 h-3 text-[#64748B]" />
            <span className="text-[10px] text-[#64748B]">{notification.time}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Empty State ────────────────────────────────────────────────────────────

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="w-14 h-14 rounded-full bg-white/5 flex items-center justify-center mb-4">
        <Bell className="w-7 h-7 text-[#64748B]" />
      </div>
      <p className="text-sm font-medium text-[#94A3B8]">No notifications yet</p>
      <p className="text-xs text-[#64748B] mt-1">
        Bet results and promotions will appear here
      </p>
    </div>
  );
}

// ─── Notification Center ───────────────────────────────────────────────────

export default function NotificationCenter() {
  const isNotificationOpen = useUIStore((s) => s.isNotificationOpen);
  const closeNotifications = useUIStore((s) => s.closeNotifications);

  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [notifications, setNotifications] = useState<Notification[]>(mockNotifications);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const filtered = filterNotifications(notifications, activeTab);

  const handleMarkAllRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  return (
    <AnimatePresence>
      {isNotificationOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            key="notification-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: ANIMATION_TIMING.normal / 1000 }}
            onClick={closeNotifications}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            style={{ zIndex: Z_INDEX.modalBackdrop }}
          />

          {/* Panel */}
          <motion.div
            key="notification-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{
              type: 'spring',
              stiffness: 300,
              damping: 30,
            }}
            className="fixed top-0 right-0 bottom-0 min-w-[320px] max-w-[400px] w-full flex flex-col
                       bg-[#1E293B] border-l border-white/10 shadow-2xl"
            style={{ zIndex: Z_INDEX.modal }}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-white/80" />
                <h2 className="text-sm font-bold text-white">Notifications</h2>
                {unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#1C6FBF] text-white tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="h-8 px-2.5 rounded-full text-[11px] font-medium text-[#94A3B8]
                               hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
                <button
                  onClick={closeNotifications}
                  className="flex items-center justify-center w-8 h-8 rounded-full
                             bg-[#0F172A] border border-white/10
                             hover:border-[#94A3B8] hover:bg-white/10
                             active:bg-[#94A3B8]/20 transition-colors cursor-pointer"
                  aria-label="Close notifications"
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex items-center gap-1 px-4 py-2 border-b border-white/10">
              {TABS.map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => setActiveTab(tab.key)}
                  className={`h-8 px-3 rounded-full text-xs font-medium transition-colors cursor-pointer
                    ${activeTab === tab.key
                      ? 'bg-[#1C6FBF] text-white'
                      : 'bg-white/5 text-[#94A3B8] hover:bg-white/10 hover:text-white'
                    }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Notification List */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-3">
              {filtered.length > 0 ? (
                <div className="flex flex-col gap-2">
                  {filtered.map((notification) => (
                    <NotificationCard
                      key={notification.id}
                      notification={notification}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState />
              )}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
