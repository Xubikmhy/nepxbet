/**
 * Omni-Sync Engine — Live Match Data & Odds Integration
 *
 * Server-side only module. Fetches real-time match data from RapidAPI endpoints,
 * applies the house vig (6.5% margin), and stores matches with adjusted odds
 * in Neon PostgreSQL via Prisma.
 *
 * Usage:
 *   import { runFullSync, syncCricketMatches, syncFootballMatches } from '@/lib/services/omni-sync';
 */

import { db } from '@/lib/db';
import { Prisma } from '@prisma/client';

// ─── CONSTANTS ──────────────────────────────────────────────────────────

/** 6.5% house margin — displayed odds = API odds × this factor */
export const VIG_FACTOR = 0.935;

const RAPIDAPI_KEY = process.env.RAPIDAPI_KEY;
const CRICKET_HOST = process.env.RAPIDAPI_CRICKET_HOST;
const FOOTBALL_HOST = process.env.RAPIDAPI_FOOTBALL_HOST;
const ODDS_HOST = process.env.RAPIDAPI_ODDS_HOST;

// ─── TYPES ─────────────────────────────────────────────────────────────

export interface SyncResult {
  success: boolean;
  synced: number;
  errors: number;
  message: string;
}

interface RapidApiHeaders {
  'x-rapidapi-key': string;
  'x-rapidapi-host': string;
}

// ─── HELPERS ───────────────────────────────────────────────────────────

function cricketHeaders(): RapidApiHeaders {
  return {
    'x-rapidapi-key': RAPIDAPI_KEY || '',
    'x-rapidapi-host': CRICKET_HOST || '',
  };
}

function footballHeaders(): RapidApiHeaders {
  return {
    'x-rapidapi-key': RAPIDAPI_KEY || '',
    'x-rapidapi-host': FOOTBALL_HOST || '',
  };
}

function oddsHeaders(): RapidApiHeaders {
  return {
    'x-rapidapi-key': RAPIDAPI_KEY || '',
    'x-rapidapi-host': ODDS_HOST || '',
  };
}

/** Apply house vig to raw API odds */
function applyVig(rawOdds: number): number {
  return Math.round(rawOdds * VIG_FACTOR * 100) / 100;
}

/** Safely parse a date string, return null on failure */
function parseDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr) return null;
  try {
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  } catch {
    return null;
  }
}

/** Create a SyncLog entry */
async function logSync(source: string, result: SyncResult, durationMs?: number): Promise<void> {
  try {
    await db.syncLog.create({
      data: {
        source,
        status: result.success ? 'SUCCESS' : 'ERROR',
        recordsSynced: result.synced,
        errorMessage: result.success ? null : result.message,
        durationMs,
      },
    });
  } catch {
    // Non-critical — don't let sync logging break the sync
  }
}

// ─── CRICKET SYNC ──────────────────────────────────────────────────────

/**
 * Fetch fixtures from cricket-live-data RapidAPI and upsert into Match/Market/Outcome tables.
 * Focuses on IPL and international cricket fixtures.
 */
