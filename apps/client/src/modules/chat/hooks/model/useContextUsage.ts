import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { useSessionMessages } from '@/shared/hooks/useSessionMessages';
import { levelFor } from '@/modules/chat/utils/composer/contextLevel';
import type { ContextUsage } from '@/modules/chat/types/types';

export const useContextUsage = (sessionId: string | undefined): ContextUsage | null => {
  const { data: messages } = useSessionMessages(sessionId);
  const { models } = useModelCatalog();

  // Run answers and replies from before the numbers were kept carry none, so they never count.
  const reply = messages?.findLast(
    (message) => !message.runId && message.model && message.contextTokens != null,
  );
  const model = findModel(models, reply?.model);
  if (!sessionId || !messages || !reply || !model) return null;

  const { contextTokens, contextMessages, tokenCount } = reply;
  if (contextTokens == null || contextMessages == null) return null;
  // The prompt and the reply; contextTokens is the prompt alone, and 0 for a reply replayed from the cache.
  const used = tokenCount ?? contextTokens;
  const budget = model.contextWindow - model.maxOutput;
  const share = Math.min(used / budget, 1);
  // The colour follows the percent shown, so "70%" is never muted.
  const percent = Math.round(share * 100);

  return {
    model,
    used,
    budget,
    share,
    percent,
    level: levelFor(percent),
    // contextMessages is the history alone, so add the prompt and the reply themselves.
    messagesIncluded: contextMessages + 2,
    messagesTotal: messages.indexOf(reply) + 1,
  };
};
