import { describe, expect, it } from 'vitest';
import { requireTavily } from '@worker/web/tavily';

describe('requireTavily', () => {
  it('passes with a key, or with keyless access allowed', () => {
    expect(() => requireTavily({ apiKey: 'k', keyless: false }, 'Web search')).not.toThrow();
    expect(() => requireTavily({ apiKey: undefined, keyless: true }, 'Web search')).not.toThrow();
  });

  it('answers as not configured with neither', () => {
    expect(() => requireTavily({ apiKey: undefined, keyless: false }, 'Web fetch')).toThrow(
      'Web fetch is not configured on this server.',
    );
  });
});
