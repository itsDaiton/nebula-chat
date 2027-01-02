# Catalogs and stamping

Two checked-in catalogs say what the platform may run: the Models (`libs/contracts/src/models/catalog.json`,
[ADR-0030](./adr/0030-model-catalog-in-contracts-and-model-call-ledger.md)) and the Agents (`apps/worker/src/agents/*.json` with their prompts in
`apps/worker/src/resources/prompts/`).

After editing one, run `pnpm catalog:stamp`. It gives each changed file a new version and hash and rewrites the tables in
[model-catalog.md](./model-catalog.md) and [agent-catalog.md](./agent-catalog.md). Without it tests and CI fail.

A new Agent also needs its name in `runs/catalog/catalog.ts` and `llm/prompts.ts`; the types and the loader say what is missing.

Leave a Model's parameter out when its provider rejects it ([ADR-0041](./adr/0041-models-declare-their-parameters.md)).
