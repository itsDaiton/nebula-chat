import type { ModelProvider } from '@nebula-chat/contracts';
import { SpanKind, withSpan } from '@nebula-chat/otel';
import { llmConcurrencyLimiter } from '@worker/llm/concurrencyLimiter';

// The span opens inside the slot, so time queued behind other calls is not billed to the call.
export const callModel = <T>(
  target: { provider: ModelProvider; model: string },
  call: () => Promise<T>,
): Promise<T> =>
  llmConcurrencyLimiter(() =>
    withSpan(
      `chat ${target.model}`,
      {
        kind: SpanKind.CLIENT,
        attributes: {
          'gen_ai.operation.name': 'chat',
          'gen_ai.provider.name': target.provider,
          'gen_ai.request.model': target.model,
        },
      },
      call,
    ),
  );
