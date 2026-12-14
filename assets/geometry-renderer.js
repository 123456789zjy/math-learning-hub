/* Shared orthographic camera and SVG geometry primitives. */
(function (root) {
  const isometric = Object.freeze({yaw: Math.PI / 4, pitch: -Math.atan(1 / Math.sqrt(2)), zoom: 1});

  function rotate([x, y, z], {yaw, pitch, roll = 0}) {
    const horizontal = x * Math.cos(yaw) + z * Math.sin(yaw);
    const depth = -x * Math.sin(yaw) + z * Math.cos(yaw);
    const vertical = y * Math.cos(pitch) - depth * Math.sin(pitch);
    // Rolling the camera changes which face appears lowest, never its depth.
    return [horizontal * Math.cos(roll) - vertical * Math.sin(roll),
      horizontal * Math.sin(roll) + vertical * Math.cos(roll),
      y * Math.sin(pitch) + depth * Math.cos(pitch)];
  }

  function project(point, camera, centerX, centerY, baseScale = 1) {
    const [x, y, depth] = rotate(point, camera);
    const scale = baseScale * camera.zoom;
    return [centerX + x * scale, centerY - y * scale, depth];
  }

  function depth(points, camera) {
    return points.reduce((sum, point) => sum + rotate(point, camera)[2], 0) / points.length;
  }

  function facesViewer(points, camera) {
    const projected = points.map(point => rotate(point, camera));
    return projected.reduce((sum, [x, y], i) => {
      const [nextX, nextY] = projected[(i + 1) % projected.length];
      return sum + x * nextY - nextX * y;
    }, 0) < -1e-9;
  }

  function edge(a, b) {
    return {x1: a[0], y1: a[1], x2: b[0], y2: b[1]};
  }

  function labelAnchor(a, b, dx = 0, dy = 0) {
    return {x: (a[0] + b[0]) / 2 + dx, y: (a[1] + b[1]) / 2 + dy};
  }

  function rightAngle(foot, heightEndpoint, baseEndpoint, camera, centerX, centerY, scale,
    sizeWorld = .65, stroke = 'currentColor') {
    const up = heightEndpoint.map((value, i) => value - foot[i]);
    const along = baseEndpoint.map((value, i) => value - foot[i]);
    const height = Math.hypot(...up), run = Math.hypot(...along);
    if (height < 1e-9 || run < 1e-9 ||
      Math.abs(up.reduce((sum, value, i) => sum + value * along[i], 0)) > height * run * 1e-8) return '';
    const size = Math.min(sizeWorld, height * .35, run * .35);
    const a = up.map(value => value * size / height);
    const b = along.map(value => value * size / run);
    const at = vector => project(foot.map((value, i) => value + vector[i]), camera, centerX, centerY, scale);
    const origin = at([0, 0, 0]), p = at(a), q = at(b), corner = at(a.map((value, i) => value + b[i]));
    const spread = Math.abs((p[0] - origin[0]) * (q[1] - origin[1]) - (p[1] - origin[1]) * (q[0] - origin[0]));
    const fullSide = size * scale * camera.zoom;
    const xy = point => point.slice(0, 2).map(value => value.toFixed(2)).join(',');
    if (spread < Math.max(8, fullSide ** 2 * .14)) {
      return '<text data-right-angle="edge-on" x="' + (origin[0] - 9).toFixed(2) + '" y="' +
        (origin[1] - 8).toFixed(2) + '" text-anchor="end" font-size="18" fill="' + stroke + '">⊥</text>';
    }
    return '<path data-right-angle="square" d="M' + xy(p) + 'L' + xy(corner) + 'L' + xy(q) +
      '" fill="none" stroke="' + stroke + '" stroke-width="2.3" stroke-linejoin="round"/>';
  }

  root.GeometryRenderer = {isometric, rotate, project, depth, facesViewer, edge, labelAnchor, rightAngle};
})(typeof window === 'undefined' ? globalThis : window);
