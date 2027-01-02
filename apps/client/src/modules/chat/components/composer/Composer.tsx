import { ArchivedBar } from '@/modules/chat/components/composer/ArchivedBar';
import { InputBar } from '@/modules/chat/components/composer/InputBar';
import type { ComposerProps } from '@/modules/chat/types/types';

/** The composer, or on an archived Session the bar that restores it. */
export const Composer = ({ archivedSessionId, onSend, isLoading }: ComposerProps) =>
  archivedSessionId ? (
    <ArchivedBar sessionId={archivedSessionId} />
  ) : (
    <InputBar onSend={onSend} isLoading={isLoading} />
  );
