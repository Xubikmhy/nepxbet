import { z } from 'zod';

// ─── AUTH SCHEMAS ───────────────────────────────────────────────────────

export const loginSchema = z.object({
  username: z
    .string()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters'),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must be at most 128 characters'),
});

export const registerSchema = loginSchema.extend({
  email: z.string().email('Invalid email address'),
  role: z.enum(['PLAYER', 'AGENT', 'SUPERADMIN']).optional().default('PLAYER'),
  agentId: z.string().optional(),
});

// ─── TRANSACTION SCHEMAS ────────────────────────────────────────────────

export const depositRequestSchema = z.object({
  amount: z
    .number()
    .positive('Amount must be positive')
    .min(1, 'Minimum deposit is 1')
    .max(1000000, 'Maximum deposit is 1,000,000'),
  proofDataUrl: z
    .string()
    .url('Proof image must be a valid URL')
    .or(z.string().startsWith('data:image/', 'Must be a valid image'))
    .optional(),
  method: z.string().min(1, 'Payment method is required'),
  note: z.string().max(500).optional(),
});

export const approveTransactionSchema = z.object({
  transactionId: z.string().min(1, 'Transaction ID is required'),
  action: z.enum(['APPROVE', 'REJECT']),
  note: z.string().max(500).optional(),
});

// ─── BET SCHEMAS ────────────────────────────────────────────────────────

export const placeBetSchema = z.object({
  betType: z.enum(['SINGLE', 'ACCUMULATOR']),
  selections: z.array(z.object({
    matchId: z.string(),
    marketName: z.string(),
    outcomeId: z.string(),
    outcomeLabel: z.string(),
    odds: z.number().positive().min(1.01).max(10000),
  })).min(1, 'At least one selection required'),
  totalStake: z
    .number()
    .positive('Stake must be positive')
    .min(0.01, 'Minimum stake is 0.01')
    .max(100000, 'Maximum stake is 100,000'),
});

export const crashCashOutSchema = z.object({
  gameId: z.string().min(1, 'Game ID is required'),
  cashoutMultiplier: z
    .number()
    .positive('Multiplier must be positive')
    .min(1.01, 'Minimum multiplier is 1.01')
    .max(1000, 'Maximum multiplier is 1,000'),
});

// ─── USER MANAGEMENT SCHEMAS ────────────────────────────────────────────

export const createUserSchema = z.object({
  username: z.string().min(3).max(30),
  email: z.string().email(),
  password: z.string().min(6).max(128),
  role: z.enum(['PLAYER', 'AGENT', 'SUPERADMIN']),
  agentId: z.string().optional(),
  initialBalance: z.number().min(0).default(0),
});

export const updateBalanceSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  amount: z.number().positive('Amount must be positive'),
  type: z.enum(['ADD', 'SUBTRACT']),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

export const directDepositSchema = z.object({
  playerId: z.string().min(1, 'Player ID is required'),
  amount: z.number().positive('Amount must be positive'),
  method: z.string().default('ADMIN_DIRECT'),
  note: z.string().optional(),
});

// ─── TYPE EXPORTS ───────────────────────────────────────────────────────

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type DepositRequestInput = z.infer<typeof depositRequestSchema>;
export type ApproveTransactionInput = z.infer<typeof approveTransactionSchema>;
export type PlaceBetInput = z.infer<typeof placeBetSchema>;
export type CrashCashOutInput = z.infer<typeof crashCashOutSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateBalanceInput = z.infer<typeof updateBalanceSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type DirectDepositInput = z.infer<typeof directDepositSchema>;
