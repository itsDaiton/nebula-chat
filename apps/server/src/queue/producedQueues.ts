import {
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
  DIRECT_REPLY_QUEUE,
  RUN_QUEUE,
} from '@nebula-chat/contracts';

// The queues Operations reports on. A queue the server produces to and an admin should see joins this list.
export const PRODUCED_QUEUES = [
  DIRECT_REPLY_QUEUE,
  RUN_QUEUE,
  CLARIFYING_QUESTION_TIMEOUT_QUEUE,
] as const;

export type ProducedQueue = (typeof PRODUCED_QUEUES)[number];
