# Model catalog

The Models the platform may run today, from `libs/contracts/src/models/catalog.json` ([how the catalogs
work](./catalogs.md)). The Agents that use them are in the [Agent catalog](./agent-catalog.md).

`pnpm catalog:stamp` writes the table; the text above it is by hand.

Prices are USD per million tokens. `Tokenizer` is the tiktoken encoding the worker counts a Model's tokens by (cl100k is an approximation for
Anthropic, which publishes none). Default Model per provider: openai `gpt-6-luna`, anthropic
`claude-haiku-5-5`. Context window is the usable one, below the provider's higher-price long-context threshold; Claude Haiku 5.5's max output is capped at 64,000 to fit its 100,000 window.

`Effort`, `Temperature` and `Max output` are the Parameters each Model declares, from its provider's docs
([ADR-0041](./adr/0041-models-declare-their-parameters.md)). A value outside them is refused, never dropped.

- **Effort** lists the levels the Model takes on Nebula's scale (`none`, `minimal`, `low`, `medium`, `high`, `xhigh`,
  `max`), with its default in bold. `none` is listed only where reasoning can be turned off; `–` is a Model without
  reasoning. Claude Sonnet 4.6 thinks only when asked to, so it has no separate `none`; its temperature
  range holds only while thinking stays off.
- **Temperature** is the range the Model takes, and the effort it needs if it takes one only there. `fixed` takes none.
- **Max output** is the most a reply may be, and the default. A Metered user's effort is capped at `medium`: an unset
  effort resolves to the cap, an explicit higher one is refused.

Claude Opus 5.6 needs 30-day data retention, so an Own key from a zero-data-retention organization is usually
refused with a 400; Claude Opus 5.5 stays available for those.

A Model marked `retired` stays listed so old Sessions and Model calls keep its label and prices, but it can no longer be
chosen or called: a send naming one answers 410 `ModelRetired`, and neither a provider default nor an Agent may use one.

A Model marked `premium` is closed to Metered users (a Guest or an unverified Registered user) for Direct replies: a send on
one answers 403 `ModelNotAllowed`, and the picker greys it out. Runs are unaffected, and no provider default may be Premium.

<!-- catalog:start -->

