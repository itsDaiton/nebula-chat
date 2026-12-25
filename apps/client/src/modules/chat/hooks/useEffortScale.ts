import { useAuth } from '@/modules/auth/hooks/useAuth';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useComposerBlock } from '@/modules/chat/hooks/useModelBlock';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import type { OfferedEffort } from '@/modules/chat/types/types';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { effortScale } from '@/shared/utils/effortScale';

/** The effort to choose for the next reply; null in a Run, whose Agents carry their own, and on a Model that takes none or no sends. */
export const useEffortScale = (): OfferedEffort | null => {
  const { models } = useModelCatalog();
  const { isMetered } = useAuth();
  const { replyMode } = useRunMode();
  const { selectedModel } = useModel();
  const isBlocked = useComposerBlock() !== null;

  const model = findModel(models, selectedModel);
  if (!model || isBlocked || replyMode === 'run') return null;
  const scale = effortScale(model, isMetered);
  return scale && { model, scale };
};
