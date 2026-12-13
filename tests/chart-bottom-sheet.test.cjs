/* Focused no-dependency regression for opt-in chart sheet. Run: node tests/chart-bottom-sheet.test.cjs */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const source = fs.readFileSync('frontend/ui/chart-bottom-sheet.js', 'utf8');
const listeners = new Map();
class Element {
  constructor(tag) {
    this.tagName = tag;
    this.children = [];
    this.attrs = {};
    this.className = '';
    this.isConnected = true;
    this.disabled = false;
    this.style = {};
  }
  append(...nodes) {
    this.children.push(...nodes);
  }
  remove() {
    this.isConnected = false;
  }
  setAttribute(k, v) {
    this.attrs[k] = v;
  }
  addEventListener(k, fn) {
    this['on' + k] = fn;
  }
  focus() {
    document.activeElement = this;
  }
  querySelectorAll() {
    return this.children
      .flatMap((c) => [c, ...(c.children || [])])
      .filter((c) => c.tagName === 'button');
  }
  getClientRects() {
    return [1];
  }
}
const document = {
  activeElement: new Element('button'),
  head: new Element('head'),
  body: new Element('body'),
  createElement: (tag) => new Element(tag),
  getElementById: () => null,
  addEventListener: (name, cb) => listeners.set(name, cb),
  removeEventListener: (name) => listeners.delete(name),
};
const originalFocus = document.activeElement;
const context = { window: {}, document, Node: Element };
vm.runInNewContext(source, context);
const controller = context.window.NexusChartBottomSheet.create();
assert.equal(controller.isOpen(), false);
const opened = controller.open({ title: '気温', content: '詳細' });
assert.equal(controller.isOpen(), true);
assert.equal(opened.body.children.length, 0);
assert.equal(document.body.children.at(-1).attrs.role, 'dialog');
assert.equal(document.body.children.at(-1).attrs['aria-modal'], 'true');
listeners.get('keydown')({ key: 'Escape', preventDefault() {} });
assert.equal(controller.isOpen(), false);
assert.equal(document.activeElement, originalFocus);
controller.open({ title: '再表示' });
controller.close();
assert.equal(controller.isOpen(), false);
console.log('chart bottom sheet basic accessibility/lifecycle tests passed');
