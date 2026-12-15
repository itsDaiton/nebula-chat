import { waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '@/libs/api/queryClient';
import {
  findModel,
  modelCatalogQueryOptions,
  useModelCatalog,
} from '@/shared/hooks/useModelCatalog';
import { testCatalog } from '@/test/models';
import { renderHookWithQueryClient } from '@/test/render';

describe('findModel', () => {
  it('finds a Model by id', () => {
    expect(findModel(testCatalog.models, 'gpt-4o')?.label).toBe('GPT-4o');
    expect(findModel(testCatalog.models, 'gone')).toBeUndefined();
    expect(findModel(testCatalog.models, undefined)).toBeUndefined();
  });
});

describe('modelCatalogQueryOptions', () => {
  it('keeps a failed fetch inline, so a prefetch never toasts', async () => {
    const error = vi.spyOn(toast, 'error');
    const client = createQueryClient({ retry: false });

    await client
      .fetchQuery({
        ...modelCatalogQueryOptions(),
        queryFn: () => Promise.reject(new Error('boom')),
      })
      .catch(() => {});

    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});

describe('useModelCatalog', () => {
  it("exposes the Models and the first provider's default", async () => {
    const { result } = renderHookWithQueryClient(() => useModelCatalog());

    await waitFor(() => expect(result.current.models.length).toBeGreaterThan(0));

    expect(result.current.defaultModel).toBe('gpt-4o-mini');
    expect(result.current.getModelLabel('gpt-4o')).toBe('GPT-4o');
    expect(result.current.getModelLabel('gone')).toBe('gone');
  });
});
