import type { z } from 'zod';
import type { mockSessionOptionsSchema } from '@server/modules/mockSession/mockSession.validation';

export type MockSessionOptions = z.infer<typeof mockSessionOptionsSchema>;
