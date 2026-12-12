import { describe, expect, it } from 'vitest';
import { resources } from '@/resources';
import { runBlockedReason } from '@/modules/chat/utils/runBlockedReason';

describe('runBlockedReason', () => {
  it('puts the Guest reason first', () => {
    expect(runBlockedReason({ isRegistered: false, isAnswering: true })).toBe(
      resources.chat.run.guest,
    );
  });

  it('then the clarifying answer', () => {
    expect(runBlockedReason({ isRegistered: true, isAnswering: true })).toBe(
      resources.chat.clarify.answerHint,
    );
  });

  it('else the Session lock', () => {
    expect(runBlockedReason({ isRegistered: true, isAnswering: false })).toBe(
      resources.chat.run.locked,
    );
  });
});
