const test = require('node:test');
const assert = require('node:assert/strict');
require('../assets/shared/math-renderer');
require('../assets/s1-planar-geometry');
const {grade} = require('../assets/shared/review-mock');
const {models, sections} = require('../assets/s4-triangle-area');
const [section] = sections, [hinge] = section.modules;

const equal = (x, y, tolerance = 1e-8) => assert.ok(Math.abs(x - y) < tolerance, x + ' vs ' + y);
const changes = (s, key, v) => hinge.act(s, key, v);
const seeded = seed => () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
const ui = {
  t: (_zh, en) => en, svg: body => body, visible: () => false, math: body => body,
  reveal: () => '', range: () => '', button: () => ''
};
const gradeItem = (q, value) => grade({source: 'upper', q}, value);

test('every side pair stays fixed over the full angle sweep, including exterior altitude cases', () => {
  for (let a = 3; a <= 12; a++) for (let b = 3; b <= 12; b++) {
    const view = models.frame({a, b});
    for (let angle = 5; angle <= 175; angle++) {
      const s = {a, b, angle, saved: null};
      const {A, B, C, D, h, area} = models.geometry(s);
      equal(Math.hypot(A[0], A[1]), b);
      equal(Math.hypot(B[0], B[1]), a);
      equal(Math.atan2(A[1], A[0]) * 180 / Math.PI, angle);
      assert.equal(D[0], A[0]);
      assert.equal(D[1], 0);
      equal(h, Math.hypot(A[0] - D[0], A[1] - D[1]));
      equal(area, Math.abs(A[0] * B[1] - B[0] * A[1]) / 2);
      equal(area, models.geometry({...s, angle: 180 - angle}).area);
      if (angle > 90) assert.ok(D[0] < 0);
      for (const p of [A, B, C, D]) {
        const [x, y] = view.point(p);
        assert.ok(x >= 30 && x <= 410 && y >= 40 && y <= 202);
      }
      // Moving the cursor much farther out on the very same ray preserves CA and the angle.
      const distant = view.point([3 * A[0], 3 * A[1]]);
      assert.equal(hinge.move(s, 'A', distant), s);
    }
  }
  const s = hinge.initial();
  assert.deepEqual(s, {a: 8, b: 6, angle: 30, saved: null});
  equal(models.geometry(s).area, 12);
  equal(models.geometry({...s, angle: 90}).area, 24);
  equal(models.geometry({...s, angle: 150}).area, 12);
  assert.ok(models.geometry({a: 3, b: 12, angle: 30}).D[0] > 3);
});

test('angle, saved pose, cancellation-ready immutable state and independent disclosures', () => {
  const s = hinge.initial(), pinned = changes(s, 'pin');
  const v = models.frame(s);
  assert.equal(pinned.saved, 30);
  const swung = hinge.move(pinned, 'A', v.point([-12, 12 * Math.tan(30 * Math.PI / 180)]));
  assert.equal(swung.angle, 150);
  assert.equal(swung.saved, 30);
  assert.equal(changes(swung, 'a', 11).saved, null);
  assert.equal(changes(swung, 'pin').saved, null);
  assert.equal(hinge.move(s, 'A', v.point([0, 0])), s);
  assert.equal(hinge.move(s, 'A', v.point([5, -1])).angle, 5);
  assert.equal(hinge.move(s, 'A', v.point([-5, -1])).angle, 175);
  for (const value of [4, 176, -1, Infinity, NaN, 1.5, '90', '']) assert.equal(changes(s, 'angle', value), s);
  for (const value of [0, -1, 13, 3.5]) assert.equal(changes(s, 'b', value), s);
  const render = (state, ...visible) => hinge.render(state, {...ui, visible: key => visible.includes(key)});
  assert.doesNotMatch(render(s), /data-(?:evidence|altitude|saved-angle)/);
  assert.doesNotMatch(render(swung, 'area'), /data-altitude|data-evidence="height"/);
  assert.match(render(swung, 'area'), /data-evidence="area"/);
  assert.match(render(swung, 'height'), /data-altitude="AD"/);
  assert.match(render(swung, 'height'), /extension of the base beyond C/);
  assert.match(render(swung, 'height'), /Saved height = 3 cm/);
  assert.doesNotMatch(render(swung, 'height'), /data-evidence="area"/);
  assert.match(render({...s, angle: 90}, 'height'), /D coincides with C/);
  assert.match(render({...s, a: 3, b: 12}, 'height'), /extension of the base beyond B/);
});

function givens(text) {
  return [...text.matchAll(/(\d+(?:\.\d+)?)\s*(?:cm²|cm|°)/g)].map(m => Number(m[1]));
}

function checkFigure(q) {
  const figure = q.figure(ui);
  assert.doesNotMatch(figure, /NaN|Infinity|undefined/);
  const points = figure.match(/<polygon points="([^"]+)"/)?.[1].split(' ').map(pair => pair.split(',').map(Number));
  return {figure, points};
}

