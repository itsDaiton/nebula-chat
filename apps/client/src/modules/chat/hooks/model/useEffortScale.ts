import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useModel } from '@/modules/chat/hooks/model/useModel';
import { useComposerBlock } from '@/modules/chat/hooks/model/useModelBlock';
import { useRunMode } from '@/modules/chat/hooks/run/useRunMode';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import type { EffortScale } from '@/shared/types/types';
import { effortScale } from '@/shared/utils/effortScale';

/** The effort to choose for the next reply; null in a Run, whose Agents carry their own, and on a Model that takes none or no sends. */
export const useEffortScale = (): EffortScale | null => {
  const { models } = useModelCatalog();
  const { isMetered } = useAuth();
  const { replyMode } = useRunMode();
  const { selectedModel } = useModel();
  const isBlocked = useComposerBlock() !== null;

  const model = findModel(models, selectedModel);
  if (!model || isBlocked || replyMode === 'run') return null;
  return effortScale(model, isMetered);
};
