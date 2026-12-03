import { AIMessage, HumanMessage } from '@langchain/core/messages';
import type { BaseMessage } from '@langchain/core/messages';

export type HistoryMessage = {
  role: 'assistant' | 'user';
  content: string;
};

export const toLangchainHistory = (history: HistoryMessage[]): BaseMessage[] =>
  history.map((message) => {
    switch (message.role) {
      case 'user':
        return new HumanMessage(message.content);
      case 'assistant':
        return new AIMessage(message.content);
      default: {
        const unreachable: never = message.role;
        throw new Error(`Unsupported history role: ${String(unreachable)}`);
      }
    }
  });
