import { Starters } from '@/modules/chat/components/thread/Starters';
import type { StartersSpaceProps } from '@/modules/chat/types/types';
import { TranscriptColumn } from '@/shared/components/TranscriptColumn';
import { cn } from '@/shared/utils/cn';

/** Below the composer: as tall as what is above it, so the composer sits in the middle; on a phone it stays low. */
export const StartersSpace = ({ isEmpty, hasSession }: StartersSpaceProps) => (
  // Kept once a thread opens, to shrink away: that slides the composer down.
  <TranscriptColumn
    className={cn(
      'shrink-0 basis-0 transition-[flex-grow,padding] duration-300 ease-out',
      isEmpty && 'pb-5 sm:grow',
    )}
  >
    {isEmpty && !hasSession && <Starters />}
  </TranscriptColumn>
);
