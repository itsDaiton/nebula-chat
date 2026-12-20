import { useAuth } from '@/modules/auth/hooks/useAuth';
import { usePremiumModelStore } from '@/modules/chat/stores/usePremiumModelStore';
import type { ModelLock } from '@/modules/chat/types/types';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';

/** Premium models are closed to Metered users; a send refused on one teaches this tab even before its catalog says so. */
export const useModelLock = () => {
  const { models } = useModelCatalog();
  const { isGuest, needsEmailVerification } = useAuth();
  const learned = usePremiumModelStore((state) => state.learned);
  let lock: ModelLock | null = null;
  if (isGuest) lock = 'sign-up';
  else if (needsEmailVerification) lock = 'verify';

  return (modelId: string): ModelLock | null =>
    lock !== null && (learned.includes(modelId) || findModel(models, modelId)?.premium === true)
      ? lock
      : null;
};
