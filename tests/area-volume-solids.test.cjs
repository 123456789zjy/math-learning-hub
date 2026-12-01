const test = require('node:test');
const assert = require('node:assert/strict');

require('../assets/geometry-renderer.js');
require('../assets/shared/math-renderer.js');
const solids = require('../assets/area-volume-solids.js');

const sub = (a, b) => a.map((value, i) => value - b[i]);
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a];
const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
const length = ([a, b]) => Math.hypot(...sub(a, b));
const near = (actual, expected, tolerance = 1e-8) =>
  assert.ok(Math.abs(actual - expected) <= tolerance * Math.max(1, Math.abs(expected)), `${actual} ≠ ${expected}`);

test('height marks project the actual square and only annotate perpendicular segments', () => {
  const foot = [0, 0, 0], apex = [0, 5, 0], base = [4, 0, 0];
  const front = {yaw: 0, pitch: 0, zoom: 1};
  const top = {...front, pitch: -Math.PI / 2};
  const mark = (axis, view) => GeometryRenderer.rightAngle(foot, axis, base, view, 0, 0, 20);
  assert.match(mark(apex, front), /M0\.00,-13\.00L13\.00,-13\.00L13\.00,0\.00/);
  assert.match(mark(apex, top), /data-right-angle="edge-on"[^>]*>⊥/);
  assert.equal(mark([1, 5, 0], front), '');
  assert.equal(mark(foot, front), '');
});

function meshMeasures(mesh) {
  let volume = 0, area = 0;
  const vertexIds = new Map(), edgeUses = new Map();
  function id(point) {
    if (!vertexIds.has(point)) vertexIds.set(point, vertexIds.size);
    return vertexIds.get(point);
  }
  for (const {points} of mesh.faces) {
    for (let i = 0; i < points.length; i++) {
      const a = id(points[i]), b = id(points[(i + 1) % points.length]);
      const key = Math.min(a, b) + '/' + Math.max(a, b);
      const uses = edgeUses.get(key) || [];
      uses.push(a < b);
      edgeUses.set(key, uses);
    }
    const [a, ...others] = points;
    for (let i = 1; i < others.length; i++) {
      const b = others[i - 1], c = others[i];
      area += Math.hypot(...cross(sub(b, a), sub(c, a))) / 2;
      volume += dot(a, cross(b, c)) / 6;
    }
  }
  assert.ok([...edgeUses.values()].every(uses => uses.length === 2 && uses[0] !== uses[1]),
    'Closed faces must share each edge in opposite directions.');
  assert.ok(volume > 0, 'Closed faces must point outward.');
  return {volume, area};
}

function lineValues(section) {
  const n = section.length;
  const center = section.reduce((total, p) => total.map((v, i) => v + p[i] / n), [0, 0, 0]);
  return {center, distances: section.map(p => Math.hypot(...sub(p, center)))};
}

test('world-space volumes and exposed surfaces agree with independent mesh checks', () => {
  let seed = 0x474c5351;
  const next = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32;

  for (let i = 0; i < 150; i++) {
    const r = .5 + next() * 9, h = .8 + next() * 13;
    const d = .6 + next() * 8, factor = .12 + next() * .76, shift = next() * 12 - 6;
    const cylinder = solids.cylinder(r, h), oblique = solids.cylinder(r, h, shift);
    const cone = solids.cone(r, h), frustum = solids.cone(r, h, r * factor);
    const pyramid = solids.pyramid(r, h, d), truncated = solids.pyramid(r, h, d, factor, [shift, -shift / 2]);
    const sphere = solids.sphere(r), dome = solids.hemisphere(r);

    for (const mesh of [cylinder, oblique, cone, frustum, pyramid, truncated, sphere, dome]) {
      const independent = meshMeasures(mesh);
      const tolerance = mesh === pyramid || mesh === truncated ? 1e-8 : .012;
      near(independent.volume, mesh.volume, tolerance);
      if (mesh.area !== null) near(independent.area, mesh.area, tolerance);
      near(length(mesh.dimensions.height), mesh.height);
    }
    near(cylinder.volume, Math.PI * h * r ** 2);
    near(cylinder.lateralArea, 2 * Math.PI * r * h);
    near(oblique.volume, cylinder.volume);
    assert.equal(oblique.area, null);
    near(cone.volume, cylinder.volume / 3);
    near(cone.lateralArea, Math.PI * r * Math.hypot(r, h));
    near(frustum.volume, (Math.PI * r ** 2 * h / (1 - factor)) * (1 - factor ** 3) / 3);
    near(pyramid.volume, r * d * h / 3);
    near(truncated.volume, (r * d * h / (1 - factor)) * (1 - factor ** 3) / 3);
    near(sphere.volume, 4 * Math.PI * r ** 3 / 3);
    near(dome.volume * 2, sphere.volume);
    near(dome.area - dome.baseArea, sphere.area / 2);

    const t = next();
    const obliqueSlice = lineValues(oblique.section(t));
    near(obliqueSlice.center[0], shift * (t - .5));
    near(obliqueSlice.center[1], h * (t - .5));
    obliqueSlice.distances.forEach(distance => near(distance, r));
    lineValues(cone.section(t)).distances.forEach(distance => near(distance, r * (1 - t)));
    const sphereY = r * (2 * t - 1);
    lineValues(sphere.section(t)).distances.forEach(distance => near(distance ** 2 + sphereY ** 2, r ** 2));
    const pyramidSlice = truncated.section(t);
    near(Math.abs(pyramidSlice[1][0] - pyramidSlice[0][0]), r * (1 - t + t * factor));
    near(length(cone.dimensions.slantHeight), cone.slantHeight);
    near(length(truncated.dimensions.slantHeight), truncated.faceSlants[2]);
  }
});

