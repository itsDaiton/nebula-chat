import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { useModelStore } from '@/modules/chat/stores/useModelStore';

export const useModel = () => {
  const { selectedModel, setSelectedModel } = useModelStore();
  const { models, defaultModel } = useModelCatalog();
  // A pick the catalog no longer lists falls back to its default; nothing resolves before it loads.
  const isUnlisted = models.length > 0 && !findModel(models, selectedModel);

  return {
    selectedModel: isUnlisted && defaultModel ? defaultModel : selectedModel,
    setSelectedModel,
  };
};
