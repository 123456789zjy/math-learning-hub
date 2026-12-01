const assert = require('node:assert/strict');
const test = require('node:test');
const M = require('../assets/shared/math-renderer.js');
require('../assets/s1-planar-geometry.js');
const lab = require('../assets/area-volume-s2.js').sections[3].modules[2];

const ui = {
  t: (_, english) => english, escape: M.escape, math: M.equation,
  range: () => '', visible: () => false, reveal: () => '', svg: content => content
};
const move = (state, x, bottom) => lab.move(state, 'block', [280 + x * 18, 307 - (bottom + state.h / 2) * 18]);
const level = state => Number(lab.render(state, ui).match(/data-water-level="([^"]+)"/)[1]);

test('draggable cuboid stays within the vessel footprint and clears the rim to cross walls', () => {
  const s = lab.initial();
  assert.equal(level(s), 6);
  assert.ok(s.x > s.r + s.w / 2 && s.bottom > 10);
  const outside = move(s, 10, 4);
  assert.equal(level(outside), 6);
  const blocked = move(outside, 0, 2);
  assert.ok(blocked.x > s.r + s.w / 2);
  assert.equal(level(blocked), 6);
  const overOpening = move(move(blocked, 10, 11), 0, 11);
  const inside = move(overOpening, 0, 4.5);
  assert.ok(level(inside) > 6);
  const clipped = move(inside, 8, -2);
  assert.equal(clipped.bottom, 0);
  assert.ok(Math.hypot(clipped.x + s.w / 2, s.d / 2) <= s.r + 1e-8);
  const removed = move(move(clipped, 0, 11), 8, 11);
  assert.equal(level(removed), 6);
});

test('water volume is conserved for dry, partially submerged and fully submerged positions', () => {
  let seed = 0xd15ace;
  const random = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32;
  const size = (min, max) => (min * 2 + Math.floor(random() * ((max - min) * 2 + 1))) / 2;
  for (let i = 0; i < 1200; i++) {
    const block = [['r', size(3, 6)], ['w', size(2, 4)], ['d', size(2, 4)], ['h', size(1, 4)]]
      .reduce((s, [name, measure]) => lab.act(s, name, measure), lab.initial());
    const bottom = 7 * random();
    const submerged = move(move(block, 0, 11), 0, bottom);
    const height = level(submerged);
    const crossArea = Math.PI * block.r ** 2;
    const wetted = Math.min(block.h, Math.max(0, height - bottom));
    const filledVolume = crossArea * height - block.w * block.d * wetted;
    assert.ok(Math.abs(filledVolume - crossArea * 6) < 1e-8);
    assert.ok(height >= 6 && height < 10);
  }
});
