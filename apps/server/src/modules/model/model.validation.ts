import { z } from 'zod';
import {
  modelIdSchema,
  modelProviderSchema,
  parameterDeclarationSchema,
} from '@nebula-chat/contracts';

const modelPricesSchema = z
  .object({
    input: z.number().describe('USD per million input tokens'),
    cachedInput: z.number().describe('USD per million input tokens served from the prompt cache'),
    output: z.number().describe('USD per million output tokens'),
  })
  .meta({ id: 'ModelPrices' });

const modelResponseSchema = z
  .object({
    id: modelIdSchema,
    label: z.string().describe('The name people see, e.g. "GPT-4.1 mini"'),
    provider: modelProviderSchema,
    contextWindow: z.number().int().positive().describe('Tokens the Model can take in'),
    maxOutput: z.number().int().positive().describe('Tokens reserved for a reply'),
    parameters: parameterDeclarationSchema.meta({
      id: 'ParameterDeclaration',
      description: 'The Parameters the Model accepts beside `maxOutput`; any other is refused',
    }),
    retired: z
      .boolean()
      .describe(
        'True when the Model can no longer be chosen or called; it stays listed for history',
      ),
    premium: z
      .boolean()
      .describe('True when the Model is closed to Metered users for Direct replies'),
    prices: modelPricesSchema,
  })
  .meta({ id: 'Model' });

export const modelCatalogResponseSchema = z
  .object({
    version: z.string().describe('`YYYY-MM-DD-<uuid>`: changes whenever the catalog does'),
    hash: z.string().describe('SHA-256 of the catalog content (Models and defaults)'),
    defaultModels: z
      .record(modelProviderSchema, z.string())
      .describe('The Model each provider falls back to when none is requested'),
    models: z.array(modelResponseSchema).max(100),
  })
  .meta({ id: 'ModelCatalog' });
