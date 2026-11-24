/* Shared orthographic camera and SVG geometry primitives. */
(function (root) {
  const isometric = Object.freeze({yaw: Math.PI / 4, pitch: -Math.atan(1 / Math.sqrt(2)), zoom: 1});

  function rotate([x, y, z], {yaw, pitch}) {
    const horizontal = x * Math.cos(yaw) + z * Math.sin(yaw);
    const depth = -x * Math.sin(yaw) + z * Math.cos(yaw);
    return [horizontal, y * Math.cos(pitch) - depth * Math.sin(pitch),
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

  root.GeometryRenderer = {isometric, rotate, project, depth, facesViewer, edge, labelAnchor};
})(typeof window === 'undefined' ? globalThis : window);
