# Application Atlas change boundaries

- Keep each change within the area the user asks to edit. For a style or motion request, edit presentation, decorative markup, and animation code only. Leave planner logic, source data, privacy, and deployment configuration alone unless the user also asks to change them.
- Preserve the working roadmap and filters, browser-saved progress and school edits, achievements, official source links, and RFEG handicap display and update path. Keep existing content, section anchors, storage keys, and data formats stable for visual changes.
- Build on existing visual features. Preserve the Three.js orbital scene and its static fallback, pointer-responsive artwork, progress meter animations, color pulse, and responsive layout unless the requested change specifically replaces one.
- Keep motion decorative. Text and controls should stay readable and usable while scrolling. Respect reduced motion and keep decorative layers out of keyboard and pointer interaction.
- Review the diff for unrelated edits. Before a visual release, check desktop, mobile, reduced motion, and at least one affected workflow. Use the existing deployment and publish only the built public assets.

# Locked features (hard rule)

Features the owner has approved are **locked** and must never be changed by an AI agent. `governance/locks.json` stores a hash of each lock, `scripts/check-locks.mjs` verifies it, and it runs on every commit (`.githooks/pre-commit`) and every `npm run build`. A changed lock fails both, so Cloudflare will not deploy it. `node scripts/check-locks.mjs --list` shows the locks.

Locked now: `planner-core`, `parallax-motion` and `polish-effects` (marked regions of `app.js`), `design-system` (marked region of `style.css`), `data` (`data.js`), `orbital-scene` (`scene.js`), `deployment` (`wrangler.jsonc`, `.github/workflows/pages.yml`, `scripts/build.mjs`), `data-refresh` (`scripts/check-sources.cjs`, `scripts/update-handicap.cjs`) and `governance-tooling` (this file, the checker, the git hook and `.claude/settings.json`).

Rules for agents:
- Never edit, reformat, rename, move or delete anything inside a locked file or between `@lock:` and `@endlock:` markers, even for a small fix, a refactor or "while you are there" cleanup.
- Add new features after the locked regions: new functions at the end of `app.js`, new rules below the `design-system` end marker in `style.css`, or new files. New styles must not restyle selectors that belong to a locked feature, and new code must not monkey-patch locked functions.
- If a request needs a change inside a locked region, stop. Tell the owner which lock blocks it and why, and wait. Do not work around it.
- Never run `check-locks.mjs --update` or `--add`, never edit `governance/` or the checker, never bypass the hook (`--no-verify`), never force-push, and never change `core.hooksPath` or the lock markers. Only the owner re-approves a lock, after reviewing the change.
- When the owner says a new feature is good and should be locked, add `@lock:name` / `@endlock:name` markers around it if it is a region, then tell the owner to run `node scripts/check-locks.mjs --add <name> (--block <file> | --files a,b) --desc "..."`.
