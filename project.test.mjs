import { test } from 'node:test';
import assert from 'node:assert/strict';
import { apply, exportRows, invoice, line, minimum, seed, validate, view } from './project.mjs';

const pad = () => seed().products[0]; // PAP-24: 6 per case, $3.00 standard, $2.50 from 12 units

test('tier applies to every unit once reached', () => {
  const state = seed();
  apply(state, 'add', { id: 'PAP-24', cases: 1 });
  assert.equal(invoice(state).total, 1800);
  apply(state, 'add', { id: 'PAP-24', cases: 1 });
  assert.equal(invoice(state).total, 3000);
});

test('tier boundary is inclusive and savings are measured against the standard price', () => {
  assert.deepEqual([1, 2, 3].map(cases => line(pad(), cases).unitPrice), [300, 250, 250]);
  assert.equal(line(pad(), 1).savings, 0);
  assert.equal(line(pad(), 2).savings, 12 * 50);
  // Mailers: 10 per case, tier at 30 units, so case 3 is the first discounted quantity.
  const mailer = seed().products[2];
  assert.deepEqual([2, 3].map(cases => line(mailer, cases).total), [3600, 4500]);
});

test('a larger order never costs less than a smaller one of the same SKU', () => {
  // Guards against a tier set so deep that crossing it lowers the line total.
  for (const product of seed().products) {
    const max = Math.floor(product.stock / product.pack);
    for (let cases = 1; cases < max; cases++) {
      assert.ok(line(product, cases + 1).total > line(product, cases).total, `${product.id} at ${cases} cases`);
    }
  }
});

test('add accumulates, update replaces and remove clears a line', () => {
  const state = seed();
  apply(state, 'add', { id: 'MLR-40', cases: 2 });
  apply(state, 'add', { id: 'MLR-40', cases: '1' });
  assert.equal(state.cart['MLR-40'], 3);
  apply(state, 'update', { id: 'MLR-40', cases: 1 });
  assert.equal(state.cart['MLR-40'], 1);
  apply(state, 'remove', { id: 'MLR-40' });
  assert.deepEqual(state.cart, {});
});

test('invalid quantities and unknown SKUs are rejected without changing the cart', () => {
  const state = seed();
  for (const cases of [0, -1, 1.5, 'two', '', 100000]) {
    assert.throws(() => apply(state, 'add', { id: 'PAP-24', cases }), /whole number/, String(cases));
  }
  assert.throws(() => apply(state, 'add', { id: 'NOPE', cases: 1 }), /available SKU/);
  assert.throws(() => apply(state, 'refund', { id: 'PAP-24', cases: 1 }), /available action/);
  assert.deepEqual(state, seed());
});

test('minimum and stock checks preserve original state', () => {
  const state = seed();
  assert.throws(() => apply(state, 'place', {}), /minimum/);
  assert.throws(() => apply(state, 'add', { id: 'PAP-24', cases: 17 }), /Only 16 cases/);
  assert.deepEqual(state.cart, {});
});

