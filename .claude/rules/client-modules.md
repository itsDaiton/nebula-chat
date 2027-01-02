---
paths:
  - 'apps/client/src/modules/**'
  - 'apps/client/src/shared/**'
---

# Modules and shared code

A concept has one owning place. A piece a second module needs moves to `shared/` as one wrapper or hook, never a copy.

- **The model catalog** is `shared/hooks/useModelCatalog.ts`: `useModelCatalog` (with its `getModelLabel`), `findModel` and
  `modelCatalogQueryOptions`, typed with the generated `Model`. Never `models.find(...)` by hand, and never rebuild the
  query options in a route.
- **Who may act as what** is `modules/auth/utils/accessFacts.ts`. `accessFacts(session)` is the one place the plugin
  fields are read off a better-auth session, `isMetered(facts)` says who is a Metered user, and `adminRequirement(facts)` is the server's Admin line (verified email,
  2FA on, 2FA passed on this sign-in). `useAuth` returns all three; the admin guard, the device guard and the device refusal
  call them instead of reading `authClient.getSession()` themselves.
- **Day keys and day bounds** are `shared/utils/dayKey.ts` (see [client-formatting](client-formatting.md)).
- A new rule about the signed-in account is a new function beside `accessFacts` with a test, not a new check in a
  component or a guard.
- **Module imports run one way.** Lowest first: `auth` and `runs`; `sessions`; `commandPalette`, `settings`, `device` and `live`; `chat`;
  `inspector`; `admin`. A module imports only from the layers under its own, never from its own layer, and `deps:check` fails otherwise
  (`CLIENT_LAYERS` in `.dependency-cruiser.cjs`, where a new module takes its place). Every module lists its palette actions through
  `shared/hooks/useRegisterPaletteActions.ts` and names what a write makes stale in `shared/utils/invalidations.ts`. `auth` imports no other module: a per-user store registers its reset with
  `onIdentityChange` (`auth/utils/identityReset.ts`) instead of `useIdentityChange` importing it, and a feature that
  belongs to Settings, chat or Admin lives there (`settings/utils/settingsForms.ts`, chat's `EmailVerificationPrompt`,
  `useAdminPaletteActions`). Card-page pieces (`FormAlert`, `CardHeading`, `CardStatus` (the one result card), `OutcomeIcon`, `CardSkeleton`) are in
  `shared/components/form/`.
- **Another module's `utils/` is its internals.** Only `runs` and `auth` publish theirs; a util a second module needs moves to `shared/`. `deps:check` fails on a cross-module `utils/` import (`client-no-cross-module-utils`).
- **Run presentation is `modules/runs/`**, which imports no other module: `RunStep` (a saved Step and a streamed one are the same
  shape), `groupSteps` (Intake, each turn, the answer), `RunSteps` (the one Step list), `explainRunEnd` and `RunEndNotice`, `RunStatusBadge`, `RunStatusText`, `StepStatusIcon`,
  `stepLabel`, `runDurationMs`, `isRunEnded`, `useRun` and the selected-Run `useInspectorStore`. Run copy (status, Step counts, group titles,
  Step labels, end reasons) is `resources.runs`; the chat card and the Inspector read it, never their own copy. Chat and
  Inspector import `runs`, not each other's Run code.
- **`shared/` holds only what two modules use.** A piece one module reads lives in that module, even when it is generic in shape:
  the composer's `useKeyboardHandler` and `useTextareaAutoResize`, the chat scroller, markdown, code block and prompt input,
  `scrollUtils` and `useScrollPositionStore` are `modules/chat/`. An unused one is deleted, not parked in `shared/`
  (Knip misses a file only its own test imports).
