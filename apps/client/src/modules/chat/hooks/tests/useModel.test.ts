import { act, waitFor } from '@testing-library/react';
import type { ModelParameters } from '@nebula-chat/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import { getGetModelCatalogMockHandler } from '@/libs/api/generated/models/models.msw';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { API_ROUTE, mockApiError } from '@/test/api';
import { effortCatalog } from '@/test/models';
import { server } from '@/test/msw';
import { renderHookWithQueryClient } from '@/test/render';

beforeEach(() => {
  useModelStore.setState({ selectedModel: 'gpt-4o-mini', parameters: {} });
});

describe('useModel', () => {
  it("falls back to the catalog's default when the pick is not in the catalog", async () => {
    useModelStore.setState({ selectedModel: 'retired-model' });

    const { result } = renderHookWithQueryClient(() => useModel());

    await waitFor(() => expect(result.current.selectedModel).toBe('gpt-4o-mini'));
  });

  it('keeps the pick while the catalog has not loaded or fails', async () => {
    server.use(mockApiError('get', API_ROUTE.models, 500));
    useModelStore.setState({ selectedModel: 'retired-model' });

    const { result, queryClient } = renderHookWithQueryClient(() => useModel());

    expect(result.current.selectedModel).toBe('retired-model');
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(result.current.selectedModel).toBe('retired-model');
  });

  describe('its Parameters', () => {
    const renderOn = async (selectedModel: string, parameters: ModelParameters) => {
      server.use(getGetModelCatalogMockHandler(effortCatalog));
      useModelStore.setState({ selectedModel, parameters });
      const { result, queryClient } = renderHookWithQueryClient(() => useModel());
      await waitFor(() => expect(queryClient.isFetching()).toBe(0));
      return result;
    };

    it('keeps an effort the next Model takes too', async () => {
      const result = await renderOn('gpt-6-luna', { effort: 'high' });

      act(() => result.current.setSelectedModel('claude-sonnet-5-5'));

      expect(result.current.parameters).toEqual({ effort: 'high' });
    });

    it.each([
      ['does not list', 'claude-sonnet-5-5', 'none'],
      ['takes no effort at all, whatever it was', 'claude-haiku-4-5', 'low'],
    ] as const)('forgets an effort the next Model %s', async (_why, next, effort) => {
      const result = await renderOn('gpt-6-luna', { effort });

      act(() => result.current.setSelectedModel(next));
      expect(result.current.parameters).toEqual({});

      act(() => result.current.setSelectedModel('gpt-6-luna'));
      expect(result.current.parameters).toEqual({});
    });

    it('never offers a send an effort its Session’s Model refuses, without a switch', async () => {
      const result = await renderOn('claude-sonnet-5-5', { effort: 'none', maxOutput: 1_000 });

      expect(result.current.parameters).toEqual({ maxOutput: 1_000 });
    });
  });
});
