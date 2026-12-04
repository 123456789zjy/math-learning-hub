const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../assets/shared/math-renderer.js');
require('../assets/s1-planar-geometry.js');
require('../assets/geometry-renderer.js');
const chapter = require('../assets/s5-spatial-angle.js');
const section = chapter.sections[0];
const model = section.modules[0], {geometry, frame, arcPoints} = chapter.models;
const close = (a, b, tolerance = 1e-8) => assert.ok(Math.abs(a - b) < tolerance, a + ' ≠ ' + b);
const sub = (p, q) => p.map((v, i) => v - q[i]);
const length = v => Math.hypot(...v);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const angleBetween = (a, b) => Math.acos(dot(a, b) / (length(a) * length(b)));
const sameRay = (p, q) => { close(dot(p, q) / (length(p) * length(q)), 1); };

test('the projection ends at the foot; every arc belongs to the cable section and ends on the correct rays', () => {
  for (const h of [1, 3, 6]) for (const run of [2, 3, 4, 8]) for (const bearing of [0, 37, 90, 189, 270, 359]) {
    const state = {...model.initial(), h, run, bearing};
    const g = geometry(state), ph = sub(g.H, g.P), pq = sub(g.Q, g.P), qh = sub(g.Q, g.H);
    assert.equal(g.H[1], 0);
    assert.equal(g.P[1], 0);
    assert.deepEqual([g.Q[0], g.Q[2]], [g.H[0], g.H[2]]);
    close(dot(ph, qh), 0);
    close(length(ph), run);
    close(length(qh), h);
    close(length(pq), g.length);
    close(angleBetween(ph, pq), g.angle);
    assert.ok(Math.abs(ph[0] * (g.J[2] - g.P[2]) - ph[2] * (g.J[0] - g.P[0])) > 1);
    const arc = arcPoints(state, g), radius = length(sub(arc[0], g.P));
    for (const vertex of arc) {
      const v = sub(vertex, g.P);
      close(length(v), radius);
      close(v[0] * ph[2] - v[2] * ph[0], 0);
    }
    sameRay(sub(arc[0], g.P), ph);
    sameRay(sub(arc.at(-1), g.P), pq);
  }
  const s = model.initial(), turned = model.act(s, 'quarter-turn');
  close(geometry(s).angle * 180 / Math.PI, 36.86989764584402);
  close(dot(geometry(s).P, geometry(turned).P), 0);
  close(geometry(turned).length, 5);
  close(geometry(model.act(s, 'run', 3)).angle, Math.PI / 4);
  close(geometry(model.act(s, 'run', 2)).angle * 180 / Math.PI, 56.309932474);
});

test('pointer coordinates invert the projected ground on orbit, at bounds and at floor level', () => {
  for (const yaw of [0, .7, 1.6, 4.5]) for (const pitch of [-.1, -.5, -1.35, -Math.PI / 2]) {
    const camera = {yaw, pitch, zoom: 1}, s = {...model.initial(), camera};
    const project = frame(camera).project;
    for (const bearing of [0, 41, 96, 217, 359]) for (const run of [1.5, 3.12, 7.55, 9.1]) {
      const position = geometry({...s, bearing, run}).P, pointer = project(position);
      const result = model.move(s, 'P', pointer);
      close(result.run, Math.min(8, Math.max(2, run)));
      assert.equal(result.bearing, bearing);
    }
    const unchanged = geometry(model.orbit(s, 50, 150));
    assert.deepEqual(unchanged, geometry(s));
  }
  let s = model.act(model.initial(), 'section-view');
  const f = frame(s.camera), p = f.project(geometry(s).P);
  s = model.move(s, 'P', [p[0] + f.scale, p[1] + 80]);
  close(s.run, 5);
  assert.equal(s.bearing, 35);
  assert.equal(model.move(s, 'P', [NaN, 0]), s);
  assert.equal(model.move(s, 'J', [0, 0]), s);
  assert.equal(model.act(s, 'bearing', Infinity), s);
  assert.equal(model.act(s, 'bearing', 360).bearing, 0);
  assert.equal(model.act(s, 'h', -4).h, 1);
  assert.equal(model.act(s, 'endpoint', 'J').candidate, 'J');
  assert.equal(model.act(model.act(s, 'endpoint', 'J'), 'endpoint', 'H').candidate, 'H');
  assert.equal(model.initial().candidate, null);
});

test('projection and inclination are independent disclosures on the original diagram', () => {
  const ui = shown => ({
    t: (_zh, en) => en, visible: key => shown.includes(key), math: x => x,
    svg: body => '<svg>' + body + '</svg>', range: () => '', reveal: () => '', button: () => ''
  });
  const s = model.initial(), opening = model.render(s, ui([]));
  assert.doesNotMatch(opening, /data-right-angle|data-projection=|data-angle=|36\.87/);
  assert.match(opening, /data-cable="PQ"/);
  assert.match(opening, /data-lab-point="P"/);
  const projected = model.render(s, ui(['projection']));
  const a = frame(s.camera).project(geometry(s).P), b = frame(s.camera).project(geometry(s).H);
  const xy = p => p.slice(0, 2).map(n => n.toFixed(2)).join(',');
  assert.ok(projected.includes('data-projection="PH" d="M' + xy(a) + 'L' + xy(b) + '"'));
  assert.match(projected, /data-right-angle=/);
  assert.doesNotMatch(projected, /data-angle="QPH"/);
  const angle = model.render(s, ui(['angle']));
  assert.match(angle, /data-angle="QPH"/);
  assert.match(angle, /36\.87°/);
  assert.doesNotMatch(angle, /data-right-angle|data-projection=/);
  assert.match(model.render(model.act(s, 'endpoint', 'J'), ui([])), /data-trial="PJ"/);
});

