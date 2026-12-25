# Redesign visual reference

The agreed look of every client screen: **Quiet depth** (epic #1343), which evolves the first redesign
(#530). A ticket that names a screenshot here is implemented to match it. Until its ticket ships, a screen
still has the old look.

The screenshots live in a Claude artifact, not in the repo: the one titled **Nebula Redesign Mockups**.
It holds every PNG under `shots/`, the static HTML mock that renders them under `mock/`, and the
notes for agents. Copy and data are examples; the app's text lives in `apps/client/src/resources.ts`. Where a
ticket and a screenshot disagree, the ticket's acceptance criteria win and the screenshot gets updated.

The artifact is private to the repository owner's Claude account, so only Claude sessions signed in
as the owner can open it.

## Required steps for every UI ticket

Do these before the first UI edit. They are not optional, and the `require-redesign-shots` hook in
`.claude/settings.json` blocks `.tsx` and `.css` edits under `apps/client/src` until step 2 has run.

1. **Find the artifact.** Artifact tool, `action: "list"`; take the one titled "Nebula Redesign
   Mockups". Raise `limit` if it isn't in the first page.
2. **Fetch the screenshots.** Look up your ticket in [Screens](#screens) and fetch every file listed
   for it: Artifact tool, `action: "read"` on the artifact's URL with `paths: ["shots/<file>.png", …]`
   and its `-light` variant; every screen has both.
3. **Look at them.** Open each saved PNG with `Read`. Fetching without looking doesn't count.
4. **Take exact values from the mock.** Fetch `mock/styles.css`, `mock/quiet.css` and `mock/more.css` the same
   way and read the class for the element rather than measuring the PNG. They load in that order; the later wins.
5. **Prove it in the PR.** The PR body lists the `shots/` files you matched and carries a screenshot
   of your result for each, at the same viewport.

In a session without the Artifact tool, the `claude-artifacts` MCP server does the same: `list_artifacts`, then
`read_file` with the artifact's `slug` and `paths`. The hook counts either.

**If step 1 or 2 fails** (neither tool in this session, the list has no such artifact, a read
errors), stop and tell the user what failed. Don't build the UI from the ticket text alone and don't
work around the hook. A change with no visual surface (a hook, a store, types) may pass the hook by
the opt-out it prints, after saying so to the user.

To change the design itself, see [Regenerating](#regenerating), then update this README if a rule
changes and the tickets if a decision does.

## Design rules

These came out of the mockup review and apply to every screen.

- **One raised sheet.** Content sits on a single sheet over a quiet canvas, with no full-width header. The left
  panel holds the logo, search and account menu; the title and panel buttons sit in the sheet.
- **Lift by shade, not outline.** Menus, dialogs and cards use a lighter or darker fill and a soft shadow. Thin
  lines only split rows.
- **Logo.** Tabler's `galaxy` mark and the "nebula chat" wordmark, inlined as an SVG component.
- **No solid-white surfaces in dark mode.** The send button is the only element filled with the
  foreground colour; primary buttons use a raised neutral. Light mode keeps the near-black primary.
- **Status colours only for status.** Green, amber and red mark state. Provider logos and the teal and rose stars
  of the galaxy (new chat, 404) and nebula (sign-in) are the only other colours.
- **Readable text.** At least 4.5:1 contrast in both themes; disabled controls are exempt.
- **One type scale.** 11, 12, 13, 14, 16, 20 and 44 px, plus 32 px for the greeting on a phone and the CLI sign-in code. Geist for text and
  figures; Geist Mono only for code and content shown verbatim.
- **One corner scale.** 6 (small marks), 10 (controls and rows), 14 (cards inside a surface), 20 (sheet, dialogs,
  menus, composer) and fully round.
- **Hover and focus.** Hover is one step of shade. Keyboard focus is a 2 px foreground outline, offset 2 px.
- **Loading, empty, error.** Loading is grey blocks in the shape of the content. Empty and error share one centred
  layout: icon, title, one line, and an action when there is one.
- **Narrow windows.** Below 1180 px the right panel floats over the sheet. Tables hide their least important
  columns instead of being cut off.
- **Phones.** Buttons and rows are at least 44 px, and keyboard shortcuts are not shown.
- **"tokens", never "tok".** Write the full word in every label, tooltip and table.
- **Account in one place.** The left panel's footer is the account menu (Settings, Admin, sign
  out). Guests get Sign in and Sign up there.
- **Avatars are neutral.** Initials sit on a raised neutral circle until the User uploads an image.
- **Settings is a modal** over the app, with no route of its own (#552).
- **The Inspector shows one view per Reply mode**, without tabs (#833). Screenshots that still draw a
  "Session | Run" row are out of date on that point. Its Session view never shows the system prompt.

### Colour tokens

| Token | Light | Dark |
| --- | --- | --- |
| `--canvas` | `#ececec` | `#080808` |
| `--panel` | `#ffffff` | `#161616` |
| `--popover` | `#ffffff` | `#1f1f1f` |
| `--raised` | `#f4f4f4` | `#202020` |
| `--hover` | `#e0e0e0` | `#1c1c1c` |
| `--border` | `#ececec` | `#242424` |
| `--border-strong` | `#d8d8d8` | `#333333` |
| `--foreground` | `#0a0a0a` | `#f5f5f5` |
| `--muted-foreground` | `#595959` | `#a6a6a6` |
| `--faint` | `#5f5f5f` | `#969696` |
| `--success` | `#157038` | `#22c55e` |
| `--warning` | `#a14a06` | `#f59e0b` |
| `--destructive` | `#b51919` | `#f87171` |
| `--star` | `#0a8f7c` | `#4fd6c0` |
| `--rose` | `#c2386a` | `#ff8fb0` |

Primary buttons are filled with `--foreground` in light mode and `#3a3a3a` in dark mode.
A destructive button filled with colour uses `#d92626` with white text in both themes. Code comments are `#6b6b6b`
light and `#8f8f8f` dark; code strings are `#426e44` and `#a5c89a`.

## Screens

Every file has a `-light` version. A size in the name is the window it was drawn at; the rest are 1440×900, and
`m-*` are 390×844.

| `shots/` file | What it shows | Tickets |
| --- | --- | --- |
| `chat-empty.png` | New chat. The galaxy fills the space above the greeting and shrinks before it touches it. Four suggestions sit on soft fills. | #1346 |
| `guest.png` | Guest. The Run hint is one small line beside the button. | #1346 |
| `premium-model.png` | Model that needs an account. The picker opens over the galaxy; the locked Model still explains itself. | #1346 |
| `first-visit.png` | First visit. Before you have any Sessions, the left panel says so. | #1345 #1346 |
| `m-new.png` | New chat on a phone. The galaxy at phone size. | #1346 |
| `chat-thread.png` | Conversation. One raised sheet, with room above and below the disclaimer. | #1346 |
| `model-picker.png` | Model picker. Favorites first, then grouped by provider. A menu is lifted by shade and shadow, not an outline. | #1346 |
| `parameters.png` | Parameters. Reasoning effort is a slider that snaps to the levels the Model accepts, with one lock line for a Metered user. | #1288 #1289 |
| `retired-model.png` | Retired Model. The notice sits directly above the composer. | #1346 |
| `context-hover.png` | Context ring, on hover. Percent used, and tokens against the budget. | #1346 |
| `context-details.png` | Context ring, details. Tokens in context, Messages included and what is reserved for the reply. | #1346 |
| `palette.png` | Search. Opened from the left panel or with ⌘K. | #1346 |
| `archive.png` | Archive a Session. A small hint and a quiet message with Undo. | #1345 |
| `archived-session.png` | Archived Session. “Archived” sits by the title. One bar explains it and restores. | #1346 |
| `chat-collapsed.png` | Left panel closed. Its buttons move into the sheet, so nothing is lost. | #1345 |
| `title-rename.png` | Rename a Session. Select the title to edit it in place. | #1345 |
| `account-menu.png` | Account menu. Opens from your name at the bottom left. | #1345 |
| `chat-loading.png` | Loading a Session. Grey blocks in the shape of the conversation. | #1344 |
| `chat-error.png` | Session that won’t load. Every error uses this layout. | #1344 |
| `reply-stopped.png` | Reply stopped. What arrived is kept, with Retry below it. | #1346 |
| `allowance.png` | Monthly allowance used. Takes the place of the composer until sending resumes. | #1346 |
| `allowance-guest.png` | Guest message limit reached. The same bar, leading to sign-up. | #1346 |
| `run-streaming.png` | Run in progress. Status icons, the branch from orchestrator to Agents, and times on the right. | #1347 |
| `run-clarify.png` | Run asks a question. The Run card waits above the question. The time limit sits below it. | #1347 |
| `run-finished.png` | Finished Run. One Run card above the answer. In the Inspector, the selected Step opens in place. | #1347 |
| `run-failed.png` | Run failed. The reason sits inside the Run card. | #1347 |
| `run-cancelled.png` | Run cancelled. Finished Steps stay listed. | #1347 |
| `step-dialog.png` | Full Step input and output. Opened from a Step in the Inspector. | #1347 |
| `brief-dialog.png` | Full Brief. Opened from the Brief in the Inspector. | #1347 |
| `m-run.png` | Run on a phone. The same Step list in one column. | #1347 |
| `settings-account.png` | Account and data. Rows are split by thin lines instead of boxed cards. | #1349 |
| `settings-security.png` | Security. The two-factor setup runs in place. | #1349 |
| `settings-appearance.png` | Appearance. Every option the app has now. | #1349 |
| `settings-archived.png` | Archived Sessions. One plain list. | #1349 |
| `settings-profile.png` | Profile. Profile image and name. | #1349 |
| `settings-keys.png` | API keys. One saved key, and one being added. | #1349 |
| `settings-backup.png` | Backup codes. The last step of turning on two-factor authentication. | #1349 |
| `settings-delete.png` | Delete account. Asks for your password first. | #1349 |
| `m-settings.png` | Settings on a phone. Sections become a row you can swipe. | #1349 |
| `auth-signin.png` | Sign in. The galaxy’s stars gather into drifting clouds behind the card. | #1349 |
| `auth-states.png` | Other sign-in states. Two-factor code, pending deletion, banned and pending email. | #1349 |
| `device.png` | Approve a CLI sign-in. The code is the largest thing on the card. | #1349 |
| `auth-forgot.png` | Forgot password. On the nebula background. | #1349 |
| `auth-reset.png` | Choose a new password. Reached from the emailed link. | #1349 |
| `auth-outcomes.png` | Password and email results. The four results share one card. | #1349 |
| `not-found.png` | Page not found. The galaxy again, with one way out. | #1346 |
| `m-signin.png` | Sign in on a phone. The clouds stay behind the card. | #1349 |
| `admin-overview.png` | Overview. One large figure and chart, the other figures below it, then the latest Audit entries. | #1348 |
| `admin-usage.png` | Model usage. The chart carries its own labels, with a ranked list below it. | #1348 |
| `admin-users.png` | Users. Below 1400 px wide, the least needed columns hide instead of being cut off. | #1348 |
| `admin-ban.png` | Ban a User. A reason, and permanent or until a date. | #1348 |
| `admin-session.png` | Session transcript. Read-only, and looks the same as in chat. | #1348 |
| `admin-runs.png` | Runs. The detail panel uses the Inspector’s Step list. | #1348 |
| `admin-operations.png` | Operations. Worker, waiting and failed jobs are the large figures, with a breakdown under each. | #1348 |
| `admin-audit.png` | Audit log. The entry’s detail is readable fields, not raw JSON. | #1348 |
| `admin-sessions.png` | Sessions. Search by title, or filter by Model and Archived. | #1348 |
| `admin-usage-runs.png` | Model usage by Agent. How Runs ended each day, then what each Agent cost. | #1348 |
| `admin-loading.png` | Loading a table. Filters stay usable while rows load. | #1344 #1348 |
| `admin-empty.png` | No results. Says what to change. | #1344 #1348 |
| `admin-error.png` | Table that won’t load. The same layout as the chat error. | #1344 #1348 |
| `m-admin.png` | Overview on a phone. The large figure and chart first, then the rest in pairs. | #1348 |
| `m-users.png` | Users on a phone. The table becomes a list. | #1348 |
| `m-chat.png` | Conversation. Every button is at least 44 px. | #1345 #1346 |
| `m-drawer.png` | Left panel. Tall rows and no keyboard shortcuts. | #1345 |
| `m-sheet.png` | Inspector. A raised bottom sheet. | #1345 #1347 |
| `m-parameters.png` | Parameters. The effort slider in a bottom sheet. | #1288 #1289 |
| `states.png` | Interaction states. Hover is one step of shade. Keyboard focus is always the same ring. | #1344 |
| `chat-empty-1280x720.png` | New chat on a small laptop, 1280 × 720. The galaxy shrinks before anything overlaps. | #1346 |
| `admin-users-1024x768.png` | Users at 1024 × 768. The detail panel floats over the table, and Created and Sessions are hidden. | #1345 #1348 |
| `chat-empty-1920x1080.png` | New chat at 1920 × 1080. Centred instead of sinking to the bottom. | #1346 |
| `admin-overview-1920x1080.png` | Overview at 1920 × 1080. The chart uses the full width. | #1348 |

## Regenerating

1. Fetch every file under `mock/` from the artifact (`action: "list"`, `scope: "files"` names them)
   into one folder.
2. Edit the screen in `more.js`, `quiet.js` or `screens.js` (scripts and styles load in the order `index.html`
   lists, and the last definition of a screen wins). Open `index.html?s=<screen>&theme=light` in a browser to see a screen live.
3. Render with Playwright and Chromium: `node shoot.js . ../shots all 2` for every screen at 2x in both themes, or
   `node shoot.js . ../shots chat-thread 2` for one. Add a new screen to the list at the top of `shoot.js`.
4. Republish the artifact at the same URL with the changed `shots/` and `mock/` files.

## Retiring the gate

The `require-redesign-shots` hook stays until no open ticket names a `shots/` file: #1288, #1289
and the tickets of epic #1343. The PR that closes the last such ticket removes the hook script, its
two entries in `.claude/settings.json`, and its mentions in `CLAUDE.md`, `apps/client/AGENTS.md` and
this README.
