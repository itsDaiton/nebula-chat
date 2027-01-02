import { tool } from '@langchain/core/tools';
import type { ToolRunnableConfig } from '@langchain/core/tools';
import { interrupt } from '@langchain/langgraph';
import { z } from 'zod';
import { questionMessageId } from '@worker/runs/steps/stepId';

export const ASK_USER = 'askUser';

// The Orchestrator reads it as its cue to stop asking; the guard matches it to refuse any later question.
export const UNANSWERED =
  'The user is not answering. Do not ask again in this Run: carry on without the answer, stating any assumption you make.';

/** What pauses the graph: read at the root to persist the wait and tell the client. */
export type ClarifyingQuestion = { questionMessageId: string; question: string };

/** What resumes it: the answer text, or nothing when the wait ran out. */
export type ClarifyingAnswer = { answered: true; text: string } | { answered: false };

export type AskUserDeps = {
  runId: string;
  /** Upserts the question as an assistant Message: the tool re-runs from its start on resume. */
  saveQuestion: (question: { id: string; content: string }) => Promise<void>;
};

export const askUserTool = ({ runId, saveQuestion }: AskUserDeps) =>
  tool(
    async ({ question }, config: ToolRunnableConfig) => {
      const id = questionMessageId(runId, config.toolCall?.id ?? '');
      await saveQuestion({ id, content: question });
      const answer = interrupt<ClarifyingQuestion, ClarifyingAnswer>({
        questionMessageId: id,
        question,
      });
      return answer.answered ? `The user answered: ${answer.text}` : UNANSWERED;
    },
    {
      name: ASK_USER,
      description:
        'Ask the user one clarifying question and wait for the reply. Ask only when the answer would materially change what the Run does or the answer it gives, and never for what the brief, the conversation or your agents can find out. One question per call and per turn; after reading the answer you may ask again, but never re-ask what was already answered.',
      schema: z.object({
        question: z.string().min(1).describe('The single question to put to the user'),
      }),
    },
  );
