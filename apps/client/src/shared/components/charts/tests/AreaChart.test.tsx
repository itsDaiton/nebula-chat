import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { AreaChart } from '@/shared/components/charts/AreaChart';

it('is one named image with its scale and first and last day written out', () => {
  render(
    <AreaChart
      dates={['1 Oct', '2 Oct', '3 Oct']}
      values={[120, 0, 800]}
      height={290}
      ariaLabel="Messages sent per day"
      formatValue={String}
      formatDate={(date) => date}
    />,
  );

  const chart = screen.getByRole('img', { name: 'Messages sent per day' });
  for (const label of ['0', '800', '1 Oct', '3 Oct']) expect(chart).toHaveTextContent(label);
});
