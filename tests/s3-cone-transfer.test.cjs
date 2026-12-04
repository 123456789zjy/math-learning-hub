const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../assets/shared/math-renderer.js');
require('../assets/geometry-renderer.js');
require('../assets/area-volume-solids.js');
require('../assets/s1-planar-geometry.js');
const section = require('../assets/area-volume-s3.js').sections[1];
const {lab, measures, transferQuestion} = require('../assets/s3-cone-transfer.js');

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, actual + ' differs from ' + expected);
const ui = (reveals = []) => ({
  t: (zh, en) => en, escape: M.escape, math: M.equation, visible: key => reveals.includes(key),
  svg: (body, _name, w, h) => '<svg viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>',
  orbitSvg: (body, _name, w, h) => '<svg data-lab-orbit viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>',
  range: () => '', reveal: () => '', button: () => '<button data-lab-action="refill">Refill</button>'
});

test('half depth, reversal, replenishment, and the full receiver use conserved water volumes', () => {
  let s = lab.initial();
  const first = s;
  s = lab.act(s, 'depth', 3);
  const half = measures(s);
  near(half.waterRadius, 1.5);
  near(half.conePi, 2.25);
  near(half.cylinderPi, 15.75);
  near(half.cylinderDepth, 1.75);
  assert.equal(lab.act(s, 'refill'), s);
  assert.deepEqual(lab.act(s, 'depth', 6), first);
  for (let i = 1; i <= 3; i++) {
    s = lab.act(s, 'depth', 0);
    const before = measures(s);
    near(before.cylinderDepth, 2 * i);
    assert.equal(before.emptied, i);
    assert.equal(before.canRefill, i < 3);
    const refilled = lab.act(s, 'refill');
    near(measures(refilled).cylinderPi, before.cylinderPi);
    assert.equal(refilled.depth, i < 3 ? 6 : 0);
    if (i === 3) assert.equal(refilled, s);
    s = refilled;
  }
  s = lab.act(s, 'depth', 6);
  near(measures(s).cylinderDepth, 4);
  assert.equal(measures(s).emptied, 2);
  assert.equal(lab.act(s, 'h', 9).depth, 9);
  assert.equal(measures(lab.act(s, 'r', 5)).cylinderDepth, 0);
});

test('every offered dimension and depth conserve volume, with the appropriate complete-measure rises', () => {
  for (let h = 3; h <= 9; h++) for (let r = 2; r <= 5; r++) {
    let trial = lab.act(lab.act(lab.initial(), 'r', r), 'h', h);
    for (let i = 1; i <= 3; i++) {
      for (let tick = 0; tick <= h * 100; tick++) {
        const d = tick / 100, m = measures(lab.act(trial, 'depth', d));
        near(m.waterRadius, r * d / h);
        near(m.conePi, r ** 2 * d ** 3 / (3 * h ** 2));
        near(m.cylinderDepth * r ** 2 + m.conePi, i * r ** 2 * h / 3);
        assert.ok(m.cylinderDepth >= 0 && m.cylinderDepth <= h);
      }
      trial = lab.act(trial, 'depth', 0);
      near(measures(trial).cylinderDepth, i * h / 3);
      trial = lab.act(trial, 'refill');
    }
  }
});

