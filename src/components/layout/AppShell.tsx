'use client';

import { type ReactNode } from 'react';
import Header from './Header';
import SportsNav from './SportsNav';
import BottomNav from './BottomNav';
import { HEADER_HEIGHT, SPORTS_NAV_HEIGHT, BOTTOM_NAV_HEIGHT } from '@/lib/constants';

const TOP_OFFSET = HEADER_HEIGHT + SPORTS_NAV_HEIGHT; // 88px
const BOTTOM_OFFSET = BOTTOM_NAV_HEIGHT; // 56px

interface AppShellProps {
  children: ReactNode;
}

export default function AppShell({ children }: AppShellProps) {
  return (
    <div className="min-h-dvh flex flex-col bg-[#0F172A]">
      {/* Fixed header */}
      <Header />

      {/* Sticky sports nav (sticks below header) */}
      <SportsNav />

      {/* Main scrollable content area */}
      <main
        className="flex-1"
        style={{
          paddingTop: `${TOP_OFFSET}px`,
          paddingBottom: `${BOTTOM_OFFSET}px`,
        }}
      >
        {children}
      </main>

      {/* Fixed bottom navigation */}
      <BottomNav />
    </div>
  );
}
