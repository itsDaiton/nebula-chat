import { OWN_KEY_MAX_LENGTH, OWN_KEY_MIN_LENGTH } from '@nebula-chat/contracts';
import { z } from 'zod';
import { resources } from '@/resources';

export const profileNameSchema = z.object({
  name: z.string().trim().min(1, resources.auth.validation.nameRequired),
});

// Providers differ in format, so only the length floor the server enforces is checked here.
export const ownKeySchema = z.object({
  key: z
    .string()
    .trim()
    .min(OWN_KEY_MIN_LENGTH, resources.settings.ownKeys.errors.tooShort)
    .max(OWN_KEY_MAX_LENGTH),
});
