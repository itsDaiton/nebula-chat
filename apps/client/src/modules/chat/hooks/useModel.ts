import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useModelStore } from '@/modules/chat/stores/useModelStore';
import { acceptedParameters } from '@/modules/chat/utils/acceptedParameters';

/** The Model picked for the next reply, and the Parameters set for it that it takes. */
export const useModel = () => {
  const { selectedModel: picked, parameters, pickModel, setParameters } = useModelStore();
  const { models, defaultModel } = useModelCatalog();
  const { isMetered } = useAuth();
  // A pick the catalog no longer lists falls back to its default; nothing resolves before it loads.
  const isUnlisted = models.length > 0 && !findModel(models, picked);
  const selectedModel = isUnlisted && defaultModel ? defaultModel : picked;

  const acceptedBy = (modelId: string) => {
    const model = findModel(models, modelId);
    return model ? acceptedParameters(model, parameters, isMetered) : parameters;
  };

  return {
    selectedModel,
    // Checked on every read too: a Session can open on another Model than the one its Parameters were set for.
    parameters: acceptedBy(selectedModel),
    setSelectedModel: (modelId: string) => pickModel(modelId, acceptedBy(modelId)),
    setParameters,
  };
};
