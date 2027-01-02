import { z } from 'zod';
import { OWN_KEY_PROVIDERS } from '../statuses';
import catalogJson from './catalog.json';
import { parameterDeclarationSchema, withinMeteredCap } from './parameters';

// Aligned with the worker's provider factory (`createLLM`).
export const modelProviderSchema = z.enum(OWN_KEY_PROVIDERS);

export type ModelProvider = z.infer<typeof modelProviderSchema>;

/** USD per million tokens. `cachedInput` is what a token served from the provider's prompt cache costs. */
const modelPricesSchema = z.object({
  input: z.number().positive(),
  cachedInput: z.number().positive(),
  output: z.number().positive(),
});

// The tiktoken encodings the worker can load; an approximation for a provider with no public tokenizer.
const tokenizerSchema = z.enum(['o200k_base', 'cl100k_base']);

const modelSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().trim().min(1),
    provider: modelProviderSchema,
    contextWindow: z.number().int().positive(),
    /** The output tokens a call reserves; packHistory leaves this much room below the context window. */
    maxOutput: z.number().int().positive(),
    /** The Parameters the Model accepts beside `maxOutput`, from its provider's docs (ADR-0041). */
    parameters: parameterDeclarationSchema,
    /** The encoding the worker counts this Model's tokens by. */
    tokenizer: tokenizerSchema,
    /** A Retired model stays listed so history keeps its label and prices, but can no longer be chosen or called. */
    retired: z.boolean().default(false),
    /** A Premium model is closed to Metered users for Direct replies; nothing is charged for it. */
    premium: z.boolean().default(false),
    prices: modelPricesSchema,
  })
  .refine((model) => model.maxOutput < model.contextWindow, {
    message: 'maxOutput must leave room in the context window',
  })
  .refine((model) => model.prices.cachedInput <= model.prices.input, {
    message: 'cachedInput must not cost more than input',
  })
  .refine(
    ({ premium, parameters: { effort } }) =>
      premium || !effort || effort.levels.some(withinMeteredCap),
    { message: 'a Model open to Metered users must accept an effort within their cap' },
  );

export type Model = z.infer<typeof modelSchema>;

// Parsed when this module loads, so a bad edit to catalog.json fails at startup and in CI, never at a call.
// `YYYY-MM-DD-<uuid>`: the day it was stamped, and a fresh id for that change.
const catalogVersionSchema = z
  .string()
  .refine(
    (version) =>
      z.iso.date().safeParse(version.slice(0, 10)).success &&
      version[10] === '-' &&
      z.uuid().safeParse(version.slice(11)).success,
    { message: 'version must be YYYY-MM-DD-<uuid>' },
  );

export const modelCatalogSchema = z
  .object({
    /** Set by `pnpm catalog:stamp` whenever the data changes. */
    version: catalogVersionSchema,
    /** SHA-256 of `defaultModels` and `models`; a test fails when the data changes without a stamp. */
    hash: z.string().regex(/^[0-9a-f]{64}$/),
    /** The Model each provider falls back to when none is requested. */
    defaultModels: z.record(modelProviderSchema, z.string()),
    models: z.array(modelSchema).min(1),
  })
  .refine(
    (catalog) => new Set(catalog.models.map((model) => model.id)).size === catalog.models.length,
    {
      message: 'a Model is listed twice',
    },
  )
  .refine(
    (catalog) =>
      Object.entries(catalog.defaultModels).every(
        ([provider, id]) => catalog.models.find((model) => model.id === id)?.provider === provider,
      ),
    { message: 'each default must be a catalog Model of its own provider' },
  )
  .refine(
    (catalog) =>
      Object.values(catalog.defaultModels).every(
        (id) => !catalog.models.find((model) => model.id === id)?.retired,
      ),
    { message: 'a default must not be Retired' },
  )
  .refine(
    (catalog) =>
      Object.values(catalog.defaultModels).every(
        (id) => !catalog.models.find((model) => model.id === id)?.premium,
      ),
    { message: 'a default must not be Premium' },
  );

const catalog = modelCatalogSchema.parse(catalogJson);

export const MODEL_CATALOG: readonly Model[] = catalog.models;

export const MODEL_CATALOG_VERSION = catalog.version;

export const MODEL_CATALOG_HASH = catalog.hash;

export const DEFAULT_MODELS: Readonly<Record<ModelProvider, string>> = catalog.defaultModels;

// `map` loses the tuple shape `z.enum` needs; the ids are still exactly the catalog's.
export const MODEL_IDS = MODEL_CATALOG.map((model) => model.id) as [string, ...string[]];

export const modelIdSchema = z.enum(MODEL_IDS);

export const findModel = (id: string): Model | undefined =>
  MODEL_CATALOG.find((model) => model.id === id);

export const getModel = (id: string): Model => {
  const model = findModel(id);
  if (!model) throw new Error(`Unknown model: ${id}`);
  return model;
};
