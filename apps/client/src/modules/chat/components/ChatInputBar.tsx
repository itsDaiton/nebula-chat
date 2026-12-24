import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { AllowancePrompt } from '@/modules/chat/components/AllowancePrompt';
import { AnswerHintRow } from '@/modules/chat/components/AnswerHintRow';
import { EmailVerificationPrompt } from '@/modules/chat/components/EmailVerificationPrompt';
import { ChatComposerFooter } from '@/modules/chat/components/ChatComposerFooter';
import { ChatInput } from '@/modules/chat/components/ChatInput';
import { RetiredModelNotice } from '@/modules/chat/components/RetiredModelNotice';
import { useComposerWall } from '@/modules/chat/hooks/useComposerWall';
import type { ChatInputProps } from '@/modules/chat/types/types';

export const ChatInputBar = (props: ChatInputProps) => {
  const isWalled = useComposerWall();
  // The reply that spent the allowance can still be stopped, so its composer stays until it ends.
  const hasComposer = !isWalled || props.isLoading;
  const barClass = hasComposer ? 'mb-2' : undefined;

  return (
    <TranscriptColumn data-slot="chat-input-bar" className="shrink-0 pb-4">
      <AnswerHintRow />
      <AllowancePrompt className={barClass} />
      <EmailVerificationPrompt className={barClass} />
      {hasComposer && (
        <>
          <RetiredModelNotice />
          <ChatInput {...props} />
          <ChatComposerFooter />
        </>
      )}
    </TranscriptColumn>
  );
};
