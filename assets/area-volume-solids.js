/* Exact solid measures and world-space meshes for the area and volume chapters. */
(function (root) {
  'use strict';

  const cameraRenderer = root.GeometryRenderer;
  const segments = 48;
  const latitudes = 20;
  const color = {
    base: '#73c1b8', lateral: [152, 191, 217], outline: '#314e62',
    dimension: '#87512d', section: '#b96b26', paper: 'var(--lab-paper,#fff)'
  };

  function positive(value, name) {
    if (!Number.isFinite(value) || value <= 0) throw new RangeError(name + ' must be positive.');
  }

  function finite(value, name) {
    if (!Number.isFinite(value)) throw new RangeError(name + ' must be finite.');
  }

  function station(t) {
    finite(t, 'Section position');
    return Math.max(0, Math.min(1, t));
  }

  function roundRow(radius, y, x = 0) {
    if (radius === 0) return [[x, y, 0]];
    return Array.from({length: segments}, (_, i) => {
      const angle = i / segments * 2 * Math.PI;
      return [x + radius * Math.cos(angle), y, radius * Math.sin(angle)];
    });
  }

  function rectangularRow(width, depth, y, x = 0, z = 0) {
    if (width === 0) return [[x, y, z]];
    const w = width / 2, d = depth / 2;
    return [[x - w, y, z - d], [x + w, y, z - d], [x + w, y, z + d], [x - w, y, z + d]];
  }

  // Rows run from bottom to top, with each face normal pointing out of the solid.
  function closeRows(rows, smooth) {
    const faces = [];
    const bottom = rows[0], top = rows.at(-1);
    if (bottom.length > 2) faces.push({points: bottom, role: 'base'});
    if (top.length > 2) faces.push({points: [...top].reverse(), role: 'top'});
    for (let r = 1; r < rows.length; r++) {
      const lower = rows[r - 1], upper = rows[r];
      const n = Math.max(lower.length, upper.length);
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        const points = lower.length === 1 ? [lower[0], upper[i], upper[j]] :
          upper.length === 1 ? [lower[j], lower[i], upper[0]] :
            [lower[j], lower[i], upper[i], upper[j]];
        faces.push({points, role: 'lateral', smooth});
      }
    }
    return faces;
  }

  function cylinder(radius, height, shear = 0) {
    positive(radius, 'Radius'); positive(height, 'Height'); finite(shear, 'Shear');
    const half = height / 2, run = shear / 2;
    const section = t => {
      const u = station(t);
      return roundRow(radius, height * u - half, shear * u - run);
    };
    const baseArea = Math.PI * radius ** 2;
    const lateralArea = shear === 0 ? 2 * Math.PI * radius * height : null;
    return {radius, height, shear, section, faces: closeRows([section(0), section(1)], true),
      baseArea, topArea: baseArea, lateralArea, area: lateralArea === null ? null : 2 * baseArea + lateralArea,
      volume: baseArea * height,
      dimensions: {radius: [[-run, -half, 0], [radius - run, -half, 0]],
        height: [[run, -half, 0], [run, half, 0]], axis: [[-run, -half, 0], [run, half, 0]]}};
  }

  function hollowCylinder(radius, innerRadius, height) {
    positive(radius, 'Outer radius'); positive(innerRadius, 'Inner radius'); positive(height, 'Height');
    if (innerRadius >= radius) throw new RangeError('Inner radius must be smaller than the outer radius.');
    const half = height / 2;
    const section = t => {
      const y = height * station(t) - half;
      return {outer: roundRow(radius, y), inner: roundRow(innerRadius, y)};
    };
    const bottom = section(0), top = section(1), faces = [];
    for (let i = 0; i < segments; i++) {
      const j = (i + 1) % segments;
      const a = bottom.outer[i], b = bottom.outer[j], c = top.outer[i], d = top.outer[j];
      const e = bottom.inner[i], f = bottom.inner[j], g = top.inner[i], h = top.inner[j];
      faces.push(
        {points: [b, a, c, d], role: 'lateral', smooth: true},
        {points: [e, f, h, g], role: 'inner', smooth: true},
        {points: [a, b, f, e], role: 'base', smooth: true},
        {points: [d, c, g, h], role: 'top', smooth: true}
      );
    }
    const baseArea = Math.PI * (radius ** 2 - innerRadius ** 2);
    const lateralArea = 2 * Math.PI * height * (radius + innerRadius);
    return {radius, innerRadius, height, section, faces, baseArea, topArea: baseArea, lateralArea,
      area: 2 * baseArea + lateralArea, volume: baseArea * height,
      dimensions: {axis: [[0, -half, 0], [0, half, 0]]}};
  }

  function developCylinder(radius, height, progress) {
    positive(radius, 'Radius'); positive(height, 'Height');
    const t = station(progress), half = height / 2, halfWidth = Math.PI * radius;
    const bend = (1 - t) / radius, anchorZ = -radius * (1 - t);
    const sidePoint = (distance, y) => {
      if (bend === 0) return [distance, y, 0];
      const angle = bend * distance;
      return [Math.sin(angle) / bend, y, anchorZ + 2 * Math.sin(angle / 2) ** 2 / bend];
    };
    const fold = Math.PI * t / 2;
    const [rise, run] = t === 1 ? [1, 0] : [Math.sin(fold), Math.cos(fold)];
    const discPoint = (end, x, distance) => [x, end * (half + distance * rise), anchorZ + distance * run];
    const disc = end => roundRow(radius, 0).map(([x, , z]) => discPoint(end, x, radius + z));
    const lower = Array.from({length: segments + 1}, (_, i) => sidePoint(halfWidth * (2 * i / segments - 1), -half));
    const upper = lower.map(([x, , z]) => [x, half, z]);
    const faces = t === 0 ? cylinder(radius, height).faces : [
      {points: disc(-1), role: 'base', twoSided: true},
      {points: disc(1).reverse(), role: 'top', twoSided: true},
      ...Array.from({length: segments}, (_, i) => ({
        points: [lower[i + 1], lower[i], upper[i], upper[i + 1]],
        role: 'lateral', smooth: true, twoSided: true
      }))
    ];
    const baseArea = Math.PI * radius ** 2, width = 2 * halfWidth, lateralArea = width * height;
    return {radius, height, progress: t, faces, sidePoint, discPoint, lower, upper, width, lateralArea,
      area: lateralArea + 2 * baseArea};
  }

  function cone(radius, height, topRadius = 0) {
    positive(radius, 'Radius'); positive(height, 'Height'); finite(topRadius, 'Top radius');
    if (topRadius < 0) throw new RangeError('Top radius must be non-negative.');
    const half = height / 2, slantHeight = Math.hypot(height, radius - topRadius);
    const section = t => {
      const u = station(t);
      return roundRow(radius * (1 - u) + topRadius * u, height * u - half);
    };
    const baseArea = Math.PI * radius ** 2, topArea = Math.PI * topRadius ** 2;
    const lateralArea = Math.PI * (radius + topRadius) * slantHeight;
    const heightLine = [[0, -half, 0], [0, half, 0]];
    return {radius, height, topRadius, slantHeight, section, faces: closeRows([section(0), section(1)], true),
      baseArea, topArea, lateralArea, area: baseArea + topArea + lateralArea,
      volume: height * (baseArea + Math.PI * radius * topRadius + topArea) / 3,
      dimensions: {radius: [[0, -half, 0], [radius, -half, 0]],
        topRadius: [[0, half, 0], [topRadius, half, 0]], height: heightLine, axis: heightLine,
        slantHeight: [[radius, -half, 0], [topRadius, half, 0]]}};
  }

  function pyramid(width, height, depth = width, topScale = 0, topOffset = [0, 0]) {
    positive(width, 'Width'); positive(height, 'Height'); positive(depth, 'Depth');
    finite(topScale, 'Top scale');
    if (topScale < 0 || topScale > 1) throw new RangeError('Top scale must be between zero and one.');
    const [offsetX, offsetZ] = topOffset;
    finite(offsetX, 'Horizontal offset'); finite(offsetZ, 'Depth offset');
    const half = height / 2;
    const section = t => {
      const u = station(t), factor = 1 - u + topScale * u;
      return rectangularRow(width * factor, depth * factor, height * u - half, offsetX * u, offsetZ * u);
    };
    const baseArea = width * depth, topArea = baseArea * topScale ** 2;
    const dx = width * (1 - topScale) / 2, dz = depth * (1 - topScale) / 2;
    const faceSlants = [Math.hypot(height, dz + offsetZ), Math.hypot(height, dx - offsetX),
      Math.hypot(height, dz - offsetZ), Math.hypot(height, dx + offsetX)];
    const lateralArea = (1 + topScale) / 2 *
      (width * (faceSlants[0] + faceSlants[2]) + depth * (faceSlants[1] + faceSlants[3]));
    return {width, height, depth, topScale, topOffset, faceSlants, section,
      faces: closeRows([section(0), section(1)], false), baseArea, topArea, lateralArea,
      area: baseArea + topArea + lateralArea, volume: height * baseArea * (1 + topScale + topScale ** 2) / 3,
      dimensions: {width: [[-width / 2, -half, depth / 2], [width / 2, -half, depth / 2]],
        depth: [[width / 2, -half, -depth / 2], [width / 2, -half, depth / 2]],
        height: [[offsetX, -half, offsetZ], [offsetX, half, offsetZ]],
        axis: [[0, -half, 0], [offsetX, half, offsetZ]],
        // The foot lies on the supporting edge line, including oblique pyramids.
        slantHeight: [[offsetX, -half, depth / 2], [offsetX, half, offsetZ + depth * topScale / 2]]}};
  }

  function regularPyramid(sides, side, height) {
    if (!Number.isInteger(sides) || sides < 3) throw new RangeError('A regular base needs at least three sides.');
    positive(side, 'Base edge');
    positive(height, 'Height');
    const half = height / 2;
    const angleStep = 2 * Math.PI / sides;
    const circumradius = side / (2 * Math.sin(angleStep / 2));
    const apothem = side / (2 * Math.tan(angleStep / 2));
    const section = t => {
      const u = station(t), y = u * height - half;
      if (u === 1) return [[0, y, 0]];
      const r = circumradius * (1 - u);
      return Array.from({length: sides}, (_, i) => {
        const angle = Math.PI / 2 + (i - .5) * angleStep;
        return [r * Math.cos(angle), y, r * Math.sin(angle)];
      });
    };
    const base = section(0), top = section(1);
    const baseArea = sides * side * apothem / 2;
    const lateralArea = sides * side * Math.hypot(height, apothem) / 2;
    return {sides, side, height, section, faces: closeRows([base, top], false),
      baseArea, lateralArea, area: baseArea + lateralArea, volume: baseArea * height / 3,
      slantEdge: Math.hypot(height, circumradius), dimensions: {
        width: [base[0], base[1]], slantEdge: [base[0], top[0]], height: [[0, -half, 0], top[0]]
      }};
  }

  function sphericalMesh(radius, half) {
    positive(radius, 'Radius');
    const center = half ? -radius / 2 : 0;
    const low = half ? 0 : -radius;
    const height = half ? radius : 2 * radius;
    const section = t => {
      const relativeY = low + height * station(t);
      return roundRow(Math.sqrt(Math.max(0, radius ** 2 - relativeY ** 2)), center + relativeY);
    };
    const steps = half ? latitudes / 2 : latitudes;
    const rows = Array.from({length: steps + 1}, (_, i) => {
      if (i === 0) return section(0);
      if (i === steps) return section(1);
      const angle = half ? Math.PI / 2 * i / steps : -Math.PI / 2 + Math.PI * i / steps;
      return roundRow(radius * Math.cos(angle), center + radius * Math.sin(angle));
    });
    const baseArea = half ? Math.PI * radius ** 2 : 0;
    const lateralArea = (half ? 2 : 4) * Math.PI * radius ** 2;
    return {radius, height, section, faces: closeRows(rows, true), baseArea, topArea: 0,
      lateralArea, area: baseArea + lateralArea, volume: (half ? 2 : 4) * Math.PI * radius ** 3 / 3,
      dimensions: {radius: [[0, center, 0], [radius, center, 0]],
        diameter: [[-radius, center, 0], [radius, center, 0]],
        height: [[0, center + low, 0], [0, center + radius, 0]]}};
  }

  const sphere = radius => sphericalMesh(radius, false);
  const hemisphere = radius => sphericalMesh(radius, true);
  const xy = point => point.slice(0, 2).map(value => value.toFixed(2)).join(',');
  const offsetPoint = (point, offset) => point.map((value, i) => value + offset[i]);

  function faceFill(points, role, camera, override) {
    if (override) return override;
    if (role !== 'lateral' && role !== 'inner') return color.base;
    const [a, b, c] = points;
    const u = b.map((v, i) => v - a[i]), v = c.map((x, i) => x - a[i]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const magnitude = Math.hypot(...normal);
    const [x, y, z] = cameraRenderer.rotate(normal, camera).map(value => value / magnitude);
    const light = Math.max(.72, Math.min(1.13, .89 - .12 * x + .09 * y - .1 * z)) * (role === 'inner' ? .79 : 1);
    return `rgb(${color.lateral.map(channel => Math.round(channel * light)).join(',')})`;
  }

  function visibleFaces(mesh, offset, camera, tint, opacity) {
    const ids = new Map(), edges = new Map();
    const pointId = point => {
      if (!ids.has(point)) ids.set(point, ids.size);
      return ids.get(point);
    };
    const faces = mesh.faces.map(face => {
      const points = face.points.map(point => offsetPoint(point, offset));
      const visible = face.twoSided || cameraRenderer.facesViewer(points, camera);
      const record = {points, role: face.role, smooth: face.smooth, visible, opacity: opacity * (face.opacity ?? 1), edges: []};
      for (let i = 0; i < face.points.length; i++) {
        const j = (i + 1) % face.points.length;
        const a = pointId(face.points[i]), b = pointId(face.points[j]);
        const key = Math.min(a, b) + ':' + Math.max(a, b);
        if (!edges.has(key)) edges.set(key, []);
        const edge = edges.get(key);
        edge.push(record);
        record.edges.push({adjacent: edge, a: points[i], b: points[j]});
      }
      if (visible) {
        record.depth = cameraRenderer.depth(points, camera);
        record.fill = faceFill(points, face.role, camera, tint);
      }
      return record;
    });
    return faces.filter(face => face.visible);
  }

  function draw(solids, {scale = 20, width = 640, height = 360, camera = cameraRenderer.isometric,
    dimensions = [], sections = [], faceOrder} = {}) {
    const project = point => cameraRenderer.project(point, camera, width / 2, height / 2, scale);
    const faces = solids.flatMap(({mesh, offset = [0, 0, 0], tint, opacity = 1}) =>
      visibleFaces(mesh, offset, camera, tint, opacity));
    const art = faces.sort((a, b) => (faceOrder ? faceOrder[a.role] - faceOrder[b.role] : 0) || b.depth - a.depth).map(face => {
      const surface = `<polygon data-solid-face="${face.role}" points="${face.points.map(p => xy(project(p))).join(' ')}" fill="${face.fill}" stroke="${face.fill}" stroke-width=".65"/>`;
      const borders = face.edges.filter(({adjacent}) => {
        const other = adjacent.find(candidate => candidate !== face);
        return !other || !other.visible || !face.smooth || other.role !== face.role;
      }).map(({a, b}) => `M${xy(project(a))}L${xy(project(b))}`).join('');
      return `<g opacity="${face.opacity}">${surface}${borders ? `<path d="${borders}" fill="none" stroke="${color.outline}" stroke-width="1.65" stroke-linecap="round"/>` : ''}</g>`;
    });
    for (const plane of sections) {
      if (plane.points.length < 3) continue;
      const fill = plane.color || color.section;
      art.push(`<polygon data-solid-section points="${plane.points.map(p => xy(project(p))).join(' ')}" fill="${fill}" fill-opacity="${plane.opacity ?? .22}" stroke="${fill}" stroke-width="2.3"${plane.dash === false ? '' : ' stroke-dasharray="6 4"'}/>`);
    }
    const labels = [];
    for (const dimension of dimensions) {
      const a = project(dimension.a), b = project(dimension.b), ink = dimension.color || color.dimension;
      if (dimension.rightAngleTo) {
        const support = project(dimension.rightAngleTo);
        art.push('<path d="M' + xy(a) + 'L' + xy(support) + '" fill="none" stroke="' + ink +
          '" stroke-opacity=".6" stroke-width="1.5" stroke-dasharray="4 3"/>');
      }
      art.push(`<path data-solid-dimension d="M${xy(a)}L${xy(b)}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"${dimension.dash ? ' stroke-dasharray="7 4"' : ''}/>`);
      if (dimension.rightAngleTo) art.push(cameraRenderer.rightAngle(dimension.a, dimension.b, dimension.rightAngleTo,
        camera, width / 2, height / 2, scale, .7, ink));
      if (dimension.text === undefined || dimension.text === '') continue;
      const text = String(dimension.text);
      const labelSize = 19, margin = Math.min(width / 2, Math.max(21, text.length * 6 + 6));
      const planned = cameraRenderer.labelAnchor(a, b, dimension.dx ?? 0, dimension.dy ?? -12);
      const x = Math.min(width - margin, Math.max(margin, planned.x));
      const options = [0, -25, 25, -50, 50, -75, 75].map(shift => Math.max(18, Math.min(height - 18, planned.y + shift)));
      const y = options.find(value => labels.every(label => Math.abs(value - label.y) >= 23 || Math.abs(x - label.x) >= margin + label.margin)) ?? options[0];
      labels.push({x, y, margin});
      art.push(`<text x="${x.toFixed(2)}" y="${y.toFixed(2)}" text-anchor="middle" dominant-baseline="central" font-family="var(--font-math)" font-size="${labelSize}" fill="${ink}" paint-order="stroke" stroke="${color.paper}" stroke-width="4" stroke-linejoin="round">${root.MathRenderer.escape(text)}</text>`);
    }
    return art.join('');
  }

  root.AreaVolumeSolids = {cylinder, hollowCylinder, developCylinder, cone, pyramid, regularPyramid, sphere, hemisphere, draw};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.AreaVolumeSolids;
})(globalThis);