export async function syncCricketMatches(): Promise<SyncResult> {
  const start = Date.now();
  const result: SyncResult = { success: true, synced: 0, errors: 0, message: '' };

  try {
    const response = await fetch(
      'https://cricket-live-data.p.rapidapi.com/fixture',
      { headers: cricketHeaders(), signal: AbortSignal.timeout(15000) }
    );

    if (!response.ok) {
      return { success: false, synced: 0, errors: 0, message: `Cricket API returned ${response.status}` };
    }

    const data = await response.json();
    const fixtures: Array<Record<string, unknown>> = data?.data || data?.fixtures || data || [];

    if (!Array.isArray(fixtures) || fixtures.length === 0) {
      return { success: true, synced: 0, errors: 0, message: 'No cricket fixtures found' };
    }

    for (const fixture of fixtures) {
      try {
        const apiId = String(fixture.id || fixture.fixture_id || '');
        if (!apiId || apiId === 'undefined') continue;

        const homeTeam = String(fixture.home_team || fixture.team_home || fixture.teamA || 'TBD');
        const awayTeam = String(fixture.away_team || fixture.team_away || fixture.teamB || 'TBD');
        if (homeTeam === 'TBD' && awayTeam === 'TBD') continue;

        const leagueName = String(fixture.league_name || fixture.competition?.name || fixture.tournament_name || 'Cricket');
        const leagueCountry = String(fixture.country || fixture.competition?.country || 'International');
        const startTime = parseDate(String(fixture.date || fixture.start_date || fixture.datetime));
        if (!startTime) continue;

        // Determine status
        let status: 'UPCOMING' | 'LIVE' | 'FINISHED' = 'UPCOMING';
        let homeScore = 0;
        let awayScore = 0;
        let minute: number | null = null;
        let period: string | null = null;

        const fixtureStatus = String(fixture.status || fixture.match_status || '');
        if (fixtureStatus.includes('live') || fixtureStatus === '1st Innings' || fixtureStatus === '2nd Innings') {
          status = 'LIVE';
          period = fixtureStatus;
          homeScore = parseInt(String(fixture.runs_home || fixture.score_home || fixture.home_score || 0)) || 0;
          awayScore = parseInt(String(fixture.runs_away || fixture.score_away || fixture.away_score || 0)) || 0;
          minute = parseInt(String(fixture.over || fixture.overs || 0)) || null;
        } else if (fixtureStatus.includes('finished') || fixtureStatus.includes('completed') || fixtureStatus === 'ended') {
          status = 'FINISHED';
          homeScore = parseInt(String(fixture.runs_home || fixture.score_home || fixture.home_score || 0)) || 0;
          awayScore = parseInt(String(fixture.runs_away || fixture.score_away || fixture.away_score || 0)) || 0;
        }

        // Upsert Match
        const match = await db.match.upsert({
          where: { apiId },
          create: {
            apiId,
            sport: 'CRICKET',
            status,
            leagueName,
            leagueCountry,
            homeTeam,
            awayTeam,
            homeScore,
            awayScore,
            minute,
            period,
            startTime,
            rawApiData: fixture as unknown as Prisma.JsonObject,
            featured: leagueName.toLowerCase().includes('ipl'),
          },
          update: {
            status,
            homeScore,
            awayScore,
            minute,
            period,
            rawApiData: fixture as unknown as Prisma.JsonObject,
            updatedAt: new Date(),
          },
        });

        // Create default market if this is a new match (no markets yet)
        const existingMarkets = await db.market.count({ where: { matchId: match.id } });
        if (existingMarkets === 0) {
          // Generate default odds for cricket
          const rawHomeOdds = 1.5 + Math.random() * 1.5; // 1.50 - 3.00
          const rawDrawOdds = 3.0 + Math.random() * 2.0;  // 3.00 - 5.00
          const rawAwayOdds = 1.5 + Math.random() * 1.5;

          const market = await db.market.create({
            data: {
              matchId: match.id,
              name: 'Match Winner',
              marketType: 'MATCH_WINNER',
              displayOrder: 1,
            },
          });

          await db.outcome.createMany({
            data: [
              {
                marketId: market.id,
                name: homeTeam,
                shortLabel: '1',
                odds: new Prisma.Decimal(applyVig(rawHomeOdds)),
                apiOdds: new Prisma.Decimal(Math.round(rawHomeOdds * 100) / 100),
              },
              {
                marketId: market.id,
                name: 'Draw',
                shortLabel: 'X',
                odds: new Prisma.Decimal(applyVig(rawDrawOdds)),
                apiOdds: new Prisma.Decimal(Math.round(rawDrawOdds * 100) / 100),
              },
              {
                marketId: market.id,
                name: awayTeam,
                shortLabel: '2',
                odds: new Prisma.Decimal(applyVig(rawAwayOdds)),
                apiOdds: new Prisma.Decimal(Math.round(rawAwayOdds * 100) / 100),
              },
            ],
          });
        }

        result.synced++;
      } catch (err) {
        result.errors++;
        console.error('[CRICKET SYNC] Fixture error:', err);
      }
    }

    result.message = `Cricket: ${result.synced} synced, ${result.errors} errors`;
  } catch (err) {
    result.success = false;
    result.message = `Cricket sync failed: ${err instanceof Error ? err.message : 'Unknown error'}`;
    console.error('[CRICKET SYNC]', err);
  } finally {
    await logSync('cricket', result, Date.now() - start);
  }

  return result;
}

// ─── FOOTBALL SYNC ─────────────────────────────────────────────────────

/**
 * Fetch live and upcoming fixtures from api-football RapidAPI and upsert.
 * Focuses on Premier League, La Liga, Champions League, and international competitions.
 */
