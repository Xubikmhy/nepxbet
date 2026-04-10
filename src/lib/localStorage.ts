// ─── localStorage Keys ──────────────────────────────────────────────────────

const KEYS = {
  CURRENT_USER: 'nepxbet_current_user',
  USERS_DB: 'nepxbet_users',
  TRANSACTIONS: 'nepxbet_transactions',
  BET_STATS: 'nepxbet_bet_stats',
  BETS: 'nepxbet_bets',
  TOPUP_REQUESTS: 'nepxbet_topup_requests',
  CASINO_HISTORY: 'nepxbet_casino_history',
  REFERRALS: 'nepxbet_referrals',
  DAILY_REWARDS: 'nepxbet_daily_rewards',
} as const;

// ─── Types ───────────────────────────────────────────────────────────────────

export type UserRole = 'SUPERADMIN' | 'AGENT' | 'PLAYER';

export interface StoredUser {
  id: string;
  username: string;
  email: string;
  password: string; // hashed in real app, plain for demo
  balance: number;
  currency: string;
  role: UserRole;
  parentId?: string; // agentId for players, undefined for agents/superadmin
  referralCode: string;
  referredBy: string | null;
  referralEarnings: number;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'deposit' | 'withdraw' | 'bet' | 'win' | 'topup_player' | 'topup_agent';
  amount: number;
  balanceAfter: number;
  description: string;
  timestamp: string;
}

export interface StoredBet {
  id: string;
  userId: string;
  betType: 'single' | 'accumulator';
  selections: Array<{
    matchId: string;
    matchName: string;
    marketName: string;
    outcomeName: string;
    odds: number;
  }>;
  stakes: Record<string, number>;
  globalStake: number;
  totalStake: number;
  totalOdds: number;
  potentialWin: number;
  status: 'pending' | 'won' | 'lost' | 'cash_out';
  createdAt: string;
}

export interface BetStats {
  totalBets: number;
  won: number;
  lost: number;
  totalStaked: number;
  totalWon: number;
}

export interface ReferralRecord {
  id: string;
  referrerId: string;
  referredUserId: string;
  referredUsername: string;
  referralCode: string;
  bonusAmount: number;
  earnedAt: string;
}

export interface ReferralStats {
  code: string;
  totalReferrals: number;
  totalEarned: number;
  activeReferrals: number;
}

export interface TopUpRequest {
  id: string;
  playerId: string;
  playerName: string;
  agentId: string;
  amount: number;
  method: string;
  screenshotDataUrl: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
  processedAt?: string;
  note?: string;
}

// ─── Generic Helpers ────────────────────────────────────────────────────────

function getItem<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function setItem<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable
  }
}

// ─── Seed Demo Accounts ("Golden Triangle") ─────────────────────────────────
// Three pre-loaded accounts for end-to-end testing of the RBAC flow.
// SuperAdmin → creates/funds Agent → Agent approves Player top-up requests

const DEMO_ACCOUNTS: StoredUser[] = [
  {
    id: 'demo-superadmin-001',
    username: 'master_admin',
    email: 'master_admin@nepxbet.com',
    password: 'Admin@2026',
    balance: 10000000, // ∞ effectively
    currency: 'INR',
    role: 'SUPERADMIN',
    referralCode: 'mast7291',
    referredBy: null,
    referralEarnings: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-agent-001',
    username: 'nepal_agent01',
    email: 'nepal_agent01@nepxbet.com',
    password: 'Agent@2026',
    balance: 50000, // Agent starting balance to fund players
    currency: 'INR',
    role: 'AGENT',
    referralCode: 'nepa4832',
    referredBy: null,
    referralEarnings: 0,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-player-001',
    username: 'sagar_player',
    email: 'sagar_player@nepxbet.com',
    password: 'Player@2026',
    balance: 5000, // Player starting balance for testing
    currency: 'INR',
    role: 'PLAYER',
    parentId: 'demo-agent-001', // linked to nepal_agent01
    referralCode: 'saga1234',
    referredBy: null,
    referralEarnings: 0,
    createdAt: new Date().toISOString(),
  },
];

