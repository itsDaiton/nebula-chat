---
paths:
  - 'apps/client/src/**/components/**'
  - 'apps/client/src/shared/pages/**'
  - 'apps/client/src/resources.ts'
---

# Components

- Components live in `modules/<module>/components/` or `shared/components/`, grouped into subfolders by the part of the screen
  they draw (`chat/components/composer/`) once a folder holds more than about ten.
- **Types live in `types/`, never beside the code.** A `type` alias in a component, hook, store or util is a lint error:
  declare it in the module's `types/types.ts` (the shadcn `ui/` files and a form schema's helper types in `utils/schemas.ts` are the exceptions).
  A component takes a schema's type with `import type`; a Zod value (`import { z }`) in a component or hook is a lint error, so the schema lives in `utils/`.
- **One component per file** (`nebula/one-component-per-file`). Never define multiple components, hooks, or significant logic in a single file. No co-located sub-components, no local helper components at the bottom of a file — every component gets its own file.
- Components read from stores and hooks — they do not own significant state themselves.
- **Base components.** Surfaces build on the shadcn/ui components in `shared/components/ui/`
  (Base UI primitives, `components.json` style `base-nova`; add one with `pnpm dlx shadcn add <name>`, then
  convert it to arrow functions, drop `'use client'` and move any UI string into `resources.ts`). Each such
  file holds one component family with its prop types inline, the exception to one-component-per-file and
  to `types/types.ts`. Style them with Tailwind
  utilities over the tokens in `styles/globals.css` (`bg-panel`, `text-muted-foreground`, `border-border`,
  `font-mono` only for code and content shown verbatim, `tabular-nums` for numbers), never raw colours. Tailwind's preflight is
  global, so a bare heading or list has no browser styling.
