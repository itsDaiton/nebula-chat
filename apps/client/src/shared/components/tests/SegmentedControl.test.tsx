import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { renderWithProviders } from '@/test/render';

const renderControl = () => {
  const onChange = vi.fn();
  renderWithProviders(
    <>
      <SegmentedControl
        label="Range"
        value={30}
        options={[7, 30, 90].map((value) => ({ value, label: `${value}d` }))}
        onChange={onChange}
      />
      <button type="button">After</button>
    </>,
  );
  return onChange;
};

describe('SegmentedControl', () => {
  it('is one Tab stop whose arrow keys move between the choices', async () => {
    const onChange = renderControl();

    await userEvent.click(screen.getByRole('button', { name: '30d' }));
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('button', { name: '90d' })).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onChange).toHaveBeenCalledExactlyOnceWith(90);

    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'After' })).toHaveFocus();
  });

  it('keeps the chosen one when it is picked again', async () => {
    const onChange = renderControl();

    await userEvent.click(screen.getByRole('button', { name: '30d' }));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: '30d' })).toHaveAttribute('aria-pressed', 'true');
  });
});