test('direct manipulation tracks the actual waterline with uniform scale and clamps invalid input', () => {
  const s = lab.act(lab.initial(), 'view', 'side');
  const markup = lab.render(s, ui());
  assert.doesNotMatch(markup, /one third|one eighth|2\.25π|cm<sup>3|data-lab-result|Three full measures/i);
  const match = markup.match(/data-lab-point="cone-level" data-x="([\d.]+)" data-y="([\d.]+)"/);
  const x = +match[1], rimY = +match[2];
  const lines = [...markup.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"/g)]
    .map(m => m.slice(1).map(Number));
  const side = lines.find(([left, top, right, bottom]) => left < x && top === rimY && right === x && bottom > top);
  const tipY = side[3];
  near((tipY - rimY) / s.h, (x - side[0]) / s.r);
  const half = lab.move(s, 'cone-level', [x, (tipY + rimY) / 2]);
  assert.equal(half.depth, 3);
  const wet = lab.render(half, ui(['measurements']));
  const areas = [...wet.matchAll(/<polygon points="([^"]+)"/g)].map(m => m[1].split(' ').map(p => p.split(',').map(Number)));
  near(areas[0][2][0] - areas[0][1][0], x - side[0]);
  const scale = (tipY - rimY) / s.h;
  near((areas[1][0][1] - areas[1][1][1]) / scale, 1.75);
  assert.match(wet, /2\.25π/);
  assert.match(wet, /15\.75π/);
  assert.equal(lab.move(half, 'cone-level', [0, tipY + 20]).depth, 0);
  assert.equal(lab.move(half, 'cone-level', [0, rimY - 20]).depth, 6);
  for (const input of [NaN, 'abc', null, '', Infinity]) assert.equal(lab.act(s, 'depth', input), s);
});

test('rotatable vessels project the actual liquid discs and map a pointer back to depth', () => {
  const s = lab.initial();
  const handleY = state => Number(lab.render(state, ui()).match(/data-lab-point="cone-level" data-x="[^"]+" data-y="([^"]+)"/)?.[1]);
  assert.equal(s.presentation, '3d');
  const start = lab.render(s, ui());
  assert.match(start, /data-lab-orbit/);
  assert.doesNotMatch(start, /data-lab-result|Three full measures|one eighth/i);
  const rotated = lab.orbit(s, 31, 17);
  assert.notEqual(lab.render(rotated, ui()), start);
  for (const pitch of [-2.1, -1, -.4, 0, .4, 1, 2.1]) {
    const trial = {...rotated, camera: {...rotated.camera, pitch}};
    const tip = handleY(lab.act(trial, 'depth', 0)), rim = handleY(trial);
    const half = lab.move(trial, 'cone-level', [100, (tip + rim) / 2]);
    near(half.depth, 3);
    near(measures(half).cylinderDepth, 1.75);
    const body = lab.render(half, ui());
    if (pitch !== 0) {
      const ellipse = body.match(/data-water="cone">.*?<ellipse cx="[^"]+" cy="([^"]+)" rx="([^"]+)" ry="([^"]+)"/);
      near(+ellipse[1], (tip + rim) / 2);
      near(+ellipse[2], 1.5 * 24);
      near(+ellipse[3], 1.5 * 24 * Math.abs(Math.sin(pitch)));
    }
    assert.doesNotMatch(body, /NaN|Infinity/);
  }
  const top = {...s, camera: {...s.camera, pitch: -Math.PI / 2}};
  assert.doesNotMatch(lab.render(top, ui()), /data-lab-point="cone-level"/);
  assert.equal(lab.move(top, 'cone-level', [0, 60]), top);
  assert.equal(lab.act(top, 'depth', 3).depth, 3);
  assert.equal(lab.act(top, 'view', 'side').depth, 6);
});

test('wider-cylinder practice comes from visible givens, accepts equivalent depths, diagnoses two errors, and retains previous question types', () => {
  let seed = 215906;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const distinct = new Set();
  for (let i = 0; i < 1200; i++) {
    const q = transferQuestion(random);
    const [r, h, R, H] = [...q.prompt[1].matchAll(/(\d+) cm/g)].map(m => +m[1]);
    assert.equal(H, h);
    const expected = h / 3 / (R / r) ** 2;
    near(q.answer, expected);
    assert.ok(q.grade(r ** 2 * h + '/' + 3 * R ** 2));
    assert.ok(q.grade(expected));
    for (const wrong of [h / 3, h / (3 * (R / r)), '1/0', '']) assert.equal(q.grade(wrong), false);
    assert.match(q.diagnose(h / 3)[1], /must match/);
    assert.match(q.diagnose(h / (3 * (R / r)))[1], /square/);
    assert.doesNotMatch(q.figure(ui()), /data-lab-point|NaN|undefined|Infinity/);
    distinct.add([r, h, R].join('/'));
  }
  assert.equal(distinct.size, 18);
  const sample = section.generate(() => 0, 1);
  assert.equal(sample.data.kind, 'cone-transfer-depth');
  assert.deepEqual([sample.data.r, sample.data.h, sample.data.R], [3, 6, 6]);
  for (const input of ['0.5', '1/2 cm', '  .5 CM  ']) assert.ok(sample.grade(input));
  const kinds = new Set();
  for (const level of [0, 1, 2]) for (let i = 0; i < 200; i++) kinds.add(section.generate(random, level).data.kind);
  assert.deepEqual(kinds, new Set(['cone-length-id', 'cone-volume', 'cone-curved-area', 'sector-to-cone', 'cone-frustum', 'cone-transfer-depth']));
});
