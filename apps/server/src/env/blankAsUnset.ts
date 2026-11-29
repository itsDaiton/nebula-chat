import { z } from 'zod';

/** An optional setting where empty counts as unset, since `.env.example` ships them blank. */
export const blankAsUnset = <T extends z.ZodType>(schema: T) =>
  z.preprocess((raw) => (raw === '' ? undefined : raw), schema.optional());
