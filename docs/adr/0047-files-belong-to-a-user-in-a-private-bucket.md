# ADR-0047: Files belong to a User, live in a private bucket, and reach a Model whole or not at all

- **Status:** Proposed
- **Date:** 2027-01-02
- **Deciders:** @itsDaiton
- **Related:** extends [ADR-0022](./0022-supabase-storage-for-profile-images.md) (Supabase Storage, written by the server only); amends
  [ADR-0028](./0028-account-deletion-pending-deletion-and-purge.md) (nothing a User sent is erased before the Purge) and
  [ADR-0027](./0027-admin-role-two-factor-full-read-and-audit-log.md) (what an Admin's read covers); builds on
  [ADR-0009](./0009-nebula-chat-redis-lib.md) (the Direct reply cache)

## Context

A Message is text of at most 2,000 tokens, so a User cannot ask about a document or a picture, in a Direct reply or in a Run. The only
stored upload is the Profile image, in a public bucket. Files are private and far larger than text: a PDF page costs roughly 3,000 to
4,500 tokens, while a Run has a budget of 60,000 and the Spend allowance defaults to $1 a month. Providers also differ. Both read images and PDFs,
but Anthropic takes no Office files, and OpenAI reads only their text, and only the first 1,000 rows of a sheet.

## Decision

1. **A File belongs to a User, not to a Session.** Messages link to Files, so one File can be used in many Sessions without another upload.
2. **Deleting a File erases it everywhere, at once.** Its bytes and its name go; the Messages stay and show that a File was removed. This is the
   one piece of sent content a User can erase without deleting their account.
3. **Files live in a private bucket** of the same Supabase project as Profile images. The server and the worker reach it with the secret key;
   a browser only ever reads a File through the server. The Purge, which runs in the worker, erases a User's objects before their row.
4. **Verified Registered users only,** with 5 MB a File, 50 MB a User, and 5 Files and about 100,000 tokens a Message.
5. **Over a limit is refused, never cut.** Tokens are estimated at upload, so the refusal comes before anything is sent.
6. **Images and PDFs go to the Model as they are. Office files are converted to text by us, once, at upload,** so that every Model sees the same.
7. **A reply sees the Files of its history, newest first,** up to 100,000 tokens and 25 MB. Older ones are marked as no longer in view. One pure
   rule in `@nebula-chat/contracts` decides, for the worker and the client alike.
8. **In a Run, one Delegate Agent reads Files: the `reader`.** The Orchestrator knows their names, types and sizes and asks it questions. Such Runs
   have a larger Run budget, set from measurements.
9. **An Admin opens a File only from a Session they are reading,** and each open is audited.
10. **Mock work and end-to-end tests use Supabase's own storage service in a container,** replaced at its address like the providers in
    [ADR-0046](./0046-mock-sessions-and-containerised-end-to-end-tests.md). A mock scenario answers with the Files that reached the Model.

## Considered options

- **Files that belong to a Session.** Simpler to delete with it. Rejected: Sessions are only archived, so Files would never be freed, and the same
  document would be uploaded for each Session.
- **The providers' own file stores.** Bytes would be sent once. Rejected: two stores to keep in step and to erase from, and User content would
  rest with a provider.
- **Signed links from the bucket to the browser.** Less traffic through the server. Rejected: such a link works for anyone who has it until it expires.
- **Sending Office files to the provider.** Rejected: one provider refuses them and the other shortens long sheets without a word.
- **Retrieval over chunks of a File.** The way to handle long documents. Rejected for now: it needs an index and embeddings, and the limits keep every File small
  enough to send whole.
- **Giving Files to the Orchestrator.** Rejected: it would pay for them again on each turn.
- **A second File store of our own for tests and local work.** Kept for unit tests. Rejected for the running app: the server and worker are separate processes,
  and it would skip the code that talks to Supabase.
- **Cutting a long document to fit.** Rejected: the answer would look complete and not be.

## Consequences

- The worker holds a storage key for the first time, which widens what a leak of its environment exposes.
- The free Supabase plan's 1 GB covers 20 Users at their full 50 MB.
- Charts and pictures inside Office files are lost.
- Each call sends the bytes again, so both the worker's memory and the input cost grow with Files. The 25 MB bound answers the first; prompt
  caching, turned on for Anthropic, answers the second.
- The Direct reply cache key has to include the Files, or the same question about another image would replay the wrong answer.
- Token counts are estimates. They are kept on the high side, so some Files that would just fit are refused.
