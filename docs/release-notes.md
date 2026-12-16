# Release notes

## v1.1.2 - 2026-12-17

- Per-field validation: every invalid field is reported with `aria-invalid` and its own message, plus a focusable error summary (the 1.1.2 entries in `CHANGELOG.md`).
- Hardening pass on the existing code and tests: saved-state validation and fallback in `app.mjs`, storage-failure-safe reset, escaping of all state-derived values in `view`, `novalidate` on order forms, stricter `whole`/`cents` input parsing, single selected option in `select` for `0`, empty output from `csv([])`, and the Pages workflow restricted to `refs/heads/main`.
- `package.json` version set to 1.1.2 to match the changelog.

### Checks run locally (macOS, Node 24.24.0)

- `npm test`: 30 tests pass.
- `npm run coverage`: 30 tests pass; line coverage `project.mjs` 100%, `ui.mjs` 97.56%.
- `npm run sample` and `git diff --exit-code -- docs/sample-session.txt docs/sample-order.csv`: passed; generated sample files unchanged.

### Not covered

- GitHub Actions workflow changes were not executed locally; browser, CI and published URL checks are not run yet.

## v1.1.1 - 2026-12-16

- After the tag: the Pages artifact is named `github-pages-<run_attempt>` in upload and deploy so a re-run can never find two artifacts; `package.json` version set to 1.1.1. CI-only change.
- Fixes a listener leak in `app.mjs` introduced in v1.1.0 (found by reading the diff while porting the change to the sibling demos). Unit tests unchanged (19 pass locally); browser order flow re-run against the published URL after deploy.

## v1.1.0 - 2026-12-16

- Tested commit: `37bcc05` (code), then `6ee2bef` (workflow only). The commit that adds this file is the release tag; CI runs on it too.
- CI runs: https://github.com/iammehedi1/wholesale-order-desk/actions/runs/49773070811 and https://github.com/iammehedi1/wholesale-order-desk/actions/runs/49773637266 (test: success, pages: success)
- One deploy attempt failed with a GitHub artifact-metadata race ("No artifacts named github-pages"), and the job re-run then saw two artifacts. The Pages artifact is now uploaded by the test job and deployed by a separate job, so a deploy can be re-run safely.
- Pages: https://iammehedi1.github.io/wholesale-order-desk/ (now deployed from GitHub Actions; previously the legacy branch build)

### Checks run locally (macOS, Node 23)

- `npm run coverage`: 19 tests pass; line coverage project.mjs 98.9%, ui.mjs 95%.
- `npm run sample`: regenerates `docs/sample-session.txt` and `docs/sample-order.csv`.
- Playwright Chromium against `npm start` (127.0.0.1:11700) at 1440x900 and 390x844: no console errors, no horizontal scroll, no interactive target under 44px, visible focus on every tab stop, scripted order flow (minimum error inline, stock error inline with `aria-invalid`, place, reload persists, CSV download named `WH-001.csv`, reset).
- `impeccable detect` on the local page: clean (it flagged the old cream background, which was changed).

### Checks run in CI (ubuntu-latest, Node 22)

- `npm run coverage`
- `npm run sample && git diff --exit-code docs/`
- Pages artifact contains only the app files (tests, scripts and docs are not published; `project.test.mjs` returns 404).

### Published URL verification

- `curl` 200 for the page, CSS, all three modules, image and both fonts.
- Same Playwright checks and order flow as above against the published URL: all passed.
- `impeccable detect https://iammehedi1.github.io/wholesale-order-desk/`: clean.

### Not covered

- Browsers other than Chromium; screen readers were not run (names and roles checked through the DOM only).
