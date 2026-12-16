# wholesale-order-desk

Shelf & Signal: a browser-only wholesale order desk where a stationery buyer orders in whole cases, sees volume pricing reprice the line, and exports each placed order as CSV. All data is synthetic.

[![CI](https://github.com/iammehedi1/wholesale-order-desk/actions/workflows/ci.yml/badge.svg)](https://github.com/iammehedi1/wholesale-order-desk/actions/workflows/ci.yml) [![Release](https://img.shields.io/github/v/release/iammehedi1/wholesale-order-desk)](https://github.com/iammehedi1/wholesale-order-desk/releases) [![License: MIT](https://img.shields.io/badge/license-MIT-blue)](LICENSE)

**Live demo:** https://iammehedi1.github.io/wholesale-order-desk/

![Catalogue with case pricing next to an order pad showing $15.00 volume savings on a $151.00 order](docs/screenshot.webp)

## Why it exists

Wholesale ordering has rules a retail cart does not: you buy in case packs, the unit price drops once a line crosses a quantity break, the order must clear a minimum value, and stock is reserved only when the order is placed. Getting any of these wrong shows up as a pricing dispute or an oversold SKU. This demo keeps those rules in one small, tested module and runs it unchanged in the browser.

## Quick start

```sh
git clone https://github.com/iammehedi1/wholesale-order-desk.git
cd wholesale-order-desk
npm test          # 30 tests, no dependencies to install
npm start         # serves on http://127.0.0.1:11700
```

Node 22+ for the tests, Python 3 for the static server (any static server works).

## Example output

`npm run sample` replays a fixed buyer session through `project.mjs` and writes [`docs/sample-session.txt`](docs/sample-session.txt) and [`docs/sample-order.csv`](docs/sample-order.csv). CI regenerates both and fails if they differ from the committed copies, so the numbers below come from the code, not from hand-typing.

```text
ok    add    {"id":"PAP-24","cases":1}      Field Notes pad: 1 case in the order.
error place  {}                             Add $82.00 more to reach the wholesale minimum.
ok    add    {"id":"PAP-24","cases":1}      Field Notes pad: 2 cases in the order.
ok    add    {"id":"MLR-40","cases":3}      Kraft mailer bundle: 3 cases in the order.
error add    {"id":"DSK-12","cases":10}     Only 9 cases of Graphite desk set are available.
ok    add    {"id":"DSK-12","cases":2}      Graphite desk set: 2 cases in the order.
ok    place  {}                             Order WH-001 placed and stock reserved.

SKU     Cases  Units  Unit price      Total   Savings
PAP-24      2     12      $2.50     $30.00     $6.00
DSK-12      2      8      $9.50     $76.00     $0.00
MLR-40      3     30      $1.50     $45.00     $9.00
Subtotal                           $151.00    $15.00
```

## How it works

```mermaid
flowchart LR
  UI[index.html + app.mjs<br/>forms, focus, toast] -->|action, input| P[project.mjs<br/>apply: add / update / remove / place]
  P -->|validates via| U[ui.mjs<br/>whole, cents, csv, escape]
  P -->|message or Error| UI
  UI -->|structuredClone, then commit| LS[(localStorage<br/>demo:wholesale-order-desk:v1)]
  P -->|exportRows| CSV[Order CSV download]
  T[project.test.mjs<br/>ui.test.mjs] --> P
  S[scripts/sample.mjs] --> P --> D[docs/sample-*.txt/csv]
```

- **Integer cents everywhere.** Prices are stored as cents and only formatted at the edge, so totals never pick up floating-point error.
- **Validate, then mutate.** Every action checks all rules before it changes state, and `app.mjs` applies it to a `structuredClone` and commits only on success. A rejected action cannot leave a half-placed order.
- **Prices are snapshotted at placement.** The order stores unit prices and totals, so a later price change does not rewrite order history or its CSV.
- **CSV is spreadsheet-safe.** Every field is quoted, quotes are doubled, and text starting with `= + - @` is prefixed with `'` to block formula injection.

## Business rules

| Rule | Behaviour | Test |
|---|---|---|
| Case packs | Quantities are whole cases; units = cases x pack size | `invalid quantities...`, property test |
| Volume tier | At or above the tier (in units) every unit on the line takes the volume price | `tier boundary is inclusive...` |
| Monotonic totals | One more case never costs less than one fewer | `a larger order never costs less...` |
| Minimum order | $100.00 subtotal; the shortfall is named exactly | `the minimum is met at exactly...` |
| Stock | Adds cannot exceed stock; placement re-checks, so a stale cart is blocked | `a cart that outgrew stock...` |
| Reservation | Stock is deducted once, when the order is placed | `order snapshots price...` |
| Conservation | Over 300 seeded random sessions: stock + units sold = starting stock, no order under the minimum, every line priced by the tier rule, failed actions leave state untouched | `property: 300 random sessions...` |

## Tests and compatibility

| Check | Where | Version |
|---|---|---|
| `npm run coverage` (node:test, 30 tests incl. error-display and saved-state tests, line coverage of `project.mjs` + `ui.mjs`) | local and CI | Node 22 (CI), Node 24 (local) |
| `npm run sample` + `git diff --exit-code docs/` | CI | Node 22 |
| Browser: 1440x900 and 390x844, keyboard tab order, 44px targets, no horizontal scroll, order flow | local and published Pages URL | Playwright Chromium |
| `impeccable detect` design lint | local and published Pages URL | |

## Compared with real tools

This is a demo of the rules, not a store. Shopify B2B, WooCommerce with a wholesale plugin, or an ERP order module handle customer-specific price lists, tax, payment terms, multi-warehouse stock and concurrent buyers; use one of those for real trade. What this repo shows is the rule set in a form you can read in one file and verify with tests.

## Limits

- One buyer, one browser. There is no server, so stock is not shared between tabs or users; placement re-checks stock against this browser's copy only.
- No tax, shipping, discounts beyond the single volume tier, or payment.
- Data lives in `localStorage`; "Reset demo data" in the footer restores the seed.
- The storefront image is an original generated illustration of the fictional products.

## Related demos

- [returns-credit-console](https://github.com/iammehedi1/returns-credit-console): returns inspection and store credit against original sale lines.
- [quote-to-invoice-desk](https://github.com/iammehedi1/quote-to-invoice-desk): quotes that convert to invoices with exact tax and payment math.
- [reorder-planning-desk](https://github.com/iammehedi1/reorder-planning-desk): stock coverage and reorder points for the same kind of catalogue.

## License

MIT. Fonts (DM Sans, Newsreader) are under the SIL Open Font License; see `fonts/`.
