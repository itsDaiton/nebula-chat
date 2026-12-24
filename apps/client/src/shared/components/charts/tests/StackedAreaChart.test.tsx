import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { StackedAreaChart } from '@/shared/components/charts/StackedAreaChart';
import type { ChartDatum } from '@/shared/types/types';

const series = [
  { key: 'a', label: 'Alpha' },
  { key: 'b', label: 'Beta' },
];
const data: ChartDatum[] = ['2026-10-01', '2026-10-02', '2026-10-03'].flatMap((date, i) => [
  { date, seriesKey: 'a', value: 10 + i },
  { date, seriesKey: 'b', value: 5 + i },
]);

const base = {
  data,
  series,
  activeSeries: null,
  onActiveSeriesChange: vi.fn(),
  hoverIndex: null,
  onHoverIndexChange: vi.fn(),
  ariaLabel: 'Prompts per day',
  formatValue: String,
  formatDate: (date: string) => date,
};

describe('StackedAreaChart', () => {
  it('reports the day index when keyboard focus moves along the chart', () => {
    const onHover = vi.fn();
    render(<StackedAreaChart {...base} onHoverIndexChange={onHover} />);
    const chart = screen.getByRole('img', { name: 'Prompts per day' });

    fireEvent.focus(chart);
    fireEvent.keyDown(chart, { key: 'ArrowRight' });

    expect(onHover).toHaveBeenCalled();
    expect(onHover).toHaveBeenLastCalledWith(1);
  });

  it('puts the crosshair on an externally set hoverIndex', () => {
    const chart = (hoverIndex: number | null) => (
      <StackedAreaChart {...base} hoverIndex={hoverIndex} />
    );
    const { container, rerender } = render(chart(null));
    const crosshair = () => container.querySelector('svg [stroke-dasharray="3 3"]');
    expect(crosshair()).toBeNull();

    rerender(chart(2));

    expect(crosshair()).not.toBeNull();
  });

  it('paints the active series in the foreground and the others in greys', () => {
    const { container, rerender } = render(<StackedAreaChart {...base} activeSeries="a" />);
    const fills = () =>
      [...container.querySelectorAll('svg path[fill]')].map((path) => path.getAttribute('fill'));

    expect(fills()).toContain('var(--foreground)');
    expect(fills().filter((fill) => fill?.startsWith('color-mix'))).toHaveLength(1);

    rerender(<StackedAreaChart {...base} activeSeries={null} />);

    expect(fills()).not.toContain('var(--foreground)');
  });

  it('names every series beside the chart', () => {
    render(<StackedAreaChart {...base} />);

    expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
      'Alpha',
      'Beta',
    ]);
  });
});
