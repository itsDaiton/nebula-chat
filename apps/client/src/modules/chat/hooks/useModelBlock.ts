import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { useLearnedBlocksStore } from '@/modules/chat/stores/useLearnedBlocksStore';
import type { ModelBlock } from '@/modules/chat/types/types';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';

/** Why each Model takes no sends, from the catalog or a refused send (this tab may keep the catalog an hour). */
export const useModelBlock = () => {
  const { models } = useModelCatalog();
  const { isGuest, needsEmailVerification } = useAuth();
  const learned = useLearnedBlocksStore((state) => state.learned);
  const unverified: ModelBlock | null = needsEmailVerification ? 'verify' : null;
  const premium = isGuest ? 'sign-up' : unverified;

  return (modelId: string): ModelBlock | null => {
    const model = findModel(models, modelId);
    if (model?.retired || learned[modelId] === 'retired') return 'retired';
    return model?.premium || learned[modelId] === 'premium' ? premium : null;
  };
};

/** Why the picked Model cannot answer the next send; a Run calls only its Agents' Models. */
export const useComposerBlock = () => {
  const { selectedModel } = useModel();
  const { replyMode } = useRunMode();
  const blockOf = useModelBlock();

  return replyMode === 'run' ? null : blockOf(selectedModel);
};
