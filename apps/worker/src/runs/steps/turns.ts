import { AIMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';

/** The Orchestrator turn a message list is on: one reply per earlier turn, so it survives a resume. */
export const turnsIn = (messages: BaseMessage[]): number =>
  messages.filter(AIMessage.isInstance).length;
