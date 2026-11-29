# Application Atlas

A Fall 2030 university application planner built from a private planning document. The site includes planning targets, official policy links and an editable school shortlist. The source PDF and personal details are excluded. Progress and school edits use browser storage on the current device and origin.

Run `npm ci && npm run build`, then `python3 -m http.server 8765 --bind 127.0.0.1 --directory dist` and open http://127.0.0.1:8765/. The build bundles Three.js and copies the public assets into `dist`.

Roadmap targets are suggested dates, and a school deadline entered by the user is treated as a personal date. Confirm exact deadlines and time zones with the relevant application system.

GitHub Actions checks official source page text weekly and records changes or fetch failures. A fingerprint change can reflect unrelated edits. The automation flags changes for review and never rewrites deadlines. A local refresh can be run with `node scripts/check-sources.cjs`.

## Golf handicap

The initial value is self-reported. To enable the weekly RFEG lookup, add your exact federation licence number as a GitHub Actions repository secret named `RFEG_LICENCE` in Settings → Secrets and variables → Actions. Run **Refresh Application Atlas** with the refresh option to verify the setup. Only the index and check date are saved. Lookup failures preserve the last value and its original check date.

To run locally with Node 22+, set `RFEG_LICENCE` in an ignored `.env` file and run `node --env-file=.env scripts/update-handicap.cjs`. The script sends the licence only to RFEG.

## Cloudflare deployment

Cloudflare Pages is connected to this GitHub repository and rebuilds on each push to `main` with build command `npm run build` and output directory `dist`. Only the generated `dist` directory is published.

The GitHub Actions workflow only refreshes data. Every Tuesday, or on demand, it updates the source fingerprints and golf handicap and commits them, which triggers a Cloudflare rebuild. Add `RFEG_LICENCE` under **Secrets and variables → Actions** to enable the optional handicap lookup.
