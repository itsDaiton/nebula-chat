import { useIsModelRetired } from '@/modules/chat/hooks/useIsModelRetired';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';

/** The picked Model is Retired and would answer the next send; a Run calls only its Agents' Models. */
export const useNeedsAnotherModel = () => {
  const { selectedModel } = useModel();
  const { isRunMode } = useRunMode();
  const isRetired = useIsModelRetired();

  return !isRunMode && isRetired(selectedModel);
};
