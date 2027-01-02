import type { ModelProvider } from '@nebula-chat/contracts';
import type { Model } from '@/libs/api/generated/model/model';
import { retiredLast } from '@/modules/chat/utils/model/retiredLast';

/** The Models grouped by provider, in the order each provider first appears; Retired ones last. */
export const groupByProvider = (options: Model[]) => {
  const groups = new Map<ModelProvider, Model[]>();
  for (const option of options) {
    groups.set(option.provider, [...(groups.get(option.provider) ?? []), option]);
  }
  return Array.from(groups, ([provider, group]) => [provider, retiredLast(group)] as const);
};