| Model             | Id                           | Provider  | Context window | Max output | Effort                                  | Temperature   | Tokenizer | Input  | Cached input | Output | Retired | Premium |
| ----------------- | ---------------------------- | --------- | -------------- | ---------- | --------------------------------------- | ------------- | --------- | ------ | ------------ | ------ | ------- | ------- |
| GPT-4o            | `gpt-4o`                     | openai    | 128,000        | 16,384     | –                                       | 0–2           | o200k     | $2.50  | $1.25        | $10.00 |         |         |
| GPT-4o mini       | `gpt-4o-mini`                | openai    | 128,000        | 16,384     | –                                       | 0–2           | o200k     | $0.15  | $0.075       | $0.60  |         |         |
| GPT-4 Turbo       | `gpt-4-turbo`                | openai    | 128,000        | 4,096      | –                                       | 0–2           | cl100k    | $10.00 | $10.00       | $30.00 | yes     |         |
| GPT-4.1           | `gpt-4.1`                    | openai    | 1,047,576      | 32,768     | –                                       | 0–2           | o200k     | $2.00  | $0.50        | $8.00  |         |         |
| GPT-4.1 mini      | `gpt-4.1-mini`               | openai    | 1,047,576      | 32,768     | –                                       | 0–2           | o200k     | $0.40  | $0.10        | $1.60  |         |         |
| GPT-5             | `gpt-5`                      | openai    | 400,000        | 128,000    | minimal, low, **medium**, high          | fixed         | o200k     | $1.25  | $0.125       | $10.00 | yes     |         |
| GPT-5 mini        | `gpt-5-mini`                 | openai    | 400,000        | 128,000    | minimal, low, **medium**, high          | fixed         | o200k     | $0.25  | $0.025       | $2.00  | yes     |         |
| GPT-5.6 Luna      | `gpt-5.6-luna`               | openai    | 1,050,000      | 128,000    | none, low, **medium**, high, xhigh, max | fixed         | o200k     | $0.20  | $0.02        | $1.20  |         |         |
| Claude 3.5 Sonnet | `claude-3-5-sonnet-20241022` | anthropic | 200,000        | 8,192      | –                                       | 0–1           | cl100k    | $3.00  | $0.30        | $15.00 | yes     |         |
| Claude 3.5 Haiku  | `claude-3-5-haiku-20241022`  | anthropic | 200,000        | 8,192      | –                                       | 0–1           | cl100k    | $0.80  | $0.08        | $4.00  | yes     |         |
| Claude 3 Opus     | `claude-3-opus-20240229`     | anthropic | 200,000        | 4,096      | –                                       | 0–1           | cl100k    | $15.00 | $1.50        | $75.00 | yes     |         |
| GPT-6.3 Astra     | `gpt-6.3-astra`              | openai    | 272,000        | 128,000    | low, **medium**, high, xhigh, max       | fixed         | o200k     | $8.00  | $0.40        | $40.00 |         |         |
| GPT-6.2 Sol       | `gpt-6.2-sol`                | openai    | 272,000        | 128,000    | low, **medium**, high, xhigh, max       | fixed         | o200k     | $2.00  | $0.10        | $10.00 |         |         |
| GPT-6.1 Terra     | `gpt-6.1-terra`              | openai    | 272,000        | 128,000    | none, low, **medium**, high, xhigh, max | 0–2 at `none` | o200k     | $1.00  | $0.05        | $5.00  |         |         |
| GPT-6 Luna        | `gpt-6-luna`                 | openai    | 272,000        | 128,000    | none, low, **medium**, high, xhigh, max | 0–2 at `none` | o200k     | $0.10  | $0.01        | $0.50  |         |         |
| GPT-5.6 Sol       | `gpt-5.6-sol`                | openai    | 272,000        | 128,000    | none, low, **medium**, high, xhigh, max | fixed         | o200k     | $5.00  | $0.50        | $30.00 |         |         |
| GPT-5.6 Terra     | `gpt-5.6-terra`              | openai    | 272,000        | 128,000    | none, low, **medium**, high, xhigh, max | fixed         | o200k     | $2.00  | $0.20        | $12.00 |         |         |
| Claude Fable 5.2  | `claude-fable-5-2`           | anthropic | 1,000,000      | 128,000    | low, medium, **high**, xhigh, max       | fixed         | cl100k    | $8.00  | $0.20        | $40.00 |         | yes     |
| Claude Opus 5.6   | `claude-opus-5-6`            | anthropic | 1,000,000      | 128,000    | low, **medium**, high, xhigh, max       | fixed         | cl100k    | $4.00  | $0.20        | $20.00 |         |         |
| Claude Opus 5.5   | `claude-opus-5-5`            | anthropic | 1,000,000      | 128,000    | low, **medium**, high, xhigh, max       | fixed         | cl100k    | $4.00  | $0.20        | $20.00 |         |         |
| Claude Sonnet 5.6 | `claude-sonnet-5-6`          | anthropic | 1,000,000      | 128,000    | low, **medium**, high, xhigh, max       | fixed         | cl100k    | $2.00  | $0.10        | $10.00 |         |         |
| Claude Sonnet 5.5 | `claude-sonnet-5-5`          | anthropic | 1,000,000      | 128,000    | low, medium, **high**, xhigh, max       | fixed         | cl100k    | $2.00  | $0.10        | $10.00 |         |         |
| Claude Haiku 5.5  | `claude-haiku-5-5`           | anthropic | 100,000        | 64,000     | none, low, **medium**, high, xhigh, max | fixed         | cl100k    | $0.10  | $0.01        | $0.50  |         |         |
| Claude Sonnet 4.6 | `claude-sonnet-4-6`          | anthropic | 1,000,000      | 128,000    | low, medium, **high**, max              | 0–1           | cl100k    | $3.00  | $0.30        | $15.00 |         |         |
| Claude Haiku 4.5  | `claude-haiku-4-5`           | anthropic | 200,000        | 64,000     | –                                       | 0–1           | cl100k    | $1.00  | $0.10        | $5.00  |         |         |

<!-- catalog:end -->
