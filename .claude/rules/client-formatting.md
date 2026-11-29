---
paths:
  - 'apps/client/src/**/*.tsx'
  - 'apps/client/src/**/utils/**'
  - 'apps/client/src/resources.ts'
---

# Formatting

Every date, day, number, token count, amount, percent, duration and plural goes through
`shared/utils/format/`, on one locale (`en-GB`). A formatter that exists is reused, never copied into a module.

- **Dates** (`date.ts`): `formatDay` (`12 Mar`), `formatDate`, `formatDateTime`, `formatTimestamp` run in the
  viewer's time zone. `formatUtcDay` and `formatUtcDate` read a `YYYY-MM-DD` key or a timestamp as its UTC day, the
  way the server buckets days, resets allowances and ends bans. Months are three letters (`Sep`, not `Sept`).
- **Numbers**: `formatCount`, `formatTokens` (full count) and `formatCompactTokens` (`128K`, `1.2M`, `1M`),
  `formatUsd`, `formatPercent` (takes a ratio, 0 to 1), `formatDuration` (`2m 13s`), `formatClock` (`m:ss`),
  `formatWait` and `formatWaitWords`, `formatShortId`. A value that is absent prints `DASH` through `orDash`.
- **Plurals**: `plural(n, one, other)`; the count is formatted by the caller.
- **`resources.ts` takes formatted strings** (`tokens: (count: string) => ...`); it never formats a number itself.
- **Relative times** (`relativeTime.ts`, its unit strings in `resources.ts`) take `now` from `useNow()`, never `Date.now()` in render, so the text keeps moving.
- **Day keys** (`shared/utils/dayKey.ts`): a `YYYY-MM-DD` key, today, a calendar cell's day and the API's day bounds come from one place, in UTC; a form that checks a date and the picker that offers it share the helper.
- ESLint bans `Intl.*Format`, `toLocale*` and `toFixed` outside `shared/utils/format/` and tests.
- A new output shape (another date layout, another unit) is a new function in that folder with a test, added in the
  same change as its first caller.