export async function syncFootballMatches(): Promise<SyncResult> {
  const start = Date.now();
  const result: SyncResult = { success: true, synced: 0, errors: 0, message: '' };

  try {
    // Fetch live matches
    const liveResult = await fetchFootballPage('?live=all', 'LIVE');
    result.synced += liveResult.synced;
    result.errors += liveResult.errors;

    // Fetch upcoming matches
    const upcomingResult = await fetchFootballPage('?next=50', 'UPCOMING');
    result.synced += upcomingResult.synced;
    result.errors += upcomingResult.errors;

    result.message = `Football: ${result.synced} synced, ${result.errors} errors`;
  } catch (err) {
    result.success = false;
    result.message = `Football sync failed: ${err instanceof Error ? err.message : 'Unknown error'}`;
    console.error('[FOOTBALL SYNC]', err);
  } finally {
    await logSync('football', result, Date.now() - start);
  }

  return result;
}

/** Fetch a single page of football fixtures */
async function fetchFootballPage(query: string, defaultStatus: string): Promise<SyncResult> {
  const result: SyncResult = { success: true, synced: 0, errors: 0, message: '' };

  try {
    const response = await fetch(
      `https://api-football-v1.p.rapidapi.com/v3/fixtures${query}`,
      { headers: footballHeaders(), signal: AbortSignal.timeout(15000) }
    );

    if (!response.ok) {
      return { success: false, synced: 0, errors: 0, message: `Football API returned ${response.status}` };
    }

    const data = await response.json();
    const fixtures: Array<Record<string, unknown>> = data?.response || [];

    for (const item of fixtures) {
      try {
        const fixture = (item.fixture || item) as Record<string, unknown>;
        const teams = (item.teams || {}) as Record<string, unknown>;
        const goals = (item.goals || {}) as Record<string, unknown>;
        const league = (item.league || {}) as Record<string, unknown>;

        const apiId = String(fixture.id || '');
        if (!apiId || apiId === 'undefined') continue;

        const homeTeam = String((teams.home as Record<string, unknown>)?.name || 'TBD');
        const awayTeam = String((teams.away as Record<string, unknown>)?.name || 'TBD');
        const leagueName = String(league.name || 'Football');
        const leagueCountry = String(league.country || 'International');
        const startTime = parseDate(String(fixture.date));
        if (!startTime || homeTeam === 'TBD') continue;

        // Determine status from api-football short status codes
        const shortStatus = String(fixture.status?.short || '');
        let status: 'UPCOMING' | 'LIVE' | 'FINISHED' = defaultStatus as 'UPCOMING' | 'LIVE' | 'FINISHED';
        let homeScore = parseInt(String(goals.home)) || 0;
        let awayScore = parseInt(String(goals.away)) || 0;
        let minute: number | null = null;
        let period: string | null = null;

        if (['1H', '2H', 'HT', 'ET', 'BT', 'P', 'SUSP', 'INT', 'LIVE'].includes(shortStatus)) {
          status = 'LIVE';
          minute = parseInt(String(fixture.status?.elapsed)) || null;
          period = shortStatus === '1H' ? '1st Half' : shortStatus === '2H' ? '2nd Half' : shortStatus === 'HT' ? 'Half Time' : shortStatus;
        } else if (['FT', 'AET', 'PEN', 'WO', 'AWD'].includes(shortStatus)) {
          status = 'FINISHED';
        } else if (['TBD', 'NS', '1S', '2S', '3S'].includes(shortStatus)) {
          status = 'UPCOMING';
        }

        // Upsert Match
        const match = await db.match.upsert({
          where: { apiId },
          create: {
            apiId,
            sport: 'FOOTBALL',
            status,
            leagueName,
            leagueCountry,
            homeTeam,
            awayTeam,
            homeScore,
            awayScore,
            minute,
            period,
            startTime,
            rawApiData: item as unknown as Prisma.JsonObject,
            featured: ['Premier League', 'Champions League', 'La Liga', 'World Cup'].some(
              (n) => leagueName.includes(n)
            ),
          },
          update: {
            status,
            homeScore,
            awayScore,
            minute,
            period,
            rawApiData: item as unknown as Prisma.JsonObject,
            updatedAt: new Date(),
          },
        });

        // Create default market if new
        const existingMarkets = await db.market.count({ where: { matchId: match.id } });
        if (existingMarkets === 0) {
          const rawHomeOdds = 1.2 + Math.random() * 2.0;
          const rawDrawOdds = 2.5 + Math.random() * 2.5;
          const rawAwayOdds = 1.2 + Math.random() * 2.0;

          const market = await db.market.create({
            data: {
              matchId: match.id,
              name: 'Match Winner',
              marketType: 'MATCH_WINNER',
              displayOrder: 1,
            },
          });

          await db.outcome.createMany({
            data: [
              {
                marketId: market.id,
                name: homeTeam,
                shortLabel: '1',
                odds: new Prisma.Decimal(applyVig(rawHomeOdds)),
                apiOdds: new Prisma.Decimal(Math.round(rawHomeOdds * 100) / 100),
              },
              {
                marketId: market.id,
                name: 'Draw',
                shortLabel: 'X',
                odds: new Prisma.Decimal(applyVig(rawDrawOdds)),
                apiOdds: new Prisma.Decimal(Math.round(rawDrawOdds * 100) / 100),
              },
              {
                marketId: market.id,
                name: awayTeam,
                shortLabel: '2',
                odds: new Prisma.Decimal(applyVig(rawAwayOdds)),
                apiOdds: new Prisma.Decimal(Math.round(rawAwayOdds * 100) / 100),
              },
            ],
          });
        }

        result.synced++;
      } catch (err) {
        result.errors++;
        console.error('[FOOTBALL SYNC] Fixture error:', err);
      }
    }
  } catch (err) {
    result.success = false;
    result.message = err instanceof Error ? err.message : 'Unknown error';
    console.error('[FOOTBALL SYNC PAGE]', err);
  }

  return result;
}

