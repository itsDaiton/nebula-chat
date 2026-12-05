import { describe, expect, it, vi } from 'vitest';
import { setServerError } from '@/shared/utils/setServerError';

type Values = { name: string; email: string };

describe('setServerError', () => {
  it('puts the message under the field it names', () => {
    const setError = vi.fn();

    setServerError<Values>(setError, ['name', 'email'], 'email', 'Taken');

    expect(setError).toHaveBeenCalledWith('email', { message: 'Taken' });
  });

  it("falls back to the form's alert for a field the form does not have", () => {
    const setError = vi.fn();

    setServerError<Values>(setError, ['name'], 'password', 'Wrong');

    expect(setError).toHaveBeenCalledWith('root.server', { message: 'Wrong' });
  });

  it('falls back to the alert when no field is named', () => {
    const setError = vi.fn();

    setServerError<Values>(setError, ['name'], undefined, 'Down');

    expect(setError).toHaveBeenCalledWith('root.server', { message: 'Down' });
  });
});
