import { AttachButton } from '@/modules/chat/components/AttachButton';
import { ChooseModelButton } from '@/modules/chat/components/ChooseModelButton';
import { ContextUsagePopover } from '@/modules/chat/components/ContextUsagePopover';
import { ModelSelect } from '@/modules/chat/components/ModelSelect';
import { ParametersMenu } from '@/modules/chat/components/ParametersMenu';
import { RunToggle } from '@/modules/chat/components/RunToggle';
import { SendButton } from '@/modules/chat/components/SendButton';
import { StopButton } from '@/modules/chat/components/StopButton';
import {
  PromptInput,
  PromptInputActions,
  PromptInputTextarea,
} from '@/modules/chat/components/prompt-input';
import { useKeyboardHandler } from '@/modules/chat/hooks/useKeyboardHandler';
import { useModel } from '@/modules/chat/hooks/useModel';
import { useComposerBlock } from '@/modules/chat/hooks/useModelBlock';
import { useRunMode } from '@/modules/chat/hooks/useRunMode';
import { useTextareaAutoResize } from '@/modules/chat/hooks/useTextareaAutoResize';
import { useMessageStore } from '@/modules/chat/stores/useMessageStore';
import type { ChatInputProps } from '@/modules/chat/types/types';
import { useSettingsDialogStore } from '@/modules/settings/stores/useSettingsDialogStore';
import { resources } from '@/resources';

export const ChatInput = ({ onSend, isLoading }: ChatInputProps) => {
  const { message, setMessage } = useMessageStore();
  const { replyMode } = useRunMode();
  const { selectedModel, setSelectedModel } = useModel();
  const isBlocked = useComposerBlock() !== null;
  const canSend = onSend !== null && message.trim() !== '' && !isLoading && !isBlocked;

  const send = () => {
    if (!canSend) return;
    onSend(message);
    setMessage('');
  };

  const { inputRef } = useKeyboardHandler({ canSend, send });
  useTextareaAutoResize(inputRef, message);

  const sendControl = isBlocked ? <ChooseModelButton /> : <SendButton disabled={!canSend} />;

  return (
    <PromptInput
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <PromptInputTextarea
        ref={inputRef}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        // The composer can come back behind Settings, once a key added there works.
        autoFocus={!useSettingsDialogStore.getState().isOpen}
        aria-label={resources.chat.composer.label}
        placeholder={resources.chat.composer.placeholder}
      />
      <PromptInputActions>
        <AttachButton />
        <RunToggle />
        {/* One item that shrinks, so a long Model name is cut before Send drops to a row of its own. */}
        <div className="flex min-w-0 flex-1 items-center justify-end gap-1.5 max-sm:gap-0.5">
          <ContextUsagePopover />
          {/* A Run's Agents pick their own Models. */}
          {replyMode === 'direct' && (
            <div className="flex min-w-0 animate-in items-center duration-200 fade-in-0">
              <ModelSelect selectedModel={selectedModel} onModelChange={setSelectedModel} />
              <ParametersMenu />
            </div>
          )}
          {isLoading && onSend ? <StopButton /> : sendControl}
        </div>
      </PromptInputActions>
    </PromptInput>
  );
};
