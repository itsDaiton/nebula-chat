import { waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { useEnableTwoFactor } from '@/modules/settings/hooks/useTwoFactor';
import { resources } from '@/resources';
import { API_ROUTE } from '@/test/api';
import { BACKUP_CODES, mockTwoFactorEnable } from '@/test/auth';
import { server } from '@/test/msw';
import { renderHookWithQueryClient } from '@/test/render';

describe('useEnableTwoFactor', () => {
  it('returns the URI to scan and the backup codes', async () => {
    server.use(mockTwoFactorEnable());
    const { result } = renderHookWithQueryClient(() => useEnableTwoFactor());

    result.current.mutate('hunter2');

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.backupCodes).toEqual(BACKUP_CODES);
    expect(result.current.data?.totpURI).toMatch(/^otpauth:\/\/totp\//);
  });

  it('fails when the response carries no URI, instead of showing an empty QR code', async () => {
    server.use(http.post(API_ROUTE.authTwoFactorEnable, () => HttpResponse.json({ status: true })));
    const { result } = renderHookWithQueryClient(() => useEnableTwoFactor());

    result.current.mutate('hunter2');

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe(resources.errors.requestFailed);
  });
});
