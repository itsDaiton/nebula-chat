import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AuthLayout } from '@/modules/auth/components/page/AuthLayout';
import { renderInRouter } from '@/test/renderRoute';

describe('AuthLayout', () => {
  it('heads the page with one link home, never a link inside a link', async () => {
    await renderInRouter(<AuthLayout>card</AuthLayout>);

    const home = screen.getByRole('link');
    expect(home).toHaveAttribute('href', '/');
  });
});
