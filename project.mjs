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

const plural = (count, word) => `${count} ${count === 1 ? word : word + 's'}`;

export function line(product, cases) {
  const units = cases * product.pack;
  const unitPrice = units >= product.tier ? product.rate : product.retail;
  // The tier reprices every unit on the line, not only the units past the break.
  return { id: product.id, name: product.name, cases, units, unitPrice, total: units * unitPrice, savings: units * (product.retail - unitPrice) };
}

export function invoice(state) {
  const lines = state.products.filter(product => state.cart[product.id]).map(product => line(product, state.cart[product.id]));
  return { lines, total: lines.reduce((sum, item) => sum + item.total, 0), savings: lines.reduce((sum, item) => sum + item.savings, 0) };
}

export function validate(state, action, input) {
  const errors = [];
  if (action === 'place') {
    const order = invoice(state);
    if (order.total < minimum) errors.push({ message: `Add ${money(minimum - order.total)} more to reach the wholesale minimum.` });
    for (const row of order.lines) {
      if (row.units > get(state.products, row.id).stock) errors.push({ message: `${row.name} exceeds available stock.` });
    }
    return errors;
  }

  let product;
  try {
    product = get(state.products, input.id, 'SKU');
  } catch (error) {
    return [{ message: error.message }];
  }
  if (action === 'remove') return errors;
  if (action !== 'add' && action !== 'update') return [{ message: 'Choose an available action.' }];

  const current = action === 'add' ? state.cart[product.id] ?? 0 : 0;
  let cases;
  try {
    cases = current + whole(input.cases, 'Cases');
  } catch (error) {
    return [{ field: 'cases', message: error.message }];
  }
  if (cases * product.pack > product.stock) {
    errors.push({ field: 'cases', message: `Only ${plural(Math.floor(product.stock / product.pack), 'case')} of ${product.name} ${Math.floor(product.stock / product.pack) === 1 ? 'is' : 'are'} available.` });
  }
  return errors;
}

export function apply(state, action, input) {
  const [problem] = validate(state, action, input);
  requireThat(!problem, problem?.message);

  if (action === 'place') {
    const order = invoice(state);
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

  const current = action === 'add' ? state.cart[product.id] ?? 0 : 0;
  const cases = current + whole(input.cases, 'Cases');
  state.cart[product.id] = cases;
  return `${product.name}: ${plural(cases, 'case')} in the order.`;
}

export function view(state) {
  const order = invoice(state);
  return `<section class="supply-intro"><div><h1>Stock your shelves.</h1><p>Stationery by the case. Build your order and see volume prices as you go.</p><a class="catalog-link" href="#catalogue">Shop the catalogue</a></div><img src="./catalogue.webp" alt="Notebook, pencils, planner pad and kraft mailers on a paper worktop" width="960" height="640" fetchpriority="high"></section>
    <div class="ordering"><section id="catalogue" aria-labelledby="catalogue-title"><header class="catalog-header"><h2 id="catalogue-title">Stationery catalogue</h2><span>${state.products.length} products</span></header>
      <div class="products">${state.products.map(p => {
        const cases = state.cart[p.id] ?? 0;
        const row = line(p, cases);
        const breakCases = Math.ceil(p.tier / p.pack);
        const toBreak = Math.max(0, breakCases - cases);
        return `<article><div class="product-meta"><span>${cell(p.id)}</span><span>${plural(Math.floor(p.stock / p.pack), 'case')} available</span></div>
          <h3>${cell(p.name)}</h3><p>${cell(p.pack)} units per case</p>
          <dl class="price-ladder"><div class="${toBreak ? 'active-price' : ''}"><dt>Standard</dt><dd>${money(p.retail)}<small> / unit</small></dd></div>
          <div class="${toBreak ? '' : 'active-price'}"><dt>${breakCases}+ cases</dt><dd>${money(p.rate)}<small> / unit</small></dd></div></dl>
          <p class="tier-note">${toBreak ? `Add ${toBreak} ${toBreak === 1 ? 'case' : 'cases'} to unlock volume price` : `Volume pricing applied at ${money(row.unitPrice)} per unit`}</p>
          ${form('add', [field('cases', `Cases of ${p.name}`, {type:'number', min:1, value:1})], 'Add cases', p.id)}
          </article>`;
      }).join('')}</div></section>
      <aside id="order-pad" class="order-pad" aria-labelledby="order-title"><h2 id="order-title">Your order</h2><p class="minimum${order.total >= minimum ? ' met' : ''}">${order.total >= minimum ? 'Wholesale minimum reached' : `${money(minimum-order.total)} to reach the ${money(minimum)} minimum`}</p>
      ${order.lines.length ? order.lines.map(row=>`<div class="cart-item"><strong>${cell(row.name)}</strong><p>${cell(row.units)} units at ${money(row.unitPrice)} · ${money(row.total)}</p>
        <div class="cart-controls"><form data-action="update" data-id="${cell(row.id)}" novalidate><label><span>Cases<span class="sr-only"> of ${cell(row.name)}</span></span><input name="cases" type="number" min="1" value="${cell(row.cases)}" required></label><button type="submit">Update</button></form>
        ${button('remove','Remove',row.id)}</div></div>`).join('') : '<p class="empty">Add your first case from the catalogue.</p>'}
      <div id="facts">${summary([['Volume savings',money(order.savings)],['Current subtotal',money(order.total)]])}</div><div class="toolbar">${button('place','Place order','','primary')}</div></aside></div>
      <section id="history" class="history-section"><h2>Order history</h2>${table(['Order','SKUs','Units','Total','Export'],state.orders.map(item=>[cell(item.id),item.lines.length,cell(item.lines.reduce((sum,row)=>sum+row.units,0)),money(item.total),button('export',`Download ${item.id} CSV`,item.id)]),'Orders appear here after you place them.')}</section>`;
}

export function exportRows(state, input) {
  const order = get(state.orders, input.id, 'order');
  return { name: order.id, rows: [['Order', 'SKU', 'Cases', 'Units', 'Unit price (USD)', 'Line total (USD)'],
    ...order.lines.map(row => [order.id, row.id, row.cases, row.units, (row.unitPrice / 100).toFixed(2), (row.total / 100).toFixed(2)])] };
}
