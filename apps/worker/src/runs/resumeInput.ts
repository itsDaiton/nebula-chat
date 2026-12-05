import { Command } from '@langchain/langgraph';
import type { RunJob } from '@nebula-chat/contracts';
import { NotFoundError } from '@nebula-chat/errors';
import type { ClarifyingAnswer } from '@worker/runs/askUserTool';

/** A resume job answers the pending question; a retry after the answer was taken just carries on. */
export const resumeInput = (
  resume: NonNullable<RunJob['resume']>,
  recent: { id: string; content: string }[],
): Command => {
  const reply = resume.answerMessageId
    ? recent.find((m) => m.id === resume.answerMessageId)
    : undefined;
  if (resume.answerMessageId && !reply) throw new NotFoundError('Message', resume.answerMessageId);
  const answer: ClarifyingAnswer = reply
    ? { answered: true, text: reply.content }
    : { answered: false };
  return new Command({ resume: answer });
};
