import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SkeletonList } from '@/shared/components/states/SkeletonList';

describe('SkeletonList', () => {
  it('renders the requested number of placeholders', () => {
    const { container } = render(<SkeletonList count={4} />);
    expect(container.childElementCount).toBe(4);
  });
});
