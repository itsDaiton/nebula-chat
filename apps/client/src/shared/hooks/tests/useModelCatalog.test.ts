import { waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  findModel,
  modelCatalogQueryOptions,
  modelLabel,
  useModelCatalog,
} from '@/shared/hooks/useModelCatalog';
import { testCatalog } from '@/test/models';
import { renderHookWithQueryClient } from '@/test/render';

describe('findModel and modelLabel', () => {
  it('find a Model by id and fall back to the id for an unknown one', () => {
    expect(findModel(testCatalog.models, 'gpt-4o')?.label).toBe('GPT-4o');
    expect(findModel(testCatalog.models, 'gone')).toBeUndefined();
    expect(findModel(testCatalog.models, undefined)).toBeUndefined();
    expect(modelLabel(testCatalog.models, 'gpt-4o')).toBe('GPT-4o');
    expect(modelLabel(testCatalog.models, 'gone')).toBe('gone');
  });
});

describe('modelCatalogQueryOptions', () => {
  it('keeps a failed fetch inline, so a prefetch never toasts', () => {
    expect(modelCatalogQueryOptions().meta).toEqual({ inlineError: true });
  });
});

describe('useModelCatalog', () => {
  it("exposes the Models and the first provider's default", async () => {
    const { result } = renderHookWithQueryClient(() => useModelCatalog());

    await waitFor(() => expect(result.current.models.length).toBeGreaterThan(0));

    expect(result.current.defaultModel).toBe('gpt-4o-mini');
    expect(result.current.getModelLabel('gpt-4o')).toBe('GPT-4o');
  });
});
