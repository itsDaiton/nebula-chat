import { AIMessage, HumanMessage } from '@langchain/core/messages';
import { describe, expect, it } from 'vitest';
import { toLangchainHistory } from '@worker/llm/history';

describe('toLangchainHistory', () => {
  it('maps each role to its message type, in order', () => {
    const [user, assistant] = toLangchainHistory([
      { role: 'user', content: 'hi' },
      { role: 'assistant', content: 'hello' },
    ]);

    expect(HumanMessage.isInstance(user)).toBe(true);
    expect(AIMessage.isInstance(assistant)).toBe(true);
  });
});
