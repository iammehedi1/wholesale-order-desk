# Changelog

## Unreleased

- `app.mjs` validates saved `localStorage` state before rendering; malformed state falls back to the seed with the existing notice instead of crashing at start-up. Reset still clears in-memory state when storage access throws.
- `project.mjs` escapes state-derived values in `view` (pack size, cart quantities, history units) and sets `novalidate` on order forms so native constraint validation does not bypass inline field errors and the focusable summary.
- `ui.mjs`: `whole` accepts only decimal whole-number values instead of coercing hex, scientific notation, booleans or arrays; `cents` rejects non-scalar inputs; `select` marks one option selected when the value is `0`; `csv` returns empty output for no rows.
- CI: Pages assembly, upload and deploy are restricted to `refs/heads/main` again, so `workflow_dispatch` on another branch cannot publish.
- `package.json` version aligned with the existing 1.1.2 changelog entry.
- Tests: 30 total (9 added). `npm run coverage` and `npm run sample` pass locally; CI, browser and published URL checks are not run yet.

## 1.1.2 - 2026-12-16

- Validation reports every invalid field through `validate` in `project.mjs`, and `apply` uses the same checks. Every invalid field gets `aria-invalid="true"` and an `aria-describedby` pointing at its own message; valid fields lose stale attributes. The error summary is placed inside the form or action container and receives focus.
- Tests: added per-field validation tests and an `app.test.mjs` DOM-stub test (21 tests total). Local `npm run coverage` and `npm run sample` pass; CI, browser and published URL checks are not run yet.

## 1.1.1 - 2026-12-16

- Fix: every successful action attached another "Reset demo data" listener, so one reset click could run the reset several times. The listener is now attached once at start-up.

## 1.1.0 - 2026-12-16

- Volume savings per line and per order, shown in the order pad.
- Errors now appear next to the control that caused them, with `aria-invalid` and `aria-describedby`, as well as in the status toast.
- Singular/plural fixed in case counts ("1 case").
- Cart lines get a compact Cases / Update / Remove row; history shows units and a per-order CSV button label.
- Touch targets raised to 44px; mobile header no longer wraps into a ragged block.
- Page background moved off the generic cream to a cool paper grey; synthetic-data notice under the header; "Reset demo data" in the footer.
- Tests: 3 to 19, including a seeded 300-session property test and shared `ui.mjs` parser/CSV tests.
- `scripts/sample.mjs` generates `docs/sample-session.txt` and `docs/sample-order.csv`; CI fails if they drift.
- CI: one workflow, concurrency with cancel-in-progress, Pages deployed from Actions with only the app files.
- MIT LICENSE added.

## 1.0.0 - 2026-12-09

- First public version: case-pack catalogue, volume tier, $100 minimum, stock reservation on placement, order CSV export.
