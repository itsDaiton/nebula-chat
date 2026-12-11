import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SkeletonList } from '@/shared/components/SkeletonList';

describe('SkeletonList', () => {
  it('renders the requested number of placeholders with the class', () => {
    const { container } = render(<SkeletonList count={4} className="h-9" />);
    const items = container.querySelectorAll('.h-9');
    expect(items).toHaveLength(4);
  });
});
