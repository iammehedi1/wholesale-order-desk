import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as project from './project.mjs';

let activeElement = null;

class FakeElement {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.attrs = {};
    this.children = [];
    this.parentElement = null;
    this.className = '';
    this.id = '';
    this.textContent = '';
    this.value = '';
    this.dataset = {};
    this.listeners = {};
  }
  setAttribute(name, value) { this.attrs[name] = String(value); }
  getAttribute(name) { return Object.hasOwn(this.attrs, name) ? this.attrs[name] : null; }
  removeAttribute(name) { delete this.attrs[name]; }
  append(...nodes) { for (const node of nodes) { node.parentElement = this; this.children.push(node); } }
  prepend(...nodes) { for (const node of nodes) { node.parentElement = this; this.children.unshift(node); } }
  insertAdjacentElement(_position, node) {
    const parent = this.parentElement;
    const index = parent.children.indexOf(this);
    node.parentElement = parent;
    parent.children.splice(index + 1, 0, node);
  }
  addEventListener(type, handler) { (this.listeners[type] ??= []).push(handler); }
  remove() {
    if (!this.parentElement) return;
    const siblings = this.parentElement.children;
    siblings.splice(siblings.indexOf(this), 1);
    this.parentElement = null;
  }
  matches(selector) {
    if (selector.startsWith('.')) return this.className.split(/\s+/).includes(selector.slice(1));
    if (selector.startsWith('[')) return Object.hasOwn(this.attrs, selector.slice(1, -1));
    return this.tagName === selector.toUpperCase();
  }
  closest(selector) {
    let node = this;
    while (node) {
      if (node.matches(selector)) return node;
      node = node.parentElement;
    }
    return null;
  }
  querySelectorAll(selector) {
    const found = [];
    const walk = node => {
      for (const child of node.children) {
        if (child.matches(selector)) found.push(child);
        walk(child);
      }
    };
    walk(this);
    return found;
  }
  contains(node) {
    let current = node;
    while (current) {
      if (current === this) return true;
      current = current.parentElement;
    }
    return false;
  }
  focus() { activeElement = this; }
}

const main = new FakeElement('main');
const feedback = new FakeElement('p');
const reset = new FakeElement('button');
reset.id = 'reset-demo';
const document = {
  get activeElement() { return activeElement; },
  querySelector(selector) {
    if (selector === '#workspace') return main;
    if (selector === '#feedback') return feedback;
    if (selector === '#reset-demo') return reset;
    return null;
  },
  createElement(tag) { return new FakeElement(tag); },
};
const store = new Map();
globalThis.document = document;
globalThis.localStorage = {
  getItem: key => store.get(key) ?? null,
  setItem: (key, value) => store.set(key, value),
  removeItem: key => store.delete(key),
};
globalThis.FormData = class {
  constructor(form) { this.form = form; }
  *[Symbol.iterator]() {
    for (const control of this.form.querySelectorAll('[name]')) {
      yield [control.getAttribute('name'), control.value];
    }
  }
};

await import('./app.mjs');

function field(tag, name, value = '') {
  const input = new FakeElement(tag);
  input.setAttribute('name', name);
  input.value = value;
  const label = new FakeElement('label');
  label.append(input);
  return { input, label };
}

function findById(root, id) {
  for (const child of root.children) {
    if (child.id === id) return child;
    const found = findById(child, id);
    if (found) return found;
  }
  return null;
}

function submit(form) {
  for (const handler of main.listeners.submit) handler({ target: form, preventDefault() {} });
}

test('invalid fields get their own message and the form summary takes focus', () => {
  const form = new FakeElement('form');
  form.dataset.action = 'add';
  form.dataset.id = 'PAP-24';
  const other = field('input', 'coupon', 'x');
  const cases = field('input', 'cases', '17');
  form.append(other.label, cases.label);
  main.append(form);

  submit(form);

  assert.equal(cases.input.getAttribute('aria-invalid'), 'true');
  assert.equal(other.input.getAttribute('aria-invalid'), null);
  const noteId = cases.input.getAttribute('aria-describedby');
  assert.ok(noteId);
  const note = findById(main, noteId);
  assert.match(note.textContent, /Only 16 cases/);
  const summary = main.querySelectorAll('.error-summary')[0];
  assert.ok(summary);
  assert.equal(summary.parentElement, form);
  assert.equal(document.activeElement, summary);
  assert.equal(summary.getAttribute('role'), 'alert');
  assert.equal(summary.getAttribute('tabindex'), '-1');

  form.dataset.action = 'place';
  form.dataset.id = '';
  submit(form);

  assert.equal(cases.input.getAttribute('aria-invalid'), null);
  assert.equal(cases.input.getAttribute('aria-describedby'), null);
  assert.equal(other.input.getAttribute('aria-invalid'), null);
  assert.equal(findById(main, noteId), null);
  const nextSummary = main.querySelectorAll('.error-summary')[0];
  assert.ok(nextSummary);
  assert.equal(document.activeElement, nextSummary);
  assert.match(nextSummary.textContent, /Add \$100\.00 more/);
});

test('reset still resets the demo when storage is unavailable', () => {
  const originalRemoveItem = globalThis.localStorage.removeItem;
  globalThis.localStorage.removeItem = () => { throw new Error('storage blocked'); };
  try {
    feedback.textContent = '';
    for (const handler of reset.listeners.click) handler();
    assert.match(main.innerHTML, /Stationery catalogue/);
    assert.match(feedback.textContent, /Demo data reset/);
  } finally {
    globalThis.localStorage.removeItem = originalRemoveItem;
  }
});

test('valid saved state is restored from localStorage', async () => {
  const saved = project.seed();
  project.apply(saved, 'add', { id: 'PAP-24', cases: 1 });
  store.set('demo:wholesale-order-desk:v1', JSON.stringify({ version: 1, data: saved }));
  feedback.textContent = '';
  await import('./app.mjs?valid=1');
  assert.ok(main.innerHTML.includes('class="cart-item"'));
  assert.equal(feedback.textContent, '');
});

test('malformed saved state falls back to the seed without crashing', async () => {
  store.set('demo:wholesale-order-desk:v1', JSON.stringify({ version: 1, data: {} }));
  feedback.textContent = '';
  await import('./app.mjs?corrupt=1');
  assert.match(feedback.textContent, /could not be read/);
  assert.ok(main.innerHTML.includes('Stationery catalogue'));
  assert.ok(!main.innerHTML.includes('class="cart-item"'));
});
