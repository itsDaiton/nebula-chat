import { useIsModelRetired } from '@/modules/chat/hooks/useIsModelRetired';
import { useModelLock } from '@/modules/chat/hooks/useModelLock';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';

/** The picked Model is Retired or closed to this user and would answer the next send; a Run calls only its Agents' Models. */
export const useNeedsAnotherModel = () => {
  const { selectedModel } = useModel();
  const { isRunMode } = useRunMode();
  const isRetired = useIsModelRetired();
  const lockOf = useModelLock();

  return !isRunMode && (isRetired(selectedModel) || lockOf(selectedModel) !== null);
};
