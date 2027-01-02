import { MetaSeparator } from '@/modules/chat/components/message/MetaSeparator';
import type { MessageSourceProps } from '@/modules/chat/types/types';
import { resources } from '@/resources';
import { ProviderLogo } from '@/shared/components/brand/ProviderLogo';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';

/** What answered: a Run, or a Model beside its provider's logo; nothing for an older reply that carries neither. */
export const MessageSource = ({ runId, model }: MessageSourceProps) => {
  const { models, getModelLabel } = useModelCatalog();
  const provider = runId ? undefined : findModel(models, model)?.provider;
  const label = runId ? resources.chat.meta.run : model && getModelLabel(model);
  if (!label) return null;

  return (
    <>
      <MetaSeparator />
      <span className="flex items-center gap-1.5">
        {provider && (
          <span aria-hidden>
            <ProviderLogo provider={provider} className="size-3" />
          </span>
        )}
        {label}
      </span>
    </>
  );
};
