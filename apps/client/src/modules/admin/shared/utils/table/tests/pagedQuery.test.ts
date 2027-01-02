import { keepPreviousData } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { pagedQuery } from '@/modules/admin/shared/utils/table/pagedQuery';

describe('pagedQuery', () => {
  it('keeps the generated options and the old rows while the next page loads', () => {
    const options = {
      queryKey: ['users'],
      queryFn: () => Promise.resolve({ items: [1], next: 'c2' }),
    };

    const query = pagedQuery(options, ({ items, next }: { items: number[]; next: string }) => ({
      rows: items,
      nextCursor: next,
    }));

    expect(query).toMatchObject({ queryKey: ['users'], placeholderData: keepPreviousData });
  });
});
