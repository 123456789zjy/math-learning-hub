const test = require('node:test');
const assert = require('node:assert/strict');
for (const asset of ['shared/math-renderer', 'shared/number-engine', 's1-planar-geometry', 's3-coordinate-tools', 's3-coordinate-distance', 's4-line-tools']) {
  require('../assets/' + asset);
}
const {practice, banks, built, builderStart, two} = require('../assets/s4-line-intercepts');
const T = globalThis.S4LineTools;
const ui = {t: (_, en) => en, svg: s => s};

test('axis crossings agree with substitution, including whole axes and missing crossings', () => {
  for (let A = -4; A <= 4; A++) for (let B = -4; B <= 4; B++) for (let C = -4; C <= 4; C++) {
    const data = T.intercepts([A, B, C]);
    if (!A && !B) { assert.equal(data, null); continue; }
    for (const [key, coefficient] of [['x', A], ['y', B]]) {
      assert.equal(data[key].kind, coefficient ? 'point' : C ? 'none' : 'axis');
      if (coefficient) assert.ok(Math.abs(coefficient * T.val(data[key].value) + C) < 1e-12);
    }
  }
});
test('translating the intercept preserves slope and two origin handles need a direction', () => {
  const module = two.modules[1];
  let state = module.act(builderStart(), 'c', '6');
  assert.equal(T.str(T.slope(built(state))), '3/4');
  assert.equal(T.str(T.intercepts(built(state)).x.value), '-8');
  state = {...state, mode:'intercepts', a:'0', b:'0'};
  assert.equal(built(state), null);
  assert.ok(T.equivalent(built(module.act(state, 'complete')), [3,-4,0]));
});
test('all practice families render and grade; foundation graphs include the common origin', () => {
  let seed = 20261204, foundOrigin = false;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32);
  banks.forEach((families, level) => families.forEach(family => {
    for (let i = 0; i < 120; i++) {
      const item = practice(random, level, family);
      if (item.figure) assert.match(item.figure(ui), /<line/);
      assert.ok(item.grade(item.answer.map(String)));
      assert.ok(!item.grade(['', '', '']));
      if (family === 'crossings' && item.answer[2] === 'yes') {
        assert.deepEqual(item.answer, ['0','0','yes']);
        foundOrigin = true;
      }
    }
  }));
  assert.ok(foundOrigin);
});
