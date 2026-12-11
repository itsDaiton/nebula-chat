import { createKeyResolver } from '@worker/ownKeys/keyResolver';
import type { KeyResolverFactory, OperatorKeys } from '@worker/ownKeys/keyResolver';

/** A resolver with no Own key store: every job runs on the Operator key. */
export const operatorKeyResolver = (keys: OperatorKeys): KeyResolverFactory =>
  createKeyResolver(keys);
