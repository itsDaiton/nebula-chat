import { InfoIcon } from 'lucide-react';
import { useNeedsAnotherModel } from '@/modules/chat/hooks/useNeedsAnotherModel';
import { resources } from '@/resources';
import { Notice } from '@/shared/components/Notice';

/** Above the composer while the picked Model is Retired; the send button becomes Choose Model. */
export const RetiredModelNotice = () => {
  const needsAnotherModel = useNeedsAnotherModel();
  if (!needsAnotherModel) return null;

  return (
    <Notice icon={InfoIcon} className="mb-2 rounded-xl border-border-strong px-3.5 text-[13px]">
      {resources.chat.retiredModel.notice}
    </Notice>
  );
};
