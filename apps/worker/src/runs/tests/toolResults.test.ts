import { describe, expect, it } from 'vitest';
import { errorToolMessage } from '@worker/runs/toolResults';

describe('errorToolMessage', () => {
  it('answers the tool call with an error result', () => {
    const message = errorToolMessage({ id: 'call_1', name: 'researcher' }, 'It failed.');

    expect(message).toMatchObject({
      content: 'It failed.',
      tool_call_id: 'call_1',
      name: 'researcher',
      status: 'error',
    });
  });

  it('uses an empty id for a call without one', () => {
    expect(errorToolMessage({ name: 'researcher' }, 'x').tool_call_id).toBe('');
  });
});