test('1,000 samples per family solve from visible segment names and givens, with strict response syntax', () => {
  let seed = 601;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const kind of ['projection', 'angle-name', 'inclination', 'transfer', 'reanchor']) {
    const seen = new Set();
    for (let i = 0; i < 1000; i++) {
      const q = section.generate(random, 1, kind), en = q.prompt[1];
      const [, high, anchor, anchorAgain, highAgain, foot] = en.match(/Cable ([A-Z])([A-Z]) meets the floor at ([A-Z]). ([A-Z]) is vertically above floor point ([A-Z])/);
      assert.equal(anchorAgain, anchor);
      assert.equal(highAgain, high);
      seen.add(high + anchor + foot);
      let correct;
      if (kind === 'projection') {
        correct = anchor + foot;
        assert.ok(q.grade(foot + anchor));
        assert.equal(q.grade(high + foot), false);
      } else if (kind === 'angle-name') {
        correct = '∠' + high + anchor + foot;
        assert.ok(q.grade(foot + anchor + high));
        assert.equal(q.grade(anchor + high + foot), false);
      } else {
        const [, hyp, rise] = en.match(/= (\d+) m and [A-Z]{2} = (\d+) m/);
        const run = Math.sqrt(hyp ** 2 - rise ** 2);
        if (kind === 'inclination') correct = (Math.atan2(+rise, run) * 180 / Math.PI).toFixed(1) + '°';
        else {
          correct = anchor + foot + ', ' + run;
          assert.ok(q.grade(foot + anchor + ' = ' + (2 * run) + '/2 m'));
          assert.match(q.diagnose(anchor + foot + ', ' + rise)[1], /vertical drop/);
          assert.match(q.diagnose(anchor + foot + ', ' + hyp)[1], /cable length/);
          assert.equal(q.grade(anchor + high + ', ' + run), false);
          for (const bad of [String(run), anchor + foot, correct + 'x', anchor + foot + ', ' + run + '/0', correct + ' m²']) {
            assert.equal(q.grade(bad), false);
          }
        }
      }
      assert.ok(q.grade(correct), correct);
      assert.equal(q.grade(correct + ' ' + correct), false);
      if (i < 5) {
        const figure = q.figure({svg: body => body});
        assert.doesNotMatch(figure, /NaN|Infinity|undefined|data-projection|data-angle/);
      }
    }
    assert.equal(seen.size, 5);
  }
  const canonical = section.practice(random, 1);
  assert.match(canonical.prompt[1], /ST = 13 m and SF = 5 m/);
  assert.ok(canonical.grade('FT, 12'));
  assert.ok(canonical.grade('ＴＦ，１２'));
  assert.equal(canonical.grade('TF, 12cm'), false);
  assert.equal(section.number, 2);
  assert.equal(chapter.review, false);
});

test('a bearing quarter-turn goes clockwise from north in a true overhead view', () => {
  const north = model.act(model.initial(), 'bearing', 0), east = model.act(north, 'quarter-turn');
  const renderer = globalThis.GeometryRenderer;
  for (const yaw of [0, .8, 1.4, 2.9]) {
    const camera = {yaw, pitch: -Math.PI / 2, zoom: 1};
    const n = renderer.project(geometry(north).P, camera, 0, 0);
    const e = renderer.project(geometry(east).P, camera, 0, 0);
    close(n[0] * e[0] + n[1] * e[1], 0);
    // SVG y increases downward: positive signed screen area is a clockwise turn.
    close(n[0] * e[1] - n[1] * e[0], north.run ** 2);
  }
  for (const bearing of [0, 35, 90, 180, 270]) {
    const s = model.act(model.act(north, 'bearing', bearing), 'section-view'), g = geometry(s);
    const {project, scale} = frame(s.camera), p = project(g.P), h = project(g.H);
    close(p[0] - h[0], s.run * scale);
    close(p[1], h[1]);
  }
});

test('opening and short-mast labels clear each other at ordinary, overhead and face-on views', () => {
  const ui = {
    t: (_zh, en) => en, visible: () => true, math: x => x,
    svg: body => '<svg>' + body + '</svg>', range: () => '', reveal: () => '', button: () => ''
  };
  for (const [run, h, bearing] of [[4, 3, 35], [2, 1, 0], [2, 1, 35], [2, 1, 90], [8, 6, 35]]) {
    const s = {...model.initial(), run, h, bearing};
    for (const state of [s, model.act(s, 'section-view'), model.orbit(s, 0, 500)]) {
      const svg = model.render(state, ui).match(/<svg>(.*?)<\/svg>/s)[1];
      const boxes = [...svg.matchAll(/<text ([^>]+)>([^<]+)<\/text>/g)].map(([, attrs, label]) => {
        const attr = key => Number(attrs.match(new RegExp('(?:^| )' + key + '="([^"]+)"'))[1]);
        const size = attr('font-size'), w = Math.max(size * .8, label.length * size * .50), y = attr('y');
        const left = attr('x') - (attrs.includes('text-anchor="end"') ? w : w / 2);
        return {label, left, right: left + w, top: y - size * .65, bottom: y + size * .4};
      });
      for (let i = 0; i < boxes.length; i++) for (const b of boxes.slice(i + 1)) {
        const a = boxes[i];
        assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top,
          [run, h, bearing, a.label, b.label].join(' / '));
      }
    }
  }
});