- **Never hand-write a base component, and never reach for a native control that shadcn covers** (date input,
  radio, select, checkbox, switch, table, tabs). Look for it first (shadcn MCP `search_items_in_registries`,
  or <https://ui.shadcn.com/docs/components>), add it with the CLI from `apps/client`
  (`pnpm dlx shadcn@latest add <name>`; the MCP's `get_add_command_for_items` prints the command), then
  adapt the generated file. The CLI has written into a literal `@/` folder, added a stray `cn` dependency and a
  duplicate `button.tsx`: check `git status` after it runs, move the file to `src/shared/components/ui/`, drop
  what it should not have added, and run `pnpm install` to settle the lockfile.
- **Toasts** are sonner's `toast` (`toast.success(title)`, `toast.error(title, { description })`); the one
  `Toaster` is mounted in `RootLayout`. Icons come from `lucide-react`; a brand mark it lacks is an inline SVG.
- **Icon-only buttons use `IconButton`** (`shared/components/ui/icon-button.tsx`): it takes a `label` that is both the
  accessible name and the tooltip, so no icon is unnamed on hover. A bare `Button` with just an icon is a bug.
- **A dialog that confirms an action is `AlertDialog`** (`shared/components/ui/alert-dialog.tsx`): a click outside leaves it open, so only Cancel,
  Escape or the action itself closes it. Anything else is `Dialog`.
- **A note beside content is `Notice`** (`shared/components/states/Notice.tsx`: icon, text, `tone` neutral, warning or
  destructive), not a hand-styled bordered box. A Run's end (`RunEndNotice`) is a plain line instead: it already sits in a card or under its answer.
- **Chat surfaces (NEB-549)** are Tailwind over the same tokens. Assistant markdown goes through
  `MarkdownContent`: prose styles live in `.chat-prose` (`styles/globals.css`), and a fenced block becomes the
  `CodeBlock` (language label, copy), highlighted by `utils/markdown/highlightCode.ts` with Shiki's `css-variables` theme,
  so one render serves both modes from the `--shiki-*` variables. A block loads only the grammar it names, and a
  language missing from `utils/markdown/allowedLangs.ts` (aliases included) stays plain text. A Message's meta row shows only what the
  Message carries (Model, tokens, estimated cost, Run) and nothing while a field is null.
- **A long Session opens on its newest 30 Messages.** `ChatThread` draws `history` from `firstDrawn` on; `drawOlderNearTop` adds older ones as the
  thread rests near its top, or all at once for find in page, select all and Home. Anything that jumps to one Message must draw it first (`drawOlder`).
- **New chat and 404 share `Galaxy`** (`shared/components/brand/Galaxy.tsx`): still stars drawn once from a fixed seed, filling the surface behind its content,
  which needs `relative isolate`; on a phone the whole spiral sits at the top instead. Text on it sits in `star-clearing` with `--clearing` set to the surface's colour, so no star lowers its contrast.
  On a new chat equal space above and below keeps the composer in the middle (`ChatContainer`); the space below shrinks away as a thread opens, which slides the composer down.
- **Sign-in pages and the CLI approval share `Nebula`** (`shared/components/brand/Nebula.tsx`), drawn by `AuthLayout` behind its card from the
  same star helper (`shared/utils/stars/field.ts`). Text outside the card sits on a `bg-canvas` fill, so no star lowers its contrast.
- **The composer's place.** `ComposerBar` is the one bar for an archived Session, a spent allowance and the verify-email reminder.
  `useComposerWall` says when a spent allowance hides the composer: once the read is at zero (a refused send alone is not enough),
  unless the server would still take a send (a waiting Run's answer, or a valid Own key). `InputBar` keeps it while a reply streams, for Stop.
- **Run inspection (NEB-362).** An assistant Message with a `runId` shows one `RunCard` above its answer: its header
  (`RunCardHeader`: status, Step count, duration) calls `selectRun(runId)` and its chevron expands the Steps in place. The Inspector has no tabs: a Run Session shows `RunView` (opened on its newest Run, over short Session facts), a Direct one the Session view, and a new chat follows the Run toggle. `RunView` renders: the end
  status and why, tokens against the Run budget, the Brief, and the Steps grouped by Intake, turn and answer.
  Both list the Steps with `RunSteps` from `modules/runs`; the Inspector passes `renderDetail`, which makes each Step open in place on what
  its line leaves out, and its full input and output open in a dialog. Both read the Run through `useRun`.
- **Run toggle and Step progress (NEB-652).** `RunToggle` picks a new chat's Reply mode for a Registered
  user, then shows the Session's mode read-only (ADR-0035), and stays disabled for a Guest, where `GuestToggle` opens a popover on hover, tap or Enter that leads to sign-up; it is an icon that spells out Run while on, and the new chat's hint toggles it too. While a Run is drafted or a
  Run Session is open, the composer shows no Model or effort. An assistant Message with a `runId` shows `RunCard` above its answer: live Steps from `message.run`
  while it streams, otherwise the saved Run through `useRun` (`utils/run/mapSaved.ts`), so a reload or route change keeps it.
  It is open while the Run streams and collapsed once it ends; `useRunCardStore` keeps only the User's choice per Run id.
  A streamed Step carries no times, so `runCardView` takes them, and the Brief, from the saved Run as it refetches.
  `RunEndNotice` (from `modules/runs`, as in the Inspector) states a `failed` or `cancelled` end inside the card, open or collapsed;
  a `partial` one sits under the answer it qualifies (`PartialNotice`).
- **Model and effort line (NEB-1288).** While the next reply is a Direct one, `ModelSelect` and `ParametersMenu` read as one line, each word its own trigger, with no icon or chevron.
  `ParametersMenu` shows only on a Model that takes effort (`useEffortScale`) and lists its levels; picking the default unsets it. A Metered user sees the levels above
  the cap locked, with `LockedEfforts` leading past it. Effort is the only Parameter the app offers (ADR-0041). What a Model offers is `effortScale`
  (`shared/utils/`), which the Inspector shares; how it reads an effort is its own `effortLabel`.
- **Orchestrator turns (NEB-662).** Once a Run has an Orchestrator turn, `RunSteps` groups them:
  Intake, one per turn with its delegate Steps railed under the turn's Step, then the answer. A Run with no turn
  keeps the flat list. A failed Step reads "Failed" in place of its time. `RunEndNotice` names each failed Agent and its turn under a partial answer.
- **Clarifying question.** The assistant Message of a waiting Run (`useWaitingRun`) shows its `RunCard` with `stepsDone`, a
  "Clarifying question" label and `QuestionNote`, with no meta row. `AnswerHint` sits above the
  composer with Cancel Run; `RunToggle` is disabled and there is no Model to pick, as in any Run Session.
- **Command palette.** `Ctrl/⌘ K` opens `modules/commandPalette`. A module adds its actions with
  `useRegisterPaletteActions([...])` (`{ id, group, label, keywords, icon, shortcut?, perform, visible? }`),
  called from a component that is always mounted (see `useSessionPaletteActions`, called by `AppShell`); they
  are listed while it stays mounted, and `visible: false` hides one (Open admin). Sessions come from the
  search API, not the registry. The highlight stays on the first row until the User moves it (`pickedRow`), since
  Sessions arrive after the actions and go above them.
- **Shortcuts.** Every Ctrl/⌘ shortcut is one entry in `shared/config/shortcuts.ts` (`SHORTCUTS`). Bind it with
  `useShortcut(SHORTCUTS.x, …)` where its action lives, pass the same entry as a palette action's `shortcut`, and
  print it with `<ShortcutKeys>` or `useShortcutLabel`; never type a key letter or `⇧` twice.
- **A surface that fetches shows its loading and refetch states** per [client-data-states](client-data-states.md).
- **A control that fires a mutation passes `loading`** per [client-loading-states](client-loading-states.md).
- Responsive layout decisions come from `useIsDesktop`: from 62em the side panels sit around the raised sheet, below it they are a drawer and a sheet.
  Up to 1180px the right panel floats over the sheet (`rightFloats` in `useShellPanels`) and stays closed until it is asked for; Escape closes it through `useEscape`, which leaves an Escape to an open popup.
- **The shell's header belongs to the sheet.** `AppHeader` holds the page's title and the toggles, `MobileHeader` is the small layout's. A page puts its own title there through
  `useHeaderSlotStore`, as `PageTitle` does.
- **The Inspector is closed until someone opens it or a Run starts.** Beside a new chat it has its own transient flag (`newChatPanelOpen` in `usePanelStore`), and
  `keepNewChatPanel` carries that over as the first Message makes it a Session, so the panel never opens by itself.
- **Nothing pops in.** The side panels slide through `Collapsible` (`LeftPanel`, `RightPanel`), their content at full width throughout. Anything new that appears
  or leaves on its own moves or fades with CSS, which the motion rules in `globals.css` cover; script-driven motion asks `prefersReducedMotion` (`modules/chat/utils/scroll/`).
- **Settings reads its sections' data as it opens** (`useSettingsPreload`); a section that fetches joins it, so its first visit shows no loading state.
- **All static text must live in `resources.ts`.** If it is a string shown in the UI — button labels, placeholders, error messages, hints, empty states, tooltips — it goes in `resources.ts`. Never hardcode UI strings inline in components or utilities. The exception is the decorative Waiting phrases, which live in `src/waitingPhrases.ts` so the list doesn't bloat `resources.ts`.
