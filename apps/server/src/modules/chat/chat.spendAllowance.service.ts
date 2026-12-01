import type { User } from '@nebula-chat/auth';
import { env } from '@server/env';
import type { SpendAllowance } from '@server/modules/chat/chat.types';
import { modelCallRepository } from '@server/modules/modelCall/modelCall.repository';

type AllowanceUser = Pick<User, 'id' | 'isAnonymous' | 'emailVerified' | 'role'>;

// Cost is stored to 6 decimals; rounding keeps float sums from straddling the budget.
const roundUsd = (value: number): number => Math.round(value * 1e6) / 1e6;

export const spendAllowanceService = {
  /** Applies to a verified, non-Admin Registered user; Metered users keep the Message allowance (GLOSSARY.md). */
  async get(user: AllowanceUser, now: Date = new Date()): Promise<SpendAllowance> {
    if (user.isAnonymous || !user.emailVerified || user.role === 'admin') {
      return { capped: false };
    }

    const from = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const resetsAt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
    const limit = env.SPEND_ALLOWANCE_USD;
    const used = roundUsd(await modelCallRepository.sumCostUsd(user.id, from, resetsAt));
    return {
      capped: true,
      limit,
      used,
      remaining: roundUsd(Math.max(0, limit - used)),
      resetsAt: resetsAt.toISOString(),
    };
  },
};
