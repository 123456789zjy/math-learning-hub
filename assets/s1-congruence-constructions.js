(function (root) {
  const G = root.S1Planar, C = G.colors, M = root.MathRenderer;
  const frame = G.frame(180, 147, 29), overlay = G.frame(320, 153, 30);
  const sides = ['left', 'right'];
  const names = {left: ['A', 'B', 'C'], right: ['P', 'Q', 'R']};
  const colors = [C.teal, C.orange, C.blue];
  const pairs = [[0, 1], [0, 2], [1, 2]];
  const criteria = [
    ['SSS', ['SSS · 邊邊邊', 'SSS · Side–side–side']],
    ['SAS', ['SAS · 邊角邊', 'SAS · Side–angle–side']],
    ['ASA', ['ASA · 角邊角', 'ASA · Angle–side–angle']],
    ['AAS', ['AAS · 角角邊', 'AAS · Angle–angle–side']],
    ['RHS', ['RHS · 直角、斜邊、直角邊', 'RHS · Right angle, hypotenuse, side']],
    ['AAA', ['AAA · 角角角', 'AAA · Angle–angle–angle']]
  ];
  const givens = {
    SSS: [{lengths: [4, 3.5, 4.5]}, {lengths: [3.5, 2.5, 4]}, {lengths: [4.5, 2, 1.5]}],
    SAS: [{lengths: [4, 3.5], a: 65}, {lengths: [3.5, 2.5], a: 105}],
    ASA: [{lengths: [4], a: 45, b: 60}, {lengths: [3.5], a: 60, b: 50}, {lengths: [4], a: 105, b: 75}],
    AAS: [{lengths: [4], a: 48, b: 64}, {lengths: [3.5], a: 62, b: 68}, {lengths: [4], a: 105, b: 75}],
    RHS: [{lengths: [3.5, 5.5]}],
    AAA: [{lengths: [], a: 45, b: 65}]
  };
  const opposite = side => side === 'left' ? 1 : -1;
  const near = (a, b, tolerance = 1e-7) => G.norm(G.sub(a, b)) < tolerance;
  const bounded = ([x, y]) => [G.clamp(x, -5.65, 5.65), G.clamp(y, -4.4, 4.7)];
  const full = point => near(point, bounded(point));
  const distance = (a, b) => G.norm(G.sub(a, b));
  const triangle = points => points?.every(p => p.every(Number.isFinite)) && G.validTriangle(points);
  const square = x => x * x;
  const fmt = v => G.number(G.round(v, 2));
  const tag = (u, copy) => '<p class="lab-caption">' + u.escape(u.text(copy)) + '</p>';
  const makeSegment = (centre, length, heading) => [G.at(centre, heading + 180, length / 2), G.at(centre, heading, length / 2)];

  function startingPane(kind, given, side) {
    const left = side === 'left';
    const centres = left ? [[-1.05, 2.1], [1.65, .15], [.25, -2.4]] : [[.85, 2.2], [-1.65, .38], [.2, -2.43]];
    const headings = left ? [10, 136, 9] : [166, 34, 188];
    return {
      bars: kind === 'SSS' ? given.lengths.map((l, i) => makeSegment(centres[i], l, headings[i])) : [],
      a: left ? 32 : 93, b: left ? 39 : 46, compass: left ? 165 : 99,
      size: left ? 2.9 : 4.7, locked: false, joined: false, gap: false, error: null
    };
  }

  function workspaceState(kind = 'SSS', preset = 0, given = givens[kind][preset]) {
    return {kind, preset, given, panes: Object.fromEntries(sides.map(side => [side, startingPane(kind, given, side)])),
      comparing: false, pose: {position: [3.4, -.75], heading: 27, reflect: false}};
  }

  function pairJoint(a, b) {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      if (near(a[i], b[j])) return [i, j];
    }
    return null;
  }

  function completedBars(bars) {
    const points = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => {
      const connected = pairJoint(bars[a], bars[b]);
      return connected && bars[a][connected[0]];
    });
    return points.every(Boolean) && triangle(points) ? points : null;
  }

  function circleMeeting(first, second, r1, r2) {
    const axis = G.sub(second, first), d = G.norm(axis);
    if (d < G.epsilon || d >= r1 + r2 || d <= Math.abs(r1 - r2)) return [];
    const unit = G.mul(axis, 1 / d);
    const along = (r1 ** 2 - r2 ** 2 + d ** 2) / (2 * d);
    const foot = G.add(first, G.mul(unit, along));
    const normal = G.mul([-unit[1], unit[0]], Math.sqrt(Math.max(0, r1 ** 2 - along ** 2)));
    return [G.add(foot, normal), G.sub(foot, normal)];
  }

  function snapBar(bars, index, moved) {
    const nearPixels = .48;
    const others = [0, 1, 2].filter(i => i !== index);
    const [first, second] = others;
    const shared = pairJoint(bars[first], bars[second]);
    const next = [...bars];
    if (shared) {
      const [end1, end2] = shared.map(i => 1 - i);
      const joint = bars[first][shared[0]], anchor = bars[first][end1], endpoint = bars[second][end2];
      const candidate = [0, 1].find(i => near(moved[i], anchor, nearPixels) && near(moved[1 - i], endpoint, nearPixels));
      if (candidate !== undefined) {
        const targets = circleMeeting(joint, anchor, distance(joint, endpoint), distance(...moved));
        const target = targets.find(point => near(point, endpoint, nearPixels) && full(point));
        if (target) {
          next[second] = bars[second].map((p, i) => i === end2 ? target : p);
          next[index] = candidate === 0 ? [anchor, target] : [target, anchor];
          return next;
        }
      }
    }
    let closest = nearPixels, locked = null;
    for (const other of others) for (const target of bars[other]) for (const point of moved) {
      const shift = G.sub(target, point), d = G.norm(shift);
      if (d < closest && moved.every(p => full(G.add(p, shift)))) {
        closest = d;
        locked = shift;
      }
    }
    next[index] = locked ? moved.map(p => G.add(p, locked)) : moved;
    return next;
  }

  function moveBar(pane, index, handle, position) {
    const previous = pane.bars[index];
    const length = distance(...previous);
    let moved;
    if (handle === 'move') {
      const centre = G.midpoint(...previous);
      const [x, y] = G.sub(position, centre);
      const extents = previous.map(p => G.sub(p, centre));
      const middle = [
        G.clamp(centre[0] + x, -5.65 - Math.min(...extents.map(p => p[0])), 5.65 - Math.max(...extents.map(p => p[0]))),
        G.clamp(centre[1] + y, -4.4 - Math.min(...extents.map(p => p[1])), 4.7 - Math.max(...extents.map(p => p[1])))
      ];
      moved = extents.map(p => G.add(p, middle));
    } else {
      const endpoint = Number(handle), pivot = previous[1 - endpoint], vector = G.sub(position, pivot);
      if (G.norm(vector) < G.epsilon) return pane;
      moved = previous.map((p, i) => i === endpoint ? G.at(pivot, G.bearing(vector), length) : p);
      if (!full(moved[endpoint])) return pane;
    }
    return {...pane, gap: false, bars: snapBar(pane.bars, index, moved)};
  }

  function gapBars(given) {
    const [longest, first, second] = given.lengths;
    return [
      [[-3.4, 1.2], [-3.4 + longest, 1.2]],
      [[-3.4, -.6], [-3.4 + first, -.6]],
      [[-3.4 + first, -.6], [-3.4 + first + second, -.6]]
    ];
  }

  function upperBase(length, side) {
    return [[-length / 2, -1.45 * opposite(side)], [length / 2, -1.45 * opposite(side)]];
  }

  function rayCross(a, b, fromA, fromB) {
    const denominator = G.cross(fromA, fromB);
    if (Math.abs(denominator) < G.epsilon) return null;
    const offset = G.sub(b, a);
    const k = G.cross(offset, fromB) / denominator, m = G.cross(offset, fromA) / denominator;
    return k > G.epsilon && m > G.epsilon ? G.add(a, G.mul(fromA, k)) : null;
  }

  function triangleFrom(kind, given, pane, side) {
    if (kind === 'SSS') return completedBars(pane.bars);
    const sign = opposite(side);
    const [a, b] = upperBase(kind === 'AAA' ? pane.size : given.lengths[0], side);
    if (kind === 'SAS') return [a, b, G.at(a, sign * pane.a, given.lengths[1])];
    if (kind === 'RHS') {
      const [leg, hypotenuse] = given.lengths;
      return hypotenuse > leg ? [a, b, G.add(a, [0, sign * Math.sqrt(square(hypotenuse) - square(leg))])] : null;
    }
    const alpha = kind === 'AAA' ? given.a : pane.a;
    const beta = kind === 'AAA' ? given.b : pane.b;
    if (alpha <= 0 || beta <= 0 || alpha + beta >= 180) return null;
    const bHeading = sign * (kind === 'AAS' ? alpha + beta : 180 - beta);
    const c = rayCross(a, b, G.direction(sign * alpha), G.direction(bHeading));
    return c ? [a, b, c] : null;
  }

  function triangles(s) {
    return sides.map(side => {
      const pane = s.panes[side];
      return s.kind === 'SSS' || s.kind === 'AAA' || pane.joined ? triangleFrom(s.kind, s.given, pane, side) : null;
    });
  }

  function addTriangle(f, points, letters, color, drawSides = true, dash = '') {
    const center = G.mul(points.reduce(G.add, [0, 0]), 1 / 3);
    let body = '<g data-constructed-triangle data-points-world="' + points.map(p => p.join(',')).join(' ') + '">' +
      G.poly(f, points, drawSides ? color : 'transparent', color, .1, dash);
    for (let i = 0; i < 3; i++) {
      const p = points[i], v = G.direction(G.bearing(G.sub(p, center)));
      body += G.point(f, p, color, 4) + (letters[i] ? G.label(f, p, letters[i], color, 18, [12 * v[0], -13 * v[1]]) : '');
    }
    return body + '</g>';
  }

  function sssFigure(s, pane, side, u) {
    const letters = names[side];
    const built = completedBars(pane.bars);
    const interior = built ? G.mul(built.reduce(G.add, [0, 0]), 1 / 3) : null;
    let body = built ? addTriangle(frame, built, letters, C.teal, false) : '';
    for (const [i, [a, b]] of pane.bars.entries()) {
      const barName = pairs[i].map(n => letters[n]).join('');
      const centre = G.midpoint(a, b), color = colors[i];
      const direction = interior ? G.sub(centre, interior) : null;
      const place = direction ? G.mul([direction[0], -direction[1]], 21 / G.norm(direction)) : [0, -20];
      body += '<g data-construction-bar="' + i + '" data-length="' + distance(a, b) + '">' +
        G.line(frame, a, b, color, 5) +
        G.mark(frame, centre, side + ':bar:' + i + ':move', color, u.t('移動 ' + barName, 'Move ' + barName), 5) +
        G.mark(frame, a, side + ':bar:' + i + ':0', color, u.t('旋轉 ' + barName + ' 的第一端', 'Rotate first endpoint of ' + barName), 5) +
        G.mark(frame, b, side + ':bar:' + i + ':1', color, u.t('旋轉 ' + barName + ' 的第二端', 'Rotate second endpoint of ' + barName), 5) +
        G.label(frame, centre, barName + ' = ' + fmt(s.given.lengths[i]), color, 18, place) + '</g>';
    }
    if (pane.gap) {
      const x = -3.4 + s.given.lengths[0], at = -3.4 + s.given.lengths[1] + s.given.lengths[2];
      body += '<g data-sss-gap="' + (x - at) + '">' + G.line(frame, [x, 1.2], [x, -.6], C.muted, 1.5, '4 3') +
        G.line(frame, [at, -.6], [x, -.6], C.orange, 3, '4 3') +
        G.label(frame, G.midpoint([at, -.6], [x, -.6]), fmt(x - at), C.orange, 20, [0, 23]) + '</g>';
    }
    return body;
  }

  function angleShown(a, start, span, color, text) {
    return G.wedge(frame, a, start, span, .72, color, true) +
      G.label(frame, G.at(a, start + span / 2, 1.11), text, color, 16);
  }

  function addEnd(p, letter, sign, color) {
    return G.point(frame, p, color, 4) + G.label(frame, p, letter, color, 18, [0, 16 * sign]);
  }

  function constrainedFigure(s, pane, side, u) {
    const {kind, given} = s, [A, B, Q] = names[side], sign = opposite(side);
    const [a, b] = upperBase(kind === 'AAA' ? pane.size : given.lengths[0], side);
    const [base, other] = given.lengths;
    const candidate = triangleFrom(kind, given, pane, side);
    const show = kind === 'AAA' || pane.joined;
    let body = show && candidate ? addTriangle(frame, candidate, [A, B, Q], C.teal) :
      addEnd(a, A, sign, C.teal) + addEnd(b, B, sign, C.teal);
    body += '<g data-construction-given="base">' + G.line(frame, a, b, C.teal, 4) +
      G.label(frame, G.midpoint(a, b), A + B + ' = ' + fmt(kind === 'AAA' ? pane.size : base), C.teal, 17, [0, 22 * sign]) + '</g>';
    const handle = (point, key, label, color = C.orange) => G.mark(frame, point, side + ':' + key, color, u.text(label));
    if (kind === 'AAA') {
      return body + [given.a, given.b, 180 - given.a - given.b].map((angle, i) => {
        const p = G.inner(candidate, i);
        return angleShown(p.p, p.start, p.span, colors[i], angle + '°');
      }).join('') + handle(b, 'size', ['拖動底邊端點改變大小', 'Drag the base endpoint to change size'], C.teal);
    }
    if (kind === 'RHS') {
      const end = show && candidate ? candidate[2] : G.at(b, sign * pane.compass, other);
      const arcStart = sign > 0 ? 90 : 180;
      body += '<g data-construction-compass>' + G.arc(frame, b, arcStart, 90, other, C.purple, 2.4) +
        G.line(frame, a, G.add(a, [0, sign * 5.8]), C.muted, 2, '6 4') +
        G.right(frame, a, sign > 0 ? 0 : 270, .34, C.orange) + '</g>' +
        G.line(frame, b, end, C.orange, 4) + G.label(frame, G.midpoint(b, end), B + Q + ' = ' + fmt(other), C.orange, 18, [19, 16]);
      return body + (!show ? handle(end, 'compass', ['沿弧拖動斜邊端點', 'Drag the hypotenuse endpoint along the arc']) : '');
    }
    const aTip = G.at(a, sign * pane.a, kind === 'SAS' ? other : 3.65);
    body += '<g data-construction-angle="A">' + angleShown(a, sign > 0 ? 0 : -pane.a, pane.a, C.orange, fmt(pane.a) + '°') + '</g>';
    if (kind === 'SAS') {
      return body + G.line(frame, a, aTip, C.blue, 4) +
        G.label(frame, G.midpoint(a, aTip), A + Q + ' = ' + fmt(other), C.blue, 17, [-15, sign * -13]) +
        (pane.locked ? addEnd(aTip, Q, -sign, C.blue) : handle(aTip, 'angle-a', ['拖動已知邊，改變夾角', 'Drag the given side to change the included angle']));
    }
    const line = (p, tip, color = C.muted) => G.line(frame, p, tip, color, 2.5, '6 4');
    body += line(a, aTip);
    if (!pane.locked) body += handle(aTip, 'angle-a', ['旋轉第一條射線', 'Rotate the first ray']);
    if (kind === 'ASA') {
      const fromB = sign * (180 - pane.b);
      const bTip = G.at(b, fromB, 3.65);
      body += line(b, bTip) + '<g data-construction-angle="B">' +
        angleShown(b, sign > 0 ? fromB : 180, pane.b, C.purple, fmt(pane.b) + '°') + '</g>';
      if (!pane.locked) body += handle(bTip, 'angle-b', ['旋轉第二條射線', 'Rotate the second ray'], C.purple);
    } else {
      const cGuide = pane.locked && candidate ? candidate[2] : G.at(a, sign * pane.a, 2.35);
      const fromC = sign * (180 + pane.a);
      const otherRay = sign * (180 + pane.a + pane.b);
      const remote = G.at(cGuide, otherRay, 1.4);
      body += '<g data-construction-angle="C">' + line(cGuide, G.at(cGuide, fromC, 1.5), C.purple) +
        line(cGuide, remote, C.purple) + addEnd(cGuide, Q, -sign, C.purple) +
        angleShown(cGuide, sign > 0 ? fromC : otherRay, pane.b, C.purple, fmt(pane.b) + '°') + '</g>';
      if (!pane.locked) body += handle(remote, 'angle-b', ['旋轉非夾邊所對的角模板', 'Turn the remote angle template'], C.purple);
      if (pane.locked && candidate) body += line(b, candidate[2], C.purple);
    }
    if (pane.locked && !pane.joined && candidate) body += G.point(frame, candidate[2], C.orange, 6);
    return body;
  }

  function paneControls(s, pane, side, u) {
    const {kind, given} = s, letters = names[side];
    const numberInput = (key, label, v) => u.range(side + ':' + key, label, v, 5, 175);
    if (kind === 'SSS') {
      if (completedBars(pane.bars)) return tag(u, ['已接成三角形。', 'The three segments form a triangle.']);
      if (s.preset === 2) return G.actions(u.button('show-gap', ['把短邊首尾相接比較', 'Place the two shorter sides end to end'], side)) +
        (pane.gap ? tag(u, ['兩條短邊伸至最遠仍差 ' + fmt(given.lengths[0] - given.lengths[1] - given.lengths[2]) + '。', 'The shorter sides fall short by ' + fmt(given.lengths[0] - given.lengths[1] - given.lengths[2]) + ' even at full reach.']) : '');
      return tag(u, ['拖動中點搬移線段，拖動端點旋轉。靠近另一端點時可接合。', 'Drag a midpoint to move a segment or an endpoint to rotate it. Ends can join when brought together.']);
    }
    if (kind === 'AAA') return u.range(side + ':size', ['調整大小（所有角固定）', 'Resize (all angles fixed)'], pane.size, 2, 5.5, .1);
    if (kind === 'RHS') {
      const valid = given.lengths[1] > given.lengths[0];
      return tag(u, valid ?
        pane.joined ? ['斜邊端點已落在垂直射線上。', 'The hypotenuse endpoint now meets the perpendicular ray.'] :
          ['沿圓弧拖動斜邊端點，使它碰到垂直射線。', 'Drag the end of the hypotenuse along its compass arc until it meets the perpendicular ray.'] :
        given.lengths[1] === given.lengths[0] ? ['圓弧只碰到直角頂點，不能圍成三角形。', 'The arc reaches only the right-angle vertex, giving no triangle.'] :
          ['圓弧碰不到垂直射線。斜邊必須比直角邊長。', 'The arc cannot reach the perpendicular ray. The hypotenuse must be longer than the given leg.']) +
        (pane.joined ? G.actions(u.button('unlock', ['再移動斜邊', 'Move the hypotenuse again'], side)) : '');
    }
    const first = ['∠' + letters[0] + '（度）', '∠' + letters[0] + ' (degrees)'];
    const secondLetter = kind === 'AAS' ? letters[2] : letters[1];
    const second = ['∠' + secondLetter + '（度）', '∠' + secondLetter + ' (degrees)'];
    const positions = kind === 'ASA' ?
      tag(u, ['已知邊的兩個端點都是指定角的頂點。', 'The two given angles sit at the endpoints of the given side.']) : kind === 'AAS' ?
        tag(u, ['已知邊只有一端是指定角的頂點。另一個指定角放在第三個頂點。', 'Only one given angle is at an endpoint of the given side. The other sits at the third vertex.']) : '';
    const targets = tag(u, [
      '指定 ∠' + letters[0] + ' = ' + given.a + '°' + (kind === 'SAS' ? '（夾角）' : '、∠' + secondLetter + ' = ' + given.b + '°'),
      'Set ∠' + letters[0] + ' to ' + given.a + '°' + (kind === 'SAS' ? ' (included angle)' : ' and ∠' + secondLetter + ' to ' + given.b + '°')
    ]);
    const failure = pane.error === 'invalid' || kind !== 'SAS' && pane.a + pane.b >= 180 ?
      tag(u, ['兩個內角的和必須小於 180°。', 'The two interior angles must add to less than 180°.']) :
      pane.error ? tag(u, ['把目前的角度調至指定值，便可鎖定。', 'Set the current angles to the given values before locking.']) : '';
    if (!pane.locked) return positions + targets + numberInput('angle-a', first, pane.a) +
      (kind === 'SAS' ? '' : numberInput('angle-b', second, pane.b)) +
      G.actions(u.button('lock', kind === 'SAS' ? ['鎖定夾角', 'Lock the included angle'] : ['鎖定兩個角', 'Lock both angles'], side)) + failure;
    const cue = tag(u, kind === 'AAS' ?
      ['∠' + letters[1] + ' = 180° − ' + given.a + '° − ' + given.b + '°，由此找出第二條射線的方向。',
        '∠' + letters[1] + ' = 180° − ' + given.a + '° − ' + given.b + '°. This fixes the direction of the second ray.'] :
      kind === 'ASA' ? ['兩條射線只在一個位置相交。', 'The two rays meet at a single point.'] :
        ['兩條已知邊和中間的角已固定。', 'The given sides and the angle between them are fixed.']);
    return positions + targets + cue + G.actions((pane.joined ? '' : u.button('join',
      kind === 'SAS' ? ['連接兩個自由端點', 'Join the free endpoints'] : ['連接兩端與交點', 'Join the endpoints to the intersection'], side)) +
      u.button('unlock', ['解除鎖定', 'Unlock'], side));
  }

  function rigidRelative(points, position, heading = 0, reflect = false) {
    return points.map(p => {
      const [x, y] = G.sub(p, points[0]);
      return G.add(position, G.rotate([x, reflect ? -y : y], heading));
    });
  }

  const reference = [-3, -1.15];
  function compared(s, pair) {
    return [rigidRelative(pair[0], reference), rigidRelative(pair[1], s.pose.position, s.pose.heading, s.pose.reflect)];
  }

  function compareView(s, pair, u) {
    const [a, b] = compared(s, pair), aligned = near(a[0], b[0], .04) &&
      G.angle(G.sub(a[1], a[0]), G.sub(b[1], b[0])) < 1.2;
    const matches = a.every((p, i) => near(p, b[i], .09));
    const title = ['按同一比例疊合兩個建構', 'Overlay the two constructions at the same scale'];
    const meeting = a.map((point, i) => near(point, b[i], .12));
    const leftLabels = names.left.map((name, i) => meeting[i] ? name + ' / ' + names.right[i] : name);
    const rightLabels = names.right.map((name, i) => meeting[i] ? '' : name);
    const body = addTriangle(overlay, a, leftLabels, C.teal) + addTriangle(overlay, b, rightLabels, C.blue, true, '5 4') +
      G.mark(overlay, s.pose.position, 'compare:move', C.blue, u.t('搬移藍色三角形', 'Move the blue triangle'), 5) +
      G.mark(overlay, G.at(s.pose.position, s.pose.heading, 1.3), 'compare:rotate', C.purple,
        u.t('旋轉藍色三角形', 'Rotate the blue triangle'), 5);
    const allowed = aligned && (matches || s.kind === 'AAA');
    const conclusions = {
      SSS: ['三組對應邊等長，兩個三角形按 SSS 全等。', 'The three matching side lengths establish congruence by SSS.'],
      SAS: ['兩邊及夾角相等，兩個三角形按 SAS 全等。', 'The two sides and their included angle establish congruence by SAS.'],
      ASA: ['兩角及夾邊相等，兩個三角形按 ASA 全等。', 'The two angles and their included side establish congruence by ASA.'],
      AAS: ['兩角及非夾邊相等，兩個三角形按 AAS 全等。', 'The two angles and the non-included side establish congruence by AAS.'],
      RHS: ['兩個直角三角形的斜邊及一條直角邊對應相等，兩圖按 RHS 全等。', 'In these right triangles, the equal hypotenuses and matching equal legs establish congruence by RHS.'],
      AAA: ['三個角相等可以有不同大小，所以 AAA 不足以證明全等。', 'Three equal angles can give different sizes, so AAA alone does not prove congruence.']
    };
    const hint = aligned && !matches && s.kind !== 'AAA' ?
      tag(u, ['底邊方向已對準。試反射藍色三角形，使第三頂點移至同一側。', 'The base directions agree. Try reflecting the blue triangle to bring the third vertex to the same side.']) : '';
    return '<div class="construction-overlay-view"><h3>' + u.escape(u.text(title)) + '</h3>' + u.svg(
      '<g data-construction-overlay="' + (matches ? 'coincident' : aligned ? 'aligned' : 'free') + '">' + body + '</g>',
      title, 640, 306, 'group') +
      G.actions(u.button('reflect-compare', ['反射藍色圖形', 'Reflect the blue figure'], 'toggle', s.pose.reflect) +
        u.button('align-compare', ['對準起點與底邊方向', 'Align the starting vertex and base direction']) +
        (allowed ? u.reveal('construction-result', ['揭示觀察結論', 'Reveal the conclusion'], ['隱藏觀察結論', 'Hide the conclusion']) : '')) + hint +
      (allowed && u.visible('construction-result') ? '<div data-lab-result>' + tag(u, conclusions[s.kind]) + '</div>' : '') + '</div>';
  }

  function updatePane(s, side, patch) {
    return {...s, panes: {...s.panes, [side]: {...s.panes[side], ...patch}}, comparing: false};
  }

  function field(s, side, name, number) {
    if (s.panes[side].locked) return s;
    if (name === 'size') return updatePane(s, side, {size: G.clamp(G.round(number, 1), 2, 5.5)});
    return updatePane(s, side, {[name === 'angle-a' ? 'a' : 'b']: G.clamp(Math.round(number), 5, 175), error: null});
  }

  function move(s, key, point) {
    const [side, item, index, handle] = key.split(':');
    if (side === 'compare') {
      const p = overlay.world(point);
      const pose = item === 'move' ? {...s.pose, position: [G.clamp(p[0], -8.5, 7.3), G.clamp(p[1], -3.7, 3.7)]} :
        {...s.pose, heading: G.bearing(G.sub(p, s.pose.position))};
      return {...s, pose};
    }
    const pane = s.panes[side], p = frame.world(point), sign = opposite(side);
    const [a, b] = upperBase(s.kind === 'AAA' ? pane.size : s.given.lengths[0], side);
    if (item === 'bar') return updatePane(s, side, moveBar(pane, Number(index), handle, bounded(p)));
    if (item === 'size') return field(s, side, item, p[0] * 2);
    if (item === 'compass') {
      const target = triangleFrom('RHS', s.given, pane, side)?.[2];
      const delta = G.sub(p, b);
      const heading = G.clamp(Math.atan2(delta[1] * sign, delta[0]) * 180 / Math.PI, 90, 180);
      const endpoint = G.at(b, sign * heading, s.given.lengths[1]);
      return updatePane(s, side, {compass: heading, joined: Boolean(target && near(endpoint, target, .28))});
    }
    if (item === 'angle-a') {
      const [x, y] = G.sub(p, a);
      return field(s, side, item, G.degrees(Math.atan2(y * sign, x)));
    }
    if (item === 'angle-b' && s.kind === 'ASA') {
      const [x, y] = G.sub(p, b);
      return field(s, side, item, G.degrees(Math.atan2(y * sign, -x)));
    }
    if (item === 'angle-b') {
      const source = G.at(a, sign * pane.a, 2.35);
      const [x, y] = G.sub(p, source);
      return field(s, side, item, G.turn(G.degrees(Math.atan2(y * sign, x)) - 180 - pane.a));
    }
    return s;
  }

  function act(s, key, raw) {
    if (key === 'construction' && givens[raw]) return workspaceState(raw);
    if (key === 'preset') return workspaceState(s.kind, Number(raw));
    if (key === 'leg' || key === 'hypotenuse') {
      const chosen = G.clamp(G.round(Number(raw), 1), 2, key === 'leg' ? 5 : 6);
      const lengths = [...s.given.lengths];
      lengths[key === 'leg' ? 0 : 1] = chosen;
      return workspaceState(s.kind, s.preset, {...s.given, lengths});
    }
    if (key === 'compare') return {...s, comparing: !s.comparing};
    if (key === 'reflect-compare') {
      const points = triangles(s);
      const base = G.sub(points[1][1], points[1][0]);
      const saved = s.pose, delta = (saved.reflect ? -2 : 2) * G.bearing(base);
      return {...s, pose: {...saved, heading: saved.heading + delta, reflect: !saved.reflect}};
    }
    if (key === 'align-compare') {
      const [a, b] = triangles(s);
      const edge = G.sub(b[1], b[0]);
      const heading = G.bearing(G.sub(a[1], a[0])) - G.bearing([edge[0], s.pose.reflect ? -edge[1] : edge[1]]);
      return {...s, pose: {...s.pose, position: reference, heading}};
    }
    if (key === 'show-gap') return updatePane(s, raw, {bars: gapBars(s.given), gap: true});
    if (key === 'unlock') return updatePane(s, raw, {locked: false, joined: false, error: null});
    if (key === 'join') return triangleFrom(s.kind, s.given, s.panes[raw], raw) ?
      updatePane(s, raw, {joined: true}) : s;
    if (key === 'lock') {
      const pane = s.panes[raw], {a, b} = s.given;
      if (s.kind !== 'SAS' && (pane.a + pane.b >= 180 || a + b >= 180)) return updatePane(s, raw, {error: 'invalid'});
      const ready = Math.abs(pane.a - a) <= 2 && (s.kind === 'SAS' || Math.abs(pane.b - b) <= 2);
      return ready ? updatePane(s, raw, {a, b: b ?? pane.b, locked: true, error: null}) :
        updatePane(s, raw, {error: 'targets'});
    }
    const [side, item] = key.split(':');
    return sides.includes(side) ? field(s, side, item, Number(raw)) : s;
  }

  const workspace = {
    title: ['動手建構與疊合', 'Construct and overlay'],
    initial: workspaceState,
    // A temporary snap previews the current pose without moving the gesture's fixed pivot.
    fromDragStart: true,
    resetPresentationOn: ['construction', 'preset', 'leg', 'hypotenuse', 'compare'],
    act, move,
    render(s, u) {
      const variants = givens[s.kind].map((_, i) => [i, i === 2 ?
        ['不可能的條件', 'Impossible givens'] : ['條件組合 ' + (i + 1), 'Set ' + (i + 1)]]);
      const setup = G.actions(u.select('construction', ['建構條件', 'Construction givens'], s.kind, criteria) +
        (variants.length > 1 ? u.select('preset', ['指定條件', 'Given set'], s.preset, variants) : ''));
      const dimension = s.kind === 'RHS' ?
        u.range('leg', ['指定直角邊長', 'Given leg length'], s.given.lengths[0], 2, 5, .5) +
        u.range('hypotenuse', ['指定斜邊長', 'Given hypotenuse length'], s.given.lengths[1], 2, 6, .5) : '';
      const both = triangles(s), ready = both.every(Boolean);
      const compareButton = ready ? G.actions(u.button('compare',
        s.comparing ? ['返回兩個建構工作區', 'Return to both constructions'] : ['比較兩圖：開始疊合', 'Compare the two figures: overlay'], 'toggle', s.comparing)) : '';
      if (ready && s.comparing) {
        return '<div data-construction-kind="' + s.kind + '">' + setup + dimension + compareButton + compareView(s, both, u) + '</div>';
      }
      const panes = sides.map(side => {
        const left = side === 'left', pane = s.panes[side];
        const title = left ? ['建構甲', 'Construction A'] : ['建構乙', 'Construction B'];
        const body = s.kind === 'SSS' ? sssFigure(s, pane, side, u) : constrainedFigure(s, pane, side, u);
        const complete = s.kind === 'SSS' ? Boolean(completedBars(pane.bars)) : s.kind === 'AAA' || pane.joined;
        const phase = complete ? 'complete' : pane.locked ? 'locked' : 'building';
        return '<section class="panel lab-panel" data-construction-pane="' + side + '" data-construction-phase="' + phase +
          '"><h3>' + u.escape(u.text(title)) + '</h3>' +
          u.svg(body, title, 360, 290, 'group') + paneControls(s, pane, side, u) + '</section>';
      });
      return '<div data-construction-kind="' + s.kind + '">' + setup + dimension +
        G.workspace(...panes) + compareButton + '</div>';
    }
  };

  const api = {workspace, workspaceState, triangles, triangleFrom, moveBar, snapBar, completedBars, rigidRelative};
  root.S1CongruenceConstructions = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(globalThis);
