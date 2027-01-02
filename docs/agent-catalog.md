# Agent catalog

The Agents the worker may run today, from the JSON files in `apps/worker/src/agents/` ([how the catalogs
work](./catalogs.md)). Their versions and hashes are in those files, not repeated here. Each Agent's Model must
be in the [Model catalog](./model-catalog.md).

`pnpm catalog:stamp` writes the tables.

The Orchestrator also has `askUser`: one Clarifying question per call and per turn, asked again only after reading the answer.

In a Mock Session every Agent answers from a script in `apps/worker/src/mock/`, so a new Agent needs one too.

<!-- catalog:start -->

| Agent          | Kind     | Label                   | Model           | Prompt            | Tools                     | Effort | Temperature | Max output |
| -------------- | -------- | ----------------------- | --------------- | ----------------- | ------------------------- | ------ | ----------- | ---------- |
| `analyst`      | delegate | Analysing               | `gpt-6.1-terra` | `analyst.md`      | none                      | none   | 0.3         | default    |
| `critic`       | delegate | Reviewing               | `gpt-6.1-terra` | `critic.md`       | none                      | none   | 0.2         | default    |
| `language`     | agent    | Detecting the language  | `gpt-6-luna`    | `language.md`     | none                      | none   | 0           | default    |
| `orchestrator` | agent    | Planning the work       | `gpt-6.1-terra` | `orchestrator.md` | none                      | none   | 0.2         | default    |
| `output`       | agent    | Writing the answer      | `gpt-6.1-terra` | `output.md`       | none                      | none   | 0.7         | default    |
| `researcher`   | delegate | Researching             | `gpt-6.1-terra` | `researcher.md`   | `web_search`, `web_fetch` | none   | 0.2         | default    |
| `session`      | agent    | Summarising the Session | `gpt-6-luna`    | `session.md`      | none                      | none   | 0           | default    |

What the Orchestrator sees of each delegate:

- `analyst`: Works through a question or problem step by step and reports a reasoned conclusion. Give it everything it needs in the task.
- `critic`: Reviews a draft, plan or claim for errors, gaps and weak reasoning, and says how to fix them. Put the work to review in the task.
- `researcher`: Looks things up on the web and reports what current or external sources say, with their URLs. Use it for recent events, facts to check, or anything beyond general knowledge.

<!-- catalog:end -->
