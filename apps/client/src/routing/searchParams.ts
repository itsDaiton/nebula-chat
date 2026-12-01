import { z } from 'zod';

// TanStack Router JSON-parses each value, so a scalar (`?token=123` arrives as a number) is turned
// back into text; a structured value (a repeated key's array, a `{…}` object) is malformed.
const searchText = z.union([z.string(), z.number(), z.boolean()]).transform(String);

/** An optional text search param; a malformed value falls back to absent. */
export const optionalSearchText = searchText.optional().catch(undefined);

/** An optional error code; a malformed one still reads as an error, just an unrecognised one. */
export const optionalSearchError = searchText.optional().catch('MALFORMED');

/** An optional id; anything that is not a UUID falls back to absent. */
export const optionalSearchUuid = z.uuid().optional().catch(undefined);

/** An optional day as `YYYY-MM-DD`; anything else falls back to absent. */
export const optionalSearchDay = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .optional()
  .catch(undefined);

// Compared as unknowns, since a search value arrives untyped.
const isOneOf =
  <T extends string>(values: readonly T[]) =>
  (value: unknown): value is T => {
    const allowed: readonly unknown[] = values;
    return allowed.includes(value);
  };

/** An optional member of `values`; anything else falls back to absent. */
export const optionalSearchEnum = <T extends string>(values: readonly T[]) =>
  z.custom<T>(isOneOf(values)).optional().catch(undefined);

/** An optional list of members of `values`; a list with any other member falls back to absent. */
export const optionalSearchEnumList = <T extends string>(values: readonly T[]) =>
  z
    .array(z.custom<T>(isOneOf(values)))
    .optional()
    .catch(undefined);
