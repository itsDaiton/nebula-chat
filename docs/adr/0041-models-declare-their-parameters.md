# ADR-0041: Models declare their Parameters; Nebula refuses the rest

- **Status:** Accepted — implemented by epic NEB-1277. The app lets a User set effort only (NEB-1289 not planned)
- **Date:** 2026-12-15
- **Deciders:** @itsDaiton
- **Related:** [ADR-0030](./0030-model-catalog-in-contracts-and-model-call-ledger.md) — extended: the catalog now declares what each Model accepts

## Context

Providers no longer share one set of request parameters. Older Models take any temperature; newer ones reject
it, or take it only when reasoning effort is `none` (OpenAI 6.x Luna and Terra). Effort levels and their defaults
differ per Model even within a family, and some Anthropic Models cannot turn
thinking off. The catalog's single `supportsTemperature` boolean cannot express this, and the worker silently
dropped what a Model did not take.

## Decision

1. **Each catalog Model declares the Parameters it accepts**: its effort levels and default, temperature and its
   range, and max output. A Parameter allowed only at some effort levels lists them (`onlyAtEffort`).
   There is no grouping by era or API version: the cases do not line up with one.
2. **One Nebula effort scale**, `none | minimal | low | medium | high | xhigh | max`. A Model declares a subset;
   the worker translates a level into the provider's own field. The client and server only know Nebula's scale.
3. **A Parameter the Model does not declare is refused, never ignored**: the server answers 400 and Agent JSON
   fails at catalog load. An unset Parameter takes the Model's declared default.
4. **Parameters are one jsonb value** on the Session and on each Model call, its shape owned by
   `@nebula-chat/contracts`, so a new Parameter needs no migration.
   The app offers a User effort alone: few current Models take a temperature, and one setting keeps the composer
   simple. The API still accepts temperature and max output, and an Agent can set them in its JSON.
5. **Models stay in the catalog when they retire.** A Retired model is flagged, cannot be selected, and a send
   on it answers 410 `MODEL_RETIRED`; no Agent may use one. A Premium model is flagged too and refused to
   Metered users with 403 `MODEL_NOT_ALLOWED`.

## Considered options

- **Grouping Models into eras ("pre-temperature" and after).** Rejected: Sonnet 4.6 takes temperature while
  Opus 4.7 does not, and 6.x Luna takes it only at effort `none`.
- **Dropping unsupported values in the worker**, as Agents' temperature was. Rejected: the User would believe a
  setting applied when it did not, and the ledger would record values that were never sent.

## Consequences

Adding a Model means reading its provider's docs for every Parameter, and a Model whose usable context window is
priced higher past a threshold declares the window below it (272K for 1.05M OpenAI Models, 100K for Haiku 5.5)
until the catalog models tiered prices.
