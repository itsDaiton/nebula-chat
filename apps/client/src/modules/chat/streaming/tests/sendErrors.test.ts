import { QueryClient } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
import { AppError } from '@nebula-chat/errors';
import { ErrorCode } from '@/libs/api/generated/model/errorCode';
import { CreateSessionBodyReplyMode } from '@/libs/api/generated/model/createSessionBodyReplyMode';
import {
  sendRefusalOf,
  replyErrorMessage,
  sendFailureOf,
} from '@/modules/chat/streaming/sendErrors';
import { usePremiumModelStore } from '@/modules/chat/stores/usePremiumModelStore';
import { useRetiredModelStore } from '@/modules/chat/stores/useRetiredModelStore';
import { resources } from '@/resources';

describe('sendFailureOf', () => {
  it('names a send refused at the message allowance, in either mode', () => {
    const refused = new AppError(ErrorCode.MessageAllowanceReached, 'Out of messages');

    expect(sendFailureOf(refused, CreateSessionBodyReplyMode.direct)).toBe('allowance-reached');
    expect(sendFailureOf(refused, CreateSessionBodyReplyMode.run)).toBe('allowance-reached');
  });

  it('names a send refused at the spend allowance, in either mode', () => {
    const refused = new AppError(ErrorCode.SpendAllowanceReached, 'Resets on 2026-12-01');

    expect(sendFailureOf(refused, CreateSessionBodyReplyMode.direct)).toBe(
      'spend-allowance-reached',
    );
    expect(sendFailureOf(refused, CreateSessionBodyReplyMode.run)).toBe('spend-allowance-reached');
  });

  it('names a Run send that is forbidden, but not a Direct one', () => {
    const forbidden = new AppError(ErrorCode.Forbidden, 'Runs are for Registered users');

    expect(sendFailureOf(forbidden, CreateSessionBodyReplyMode.run)).toBe('run-forbidden');
    expect(sendFailureOf(forbidden, CreateSessionBodyReplyMode.direct)).toBe('failed');
  });

  it('names a send refused because its Model is Retired, in either mode', () => {
    const retired = new AppError(ErrorCode.ModelRetired, 'The Model gpt-5 is retired.');

    expect(sendFailureOf(retired, CreateSessionBodyReplyMode.direct)).toBe('model-retired');
    expect(sendFailureOf(retired, CreateSessionBodyReplyMode.run)).toBe('model-retired');
  });

  it('names a send refused because its Model is Premium and the caller Metered', () => {
    const refused = new AppError(ErrorCode.ModelNotAllowed, 'The Model is not available.');

    expect(sendFailureOf(refused, CreateSessionBodyReplyMode.direct)).toBe('model-not-allowed');
  });

  it('calls anything else a failed reply', () => {
    expect(sendFailureOf(new Error('Network down'), CreateSessionBodyReplyMode.run)).toBe('failed');
  });
});

describe('replyErrorMessage', () => {
  it("shows the error's own message", () => {
    expect(replyErrorMessage(new Error('Network down'))).toBe('Network down');
  });

  it('falls back to the generic message for an empty or unknown error', () => {
    expect(replyErrorMessage(new Error(''))).toBe(resources.chat.streamError);
    expect(replyErrorMessage('boom')).toBe(resources.chat.streamError);
  });
});

describe('sendRefusalOf', () => {
  it.each([
    ['allowance-reached', { isMessageAllowanceReached: true }],
    ['spend-allowance-reached', { isSpendAllowanceReached: true }],
  ] as const)('flags %s in the store so the wall shows', (failure, state) => {
    expect(sendRefusalOf(failure)?.state).toEqual(state);
  });

  it('teaches the tab that a refused Model is Retired, even before its catalog says so', () => {
    useRetiredModelStore.setState({ learned: [] });
    sendRefusalOf('model-retired')?.onRefused(new QueryClient(), 'gpt-4o');

    expect(useRetiredModelStore.getState().learned).toEqual(['gpt-4o']);
    useRetiredModelStore.setState({ learned: [] });
  });

  it('teaches the tab that a refused Model is Premium, even before its catalog says so', () => {
    usePremiumModelStore.setState({ learned: [] });
    sendRefusalOf('model-not-allowed')?.onRefused(new QueryClient(), 'claude-fable-5-2');

    expect(usePremiumModelStore.getState().learned).toEqual(['claude-fable-5-2']);
    usePremiumModelStore.setState({ learned: [] });
  });

  it('leaves other failures to the generic handling', () => {
    expect(sendRefusalOf('failed')).toBeUndefined();
    expect(sendRefusalOf('run-forbidden')).toBeUndefined();
  });
});
