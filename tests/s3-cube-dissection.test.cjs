const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../assets/shared/math-renderer.js');
require('../assets/geometry-renderer.js');
require('../assets/area-volume-solids.js');
require('../assets/s1-planar-geometry.js');
const chapter = require('../assets/area-volume-s3.js');
const {activity, piece, frame, rotateDiagonal, transfer} = require('../assets/s3-cube-dissection.js');

const distance = (p, q) => Math.hypot(...p.map((v, i) => v - q[i]));
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' ≠ ' + b);
const minus = (a, b) => a.map((v, i) => v - b[i]);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const cross = ([a, b, c], [x, y, z]) => [b * z - c * y, c * x - a * z, a * y - b * x];

test('outward faces tile the cube; the nearest base corner is the perpendicular foot', () => {
  for (const a of [3, 4, 6, 9]) {
    let total = 0;
    const meshes = [0, 1, 2].map(i => piece(a, i));
    for (const [i, solid] of meshes.entries()) {
      const [foot, b, far, d] = solid.base;
      close(distance(solid.apex, foot), a);
      close(distance(solid.apex, far), a * Math.sqrt(3));
      assert.equal(dot(minus(solid.apex, foot), minus(b, foot)), 0);
      assert.equal(dot(minus(solid.apex, foot), minus(d, foot)), 0);
      assert.notDeepEqual(foot, solid.centre);
      let volume = 0;
      const inside = solid.centre.map(v => v * .75);
      for (const {points} of solid.faces) {
        const [p, q, r] = points, normal = cross(minus(q, p), minus(r, p));
        assert.ok(dot(normal, minus(inside, p)) < 0);
        for (let j = 1; j < points.length - 1; j++) volume += dot(p, cross(points[j], points[j + 1])) / 6;
      }
      close(volume, a ** 3 / 3);
      total += volume;
      const next = meshes[(i + 1) % 3];
      assert.deepEqual(solid.base.map(p => rotateDiagonal(p, 120)), next.base);
    }
    close(total, a ** 3);
    for (let x = 0; x <= 5; x++) for (let y = 0; y <= 5; y++) for (let z = 0; z <= 5; z++) {
      const sample = [x, y, z].map(v => v * a / 5);
      const containing = meshes.map((solid, i) => solid.faces.every(({points: [p, q, r]}) =>
        dot(cross(minus(q, p), minus(r, p)), minus(sample, p)) < 1e-8) ? i : -1).filter(i => i >= 0);
      assert.deepEqual(containing, [0, 1, 2].filter(i => sample[i] === Math.max(...sample)));
    }
  }
});

test('the correspondence overlay is a continuous rigid turn fixing both diagonal endpoints', () => {
  const {base, apex} = piece(7, 0), vertices = [apex, ...base];
  for (const angle of [0, 1, 35, 75, 119, 120, 121, 187, 239, 240]) {
    const rotated = vertices.map(p => rotateDiagonal(p, angle));
    close(distance(apex, rotated[0]), 0);
    close(distance(base[2], rotated[3]), 0);
    for (let i = 0; i < vertices.length; i++) for (let j = 0; j < i; j++) {
      close(distance(vertices[i], vertices[j]), distance(rotated[i], rotated[j]));
    }
  }
  assert.deepEqual(base.map(p => rotateDiagonal(p, 240)), piece(7, 2).base);
});

test('each handle follows its projected rail, independently of camera or other pieces', () => {
  let s = activity.initial();
  const drag = (i, t) => {
    const [a, b] = frame(s).rails[i];
    s = activity.move(s, 'ABC'[i], a.map((v, j) => v + (b[j] - v) * t));
  };
  drag(0, .48);
  drag(2, .9);
  assert.deepEqual(s.positions, [48, 0, 90]);
  drag(0, -2);
  assert.deepEqual(s.positions, [0, 0, 90]);
  s = activity.orbit(s, 30, -19);
  drag(1, 1.7);
  assert.deepEqual(s.positions, [0, 100, 90]);
  s = activity.act(s, 'edge', 3);
  assert.deepEqual(s.positions, [0, 100, 90]);
  drag(2, 0);
  assert.deepEqual(s.positions, [0, 100, 0]);
  for (const bad of [NaN, Infinity, '', null]) assert.equal(activity.act(s, 'edge', bad), s);
  assert.equal(activity.move(s, 'A', [Infinity, 2]), s);
  assert.equal(activity.move(s, 'D', [90, 90]), s);
  assert.equal(activity.act(s, 'edge', -12).edge, 3);
  assert.equal(activity.act(s, 'edge', 20).edge, 9);
  assert.deepEqual(activity.initial().positions, [0, 0, 0]);
});

test('1,000 transfers grade the height from the displayed dimensions and diagnose the prism error', () => {
  let seed = 701;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const seen = new Set();
  for (let sample = 0; sample < 1000; sample++) {
    const q = transfer(random);
    const [, b, d, volume] = q.prompt[1].match(/(\d+) cm × (\d+) cm rectangular base and volume (\d+) cm³/);
    const height = 3 * volume / (b * d);
    assert.ok(q.grade(height));
    assert.ok(q.grade(3 * volume + '/' + b * d));
    assert.equal(q.grade(volume + '/' + b * d), false);
    assert.match(q.diagnose(volume + '/' + b * d)[1], /treats the given volume as a prism/);
    assert.notDeepEqual(q.diagnose(0), q.diagnose(volume + '/' + b * d));
    assert.match(q.solution[1], /volume is unchanged/);
    if (sample < 5) {
      const fig = q.figure({svg: body => body});
      assert.match(fig, /h = \?/);
      assert.doesNotMatch(fig, /NaN|Infinity|undefined/);
    }
    seen.add([b, d, volume].join());
  }
  assert.equal(seen.size, 36);
  const section = chapter.sections[0];
  assert.equal(section.modules.at(-1), activity);
  assert.equal(section.generate(() => 0, 1).data.kind, 'pyramid-transfer-height');
  assert.equal(section.generate(() => 0, 0).data.kind, 'pyramid-base-id');
});