function independentAnswer(q) {
  const prompt = q.prompt[1], data = givens(prompt), {figure, points} = checkFigure(q);
  if (q.family === 'included') {
    const [, first, second] = prompt.match(/sides ([A-Z]{2}), ([A-Z]{2})/);
    const pivot = first.split('').find(x => second.includes(x));
    return q.options.find(name => name[2] === pivot);
  }
  if (q.family === 'foot') {
    const [c, b, a] = points;
    assert.equal(c[1], b[1]);
    return q.options[a[0] < c[0] ? 1 : a[0] > b[0] ? 2 : 0];
  }
  if (q.family === 'forward' || q.family === 'side' || q.family === 'sector') {
    const [C, B, A] = points, baseLength = B[0] - C[0];
    // Independently read perpendicular height and both arms from the drawing.
    const scale = baseLength / data[0];
    const drawnHeight = (C[1] - A[1]) / scale;
    const drawnArm = Math.hypot(A[0] - C[0], A[1] - C[1]) / scale;
    const drawnArea = data[0] * drawnHeight / 2;
    const drawnAngle = Math.atan2(C[1] - A[1], A[0] - C[0]) * 180 / Math.PI;
    if (q.family === 'forward') {
      equal(drawnArm, data[1], .002);
      equal(drawnAngle, data[2], .01);
      return Number((data[0] * data[1] * Math.cos((90 - data[2]) * Math.PI / 180) / 2).toPrecision(3));
    }
    if (q.family === 'side') {
      equal(drawnArea, data[2], .002);
      equal(drawnAngle, data[1], .01);
      assert.match(figure, />x<\/text>/);
      return Number((data[2] / (data[0] / 2) / Math.cos((90 - data[1]) * Math.PI / 180)).toPrecision(3));
    }
    equal(drawnArm, data[0], .002);
    equal(drawnAngle, data[1], .01);
    const [, path] = figure.match(/data-region="minor-segment" d="([^"]+)"/);
    assert.ok(path.endsWith(' Z'));
    const [, startX, startY, rx, ry, endX, endY] = path.match(/^M ([\d.]+) ([\d.]+) A ([\d.]+) ([\d.]+) 0 0 0 ([\d.]+) ([\d.]+) Z$/);
    equal(+startX, B[0], .001); equal(+startY, B[1], .001);
    equal(+endX, A[0], .001); equal(+endY, A[1], .001);
    equal(+rx, +ry); equal(+rx, baseLength, .001);
    const segment = data[0] ** 2 / 2 * (data[1] * Math.PI / 180 - Math.cos((90 - data[1]) * Math.PI / 180));
    return Number(segment.toPrecision(3));
  }
  // Unknown-angle figures disclose only the two lengths.
  const labels = [...figure.matchAll(/>([\d.]+) cm<\/text>/g)].map(m => +m[1]).sort((a, b) => a - b);
  assert.deepEqual(labels, data.slice(0, 2).sort((a, b) => a - b));
  assert.doesNotMatch(figure, /[0-9]°/);
  const [a, b, K] = data, high = 2 * K / a;
  if (high > b) return q.options[0];
  if (high === b) return 90;
  const horizontalDistance = Math.sqrt(b * b - high * high);
  return [horizontalDistance, -horizontalDistance].map(x => +(Math.atan2(high, x) * 180 / Math.PI).toFixed(1));
}

for (const [level, families] of [
  ['included', 'foot'], ['forward', 'side'], ['transfer', 'sector', 'inverse', 'maximum', 'impossible']
].entries()) {
  for (const [index, family] of families.entries()) {
    test(family + ' — 1,000 independently solved cases from public givens and diagram geometry', () => {
      const rng = seeded(20261202 + level * 10 + index);
      for (let i = 0; i < 1000; i++) {
        const q = section.generate(rng, level, family);
        assert.equal(q.family, family);
        const answer = independentAnswer(q);
        if (q.options) {
          assert.equal(q.options.filter(o => gradeItem(q, o)).length, 1);
          assert.ok(gradeItem(q, answer));
        } else if (Array.isArray(answer)) {
          assert.ok(gradeItem(q, answer.join(', ')));
          assert.ok(gradeItem(q, answer.slice().reverse().join('°、') + '°'));
          assert.ok(!gradeItem(q, answer[0] + ', ' + answer[0]));
          assert.ok(!gradeItem(q, answer[1]));
        } else {
          assert.equal(q.answer, answer);
          assert.ok(gradeItem(q, String(answer)));
          assert.ok(!gradeItem(q, String(answer + 1)));
          assert.ok(!gradeItem(q, String(answer) + ' cm³'));
        }
      }
    });
  }
}

test('first challenge and subsequent questions use the intended sequence and diagnose specific wrong submissions', () => {
  const rng = seeded(2210), transfer = section.practice(rng, 2);
  assert.equal(transfer.family, 'transfer');
  assert.ok(gradeItem(transfer, '１５０°，３０°'));
  const errors = ['30', '30, 30', '60, 120', '30, 210', '30, nonsense', '45, 135'];
  const diagnose = errors.map(raw => {
    assert.equal(gradeItem(transfer, raw), false);
    return transfer.diagnose(raw)[1];
  });
  assert.equal(new Set(diagnose).size, errors.length);
  assert.deepEqual(Array.from({length: 4}, () => section.practice(rng, 2).family), ['sector', 'inverse', 'maximum', 'impossible']);
});
