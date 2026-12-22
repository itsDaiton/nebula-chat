# ADR-0043: Lint rules target the mistakes coding agents make

- **Status:** Accepted
- **Date:** 2026-12-21
- **Deciders:** @itsDaiton

## Context

Agents write much of this code, and their usual mistakes compile: a guard for a case the types exclude, a cast over an error, a union
case left out, one function that keeps growing. Prose rules catch these only when a reader remembers them.

## Decision

1. **Every app and lib is held to the same strict type-aware rules** (`AGENT_MISTAKES` in `eslint.config.ts`): exhaustive switches, no
   unnecessary condition or assertion, no unsafe `any`, no non-null assertion, no nullish value in a template, no nested ternary.
   The client may also throw TanStack Router's `redirect()` and `notFound()`, which are not Errors.
2. **Complexity is capped at 10 per function**, just above what the code needed when the rule landed. Lower it, never raise it.
3. **A double cast is an error.** One that cannot be avoided carries an `eslint-disable-next-line` with the reason.
4. **Every app and lib compiles with `noUncheckedIndexedAccess`**, since without it a missing row or item reads as present.

## Considered options

- **`eslint-plugin-llm-core` and similar "AI" plugins.** Rejected for now: the rules worth having exist in ESLint and
  typescript-eslint, and others contradict our conventions (it wants function declarations, we want arrow functions).
- **Leaving the client out**, as this ADR first did, because most findings sat in UI files. Rejected: an agent makes the same mistakes
  there, and splitting its 23 functions over the cap changed no screen.

## Consequences

A component over the cap is split into another component or a hook, one per file. A vendor type that is wrong (BullMQ's
`failedReason`, LangChain's `usage_metadata`) must be corrected where it enters, not guarded against. Tests are exempt, so a fake may still be cast.
