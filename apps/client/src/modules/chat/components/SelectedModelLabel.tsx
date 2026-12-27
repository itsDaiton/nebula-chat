import { ChevronDownIcon } from 'lucide-react';
import { RetiredBadge } from '@/modules/chat/components/RetiredBadge';
import { useModelBlock } from '@/modules/chat/hooks/useModelBlock';
import type { SelectedModelLabelProps } from '@/modules/chat/types/types';
import { ProviderLogo } from '@/shared/components/ProviderLogo';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';

/** What the picker's button says: the picked Model, by its id while the catalog does not list it. */
export const SelectedModelLabel = ({ modelId }: SelectedModelLabelProps) => {
  const { models } = useModelCatalog();
  const blockOf = useModelBlock();
  const model = findModel(models, modelId);

  return (
    <>
      {model && <ProviderLogo provider={model.provider} className="size-3.5" />}
      <span className="truncate">{model?.label ?? modelId}</span>
      {blockOf(modelId) === 'retired' && <RetiredBadge />}
      <ChevronDownIcon className="size-3.5 max-sm:hidden transition-transform group-aria-expanded:rotate-180" />
    </>
  );
};
