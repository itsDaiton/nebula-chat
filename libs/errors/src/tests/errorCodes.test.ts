import { describe, expect, it } from 'vitest';
import { ERROR_CODES } from '../errorCodes';
import { errorCodeSchema } from '../errorEnvelope';
import { ERROR_MESSAGE } from '../errorMessages';
import { ERROR_STATUS } from '../errorStatus';

describe('ERROR_CODES', () => {
  it('is the one source of the enum, the statuses and the messages', () => {
    expect(errorCodeSchema.options).toEqual(Object.keys(ERROR_CODES));
    for (const code of errorCodeSchema.options) {
      expect(ERROR_STATUS[code]).toBe(ERROR_CODES[code].status);
      expect(ERROR_MESSAGE[code]).toBe(ERROR_CODES[code].message);
    }
  });
});
