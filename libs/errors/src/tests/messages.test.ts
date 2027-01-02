import { describe, expect, it } from 'vitest';
import { GENERIC_ERROR_MESSAGE } from '../codes';
import { errorCodeSchema } from '../envelope';
import { ERROR_MESSAGE } from '../messages';

describe('ERROR_MESSAGE', () => {
  it.each(errorCodeSchema.options)('gives %s a fixed, non-empty message', (code) => {
    expect(ERROR_MESSAGE[code].length).toBeGreaterThan(0);
  });

  it('answers Internal with the generic message', () => {
    expect(ERROR_MESSAGE.Internal).toBe(GENERIC_ERROR_MESSAGE);
  });
});
