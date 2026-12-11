import { causeChain } from '@nebula-chat/errors';
import { scrubSecrets } from '@nebula-chat/otel';
import type { KeyResolver } from '@worker/ownKeys/keyResolver';

/** Scrubs a provider error's text in place, `cause` chain included, so identity checks on it still hold. */
export const scrubError = (error: unknown, keys: KeyResolver): void => {
  const known = keys.knownKeys();
  for (const e of causeChain(error)) {
    // defineProperty, not assignment: an abort DOMException's `message` is a getter.
    for (const field of ['message', 'stack'] as const) {
      const text = e[field];
      const clean = text && scrubSecrets(text, known);
      if (clean !== text) Object.defineProperty(e, field, { value: clean, configurable: true });
    }
  }
};
