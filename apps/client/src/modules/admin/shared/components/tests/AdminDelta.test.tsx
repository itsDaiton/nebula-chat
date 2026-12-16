import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AdminDelta } from '@/modules/admin/shared/components/AdminDelta';

describe('AdminDelta', () => {
  it('shows a rise with its up arrow', () => {
    render(<AdminDelta delta={{ direction: 'up', text: '12%' }} />);
    expect(screen.getByText(/▲ 12%/)).toBeInTheDocument();
  });

  it('shows a fall with its down arrow', () => {
    render(<AdminDelta delta={{ direction: 'down', text: '3%' }} />);
    expect(screen.getByText(/▼ 3%/)).toBeInTheDocument();
  });

  it('shows a dash when there is nothing to compare', () => {
    render(<AdminDelta delta={null} />);
    expect(screen.getByText(/—/)).toBeInTheDocument();
  });
});
