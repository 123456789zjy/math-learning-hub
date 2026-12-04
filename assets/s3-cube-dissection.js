/* Three rigid square pyramids with their common apex at the origin of a cube. */
(function (root) {
  'use strict';

  const P = root.S1Planar, G = root.GeometryRenderer, solids = root.AreaVolumeSolids, M = root.MathRenderer;
  const letters = ['A', 'B', 'C'];
  const colors = [
    {base: '#86cabe', outer: '#a7d7cc', cut: '#559f92'},
    {base: '#a9cce5', outer: '#c1daea', cut: '#789db9'},
    {base: '#ecd19e', outer: '#f0ddb8', cut: '#bf9a64'}
  ];
  const initialCamera = {yaw: 2.29, pitch: -.49, zoom: 1};
  const width = 500, height = 370;
  const initial = () => ({edge: 6, positions: [0, 0, 0], selected: 0, camera: initialCamera, presentation: {angle: 0}});
  const add = (p, q) => p.map((v, i) => v + q[i]);
  const cycle = ([x, y, z]) => [z, x, y];
  const xy = point => point.slice(0, 2).map(value => value.toFixed(2)).join(',');
  const along = (i, distance) => [0, 1, 2].map(axis => axis === i ? distance : 0);
  const clampInteger = (value, min, max) => Math.min(max, Math.max(min, Math.round(value)));
  const ink = '#203e50', altitudeInk = '#984304';
  const escape = M.escape;
  const note = (u, zh, en) => '<p class="lab-caption">' + escape(u.t(zh, en)) + '</p>';

  function piece(edge, i) {
    const orient = p => i === 0 ? p : i === 1 ? cycle(p) : cycle(cycle(p));
    const apex = [0, 0, 0];
    const base = [[edge, 0, 0], [edge, edge, 0], [edge, edge, edge], [edge, 0, edge]].map(orient);
    const centre = base[0].map((v, j) => (v + base[2][j]) / 2);
    const neighbours = [null, (i + 1) % 3, (i + 2) % 3, null];
    const faces = [{points: base, role: 'base'}];
    base.forEach((p, j) => faces.push({
      points: [apex, base[(j + 1) % 4], p],
      role: neighbours[j] === null ? 'outer' : 'cut', neighbour: neighbours[j]
    }));
    return {apex, base, centre, faces};
  }

  // Fit both ends of every rail before the drag. Its scale stays fixed throughout a gesture.
  function frame(s) {
    const meshes = letters.map((_, i) => piece(s.edge, i));
    const ends = meshes.flatMap((mesh, i) => [0, s.edge].flatMap(travel =>
      [mesh.apex, ...mesh.base].map(p => G.project(add(p, along(i, travel)), s.camera, 0, 0))));
    const xs = ends.map(p => p[0]), ys = ends.map(p => p[1]);
    const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...ys), bottom = Math.max(...ys);
    const scale = Math.min(38, (width - 78) / (right - left), (height - 66) / (bottom - top));
    const cx = (width - scale * (left + right)) / 2, cy = (height - scale * (top + bottom)) / 2;
    const project = p => G.project(p, s.camera, cx, cy, scale);
    const rails = meshes.map((mesh, i) => [project(mesh.centre), project(add(mesh.centre, along(i, s.edge)))]);
    return {meshes, rails, scale, cx, cy, project};
  }

  function place(s, i, position) {
    if (!Number.isInteger(i) || i < 0 || i > 2 || !Number.isFinite(position)) return s;
    const next = clampInteger(position, 0, 100);
    if (s.positions[i] === next && s.selected === i) return s;
    const positions = s.positions.slice();
    positions[i] = next;
    return {...s, selected: i, positions};
  }

  function move(s, key, point) {
    const i = letters.indexOf(key);
    if (i < 0 || !point.every(Number.isFinite)) return s;
    const [a, b] = frame(s).rails[i];
    const dx = b[0] - a[0], dy = b[1] - a[1], squared = dx * dx + dy * dy;
    if (squared < 16) return place(s, i, s.positions[i]);
    return place(s, i, 100 * ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / squared);
  }

  function act(s, key, raw) {
    if (key === 'reset-camera') return {...s, camera: initialCamera};
    if (key === 'select-piece') {
      const i = letters.indexOf(raw);
      return i < 0 || s.selected === i ? s : {...s, selected: i};
    }
    if (raw === '' || raw == null || !Number.isFinite(Number(raw))) return s;
    const value = Number(raw);
    if (key === 'travel') return place(s, s.selected, value);
    if (key === 'edge') {
      const edge = clampInteger(value, 3, 9);
      return edge === s.edge ? s : {...s, edge};
    }
    if (key === 'turn') {
      const angle = clampInteger(value, 0, 240);
      return angle === s.presentation.angle ? s : {...s, presentation: {angle}};
    }
    return s;
  }

  function orbit(s, dx, dy) {
    if (![dx, dy].every(Number.isFinite) || (!dx && !dy)) return s;
    return {...s, camera: {...s.camera, yaw: s.camera.yaw - dx * .012, pitch: s.camera.pitch - dy * .012}};
  }

  function line(a, b, color, weight, dash = '') {
    return '<path d="M' + xy(a) + 'L' + xy(b) + '" fill="none" stroke="' + color + '" stroke-width="' +
      weight + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }

  function label(p, text, size = 16, color = ink) {
    return '<text x="' + p[0].toFixed(2) + '" y="' + p[1].toFixed(2) +
      '" text-anchor="middle" dominant-baseline="central" font-family="var(--font-math)" font-size="' +
      size + '" fill="' + color + '" stroke="white" stroke-width="4" paint-order="stroke" stroke-linejoin="round">' +
      escape(text) + '</text>';
  }

  function handle(u, s, i, p) {
    const name = u.t('拖動 ' + letters[i] + ' 塊', 'Drag piece ' + letters[i]);
    return '<g data-lab-point="' + letters[i] + '" tabindex="0" role="slider" aria-label="' + escape(name) +
      '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + s.positions[i] + '" aria-valuetext="' +
      escape(u.t('拉出 ' + s.positions[i] + '%', s.positions[i] + '% out')) + '" data-x="' + p[0] + '" data-y="' + p[1] +
      '" data-step="8" transform="translate(' + xy(p) + ')"><circle r="25" fill="transparent"/>' +
      '<circle r="13" fill="#fff" stroke="' + ink + '" stroke-width="' + (i === s.selected ? 3 : 1.5) +
      '"/><text text-anchor="middle" dominant-baseline="central" fill="' + ink +
      '" font-size="16" font-weight="700">' + letters[i] + '</text></g>';
  }

  function cubeDiagram(u, s) {
    const f = frame(s), offset = i => along(i, s.edge * s.positions[i] / 100);
    const current = i => f.project(add(f.meshes[i].centre, offset(i)));
    const order = [0, 1, 2].sort((a, b) => G.depth([along(b, 1)], s.camera) - G.depth([along(a, 1)], s.camera));
    const selected = s.selected, mesh = f.meshes[selected], shift = offset(selected);
    const project = p => f.project(add(p, shift));
    let surfaces = '';
    // Each pair of solids is separated by its coordinate-bisector plane. Drawing the far side
    // of these parallel separating planes first also handles partly withdrawn pieces.
    for (const i of order) {
      for (const face of f.meshes[i].faces) {
        if (face.role === 'cut' && !s.positions[i] && !s.positions[face.neighbour]) continue;
        surfaces += solids.draw([{mesh: {faces: [face]}, offset: offset(i), tint: colors[i][face.role]}],
          {camera: s.camera, width, height, scale: f.scale});
      }
    }
    let body = '<g transform="translate(' + (f.cx - width / 2) + ' ' + (f.cy - height / 2) + ')">' + surfaces + '</g>';
    const end = f.rails[selected][1], start = f.rails[selected][0];
    body += line(start, end, ink, 1.5, '3 6');
    const edgeA = project(mesh.base[2]), edgeB = project(mesh.base[3]);
    const edgeMid = G.labelAnchor(edgeA, edgeB, 0, -10);
    body += label([edgeMid.x, edgeMid.y], s.edge + ' cm');
    if (u.visible('cube-height')) {
      const foot = mesh.base[0], top = project(mesh.apex), bottom = project(foot);
      body += '<g data-lab-result><polygon points="' + mesh.base.map(p => xy(project(p))).join(' ') +
        '" fill="#16847b" fill-opacity=".13" stroke="#14766e" stroke-width="3" stroke-dasharray="6 3"/>' +
        line(top, bottom, altitudeInk, 3.2, '7 3') +
        G.rightAngle(add(foot, shift), add(mesh.apex, shift), add(mesh.base[1], shift),
          s.camera, f.cx, f.cy, f.scale, s.edge * .13, altitudeInk) +
        '<circle cx="' + bottom[0] + '" cy="' + bottom[1] + '" r="4" fill="' + altitudeInk + '"/>' +
        label([top[0] - 10, top[1] - 10], 'O') +
        label([bottom[0] - 10, bottom[1] + 13], 'F') + '</g>';
    }
    body += order.map(i => handle(u, s, i, current(i))).join('');
    return u.orbitSvg(body, ['可拆開的正方體', 'Cube with three movable pieces'], width, height,
      ['拖動字母拉出或推回各塊，拖動空白位置或按方向鍵旋轉。', 'Drag a letter to pull or return its piece. Drag empty space or use the arrow keys to rotate.']);
  }

  // Rodrigues rotation about (1,1,1). An exact third turn cycles (x,y,z) to (z,x,y).
  function rotateDiagonal([x, y, z], angle) {
    if (angle % 120 === 0) {
      const points = [[x, y, z], [z, x, y], [y, z, x]];
      return points[angle / 120 % 3];
    }
    const t = angle * Math.PI / 180, c = Math.cos(t), k = Math.sin(t) / Math.sqrt(3);
    const shift = (x + y + z) * (1 - c) / 3;
    return [x * c + (z - y) * k + shift, y * c + (x - z) * k + shift, z * c + (y - x) * k + shift];
  }

  function rotationDiagram(u, s) {
    const angle = s.presentation.angle, next = angle > 120 ? 2 : 1;
    const mesh = piece(s.edge, 0), target = piece(s.edge, next);
    const camera = {yaw: .54, pitch: -.38, zoom: 1};
    const at = p => p.map(value => value - s.edge / 2);
    const scale = 115 / s.edge;
    const project = p => G.project(at(p), camera, 195, 106, scale);
    const drawPoint = p => rotateDiagonal(p, angle);
    const turning = {faces: mesh.faces.map(face => ({...face, points: face.points.map(p => at(drawPoint(p)))}))};
    let body = solids.draw([{mesh: turning, tint: colors[0].base, opacity: .88}], {camera, width: 390, height: 212, scale});
    const targetBase = target.base.map(project), o = project(mesh.apex), far = project(mesh.base[2]);
    body += '<g fill="none" stroke="#69478d" stroke-width="2.4" stroke-dasharray="6 4"><polygon points="' +
      targetBase.map(xy).join(' ') + '"/>' + targetBase.map(p => '<path d="M' + xy(o) + 'L' + xy(p) + '"/>').join('') + '</g>';
    body += line(o, far, ink, 2.6) + label([o[0] - 12, o[1] + 8], 'O');
    const fixed = project(target.base[0]), moving = project(drawPoint(mesh.base[0]));
    body += '<rect x="' + (fixed[0] - 6) + '" y="' + (fixed[1] - 6) +
      '" width="12" height="12" stroke="#69478d" fill="white" stroke-width="2.5"/>' +
      '<circle cx="' + moving[0] + '" cy="' + moving[1] + '" r="3.8" fill="#084f4c"/>';
    return u.svg(body, ['繞體對角線把 A 塊轉到虛線輪廓', 'Rigid rotation of A onto the dashed target'], 390, 212);
  }

  function render(s, u) {
    const heightOpen = u.visible('cube-height'), congruent = u.visible('cube-turn'), volume = u.visible('cube-volume');
    let controls = u.range('edge', ['正方體棱長（cm）', 'Cube edge (cm)'], s.edge, 3, 9) +
      P.actions(letters.map((letter, i) => u.button('select-piece', ['選 ' + letter, 'Select ' + letter], letter, i === s.selected)).join('')) +
      u.range('travel', ['拉出 ' + letters[s.selected] + ' 塊（%）', 'Pull piece ' + letters[s.selected] + ' out (%)'],
        s.positions[s.selected], 0, 100) +
      P.actions([
        u.reveal('cube-height', ['標示底面與垂足', 'Mark base and height foot'], ['隱藏底面與垂足', 'Hide base and height foot']),
        u.reveal('cube-turn', ['比較形狀', 'Compare shapes'], ['收起形狀比較', 'Hide shape comparison']),
        u.reveal('cube-volume', ['比較體積', 'Compare volumes'], ['收起體積比較', 'Hide volume comparison']),
        u.button('reset-camera', ['重設視角', 'Reset view'])
      ].join(''));
    let views = note(u, '你能從正方體拉出哪些塊？怎樣判斷它們的體積是否相等？',
      'Which pieces can you pull from this cube? How will you decide whether they have equal volume?') + cubeDiagram(u, s);
    if (heightOpen) {
      controls += '<div data-lab-result>' + note(u,
        '拼合時，三塊的頂點 O 重合。所選一塊的正方形底面已框起。垂足 F 在底面一角，底面中心在字母把手處。這是一個斜四角錐。',
        'When assembled, the three apexes meet at O. The outlined square is the selected base. The height foot F is a corner, and the letter marks the base centre. This is an oblique square pyramid.') +
        u.math(M.variable('h') + ' = OF = ' + s.edge + ' cm') + '</div>';
    }
    if (congruent) {
      views += '<div data-lab-result>' + rotationDiagram(u, s) + note(u,
        '比較拼合時的位置。虛線是 ' + (s.presentation.angle > 120 ? 'C' : 'B') + ' 塊的輪廓。讓 A 塊的圓點與虛線輪廓的方框重合。',
        'Compare the assembled positions. The dashed outline is piece ' + (s.presentation.angle > 120 ? 'C' : 'B') + '. Bring the dot on A into the square on the outline.') + '</div>';
      controls += '<div data-lab-result>' + u.range('turn', ['繞體對角線轉動 A（°）', 'Turn A about the body diagonal (°)'], s.presentation.angle, 0, 240) +
        P.actions([0, 120, 240].map((angle, i) => u.button('turn', [letters[i] + ' · ' + angle + '°', letters[i] + ' · ' + angle + '°'], angle, angle === s.presentation.angle)).join('')) +
        note(u, '每轉 120°，方形底面和頂點便與下一塊重合，所以三塊全等。', 'Each 120° turn matches the square base and apex to the next piece. The three pieces are congruent.') + '</div>';
    }
    if (volume) {
      const cube = s.edge ** 3;
      const n = M.power('cm', 3), whole = u.t('正方體', 'Cube'), one = u.t('一塊', 'One piece');
      const measure = (name, formula) => u.math('<span>' + escape(name) + '</span>　' + formula);
      const amount = cube % 3 === 0 ? String(cube / 3) : M.fraction(cube, '3');
      controls += '<div data-lab-result>' + measure(whole, M.power(String(s.edge), 3) + ' = ' + cube + ' ' + n) +
        measure(one, M.fraction('1', '3') + ' × ' + cube + ' = ' + amount + ' ' + n) +
        note(u, '三塊全等的斜四角錐剛好填滿這個正方體，每塊佔其體積的三分之一。其他角錐可用底面積 B 與垂直高度 h 求體積。',
          'These three congruent oblique pyramids fill this cube, so each occupies one third of it. For other pyramids, use the base area B and perpendicular height h.') +
        u.math(M.variable('V') + ' = ' + M.fraction(M.variable('B') + M.variable('h'), '3')) +
        u.button('module', ['比較頂點移位前後的切面', 'Compare sections after shifting the apex'], 0) + '</div>';
    }
    return P.workspace(views, controls);
  }

  function transfer(random) {
    const pick = choices => choices[P.integer(random, 0, choices.length - 1)];
    const b = pick([6, 9, 12]), d = pick([4, 5, 7]), h = pick([7, 5, 8, 9]);
    const volume = b * d * h / 3;
    const mesh = solids.pyramid(b, h, d, 0, [b / 2 + 2, 0]);
    const hint = ['先求長方形底面積。同底面、等高稜柱的體積是多少？', 'Find the rectangular base area. How much would a prism with this base and height hold?'];
    const feedback = ['保持底面與垂直高度，聯繫稜錐和稜柱的體積，再由體積倒求高度。', 'Connect the volumes of a pyramid and prism with the same base and perpendicular height, then work backwards.'];
    return {
      data: {kind: 'pyramid-transfer-height', b, d, volume}, answer: h,
      prompt: ['角錐底面為 ' + b + ' cm × ' + d + ' cm，體積為 ' + volume + ' cm³。頂點的垂足在底面外。求垂直高度（cm）。再口頭解釋：保持此高度，把頂點移至底面中心正上方，體積會怎樣改變？',
        'A pyramid has a ' + b + ' cm × ' + d + ' cm rectangular base and volume ' + volume + ' cm³. Its apex projects outside the base. Enter the perpendicular height in cm. Explain aloud what happens to the volume if the apex moves directly above the centre at the same height.'],
      figure(u) {
        const from = mesh.dimensions.height[0], to = mesh.dimensions.height[1];
        const edge = mesh.section(0)[1], dims = [{a: from, b: to, rightAngleTo: edge, text: 'h = ?', dash: true, color: altitudeInk}];
        for (const [name, length] of [['width', b], ['depth', d]]) {
          const [a, bEnd] = mesh.dimensions[name];
          dims.push({a, b: bEnd, text: length + ' cm', color: '#14766e', dy: 13});
        }
        return u.svg(solids.draw([{mesh}], {width: 440, height: 260, scale: 14, dimensions: dims}),
          ['長方形底斜角錐與底面外的垂足', 'Oblique rectangular pyramid and external height foot'], 440, 260);
      },
      grade: answer => P.gradeNumber(answer, h),
      diagnose(answer) {
        if (P.gradeNumber(answer, volume / (b * d))) return ['這個高度是把已知體積當作稜柱體積所得的。同底等高時，三個這樣的稜錐體積才等於稜柱體積。再計算高度。', 'That height treats the given volume as a prism volume. A prism with this base and height holds three pyramid volumes. Use that volume to find the height.'];
        return feedback;
      },
      hint, feedback,
      solution: ['同底等高稜柱的體積為 3 × ' + volume + ' = ' + 3 * volume + ' cm³。垂直高度為 ' + 3 * volume + ' ÷ (' + b + ' × ' + d + ') = ' + h + ' cm。橫移頂點時底面積和垂直高度皆不變，各相應平行切面的面積亦相同，所以體積不變。',
        'The matching prism holds 3 × ' + volume + ' = ' + 3 * volume + ' cm³. The height is ' + 3 * volume + ' ÷ (' + b + ' × ' + d + ') = ' + h + ' cm. Shifting the apex keeps the base and perpendicular height fixed. Sections at each corresponding height still have equal areas, so the volume is unchanged.']
    };
  }

  const activity = {title: ['拆開正方體', 'Take apart a cube'], fragment: 'cube-dissection', initial, render, act, move, orbit, presentationActions: ['turn']};
  const section = root.AreaVolumeLabs.s3.sections[0], original = section.generate;
  section.modules.push(activity);
  section.generate = (random, level) => level >= 1 && random() < .33 ? transfer(random) : original(random, level);
  if (typeof module !== 'undefined' && module.exports) module.exports = {activity, piece, frame, rotateDiagonal, transfer};
})(globalThis);
