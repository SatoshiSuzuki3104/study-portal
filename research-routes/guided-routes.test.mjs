import assert from 'node:assert/strict';
import test from 'node:test';
import { findResearchRoutes, mountResearchRoutes, openResearchStep } from './guided-routes.mjs';

test('four guided routes, six steps each, normalized aliases', () => {
  for (const [query, id] of [
    ['豪雨', 'rain'],
    ['停電', 'power'],
    ['ｐｍ２．５', 'air'],
    ['宇宙天気', 'space'],
  ]) {
    const result = findResearchRoutes(query);
    assert.equal(result[0].id, id);
    assert.equal(result[0].steps.length, 6);
    assert.equal(result[0].steps.at(-1).mode, 'diary');
  }
  for (const query of ['', '   ', null, '<script>', '存在しないテーマ']) {
    assert.deepEqual(findResearchRoutes(query), []);
  }
});

test('navigation delegates only to seven existing menu ids', () => {
  const modes = {
    world: 'modeWorld',
    worldStats: 'modeWorldStats',
    paper: 'modePaper',
    qual: 'modeQual',
    practice: 'modePractice',
    text: 'modeText',
    diary: 'modeDiary',
  };
  for (const [mode, id] of Object.entries(modes)) {
    let clicked = 0;
    const root = {
      getElementById(value) {
        assert.equal(value, id);
        return { click: () => clicked++ };
      },
    };
    assert.equal(openResearchStep(mode, root), true);
    assert.equal(clicked, 1);
  }
  const missing = { getElementById: () => null };
  assert.equal(openResearchStep('world', missing), false);
  assert.equal(openResearchStep('constructor', missing), false);
  for (const value of [{ disabled: true }, { hidden: true }, { closest: () => true }]) {
    assert.equal(openResearchStep('world', { getElementById: () => value }), false);
  }
});

test('results cannot mutate the route registry', () => {
  const result = findResearchRoutes('豪雨');
  result[0].steps[0].task = 'changed';
  assert.notEqual(findResearchRoutes('豪雨')[0].steps[0].task, 'changed');
});

test('mount rejects an absent host', () => {
  assert.equal(mountResearchRoutes(null), null);
});
