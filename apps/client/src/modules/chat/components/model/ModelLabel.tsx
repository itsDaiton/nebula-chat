import { RetiredBadge } from '@/modules/chat/components/model/RetiredBadge';
import { useModelBlock } from '@/modules/chat/hooks/model/useModelBlock';
import type { ModelLabelProps } from '@/modules/chat/types/types';
import { ProviderLogo } from '@/shared/components/brand/ProviderLogo';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';

/** What the picker's button says: the picked Model, by its id while the catalog does not list it. */
export const ModelLabel = ({ modelId }: ModelLabelProps) => {
  const { models } = useModelCatalog();
  const blockOf = useModelBlock();
  const model = findModel(models, modelId);

  return (
    <>
      {model && <ProviderLogo provider={model.provider} className="size-3.5" />}
      <span className="truncate">{model?.label ?? modelId}</span>
      {blockOf(modelId) === 'retired' && <RetiredBadge />}
    </>
  );
};
