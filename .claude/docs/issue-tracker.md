# Issue tracker

GitHub Issues, through `gh`. "Publish to the issue tracker" means create an issue; "fetch the ticket" means read it with its comments.
`validate-ticket` and `pr-title` check titles and sections, so what follows is what they cannot see. A report filed through the bug or
feature form is not a ticket yet: triage it, then rewrite it as one or link a ticket to it.

- **Issue `#329` is ticket `NEB-329`.** Create the issue, then retitle it `type(scope): NEB-<n> summary`; the PR reuses that title.
- **Labels:** `app:<name>` or `lib:<name>` for what it touches, `enhancement` or `bug`, and one triage label: `needs-triage`, `needs-info`,
  `ready-for-agent`, `ready-for-human` or `wontfix`. Tracking issues are `epic` or `backlog`.
- **Blockers live in GitHub's dependency graph,** and in the ticket's `Depends on` list for people. Keep both. A ticket is free to start when
  `issue_dependencies_summary.blocked_by` is `0`. The API takes the blocker's database id, and an issue number silently links the wrong
  record:

  ```bash
  id=$(gh api repos/{owner}/{repo}/issues/<blocker> --jq .id)
  gh api -X POST repos/{owner}/{repo}/issues/<child>/dependencies/blocked_by -F issue_id=$id
  ```

- **`closes`, `fixes` or `resolves` before `#NN` closes the issue even inside "do not close #NN".** Write "issue 323" instead.
- **Comment first, then close.** On an issue that is already closed, `gh issue close --comment` drops the comment and still exits 0.
- **PRs as a request surface: no.** `/triage` reads this flag.

## Ticket anatomy

A ticket is read cold. Fill [`.github/ISSUE_TEMPLATE/ticket.md`](../../.github/ISSUE_TEMPLATE/ticket.md) for someone with no other context: what is true today,
what it costs, the files and patterns involved, the seams to test. Present tense, unchecked criteria, no code and no line numbers.

## Wayfinding

The map is an issue labelled `wayfinder:map` with Notes, Decisions so far and Fog; its tickets are sub-issues labelled
`wayfinder:research`, `wayfinder:prototype`, `wayfinder:grilling` or `wayfinder:task`. The frontier is the map's open sub-issues with no open blocker and no assignee, in
map order. Claim one by assigning it to yourself first; resolve it with the answer as a comment, close it, and add a line with a link to
the map's Decisions so far.
