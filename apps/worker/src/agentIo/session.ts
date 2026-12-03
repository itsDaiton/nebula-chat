import type { HistoryMessage } from '@worker/llm/history';

export { sessionOutputSchema as sessionSchema } from '@nebula-chat/contracts';
export type { SessionOutput } from '@nebula-chat/contracts';

const SPEAKERS: Record<HistoryMessage['role'], string> = { user: 'User', assistant: 'Assistant' };

export const sessionInput = (history: HistoryMessage[], message: string): string => {
  const transcript = history.length
    ? history.map(({ role, content }) => `${SPEAKERS[role]}: ${content}`).join('\n\n')
    : '(no earlier messages)';
  return `# Conversation so far\n\n${transcript}\n\n# Latest message\n\n${message}`;
};
