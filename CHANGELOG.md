# Changelog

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
