# ADR-0043: Lint rules target the mistakes coding agents make

- **Status:** Accepted
- **Date:** 2026-12-21
- **Deciders:** @itsDaiton

## Context

Agents write much of this code, and their usual mistakes compile: a guard for a case the types exclude, a cast over an error, a union
case left out, one function that keeps growing. Prose rules catch these only when a reader remembers them.

## Decision

1. **The server, worker, CLI and libs are held to strict type-aware rules** (`eslint.config.ts`): exhaustive switches, no
   unnecessary condition or assertion, no unsafe `any`, no non-null assertion, no nullish value in a template, no nested ternary.
2. **Complexity is capped at 10 per function**, just above what the code needed when the rule landed. Lower it, never raise it.
3. **A double cast is an error.** One that cannot be avoided carries an `eslint-disable-next-line` with the reason.
4. **Every lib compiles with `noUncheckedIndexedAccess`**, as the apps did, since without it a missing row or item reads as present.

## Considered options

- **`eslint-plugin-llm-core` and similar "AI" plugins.** Rejected for now: the rules worth having exist in ESLint and
  typescript-eslint, and others contradict our conventions (it wants function declarations, we want arrow functions).
- **Including the client.** Deferred: it has 26 unnecessary conditions and 44 functions over complexity 8, and most sit in UI files
  that need the redesign mockups to change.

## Consequences

A vendor type that is wrong (BullMQ's `failedReason`, LangChain's `usage_metadata`) must be corrected where it enters, not guarded
against. Tests are exempt, so a fake may still be cast.
