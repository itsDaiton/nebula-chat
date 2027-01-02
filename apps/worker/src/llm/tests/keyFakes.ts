import { createKeyResolver } from '@worker/ownKeys/resolver';
import type { KeyResolverFactory, OperatorKeys } from '@worker/ownKeys/resolver';

/** A resolver with no Own key store: every job runs on the Operator key. */
export const operatorKeyResolver = (keys: OperatorKeys): KeyResolverFactory =>
  createKeyResolver(keys);
