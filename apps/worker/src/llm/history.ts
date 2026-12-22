import { AIMessage, HumanMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';

export type HistoryMessage = {
  role: 'assistant' | 'user';
  content: string;
};

export const toLangchainHistory = (history: HistoryMessage[]): BaseMessage[] =>
  history.map(({ role, content }) =>
    role === 'user' ? new HumanMessage(content) : new AIMessage(content),
  );
