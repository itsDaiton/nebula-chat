import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Galaxy } from '@/shared/components/brand/Galaxy';

describe('Galaxy', () => {
  it('stays out of the accessibility tree', () => {
    const { container } = render(<Galaxy />);

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true');
  });
});
