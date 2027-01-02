import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { AuthField } from '@/modules/auth/components/form/AuthField';
import { usePasswordVisibilityStore } from '@/modules/auth/stores/visibility';

const registration = {
  name: 'password',
  onChange: async () => {},
  onBlur: async () => {},
  ref: () => {},
};

beforeEach(() => usePasswordVisibilityStore.setState({ visibleFields: {} }));

describe('AuthField', () => {
  it('ties the input to its error message', () => {
    render(
      <AuthField
        label="Email"
        type="email"
        autoComplete="email"
        registration={{ ...registration, name: 'email' }}
        error="Enter a valid email"
      />,
    );

    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Enter a valid email')).toHaveAttribute(
      'id',
      input.getAttribute('aria-errormessage'),
    );
  });

  it('masks passwords again once the field leaves the screen', async () => {
    const { unmount } = render(
      <AuthField
        label="Password"
        type="password"
        autoComplete="current-password"
        registration={registration}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: /show password/i }));
    expect(usePasswordVisibilityStore.getState().visibleFields.password).toBe(true);

    unmount();

    expect(usePasswordVisibilityStore.getState().visibleFields).toEqual({});
  });
});
