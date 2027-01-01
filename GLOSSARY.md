# Nebula Chat

An AI platform for Agents: a user gives a task in a Session, and it is answered by an orchestrated Run of specialised Agents, or directly by one Model.

## Language

**Session**:
A titled thread between a user and the assistant, holding its Messages and the Runs behind them. Not to be confused with an _auth session_ (Better Auth's sign-in session), which is always called that in full.
_Avoid_: Conversation, chat, thread, workflow.

**Archived Session**:
A Session its owner has put away: hidden from their Session list and kept unchanged until they restore it. Archiving is the only way a User removes a Session themselves; nothing a User does to a single Session erases it, though deleting a File takes it out of every Session. Admins still see archived Sessions, marked as such.
_Avoid_: Deleted session, hidden session.

**Message**:
One thing said in a Session, authored by a `role` of `user` (the input) or `assistant` (the answer text). An assistant Message produced by a Run links to it: the Message is what was said, the Run is how it was made. A Run's Clarifying question and the user Message that answers it link to the Run too.
_Avoid_: Turn.

**File**:
An image or document a verified Registered user has stored. It belongs to the User, not to a Session, so it can be used in any of their Sessions. Deleting one erases it everywhere; the Messages that used it stay and say that it was removed.
_Avoid_: Upload, document (a File can be an image), asset, Artifact.

**Attachment**:
A File's use in one Message. One File can be attached to many Messages. An Attachment is **in view** when the next reply's Model will be given it: the newest ones are, up to a fixed amount, and older ones no longer are.
_Avoid_: File (that is the thing stored, not its use), upload.

**Storage limit**:
The total size of the Files one User may keep. At the limit nothing more can be uploaded until they delete some.
_Avoid_: Quota, disk space.

**Model**:
The specific LLM (e.g. `gpt-6-luna`) a Session is bound to, used for its Direct replies. Set per-Session, not per-message. Runs ignore it — every Agent's model is fixed by the application.
_Avoid_: Provider (a model belongs to a provider, but the domain concept users and code select is the model).

**Parameters**:
How a Session's Model is asked to answer: reasoning effort, temperature and max output. Effort is the only one the app lets a User set; the API takes all three. Kept on the Session beside its Model, sent with each Message and changeable at any time; a Model accepts only the Parameters it declares, and anything else is refused rather than ignored. A Parameter left unset takes the Model's own default. A Model call records the Parameters it was made with. Runs ignore a Session's Parameters: each Agent's are fixed by the application.
_Avoid_: Generation settings, model params, options, config; and confusion with a route's or a tool call's parameters.

**Retired model**:
A Model kept in the catalog that can no longer be chosen or called. Sessions bound to one stay readable, but nothing can be sent until their owner picks another Model. No Agent may use one.
_Avoid_: Deprecated model (the provider's word for a Model that still works), removed model.

**Premium model**:
A Model a Metered user may not use for Direct replies: the picker shows it but won't select it, and a send on it is refused. Every provider's default Model is open to Metered users. Runs are unaffected, since Agents' Models are fixed by the application.
_Avoid_: Registered-only model, paid model (nothing is charged for it), guest-restricted model (the line is Metered users, not only Guests).

**Favorite model**:
A Model a User has starred so the model picker lists it first. Kept per browser, never with the account, so it is not shared across devices and a Guest has them too. It does not change which Model a Session is bound to.
_Avoid_: Pinned model, bookmarked model, default model (a Favorite model is not the Model new Sessions start with).

**Streaming token**:
One incremental chunk of a model's completion, sent to the client in an SSE `token` event within moments of being generated; one event may carry several. Distinct from an LLM tokenizer token used for budgeting (see Token budget) — this is a transport-level unit.
_Avoid_: Chunk (reserve for describing SSE mechanics, not this domain concept).

**Live channel**:
The always-open, two-way connection between one open tab and Nebula, over which a User is told that their own things changed elsewhere (another tab, another device, or the worker). It never carries Streaming tokens.
_Avoid_: Socket, realtime connection, notifications (names one use, not the channel).

**Waiting phrase**:
A short decorative line shown while a Direct reply has been asked for and its first Streaming token has not arrived, chosen at random from a fixed list. It says nothing about what the Model is doing. A Run never shows one; its Steps are its progress.
_Avoid_: Thinking message (suggests model reasoning), loading message, status.

**Token budget**:
The tiktoken-counted limits enforced before and during a completion: max prompt tokens, max completion tokens, and max context window (prompt + recent history + completion combined). Exceeding it fails the request with a typed error rather than silently truncating.
_Avoid_: Context window used alone to mean the whole budget — it's one part of it.

**Cache entry**:
A previously captured stream of Streaming tokens for a Direct reply, replayed into a repeat Direct reply's stream instead of calling the LLM again. Runs are never cached.
_Avoid_: Cached response.

**Model call**:
One invocation of an LLM, recorded once it ends with its Model, token counts, estimated cost and outcome. A Direct reply makes one; a Run makes one per Step that calls a model (tool Steps make none). A replayed Cache entry counts as a Model call at zero cost. The unit that usage and spend are measured in.
_Avoid_: Request, completion, generation.

**Model usage**:
The admin analytics page (`/admin/usage`): Prompts, Tokens and Est. spend per Model, and the Runs view, over a chosen range and audience. Its figures count user Messages and Model calls, so a Run counts once in Prompts and its Steps count in Tokens and Est. spend under the Model each used.
_Avoid_: Usage dashboard, billing, cost report.

**Runs view**:
The tab of Model usage that shows how Runs behave: Runs per day by outcome, the cost, tokens, Steps, Model calls and duration of a typical Run, and the Agents ranked by cost. Analytics only; distinct from the Runs page, which lists individual Runs.
_Avoid_: Runs page (that lists single Runs), Run analytics.

**Own key**:
An API key for an LLM provider that a verified Registered user supplies for themselves, at most one per provider. Their Model calls on that provider use it instead of the Operator key and are paid for by them, and a stored Own key that fails fails the reply and never falls back to the Operator key. It is usable only once a validation job has passed it, and only the worker can read it.
_Avoid_: BYOK (conversation shorthand only), personal key, user key, API token.

**Operator key**:
The API key for an LLM provider that the deployment itself holds. Every Model call uses it unless its User has an Own key for that Model's provider, and whoever runs the deployment pays for the calls made with it.
_Avoid_: Shared key, server key, system key.

**User**:
Anyone who owns Sessions. Every Session has exactly one owner — `userId` is non-null. A User is either a **Guest** or a **Registered user**.
_Avoid_: Account (an Account is an auth-provider link belonging to a User, not the User themselves).

**Guest**:
An anonymous User, auto-created on first use without any credentials, allowed a bounded number of messages (the **message allowance**) before registration is required to continue. Becomes a Registered user by **claiming** their Sessions on sign-up or sign-in. A Guest with no activity for 30 days is Purged, since without credentials nobody can reach their Sessions again.
_Avoid_: Anonymous user (that names a state; the Guest is the actor), visitor.

**Registered user**:
A User who has authenticated with a credential: email/password, or a Google or GitHub account (social sign-in). Not subject to the message allowance. An email/password user's email starts **unverified** until they follow the emailed verification link, and until then they keep the Guest message allowance; an email the social provider has verified arrives verified.
_Avoid_: Member, authenticated user.

**Metered user**:
A User currently subject to the Message allowance: a Guest, or a Registered user whose email is still unverified. Stops being metered once they are a verified Registered user. Being metered says nothing about having hit the allowance — a Metered user with messages left can still send.
_Avoid_: Capped user (that is a Metered user who has spent the allowance), limited user.

**Message allowance**:
The maximum number of `user`-authored messages a Metered user may send before they must register (Guest) or verify their email (unverified Registered user). Counted per User across all their Sessions. Each regeneration counts like a message; assistant messages do not count. A Metered user can see how much is left; at zero they cannot send until they register or verify. Lifted once verified.
_Avoid_: Quota, rate limit (rate limiting is auth-endpoint abuse throttling — a separate concern).

**Spend allowance**:
The amount of Operator-key spend a verified Registered user may incur per UTC month, measured as the estimated cost of their Model calls from the ledger. At the budget the next send is refused until the month resets; a Run in flight finishes, and a Message answering a waiting Run is never refused. One amount for every verified User; Admins are exempt. Metered users have the Message allowance instead.
_Avoid_: Quota, budget (as the domain term), and confusion with the **Message allowance**, which covers Metered users only.

**Claim**:
Reassigning a Guest's Sessions to a Registered account at the moment they sign up or sign in, so that authenticating upgrades the Guest in place rather than resetting their history.
_Avoid_: Merge, migrate.

**Password change**:
A signed-in Registered user replacing their password by proving the current one. Signs out every other auth session of theirs; the one they changed it from stays signed in. The new password must differ from the current one.
_Avoid_: Password update, password reset (that is the signed-out flow).

**Password reset**:
A User who has forgotten their password setting a new one through an emailed link, without being signed in. Proves ownership of the email, so it also verifies it, and signs out every auth session.
_Avoid_: Password recovery, password change (that is the signed-in flow).

**Sign out everywhere**:
A Registered user ending every auth session of theirs at once, the one they are using included; that device then carries on as a fresh Guest. Devices holding a still-valid auth cookie cache may stay signed in for up to five minutes.
_Avoid_: Log out of all devices (UI-copy only), revoke sessions.

**Account deletion**:
A Registered user asking to remove their User. Confirmed with their password, or, for a User without one, a sign-in less than a day old. Puts the User into Pending deletion at once and signs out every auth session of theirs; the device carries on as a fresh Guest.
_Avoid_: Account closure, deactivation, archiving (Archived is reserved for Sessions).

**Pending deletion**:
The 30 days between Account deletion and the Purge. The User is hidden and cannot act, but signing back in offers to restore them in full, and an Admin can restore them too. Their email stays taken, so signing up with it again points them to signing in instead.
_Avoid_: Archived account, soft-deleted, deactivated.

**Purge**:
The irreversible end of Pending deletion: the User's Sessions, Messages and Files are erased and their Model calls are kept only without anything that identifies them, so past usage totals don't change.
_Avoid_: Hard delete, wipe, cleanup.

**Ban**:
An Admin barring a User from signing in, permanently or until a set time, with a reason the User is shown. Ends every auth session of theirs; their Sessions are kept. The same device can still carry on as a fresh Guest, held back by the Message allowance.
_Avoid_: Block, suspension, lock.

**Avatar**:
The visual that stands for a User in the interface. For a Registered user it is their Profile image if they have one, otherwise their initials; a Guest's is always a generic anonymous one.
_Avoid_: Icon, profile picture (that is the Profile image, one possible content of an Avatar).

**Profile image**:
The picture a Registered user is represented by, either one they uploaded or one their social provider supplied; an upload replaces a provider-supplied one. Guests have none.
_Avoid_: Profile picture, photo, avatar (the Avatar falls back to initials when there is no Profile image).

**Admin**:
A verified Registered user who also holds the admin role: sees and acts on every User, Session and Run through the admin dashboard, including reading Message content. Must sign in with two-factor authentication to act as one. Still a User, and still chats like any other. A Guest or an unverified user can never be an Admin.
_Avoid_: Operator (an Operator holds the operator token and is not a User), superuser, moderator.

**Audit log**:
The permanent, append-only record of every Admin action (changing a role, banning, archiving), every time an Admin reads a User's Sessions or Runs or opens a File, and every Admin an Operator grants or revokes.
_Avoid_: Activity log, history.

**Operator**:
Someone running a deployment rather than using it: holds the operator token and can grant and revoke Admins. Not a User — an Operator owns no Sessions, and no Guest or Registered user can act as one.
_Avoid_: Admin (an Admin is a User with elevated rights; operating is not a kind of User).

**Access level**:
Who may reach an API route, named by the actor: public (anyone, signed in or not), User (a Guest or a Registered user), Registered user, Admin, or Operator. Every route has exactly one; a User asking for another User's Session, Message or Run is told it does not exist.
_Avoid_: Permission, role (a role is what makes a Registered user an Admin), auth level, guest route.

**CLI profile**:
A named deployment the `nebula` CLI talks to (for example `local` or `prod`): just a server URL, one of them the default. Holds no credentials; a CLI login is kept apart, keyed by the server URL.
_Avoid_: Profile on its own (reads as a User's profile or Profile image), environment, context.

### Orchestration

**Direct reply**:
An assistant Message produced by a single model call on the Session's Model, streamed straight back — no Agents, no Steps. The only Reply mode available to Guests.

**Reply mode**:
How every assistant Message in a Session is produced: by Direct reply or by Run. Chosen with the Session's first Message and fixed for the Session's life; a Session holding any Run counts as a Run Session.
_Avoid_: Deep mode, chat mode, per-message mode.
_Avoid_: Plain chat, completion, simple mode.

**Mock Session**:
A Session whose replies come from scripted scenarios instead of an LLM, so they cost nothing. Chosen when the Session starts and fixed for its life, in either Reply mode. Its Model calls are recorded and marked as mock, and left out of Model usage.
_Avoid_: Mock mode (the setting that allows one), test chat, demo chat, sandbox.

**Run**:
One orchestrated response to one user Message in a Session whose Reply mode is Run (only a Registered user's can be): the
durable record of every Step taken to produce the assistant's answer. Proceeds in three phases —
Intake, the Orchestrator's loop, then the Output Agent — and may pause, `waiting` on the answer
to a Clarifying question, as many times as it asks one. Ends `completed`, `partial` (a limit forced an early answer, a
non-essential Step failed, or a Clarifying question went unanswered), `failed`, or `cancelled`.
Started from a Session and inspectable on its own.
_Avoid_: Workflow, task, job, execution, deep mode (that's a UI label, not the concept).

**Agent**:
A named, predefined role — a fixed pairing of model, system prompt, allowed tools and parameters (e.g. `researcher`, `critic`). Agents are defined by the application, never invented at run time.
_Avoid_: Worker (that is the app), bot, persona.

**Agent catalog**:
The checked-in set of Agent definitions in the worker, one JSON file per Agent, validated when the worker loads and stamped with a `version` and a `hash` of the definition and its prompt. Distinct from the model catalog in `@nebula-chat/contracts`, which lists the Models an Agent may use.
_Avoid_: Agent registry, agent config.

**Intake Agent**:
One of a fixed set of cheap Agents that run in parallel on every Run's input before the Orchestrator starts (e.g. language detection and translation, Session summary). Each returns structured output.
_Avoid_: Preprocessor, first prompts.

**Brief**:
The structured merge of all Intake Agents' outputs — the Orchestrator's starting input.
_Avoid_: Context, aggregated output, concatenation.

**Orchestrator**:
The Agent that directs a Run: working from the Brief, it decides which other Agents to delegate to, turn by turn, until it hands its findings to the Output Agent. The only Agent allowed to delegate or to ask a Clarifying question; it calls no tools itself.
_Avoid_: Planner, main model, router.

**Delegate Agent**:
An Agent the Orchestrator hands one self-contained task to, as one of its tools (e.g. `analyst`, `critic`, `researcher`). It sees only that task, never the Brief or the conversation (the `reader` is also given the Files it is asked about), and can never delegate in turn. Only a Delegate Agent is granted tools, which it calls in its own capped loop. One that fails or times out is reported back to the Orchestrator, and the Run ends `partial`.
_Avoid_: Sub-agent, worker, helper, tool (it is exposed as one, but it is an Agent).

**Findings**:
What the Orchestrator hands the Output Agent: its own reply when it hands off, or, when a limit forces the handoff, its Delegate Agents' results so far, marked partial.
_Avoid_: Plan, summary, draft answer.

**Clarifying question**:
A question an Orchestrator puts to the user during a Run, asked as an assistant Message; the user's next Message in that Session is the answer. A Run may ask any number, one at a time, each only after the previous one is answered. Left unanswered, the Run carries on without it, asks no more, and ends `partial`; it is cancelled instead if its Session is Archived or its owner can no longer act.
_Avoid_: Interrupt, pause, follow-up question, prompt.

**Output Agent**:
The Agent that writes the user-facing answer of a Run from the Brief and the Orchestrator's findings — deciding language, tone and form.
_Avoid_: Synthesizer, final prompt.

**Step**:
One unit of work inside a Run — a single Agent execution or a single tool call — with a status and a result.
_Avoid_: Task, job, subtask.

**Run budget**:
The maximum total tokens a Run may spend across all its Steps. Nearing it forces the Orchestrator to hand off to the Output Agent, and the Run ends `partial` rather than failing.
_Avoid_: Token budget (that is the per-call limit), cost limit, quota.
