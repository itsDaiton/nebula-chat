import { describe, expect, it } from 'vitest';
import { REPORT_TIMEOUT_SECONDS } from '@server/modules/logLevel/logLevel.validation';

describe('REPORT_TIMEOUT_SECONDS', () => {
  it('matches the "2 seconds" the log-level route descriptions state', () => {
    expect(REPORT_TIMEOUT_SECONDS).toBe(2);
  });
});
