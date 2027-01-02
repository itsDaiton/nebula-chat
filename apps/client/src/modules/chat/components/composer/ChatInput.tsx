import { AttachButton } from '@/modules/chat/components/composer/AttachButton';
import { ChooseModel } from '@/modules/chat/components/composer/ChooseModel';
import { ContextPopover } from '@/modules/chat/components/composer/ContextPopover';
import { ModelSelect } from '@/modules/chat/components/model/ModelSelect';
import { ParametersMenu } from '@/modules/chat/components/model/ParametersMenu';
import { RunToggle } from '@/modules/chat/components/run/RunToggle';
import { SendButton } from '@/modules/chat/components/composer/SendButton';
import { StopButton } from '@/modules/chat/components/composer/StopButton';
import {
  PromptInput,
  PromptInputActions,
  PromptInputTextarea,
} from '@/modules/chat/components/composer/PromptInput';
import { useKeyboardHandler } from '@/modules/chat/hooks/composer/useKeyboardHandler';
import { useModel } from '@/modules/chat/hooks/model/useModel';
import { useComposerBlock } from '@/modules/chat/hooks/model/useModelBlock';
import { useRunMode } from '@/modules/chat/hooks/run/useRunMode';
import { useTextareaAutoResize } from '@/modules/chat/hooks/composer/useTextareaAutoResize';
import { useMessageStore } from '@/modules/chat/stores/message';
import type { ChatInputProps } from '@/modules/chat/types/types';
import { useSettingsDialogStore } from '@/modules/settings/stores/dialog';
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

  const sendControl = isBlocked ? <ChooseModel /> : <SendButton disabled={!canSend} />;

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
          <ContextPopover />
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
