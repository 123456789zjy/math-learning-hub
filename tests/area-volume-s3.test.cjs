const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../assets/shared/math-renderer.js');
require('../assets/geometry-renderer.js');
require('../assets/area-volume-solids.js');
require('../assets/s1-planar-geometry.js');
const s3 = require('../assets/area-volume-s3.js');

function seeded(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

const answers = {
  'pyramid-height-id': ({heightLetter}) => heightLetter,
  'pyramid-base-id': ({sides}) => ['Triangular pyramid', 'Quadrilateral pyramid', 'Pentagonal pyramid', 'Hexagonal pyramid'][sides - 3],
  'pyramid-volume': ({b, d, h}) => b * d * h / 3,
  'pyramid-area': ({b, h}) => b ** 2 + 4 * (b / 2) * Math.hypot(b / 2, h),
  'pyramid-frustum': ({b, d, h, scale}) => (b * d * h - (b * scale) * (d * scale) * (h * scale)) / 3,
  'cone-length-id': ({key, letters}) => letters[key],
  'cone-volume': ({r, h}) => r * r * h / 3,
  'cone-curved-area': ({r, h}) => Math.hypot(r, h) * r,
  'sector-to-cone': ({sectorRadius, angle}) => (angle / 360 * 2 * Math.PI * sectorRadius) / (2 * Math.PI),
  'cone-frustum': ({r, h, k}) => (r * r * h / 3) - ((r * k) ** 2 * (h * k) / 3),
  'hemisphere-base-id': ({total}) => total ? 'Yes' : 'No',
  'sphere-volume': ({r}) => (2 * r) ** 3 / 6,
  'hemisphere-area': ({r}) => ((2 * r) ** 2 / 2) + r ** 2,
  'sphere-displacement': ({r, R, n}) => Number((n * (2 * r) ** 3 / (6 * R * R)).toPrecision(3)),
  'capsule-area': ({r, h}) => (2 * r) ** 2 + (2 * r) * h,
  'similar-linear-factor': ({a, k}) => a * k / a,
  'similar-area': ({area, k}) => area * k * k,
  'similar-volume': ({a, b, k}) => (a * k) ** 2 * (b * k) / 3,
  'map-area': ({denominator, cm}) => (denominator * cm / 100) * (denominator * cm / 100) / 2,
  'similar-remaining-area': ({full, ratio}) => full - full * ratio * ratio
};

const drawing = {
  t: (chinese, english) => english,
  svg: (body, _name, w = 640, h = 360) => '<svg viewBox="0 0 ' + w + ' ' + h + '">' + body + '</svg>'
};

test('S3 validates each generated assessment against its givens and varies option keys', () => {
  const samples = new Map();
  const keys = new Map();
  for (const [sectionIndex, section] of s3.sections.entries()) {
    for (const level of [0, 1, 2]) {
      const random = seeded(20261127 + sectionIndex * 100 + level);
      for (let i = 0; i < 250; i++) {
        const q = section.generate(random, level);
        const {kind} = q.data;
        assert.ok(Object.hasOwn(answers, kind), kind);
        const value = answers[kind](q.data);
        const count = samples.get(kind) || 0;
        samples.set(kind, count + 1);
        if (q.options) {
          const expected = q.options.find(choice => choice.includes(value));
          assert.deepEqual(q.answer, expected);
          assert.ok(q.grade(expected));
          assert.ok(q.options.filter(choice => q.grade(choice)).length === 1);
          if (!keys.has(kind)) keys.set(kind, new Set());
          keys.get(kind).add(value);
        } else {
          assert.ok(Math.abs(q.answer - value) < 1e-8, kind);
          assert.ok(q.grade(value.toFixed(10)), kind);
          assert.equal(q.grade(value + 1), false);
          assert.equal(q.grade('blank'), false);
        }
        if (count < 5) {
          const figure = q.figure(drawing);
          assert.ok(figure.startsWith('<svg'));
          assert.doesNotMatch(figure, /\b(?:Infinity|undefined|NaN)\b/);
          assert.equal(q.prompt.length, 2);
          assert.equal(q.solution.length, 2);
        }
      }
    }
  }
  assert.equal(Object.keys(answers).length, samples.size);
  for (const [kind, count] of samples) assert.ok(count >= 100, kind + ': ' + count);
  for (const [kind, selected] of keys) assert.ok(selected.size >= 2, kind + ' must vary the correct option');
});

test('S3 accepts an exact fraction and equivalent notation for a coefficient of π', () => {
  const section = s3.sections.find(item => item.path === '4.3-spheres');
  const question = section.generate(() => 0, 1);
  assert.equal(question.answer, 32 / 3);
  assert.equal(question.grade('32/3'), true);
  assert.equal(question.grade('32π/3'), true);
  assert.equal(question.grade('32/3π'), true);
  assert.equal(question.grade('32/0'), false);
  assert.equal(question.grade('32π/'), false);
});

test('the regular pyramid base has the selected number of equal edges; six equal edges give a regular tetrahedron', () => {
  const edgeLength = (a, b) => Math.hypot(...a.map((value, i) => value - b[i]));
  const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-8);
  const {regularPyramid} = globalThis.AreaVolumeSolids;
  for (const n of [3, 4, 5, 6]) {
    const edge = 5.5;
    const pyramid = regularPyramid(n, edge, edge * Math.sqrt(2 / 3));
    const base = pyramid.section(0);
    assert.equal(base.length, n);
    assert.equal(pyramid.faces.length, n + 1);
    assert.equal(pyramid.section(1).length, 1);
    const cut = pyramid.section(.45);
    const apex = pyramid.section(1)[0];
    base.forEach((point, i) => {
      near(edgeLength(point, base[(i + 1) % n]), edge);
      near(edgeLength(cut[i], cut[(i + 1) % n]), edge * .55);
      if (n === 3) near(edgeLength(point, apex), edge);
    });
    if (n === 3) {
      near(pyramid.area, Math.sqrt(3) * edge ** 2);
      near(pyramid.volume, edge ** 3 / (6 * Math.sqrt(2)));
    }
  }
});
