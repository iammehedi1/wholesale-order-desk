import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, exportRows, invoice, seed } from './project.mjs';

test('tier applies to every unit once reached', () => {
  const state = seed();
  apply(state, 'add', { id: 'PAP-24', cases: 1 });
  assert.equal(invoice(state).total, 1800);
  apply(state, 'add', { id: 'PAP-24', cases: 1 });
  assert.equal(invoice(state).total, 3000);
});
test('minimum and stock checks preserve original state', () => {
  const state = seed();
  assert.throws(() => apply(state, 'place', {}), /minimum/);
  assert.throws(() => apply(state, 'add', { id: 'PAP-24', cases: 17 }), /Only 16 cases/);
  assert.deepEqual(state.cart, {});
});
test('order snapshots price, deducts cases once and exports exact decimals', () => {
  const state = seed();
  apply(state, 'add', { id: 'DSK-12', cases: 3 });
  apply(state, 'place', {});
  assert.equal(state.products[1].stock, 24);
  assert.equal(state.orders[0].total, 10200);
  assert.deepEqual(state.cart, {});
  state.products[1].rate = 900;
  assert.deepEqual(exportRows(state, { id: 'WH-001' }).rows[1], ['WH-001', 'DSK-12', 3, 12, '8.50', '102.00']);
  assert.throws(() => apply(state, 'place', {}), /minimum/);
});
