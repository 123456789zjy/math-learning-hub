const assert = require('node:assert/strict');
const test = require('node:test');
require('../assets/shared/math-renderer.js');
require('../assets/s1-planar-geometry.js');
require('../assets/geometry-renderer.js');
require('../assets/area-volume-solids.js');
const chapter = require('../assets/area-volume-s2.js');

function seeded(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function expected(question) {
  const {r, angle, inner, h, w, d, b, reflex, baseAngle, givenArc, smallR, smallH, cost, swap} = question.data;
  const circle = Math.PI * r * r;
  const circumference = Math.PI * (r + r);
  const ratio = angle / (4 * 90);
  switch (question.kind) {
    case 'arc-kind': return angle > 180 ? 'Major arc' : 'Minor arc';
    case 'arc-circumference': return r + r;
    case 'arc-length': return ratio * circumference;
    case 'arc-sector-perimeter': return ratio * circumference + r + r;
    case 'arc-perimeter-isosceles': {
      const centre = reflex ? 180 + 2 * baseAngle : 180 - 2 * baseAngle;
      return circumference * centre / 360 + r + r;
    }
    case 'arc-reverse-angle': return Math.round(givenArc / circumference * 360);
    case 'arc-reverse-radius': {
      const given = Number((circumference * ratio + r + r).toPrecision(3));
      return Math.round(given / (2 * Math.PI * ratio + 2));
    }
    case 'sector-scale': return angle > 180 ? 'Greater than half' : 'Less than half';
    case 'sector-area': return circle * ratio;
    case 'sector-reverse-radius': return Math.round(Math.sqrt(Number((circle * ratio).toPrecision(3)) / ratio / Math.PI));
    case 'sector-annular':
    case 'sector-annular-from-arc': return ratio * (circle - Math.PI * inner * inner);
    case 'cylinder-base-count': return '2';
    case 'cylinder-section': return 'Circle';
    case 'cylinder-counterexample': return swap ? 'B' : 'A';
    case 'volume-coefficient': return circle * h / Math.PI;
    case 'volume-reverse-radius': return Math.sqrt(circle * h / h / Math.PI);
    case 'volume-hollow': return h * (circle - Math.PI * inner * inner);
    case 'volume-displacement': return w * d * b / circle;
    case 'surface-net-width': return `${r + r}π cm`;
    case 'surface-lateral': return circumference * h / Math.PI;
    case 'surface-total': return (circumference * h + circle + circle) / Math.PI;
    case 'surface-reverse-height': return h;
    case 'surface-joined': {
      const smallCircle = Math.PI * smallR * smallR;
      return circle + (circle - smallCircle) + circumference * h + 2 * Math.PI * smallR * smallH + smallCircle;
    }
    case 'surface-coating': return Math.round(cost * (circle + circumference * h));
    default: throw new Error('Missing independent checker for ' + question.kind);
  }
}

const rounded = new Set(['arc-length', 'arc-sector-perimeter', 'arc-perimeter-isosceles', 'sector-area', 'sector-annular',
  'sector-annular-from-arc', 'volume-hollow', 'volume-displacement', 'surface-joined']);
const verificationUI = {
  t: (_zh, en) => en, text: pair => pair[1], escape: globalThis.MathRenderer.escape,
  svg: (body, title) => `<svg aria-label="${title[1]}">${body}</svg>`
};

test('every S2 Chapter 13 item family produces 100+ independently verified cases', () => {
  const count = new Map();
  const samples = new Set();
  const random = seeded(21722);
  for (const section of chapter.sections) {
    for (let level = 0; level < 3; level++) {
      for (let i = 0; i < 850; i++) {
        const q = section.generate(random, level);
        count.set(q.kind, (count.get(q.kind) || 0) + 1);
        assert.equal(q.prompt.length, 2);
        assert.equal(q.solution.length, 2);
        assert.equal(q.hint.length, 2);
        if (q.options) {
          assert.equal(new Set(q.options.map(pair => pair[1])).size, q.options.length);
          for (const [index, option] of q.options.entries()) {
            const correct = option[1] === expected(q);
            assert.equal(q.grade(option), correct, q.kind);
            assert.equal(q.grade(String(index)), correct, q.kind);
          }
          assert.equal(q.options[q.answer][1], expected(q));
        } else {
          const result = expected(q);
          const independent = rounded.has(q.kind) ? Number(result.toPrecision(3)) : result;
          assert.ok(Math.abs(q.answer - independent) < 1e-8, q.kind + ' independently computed');
          assert.ok(q.grade(String(independent)), q.kind + ' accepted the independently computed answer');
          assert.equal(q.grade(String(independent + 1)), false);
        }
        if (!samples.has(q.kind)) {
          samples.add(q.kind);
          const figure = q.figure(verificationUI);
          assert.match(figure, /^<svg /);
          assert.doesNotMatch(figure, /NaN|undefined|Infinity/);
        }
      }
    }
  }
  assert.equal(count.size, 25);
  for (const [kind, hits] of count) assert.ok(hits >= 100, `${kind}: ${hits}`);
});

test('area-volume models preserve the mathematical invariants used in guided experiments', () => {
  const {sectorModel, displacementModel, netGeometry} = chapter.models;
  for (const angle of [30, 90, 120, 180, 270, 330]) {
    const a = sectorModel(3, angle, 2);
    const b = sectorModel(6, angle, 4);
    assert.equal(b.arc, 2 * a.arc);
    assert.equal(b.sectorArea, 4 * a.sectorArea);
    assert.equal(b.ringArea, 4 * a.ringArea);
  }
  assert.equal(displacementModel(6, 3, 3, 4).rise, displacementModel(3, 3, 3, 4).rise / 4);
  for (const r of [2, 3, 4, 5, 6]) {
    const net = netGeometry(r, 7);
    assert.equal(net.rectangle[1][0] - net.rectangle[0][0], 2 * Math.PI * r);
    assert.equal(net.bases[0][1] - r, 3.5);
    assert.equal(net.bases[1][1] + r, -3.5);
  }
});

test('circle rearrangement keeps true radii, interlocks the final rows and approaches a rectangle', () => {
  const near = (a,b) => assert.ok(Math.abs(a-b)<1e-9, a+' differs from '+b);
  for (const r of [1, 1.5, 3, 6]) {
    let previousRipple = Infinity;
    for (const n of [4, 8, 16, 32, 64]) {
      const alpha = Math.PI/n;
      const project = (p, angle) => [p.x+r*Math.sin(p.angle+angle), p.y-r*Math.cos(p.angle+angle)];
      const piecesAt = t => chapter.models.circlePieces(n,r,t);
      for (const p of piecesAt(0)) { near(p.x,0); near(p.y,0); }
      for (const t of [0,.25,.5,.72,.9,1]) {
        const pieces = piecesAt(t);
        assert.equal(pieces.length,n);
        for (const [i,p] of pieces.entries()) {
          if (t<=.72) assert.ok((i%2 ? -p.y : p.y)<1e-9);
          const [x,y] = project(p,alpha);
          near(Math.hypot(x-p.x,y-p.y),r);
        }
      }
      const end = piecesAt(1);
      for (const p of end) {
        // Every interior radial seam is shared tip-to-corner by an opposite sector.
        for (const angle of [-alpha,alpha]) {
          const [x,y] = project(p,angle);
          const touching = end.some(q => Math.hypot(q.x-x,q.y-y)<1e-9);
          if (!touching) near(Math.abs(x),Math.max(...end.map(q=>Math.abs(q.x))) + r*Math.sin(alpha));
        }
      }
      const ripple = r*(1-Math.cos(alpha));
      assert.ok(ripple < previousRipple);
      previousRipple = ripple;
      near((n/2)*2*alpha*r,Math.PI*r);
    }
  }
});

test('the rise and chord model shares one radius, with finite arcs that approach a straight row', () => {
  for (const radius of [1, 4, 6]) {
    let previous = Infinity;
    for (const count of [4, 8, 16, 32, 64]) {
      const measure = chapter.models.diskArcMeasure(count, radius);
      assert.ok(Math.abs(Math.hypot(measure.halfChord,measure.chordOffset)-radius)<1e-12);
      assert.ok(Math.abs(radius-measure.chordOffset-measure.rise)<1e-12);
      assert.ok(measure.rise>0 && measure.rise<previous);
      assert.ok(count*measure.halfChord<Math.PI*radius);
      previous=measure.rise;
    }
  }
  assert.ok(Math.abs(chapter.models.diskArcMeasure(4,4).rise-1.171572875)<1e-9);
  assert.ok(Math.abs(chapter.models.diskArcMeasure(64,1).rise-.001204544)<1e-9);
});
