import { describe, expect, it } from 'vitest';
import { SessionSkeletons } from '@/modules/sessions/components/SessionSkeletons';
import { paginationConfig } from '@/shared/config/paginationConfig';
import { render } from '@testing-library/react';

const rowsOf = (container: HTMLElement) => container.firstElementChild?.childElementCount;

describe('SessionSkeletons', () => {
  it('renders one placeholder row per page-size item by default', () => {
    const { container } = render(<SessionSkeletons />);

    expect(rowsOf(container)).toBe(paginationConfig.defaultLimit);
  });

  it('renders exactly the requested count', () => {
    const { container } = render(<SessionSkeletons count={3} />);

    expect(rowsOf(container)).toBe(3);
  });

  it('renders no rows for a count of zero', () => {
    const { container } = render(<SessionSkeletons count={0} />);

    expect(rowsOf(container)).toBe(0);
  });
});
