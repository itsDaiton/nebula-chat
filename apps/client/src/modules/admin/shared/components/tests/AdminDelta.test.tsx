import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminDelta } from '@/modules/admin/shared/components/AdminDelta';

describe('AdminDelta', () => {
  it('shows a rise with its arrow in the success colour', () => {
    render(<AdminDelta delta={{ direction: 'up', text: '12%' }} />);
    expect(screen.getByText(/▲ 12%/)).toHaveClass('text-success');
  });

  it('shows a fall in the destructive colour', () => {
    render(<AdminDelta delta={{ direction: 'down', text: '3%' }} />);
    expect(screen.getByText(/▼ 3%/)).toHaveClass('text-destructive');
  });

  it('shows a dash when there is nothing to compare', () => {
    render(<AdminDelta delta={null} />);
    expect(screen.getByText(/—/)).toBeInTheDocument();
  });
});