// ─── ODDS SYNC ─────────────────────────────────────────────────────────

/**
 * Sync odds from odds-api1 for a specific match.
 * Applies the 6.5% house vig and updates the Outcome records.
 */
export async function syncOddsForMatch(matchApiId: string): Promise<SyncResult> {
  const result: SyncResult = { success: true, synced: 0, errors: 0, message: '' };

  try {
    const response = await fetch(
      `https://odds-api1.p.rapidapi.com/api/v1/odds?sport=soccer&match=${matchApiId}`,
      { headers: oddsHeaders(), signal: AbortSignal.timeout(10000) }
    );

    if (!response.ok) {
      return { success: false, synced: 0, errors: 0, message: `Odds API returned ${response.status}` };
    }

    const data = await response.json();
    const oddsData: Array<Record<string, unknown>> = data?.data || data?.odds || [];

    if (!Array.isArray(oddsData) || oddsData.length === 0) {
      return { success: true, synced: 0, errors: 0, message: 'No odds data found' };
    }

    // Find match in DB
    const match = await db.match.findUnique({ where: { apiId: matchApiId } });
    if (!match) {
      return { success: false, synced: 0, errors: 0, message: `Match ${matchApiId} not found in DB` };
    }

    // Get first market to update
    let market = await db.market.findFirst({ where: { matchId: match.id } });
    if (!market) {
      market = await db.market.create({
        data: { matchId: match.id, name: 'Match Winner', marketType: 'MATCH_WINNER', displayOrder: 1 },
      });
    }

    // Parse odds and update outcomes
    const firstBookmaker = oddsData[0];
    const outcomes: Array<Record<string, unknown>> = firstBookmaker?.outcomes || firstBookmaker?.odds || [];

    for (const outcome of outcomes) {
      const outcomeName = String(outcome.name || outcome.team || '');
      const rawOdds = parseFloat(String(outcome.price || outcome.odds || outcome.value || 0));
      if (!outcomeName || rawOdds <= 1) continue;

      const houseOdds = applyVig(rawOdds);

      // Try to find existing outcome by name in this market
      const existing = await db.outcome.findFirst({
        where: { marketId: market.id, name: outcomeName },
      });

      if (existing) {
        await db.outcome.update({
          where: { id: existing.id },
          data: {
            odds: new Prisma.Decimal(houseOdds),
            apiOdds: new Prisma.Decimal(Math.round(rawOdds * 100) / 100),
          },
        });
      } else {
        await db.outcome.create({
          data: {
            marketId: market.id,
            name: outcomeName,
            odds: new Prisma.Decimal(houseOdds),
            apiOdds: new Prisma.Decimal(Math.round(rawOdds * 100) / 100),
          },
        });
      }

      result.synced++;
    }

    result.message = `Updated ${result.synced} odds for match ${matchApiId}`;
  } catch (err) {
    result.success = false;
    result.message = `Odds sync failed: ${err instanceof Error ? err.message : 'Unknown error'}`;
    console.error('[ODDS SYNC]', err);
  }

  return result;
}

// ─── LIVE STATUS UPDATER ───────────────────────────────────────────────

