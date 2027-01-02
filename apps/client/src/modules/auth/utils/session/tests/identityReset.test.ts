import { describe, expect, it, vi } from 'vitest';
import {
  onIdentityChange,
  resetForIdentityChange,
} from '@/modules/auth/utils/session/identityReset';

describe('identityReset', () => {
  it('runs every registered reset when the identity changes', () => {
    const first = vi.fn();
    const second = vi.fn();
    onIdentityChange(first);
    onIdentityChange(second);

    resetForIdentityChange();

    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
  });
});
