import { HourglassIcon } from 'lucide-react';
import { resources } from '@/resources';

const { clarify } = resources.chat;

/** Under a Clarifying question: the Run waits for the answer, and what happens without one. */
export const ClarifyingQuestionNote = () => (
  <p role="note" className="mt-3 flex gap-2.5 text-sm leading-relaxed text-foreground-secondary">
    <HourglassIcon className="mt-[3px] size-3.5 shrink-0 text-muted-foreground" />
    {clarify.waitingNote}
  </p>
);
