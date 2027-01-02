import { describe, expect, it } from 'vitest';
import { isEmptyReply } from '@/modules/chat/utils/session/isEmptyReply';
import type { ChatMessage } from '@/modules/chat/types/types';

const reply = (over: Partial<ChatMessage>): ChatMessage =>
  ({ id: 'm', role: 'assistant', content: '', ...over }) as ChatMessage;

describe('isEmptyReply', () => {
  it('is true for an assistant message with no text and no run', () => {
    expect(isEmptyReply(reply({}))).toBe(true);
  });

  it('is false once there is text or a run', () => {
    expect(isEmptyReply(reply({ content: 'Hi' }))).toBe(false);
    expect(isEmptyReply(reply({ run: {} as ChatMessage['run'] }))).toBe(false);
  });

  it('is false for a user message or nothing', () => {
    expect(isEmptyReply(reply({ role: 'user' }))).toBe(false);
    expect(isEmptyReply(undefined)).toBe(false);
  });
});
