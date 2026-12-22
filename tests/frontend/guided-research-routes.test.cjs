const assert = require('node:assert/strict');
const test = require('node:test');
const { mountResearchRoutes } = require('../../research-routes/guided-routes.mjs');

require('../../research-routes/guided-routes.test.mjs');

test('guided routes render and delegate explicitly; disposal clears the host', () => {
  class MockElement {
    constructor(tag) {
      this.tag = tag;
      this.children = [];
      this.listeners = new Map();
      this.value = '';
      this.textContent = '';
    }
    append(...children) {
      this.children.push(...children);
    }
    replaceChildren(...children) {
      this.children = children;
    }
    setAttribute() {}
    addEventListener(name, listener) {
      this.listeners.set(name, listener);
    }
    removeEventListener(name) {
      this.listeners.delete(name);
    }
    fire(name) {
      this.listeners.get(name)?.();
    }
  }
  let navigations = 0;
  const root = {
    createElement: (tag) => new MockElement(tag),
    getElementById(id) {
      assert.equal(id, 'modeWorld');
      return { click: () => navigations++ };
    },
  };
  const host = new MockElement('div');
  const dispose = mountResearchRoutes(host, root);
  const [, , label, output, status] = host.children;
  const [input] = label.children;
  assert.equal(navigations, 0);
  assert.equal(output.children[0].textContent, 'テーマを入力してください。');
  input.value = '豪雨';
  input.fire('input');
  const [section] = output.children;
  const [, list] = section.children;
  assert.equal(list.children.length, 6);
  assert.equal(navigations, 0);
  const [, button] = list.children[0].children;
  button.fire('click');
  assert.equal(navigations, 1);
  assert.match(status.textContent, /移動を要求/);
  input.value = '<script>';
  input.fire('input');
  assert.equal(output.children[0].textContent, '一致する研究ルートはありません。');
  dispose();
  assert.equal(host.children.length, 0);
  assert.equal(input.listeners.size, 0);
});
