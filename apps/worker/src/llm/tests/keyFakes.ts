import { createKeyResolver } from '@worker/llm/keyResolver';
import type { KeyResolverFactory, OperatorKeys } from '@worker/llm/keyResolver';

/** A resolver with no Own key store: every job runs on the Operator key. */
export const operatorKeyResolver = (keys: OperatorKeys): KeyResolverFactory =>
  createKeyResolver(keys);