test('stand-alone solids reject invalid dimensions and project bounded geometric sections', () => {
  assert.throws(() => solids.cylinder(0, 3), RangeError);
  assert.throws(() => solids.cylinder(2, 0), RangeError);
  assert.throws(() => solids.cone(3, 2, -1), RangeError);
  assert.throws(() => solids.pyramid(2, 3, 4, 1.1), RangeError);
  assert.throws(() => solids.sphere(Infinity), RangeError);
  const cylinder = solids.cylinder(4, 7, 2);
  const dome = solids.hemisphere(3);
  assert.deepEqual(cylinder.section(-1), cylinder.section(0));
  assert.deepEqual(cylinder.section(1.8), cylinder.section(1));
  assert.throws(() => dome.section(NaN), RangeError);
  assert.equal(dome.section(1).length, 1);

  for (const view of [GeometryRenderer.isometric, {yaw: 0, pitch: 0, zoom: 1}, {yaw: 1.2, pitch: .7, zoom: 1}]) {
    const art = solids.draw([{mesh: cylinder, offset: [-5, 0, 0]}, {mesh: dome, offset: [5, 0, 0]}], {
      camera: view, scale: 19, sections: [{points: cylinder.section(.45)}],
      dimensions: [{a: [0, 0, 0], b: [0, 2, 0], text: 'h & r', dash: true}]
    });
    assert.doesNotMatch(art, /NaN|Infinity/);
    assert.match(art, /data-solid-section/);
    assert.match(art, /data-solid-dimension/);
    assert.match(art, /h &amp; r/);
    const visible = art.match(/data-solid-face/g).length;
    assert.ok(visible > 0 && visible < cylinder.faces.length + dome.faces.length);
  }
});

test('open hollow cylinders have a continuous bore and outward-oriented material faces', () => {
  assert.throws(() => solids.hollowCylinder(3, 3, 5), RangeError);
  assert.throws(() => solids.hollowCylinder(3, 0, 5), RangeError);
  for (const r of [3, 5, 7, 9]) {
    for (const inner of [1, r / 2, r - 1]) {
      for (const h of [2, 8, 12]) {
        const mesh = solids.hollowCylinder(r, inner, h);
        const independent = meshMeasures(mesh);
        const annularArea = Math.PI * (r - inner) * (r + inner);
        const surfaceArea = 2 * annularArea + 2 * Math.PI * (r + inner) * h;
        near(mesh.volume, annularArea * h);
        near(mesh.area, surfaceArea);
        near(independent.volume, mesh.volume, .004);
        near(independent.area, mesh.area, .004);
        for (const station of [0, .37, 1]) {
          const {outer, inner: bore} = mesh.section(station);
          lineValues(outer).distances.forEach(distance => near(distance, r));
          lineValues(bore).distances.forEach(distance => near(distance, inner));
          near(lineValues(bore).center[1], (station - .5) * h);
        }
      }
    }
  }
});
