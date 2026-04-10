'use client';

import { Search, LogIn, Wallet, User, Bell } from 'lucide-react';
import { useUserStore } from '@/store/useUserStore';
import { useUIStore } from '@/store/useUIStore';
import { HEADER_HEIGHT, Z_INDEX } from '@/lib/constants';

export default function Header() {
  const { isAuthenticated, balance, role } = useUserStore();
  const { openLogin, openDepositModal, openAccountSheet, openSearch, openNotifications } = useUIStore();

  return (
    <header
      className="sticky top-0 flex items-center justify-between px-4 bg-[#1C6FBF] border-b border-white/10 backdrop-blur-sm"
      style={{ height: `${HEADER_HEIGHT}px`, zIndex: Z_INDEX.sticky }}
    >
      {/* Left: Logo */}
      <div className="flex items-center gap-1 shrink-0">
        <span className="text-lg font-extrabold tracking-tight text-white">
          NEPX
        </span>
        <span className="text-lg font-extrabold tracking-tight text-[#FF6B00]">
          BET
        </span>
      </div>

      {/* Center: Search trigger */}
      <button
        onClick={openSearch}
        className="relative flex-1 max-w-[260px] mx-3 flex items-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 rounded-full"
        aria-label="Open search"
      >
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40 pointer-events-none" />
        <span className="w-full h-9 pl-9 pr-4 rounded-full bg-white/10 border border-white/20 text-sm text-white/40 flex items-center transition-shadow duration-150 peer-hover:ring-2 peer-hover:ring-white/30">
          Search events...
        </span>
      </button>

      {/* Right: Balance / Login */}
      <div className="flex items-center gap-2 shrink-0">
        {isAuthenticated ? (
          <>
            {/* Notification Bell */}
            <button
              onClick={openNotifications}
              className="relative flex items-center justify-center w-9 h-9 rounded-full bg-white/10 hover:bg-white/15 transition-colors duration-150 cursor-pointer btn-press"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4 text-white/80" />
              {/* Unread dot */}
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#1C6FBF]" />
            </button>
            <button
              onClick={openDepositModal}
              className="flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 transition-colors duration-150 btn-press"
              aria-label="Deposit"
            >
              <Wallet className="w-3.5 h-3.5 text-white/80" />
              <span className="text-sm font-semibold text-white/80 tabular-nums">
                ₹{(balance ?? 0).toLocaleString('en-IN')}
              </span>
            </button>
            <button
              onClick={openAccountSheet}
              className="relative flex items-center justify-center w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 transition-colors duration-150 btn-press"
              aria-label="User profile"
            >
              <User className="w-4 h-4 text-white" />
              {role === 'SUPERADMIN' && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-red-500 ring-1 ring-[#1C6FBF]" />
              )}
              {role === 'AGENT' && (
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FFB800] ring-1 ring-[#1C6FBF]" />
              )}
            </button>
          </>
        ) : (
          <button
            onClick={openLogin}
            className="flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/10 hover:bg-white/15 border border-white/20 text-white text-sm font-semibold transition-colors duration-150 btn-press"
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Login</span>
          </button>
        )}
      </div>
    </header>
  );
}
