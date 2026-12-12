import { AttachButton } from '@/modules/chat/components/AttachButton';
import { ContextUsagePopover } from '@/modules/chat/components/ContextUsagePopover';
import { ModelSelect } from '@/modules/chat/components/ModelSelect';
import { RunToggle } from '@/modules/chat/components/RunToggle';
import { SendButton } from '@/modules/chat/components/SendButton';
import { StopButton } from '@/modules/chat/components/StopButton';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useMessageHandler } from '@/modules/chat/hooks/useMessageHandler';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import type { ChatInputProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import {
  PromptInput,
  PromptInputActions,
  PromptInputTextarea,
} from '@/modules/chat/components/prompt-input';
import { useKeyboardHandler } from '@/modules/chat/hooks/useKeyboardHandler';
import { useTextareaAutoResize } from '@/modules/chat/hooks/useTextareaAutoResize';

export const ChatInput = ({ onSendMessage, isLoading, onStop }: ChatInputProps) => {
  const { message, setMessage, handleSubmit, handleMessageSend } = useMessageHandler({
    onSendMessage,
    isLoading,
  });

  const { isRunMode } = useRunMode();
  const { selectedModel, setSelectedModel } = useModel();

  const { inputRef } = useKeyboardHandler({ message, isLoading, handleMessageSend });

  useTextareaAutoResize(inputRef, message);

  return (
    <PromptInput onSubmit={handleSubmit}>
      <PromptInputTextarea
        ref={inputRef}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        autoFocus
        aria-label={resources.chat.composer.label}
        placeholder={resources.chat.composer.placeholder}
      />
      <PromptInputActions>
        <AttachButton />
        <RunToggle />
        <span className="flex-1" />
        <ContextUsagePopover />
        <ModelSelect
          selectedModel={selectedModel}
          onModelChange={setSelectedModel}
          disabled={isRunMode}
        />
        {isLoading && onStop ? (
          <StopButton onStop={onStop} />
        ) : (
          <SendButton isLoading={isLoading} message={message} />
        )}
      </PromptInputActions>
    </PromptInput>
  );
};
