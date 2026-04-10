// ─── localStorage Keys ──────────────────────────────────────────────────────

const KEYS = {
  CURRENT_USER: 'nepxbet_current_user',
  USERS_DB: 'nepxbet_users',
  TRANSACTIONS: 'nepxbet_transactions',
  BET_STATS: 'nepxbet_bet_stats',
  BETS: 'nepxbet_bets',
} as const;

// ─── Types ───────────────────────────────────────────────────────────────────

export interface StoredUser {
  id: string;
  username: string;
  email: string;
  password: string; // hashed in real app, plain for demo
  balance: number;
  currency: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  userId: string;
  type: 'deposit' | 'withdraw' | 'bet' | 'win';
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

// ─── User CRUD ──────────────────────────────────────────────────────────────

export function getUsers(): StoredUser[] {
  return getItem<StoredUser[]>(KEYS.USERS_DB, []);
}

export function createUser(user: Omit<StoredUser, 'id' | 'createdAt' | 'balance'>): StoredUser {
  const users = getUsers();
  const newUser: StoredUser = {
    ...user,
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    balance: 1000, // Starting balance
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

// ─── Session ────────────────────────────────────────────────────────────────

export function setCurrentSession(user: StoredUser): void {
  setItem(KEYS.CURRENT_USER, {
    id: user.id,
    username: user.username,
    email: user.email,
    balance: user.balance,
    currency: user.currency,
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
