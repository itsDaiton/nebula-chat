import { useRetiredModelStore } from '@/modules/chat/stores/useRetiredModelStore';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';

/** Retired in the catalog, or refused as Retired since this tab cached it (the server lets it keep one an hour). */
export const useIsModelRetired = () => {
  const { models } = useModelCatalog();
  const learned = useRetiredModelStore((state) => state.learned);

  return (modelId: string) =>
    learned.includes(modelId) || findModel(models, modelId)?.retired === true;
};
