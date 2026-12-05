import { z } from 'zod';
import { resources } from '@/resources';
import { todayKey } from '@/shared/utils/dayKey';

const text = resources.admin.users.ban;

export const banSchema = z
  .object({
    reason: z.string().trim().min(1, text.reasonRequired).max(500, text.reasonTooLong),
    note: z.string().trim().max(2000, text.noteTooLong),
    duration: z.enum(['permanent', 'until']),
    // `YYYY-MM-DD` from a date input; only read when the ban is not permanent.
    until: z.string(),
  })
  .superRefine(({ duration, until }, ctx) => {
    if (duration !== 'until') return;
    if (!until) ctx.addIssue({ code: 'custom', path: ['until'], message: text.dateRequired });
    else if (until <= todayKey()) {
      ctx.addIssue({ code: 'custom', path: ['until'], message: text.dateFuture });
    }
  });