function seedDemoAccounts(): void {
  const users = getUsers();

  // Migrate existing users with new referral fields (backward compat)
  for (let i = 0; i < users.length; i++) {
    if (!users[i].referralCode) {
      users[i].referralCode = generateReferralCode(users[i].username);
    }
    if (users[i].referredBy === undefined) {
      users[i].referredBy = null;
    }
    if (users[i].referralEarnings === undefined) {
      users[i].referralEarnings = 0;
    }
  }

  // Seed demo accounts — update balances & referral codes if they already exist
  for (const demo of DEMO_ACCOUNTS) {
    const idx = users.findIndex((u) => u.username === demo.username);
    if (idx >= 0) {
      // Update existing demo account
      users[idx].balance = demo.balance;
      users[idx].referralCode = demo.referralCode;
      users[idx].referredBy = demo.referredBy;
      users[idx].referralEarnings = demo.referralEarnings;
    } else {
      users.push(demo);
    }
  }

  setItem(KEYS.USERS_DB, users);
}

// Call seed on module load (client-side only)
if (typeof window !== 'undefined') {
  seedDemoAccounts();
}

// ─── User CRUD ──────────────────────────────────────────────────────────────

export function getUsers(): StoredUser[] {
  return getItem<StoredUser[]>(KEYS.USERS_DB, []);
}

function generateReferralCode(username: string): string {
  const prefix = username.toLowerCase().slice(0, 4).replace(/[^a-z0-9]/g, '');
  const suffix = Math.floor(1000 + Math.random() * 9000).toString();
  return `${prefix}${suffix}`;
}

export function createUser(user: Omit<StoredUser, 'id' | 'createdAt' | 'balance' | 'referralCode' | 'referredBy' | 'referralEarnings'>): StoredUser {
  const users = getUsers();
  const newUser: StoredUser = {
    ...user,
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    balance: 1000, // Starting balance
    referralCode: generateReferralCode(user.username),
    referredBy: null,
    referralEarnings: 0,
    createdAt: new Date().toISOString(),
  };
  users.push(newUser);
  setItem(KEYS.USERS_DB, users);
  return newUser;
}

export function findUser(usernameOrEmail: string): StoredUser | undefined {
  const users = getUsers();
  return users.find(
    (u) =>
      u.username.toLowerCase() === usernameOrEmail.toLowerCase() ||
      u.email.toLowerCase() === usernameOrEmail.toLowerCase()
  );
}

export function findUserById(id: string): StoredUser | undefined {
  const users = getUsers();
  return users.find((u) => u.id === id);
}

export function updateUserBalance(userId: string, newBalance: number): void {
  const users = getUsers();
  const idx = users.findIndex((u) => u.id === userId);
  if (idx !== -1) {
    users[idx].balance = newBalance;
    setItem(KEYS.USERS_DB, users);
  }
}

// ─── Agent CRUD (SuperAdmin only) ──────────────────────────────────────────

export function getAgents(): StoredUser[] {
  return getUsers().filter((u) => u.role === 'AGENT');
}

export function createAgent(data: { username: string; email: string; password: string }): StoredUser {
  return createUser({
    username: data.username,
    email: data.email,
    password: data.password,
    currency: 'INR',
    role: 'AGENT',
  });
}

export function topUpAgent(agentId: string, amount: number): { success: boolean; message: string } {
  const agent = findUserById(agentId);
  if (!agent) return { success: false, message: 'Agent not found' };
  if (agent.role !== 'AGENT') return { success: false, message: 'User is not an agent' };

  const newBalance = agent.balance + amount;
  updateUserBalance(agentId, newBalance);

  addTransaction({
    userId: agentId,
    type: 'topup_agent',
    amount,
    balanceAfter: newBalance,
    description: `Wallet top-up by SuperAdmin`,
  });

  return { success: true, message: `₹${amount.toLocaleString('en-IN')} credited to ${agent.username}` };
}

// ─── Player CRUD (Agent only) ──────────────────────────────────────────────

export function getPlayersByAgent(agentId: string): StoredUser[] {
  return getUsers().filter((u) => u.role === 'PLAYER' && u.parentId === agentId);
}

export function createPlayer(data: { username: string; email: string; password: string }, agentId: string): StoredUser {
  return createUser({
    username: data.username,
    email: data.email,
    password: data.password,
    currency: 'INR',
    role: 'PLAYER',
    parentId: agentId,
  });
}