/**
 * Check all LIVE matches in DB and update their status/scores from the API.
 */
export async function updateLiveMatchStatuses(): Promise<SyncResult> {
  const result: SyncResult = { success: true, synced: 0, errors: 0, message: '' };

  try {
    const liveMatches = await db.match.findMany({
      where: { status: 'LIVE' },
      select: { id: true, apiId: true, sport: true },
    });

    for (const match of liveMatches) {
      try {
        if (match.sport === 'CRICKET' && match.apiId) {
          // Check cricket fixture status
          const response = await fetch(
            `https://cricket-live-data.p.rapidapi.com/fixture/${match.apiId}`,
            { headers: cricketHeaders(), signal: AbortSignal.timeout(10000) }
          );
          if (response.ok) {
            const data = await response.json();
            const fixture = data?.data || data;
            const fixtureStatus = String(fixture?.status || '');

            if (fixtureStatus.includes('finished') || fixtureStatus.includes('completed') || fixtureStatus === 'ended') {
              await db.match.update({
                where: { id: match.id },
                data: {
                  status: 'FINISHED',
                  homeScore: parseInt(String(fixture?.runs_home || fixture?.home_score || 0)) || 0,
                  awayScore: parseInt(String(fixture?.runs_away || fixture?.away_score || 0)) || 0,
                },
              });
              result.synced++;
            } else {
              // Update scores for still-live match
              await db.match.update({
                where: { id: match.id },
                data: {
                  homeScore: parseInt(String(fixture?.runs_home || fixture?.home_score || 0)) || undefined,
                  awayScore: parseInt(String(fixture?.runs_away || fixture?.away_score || 0)) || undefined,
                },
              });
              result.synced++;
            }
          }
        } else if (match.sport === 'FOOTBALL' && match.apiId) {
          const response = await fetch(
            `https://api-football-v1.p.rapidapi.com/v3/fixtures?id=${match.apiId}`,
            { headers: footballHeaders(), signal: AbortSignal.timeout(10000) }
          );
          if (response.ok) {
            const data = await response.json();
            const item = data?.response?.[0];
            if (item) {
              const fixture = item.fixture as Record<string, unknown>;
              const goals = item.goals as Record<string, unknown>;
              const shortStatus = String(fixture?.status?.short || '');

              if (['FT', 'AET', 'PEN', 'WO'].includes(shortStatus)) {
                await db.match.update({
                  where: { id: match.id },
                  data: {
                    status: 'FINISHED',
                    homeScore: parseInt(String(goals.home)) || 0,
                    awayScore: parseInt(String(goals.away)) || 0,
                  },
                });
                result.synced++;
              } else {
                await db.match.update({
                  where: { id: match.id },
                  data: {
                    homeScore: parseInt(String(goals.home)) || undefined,
                    awayScore: parseInt(String(goals.away)) || undefined,
                    minute: parseInt(String(fixture?.status?.elapsed)) || undefined,
                    period: ['1H', '2H', 'HT'].includes(shortStatus)
                      ? (shortStatus === '1H' ? '1st Half' : shortStatus === '2H' ? '2nd Half' : 'Half Time')
                      : undefined,
                  },
                });
                result.synced++;
              }
            }
          }
        }
      } catch (err) {
        result.errors++;
        console.error(`[STATUS UPDATE] Match ${match.apiId} error:`, err);
      }
    }

    result.message = `Updated ${result.synced} live matches, ${result.errors} errors`;
  } catch (err) {
    result.success = false;
    result.message = `Status update failed: ${err instanceof Error ? err.message : 'Unknown error'}`;
    console.error('[STATUS UPDATE]', err);
  }

  return result;
}

// ─── MASTER SYNC ───────────────────────────────────────────────────────

/**
 * Run a full sync: cricket + football matches, then update live statuses.
 */
export async function runFullSync(): Promise<{
  cricket: SyncResult;
  football: SyncResult;
  statusUpdate: SyncResult;
}> {
  console.log('[OMNI-SYNC] Starting full sync...');

  const cricket = await syncCricketMatches();
  console.log(`[OMNI-SYNC] Cricket: ${cricket.message}`);

  const football = await syncFootballMatches();
  console.log(`[OMNI-SYNC] Football: ${football.message}`);

  const statusUpdate = await updateLiveMatchStatuses();
  console.log(`[OMNI-SYNC] Status Update: ${statusUpdate.message}`);

  return { cricket, football, statusUpdate };
}
