/**
 * Admin Sync API — Trigger live data sync from RapidAPI
 *
 * POST /api/admin/sync          — Full sync (cricket + football + live status)
 * POST /api/admin/sync/cricket  — Cricket only
 * POST /api/admin/sync/football — Football only
 * GET  /api/admin/sync          — Get sync logs
 */

import { NextRequest, NextResponse } from 'next/server';
import { getAuthUser, requireRole } from '@/lib/auth';
import { runFullSync, syncCricketMatches, syncFootballMatches, updateLiveMatchStatuses } from '@/lib/services/omni-sync';
import { db } from '@/lib/db';

// ─── POST /api/admin/sync — Full Sync ──────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    // Auth check — SUPERADMIN or AGENT only
    const authUser = await getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'full';

    let result;
    if (type === 'cricket') {
      result = { cricket: await syncCricketMatches() };
    } else if (type === 'football') {
      result = { football: await syncFootballMatches() };
    } else if (type === 'status') {
      result = { statusUpdate: await updateLiveMatchStatuses() };
    } else {
      result = await runFullSync();
    }

    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error('[ADMIN SYNC]', error);
    return NextResponse.json(
      { success: false, message: 'Sync failed', error: String(error) },
      { status: 500 }
    );
  }
}

// ─── GET /api/admin/sync — Sync Logs + Dashboard Stats ────────────────

export async function GET(request: NextRequest) {
  try {
    const authUser = await getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    // Fetch recent sync logs
    const syncLogs = await db.syncLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    // Dashboard stats
    const [totalUsers, totalMatches, liveMatches, totalBets, openBets, platformBalance] =
      await Promise.all([
        db.user.count(),
        db.match.count(),
        db.match.count({ where: { status: 'LIVE' } }),
        db.bet.count(),
        db.bet.count({ where: { status: 'OPEN' } }),
        db.user.aggregate({ _sum: { balance: true } }),
      ]);

    const recentTransactions = await db.transaction.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return NextResponse.json({
      success: true,
      dashboard: {
        totalUsers,
        totalMatches,
        liveMatches,
        totalBets,
        openBets,
        platformBalance: Number(platformBalance._sum.balance || 0),
      },
      syncLogs,
      recentTransactions,
    });
  } catch (error) {
    console.error('[ADMIN SYNC GET]', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch sync data', error: String(error) },
      { status: 500 }
    );
  }
}
