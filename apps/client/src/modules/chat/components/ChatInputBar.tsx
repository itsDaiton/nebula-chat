import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { AnswerHintRow } from '@/modules/chat/components/AnswerHintRow';
import { EmailVerificationPrompt } from '@/modules/chat/components/EmailVerificationPrompt';
import { ChatComposerFooter } from '@/modules/chat/components/ChatComposerFooter';
import { ChatInput } from '@/modules/chat/components/ChatInput';
import { MessageAllowancePrompt } from '@/modules/chat/components/MessageAllowancePrompt';
import { RetiredModelNotice } from '@/modules/chat/components/RetiredModelNotice';
import { SpendAllowancePrompt } from '@/modules/chat/components/SpendAllowancePrompt';
import type { ChatInputBarProps } from '@/modules/chat/types/types';

export const ChatInputBar = ({ onSend, isLoading, onStop }: ChatInputBarProps) => (
  <TranscriptColumn data-slot="chat-input-bar" className="shrink-0 pb-3">
    <MessageAllowancePrompt />
    <SpendAllowancePrompt />
    <EmailVerificationPrompt />
    <AnswerHintRow />
    <RetiredModelNotice />
    <ChatInput onSendMessage={onSend} isLoading={isLoading} onStop={onStop} />
    <ChatComposerFooter />
  </TranscriptColumn>
);
