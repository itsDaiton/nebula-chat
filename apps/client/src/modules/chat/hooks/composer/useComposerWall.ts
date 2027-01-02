import { useAllowance } from '@/modules/chat/hooks/composer/useAllowance';
import { useWaitingRun } from '@/modules/chat/hooks/run/useWaitingRun';
import { useOwnKeys } from '@/modules/settings/hooks/useOwnKeys';

/** Whether a spent allowance refuses every send, so the wall takes the composer's place. */
export const useComposerWall = () => {
  const allowance = useAllowance();
  const isAnswering = useWaitingRun() !== null;
  // A refusal alone does not count: only another send clears it, which needs the composer.
  const spentKind = allowance?.status === 'spent' && allowance.isReadSpent ? allowance.kind : null;
  const { data: ownKeys } = useOwnKeys({ enabled: spentKind === 'spend' });

  if (spentKind !== 'spend') return spentKind !== null;
  // The server still takes a waiting Run's answer and a reply on the User's own valid key.
  const mayHaveKey = ownKeys?.keys.some(({ status }) => status === 'valid') ?? true;
  return !isAnswering && !mayHaveKey;
};
