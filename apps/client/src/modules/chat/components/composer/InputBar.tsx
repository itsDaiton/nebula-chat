import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { AllowancePrompt } from '@/modules/chat/components/composer/AllowancePrompt';
import { AnswerHint } from '@/modules/chat/components/composer/AnswerHint';
import { VerifyEmailPrompt } from '@/modules/chat/components/composer/VerifyEmailPrompt';
import { ComposerFooter } from '@/modules/chat/components/composer/ComposerFooter';
import { ChatInput } from '@/modules/chat/components/composer/ChatInput';
import { RetiredNotice } from '@/modules/chat/components/composer/RetiredNotice';
import { useComposerWall } from '@/modules/chat/hooks/composer/useComposerWall';
import type { ChatInputProps } from '@/modules/chat/types/types';

export const InputBar = (props: ChatInputProps) => {
  const isWalled = useComposerWall();
  // The reply that spent the allowance can still be stopped, so its composer stays until it ends.
  const hasComposer = !isWalled || props.isLoading;
  const barClass = hasComposer ? 'mb-2' : undefined;

  return (
    <TranscriptColumn data-slot="chat-input-bar" className="shrink-0 pb-4">
      <AnswerHint />
      <AllowancePrompt className={barClass} />
      <VerifyEmailPrompt className={barClass} />
      {hasComposer && (
        <>
          <RetiredNotice />
          <ChatInput {...props} />
          <ComposerFooter />
        </>
      )}
    </TranscriptColumn>
  );
};
