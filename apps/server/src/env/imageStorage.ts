import { z } from 'zod';
import { allOrNone } from '@server/env/allOrNone';
import { blankAsUnset } from '@server/env/blankAsUnset';

export const supabaseUrlSchema = blankAsUnset(z.url());

export const storageSettingSchema = blankAsUnset(z.string().min(1));

/** The Supabase Storage settings that together switch Profile image uploads on (ADR-0022). */
const PROFILE_IMAGE_STORAGE_ENV = [
  'SUPABASE_URL',
  'SUPABASE_SECRET_KEY',
  'PROFILE_IMAGE_BUCKET',
] as const;

/** Fails boot on some but not all of the storage settings: a half-configured store is a typo. */
export const checkProfileImageStorage = allOrNone(
  PROFILE_IMAGE_STORAGE_ENV,
  `Set all of ${PROFILE_IMAGE_STORAGE_ENV.join(', ')}, or none to switch Profile image uploads off`,
);
