const assert = require('node:assert/strict');
const test = require('node:test');
require('../assets/shared/math-renderer.js');
require('../assets/s1-planar-geometry.js');
const lab = require('../assets/s1-congruence-constructions.js');

const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, `${a} != ${b}`);
const sides = ([a, b, c]) => [distance(a, b), distance(a, c), distance(b, c)];
function atVertex(p, a, b) {
  const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
  return Math.acos((u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v))) * 180 / Math.PI;
}

test('SSS uses the joined segment endpoints and never stretches a segment during a move', () => {
  const start = lab.workspaceState();
  assert.deepEqual(lab.triangles(start), [null, null]);
  const left = start.panes.left;
  for (const [i, length] of start.given.lengths.entries()) {
    const midpoint = lab.moveBar(left, i, 'move', [-1.73, -1.16]);
    near(distance(...midpoint.bars[i]), length);
    const rotated = lab.moveBar(left, i, '1', [0.1, 1]);
    near(distance(...rotated.bars[i]), length);
  }
  for (const sign of [1, -1]) {
    const a = [-2, -1 * sign], b = [2, -1 * sign];
    const c0 = [-1, (Math.sqrt(11.25) - 1) * sign];
    const rotate = ((angle) => ([x, y]) => [
      a[0] + (x - a[0]) * Math.cos(angle) - (y - a[1]) * Math.sin(angle),
      a[1] + (x - a[0]) * Math.sin(angle) + (y - a[1]) * Math.cos(angle)
    ])(.025);
    const bars = [[a, b], [a, rotate(c0)], [[2.1, b[1]], [c0[0] + .1, c0[1]]]];
    assert.equal(lab.completedBars(bars), null);
    const closed = lab.snapBar(bars, 2, bars[2]);
    const result = lab.completedBars(closed);
    assert.ok(result);
    sides(result).forEach((length, i) => near(length, start.given.lengths[i]));
    const independentlyMoved = lab.rigidRelative(result, [1.2, .9], 72, true);
    sides(independentlyMoved).forEach((length, i) => near(length, sides(result)[i]));
  }
  const gap = lab.workspace.act(lab.workspaceState('SSS', 2), 'show-gap', 'left');
  assert.equal(lab.completedBars(gap.panes.left.bars), null);
  gap.panes.left.bars.forEach((bar, i) => near(distance(...bar), gap.given.lengths[i]));
});

test('a transient SSS snap does not move the rotation pivot after the pointer leaves the join', () => {
  const start = lab.workspaceState();
  start.panes.left.bars = [[[-2,-1],[2,-1]],[[1.45,1.2],[3.95,1.2]],[[-5,-4],[-4,-4]]];
  const drag = [start.panes.left.bars[0][1], [1,1], [-1,Math.sqrt(15)-1]];
  const results = drag.map(([x,y]) => lab.workspace.move(start, 'left:bar:0:1', [180+29*x,147-29*y]));
  const preview = results[1].panes.left.bars[0];
  const final = results[2].panes.left.bars[0];
  assert.equal(lab.workspace.fromDragStart, true);
  assert.deepEqual(preview[1], [1.45,1.2]);
  assert.deepEqual(final[0], [-2,-1]);
  near(distance(...final), 4);
  near(final[1][0], -1);
  near(final[1][1], Math.sqrt(15)-1);
});

test('SAS, ASA and AAS lock independent panes and produce the correct included or remote givens', () => {
  for (const kind of ['SAS', 'ASA', 'AAS']) for (const preset of [0, 1]) {
    let s = lab.workspaceState(kind, preset);
    const {a, b, lengths} = s.given;
    s = lab.workspace.act(s, 'left:angle-a', a);
    if (b !== undefined) s = lab.workspace.act(s, 'left:angle-b', b);
    s = lab.workspace.act(s, 'lock', 'left');
    assert.deepEqual(lab.triangles(s), [null, null]);
    s = lab.workspace.act(s, 'join', 'left');
    assert.equal(s.panes.right.locked, false);
    const [p, q, r] = lab.triangles(s)[0];
    assert.equal(lab.triangles(s)[1], null);
    near(distance(p, q), lengths[0]);
    near(atVertex(p, q, r), a);
    if (kind === 'SAS') near(distance(p, r), lengths[1]);
    else if (kind === 'ASA') near(atVertex(q, p, r), b);
    else near(atVertex(r, p, q), b);
  }
  for (const kind of ['ASA', 'AAS']) {
    let s = lab.workspaceState(kind, 2);
    s = lab.workspace.act(s, 'left:angle-a', 105);
    s = lab.workspace.act(s, 'left:angle-b', 75);
    s = lab.workspace.act(s, 'lock', 'left');
    assert.equal(s.panes.left.locked, false);
    assert.equal(lab.triangleFrom(kind, s.given, s.panes.left, 'left'), null);
  }
});

test('RHS requires a real compass intersection and AAA allows unequal size at fixed angles', () => {
  for (const leg of [2, 3.5, 5]) for (const hyp of [2, 3.5, 5.5, 6]) {
    const fixed = {lengths: [leg, hyp]};
    for (const side of ['left', 'right']) {
      const result = lab.triangleFrom('RHS', fixed, {}, side);
      if (hyp <= leg) assert.equal(result, null);
      else {
        const [a, b, c] = result;
        near(atVertex(a, b, c), 90);
        near(distance(a, b), leg);
        near(distance(b, c), hyp);
      }
    }
  }
  let s = lab.workspaceState('AAA');
  for (const snapped of [2.5, 3.8, 5.2]) {
    s = lab.workspace.act(s, 'right:size', snapped);
    const [left, right] = lab.triangles(s);
    assert.notEqual(sides(left)[0], sides(right)[0]);
    for (const [i, v] of left.entries()) {
      near(atVertex(v, left[(i + 1) % 3], left[(i + 2) % 3]),
        atVertex(right[i], right[(i + 1) % 3], right[(i + 2) % 3]));
    }
  }
});
