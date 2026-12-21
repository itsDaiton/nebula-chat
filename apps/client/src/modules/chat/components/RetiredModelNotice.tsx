import { InfoIcon } from 'lucide-react';
import { useComposerBlock } from '@/modules/chat/hooks/useModelBlock';
import { MODEL_BLOCK_TEXT } from '@/modules/chat/utils/modelBlockText';
import { Notice } from '@/shared/components/Notice';

/** Above the composer while the picked Model takes no sends; the send button becomes Choose Model. */
export const RetiredModelNotice = () => {
  const block = useComposerBlock();
  if (!block) return null;

  return (
    <Notice icon={InfoIcon} className="mb-2 rounded-xl border-border-strong px-3.5 text-[13px]">
      {MODEL_BLOCK_TEXT[block]}
    </Notice>
  );
};
