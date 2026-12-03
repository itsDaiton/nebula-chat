import {
  DEFAULT_MODELS,
  MODEL_CATALOG,
  MODEL_CATALOG_HASH,
  MODEL_CATALOG_VERSION,
} from '@nebula-chat/contracts';
import type { ModelCatalog } from '@server/modules/model/model.types';

export const modelService = {
  getCatalog(): ModelCatalog {
    return {
      version: MODEL_CATALOG_VERSION,
      hash: MODEL_CATALOG_HASH,
      defaultModels: DEFAULT_MODELS,
      models: [...MODEL_CATALOG],
    };
  },
};
