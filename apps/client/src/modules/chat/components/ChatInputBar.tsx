import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { AllowancePrompt } from '@/modules/chat/components/AllowancePrompt';
import { AnswerHintRow } from '@/modules/chat/components/AnswerHintRow';
import { EmailVerificationPrompt } from '@/modules/chat/components/EmailVerificationPrompt';
import { ChatComposerFooter } from '@/modules/chat/components/ChatComposerFooter';
import { ChatInput } from '@/modules/chat/components/ChatInput';
import { RetiredModelNotice } from '@/modules/chat/components/RetiredModelNotice';
import type { ChatInputProps } from '@/modules/chat/types/types';

export const ChatInputBar = (props: ChatInputProps) => (
  <TranscriptColumn data-slot="chat-input-bar" className="shrink-0 pb-3">
    <AllowancePrompt />
    <EmailVerificationPrompt />
    <AnswerHintRow />
    <RetiredModelNotice />
    <ChatInput {...props} />
    <ChatComposerFooter />
  </TranscriptColumn>
);
