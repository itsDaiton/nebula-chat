import { InfoIcon } from 'lucide-react';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useModelLock } from '@/modules/chat/hooks/useModelLock';
import { useNeedsAnotherModel } from '@/modules/chat/hooks/useNeedsAnotherModel';
import { resources } from '@/resources';
import { Notice } from '@/shared/components/Notice';

const lockText = { 'sign-up': 'signUpToUse', verify: 'verifyToUse' } as const;

/** Above the composer while the picked Model is Retired or Premium for a Metered user; the send button becomes Choose Model. */
export const RetiredModelNotice = () => {
  const needsAnotherModel = useNeedsAnotherModel();
  const { selectedModel } = useModel();
  const lock = useModelLock()(selectedModel);
  if (!needsAnotherModel) return null;

  return (
    <Notice icon={InfoIcon} className="mb-2 rounded-xl border-border-strong px-3.5 text-[13px]">
      {lock ? resources.chat.modelPicker[lockText[lock]] : resources.chat.retiredModel.notice}
    </Notice>
  );
};
