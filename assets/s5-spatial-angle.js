/* A cable, its orthogonal projection, and the angle in their common vertical plane. */
(function (root) {
  'use strict';

  const G = root.GeometryRenderer, P = root.S1Planar, M = root.MathRenderer;
  const width = 500, height = 336, floorRadius = 8.5;
  const ink = '#213d51', ground = '#14766e', mast = '#945025', cable = '#365e8e', angleInk = '#6d448d';
  const home = {yaw: -.10, pitch: -.57, zoom: 1};
  const rad = value => value * Math.PI / 180;
  const deg = value => value * 180 / Math.PI;
  const wrap = angle => (angle % 360 + 360) % 360;
  const rounded = value => Number(value.toFixed(2));
  const caption = (u, labels) => '<p class="lab-caption">' + M.escape(u.t(...labels)) + '</p>';
  const asPoint = p => p.slice(0, 2).map(v => v.toFixed(2)).join(',');
  const initial = () => ({h: 3, run: 4, bearing: 35, candidate: null, camera: home});

  function geometry({h, run, bearing}) {
    // In the renderer’s top view, +x is north and −z is clockwise east.
    const c = Math.cos(rad(bearing)), s = -Math.sin(rad(bearing));
    return {
      H: [0, 0, 0], Q: [0, h, 0], P: [run * c, 0, run * s],
      J: [run * c / 2 - 2.4 * s, 0, run * s / 2 + 2.4 * c],
      angle: Math.atan2(h, run), length: Math.hypot(h, run)
    };
  }

  function frame(camera) {
    const vertical = Math.abs(G.rotate([0, 1, 0], camera)[1]);
    const foreAft = Math.hypot(G.rotate([1, 0, 0], camera)[1], G.rotate([0, 0, 1], camera)[1]);
    const floorExtent = floorRadius * foreAft, upperExtent = Math.max(6 * vertical, floorExtent);
    const scale = Math.min((width - 66) / (2 * floorRadius), (height - 64) / (floorExtent + upperExtent));
    const cx = width / 2, cy = (height + scale * (upperExtent - floorExtent)) / 2;
    return {cx, cy, scale, project: p => G.project(p, camera, cx, cy, scale)};
  }

  function move(state, key, point) {
    if (key !== 'P' || !Array.isArray(point) || !point.slice(0, 2).every(Number.isFinite) || point.length < 2) return state;
    const view = frame(state.camera), xUnit = view.project([1, 0, 0]), zUnit = view.project([0, 0, 1]);
    const ax = xUnit[0] - view.cx, ay = xUnit[1] - view.cy, bx = zUnit[0] - view.cx, by = zUnit[1] - view.cy;
    const tx = point[0] - view.cx, ty = point[1] - view.cy;
    const det = ax * by - ay * bx;
    let x, z;
    if (Math.abs(det) > .07 * view.scale ** 2) {
      x = (tx * by - ty * bx) / det;
      z = (ax * ty - ay * tx) / det;
    } else {
      // At floor level, keep the hidden depth and move in the visible horizontal direction.
      const anchor = geometry(state).P, delta = tx - ax * anchor[0] - bx * anchor[2];
      const horizontal = ax * ax + bx * bx;
      x = anchor[0] + delta * ax / horizontal;
      z = anchor[2] + delta * bx / horizontal;
    }
    const distance = Math.hypot(x, z);
    const run = rounded(P.clamp(distance, 2, 8));
    const bearing = distance < .000001 ? state.bearing : wrap(Math.round(deg(Math.atan2(-z, x))));
    return run === state.run && bearing === state.bearing ? state : {...state, run, bearing};
  }

  function orbit(state, dx, dy) {
    if (![dx, dy].every(Number.isFinite) || (!dx && !dy)) return state;
    return {...state, camera: {yaw: state.camera.yaw - dx * .012,
      pitch: P.clamp(state.camera.pitch - dy * .012, -Math.PI / 2, 0), zoom: 1}};
  }

  function act(state, key, raw) {
    if (key === 'endpoint') {
      if (!['H', 'J'].includes(raw) || raw === state.candidate) return state;
      return {...state, candidate: raw};
    }
    if (key === 'reset-camera') return {...state, camera: home};
    if (key === 'section-view') return {...state, camera: {yaw: -rad(state.bearing), pitch: 0, zoom: 1}};
    if (key === 'quarter-turn') return {...state, bearing: wrap(state.bearing + 90)};
    if (!['h', 'run', 'bearing'].includes(key) || raw === '' || raw === null || !Number.isFinite(Number(raw))) return state;
    const value = Number(raw);
    const next = key === 'bearing' ? wrap(Math.round(value)) :
      key === 'h' ? P.clamp(Math.round(value * 2) / 2, 1, 6) : rounded(P.clamp(value, 2, 8));
    return state[key] === next ? state : {...state, [key]: next};
  }

  function segment(a, b, color, weight = 2, dash = '', attrs = '') {
    return '<path ' + attrs + ' d="M' + asPoint(a) + 'L' + asPoint(b) + '" fill="none" stroke="' + color +
      '" stroke-width="' + weight + '" stroke-linecap="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
  }

  function text(p, value, dx, dy, size = 18, color = ink) {
    return '<text x="' + (p[0] + dx).toFixed(2) + '" y="' + (p[1] + dy).toFixed(2) +
      '" fill="' + color + '" text-anchor="middle" dominant-baseline="central" font-family="var(--font-math)" font-size="' +
      size + '" paint-order="stroke" stroke="white" stroke-width="4" stroke-linejoin="round">' + M.escape(value) + '</text>';
  }

  function spot(p, color, r = 5) {
    return '<circle cx="' + p[0].toFixed(2) + '" cy="' + p[1].toFixed(2) + '" r="' + r + '" fill="' + color + '"/>';
  }

  function floor(view) {
    const at = view.project, rim = [];
    for (let angle = 0; angle < 360; angle += 5) {
      rim.push(at([floorRadius * Math.cos(rad(angle)), 0, floorRadius * Math.sin(rad(angle))]));
    }
    let markup = '<polygon points="' + rim.map(asPoint).join(' ') + '" fill="#edf5f4" stroke="#a9c1be" stroke-width="1.5"/>';
    for (let i = -8; i <= 8; i += 2) {
      const k = Math.sqrt(floorRadius ** 2 - i ** 2);
      markup += segment(at([i, 0, -k]), at([i, 0, k]), '#c5d9d5', 1.1) +
        segment(at([-k, 0, i]), at([k, 0, i]), '#c5d9d5', 1.1);
    }
    return markup;
  }

  function arcPoints(s, g) {
    const radius = Math.min(1.35, s.run * .43), c = g.P[0] / s.run, z = g.P[2] / s.run;
    return Array.from({length: 25}, (_, i) => {
      const theta = g.angle * i / 24;
      return [g.P[0] - radius * c * Math.cos(theta), radius * Math.sin(theta), g.P[2] - radius * z * Math.cos(theta)];
    });
  }

  // Place text in diagram coordinates after projection. A vertical mast can collapse to
  // one screen point even though its endpoints remain distinct in space.
  function labelPlacer(points, foot, marker) {
    const occupied = points.map(([point, r]) => ({x: point[0], y: point[1], w: r, h: r}));
    if (marker.includes('edge-on')) {
      occupied.push({x: foot[0] - 19, y: foot[1] - 13, w: 14, h: 15});
    } else if (marker) {
      occupied.push({x: foot[0], y: foot[1] - 6, w: 19, h: 22});
    }
    const directions = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
    return (at, value, preferred, size = 18, color = ink) => {
      const w = Math.max(size * .55, value.length * size * .32) + 3, h = size * .65 + 2;
      const first = directions.findIndex(([x, y]) => x === preferred[0] && y === preferred[1]);
      for (const gap of [5, 13, 23, 36, 54, 75]) {
        for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
          const [dx, dy] = directions[(first + turn + 8) % 8];
          const x = at[0] + dx * (w + gap), y = at[1] + dy * (h + gap);
          if (x < w || x > width - w || y < h || y > height - h) continue;
          if (occupied.some(b => Math.abs(x - b.x) < w + b.w + 2 && Math.abs(y - b.y) < h + b.h + 2)) continue;
          occupied.push({x, y, w, h});
          const leader = gap >= 13 ? segment(at, [x - dx * w, y - dy * h], color, 1) : '';
          return leader + text([x, y], value, 0, 0, size, color);
        }
      }
      // Every obstacle is local to the cable; a perimeter row remains available at cramped angles.
      for (let x = w + 6; x < width - w; x += 2 * w + 5) {
        const y = h + 4;
        if (!occupied.some(b => Math.abs(x - b.x) < w + b.w + 2 && Math.abs(y - b.y) < h + b.h + 2)) {
          occupied.push({x, y, w, h});
          return segment(at, [x, y + h], color, 1) + text([x, y], value, 0, 0, size, color);
        }
      }
      return '';
    };
  }

  function choice(u, p, name, selected, label) {
    const action = M.escape(u.t('選 ' + name + ' 作終點', 'Choose ' + name + ' as the endpoint'));
    return '<g data-lab-action="endpoint" data-value="' + name + '" tabindex="0" role="button" aria-label="' + action +
      '" aria-pressed="' + (selected === name) + '" style="cursor:pointer"><circle cx="' + p[0] + '" cy="' + p[1] +
      '" r="21" fill="transparent"/><circle cx="' + p[0] + '" cy="' + p[1] +
      '" r="6" fill="white" stroke="' + ink + '" stroke-width="2.5"/>' + label + '</g>';
  }

  function diagram(state, u) {
    const g = geometry(state), view = frame(state.camera), at = view.project;
    const p = at(g.P), h = at(g.H), q = at(g.Q), j = at(g.J);
    const aria = labels => M.escape(u.t(...labels));
    const marker = u.visible('projection')
      ? G.rightAngle(g.H, g.Q, g.P, state.camera, view.cx, view.cy, view.scale, .58, ground) : '';
    const place = labelPlacer([[p, 10], [h, 7], [q, 6], [j, 7]], h, marker);
    const qLabel = place(q, 'Q', [0, -1]), hLabel = place(h, 'H', [-1, 1]);
    const pLabel = place(p, 'P', [p[0] >= h[0] ? 1 : -1, 1]);
    const jLabel = place(j, 'J', [j[0] >= h[0] ? 1 : -1, 1]);
    const north = place(at([floorRadius, 0, 0]), 'N', [0, -1], 15, ground);
    const heightMid = [(q[0] + h[0]) / 2, (q[1] + h[1]) / 2];
    const foreshortened = Math.abs(q[1] - h[1]) < 14;
    const dimension = place(heightMid, (foreshortened ? 'QH = ' : '') + state.h + ' m', [p[0] > h[0] ? -1 : 1, 0], 16, mast);
    let background = '<rect width="' + width + '" height="' + height + '" fill="transparent"/>' + floor(view) + north;
    if (u.visible('projection')) {
      background += '<g data-lab-result data-evidence="projection"><polygon points="' + [p, q, h].map(asPoint).join(' ') +
        '" fill="#2c9a8b" fill-opacity=".20"/>' + segment(p, h, ground, 4, '', 'data-projection="PH"') +
        segment(q, h, mast, 5, '6 4') +
        marker + '</g>';
    }
    background += segment(h, q, mast, 3, '', 'data-mast="QH"') + segment(p, q, cable, 3.8, '', 'data-cable="PQ"');
    if (state.candidate) {
      background += segment(p, state.candidate === 'H' ? h : j, state.candidate === 'H' ? ground : '#9a4b35',
        2.5, '5 5', 'data-trial="P' + state.candidate + '"');
    }
    if (u.visible('angle')) {
      const curve = arcPoints(state, g).map(at), middle = curve[12];
      background += '<g data-lab-result data-evidence="angle"><path data-angle="QPH" d="M' + asPoint(p) + 'L' + curve.map(asPoint).join('L') +
        'Z" fill="#a881be" fill-opacity=".26" stroke="' + angleInk + '" stroke-width="1.8"/>' +
        place(middle, 'θ', [middle[0] < p[0] ? -1 : 1, -1], 17, angleInk) + '</g>';
    }
    background += spot(q, mast) + qLabel + dimension;
    const orbitInstructions = aria(['拖動空白處或按方向鍵旋轉視角，按 Home 重設。', 'Drag empty space or use arrow keys to orbit. Press Home to reset the view.']);
    let body = '<g data-lab-orbit tabindex="0" role="group" aria-label="' + orbitInstructions + '">' + background + '</g>';
    body += choice(u, h, 'H', state.candidate, hLabel) + choice(u, j, 'J', state.candidate, jLabel);
    body += '<g data-lab-point="P" tabindex="0" role="group" aria-label="' + aria(['拖動地錨 P，或按方向鍵移動。', 'Drag ground anchor P or move it with the arrow keys.']) +
      '" data-x="' + p[0] + '" data-y="' + p[1] + '" data-step="7"><circle cx="' + p[0] + '" cy="' + p[1] +
      '" r="24" fill="transparent"/><circle cx="' + p[0] + '" cy="' + p[1] + '" r="9" fill="white" stroke="' + cable +
      '" stroke-width="3"/>' + spot(p, cable, 3) + pLabel + '</g>';
    return u.svg(body, ['水平地面、桅杆 HQ、拉索 PQ 及地錨 P', 'Floor, vertical mast HQ, cable PQ and movable ground anchor P'], width, height, 'group');
  }

  function render(state, u) {
    const g = geometry(state);
    const picture = caption(u, ['哪一條地面線段能用來量度拉索與地面的交角？', 'Which floor segment gives the cable’s angle with the floor?']) + diagram(state, u);
    let controls = caption(u, ['從 P 出發，點選 H 或 J 作為投影的另一端。', 'Start at P. Choose H or J as the other endpoint of the projection.']) +
      P.actions(['H', 'J'].map(name => u.button('endpoint', ['連到 ' + name, 'Join to ' + name], name, state.candidate === name)).join(''));
    if (state.candidate) {
      const result = state.candidate === 'H' ? ['PH 連接地錨和 Q 的垂足，正是 PQ 在地面上的投影。', 'PH joins the anchor to the foot directly below Q. It is the floor projection of PQ.'] :
        ['J 在地面上。從高處的 Q 垂直向下，看會到達哪一點，再選一次。', 'J lies on the floor. Drop a perpendicular from Q and try the point where it meets the floor.'];
      controls += '<p role="status" class="' + (state.candidate === 'H' ? 'upper-correct' : 'upper-incorrect') + '">' + M.escape(u.t(...result)) + '</p>';
    }
    controls += u.range('run', ['地錨與桅杆底的距離（m）', 'Anchor distance from mast foot (m)'], state.run, 2, 8, .01) +
      u.range('bearing', ['地錨方位（由北順時針，°）', 'Anchor bearing (clockwise from north, °)'], state.bearing, 0, 360) +
      u.range('h', ['桅杆高度（m）', 'Mast height (m)'], state.h, 1, 6, .5) +
      P.actions(u.button('quarter-turn', ['繞桅杆轉 90°', 'Move anchor a quarter turn']) +
        u.button('section-view', ['正面看拉索與桅杆', 'Face the cable and mast']) + u.button('reset-camera', ['重設視角', 'Reset view'])) +
      P.actions(u.reveal('projection', ['顯示投影', 'Show projection'], ['隱藏投影', 'Hide projection']) +
        u.reveal('angle', ['量度交角', 'Measure angle'], ['隱藏交角', 'Hide angle']));
    if (u.visible('projection')) {
      controls += '<div data-lab-result>' + caption(u, ['Q 垂直投影到 H，P 已在地面上。連接兩點的投影，得到 PH。', 'Q projects vertically to H. P is already on the floor. Joining their projections gives PH.']) +
        u.math('PH = ' + state.run + ' m　 PQ ' + (Math.abs(g.length - rounded(g.length)) < 1e-9 ? '= ' : '≈ ') + rounded(g.length) + ' m') + '</div>';
    }
    if (u.visible('angle')) {
      const value = deg(g.angle), isExact = Math.abs(value - rounded(value)) < 1e-9;
      controls += '<div data-lab-result>' + caption(u, ['交角在 P，由拉索 PQ 和它的地面投影 PH 夾成。', 'The angle at P lies between the cable PQ and its floor projection PH.']) +
        u.math('tan ' + M.variable('θ') + ' = ' + M.fraction('QH', 'PH') + ' = ' + M.fraction(state.h, state.run)) +
        u.math('∠QPH = ' + M.variable('θ') + (isExact ? ' = ' : ' ≈ ') + rounded(value) + '°') + '</div>';
    }
    return P.workspace(picture, controls);
  }

  const activity = {title: ['作地面投影', 'Construct the floor projection'], initial, act, move, orbit, render};

  const labelSets = ['STFJ', 'ABHK', 'UVWL', 'CDMN', 'KRTL'];
  const triples = [[5, 12, 13], [3, 4, 5], [8, 15, 17], [7, 24, 25], [12, 5, 13], [4, 3, 5]];
  const kinds = [['projection', 'angle-name'], ['transfer', 'inclination'], ['reanchor', 'transfer']];
  const pick = (random, choices) => choices[P.integer(random, 0, choices.length - 1)];
  const norm = raw => String(raw ?? '').normalize('NFKC').trim().toUpperCase();
  const segmentName = (token, a, b) => token === a + b || token === b + a;
  const numberPattern = '(?:\\d+(?:\\.\\d+)?|\\.\\d+)(?:\\s*\\/\\s*[1-9]\\d*)?';
  const pairSyntax = new RegExp('^([A-Z]{2})(?:\\s*[,=]\\s*|\\s+)(' + numberPattern + ')\\s*(?:M)?$');
  const degreesSyntax = new RegExp('^(' + numberPattern + ')\\s*°?$');

  function questionFigure(names, h, run, length, kind) {
    return u => {
      const [high, anchor, foot, other] = names;
      const targetLength = Math.max(h, run), scale = 150 / targetLength;
      const view = p => G.project(p, {yaw: .25, pitch: -.45, zoom: 1}, 115, 167, scale);
      const a = view([0, h, 0]), b = view([run, 0, 0]), f = view([0, 0, 0]), j = view([run * .50, 0, run * .60]);
      const patch = [[-.25, -.30], [1.15, -.30], [1.15, .80], [-.25, .80]].map(([x, z]) => view([x * run, 0, z * run]));
      let body = '<polygon points="' + patch.map(asPoint).join(' ') + '" fill="#edf5f4" stroke="#b3c9c5" stroke-width="1.5"/>' +
        segment(a, f, mast, 3) + segment(a, b, cable, 3.5);
      if (['inclination', 'transfer', 'reanchor'].includes(kind)) {
        const midpoint = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        body += text(midpoint(a, f), h + ' m', -27, 0, 17, mast) + text(midpoint(a, b), length + ' m', 23, -12, 17, cable);
      }
      for (const [point, name, dx, dy] of [[a, high, -6, -12], [b, anchor, 12, 7], [f, foot, -13, 8], [j, other, 8, 13]]) {
        body += spot(point, ink, 3.7) + text(point, name, dx, dy);
      }
      return u.svg(body, ['地面、垂直桅杆與拉索', 'Floor with vertical mast and cable'], 370, 220);
    };
  }

  function makeQuestion(random, level, forcedKind, canonical = false) {
    const kind = forcedKind || pick(random, kinds[level]), names = canonical ? labelSets[0] : pick(random, labelSets);
    const [high, anchor, foot] = names, [h, run, length] = canonical ? triples[0] : pick(random, triples);
    const segment = anchor + foot, cableName = high + anchor, drop = high + foot, angle = high + anchor + foot;
    const setup = ['拉索 ' + cableName + ' 在 ' + anchor + ' 接觸地面，' + high + ' 在地面點 ' + foot + ' 的正上方。',
      'Cable ' + cableName + ' meets the floor at ' + anchor + '. ' + high + ' is vertically above floor point ' + foot + '.'];
    const givens = [cableName + ' = ' + length + ' m，' + drop + ' = ' + h + ' m。', cableName + ' = ' + length + ' m and ' + drop + ' = ' + h + ' m.'];
    const explain = [high + ' 垂直投影到 ' + foot + '，' + anchor + ' 已在地面上。故投影是 ' + segment + '。',
      high + ' projects to ' + foot + ', while ' + anchor + ' stays on the floor. The projection is ' + segment + '.'];
    const hint = ['保留地面上的端點；把另一端垂直投影到地面。', 'Keep the endpoint already on the floor. Drop the other endpoint perpendicularly to the floor.'];
    const join = (...parts) => [0, 1].map(i => parts.map(part => part[i]).filter(Boolean).join(' '));
    let prompt, solution, grade, answer, diagnose = () => hint;
    if (kind === 'projection') {
      prompt = join(setup, ['寫出拉索在地面上的投影線段，以兩個字母作答。', 'Name the floor projection of the cable using two letters.']);
      solution = explain;
      answer = segment;
      grade = raw => segmentName(norm(raw), anchor, foot);
    } else if (kind === 'angle-name') {
      prompt = join(setup, ['用三個字母寫出拉索與地面的交角。', 'Name the angle between the cable and the floor using three letters.']);
      solution = join(explain, ['兩射線在 ' + anchor + ' 相交，故交角為 ∠' + angle + '。', 'The two rays meet at ' + anchor + ', so the angle is ∠' + angle + '.']);
      answer = angle;
      grade = raw => [angle, foot + anchor + high].includes(norm(raw).replace(/^∠\s*/, ''));
      diagnose = () => ['交角的頂點是拉索與地面的交點。把該點的字母寫在中間。', 'The vertex is where the cable meets the floor. Put that letter in the middle.'];
    } else if (kind === 'inclination') {
      const angleDegrees = Math.round(deg(Math.asin(h / length)) * 10) / 10;
      prompt = join(setup, givens, ['求拉索與地面的交角，以度表示，取至最接近的 0.1°。', 'Find the angle between the cable and the floor, to the nearest 0.1°.']);
      answer = angleDegrees;
      grade = raw => { const match = norm(raw).match(degreesSyntax); return !!match && P.gradeNumber(match[1], angleDegrees); };
      solution = join(explain, ['∠' + angle + ' 的對邊長 ' + h + ' m，斜邊長 ' + length + ' m，故 sin ∠' + angle + ' = ' + h + ' ÷ ' + length + '，交角約為 ' + angleDegrees + '°。',
        'For ∠' + angle + ', the opposite side is ' + h + ' m and the hypotenuse is ' + length + ' m. Its sine is ' + h + ' ÷ ' + length + ', giving ' + angleDegrees + '°.']);
      diagnose = () => ['在地面端點量角，以垂直高度除以拉索長度求該角的正弦。', 'Use the angle at the ground anchor. Its sine is the vertical height divided by the cable length.'];
    } else {
      const extra = kind === 'reanchor' ? ['把地錨繞桅杆移動 90°，高度和拉索長度保持不變。', 'Move the anchor a quarter turn around the mast, keeping the mast height and the cable length fixed.'] : ['', ''];
      prompt = join(setup, givens, extra, ['寫出地面投影的兩個端點字母及其長度（m），以逗號分隔。', 'Enter the two-letter floor projection and its length in metres, separated by a comma.']);
      answer = segment + ', ' + run;
      grade = raw => {
        const match = norm(raw).match(pairSyntax);
        return !!match && segmentName(match[1], anchor, foot) && P.gradeNumber(match[2], run);
      };
      diagnose = raw => {
        const match = norm(raw).match(pairSyntax);
        if (!match) return ['先寫兩個端點字母，再寫逗號及長度（m）。', 'Enter two endpoint letters, a comma, and the length in metres.'];
        if (!segmentName(match[1], anchor, foot)) return hint;
        if (P.gradeNumber(match[2], h)) return ['這是垂直高度。所求線段沿地面，與垂直高度成直角。', 'That is the vertical drop. The requested segment lies on the floor, perpendicular to the drop.'];
        if (P.gradeNumber(match[2], length)) return ['這是拉索長度。它是直角三角形的斜邊，地面投影較短。', 'That is the cable length. The cable is the hypotenuse, and the floor projection is shorter.'];
        return ['以畢氏定理求地面一邊，先從斜邊長的平方減去垂直高度的平方。', 'Use Pythagoras. Subtract the squared vertical height from the squared cable length.'];
      };
      solution = join(explain, [segment + '² = ' + length + '² − ' + h + '² = ' + run ** 2 + '，所以 ' + segment + ' = ' + run + ' m。',
        segment + '² = ' + length + '² − ' + h + '² = ' + run ** 2 + ', so ' + segment + ' = ' + run + ' m.']);
      if (kind === 'reanchor') solution = join(solution, ['轉向時，直角三角形的斜邊與垂直邊保持不變，因此地面距離亦不變。',
        'Turning preserves both the hypotenuse and the vertical leg of the right triangle, so the ground distance stays the same.']);
    }
    return {data: {kind, names, h, length}, prompt, solution, grade, answer, hint, diagnose, figure: questionFigure(names, h, run, length, kind)};
  }

  const attempts = [0, 0, 0];
  function practice(random, level) {
    const turn = attempts[level]++, families = kinds[level];
    return makeQuestion(random, level, families[turn % families.length], level === 1 && turn === 0);
  }
  const section = {number: 2, path: '29.2-spatial-angle', title: ['直線與平面的交角', 'Angle between a line and a plane'],
    modules: [activity], generate: makeQuestion, practice};
  const chapter = {review: false, sections: [section], models: {geometry, frame, arcPoints}};
  root.FormLabs ||= {};
  root.FormLabs.s5 ||= {};
  root.FormLabs.s5[29] = chapter;
  if (typeof module !== 'undefined' && module.exports) module.exports = chapter;
})(globalThis);
