import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { StackedBarChart } from '@/shared/components/charts/StackedBarChart';

it('names its series and reports the day keyboard focus moves to', () => {
  const onHover = vi.fn();
  render(
    <StackedBarChart
      data={['2026-10-01', '2026-10-02'].flatMap((date) => [
        { date, seriesKey: 'ok', value: 4 },
        { date, seriesKey: 'bad', value: 1 },
      ])}
      series={[
        { key: 'ok', label: 'Completed' },
        { key: 'bad', label: 'Failed', paint: 'var(--destructive)' },
      ]}
      hoverIndex={null}
      onHoverIndexChange={onHover}
      ariaLabel="Runs per day"
      formatValue={String}
      formatDate={(date) => date}
    />,
  );

  expect(screen.getAllByRole('listitem').map((item) => item.textContent)).toEqual([
    'Completed',
    'Failed',
  ]);
  const chart = screen.getByRole('img', { name: 'Runs per day' });
  fireEvent.focus(chart);
  fireEvent.keyDown(chart, { key: 'ArrowRight' });

  expect(onHover).toHaveBeenLastCalledWith(1);
});