export function topUpPlayerByAgent(agentId: string, playerId: string, amount: number): { success: boolean; message: string } {
  const agent = findUserById(agentId);
  if (!agent || agent.role !== 'AGENT') return { success: false, message: 'Invalid agent' };
  if (agent.balance < amount) return { success: false, message: 'Insufficient agent balance' };

  const player = findUserById(playerId);
  if (!player || player.role !== 'PLAYER') return { success: false, message: 'Player not found' };
  if (player.parentId !== agentId) return { success: false, message: 'Player does not belong to this agent' };

  // Deduct from agent
  const newAgentBalance = agent.balance - amount;
  updateUserBalance(agentId, newAgentBalance);
  addTransaction({
    userId: agentId,
    type: 'withdraw',
    amount,
    balanceAfter: newAgentBalance,
    description: `Top-up to player ${player.username}`,
  });

  // Credit player
  const newPlayerBalance = player.balance + amount;
  updateUserBalance(playerId, newPlayerBalance);
  addTransaction({
    userId: playerId,
    type: 'deposit',
    amount,
    balanceAfter: newPlayerBalance,
    description: `Top-up approved by agent`,
  });

  return { success: true, message: `₹${amount.toLocaleString('en-IN')} credited to ${player.username}` };
}

// ─── Top-Up Requests ────────────────────────────────────────────────────────