test('the minimum is met at exactly $100.00 and the shortfall message is exact', () => {
  const state = seed();
  apply(state, 'add', { id: 'MLR-40', cases: 2 }); // 20 x $1.80 = $36.00
  assert.throws(() => apply(state, 'place', {}), /Add \$64\.00 more/);
  apply(state, 'update', { id: 'MLR-40', cases: 6 }); // 60 x $1.50 = $90.00
  apply(state, 'add', { id: 'PAP-24', cases: 1 }); // + $18.00 = $108.00
  assert.equal(invoice(state).total, 10800);
  assert.match(apply(state, 'place', {}), /WH-001 placed/);
  assert.ok(minimum === 10000);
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

test('a cart that outgrew stock after an earlier order is blocked at placement', () => {
  const state = seed();
  apply(state, 'add', { id: 'DSK-12', cases: 6 });
  const later = structuredClone(state.cart);
  apply(state, 'place', {}); // 24 of 36 units gone
  state.cart = later; // same cart replayed, e.g. from a second tab
  assert.throws(() => apply(state, 'place', {}), /exceeds available stock/);
  assert.equal(state.products[1].stock, 12);
  assert.equal(state.orders.length, 1);
});

test('order numbers increase and the newest order is listed first', () => {
  const state = seed();
  for (let i = 0; i < 3; i++) {
    apply(state, 'add', { id: 'DSK-12', cases: 3 }); // 12 x $8.50 = $102.00
    apply(state, 'place', {});
  }
  assert.deepEqual(state.orders.map(order => order.id), ['WH-003', 'WH-002', 'WH-001']);
  assert.throws(() => apply(state, 'add', { id: 'DSK-12', cases: 1 }), /Only 0 cases/);
});

test('view escapes catalogue text', () => {
  const state = seed();
  state.products[0].name = '<script>alert(1)</script>';
  assert.ok(!view(state).includes('<script>alert(1)'));
});

test('view escapes state-derived quantity and history fields', () => {
  const state = seed();
  state.products[0].pack = '<img src=x onerror=alert(1)>';
  state.cart['PAP-24'] = '"><script>alert(1)</script>';
  state.orders = [{
    id: 'WH-001', total: 10000, savings: 0,
    lines: [{ id: 'PAP-24', name: 'Field Notes pad', cases: 1, units: '<img src=y onerror=alert(2)>', unitPrice: 250, total: 10000, savings: 0 }],
  }];
  const html = view(state);
  assert.ok(!html.includes('<img src=x'));
  assert.ok(!html.includes('<script>alert(1)</script>'));
  assert.ok(!html.includes('<img src=y'));
});

test('order forms disable native validation so inline errors remain reachable', () => {
  const state = seed();
  apply(state, 'add', { id: 'PAP-24', cases: 1 });
  const forms = view(state).match(/<form\b[^>]*>/g) ?? [];
  assert.equal(forms.length, 5);
  assert.ok(forms.every(tag => /\bnovalidate\b/.test(tag)));
});

// Seeded property test: random add/update/remove/place sequences keep the books consistent.
function prng(seedValue) {
  let a = seedValue >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test('property: 300 random sessions never oversell, lose units or misprice a line', () => {
  for (let run = 1; run <= 300; run++) {
    const random = prng(run);
    const state = seed();
    const initial = Object.fromEntries(state.products.map(p => [p.id, p.stock]));
    for (let step = 0; step < 40; step++) {
      const product = state.products[Math.floor(random() * state.products.length)];
      const action = ['add', 'add', 'update', 'remove', 'place'][Math.floor(random() * 5)];
      const before = structuredClone(state);
      try {
        apply(state, action, { id: product.id, cases: 1 + Math.floor(random() * 6) });
      } catch {
        assert.deepEqual(state, before, `run ${run} step ${step}: failed ${action} mutated state`);
      }
    }
    for (const product of state.products) {
      const sold = state.orders.flatMap(o => o.lines).filter(l => l.id === product.id).reduce((s, l) => s + l.units, 0);
      assert.ok(product.stock >= 0);
      assert.equal(product.stock + sold, initial[product.id], `run ${run}: ${product.id} units unaccounted`);
    }
    for (const order of state.orders) {
      assert.ok(order.total >= minimum);
      assert.equal(order.total, order.lines.reduce((s, l) => s + l.total, 0));
      for (const l of order.lines) {
        const p = seed().products.find(x => x.id === l.id);
        assert.equal(l.unitPrice, l.units >= p.tier ? p.rate : p.retail);
        assert.equal(l.units, l.cases * p.pack);
      }
    }
  }
});


test('validation reports each invalid field and no error for valid input', () => {
  const state = seed();
  assert.deepEqual(validate(state, 'add', { id: 'PAP-24', cases: '17' }), [{ field: 'cases', message: 'Only 16 cases of Field Notes pad are available.' }]);
  assert.deepEqual(validate(state, 'add', { id: 'PAP-24', cases: 'x' }), [{ field: 'cases', message: 'Cases must be a whole number from 1 to 99999.' }]);
  assert.deepEqual(validate(state, 'place', {}), [{ message: 'Add $100.00 more to reach the wholesale minimum.' }]);
  assert.deepEqual(validate(state, 'add', { id: 'PAP-24', cases: 1 }), []);
});
