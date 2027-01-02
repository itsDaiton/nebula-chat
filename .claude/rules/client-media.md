---
paths:
  - 'apps/client/public/icon.*'
  - 'apps/client/src/styles/globals.css'
  - 'apps/client/src/shared/components/brand/NebulaLogo.tsx'
  - 'apps/client/src/shared/components/layout/**'
  - 'apps/client/src/shared/utils/stars/galaxy.ts'
  - 'apps/client/src/modules/chat/components/**'
  - 'apps/client/src/modules/inspector/components/**'
  - 'apps/client/src/modules/runs/components/**'
  - 'apps/client/src/modules/sessions/components/**'
  - 'libs/auth/src/email/logo.ts'
  - 'media/**'
---

# Icon and README screenshots

The README shows the real app, so a design change is not done until its pictures match. The `refresh-media` skill has the steps and scripts.

- **Retake `media/`** in the same PR when a change is visible in it: the sidebar, header, transcript, Run card, composer,
  Inspector, colours, type or corners. Both themes together, never one. A change you can't see there needs no retake.
- **The icon has one source,** `apps/client/public/icon.svg`. `icon.png` and `libs/auth/src/email/logo.ts` are rendered from it, and `NebulaLogo` is
  its one-colour twin. Changing one changes all four, then the screenshots.
- **The icon is the new chat galaxy** (`stars/galaxy.ts`) reduced to four arms, in the `--star` and `--rose` colours. If either changes, say so in the PR and ask
  whether the icon should follow.
- **[docs/design.md](../../docs/design.md) follows the design:** a changed rule, token, size or corner is edited there in the same PR.
- If you can't run the app, say in the PR that the pictures are out of date. Never edit a screenshot or leave it silently stale.
