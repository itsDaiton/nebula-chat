import { describe, expect, it } from 'vitest';
import { inputPreview } from '@/modules/inspector/utils/inputPreview';

describe('inputPreview', () => {
  it('keeps what the Agent was asked and leaves out its setup', () => {
    const input = { model: 'gpt-4.1-mini', parameters: {}, system: 'You are…', task: 'Check it.' };

    expect(inputPreview(input)).toBe('{"task":"Check it."}');
  });

  it('shows a plain text input as it is', () => {
    expect(inputPreview('nebula chat')).toBe('nebula chat');
  });
});
