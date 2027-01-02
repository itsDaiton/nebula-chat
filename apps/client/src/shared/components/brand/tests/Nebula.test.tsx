import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Nebula } from '@/shared/components/brand/Nebula';

describe('Nebula', () => {
  it('stays out of the accessibility tree', () => {
    const { container } = render(<Nebula />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
