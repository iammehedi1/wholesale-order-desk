# Shelf & Signal

A wholesale order desk for a stationery buyer. Order in whole cases, see volume pricing, and produce a CSV purchase record. The catalog and orders are synthetic. The app persists demo changes in this browser.

[Open the demo](https://iammehedi1.github.io/wholesale-order-desk/) · [CI runs](https://github.com/iammehedi1/wholesale-order-desk/actions)

## Try it

Add one case of Field Notes pads. Six units cost $18.00 at $3.00 each. Add a second case to qualify for the tier and see all twelve units repriced to $2.50. Three cases of Graphite desk sets are enough to clear the $100 minimum on their own. Place the order, reload, and download its CSV from Order history.

## Run locally

Run `npm test` with Node.js, then `npm start` with Python 3 and open `http://localhost:8000`. No dependencies need installing for the app. `project.mjs` owns pricing and inventory changes, and `app.mjs` handles browser storage and rendering. Stock decreases when an order is recorded and receipt rows retain the agreed prices.

The storefront photograph is an original generated illustration of the fictional inventory.
