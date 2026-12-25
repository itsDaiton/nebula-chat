import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminDelta } from '@/modules/admin/shared/components/AdminDelta';
import { resources } from '@/resources';

const { delta: directions, vsPrevious } = resources.admin.overview;

describe('AdminDelta', () => {
  it.each([
    ['up', '12%'],
    ['down', '3%'],
    ['flat', '0%'],
  ] as const)(
    'reads out a change that is %s, and what it is measured against',
    (direction, text) => {
      const { container } = render(<AdminDelta delta={{ direction, text }} />);
      expect(container).toHaveTextContent(`${directions[direction]} ${text} ${vsPrevious}`);
    },
  );

  it('shows a dash when there is nothing to compare', () => {
    const { container } = render(<AdminDelta delta={null} />);
    expect(container).toHaveTextContent(`— ${vsPrevious}`);
  });
});
