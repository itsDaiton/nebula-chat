import { Command } from '@langchain/langgraph';
import type { RunJob } from '@nebula-chat/contracts';
import { NotFoundError } from '@nebula-chat/errors';
import type { ClarifyingAnswer } from '@worker/runs/question/askUser';

/** Only resumes: it updates no state and names no node. */
export type ResumeCommand = Command<ClarifyingAnswer, Record<string, never>, never>;

/** A resume job answers the pending question; a retry after the answer was taken just carries on. */
export const resumeInput = (
  resume: NonNullable<RunJob['resume']>,
  recent: { id: string; content: string }[],
): ResumeCommand => {
  const reply = resume.answerMessageId
    ? recent.find((m) => m.id === resume.answerMessageId)
    : undefined;
  if (resume.answerMessageId && !reply) throw new NotFoundError('Message', resume.answerMessageId);
  const answer: ClarifyingAnswer = reply
    ? { answered: true, text: reply.content }
    : { answered: false };
  return new Command<ClarifyingAnswer, Record<string, never>, never>({ resume: answer });
};
