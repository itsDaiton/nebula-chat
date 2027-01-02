---
name: refresh-media
description: Use when a change alters the icon or logo, or anything visible in the README screenshots (media/), to redraw or retake them.
---

# Refresh the icon and the README screenshots

Run both scripts from the repo root. They need Playwright with Chromium: cloud sessions have it; elsewhere install it globally with npm and set `NODE_PATH` to `npm root -g`.

## Screenshots

`media/run-dark.png` and `media/run-light.png` show one finished Run in the real app, on sample data.

1. Start the app as the `run-app` skill describes. A dummy `OPENAI_API_KEY` is enough: nothing is sent to a model.
2. Run `node .claude/skills/refresh-media/scripts/screenshots.mjs`. It replaces the demo User (`ada@example.com`) and its Run in the local database, then writes both files. It refuses a database that is not on localhost.
3. Look at both images. If a payload shape changed, the Run shows an error or missing Steps: fix the sample data in the script, never the picture.
4. Commit both together. Skip the commit when only the dates differ.

If the README's alt text no longer describes the picture, update it too.

## Icon

`apps/client/public/icon.svg` is the source. After changing it:

1. Run `node .claude/skills/refresh-media/scripts/icon.mjs`. It renders `apps/client/public/icon.png` (favicon fallback, home screen) and the email logo in `libs/auth/src/email/logo.ts`.
2. Redraw `NebulaLogo` (`apps/client/src/shared/components/brand/NebulaLogo.tsx`) by hand: the same shape in `currentColor`, with slightly heavier arms so it reads at 20 px.
3. Update the Logo rule in `docs/design.md` and the icon's alt text in `README.md` if the shape changed.
4. Retake the screenshots: the logo is in them.

Look at the icon at 16, 20 and 40 px on light and dark before you commit.
