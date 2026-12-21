import type { z } from 'zod';
import type { runs } from '@nebula-chat/db';
import type { stepSchema } from '@server/modules/run/run.validation';

export type RunWithSteps = typeof runs.$inferSelect & { steps: z.input<typeof stepSchema>[] };

/** Who is reading a Run: `isActingAdmin` is only asked when they don't own it. */
export type RunReader = {
  userId: string;
  isActingAdmin: () => Promise<boolean>;
};
