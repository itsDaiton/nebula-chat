import {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  clarifyingQuestionTimeoutJobSchema,
} from '@nebula-chat/contracts';
import { defineProcessor } from '@worker/jobs/defineProcessor';
import { endClarifyingWait } from '@worker/runs/question/endWait';
import type { EndWaitDeps } from '@worker/runs/question/endWait';

export const createClarifyingQuestionTimeoutProcessor = defineProcessor<
  typeof clarifyingQuestionTimeoutJobSchema,
  EndWaitDeps
>({
  queue: CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  label: CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  schema: clarifyingQuestionTimeoutJobSchema,
  component: 'chat',
  attributes: (job) => ({ 'nebula.run.id': job.runId }),
  run: (payload, { deps, logger }) => endClarifyingWait(payload, { ...deps, logger }),
});
