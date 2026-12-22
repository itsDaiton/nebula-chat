import type { StepModelNameProps } from '@/modules/inspector/types/types';
import { ProviderLogo } from '@/shared/components/ProviderLogo';
import { findModel, useModelCatalog } from '@/shared/hooks/useModelCatalog';

/** The Model a Step called, with its provider's logo when the catalog still lists it. */
export const StepModelName = ({ model }: StepModelNameProps) => {
  const { models } = useModelCatalog();
  const provider = findModel(models, model)?.provider;

  return (
    <>
      {provider && <ProviderLogo provider={provider} className="size-[11px]" />}
      <span className="truncate">{model}</span>
    </>
  );
};
