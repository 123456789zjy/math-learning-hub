(function (root) {
  'use strict';

  const P = root.S1Planar;
  const M = root.MathRenderer;
  const G = root.GeometryRenderer;
  const C = P.colors;
  const section = root.AreaVolumeLabs.s3.sections.find(entry => entry.path === '4.2-circular-cones');
  const scale = 24;
  const coneX = 150, cylinderX = 430;
  const cap = (value, low, high) => Math.max(low, Math.min(high, value));
  const hundredths = value => Math.round(value * 100) / 100;
  const startingCamera = {yaw: .42, pitch: -.40, zoom: 1};
  const initial = () => ({r: 3, h: 6, depth: 6, committed: 0, camera: startingCamera, presentation: '3d'});

  function measures(s) {
    const waterRadius = s.r * s.depth / s.h;
    const fullPi = s.r ** 2 * s.h / 3;
    const conePi = waterRadius ** 2 * s.depth / 3;
    const cylinderPi = (s.committed + 1) * fullPi - conePi;
    return {
      waterRadius, fullPi, conePi, cylinderPi, cylinderDepth: cylinderPi / s.r ** 2,
      emptied: s.committed + (s.depth === 0 ? 1 : 0),
      canRefill: s.depth === 0 && s.committed < 2
    };
  }

  function act(s, key, raw) {
    if (key === 'view' && ['3d', 'side'].includes(raw)) return s.presentation === raw ? s : {...s, presentation: raw};
    if (key === 'reset-camera') return {...s, camera: startingCamera};
    if (key === 'refill') {
      return measures(s).canRefill ? {...s, committed: s.committed + 1, depth: s.h} : s;
    }
    if (raw === '' || raw == null || !Number.isFinite(Number(raw))) return s;
    const value = Number(raw);
    if (key === 'depth') {
      const depth = hundredths(cap(value, 0, s.h));
      return depth === s.depth ? s : {...s, depth};
    }
    if (key === 'r' || key === 'h') {
      const next = Math.round(key === 'r' ? cap(value, 2, 5) : cap(value, 3, 9));
      if (next === s[key]) return s;
      const trial = {...s, [key]: next, committed: 0};
      return {...trial, depth: trial.h};
    }
    return s;
  }

  function bottomY(height, pixels) {
    return 45 + height * pixels;
  }

  function move(s, key, xy) {
    if (key !== 'cone-level') return s;
    if (s.presentation === '3d') {
      const scene = projection(s);
      if (Math.abs(scene.unitY) < 4) return s;
      return act(s, 'depth', (xy[1] - scene.point(coneX, 0)[1]) / scene.unitY);
    }
    return act(s, 'depth', (bottomY(s.h, scale) - xy[1]) / scale);
  }

  function levelHandle(u, s, [x, y], keyStep) {
    const name = u.escape(u.t('圓錐水深（cm），用上下鍵調整', 'Cone water depth (cm), use the up and down arrows'));
    return '<g data-lab-point="cone-level" data-x="' + x + '" data-y="' + y + '" data-step="' + keyStep +
      '" role="slider" tabindex="0" aria-orientation="vertical" aria-label="' + name +
      '" aria-valuemin="0" aria-valuemax="' + s.h + '" aria-valuenow="' + s.depth +
      '" transform="translate(' + x + ' ' + y + ')">' +
      '<circle r="14" fill="transparent" stroke="transparent" stroke-width="36" vector-effect="non-scaling-stroke"/>' +
      '<rect x="-18" y="-13" width="36" height="26" rx="11" fill="' + C.teal + '" stroke="white" stroke-width="2"/>' +
      '<path d="M -5 -3 L 0 -7 L 5 -3 M -5 3 L 0 7 L 5 3" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>';
  }

  // Common-scale axial elevations. The cone water has the same apex as its vessel.
  function vessels(u, dims, water, pixels, handle, dimensionLabels) {
    const {r, R, h} = dims;
    const bottom = bottomY(h, pixels);
    const left = P.frame(coneX, bottom, pixels), right = P.frame(cylinderX, bottom, pixels);
    const {coneDepth, waterRadius, cylinderDepth} = water;
    let body = P.line(left, [-r, h], [(cylinderX - coneX) / pixels + R, h], C.thin, 1, '3 6');
    if (coneDepth > 0) {
      body += P.poly(left, [[0, 0], [-waterRadius, coneDepth], [waterRadius, coneDepth]], 'none', '#a3dcd7') +
        P.line(left, [-waterRadius, coneDepth], [waterRadius, coneDepth], C.teal, 4);
    }
    if (cylinderDepth > 0) {
      body += P.poly(right, [[-R, 0], [-R, cylinderDepth], [R, cylinderDepth], [R, 0]], 'none', '#a3dcd7') +
        P.line(right, [-R, cylinderDepth], [R, cylinderDepth], C.teal, 4);
    }
    body += P.line(left, [-r, h], [0, 0], C.ink, 3.5) + P.line(left, [0, 0], [r, h], C.ink, 3.5) +
      P.line(right, [-R, h], [-R, 0], C.ink, 3.5) + P.line(right, [-R, 0], [R, 0], C.ink, 3.5) +
      P.line(right, [R, 0], [R, h], C.ink, 3.5) +
      P.label(left, [0, 0], u.t('圓錐量杯', 'Cone measure'), C.ink, 20, [0, 30]) +
      P.label(right, [0, 0], u.t('接水圓柱', 'Cylinder'), C.ink, 20, [0, 30]);
    if (dimensionLabels) {
      body += P.label(left, [0, h], 'r = ' + r + ' cm', C.teal, 19, [0, -18]) +
        P.label(right, [0, h], 'R = ' + R + ' cm', C.teal, 19, [0, -18]);
    }
    if (handle) body += levelHandle(u, handle, left.point([0, handle.depth]), pixels / 4);
    return u.svg(body, ['圓錐量杯及圓柱的同比例側視圖', 'Cone measure and cylinder in a common-scale side view'],
      580, bottom + 53, handle ? 'group' : 'img');
  }

  // Each vessel rotates about its own centre with a shared orthographic camera and scale.
  function projection(s) {
    const extent = Math.ceil(Math.hypot(s.h / 2, s.r) * scale);
    const centreY = extent + 23;
    const point = (cx, depth, x = 0, z = 0) =>
      G.project([x, depth - s.h / 2, z], s.camera, cx, centreY, scale);
    const unitY = point(coneX, 1)[1] - point(coneX, 0)[1];
    return {point, unitY, height: extent * 2 + 70};
  }

  function roundSection(scene, s, cx, depth, radius) {
    const [x, y] = scene.point(cx, depth);
    const yaw = s.camera.yaw;
    const right = scene.point(cx, depth, radius * Math.cos(yaw), radius * Math.sin(yaw));
    const back = scene.point(cx, depth, -radius * Math.sin(yaw), radius * Math.cos(yaw));
    return {x, y, rx: Math.abs(right[0] - x), ry: Math.abs(back[1] - y)};
  }

  const segment = (x1, y1, x2, y2, stroke, width = 2) =>
    '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + stroke + '" stroke-width="' + width + '"/>';
  function disc(ring, fill, stroke, width = 2) {
    const {x, y, rx, ry} = ring;
    if (ry < .01) return segment(x - rx, y, x + rx, y, stroke, width);
    return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill +
      '" stroke="' + stroke + '" stroke-width="' + width + '"/>';
  }

  // A cone's silhouette runs from its apex to the two tangencies of the projected rim.
  function coneWalls(ring, apexY, filled) {
    const {x, y, rx, ry} = ring, delta = apexY - y;
    if (Math.abs(delta) <= ry) return '';
    const dy = ry ** 2 / delta, dx = rx * Math.sqrt(Math.max(0, 1 - (ry / delta) ** 2));
    return '<path d="M ' + (x - dx) + ' ' + (y + dy) + ' L ' + x + ' ' + apexY + ' L ' +
      (x + dx) + ' ' + (y + dy) + '" fill="' + (filled ? '#92d4cc' : 'none') +
      '" stroke="' + (filled ? 'none' : C.ink) + '" stroke-width="2.6" stroke-linejoin="round"/>';
  }

  function volumeView(u, s, v) {
    const scene = projection(s);
    const tip = scene.point(coneX, 0), coneRim = roundSection(scene, s, coneX, s.h, s.r);
    const floor = roundSection(scene, s, cylinderX, 0, s.r), rim = roundSection(scene, s, cylinderX, s.h, s.r);
    let body = '';
    if (s.depth > 0) {
      const surface = roundSection(scene, s, coneX, s.depth, v.waterRadius);
      body += '<g data-water="cone">' + coneWalls(surface, tip[1], true) + disc(surface, '#b2e5de', C.teal) + '</g>';
    }
    if (v.cylinderDepth > 0) {
      const surface = roundSection(scene, s, cylinderX, v.cylinderDepth, s.r);
      body += '<g data-water="cylinder">' + disc(floor, '#92d4cc', 'none') +
        '<rect x="' + (floor.x - floor.rx) + '" y="' + Math.min(surface.y, floor.y) + '" width="' + floor.rx * 2 +
        '" height="' + Math.abs(surface.y - floor.y) + '" fill="#92d4cc"/>' + disc(surface, '#b2e5de', C.teal) + '</g>';
    }
    body += coneWalls(coneRim, tip[1], false) + disc(coneRim, 'none', C.ink) +
      segment(floor.x - floor.rx, floor.y, rim.x - rim.rx, rim.y, C.ink, 2.6) +
      segment(floor.x + floor.rx, floor.y, rim.x + rim.rx, rim.y, C.ink, 2.6) +
      disc(floor, 'none', C.ink) + disc(rim, 'none', C.ink);
    for (const ring of [coneRim, rim]) {
      const [x, y] = scene.point(ring.x, s.h, s.r, 0);
      body += segment(ring.x, ring.y, x, y, C.muted, 1.5) + '<circle cx="' + x + '" cy="' + y + '" r="3" fill="' + C.ink + '"/>';
    }
    const labels = P.frame(0, scene.height - 18, 1);
    body += P.label(labels, [coneX, 0], u.t('圓錐量杯', 'Cone measure'), C.ink, 20) +
      P.label(labels, [cylinderX, 0], u.t('接水圓柱', 'Cylinder'), C.ink, 20);
    if (Math.abs(scene.unitY) >= 4) body += levelHandle(u, s, scene.point(coneX, s.depth), Math.abs(scene.unitY) / 4);
    const name = ['同比例的立體圓錐量杯和圓柱', 'Cone measure and cylinder in a common-scale 3D view'];
    return u.orbitSvg(body, name, 580, scene.height, ['拖動空白位置或用方向鍵旋轉，用水面手柄調整水深。按 Home 回到初始視角。',
      'Drag empty space or use the arrow keys to rotate. Move the waterline handle to change depth. Press Home to restore the view.']);
  }

  function display(value) {
    const rounded = Number(value.toPrecision(5));
    const symbol = Math.abs(value - rounded) <= 1e-12 * Math.max(Math.abs(value), 1e-15) ? '' : '≈ ';
    if (rounded > 0 && rounded < .0001) {
      const exponent = Math.floor(Math.log10(rounded));
      return symbol + Number((rounded / 10 ** exponent).toPrecision(5)) + ' × ' + M.power('10', '−' + Math.abs(exponent));
    }
    return symbol + rounded;
  }

  function piVolume(coefficient) {
    return (coefficient === 0 ? '0' : (coefficient === 1 ? '' : display(coefficient)) + 'π') + ' cm' + M.power('', 3);
  }

  function render(s, u) {
    const v = measures(s);
    const say = (zh, en) => u.escape(u.t(zh, en));
    const p = (zh, en) => '<p class="lab-caption">' + say(zh, en) + '</p>';
    const picture = p('倒空量杯後，圓柱水面會到哪裏？如果圓錐水深只剩一半呢？',
      'Where will the cylinder level be when the measure empties? What if we stop at half the cone’s depth?') +
      P.actions(u.button('view', ['立體', '3D'], '3d', s.presentation === '3d') +
        u.button('view', ['側視圖', 'Side view'], 'side', s.presentation === 'side')) +
      (s.presentation === '3d' ? volumeView(u, s, v) :
        vessels(u, {r: s.r, R: s.r, h: s.h}, {coneDepth: s.depth, waterRadius: v.waterRadius, cylinderDepth: v.cylinderDepth}, scale, s, false)) +
      (s.presentation === '3d' ? p('拖動空白位置可旋轉。從正上方或下方觀察時，用水深滑桿移水。',
        'Drag empty space to rotate. When looking straight down or up, use the depth slider to transfer water.') : '') +
      p('把水面拖向錐尖可倒水，拖回杯口可收回這一杯的水。', 'Drag the waterline towards the tip to transfer water or back towards the rim to return it.') +
      '<div class="metric">' + say('已倒空的整杯數', 'Full measures emptied') + ' <strong>' + v.emptied + '</strong></div>';
    const refill = u.button('refill', ['從水源重新注滿量杯', 'Refill measure from supply']);
    let controls = u.range('depth', ['量杯剩餘水深（cm）', 'Depth remaining in measure (cm)'], s.depth, 0, s.h, .01) +
      P.actions(v.canRefill ? refill : refill.replace('<button ', '<button disabled '));
    if (s.depth === 0) controls += p(...(v.canRefill ?
      ['量杯已空，可重新注滿，圓柱內的水會保留。', 'The measure is empty. Refilling it keeps the water in the cylinder.'] :
      ['圓柱已滿。把水面向上拖，可收回最後一杯的水。', 'The cylinder is full. Drag up to return water from the last measure.']));
    controls += P.actions(u.reveal('measurements', ['顯示量度', 'Show measurements'], ['隱藏量度', 'Hide measurements']) +
      u.reveal('capacity', ['解釋容量關係', 'Explain capacities'], ['隱藏容量解釋', 'Hide capacity explanation']));
    if (u.visible('measurements')) {
      controls += '<div class="info" data-lab-result>' + say('量杯水深', 'Cone depth') + ' ' + display(s.depth) + ' cm · ' +
        say('水面半徑', 'Surface radius') + ' ' + display(v.waterRadius) + ' cm<br>' +
        say('圓柱水深', 'Cylinder depth') + ' ' + display(v.cylinderDepth) + ' cm<br>' +
        say('量杯水量', 'Water in cone') + ' ' + piVolume(v.conePi) + '<br>' +
        say('圓柱水量', 'Water in cylinder') + ' ' + piVolume(v.cylinderPi) + '</div>';
    }
    if (u.visible('capacity')) {
      const h = M.variable('h'), r = M.variable('r'), V = M.variable('V');
      const exactVolume = Number.isInteger(v.fullPi) ? piVolume(v.fullPi) : M.fraction(s.r ** 2 * s.h + 'π', '3') + ' cm' + M.power('', 3);
      controls += '<div data-lab-result>' + p('兩器內半徑和垂直高度相同。三整杯剛好注滿圓柱。圓柱各層截面積相同，所以每倒入一整杯，水面上升一樣多。',
        'Both vessels have equal inner radii and perpendicular heights. Three full measures fill the cylinder. Its horizontal sections have equal area, so each full measure gives the same rise.') +
        u.math(V + '<sub>' + say('圓錐', 'cone') + '</sub> = ' + M.fraction('π' + M.power(r, 2) + h, '3') + ' = ' + exactVolume) +
        say('每整杯上升', 'Rise per full measure') + ' ' + M.fraction(h, '3') + ' = ' + M.fraction(String(s.h), '3') + ' cm' +
        p('圓錐愈近尖端，水平截面愈小。當水深減半，水面半徑也減半，剩下的水只佔一整杯的八分之一。',
          'The cone’s sections narrow towards the tip. At half depth the surface radius also halves, leaving one eighth of a measure.') + '</div>';
    }
    controls += p('改動兩器的共同尺寸會重新開始實驗。', 'Changing either shared dimension starts a fresh trial.') +
      u.range('r', ['共同內半徑（cm）', 'Shared inner radius (cm)'], s.r, 2, 5) +
      u.range('h', ['共同垂直高度（cm）', 'Shared perpendicular height (cm)'], s.h, 3, 9);
    return P.workspace(picture, controls);
  }

  function transferQuestion(random) {
    const choose = values => values[P.integer(random, 0, values.length - 1)];
    const r = choose([3, 2, 4]), h = choose([6, 3, 9]), factor = choose([2, 3]);
    const R = r * factor, coefficient = r ** 2 * h / 3, area = R ** 2;
    const answer = coefficient / area;
    const depthText = Number.isInteger(answer * 100) ? String(answer) : h / 3 + '/' + factor ** 2;
    const hint = ['水轉移後體積不變。比較兩個底圓的面積，想想同一杯水在闊圓柱內有多深。',
      'The volume of water stays the same. Compare the areas of the two base discs. How deep will that volume be in the wider cylinder?'];
    const bareNumber = value => P.normalize(value).replace(/\s*cm$/i, '').trim();
    return {
      data: {kind: 'cone-transfer-depth', r, h, R},
      answer,
      prompt: [
        '把一整杯內半徑 ' + r + ' cm、垂直高度 ' + h + ' cm 的圓錐量杯的水，全部倒進一個內半徑 ' + R + ' cm、高 ' + h +
          ' cm 的空圓柱。求水深（cm），並解釋底面變闊怎樣影響水深。可用分數作答。',
        'Empty a full conical measure of inner radius ' + r + ' cm and perpendicular height ' + h + ' cm into an empty cylinder of inner radius ' +
          R + ' cm and height ' + h + ' cm. Find the water depth (cm). Explain how the wider base affects the depth. Fractions are accepted.'
      ],
      figure: u => vessels(u, {r, R, h}, {coneDepth: h, waterRadius: r, cylinderDepth: 0}, Math.min(24, 120 / R), null, true),
      hint,
      solution: ['一整杯的體積是 ' + coefficient + 'π cm³。圓柱底面積是 ' + area + 'π cm²，是量杯底面積的 ' + factor ** 2 +
        ' 倍。相同水量攤在較大底面上，水深是 ' + coefficient + 'π ÷ (' + area + 'π) = ' + depthText + ' cm。',
      'The measure holds ' + coefficient + 'π cm³. The cylinder base area is ' + area + 'π cm², or ' + factor ** 2 +
        ' times the cone base area. The same volume spreads over this wider base, giving a depth of ' + coefficient + 'π ÷ (' + area + 'π) = ' + depthText + ' cm.'],
      grade: value => P.gradeNumber(bareNumber(value), answer),
      diagnose(value) {
        const numeric = bareNumber(value);
        if (P.gradeNumber(numeric, h / 3)) return ['水深等於量杯高度的三分之一時，兩器的底面積有甚麼關係？核對題目中的兩個半徑。',
          'Which base areas must match for a rise of one third of the cone height? Check the two radii in this question.'];
        if (P.gradeNumber(numeric, h / (3 * factor))) return ['你用了半徑的倍率。圓面積隨半徑的平方改變，試求圓柱底面積是量杯底面積的多少倍。',
          'That uses the radius factor. Disc area scales with the square of the radius. How many cone base discs have the same area as the cylinder base?'];
        return hint;
      }
    };
  }

  function orbit(s, dx, dy) {
    return {...s, camera: {...s.camera, yaw: s.camera.yaw - dx * .012, pitch: s.camera.pitch - dy * .012}};
  }

  const lab = {fragment: 'cone-transfer', title: ['圓錐量杯', 'Measure with a cone'], initial, act, move, orbit, render, presentationActions: ['view']};
  section.modules.push(lab);
  const previousGenerate = section.generate;
  section.generate = (random, level) => level > 0 && random() < .3 ? transferQuestion(random) : previousGenerate(random, level);
  if (typeof module === 'object' && module.exports) module.exports = {lab, measures, transferQuestion};
})(globalThis);