export function getTopUpRequests(agentId?: string): TopUpRequest[] {
  const all = getItem<TopUpRequest[]>(KEYS.TOPUP_REQUESTS, []);
  if (agentId) {
    return all.filter((r) => r.agentId === agentId).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }
  return all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getPlayerTopUpRequests(playerId: string): TopUpRequest[] {
  return getTopUpRequests().filter((r) => r.playerId === playerId);
}

export function createTopUpRequest(data: {
  playerId: string;
  playerName: string;
  agentId: string;
  amount: number;
  method: string;
  screenshotDataUrl: string;
}): TopUpRequest {
  const all = getItem<TopUpRequest[]>(KEYS.TOPUP_REQUESTS, []);
  const request: TopUpRequest = {
    id: `topup-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    ...data,
    status: 'PENDING',
    createdAt: new Date().toISOString(),
  };
  all.push(request);
  setItem(KEYS.TOPUP_REQUESTS, all);
  return request;
}

export function approveTopUpRequest(requestId: string): { success: boolean; message: string } {
  const all = getTopUpRequests();
  const request = all.find((r) => r.id === requestId);
  if (!request || request.status !== 'PENDING') {
    return { success: false, message: 'Request not found or already processed' };
  }

  // Perform the balance transfer
  const result = topUpPlayerByAgent(request.agentId, request.playerId, request.amount);

  // Update request status
  const requests = getItem<TopUpRequest[]>(KEYS.TOPUP_REQUESTS, []);
  const idx = requests.findIndex((r) => r.id === requestId);
  if (idx !== -1) {
    requests[idx] = {
      ...requests[idx],
      status: 'APPROVED',
      processedAt: new Date().toISOString(),
      note: result.message,
    };
    setItem(KEYS.TOPUP_REQUESTS, requests);
  }

  return result;
}

export function rejectTopUpRequest(requestId: string, reason?: string): { success: boolean; message: string } {
  const requests = getItem<TopUpRequest[]>(KEYS.TOPUP_REQUESTS, []);
  const idx = requests.findIndex((r) => r.id === requestId);
  if (idx === -1 || requests[idx].status !== 'PENDING') {
    return { success: false, message: 'Request not found or already processed' };
  }

  requests[idx] = {
    ...requests[idx],
    status: 'REJECTED',
    processedAt: new Date().toISOString(),
    note: reason || 'Rejected by agent',
  };
  setItem(KEYS.TOPUP_REQUESTS, requests);

  return { success: true, message: 'Top-up request rejected' };
}

// ─── Global Statistics (SuperAdmin) ─────────────────────────────────────────

export function getGlobalStats(): {
  totalUsers: number;
  totalAgents: number;
  totalPlayers: number;
  totalBalance: number;
  totalDeposits: number;
  totalBets: number;
  totalWagered: number;
} {
  const users = getUsers();
  const transactions = getItem<Transaction[]>(KEYS.TRANSACTIONS, []);
  const bets = getItem<StoredBet[]>(KEYS.BETS, []);

  const totalDeposits = transactions
    .filter((t) => t.type === 'deposit' || t.type === 'topup_agent')
    .reduce((sum, t) => sum + t.amount, 0);

  const totalWagered = bets.reduce((sum, b) => sum + b.totalStake, 0);

  return {
    totalUsers: users.length,
    totalAgents: users.filter((u) => u.role === 'AGENT').length,
    totalPlayers: users.filter((u) => u.role === 'PLAYER').length,
    totalBalance: users.reduce((sum, u) => sum + u.balance, 0),
    totalDeposits,
    totalBets: bets.length,
    totalWagered,
  };
}

// ─── Session ────────────────────────────────────────────────────────────────

export function setCurrentSession(user: StoredUser): void {
  setItem(KEYS.CURRENT_USER, {
    id: user.id,
    username: user.username,
    email: user.email,
    balance: user.balance,
    currency: user.currency,
    role: user.role,
    parentId: user.parentId,
    referralCode: user.referralCode,
    referredBy: user.referredBy,
    referralEarnings: user.referralEarnings,
    createdAt: user.createdAt,
    password: user.password, // needed for lookup
  });
}

export function getCurrentSession(): StoredUser | null {
  return getItem<StoredUser | null>(KEYS.CURRENT_USER, null);
}

export function clearCurrentSession(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(KEYS.CURRENT_USER);
}

// ─── Referral System ─────────────────────────────────────────────────────────

const REFERRAL_BONUS = 50; // ₹50 per successful referral

export function getReferralRecords(): ReferralRecord[] {
  return getItem<ReferralRecord[]>(KEYS.REFERRALS, []);
}

export function getReferralStats(userId: string): ReferralStats {
  const users = getUsers();
  const user = users.find((u) => u.id === userId);
  const referrals = getReferralRecords().filter((r) => r.referrerId === userId);
  const activeReferrals = referrals.filter((r) => {
    const referredUser = users.find((u) => u.id === r.referredUserId);
    return referredUser && referredUser.balance > 0;
  });

  return {
    code: user?.referralCode || '',
    totalReferrals: referrals.length,
    totalEarned: referrals.reduce((sum, r) => sum + r.bonusAmount, 0),
    activeReferrals: activeReferrals.length,
  };
}

export function processReferral(newUserId: string, referralCode: string): { success: boolean; message: string } {
  if (!referralCode.trim()) {
    return { success: false, message: '' };
  }

  const users = getUsers();
  const newUser = users.find((u) => u.id === newUserId);
  if (!newUser) {
    return { success: false, message: 'User not found' };
  }

  // Prevent self-referral
  if (newUser.referralCode === referralCode.trim()) {
    return { success: false, message: 'Cannot use your own referral code' };
  }

  // Already referred
  if (newUser.referredBy) {
    return { success: false, message: 'Already used a referral code' };
  }

  // Find referrer by code
  const referrerIdx = users.findIndex((u) => u.referralCode === referralCode.trim());
  if (referrerIdx === -1) {
    return { success: false, message: 'Invalid referral code' };
  }

  const referrer = users[referrerIdx];

  // Update new user — set referredBy
  const newUsers = [...users];
  newUsers[newUsers.findIndex((u) => u.id === newUserId)] = {
    ...newUser,
    referredBy: referrer.id,
  };

  // Credit referrer
  const newReferrerBalance = referrer.balance + REFERRAL_BONUS;
  newUsers[referrerIdx] = {
    ...referrer,
    balance: newReferrerBalance,
    referralEarnings: (referrer.referralEarnings || 0) + REFERRAL_BONUS,
  };

  setItem(KEYS.USERS_DB, newUsers);

  // Create referral record
  const allReferrals = getReferralRecords();
  const record: ReferralRecord = {
    id: `ref-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    referrerId: referrer.id,
    referredUserId: newUser.id,
    referredUsername: newUser.username,
    referralCode,
    bonusAmount: REFERRAL_BONUS,
    earnedAt: new Date().toISOString(),
  };
  allReferrals.push(record);
  setItem(KEYS.REFERRALS, allReferrals);

  return { success: true, message: `Referral bonus of ₹${REFERRAL_BONUS} credited!` };
}

export function getRecentReferrals(userId: string, limit = 10): ReferralRecord[] {
  return getReferralRecords()
    .filter((r) => r.referrerId === userId)
    .sort((a, b) => new Date(b.earnedAt).getTime() - new Date(a.earnedAt).getTime())
    .slice(0, limit);
}

// ─── Transactions ───────────────────────────────────────────────────────────

export function getTransactions(userId: string): Transaction[] {
  const all = getItem<Transaction[]>(KEYS.TRANSACTIONS, []);
  return all.filter((t) => t.userId === userId).sort((a, b) =>
    new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );
}

export function addTransaction(tx: Omit<Transaction, 'id' | 'timestamp'>): Transaction {
  const all = getItem<Transaction[]>(KEYS.TRANSACTIONS, []);
  const newTx: Transaction = {
    ...tx,
    id: `tx-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
  };
  all.push(newTx);
  setItem(KEYS.TRANSACTIONS, all);
  return newTx;
}

// ─── Bet Stats ──────────────────────────────────────────────────────────────

export function getBetStats(userId: string): BetStats {
  const all = getItem<Record<string, BetStats>>(KEYS.BET_STATS, {});
  return all[userId] ?? { totalBets: 0, won: 0, lost: 0, totalStaked: 0, totalWon: 0 };
}

export function updateBetStats(userId: string, stats: Partial<BetStats>): void {
  const all = getItem<Record<string, BetStats>>(KEYS.BET_STATS, {});
  all[userId] = { ...(all[userId] ?? { totalBets: 0, won: 0, lost: 0, totalStaked: 0, totalWon: 0 }), ...stats };
  setItem(KEYS.BET_STATS, all);
}

// ─── Bets ────────────────────────────────────────────────────────────────

export function addBet(bet: Omit<StoredBet, 'id' | 'createdAt'>): StoredBet {
  const all = getItem<StoredBet[]>(KEYS.BETS, []);
  const newBet: StoredBet = {
    ...bet,
    id: `bet-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
  };
  all.push(newBet);
  setItem(KEYS.BETS, all);
  return newBet;
}

export function getBets(userId: string): StoredBet[] {
  const all = getItem<StoredBet[]>(KEYS.BETS, []);
  return all.filter((b) => b.userId === userId);
}

export function updateBet(betId: string, updates: Partial<StoredBet>): void {
  const all = getItem<StoredBet[]>(KEYS.BETS, []);
  const idx = all.findIndex((b) => b.id === betId);
  if (idx !== -1) {
    all[idx] = { ...all[idx], ...updates };
    setItem(KEYS.BETS, all);
  }
}

export function incrementBetStats(userId: string, type: 'won' | 'lost', stake: number, winAmount?: number): void {
  const stats = getBetStats(userId);
  stats.totalBets += 1;
  stats[type] += 1;
  stats.totalStaked += stake;
  if (type === 'won' && winAmount) {
    stats.totalWon += winAmount;
  }
  updateBetStats(userId, stats);
}

// ─── Casino Game History ──────────────────────────────────────────────────

export interface CasinoGameResult {
  id: string;
  userId: string;
  username: string;
  game: 'crash' | 'dice' | 'mines' | 'plinko' | 'lucky-wheel';
  bet: number;
  multiplier: number;
  payout: number;
  crashPoint?: number; // for crash game
  diceTarget?: number;
  diceDirection?: 'over' | 'under';
  diceRoll?: number;
  won: boolean;
  timestamp: string;
}

export interface CasinoStats {
  totalGames: number;
  totalWagered: number;
  totalWon: number;
  totalLost: number;
  netProfit: number;
  crashGamesPlayed: number;
  crashGamesWon: number;
  diceGamesPlayed: number;
  diceGamesWon: number;
  biggestMultiplier: number;
  biggestWin: number;
}

export function addCasinoGameResult(result: Omit<CasinoGameResult, 'id' | 'timestamp'>): CasinoGameResult {
  const all = getItem<CasinoGameResult[]>(KEYS.CASINO_HISTORY, []);
  const newResult: CasinoGameResult = {
    ...result,
    id: `casino-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    timestamp: new Date().toISOString(),
  };
  all.unshift(newResult); // newest first
  // Keep last 200 games
  if (all.length > 200) all.length = 200;
  setItem(KEYS.CASINO_HISTORY, all);
  return newResult;
}

export function getCasinoHistory(userId?: string): CasinoGameResult[] {
  const all = getItem<CasinoGameResult[]>(KEYS.CASINO_HISTORY, []);
  if (userId) {
    return all.filter((g) => g.userId === userId);
  }
  return all;
}

export function getCasinoStats(userId?: string): CasinoStats {
  const history = getCasinoHistory(userId);
  return {
    totalGames: history.length,
    totalWagered: history.reduce((s, g) => s + g.bet, 0),
    totalWon: history.filter((g) => g.won).reduce((s, g) => s + g.payout, 0),
    totalLost: history.filter((g) => !g.won).reduce((s, g) => s + g.bet, 0),
    netProfit: history.reduce((s, g) => s + (g.won ? g.payout - g.bet : -g.bet), 0),
    crashGamesPlayed: history.filter((g) => g.game === 'crash').length,
    crashGamesWon: history.filter((g) => g.game === 'crash' && g.won).length,
    diceGamesPlayed: history.filter((g) => g.game === 'dice').length,
    diceGamesWon: history.filter((g) => g.game === 'dice' && g.won).length,
    biggestMultiplier: history.reduce((max, g) => Math.max(max, g.multiplier), 0),
    biggestWin: history.reduce((max, g) => (g.won ? Math.max(max, g.payout) : max), 0),
  };
}

export function getGlobalCasinoStats(): {
  totalCasinoBets: number;
  totalCasinoWagered: number;
  totalCasinoPayouts: number;
  houseProfit: number;
} {
  const all = getCasinoHistory();
  const totalWagered = all.reduce((s, g) => s + g.bet, 0);
  const totalPayouts = all.filter((g) => g.won).reduce((s, g) => s + g.payout, 0);
  return {
    totalCasinoBets: all.length,
    totalCasinoWagered: totalWagered,
    totalCasinoPayouts: totalPayouts,
    houseProfit: totalWagered - totalPayouts,
  };
}

export function getRecentCrashHistory(limit = 15): Array<{ crashPoint: number; won: boolean }> {
  const all = getCasinoHistory();
  return all
    .filter((g) => g.game === 'crash' && g.crashPoint !== undefined)
    .slice(0, limit)
    .map((g) => ({ crashPoint: g.crashPoint!, won: g.won }));
}

// ─── Daily Rewards ─────────────────────────────────────────────────────────

export interface DailyRewardsData {
  lastClaimDate: string;
  currentStreak: number;
  totalClaimed: number;
  claimHistory: string[];
}

export const DAILY_REWARD_AMOUNTS = [50, 75, 100, 150, 200, 300, 500] as const;
export const DAILY_REWARD_TOTAL = 1375;

function getTodayStr(): string {
  return new Date().toISOString().split('T')[0]; // YYYY-MM-DD
}

function getYesterdayStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().split('T')[0];
}

export function getDailyRewards(): DailyRewardsData {
  return getItem<DailyRewardsData>(KEYS.DAILY_REWARDS, {
    lastClaimDate: '',
    currentStreak: 0,
    totalClaimed: 0,
    claimHistory: [],
  });
}

export function canClaimToday(): boolean {
  const data = getDailyRewards();
  return data.lastClaimDate !== getTodayStr();
}

export function getCurrentStreakInfo(): { streak: number; canClaim: boolean; dayInCycle: number; nextReward: number } {
  const data = getDailyRewards();
  const today = getTodayStr();
  const yesterday = getYesterdayStr();

  let streak = data.currentStreak;
  let dayInCycle = streak;
  let canClaim = false;

  if (data.lastClaimDate === today) {
    // Already claimed today
    dayInCycle = streak;
    canClaim = false;
  } else if (data.lastClaimDate === yesterday) {
    // Consecutive day — can claim next reward
    canClaim = true;
    if (streak >= 7) {
      // Completed full cycle, start new one
      dayInCycle = 1;
    } else {
      dayInCycle = streak + 1;
    }
  } else if (data.lastClaimDate === '') {
    // Never claimed — can claim Day 1
    canClaim = true;
    dayInCycle = 1;
  } else {
    // Streak broken — reset
    canClaim = true;
    dayInCycle = 1;
  }

  const nextReward = DAILY_REWARD_AMOUNTS[(dayInCycle - 1) % 7] ?? 500;

  return { streak, canClaim, dayInCycle, nextReward };
}

export function claimDailyReward(): { success: boolean; reward: number; newStreak: number } {
  const data = getDailyRewards();
  const today = getTodayStr();
  const yesterday = getYesterdayStr();

  if (data.lastClaimDate === today) {
    return { success: false, reward: 0, newStreak: data.currentStreak };
  }

  let newStreak: number;

  if (data.lastClaimDate === yesterday) {
    // Consecutive day
    newStreak = data.currentStreak >= 7 ? 1 : data.currentStreak + 1;
  } else {
    // Streak broken or first claim
    newStreak = 1;
  }

  const reward = DAILY_REWARD_AMOUNTS[(newStreak - 1) % 7] ?? 500;

  const updated: DailyRewardsData = {
    lastClaimDate: today,
    currentStreak: newStreak,
    totalClaimed: data.totalClaimed + reward,
    claimHistory: [...data.claimHistory, today],
  };

  setItem(KEYS.DAILY_REWARDS, updated);

  return { success: true, reward, newStreak };
}
