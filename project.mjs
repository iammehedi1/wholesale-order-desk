import { button, cell, field, form, get, money, requireThat, serial, summary, table, whole } from './ui.mjs';

export const slug = 'wholesale-order-desk';
export const minimum = 10000;

export function seed() {
  return {
    products: [
      { id: 'PAP-24', name: 'Field Notes pad', pack: 6, stock: 96, retail: 300, rate: 250, tier: 12 },
      { id: 'DSK-12', name: 'Graphite desk set', pack: 4, stock: 36, retail: 950, rate: 850, tier: 12 },
      { id: 'MLR-40', name: 'Kraft mailer bundle', pack: 10, stock: 120, retail: 180, rate: 150, tier: 30 },
      { id: 'PAP-30', name: 'Daily planning sheets', pack: 5, stock: 50, retail: 620, rate: 560, tier: 20 },
    ],
    cart: {},
    orders: [],
    next: 1,
  };
}

export function line(product, cases) {
  const units = cases * product.pack;
  const unitPrice = units >= product.tier ? product.rate : product.retail;
  return { id: product.id, name: product.name, cases, units, unitPrice, total: units * unitPrice };
}

export function invoice(state) {
  const lines = state.products.filter(product => state.cart[product.id]).map(product => line(product, state.cart[product.id]));
  return { lines, total: lines.reduce((sum, item) => sum + item.total, 0) };
}

export function apply(state, action, input) {
  if (action === 'place') {
    const order = invoice(state);
    requireThat(order.total >= minimum, `Add ${money(minimum - order.total)} more to reach the wholesale minimum.`);
    for (const row of order.lines) requireThat(row.units <= get(state.products, row.id).stock, `${row.name} exceeds available stock.`);
    for (const row of order.lines) get(state.products, row.id).stock -= row.units;
    const id = serial('WH', state.next++);
    state.orders.unshift({ id, ...order });
    state.cart = {};
    return `Order ${id} placed and stock reserved.`;
  }

  const product = get(state.products, input.id, 'SKU');
  if (action === 'remove') {
    delete state.cart[product.id];
    return `${product.name} removed from the order.`;
  }

  requireThat(action === 'add' || action === 'update', 'Choose an available action.');
  const current = action === 'add' ? state.cart[product.id] ?? 0 : 0;
  const cases = current + whole(input.cases, 'Cases');
  requireThat(cases * product.pack <= product.stock, `Only ${Math.floor(product.stock / product.pack)} cases of ${product.name} are available.`);
  state.cart[product.id] = cases;
  return `${product.name}: ${cases} cases in the order.`;
}

export function view(state) {
  const order = invoice(state);
  return {
    facts: [['Wholesale minimum', money(minimum)], ['Current subtotal', money(order.total)], ['Orders placed', state.orders.length]],
    panels: [
      {
        title: 'Available stock',
        hint: 'Prices are per unit. Each case contains a fixed number of units.',
        content: `<div class="catalog">${state.products.map(p => `<article><div><h3>${cell(p.name)}</h3><p>${cell(p.id)} · ${p.pack} per case · ${Math.floor(p.stock / p.pack)} cases available</p><p>${money(p.rate)} per unit at ${p.tier}+ units</p></div>
          <div class="price"><strong>${money(p.retail)} / unit</strong>
          ${form('add', [field('cases', `Cases of ${p.name}`, { type: 'number', min: 1, value: 1 })], 'Add cases', p.id)}</div></article>`).join('')}</div>`,
      },
      {
        title: 'Current order',
        hint: order.total >= minimum ? 'This order meets the minimum.' : `${money(minimum - order.total)} to reach the wholesale minimum.`,
        content: order.lines.map(row => `<div class="cart-item"><strong>${cell(row.name)}</strong><p>${row.units} units at ${money(row.unitPrice)} · ${money(row.total)}</p>
          ${form('update', [field('cases', `Update cases of ${row.name}`, {type: 'number', min: 1, value: row.cases})], 'Update', row.id)}
          ${button('remove', 'Remove', row.id)}</div>`).join('') + summary([['Order total', money(order.total)]]) + `<div class="toolbar">${button('place', 'Place order', '', 'primary')}</div>`,
      },
      {
        title: 'Order history',
        wide: true,
        content: table(['Order', 'SKUs', 'Total', 'Export'], state.orders.map(item => [
          cell(item.id), item.lines.length, money(item.total), button('export', 'Download CSV', item.id),
        ]), 'Orders appear here after you place them.'),
      },
    ],
  };
}

export function exportRows(state, input) {
  const order = get(state.orders, input.id, 'order');
  return { name: order.id, rows: [['Order', 'SKU', 'Cases', 'Units', 'Unit price (USD)', 'Line total (USD)'],
    ...order.lines.map(row => [order.id, row.id, row.cases, row.units, (row.unitPrice / 100).toFixed(2), (row.total / 100).toFixed(2)])] };
}
