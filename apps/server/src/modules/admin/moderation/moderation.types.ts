import type { z } from 'zod';
import type {
  banUserSchema,
  setRoleSchema,
} from '@server/modules/admin/moderation/moderation.validation';

export type SetRoleDTO = z.infer<typeof setRoleSchema>;

export type BanUserDTO = z.infer<typeof banUserSchema>;
