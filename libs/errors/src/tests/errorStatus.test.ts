import { describe, expect, it } from 'vitest';
import { errorCodeForStatus } from '../errorStatus';

describe('errorCodeForStatus', () => {
  it.each([
    [400, 'BadRequest'],
    [401, 'Unauthorized'],
    [403, 'Forbidden'],
    [404, 'NotFound'],
    [409, 'Conflict'],
    [413, 'PayloadTooLarge'],
    [429, 'TooManyRequests'],
    [500, 'Internal'],
    [503, 'Unavailable'],
  ])('maps %i to its general code %s', (status, code) => {
    expect(errorCodeForStatus(status)).toBe(code);
  });

  it.each([405, 415, 418, 422])('treats an unmapped client error (%i) as BadRequest', (status) => {
    expect(errorCodeForStatus(status)).toBe('BadRequest');
  });

  it.each([502, 504, 200, 0])('treats anything else (%i) as Internal', (status) => {
    expect(errorCodeForStatus(status)).toBe('Internal');
  });
});
