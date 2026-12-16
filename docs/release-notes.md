# Release notes

## v1.1.0 - 2026-12-16

- Tested commit: `37bcc05` (code); this file is added in the next commit, which CI also runs.
- CI run: https://github.com/iammehedi1/wholesale-order-desk/actions/runs/49773070811 (test: success, pages: success)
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
