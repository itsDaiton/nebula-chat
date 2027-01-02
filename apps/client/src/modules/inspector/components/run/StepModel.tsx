import type { StepModelProps } from '@/modules/inspector/types/types';
import { ProviderLogo } from '@/shared/components/brand/ProviderLogo';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';

/** The Model a Step called, with its provider's logo when the catalog still lists it. */
export const StepModel = ({ model }: StepModelProps) => {
  const { models } = useModelCatalog();
  const provider = findModel(models, model)?.provider;

  return (
    <>
      {provider && <ProviderLogo provider={provider} className="size-3" />}
      <span className="truncate">{model}</span>
    </>
  );
};
