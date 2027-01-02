import { InfoIcon } from 'lucide-react';
import { useComposerBlock } from '@/modules/chat/hooks/model/useModelBlock';
import { MODEL_BLOCK_TEXT } from '@/modules/chat/utils/model/blockText';
import { Notice } from '@/shared/components/states/Notice';

/** Above the composer while the picked Model takes no sends; the send button becomes Choose Model. */
export const RetiredNotice = () => {
  const block = useComposerBlock();
  if (!block) return null;

  return (
    <Notice icon={InfoIcon} className="mb-2 rounded-xl px-4">
      {MODEL_BLOCK_TEXT[block]}
    </Notice>
  );
};
