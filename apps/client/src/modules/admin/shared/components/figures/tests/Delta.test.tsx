import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Delta } from '@/modules/admin/shared/components/figures/Delta';
import { resources } from '@/resources';

const { delta: directions, vsPrevious } = resources.admin.overview;

describe('Delta', () => {
  it.each([
    ['up', '12%'],
    ['down', '3%'],
    ['flat', '0%'],
  ] as const)(
    'reads out a change that is %s, and what it is measured against',
    (direction, text) => {
      const { container } = render(<Delta delta={{ direction, text }} />);
      expect(container).toHaveTextContent(`${directions[direction]} ${text} ${vsPrevious}`);
    },
  );

  it('shows a dash when there is nothing to compare', () => {
    const { container } = render(<Delta delta={null} />);
    expect(container).toHaveTextContent(`— ${vsPrevious}`);
  });
});
