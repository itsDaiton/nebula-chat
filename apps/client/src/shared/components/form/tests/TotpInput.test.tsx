import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { TotpInput } from '@/shared/components/form/TotpInput';
import { TOTP_CODE_LENGTH } from '@/shared/config/totp';

describe('TotpInput', () => {
  it('takes digits only, up to the code length', async () => {
    const onChange = vi.fn();
    render(<TotpInput value="" onChange={onChange} aria-label="Code" />);

    await userEvent.type(screen.getByRole('textbox', { name: 'Code' }), 'a1');

    expect(onChange).toHaveBeenLastCalledWith('1');
    expect(screen.getByRole('textbox', { name: 'Code' })).toHaveAttribute(
      'maxlength',
      String(TOTP_CODE_LENGTH),
    );
  });

  it('keeps only the digits of a pasted "123 456"', async () => {
    const onChange = vi.fn();
    render(<TotpInput value="" onChange={onChange} aria-label="Code" />);

    await userEvent.click(screen.getByRole('textbox', { name: 'Code' }));
    await userEvent.paste('123 456');

    expect(onChange).toHaveBeenLastCalledWith('123456');
  });

  it('splits the large input into two groups of three', () => {
    const { container } = render(<TotpInput size="large" value="" onChange={vi.fn()} />);

    const groups = container.querySelectorAll('[data-slot="input-otp-group"]');
    expect(groups).toHaveLength(2);
    expect(groups[0]?.querySelectorAll('[data-slot="input-otp-slot"]')).toHaveLength(3);
  });

  it('shows one group of six when compact', () => {
    const { container } = render(<TotpInput value="" onChange={vi.fn()} />);

    const groups = container.querySelectorAll('[data-slot="input-otp-group"]');
    expect(groups).toHaveLength(1);
    expect(groups[0]?.querySelectorAll('[data-slot="input-otp-slot"]')).toHaveLength(6);
  });
});
