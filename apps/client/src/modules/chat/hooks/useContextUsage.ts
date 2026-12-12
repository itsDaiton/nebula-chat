import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';
import { useSessionMessages } from '@/shared/hooks/useSessionMessages';
import { levelFor } from '@/modules/chat/utils/contextLevel';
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

  const { contextTokens: used, contextMessages: messagesIncluded } = reply;
  if (used == null || messagesIncluded == null) return null;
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
    messagesIncluded,
    messagesTotal: messages.length,
  };
};
