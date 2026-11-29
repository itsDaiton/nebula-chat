import type { Model } from '@/libs/api/generated/model/model';
import {
  getGetModelCatalogQueryOptions,
  useGetModelCatalog,
} from '@/libs/api/generated/models/models';

// The picker shows its own failure, and every other reader falls back to the id.
// The catalog only changes with a deploy, and the server lets caches keep it for an hour.
export const modelCatalogQueryOptions = () => ({
  ...getGetModelCatalogQueryOptions(),
  staleTime: 60 * 60 * 1000,
  meta: { inlineError: true },
});

export const findModel = (models: Model[], id: string | null | undefined) =>
  models.find((model) => model.id === id);

export const modelLabel = (models: Model[], id: string) => findModel(models, id)?.label ?? id;

export const useModelCatalog = () => {
  const query = useGetModelCatalog({
    query: {
      ...modelCatalogQueryOptions(),
      // The catalog has one default per provider, so the first listed Model's provider picks which applies.
      select: ({ models, defaultModels }) => {
        const first = models[0];
        return { models, defaultModel: first && (defaultModels[first.provider] ?? first.id) };
      },
    },
  });
  const models = query.data?.models ?? [];

  return {
    models,
    defaultModel: query.data?.defaultModel,
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    getModelLabel: (id: string) => modelLabel(models, id),
  };
};
