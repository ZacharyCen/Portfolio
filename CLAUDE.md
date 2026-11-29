# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm ci                    # install (three 0.187.0, esbuild 0.28.2)
npm run build             # node scripts/build.mjs -> dist/
python3 -m http.server 8765 --bind 127.0.0.1 --directory dist   # preview at http://127.0.0.1:8765/
node scripts/check-sources.cjs                                   # refresh source-status.json locally
node --env-file=.env scripts/update-handicap.cjs                 # refresh golf-handicap.json (needs RFEG_LICENCE in ignored .env, Node 22+)
```

There is no test suite, linter or dev server. Always rebuild before previewing: the browser loads `dist/`, not the source files.

## Architecture

Application Atlas is a no-framework static site: a Fall 2030 university application planner. All source files sit at the repo root, and `dist/` (git-ignored) is the only thing published.

- `scripts/build.mjs` copies a **fixed list** of files (`index.html`, `style.css`, `app.js`, `data.js`, `source-status.json`, `golf-handicap.json`) into `dist/` and bundles `scene.js` with esbuild into `dist/scene.bundle.js`. A new top-level asset or stylesheet must be added to that list or it will not ship.
- `data.js` defines the globals `sources` (official URLs), `milestones` (roadmap rows: `[id, date, category, title, description, sourceKey]`) and `seedSchools`. `app.js` loads as a plain script and reads these globals. Do not turn either into a module.
- `app.js` builds the planner UI with DOM calls (`node()` helper, `textContent`, no `innerHTML`). User state is one `localStorage` key, `application-atlas-v1`, holding `{completed, schools}`. It also polls `source-status.json` and `golf-handicap.json` with `fetch(..., {cache:'no-store'})`. `setupMotion()` writes CSS custom properties (`--orbit-x`, `--planet-lag`, `--pass-scroll`, `--field-x`, ...) that the CSS reads for parallax. `setupPolish()` adds the scroll progress bar, nav highlighting, panel spotlight and reveal-on-scroll.
- `scene.js` is the Three.js orbital scene drawn on `canvas.orbit-scene`. It skips itself under `prefers-reduced-motion` or when WebGL is unavailable, in which case the static inline SVG `.orbits` stays visible. The `has-webgl` class on `.hero` swaps between the two.
- `style.css` is cumulative: later blocks deliberately override earlier ones, so edit or append in the relevant block and check the cascade. Colors are literal hex values plus a few `:root` variables.
- `source-status.json` and `golf-handicap.json` are data snapshots written by the scripts in `scripts/` and committed by CI. A modified `golf-handicap.json` in `git status` is usually a refresh, not an edit you made.

## Deployment

Cloudflare (Workers Builds, Worker name `portfolio`, live at portfolio.zacharycenlol.workers.dev) is connected directly to the GitHub repo `ZacharyCen/Portfolio` (build command `npm run build`). `wrangler.jsonc` makes the deploy publish only `dist/`; without it Cloudflare uploads the whole repo root, which leaves out the bundled `scene.bundle.js` and exposes source files and rebuilds on every push to `main`. `.github/workflows/pages.yml` ("Refresh Application Atlas") no longer deploys. It runs on push, every Tuesday and on manual dispatch. Scheduled and manual runs refresh the source hashes and golf handicap (optional `RFEG_LICENCE` secret) and commit them as "Refresh application data", which triggers a Cloudflare rebuild, so pull before pushing. Do not push unless asked.

## Locked features

Approved features are locked. `governance/locks.json` holds a SHA-256 per lock; `npm run locks` (also run by `npm run build` and the `.githooks/pre-commit` hook) fails if any locked file or `@lock:`/`@endlock:` region changed, so a changed lock never builds or deploys. Never edit inside a lock, and never run `--update`/`--add`, edit `governance/`, or bypass the hook. Add new features after the locked regions (end of `app.js`, below the `design-system` end marker in `style.css`) or in new files. If a request needs a locked change, stop and ask the owner. Full rules and the lock list are in AGENTS.md. `npm run build` now fails before bundling when a lock is broken.

## Change boundaries (from AGENTS.md)

- Keep a change inside the area requested. For style or motion work, edit presentation, decorative markup and animation code only. Leave planner logic, source data, privacy and deployment configuration alone unless asked.
- Keep section anchors (`#achievements`, `#roadmap`, `#schools`, `#review`, `#sources`), the storage key, data formats, official source links, and the RFEG handicap display and update path stable.
- Motion must be decorative. New animation goes inside `prefers-reduced-motion: no-preference` (or has a reduced-motion fallback), decorative layers use `aria-hidden` and `pointer-events:none`, and text and controls stay readable while scrolling.
- Before a visual release, check desktop, mobile (<650px), reduced motion and at least one workflow such as ticking a task or editing a school. Review the diff for unrelated edits.
- Roadmap dates are suggested targets. Never rewrite deadlines automatically; the source-check automation only flags changes for review.
