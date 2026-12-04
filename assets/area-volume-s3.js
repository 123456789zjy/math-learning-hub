(function (root) {
  'use strict';

  const P = root.S1Planar;
  const F = root.MathRenderer;
  const A = () => root.AreaVolumeSolids;
  const C = P.colors;
  const pi = Math.PI;
  const width = ['底面長（cm）', 'Base length (cm)'];
  const depth = ['底面闊（cm）', 'Base width (cm)'];
  const height = ['垂直高度（cm）', 'Perpendicular height (cm)'];
  const radius = ['底面半徑（cm）', 'Base radius (cm)'];
  const sphereRadius = ['球半徑（cm）', 'Sphere radius (cm)'];
  const dimensionColors = {height: C.orange, radius: C.teal, slantHeight: C.purple};
  const number = n => F.escape(P.number(Number(n.toFixed(5))));
  const square = text => F.power(text, 2);
  const cube = text => F.power(text, 3);
  const math = {B: F.variable('B'), h: F.variable('h'), r: F.variable('r'), l: F.variable('ℓ'), k: F.variable('k')};

  const range = (u, s, key, name, min, max, step) => u.range(key, name, s[key], min, max, step);
  const control = (u, key, zh, en) => u.reveal(key, [zh, en], [zh, en]);
  const controls = parts => P.actions(parts.join(''));
  const prompt = (u, zh, en) => '<p class="lab-caption">' + u.escape(u.t(zh, en)) + '</p>';
  const result = (u, markup) => '<div data-lab-result>' + u.math(markup) + '</div>';
  const label = (name, value) => name + ' = ' + number(value) + ' cm';
  const bounds = (value, min, max, step = 1) => P.clamp(Math.round(value / step) * step, min, max);

  function scene(u, s, meshes, name, options = {}, orbit = true) {
    const svg = orbit && u.orbitSvg ? u.orbitSvg.bind(u) : u.svg.bind(u);
    const {overlay = '', ...settings} = options;
    return svg(A().draw(meshes, {camera: s.camera, width: 640, height: 360, ...settings}) + overlay, name, 640, 360);
  }

  function model(title, defaults, inputs, render, move) {
    return {
      title,
      initial: () => ({...defaults}),
      act(s, key, value) {
        if (key === 'reset-camera') return s.camera ? {...s, camera: undefined} : s;
        if (!Object.hasOwn(inputs, key)) return s;
        const setting = inputs[key];
        const [min, max, step] = setting;
        const next = typeof min === 'number' ? bounds(value, min, max, step) : (setting.includes(value) ? value : s[key]);
        return next === s[key] ? s : {...s, [key]: next};
      },
      orbit(s, dx, dy) {
        const initial = s.camera || root.GeometryRenderer.isometric;
        return {...s, camera: {...initial, yaw: initial.yaw - dx * .012, pitch: initial.pitch - dy * .012}};
      },
      render,
      move
    };
  }

  function netModel(title, defaults, inputs, render) {
    const section = model(title, {...defaults, unfold: 0}, {...inputs, unfold: [0, 100]}, render);
    return {...section, animation: {key: 'unfold'}, act(state, key, value) {
      if (key === 'net-top') return {...state, camera: {yaw: 0, pitch: -pi / 2, zoom: 1}};
      return section.act(state, key, value);
    }};
  }

  function netControls(u, s) {
    return range(u, s, 'unfold', ['展開程度（%）', 'Unfold progress (%)'], 0, 100) +
      controls([
        u.animate?.() || '',
        u.button('unfold', ['完全摺合', 'Fold fully'], 0),
        u.button('unfold', ['完全展開', 'Unfold fully'], 100),
        u.button('net-top', ['從上方看', 'View from above']),
        u.button('reset-camera', ['重設視角', 'Reset view'])
      ]);
  }

  function dimension(mesh, key, text, color, extras = {}) {
    const endpoints = mesh.dimensions[key];
    if (!endpoints) return [];
    const [a, b] = Array.isArray(endpoints) ? endpoints : [endpoints.a, endpoints.b];
    const rightAngleTo = key === 'height' ? mesh.section(0)
      .find(point => Math.hypot(point[0] - a[0], point[2] - a[2]) > .01) : undefined;
    return [{a, b, text, color, rightAngleTo, ...extras}];
  }

  function section(points, color = '#c38434') {
    return {points, color, opacity: .7};
  }

  function circle(r, y, x = 0, z = 0) {
    return Array.from({length: 64}, (_, i) => {
      const angle = i * 2 * pi / 64;
      return [x + r * Math.cos(angle), y, z + r * Math.sin(angle)];
    });
  }

  function elevation(u, params) {
    const {bottom, top = 0, height: h, shift = 0, showMeasures = false, slider, slice, shape = 'pyramid', segments = {}} = params;
    const view = P.frame(320, 285, 24);
    const apex = [shift, h];
    const cutY = h * (slice ?? 0);
    const cutHalf = bottom + (top - bottom) * cutY / h;
    const cutX = shift * cutY / h;
    const corners = [[-bottom, 0], [bottom, 0], [shift + top, h], ...(top ? [[shift - top, h]] : [])];
    const projection = [shift, 0];
    let body = P.poly(view, corners, C.ink, '#b4d5e9', .68);
    if (shape === 'cone') {
      body += P.line(view, [-bottom, 0], [bottom, 0], C.teal, 3);
    }
    if (slice !== undefined && cutY > 0 && cutY < h && showMeasures) {
      body += P.line(view, [cutX - cutHalf, cutY], [cutX + cutHalf, cutY], '#a26726', 4);
    }
    if (showMeasures) {
      if (Math.abs(shift) > bottom) body += P.line(view, [Math.sign(shift) * bottom, 0], projection, C.muted, 2, '6 5');
      if (h > 0) body += P.line(view, projection, apex, C.orange, 2.8, '6 4') +
        P.right(view, projection, shift <= 0 ? 0 : 90, .3, C.orange) +
        P.label(view, [shift, h / 2], segments.height || label('h', h), C.orange, 20, [14, 12], 'start');
      if (shape === 'cone') {
        const slant = Math.hypot(bottom, h);
        body += P.line(view, [bottom, 0], apex, C.purple, 3) +
          P.label(view, [bottom / 2, h / 2], segments.slant || label('ℓ', slant), C.purple, 19, [17, -16], 'start') +
          P.line(view, [0, 0], [bottom, 0], C.teal, 3) +
          P.label(view, [bottom / 2, 0], segments.radius || label('r', bottom), C.teal, 20, [0, 21]);
      }
    }
    if (slider === 'apex') body += P.mark(view, apex, 'apex', C.teal, u.t('拖動頂點', 'Drag apex'))
      .replace('data-step="' + view.scale + '"', 'data-step="' + view.scale * .25 + '"');
    return {body, view};
  }

  const pyramid = model(['稜錐（角錐）的結構與體積', 'Pyramid structure and volume'],
    {b: 6, d: 4, h: 6, x: 0, t: .5}, {b: [2, 10], d: [2, 10], h: [2, 9], x: [-6, 6, .25], t: [.1, .9, .05]},
    (s, u) => {
      const mesh = A().pyramid(s.b, s.h, s.d, 0, [s.x, 0]);
      const measure = u.visible('height');
      const cut = u.visible('section');
      const solid = scene(u, s, [{mesh}], ['稜錐及可選橫切面', 'Pyramid and optional parallel section'], {
        scale: 17, dimensions: measure ? dimension(mesh, 'height', label('h', s.h), C.orange) : [],
        sections: cut ? [section(mesh.section(s.t))] : []
      });
      const side = u.visible('elevation') ? u.svg(elevation(u, {
        bottom: s.b / 2, height: s.h, shift: s.x, showMeasures: measure, slider: 'apex', slice: cut ? s.t : undefined
      }).body, ['可拖動頂點的正視圖', 'Elevation with draggable apex']) : '';
      const foot = Math.abs(s.x) < s.b / 2 ? ['在底面內', 'inside the base'] : Math.abs(s.x) === s.b / 2 ?
        ['在底面邊界', 'on the base boundary'] : ['在底面外', 'outside the base'];
      const classification = s.x !== 0 ? ['斜稜錐', 'Oblique pyramid'] : s.b === s.d ?
        ['正稜錐', 'Regular pyramid'] : ['直立稜錐，底面是非正方形的長方形', 'Right pyramid with a non-square rectangular base'];
      return P.workspace(solid + side, [
        range(u, s, 'b', width, 2, 10),
        range(u, s, 'd', depth, 2, 10),
        range(u, s, 'h', height, 2, 9),
        range(u, s, 'x', ['頂點水平位移（cm）', 'Horizontal apex offset (cm)'], -6, 6, .25),
        controls([control(u, 'height', '顯示垂足與分類', 'Show height foot and classification'),
          control(u, 'elevation', '顯示正視圖', 'Show elevation'),
          control(u, 'section', '顯示平行切面', 'Show parallel section'),
          control(u, 'volume', '揭示體積', 'Reveal volume')]),
        measure ? prompt(u, classification[0] + '。垂足' + foot[0] + '。', classification[1] + '. The projection lies ' + foot[1] + '.') : '',
        cut ? range(u, s, 't', ['由底面起的切面位置（比例）', 'Section position from base (fraction)'], .1, .9, .05) +
          result(u, number(s.b * (1 - s.t)) + ' cm × ' + number(s.d * (1 - s.t)) + ' cm') : '',
        u.visible('volume') ? result(u, '<i>V</i> = ' + F.fraction(math.B + math.h, '3') + ' = ' +
          F.fraction(number(s.b) + ' × ' + number(s.d) + ' × ' + number(s.h), '3') +
          (Number.isInteger(mesh.volume) ? ' = ' : ' ≈ ') + number(mesh.volume) + ' cm³') : '',
        prompt(u, '保持底面和垂直高度不變。把頂點推到一側，哪些量會變？', 'Keep the base and perpendicular height fixed. Which measurements change as you move the apex sideways?')
      ].join(''));
    }, (s, _key, [x]) => {
      const view = elevation({t: () => ''}, {bottom: s.b / 2, height: s.h, shift: s.x}).view;
      const shift = bounds(view.world([x, 285])[0], -6, 6, .25);
      return shift === s.x ? s : {...s, x: shift};
    });

  function frustum(isCone) {
    const sectionName = isCone ? ['圓錐平截頭體', 'Conical frustum'] : ['稜錐平截頭體', 'Pyramid frustum'];
    const baseRange = isCone ? radius : width;
    const trimData = (s) => {
      const removedH = s.h * s.k;
      const keptH = s.h - removedH;
      const full = isCone ? A().cone(s.b, s.h) : A().pyramid(s.b, s.h, s.d);
      const removed = isCone ? A().cone(s.b * s.k, removedH) : A().pyramid(s.b * s.k, removedH, s.d * s.k);
      const kept = isCone ? A().cone(s.b, keptH, s.b * s.k) : A().pyramid(s.b, keptH, s.d, s.k);
      return {removed, full, kept, removedH, keptH};
    };
    return model(sectionName, {b: 5, d: 4, h: 8, k: .45}, {b: [2, 8], d: [2, 8], h: [3, 10], k: [.1, .9, .05]},
      (s, u) => {
        const {removed, full, kept, removedH, keptH} = trimData(s);
        const pieces = [{mesh: kept, offset: [0, -removedH / 2, 0]}];
        if (u.visible('cap')) pieces.push({mesh: removed, offset: [0, keptH / 2, 0], opacity: .4});
        const measure = u.visible('volume');
        const dimensions = measure ? dimension(kept, 'height', label('h', keptH), C.orange, {dash: true})
          .map(item => ({...item, a: [item.a[0], item.a[1] - removedH / 2, item.a[2]],
            b: [item.b[0], item.b[1] - removedH / 2, item.b[2]],
            rightAngleTo: [item.rightAngleTo[0], item.rightAngleTo[1] - removedH / 2, item.rightAngleTo[2]]})) : [];
        const frame = scene(u, s, pieces, sectionName, {scale: isCone ? 13 : 19, dimensions});
        return P.workspace(frame, [
          range(u, s, 'b', baseRange, 2, 8),
          isCone ? '' : range(u, s, 'd', depth, 2, 8),
          range(u, s, 'h', ['完整立體高度（cm）', 'Full solid height (cm)'], 3, 10),
          range(u, s, 'k', ['移除部分高度 ÷ 完整高度', 'Removed height ÷ full height'], .1, .9, .05),
          controls([control(u, 'cap', '顯示切去的部分', 'Show removed solid'), control(u, 'volume', '揭示相似比例及體積', 'Reveal similarity and volume')]),
          measure ? result(u, number(removedH) + ' cm ÷ ' + number(s.h) + ' cm = ' + number(s.k) + '<br>' +
            '<i>V</i><sub>removed</sub> = ' + cube(number(s.k)) + ' × <i>V</i><sub>full</sub><br>' +
            '<i>V</i><sub>frustum</sub> = ' + number(full.volume) + ' − ' + number(removed.volume) + ' ≈ ' + number(kept.volume) + ' cm³') : '',
          prompt(u, '把切去部分的高度比例加倍。切去的體積是原來的兩倍嗎？',
            'Double the height fraction of the removed piece. Is its volume just double?')
        ].join(''));
      });
  }

  function rectangularPyramidNet(width, depth, height, progress) {
    const b = width / 2, d = depth / 2;
    const base = [[-b, 0, -d], [b, 0, -d], [b, 0, d], [-b, 0, d]];
    const apex = [0, height, 0];
    const sides = base.map((a, i) => {
      const next = base[(i + 1) % base.length];
      const foot = P.midpoint(a, next);
      foot.push((a[2] + next[2]) / 2);
      const run = Math.hypot(foot[0], foot[2]);
      const slant = Math.hypot(height, run);
      const angle = (1 - progress) * Math.atan2(height, -run);
      const outward = slant * Math.cos(angle) / run;
      const tip = progress === 0 ? apex : [
        foot[0] * (1 + outward), slant * Math.sin(angle), foot[2] * (1 + outward)
      ];
      return {a, next, foot, tip, run, slant};
    });
    const faces = [{points: base, role: 'base', twoSided: progress > 0}, ...sides.map(({a, next, tip}) =>
      ({points: [next, a, tip], role: 'lateral', twoSided: progress > 0}))];
    const extent = Math.max(height, Math.hypot(b, d), b + sides[1].slant, d + sides[0].slant);
    return {mesh: {faces}, base, sides, extent};
  }

  const precisionLabel = (symbol, length) => symbol + (Number.isInteger(length) ? ' = ' : ' ≈ ') + number(length) + ' cm';

  const pyramidNet = netModel(['直立稜錐的展開圖', 'Net of a right pyramid'],
    {b: 6, d: 4, h: 4}, {b: [2, 9], d: [2, 9], h: [2, 8]},
    (s, u) => {
      const net = rectangularPyramidNet(s.b, s.d, s.h, s.unfold / 100);
      const show = u.visible('heights');
      const [widthSide, depthSide] = net.sides;
      const surfaceArea = s.b * s.d + s.b * widthSide.slant + s.d * depthSide.slant;
      const measures = show ? [widthSide, depthSide].map(({foot, tip, next, slant}, i) => ({
        a: foot, b: tip, rightAngleTo: next, text: precisionLabel(i ? 'ℓ₂' : 'ℓ₁', slant),
        color: i ? C.orange : C.purple, dash: true
      })) : [];
      const picture = scene(u, s, [{mesh: net.mesh}], ['可旋轉的稜錐與展開圖', 'Rotatable pyramid and unfolding net'],
        {scale: Math.min(27, 152 / net.extent), dimensions: measures});
      return P.workspace(picture, [
        netControls(u, s),
        range(u, s, 'b', width, 2, 9),
        range(u, s, 'd', depth, 2, 9),
        range(u, s, 'h', height, 2, 8),
        controls([control(u, 'heights', '顯示兩組斜高', 'Show the two slant heights'), control(u, 'area', '揭示總表面面積', 'Reveal total surface area')]),
        show ? result(u, 'ℓ₁² = ' + square(number(s.h)) + ' + ' + square(number(widthSide.run)) + '<br>ℓ₂² = ' +
          square(number(s.h)) + ' + ' + square(number(depthSide.run))) : '',
        u.visible('area') ? result(u, '<i>A</i><sub>total</sub> = ' + number(s.b * s.d) + ' + ' + number(s.b) + 'ℓ₁ + ' +
          number(s.d) + 'ℓ₂ ≈ ' + number(surfaceArea) + ' cm²') : '',
        prompt(u, '沿底邊展開四個三角面。觀察斜高在展開時是否改變。',
          'Unfold the four triangles along their base edges. Does the slant height change?')
      ].join(''));
    });

  const pyramidNames = [
    ['三角錐', 'Triangular pyramid'], ['四角錐', 'Quadrilateral pyramid'],
    ['五角錐', 'Pentagonal pyramid'], ['六角錐', 'Hexagonal pyramid']
  ];
  const bases = [
    ['3', ['正三角形', 'Equilateral triangle']], ['4', ['正方形', 'Square']],
    ['5', ['正五邊形', 'Regular pentagon']], ['6', ['正六邊形', 'Regular hexagon']]
  ];
  function pyramidEdgeReading(symbol, length) {
    const rounded = Number(length.toFixed(3));
    const sign = Math.abs(length - rounded) < 1e-10 ? '=' : '≈';
    return symbol + ' ' + sign + ' ' + rounded + ' cm';
  }

  function pyramidEdgeComparison(u, mesh, sameEdges) {
    // A fixed 11 cm scale covers the largest lateral edge across all four bases.
    const rows = [
      [u.t('底稜', 'Base edge'), 'b', mesh.side, C.teal],
      [u.t('側稜', 'Slant edge'), 'e', mesh.slantEdge, C.purple]
    ].map(([title, symbol, length, color]) => {
      return '<div>' + u.escape(title) + ' <span class="math">' + pyramidEdgeReading(symbol, length) + '</span>' +
        '<svg aria-hidden="true" viewBox="0 0 110 3" style="display:block;width:100%;height:auto">' +
        '<path d="M0 1.5h110" stroke="currentColor" stroke-opacity=".12"/>' +
        '<path d="M0 1.5h' + (10 * length) + '" stroke="' + color + '" stroke-width="1.6"/></svg></div>';
    });
    return '<div data-pyramid-edge-comparison>' + rows.join('') +
      (sameEdges ? '' : prompt(u, '保持垂直高度不變。拉長底邊時，底面頂點離底面中心更遠，側稜也隨之變長。',
        'Keep the perpendicular height fixed. A longer base edge moves the base vertex farther from the centre, lengthening the slant edge.')) + '</div>';
  }
  const namingPyramid = model(['命名稜錐與辨認正四面體', 'Name pyramids and identify a regular tetrahedron'],
    {n: '3', b: 5, h: 6, mode: 'free'}, {n: ['3', '4', '5', '6'], b: [2, 7], h: [2, 8, .25], mode: ['free', 'equal']},
    (s, u) => {
      const sides = Number(s.n);
      const tetrahedron = sides === 3;
      const sameEdges = tetrahedron && s.mode === 'equal';
      const h = sameEdges ? s.b * Math.sqrt(2 / 3) : s.h;
      const mesh = A().regularPyramid(sides, s.b, h);
      const measure = u.visible('edges');
      const base = u.visible('base');
      const name = tetrahedron ? ['三角錐，也是四面體', 'Triangular pyramid and tetrahedron'] : pyramidNames[sides - 3];
      const picture = scene(u, s, [{mesh}], ['可旋轉的正多邊形底稜錐', 'Rotatable pyramid with a regular polygon as its base'], {
        scale: 21, sections: base ? [{points: mesh.section(0), color: C.teal, opacity: .45, dash: false}] : [],
        dimensions: measure ? [...dimension(mesh, 'width', label('b', s.b), C.teal, {dy: 19}),
          ...dimension(mesh, 'slantEdge', pyramidEdgeReading('e', mesh.slantEdge), C.purple, {dx: 33})] : []
      });
      return P.workspace(picture, [
        u.select('n', ['底面形狀', 'Base shape'], s.n, bases),
        range(u, s, 'b', ['底邊長（cm）', 'Base edge length (cm)'], 2, 7),
        measure ? pyramidEdgeComparison(u, mesh, sameEdges) : '',
        sameEdges ? prompt(u, '垂直高度隨底邊長更新，保持稜長相等。',
          'Perpendicular height follows the base edge length to keep all edges equal.') : range(u, s, 'h', height, 2, 8, .25),
        tetrahedron ? controls([u.button('mode', sameEdges ?
          ['自由改變垂直高度', 'Adjust perpendicular height freely'] :
          ['令側稜與底稜相等', 'Make slant and base edges equal'], sameEdges ? 'free' : 'equal', sameEdges)]) : '',
        controls([control(u, 'base', '顯示底面及名稱', 'Show the base and name'),
          control(u, 'edges', '比較底稜與側稜', 'Compare base and slant edges')]),
        base ? prompt(u, '底面有 ' + sides + ' 條邊。' + name[0] + '。',
          'The base has ' + sides + ' sides. ' + name[1] + '.') : '',
        measure && tetrahedron ? prompt(u, sameEdges ? '六條稜全等，四個面都是等邊三角形，組成正四面體。' :
          '三角錐有四個三角形面。比較底稜與側稜，判斷這個四面體是否為正四面體。',
          sameEdges ? 'All six edges are equal. Four equilateral triangles form a regular tetrahedron.' :
            'A tetrahedron has four triangular faces. Compare its base edges and slant edges to decide whether it is regular.') : '',
        prompt(u, '旋轉立體，辨認底面的邊數。垂直高度改變時，名稱會改變嗎？',
          'Rotate the solid and count the base edges. Does changing perpendicular height change its name?')
      ].join(''));
    });

  const cone = model(['直立圓錐結構與體積', 'Right-cone structure and volume'],
    {r: 4, h: 6, t: .5}, {r: [1, 7], h: [2, 9], t: [.1, .9, .05]},
    (s, u) => {
      const mesh = A().cone(s.r, s.h);
      const measure = u.visible('measure');
      const cut = u.visible('section');
      const iso = scene(u, s, [{mesh}], ['直立圓錐', 'Right circular cone'], {scale: 19,
        dimensions: measure ? dimension(mesh, 'height', label('h', s.h), C.orange, {dash: true}) : [],
        sections: cut ? [section(mesh.section(s.t))] : []});
      const side = measure ? u.svg(elevation(u, {bottom: s.r, height: s.h, showMeasures: true, shape: 'cone',
        slice: cut ? s.t : undefined}).body, ['圓錐的軸截面', 'Axial section of a cone']) : '';
      return P.workspace(iso + side, [
        range(u, s, 'r', radius, 1, 7),
        range(u, s, 'h', height, 2, 9),
        controls([control(u, 'measure', '顯示半徑、高度和斜高', 'Show radius, height and slant'),
          control(u, 'section', '顯示平行切面', 'Show parallel section'), control(u, 'volume', '揭示體積', 'Reveal volume')]),
        cut ? range(u, s, 't', ['由底面起的切面位置（比例）', 'Section position from base (fraction)'], .1, .9, .05) +
          result(u, math.r + '<sub>section</sub> = ' + number(s.r * (1 - s.t)) + ' cm') : '',
        measure ? result(u, square(math.l) + ' = ' + square(math.r) + ' + ' + square(math.h) +
          ' = ' + number(s.r ** 2 + s.h ** 2) + ' cm²') : '',
        u.visible('volume') ? result(u, '<i>V</i> = ' + F.fraction('π' + square(math.r) + math.h, '3') +
          ' = ' + F.fraction(number(s.r ** 2 * s.h) + 'π', '3') + ' cm³') : '',
        prompt(u, '改變高度時，底面半徑保持不變。哪一條線是體積公式需要的長度？',
          'Change the height while holding the base radius fixed. Which segment belongs in the volume formula?')
      ].join(''));
    });

  const coneNet = model(['圓錐曲面與扇形', 'Cone surface and its sector'],
    {r: 4, h: 5}, {r: [1, 7], h: [2, 9]},
    (s, u) => {
      const view = P.frame(195, 180, 13);
      const circleView = P.frame(488, 180, 13);
      const slant = Math.hypot(s.r, s.h);
      const angle = 360 * s.r / slant;
      const start = 90 - angle / 2;
      const measure = u.visible('dimensions');
      const body = P.wedge(view, [0, 0], start, angle, slant, C.blue, true) +
        P.wedge(circleView, [0, 0], 0, 360, s.r, C.teal, true) +
        (measure ? P.arc(view, [0, 0], start, angle, slant, C.orange, 3.2) +
          P.arc(circleView, [0, 0], 0, 360, s.r, C.orange, 3.2) +
          P.label(view, [0, 0], label('ℓ', slant), C.purple, 19, [0, 24]) +
          P.label(view, [0, 0], P.angleText(angle), C.blue, 19, [0, -16]) +
          P.line(circleView, [0, 0], [s.r, 0], C.teal, 2.4) +
          P.label(circleView, [0, 0], label('r', s.r), C.teal, 19, [0, 23]) : '');
      return P.workspace(u.svg(body, ['圓錐的扇形曲面和圓形底面', 'Sector and circular base of a cone']), [
        range(u, s, 'r', radius, 1, 7),
        range(u, s, 'h', height, 2, 9),
        controls([control(u, 'dimensions', '比較弧長與底面周界', 'Compare arc length and base perimeter'),
          control(u, 'area', '揭示曲面及總表面面積', 'Reveal curved and total surface areas')]),
        measure ? result(u, F.fraction('θ', '360°') + ' × 2π' + math.l + ' = 2π' + math.r +
          ' = ' + number(2 * s.r) + 'π cm') : '',
        u.visible('area') ? result(u, '<i>A</i><sub>curved</sub> = π' + math.r + math.l + ' ≈ ' +
          number(pi * s.r * slant) + ' cm²<br><i>A</i><sub>total</sub> = π' + math.r + math.l + ' + π' + square(math.r) +
          ' ≈ ' + number(pi * s.r * (slant + s.r)) + ' cm²') : '',
        prompt(u, '固定底面半徑，拉高圓錐。扇形變窄時，弧長會縮短嗎？',
          'Keep the base radius fixed and increase the cone height. As the sector becomes narrower, does the arc get shorter?')
      ].join(''));
    });

  const sphere = model(['球、橫切面與半球', 'Sphere, sections and hemisphere'],
    {r: 4, p: .5}, {r: [1, 7], p: [0, 1, .05]},
    (s, u) => {
      const ball = A().sphere(s.r);
      const half = A().hemisphere(s.r);
      const showSection = u.visible('section');
      const showHalf = u.visible('hemisphere');
      const showDiameter = u.visible('diameter');
      const y = s.r * (2 * s.p - 1);
      const rSection = Math.sqrt(Math.max(0, s.r ** 2 - y ** 2));
      const sec = ball.section(s.p);
      const dimensions = showDiameter ? dimension(ball, 'diameter', label('d', 2 * s.r), C.teal, {dash: true}) : [];
      const body = showHalf ? A().draw([{mesh: ball}], {camera: s.camera, scale: 18, width: 320, height: 330,
        dimensions, sections: showSection ? [section(sec)] : []}) + '<g transform="translate(320 0)">' +
        A().draw([{mesh: half}], {camera: s.camera, scale: 18, width: 320, height: 330}) + '</g>' : '';
      const diagram = showHalf ? (u.orbitSvg || u.svg)(body, ['相同半徑的球與半球', 'Sphere and hemisphere with the same radius'], 640, 330) :
        scene(u, s, [{mesh: ball}], ['球及可選平行切面', 'Sphere and optional parallel section'],
          {scale: 18, dimensions, sections: showSection ? [section(sec)] : []});

      return P.workspace(diagram, [
        range(u, s, 'r', sphereRadius, 1, 7),
        controls([control(u, 'diameter', '顯示直徑', 'Show diameter'),
          control(u, 'section', '顯示平行切面', 'Show parallel section'),
          control(u, 'hemisphere', '比較同半徑的半球', 'Compare a hemisphere of the same radius'),
          control(u, 'measures', '揭示體積及表面面積', 'Reveal volume and surface area')]),
        showSection ? range(u, s, 'p', ['由最底點起的切面位置（比例）', 'Section position from the bottom (fraction)'], 0, 1, .05) +
          (rSection > 0 ? result(u, math.r + '<sub>section</sub> ≈ ' + number(rSection) + ' cm') :
            prompt(u, '切面只碰到球的一點。', 'The cutting plane touches the sphere at one point.')) : '',
        u.visible('measures') ? result(u, '<i>V</i><sub>sphere</sub> = ' +
          F.fraction('4π' + cube(math.r), '3') + ' ≈ ' + number(ball.volume) + ' cm³<br><i>A</i><sub>sphere</sub> = 4π' +
          square(math.r) + ' = ' + number(4 * s.r ** 2) + 'π cm²' +
          (showHalf ? '<br><i>V</i><sub>hemisphere</sub> = ' + F.fraction('2π' + cube(math.r), '3') +
            ' ≈ ' + number(half.volume) + ' cm³<br><i>A</i><sub>closed hemisphere</sub> = 2π' + square(math.r) +
            ' + π' + square(math.r) + ' = ' + number(3 * s.r ** 2) + 'π cm²' : '')) : '',
        prompt(u, '切到球的正中央時，截面是甚麼形狀？切開後，半球多了哪個外露的面？',
          'What is the section through the centre? Which additional face is exposed when the sphere is cut?')
      ].join(''));
    });

  function waterDiagram(u, s, reveal) {
    const view = P.frame(305, 321, 24);
    const start = 9;
    const capacity = 12.5;
    const rise = s.n * 4 * s.r ** 3 / (3 * s.R ** 2);
    const final = reveal ? start + rise : start;
    let body = P.poly(view, [[-s.R, 0], [s.R, 0], [s.R, final], [-s.R, final]], '#297d98', '#afdbeb', .64) +
      P.line(view, [-s.R, capacity], [-s.R, 0], C.ink, 3) + P.line(view, [-s.R, 0], [s.R, 0], C.ink, 3) +
      P.line(view, [s.R, 0], [s.R, capacity], C.ink, 3) +
      P.line(view, [0, 0], [s.R, 0], C.teal, 3) + P.label(view, [s.R / 2, 0], label('R', s.R), C.teal, 20, [0, 19]);
    if (reveal) {
      for (let i = 0; i < s.n; i++) {
        const x = (i % 2 === 0 ? -1.04 : 1.04) * s.r;
        const y = (i < 2 ? 1.05 : 3.13) * s.r;
        const [cx, cy] = view.point([x, y]);
        body += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (24 * s.r) + '" fill="#d9caf2" stroke="#5b418d" stroke-width="2.6"/>';
      }
      body += P.line(view, [-s.R, start], [s.R, start], C.muted, 2, '6 4') +
        P.label(view, [-s.R, start], u.t('原水位', 'Before'), C.muted, 16, [8, 16], 'start') +
        P.label(view, [s.R, final], u.t('水位上升', 'After'), '#297d98', 16, [-8, -16], 'end');
    }
    return u.svg(body, ['圓柱容器的剖面', 'Section through a cylindrical vessel'], 640, 360);
  }

  const water = model(['浸沒與水位', 'Submersion and water level'],
    {r: 2, R: 5, n: 2}, {r: [1, 2, .25], R: [4.5, 10, .25], n: [1, 4]},
    (s, u) => {
      const immersed = u.visible('immersed');
      const rise = s.n * A().sphere(s.r).volume / (pi * s.R ** 2);
      return P.workspace(waterDiagram(u, s, immersed), [
        range(u, s, 'r', sphereRadius, 1, 2, .25),
        range(u, s, 'R', ['圓柱容器內半徑（cm）', 'Vessel inner radius (cm)'], 4.5, 10, .25),
        range(u, s, 'n', ['相同實心球的數量', 'Number of identical solid spheres'], 1, 4),
        controls([control(u, 'immersed', '完全浸沒實心球', 'Fully submerge the spheres'),
          control(u, 'calculation', '揭示水位計算', 'Reveal water-level calculation')]),
        u.visible('calculation') ? result(u, 'Δ' + math.h + ' = ' + F.fraction(number(s.n) + ' × 4π × ' + cube(number(s.r)),
          '3 × π × ' + square(number(s.R))) + ' ≈ ' + number(rise) + ' cm') : '',
        prompt(u, '浸沒相同的球，換成更寬的容器。水位上升的高度如何改變？',
          'Submerge the same spheres in a wider vessel. What happens to the rise in water level?')
      ].join(''));
    });

  function capsule(s) {
    const c = A().cylinder(s.r, s.h);
    const half = A().hemisphere(s.r);
    const shift = (s.r + s.h) / 2;
    const top = half.faces.filter(face => face.role === 'lateral').map(face => ({
      ...face, points: face.points.map(([x, y, z]) => [x, y + shift, z])
    }));
    const bottom = top.map(face => ({...face, points: [...face.points].reverse().map(([x, y, z]) => [x, -y, z])}));
    const points = new Map();
    const vertex = point => {
      const key = point.map(value => Math.round(value * 1e8)).join(',');
      if (!points.has(key)) points.set(key, point);
      return points.get(key);
    };
    const faces = [...c.faces.filter(face => face.role === 'lateral'), ...top, ...bottom];
    return {faces: faces.map(face => ({...face, points: face.points.map(vertex)}))};
  }

  const capsuleLab = model(['圓柱與半球的外露表面', 'Exposed surface of a cylinder and hemispheres'],
    {r: 3, h: 6}, {r: [1, 5], h: [2, 8]},
    (s, u) => {
      const seam = u.visible('seam');
      const view = scene(u, s, [{mesh: capsule(s)}], ['圓柱兩端各接一個半球', 'Cylinder capped by two hemispheres'], {
        scale: 16,
        sections: seam ? [
          {points: circle(s.r, s.h / 2), color: '#a26726', opacity: .08},
          {points: circle(s.r, -s.h / 2), color: '#a26726', opacity: .08}
        ] : []
      });
      return P.workspace(view, [
        range(u, s, 'r', ['共同半徑（cm）', 'Common radius (cm)'], 1, 5),
        range(u, s, 'h', ['兩接縫之間的長度（cm）', 'Length between seams (cm)'], 2, 8),
        controls([control(u, 'seam', '標記兩個接面', 'Mark the two joining discs'),
          control(u, 'area', '揭示外露面積', 'Reveal exposed area')]),
        seam ? prompt(u, '兩個圓形接面在立體內部。', 'The two joining discs are internal.') : '',
        u.visible('area') ? result(u, '<i>A</i><sub>exposed</sub> = 2π' + math.r + math.h + ' + 4π' + square(math.r) +
          ' = ' + number(2 * s.r * s.h + 4 * s.r ** 2) + 'π cm²') : '',
        prompt(u, '沿接縫把兩個半球移開。哪些面是原來從外面看得到的？',
          'Imagine separating the hemispheres at the seams. Which faces were visible from outside?')
      ].join(''));
    });

  const scaleLab = model(['長度、面積與體積的倍率', 'Length, area and volume scale factors'],
    {kind: 'plane', k: 1.5, a: 4, b: 3}, {kind: ['plane', 'solid'], k: [.5, 2, .05], a: [2, 5], b: [2, 5]},
    (s, u) => {
      const scale = 19;
      const size = 265;
      const [viewA, viewB] = [P.frame(154, 188, scale), P.frame(462, 188, scale)];
      const show = u.visible('measures');
      const kinds = [['plane', ['長方形', 'Rectangles']], ['solid', ['相似圓錐', 'Similar cones']]];
      const rectangle = (v, k, handle) => {
        const a = s.a * k / 2, b = s.b * k / 2;
        return P.poly(v, [[-a, -b], [a, -b], [a, b], [-a, b]], C.teal, '#b9ded7') +
          (show ? P.label(v, [0, -b], number(s.a * k) + ' cm', C.teal, 18, [0, 17]) +
            P.label(v, [a, 0], number(s.b * k) + ' cm', C.teal, 18, [9, 0], 'start') : '') +
          (handle ? P.mark(v, [a, b], 'scale', C.purple, u.t('拖動角點改變倍率', 'Drag the corner to change scale')) : '');
      };
      const drawing = s.kind === 'plane' ? u.svg(rectangle(viewA, 1, false) + rectangle(viewB, s.k, true),
        ['同一顯示比例的相似長方形', 'Similar rectangles at common display scale']) :
        (u.orbitSvg || u.svg)(
          A().draw([{mesh: A().cone(s.a / 2, s.b)}], {camera: s.camera, scale, width: size, height: 320}) +
          '<g transform="translate(317 0)">' +
          A().draw([{mesh: A().cone(s.a * s.k / 2, s.b * s.k)}], {camera: s.camera, scale, width: size, height: 320}) + '</g>',
          ['同一顯示比例的相似圓錐', 'Similar cones at common display scale'], 640, 320);
      return P.workspace(drawing, [
        u.select('kind', ['比較圖形', 'Compare figures'], s.kind, kinds),
        range(u, s, 'k', ['右圖長度 ÷ 左圖長度', 'Right length ÷ left length'], .5, 2, .05),
        range(u, s, 'a', s.kind === 'plane' ? ['左圖的長（cm）', 'Left rectangle length (cm)'] : ['左圓錐底面直徑（cm）', 'Left cone base diameter (cm)'], 2, 5),
        range(u, s, 'b', s.kind === 'plane' ? ['左圖的闊（cm）', 'Left rectangle width (cm)'] : ['左圓錐高度（cm）', 'Left cone height (cm)'], 2, 5),
        controls([control(u, 'measures', '揭示各量的倍率', 'Reveal scale factors'),
          control(u, 'reverse', '從右圖縮放回左圖', 'Scale back from right to left')]),
        show ? result(u, '<i>L</i><sub>right</sub> ÷ <i>L</i><sub>left</sub> = ' + math.k + ' = ' + number(s.k) +
          '<br><i>A</i><sub>right</sub> ÷ <i>A</i><sub>left</sub> = ' + square(math.k) + ' = ' + number(s.k ** 2) +
          (s.kind === 'solid' ? '<br><i>V</i><sub>right</sub> ÷ <i>V</i><sub>left</sub> = ' + cube(math.k) + ' = ' + number(s.k ** 3) : '')) : '',
        u.visible('reverse') ? result(u, '<i>L</i><sub>left</sub> ÷ <i>L</i><sub>right</sub> = ' + F.fraction('1', math.k) + ' ≈ ' +
          number(1 / s.k) + '<br><i>A</i><sub>left</sub> ÷ <i>A</i><sub>right</sub> = ' + F.fraction('1', square(math.k)) +
          ' ≈ ' + number(1 / s.k ** 2) + (s.kind === 'solid' ? '<br><i>V</i><sub>left</sub> ÷ <i>V</i><sub>right</sub> = ' +
          F.fraction('1', cube(math.k)) + ' ≈ ' + number(1 / s.k ** 3) : '')) : '',
        prompt(u, '把長度放大為兩倍。面積變多少倍？如果是立體，體積怎樣變？',
          'Double the lengths. What is the resulting area factor? For a solid, how does the volume change?')
      ].join(''));
    }, (s, _key, [x, y]) => {
      const [wx, wy] = P.frame(462, 188, 19).world([x, y]);
      const k = bounds(2 * (wx * s.a + wy * s.b) / (s.a * s.a + s.b * s.b), .5, 2, .05);
      return k === s.k ? s : {...s, k};
    });

  const similarityCut = model(['平行切割後剩餘多少？', 'What remains after a parallel cut?'],
    {kind: 'plane', k: .4, h: 6}, {kind: ['plane', 'solid'], k: [.15, .85, .05], h: [3, 8]},
    (s, u) => {
      const full = s.kind === 'plane' ? 3 * s.h : 12 * s.h;
      const restFactor = 1 - s.k ** (s.kind === 'plane' ? 2 : 3);
      const view = P.frame(320, 290, 27);
      const cutY = s.h * (1 - s.k);
      const cutHalf = 3 * s.k;
      const remains = P.poly(view, [[-3, 0], [3, 0], [cutHalf, cutY], [-cutHalf, cutY]], C.ink, '#a2c7eb');
      const cap = P.poly(view, [[-cutHalf, cutY], [cutHalf, cutY], [0, s.h]], C.ink, '#edd5a5',
        u.visible('length') ? .85 : .35);
      const handle = P.mark(view, [0, cutY], 'cut', '#a26726', u.t('拖動平行切線', 'Drag parallel cut'))
        .replace('data-step="' + view.scale + '"', 'data-step="' + view.scale * s.h * .05 + '"');
      const body = remains + cap + handle +
        (u.visible('length') ? P.label(view, [0, 0], '6 cm', C.teal, 18, [0, 18]) +
          P.label(view, [cutHalf, cutY], number(2 * cutHalf) + ' cm', '#a26726', 18, [12, -13], 'start') : '');
      const drawing = s.kind === 'plane' ? u.svg(body, ['三角形被平行線切開', 'Triangle cut by a line parallel to the base']) :
        scene(u, s, [
          {mesh: A().pyramid(6, cutY, 6, s.k), offset: [0, -s.h * s.k / 2, 0]},
          {mesh: A().pyramid(6 * s.k, s.h * s.k), offset: [0, cutY / 2, 0], opacity: .45}
        ], ['正方形底稜錐的平行切割', 'Parallel cut through a square pyramid'], {scale: 23});
      return P.workspace(drawing, [
        u.select('kind', ['比較方式', 'Compare'], s.kind, [['plane', ['三角形面積', 'Triangle area']], ['solid', ['稜錐體積', 'Pyramid volume']]]),
        range(u, s, 'h', ['原圖形高度（cm）', 'Height of the whole figure (cm)'], 3, 8),
        range(u, s, 'k', ['上方部分 ÷ 原圖的對應長度', 'Upper part ÷ whole linear factor'], .15, .85, .05),
        controls([control(u, 'length', '顯示對應長度', 'Show corresponding lengths'),
          control(u, 'amount', '揭示剩餘部分', 'Reveal the remaining amount')]),
        u.visible('length') ? result(u, F.fraction(number(2 * cutHalf), '6') + ' = ' + math.k + ' = ' + number(s.k)) : '',
        u.visible('amount') ? result(u, '(1 − ' + F.power(number(s.k), s.kind === 'plane' ? 2 : 3) + ') × ' +
          number(full) + ' = ' + number(full * restFactor) + (s.kind === 'plane' ? ' cm²' : ' cm³')) : '',
        prompt(u, '如果上方部分的對應長度是原來的一半，剩餘部分會是一半嗎？',
          'If the upper part has half the corresponding lengths, is the remaining amount half?')
      ].join(''));
    }, (s, _key, [x, y]) => {
      const k = bounds(1 - P.frame(320, 290, 27).world([x, y])[1] / s.h, .15, .85, .05);
      return k === s.k ? s : {...s, k};
    });

  const measurementHint = ['先判斷題目所需的是半徑、垂直高度，還是外露表面。',
    'Identify whether the question requires a radius, a perpendicular height, or an exposed face.'];
  const sign = ['以 3 位有效數字作答。', 'Give your answer to 3 significant figures.'];
  const rand = (random, low, high) => P.integer(random, low, high);
  const choose = (random, list) => list[rand(random, 0, list.length - 1)];
  const sig3 = value => Number(value.toPrecision(3));
  const fmt = n => String(Number(n.toFixed(7)));
  const add = (first, second) => first.map((text, i) => text + ' ' + second[i]);
  const yes = ['是', 'Yes'], no = ['否', 'No'];
  function segmentLetters(random) {
    const letters = ['A', 'B', 'C'];
    const first = letters.splice(rand(random, 0, 2), 1)[0];
    const second = letters.splice(rand(random, 0, 1), 1)[0];
    return [first, second, letters[0]];
  }

  function numeric(data, answer, text, figure, solution, hint, precision = 'exact') {
    const target = precision === 'sig3' ? sig3(answer) : answer;
    const direction = precision === 'pi' ? ['答案填入 π 前面的係數，可用分數。', 'Enter the coefficient of π, as a fraction if needed.'] :
      precision === 'sig3' ? sign : ['請輸入準確值，可用分數。', 'Give the exact value. Fractions are accepted.'];
    return {
      data, answer: target, prompt: add(text, direction), figure, solution, hint,
      grade(value) {
        const input = P.normalize(value).replace(/\s+/g, '');
        if (precision === 'pi') return P.gradeNumber(input.replace(/\*?(?:π|pi)(?=\/|$)/i, ''), target);
        return P.gradeNumber(input, target);
      }
    };
  }

  function option(data, options, key, prompt, figure, solution, hint) {
    return {data, options, answer: options[key], prompt, figure, solution, hint,
      grade(value) { return Array.isArray(value) ? options[key][1] === value[1] : options[key].includes(value); }};
  }

  function solidFigure(name, mesh, data) {
    const dimensions = Object.entries(data).flatMap(([key, text]) => dimension(mesh, key, text,
      dimensionColors[key] || C.teal, {dash: key === 'height'}));
    return u => scene(u, {}, [{mesh}], name, {dimensions, scale: 14}, false);
  }

  function crossFigure(params) {
    return u => u.svg(elevation(u, params).body, ['標示尺寸的軸截面', 'Axial section with dimensions']);
  }

  function pyramidQuestion(random, level) {
    const b = rand(random, 4, 9), d = rand(random, 3, 7), h = rand(random, 4, 9);
    if (level === 0 && random() < .5) {
      const sides = rand(random, 3, 6);
      const mesh = A().regularPyramid(sides, b, h);
      return option({kind: 'pyramid-base-id', sides, b, h}, pyramidNames, sides - 3,
        ['數底面有幾條邊，辨認這個稜錐。', 'Count the base edges and identify the pyramid.'],
        u => scene(u, {}, [{mesh}], ['稜錐的底面明確標示', 'Pyramid with the base highlighted'],
          {scale: 16, sections: [{points: mesh.section(0), color: C.teal, opacity: .35, dash: false}]}, false),
        ['底面是 ' + sides + ' 邊形。這是' + pyramidNames[sides - 3][0] + '。',
          'The base has ' + sides + ' edges. This is a ' + pyramidNames[sides - 3][1].toLowerCase() + '.'],
        ['沿青綠色底面的周界數底棱。', 'Follow the outline of the highlighted base and count its edges.']);
    }
    if (level === 0) {
      const x = b / 2 + rand(random, 1, 2);
      const [heightLetter, slantLetter, baseLetter] = segmentLetters(random);
      const view = P.frame(320, 280, 24);
      const body = P.poly(view, [[-b / 2, 0], [b / 2, 0], [x, h]], C.ink, '#b4d5e9') +
        P.line(view, [b / 2, 0], [x, 0], C.muted, 2, '5 4') +
        P.line(view, [x, h], [x, 0], C.orange, 2.6, '5 4') + P.right(view, [x, 0], 90, .34, C.orange) +
        P.label(view, [x, h / 2], heightLetter, C.orange, 21, [12, 0]) +
        P.label(view, [(x + b / 2) / 2, h / 2], slantLetter, C.ink, 21, [-15, 0]) +
        P.label(view, [0, 0], baseLetter, C.teal, 21, [0, 17]);
      return option({kind: 'pyramid-height-id', b, d, h, x, heightLetter}, ['A', 'B', 'C'].map(value => [value, value]),
        'ABC'.indexOf(heightLetter),
        ['從正視圖選出稜錐的垂直高度。', 'Choose the perpendicular height in the front view.'],
        u => u.svg(body, ['頂點垂足在底面外的稜錐', 'Pyramid whose height foot lies outside the base']),
        [heightLetter + ' 與底面的延長線垂直。垂足可以在底面外。',
          heightLetter + ' is perpendicular to the extended base plane. The foot can lie outside the base.'],
        ['找直角記號。', 'Look for the right-angle mark.']);
    }
    if (level === 1 && random() < .5) {
      return numeric({kind: 'pyramid-volume', b, d, h}, b * d * h / 3,
        ['底面為長方形的稜錐，求體積（cm³）。', 'Find the volume of this rectangular-based pyramid (cm³).'],
        solidFigure(['長方形底稜錐', 'Rectangular-based pyramid'], A().pyramid(b, h, d), {width: label('b', b), depth: label('d', d), height: label('h', h)}),
        ['底面積 = ' + b + ' × ' + d + '，體積 = 底面積 × ' + h + ' ÷ 3。',
          'Base area = ' + b + ' × ' + d + '. Volume = base area × ' + h + ' ÷ 3.'], measurementHint);
    }
    if (level === 1) {
      const k = rand(random, 1, 3);
      const b = 6 * k, h = 4 * k, l = 5 * k;
      return numeric({kind: 'pyramid-area', b, h, l}, b ** 2 + 2 * b * l,
        ['正方形底的正稜錐，求總表面面積（cm²）。', 'Find the total surface area of the regular square pyramid (cm²).'],
        solidFigure(['可見底邊和斜高的正稜錐', 'Square pyramid showing base edge and slant height'],
          A().pyramid(b, h), {width: label('b', b), slantHeight: label('ℓ', l)}),
        ['正方形面積 = ' + b + '²。四個全等三角形面積之和為 4 × ½ × ' + b + ' × ' + l + '。',
          'Square area = ' + b + '². The four congruent triangles total 4 × ½ × ' + b + ' × ' + l + '.'], measurementHint);
    }
    const scale = choose(random, [.25, .5, .75]);
    const b4 = b * 4, d4 = d * 4, h4 = h * 4;
    const bh = b4 * d4 * h4 / 3;
    const diagram = A().pyramid(b4 / 4, h4 * (1 - scale) / 4, d4 / 4, scale);
    return numeric({kind: 'pyramid-frustum', b: b4, d: d4, h: h4, scale}, bh * (1 - scale ** 3),
      [
        '平行於底面切去稜錐頂部。完整稜錐底面為 ' + b4 + ' cm × ' + d4 + ' cm，高 ' + h4 + ' cm。切口與底面對應邊之比為 ' +
          fmt(scale) + '。求餘下體積（cm³）。',
        'A plane parallel to the base removes the top of a pyramid with base ' + b4 + ' cm × ' + d4 + ' cm and height ' + h4 +
          ' cm. Cut-to-base corresponding lengths are in the ratio ' + fmt(scale) + '. Find the remaining volume (cm³).'
      ], solidFigure(['平行切割後剩下的稜錐平截頭體', 'Remaining frustum after a parallel cut'], diagram,
        {width: label('b', b4), depth: label('d', d4)}),
      ['切去部分高度是完整高度的 ' + fmt(scale) + ' 倍，體積是完整體積的 ' + fmt(scale ** 3) + ' 倍。以完整體積減去它。',
        'The removed height is ' + fmt(scale) + ' times the full height, so its volume is ' + fmt(scale ** 3) +
        ' times the full volume. Subtract that volume from the whole.'],
      ['先以對應邊之比求切去部分的高度。', 'Find the removed height from corresponding lengths first.']);
  }

  function coneQuestion(random, level) {
    const r = rand(random, 2, 6), h = rand(random, 3, 9);
    if (!level) {
      const key = rand(random, 0, 2);
      const letters = segmentLetters(random);
      const [radiusLabel, heightLabel, slantLabel] = letters;
      const words = [['底面半徑', 'base radius'], ['垂直高度', 'perpendicular height'], ['斜高', 'slant height']];
      return option({kind: 'cone-length-id', r, h, key, letters}, ['A', 'B', 'C'].map(letter => [letter, letter]),
        'ABC'.indexOf(letters[key]),
        ['哪條線段是圓錐的' + words[key][0] + '？', 'Which segment is the cone’s ' + words[key][1] + '?'],
        crossFigure({bottom: r, height: h, showMeasures: true, shape: 'cone',
          segments: {radius: radiusLabel, height: heightLabel, slant: slantLabel}}),
        [['底面半徑連接底面圓心和圓周。', 'The radius runs from the base centre to its rim.'],
          ['垂直高度由頂點垂直到底面。', 'The height is perpendicular from the vertex to the base.'],
          ['斜高連接頂點和底面圓周。', 'The slant height goes from the vertex to the base rim.']][key], measurementHint);
    }
    if (level === 1 && random() < .5) {
      return numeric({kind: 'cone-volume', r, h}, r ** 2 * h / 3,
        ['求直立圓錐的體積（cm³）。', 'Find the volume of the right cone (cm³).'],
        solidFigure(['標示底面半徑和垂直高度的直立圓錐', 'Right cone with base radius and perpendicular height'], A().cone(r, h),
          {radius: label('r', r), height: label('h', h)}),
        ['底面積為 π × ' + r + '²，乘垂直高度 ' + h + '，再除以 3。',
          'The base area is π × ' + r + '². Multiply by perpendicular height ' + h + ' and divide by 3.'], measurementHint, 'pi');
    }
    if (level === 1) {
      const k = rand(random, 1, 2), r = 3 * k, l = 5 * k, h = 4 * k;
      return numeric({kind: 'cone-curved-area', r, l, h}, r * l,
        ['求圓錐的曲面面積（cm²）。', 'Find the curved surface area of the cone (cm²).'],
        solidFigure(['標示底面半徑和斜高的圓錐', 'Cone with base radius and slant height'], A().cone(r, h),
          {radius: label('r', r), slantHeight: label('ℓ', l)}),
        ['曲面是扇形，其弧長等於底面的圓周長。曲面面積 = π × ' + r + ' × ' + l + '。',
          'The curved surface is a sector whose arc matches the base circumference. Curved area = π × ' + r + ' × ' + l + '.'],
        ['曲面不包括圓形底面。', 'The curved surface excludes the flat disc.'], 'pi');
    }
    if (random() < .5) {
      const sectorRadius = rand(random, 4, 10), fraction = choose(random, [1 / 4, 1 / 2, 3 / 4]), angle = fraction * 360;
      const view = P.frame(145, 135, 84 / sectorRadius);
      const start = 90 - angle / 2;
      const body = P.wedge(view, [0, 0], start, angle, sectorRadius, C.blue, true) +
        P.line(view, [0, 0], P.at([0, 0], start, sectorRadius), C.purple, 2.7) +
        P.label(view, [0, 0], label('ℓ', sectorRadius), C.purple, 21, [0, 22]) +
        P.label(view, [0, 0], angle + '°', C.blue, 21, [0, -20]);
      return numeric({kind: 'sector-to-cone', sectorRadius, fraction, angle}, sectorRadius * fraction,
        ['把圖中扇形摺成圓錐的曲面。求圓錐的底面半徑（cm）。',
          'Fold the sector into a cone’s curved surface. Find the radius of the cone’s base (cm).'],
        u => u.svg(body, ['有圓心角與半徑的扇形', 'Sector with angle and radius'], 290, 235),
        ['扇形弧長 = ' + angle + '° ÷ 360° × 2π × ' + sectorRadius + '。令弧長等於 2πr。',
          'Arc length = ' + angle + '° ÷ 360° × 2π × ' + sectorRadius + '. Equate the arc length to 2πr.'],
        ['扇形半徑是圓錐斜高。', 'The radius of the sector is the slant height.']);
    }
    const k = choose(random, [.25, .5, .75]);
    return numeric({kind: 'cone-frustum', r, h, k}, r ** 2 * h * (1 - k ** 3) / 3,
      ['把底面半徑 ' + r + ' cm、高 ' + h + ' cm 的圓錐平行於底面切開。切去的圓錐與原圓錐的對應長度比為 ' + fmt(k) +
        '。求截頭體體積（cm³）。',
      'A cone of radius ' + r + ' cm and height ' + h + ' cm is cut parallel to its base. The removed cone’s lengths are ' +
        fmt(k) + ' times the original. Find the frustum volume (cm³).'],
      solidFigure(['圓錐平截頭體', 'Conical frustum'], A().cone(r, h * (1 - k), r * k),
        {radius: label('r', r), topRadius: label('r′', r * k)}),
      ['求完整和切去圓錐的體積，再相減。切去圓錐半徑及高度分別為 ' + fmt(r * k) + ' cm 和 ' + fmt(h * k) + ' cm。',
        'Find the full and removed cone volumes, then subtract. The removed radius and height are ' + fmt(r * k) + ' cm and ' + fmt(h * k) + ' cm.'],
      ['用相同線性比例縮小原圓錐的半徑和高度。', 'Scale down both radius and height by the same linear factor.'], 'pi');
  }

  function sphereQuestion(random, level) {
    const r = rand(random, 2, 7);
    if (!level) {
      const total = random() < .5;
      return option({kind: 'hemisphere-base-id', r, total}, [yes, no], total ? 0 : 1,
        total ? ['閉合半球體的總表面面積，是否包括平的圓形底面？',
          'Does the total surface area of a closed hemisphere include its flat circular base?'] :
          ['半球的曲面面積，是否包括平的圓形底面？', 'Does the curved surface area of a hemisphere include its flat circular base?'],
        solidFigure(['閉合半球體', 'Closed hemisphere'], A().hemisphere(r), {}),
        ['平的圓形底面是閉合半球體的外露表面。總面積包括它，曲面面積不包括它。',
          'The flat disc is exposed on the closed hemisphere. It counts toward total area and is separate from curved area.'],
        ['想像沿直徑切開後，從底部觀察半球。', 'Imagine looking at the underside after cutting through the diameter.']);
    }
    if (level === 1 && random() < .5) {
      return numeric({kind: 'sphere-volume', r}, 4 * r ** 3 / 3, ['求球的體積（cm³）。', 'Find the sphere’s volume (cm³).'],
        solidFigure(['直徑已知的球', 'Sphere with a marked diameter'], A().sphere(r), {diameter: label('d', r * 2)}),
        ['半徑是直徑的一半。體積 = 4π × ' + r + '³ ÷ 3。',
          'The radius is half the diameter. Volume = 4π × ' + r + '³ ÷ 3.'],
        ['由直徑先求半徑。', 'Find the radius from the diameter.'], 'pi');
    }
    if (level === 1) {
      return numeric({kind: 'hemisphere-area', r}, 3 * r ** 2,
        ['求閉合半球體的總表面面積（cm²）。', 'Find the total surface area of the closed hemisphere (cm²).'],
        solidFigure(['半徑已知的半球', 'Hemisphere with marked radius'], A().hemisphere(r), {radius: label('r', r)}),
        ['曲面為半個球面，再加上圓形底面。總面積 = 2πr² + πr²。',
          'Half the sphere’s surface is curved. Add the flat disc to get 2πr² + πr².'], measurementHint, 'pi');
    }
    if (random() < .5) {
      const r = 2, R = rand(random, 5, 9), n = rand(random, 2, 4);
      return numeric({kind: 'sphere-displacement', r, R, n}, n * 4 * r ** 3 / (3 * R ** 2),
        ['在內半徑為 ' + R + ' cm 的圓柱容器內，完全浸沒 ' + n + ' 個半徑各為 ' + r + ' cm 的實心球，水沒有溢出。水位上升多少 cm？',
          n + ' identical solid spheres of radius ' + r + ' cm are fully submerged in a cylindrical vessel of inner radius ' + R +
          ' cm. No water overflows. By how many cm does the water rise?'], u => waterDiagram(u, {r, R, n}, false),
        ['把 ' + n + ' 個球的總體積除以容器底面積 π × ' + R + '²。',
          'Divide the combined volume of the ' + n + ' spheres by the vessel base area π × ' + R + '².'],
        ['完全浸沒的實心球排開同體積的水。', 'A fully submerged solid sphere displaces its own volume.'], 'sig3');
    }
    const h = rand(random, 3, 8), s = {r, h};
    return numeric({kind: 'capsule-area', r, h}, 4 * r ** 2 + 2 * r * h,
      ['圓柱兩端各接一個半球，共同半徑 ' + r + ' cm，圓柱部分長 ' + h + ' cm。求外露表面面積（cm²）。',
        'A hemisphere caps each end of a cylinder. Their common radius is ' + r + ' cm and the cylinder is ' + h +
        ' cm long. Find the exposed surface area (cm²).'],
      u => scene(u, {}, [{mesh: capsule(s)}], ['圓柱兩端的半球', 'Cylinder and its hemispherical ends'], {scale: 12}, false),
      ['兩個半球曲面合成一個球面。加上圓柱曲面；兩個接面的圓形底面不外露。',
        'The two hemisphere curves make one sphere surface. Add the cylinder wall. The joining discs are not exposed.'],
      measurementHint, 'pi');
  }

  function similarQuestion(random, level) {
    const k = choose(random, [.5, 1.5, 2, 2.5, 3]);
    const a = rand(random, 2, 4), b = rand(random, 2, 4);
    const planeFigure = (u, mark) => {
      const rectangle = (view, factor, caption) => {
        const x = a * factor / 2, y = b * factor / 2;
        return P.poly(view, [[-x, -y], [x, -y], [x, y], [-x, y]], C.teal, '#b9ded7') +
          P.label(view, [0, -y], caption, C.teal, 20, [0, 22]);
      };
      return u.svg(rectangle(P.frame(168, 173, 23), 1, mark ? a + ' cm' : 'A') +
        rectangle(P.frame(443, 173, 23), k, mark ? fmt(a * k) + ' cm' : 'B'),
      ['同一比例下的相似圖形', 'Similar figures drawn at the same scale']);
    };
    if (!level) {
      return numeric({kind: 'similar-linear-factor', a, b, k}, k,
        ['求右方長方形相對於左方長方形的線性倍率。', 'Find the right rectangle’s linear scale factor relative to the left rectangle.'],
        u => planeFigure(u, true), ['把右圖的長除以左圖的對應長。', 'Divide the length on the right by the corresponding length on the left.'],
        ['同時注意放大或縮小的方向。', 'Check which figure is the starting point.']);
    }
    if (level === 1 && random() < .5) {
      const area = a * b;
      return numeric({kind: 'similar-area', area, k}, area * k ** 2,
        ['兩個相似圖形的對應長度比 B ÷ A 為 ' + fmt(k) + '。A 的面積是 ' + area + ' cm²。求 B 的面積（cm²）。',
          'Similar figures have corresponding length factor B ÷ A = ' + fmt(k) + '. A has area ' + area +
          ' cm². Find the area of B (cm²).'], u => planeFigure(u, false),
        ['面積倍率是線性倍率的平方。以 A 的面積乘 ' + fmt(k) + '²。',
          'Square the linear factor for the area factor. Multiply A’s area by ' + fmt(k) + '².'],
        ['長和闊都按相同倍率改變。', 'Both length and width change by the same factor.']);
    }
    if (level === 1) {
      const volume = a ** 2 * b / 3;
      const left = A().pyramid(a, b);
      const right = A().pyramid(a * k, b * k);
      const view = P.frame(0, 0);
      const designations = P.label(view, [145 / 24, -317 / 24], 'A', C.ink, 20) +
        P.label(view, [465 / 24, -317 / 24], 'B', C.ink, 20);
      return numeric({kind: 'similar-volume', a, b, k}, volume * k ** 3,
        ['兩個相似的正方形底稜錐。A 底邊 ' + a + ' cm、高 ' + b + ' cm；B 的對應長度是 A 的 ' + fmt(k) + ' 倍。求 B 的體積（cm³）。',
          'Two similar square pyramids. A has base edge ' + a + ' cm and height ' + b + ' cm. B’s corresponding lengths are ' +
          fmt(k) + ' times A’s. Find the volume of B (cm³).'],
        u => u.svg(A().draw([{mesh: left}], {width: 290, height: 340, scale: 14}) + '<g transform="translate(320 0)">' +
          A().draw([{mesh: right}], {width: 290, height: 340, scale: 14}) + '</g>' + designations,
          ['同一比例下的相似稜錐', 'Similar pyramids drawn at the same scale'], 640, 340),
        ['先求 A 的體積 ' + a + '² × ' + b + ' ÷ 3，再乘 ' + fmt(k) + '³。',
          'First find A’s volume, ' + a + '² × ' + b + ' ÷ 3, then multiply by ' + fmt(k) + '³.'],
        ['體積倍率是線性倍率的三次方。', 'Cube the linear factor for the volume factor.']);
    }
    if (random() < .5) {
      const denominator = rand(random, 2, 8) * 1000, cm = rand(random, 2, 8);
      const view = P.frame(320, 163, 22);
      const map = P.poly(view, [[0, cm / 2], [-cm / 2, -cm / 2], [cm / 2, -cm / 2]], C.teal, '#b9ded7') +
        P.label(view, [0, -cm / 2], cm + ' cm', C.teal, 20, [0, 19]);
      return numeric({kind: 'map-area', denominator, cm}, .5 * (cm * denominator / 100) ** 2,
        ['地圖比例為 1 : ' + denominator + '。圖上三角形底和垂直高均為 ' + cm + ' cm。求實際面積（m²）。',
          'The map scale is 1 : ' + denominator + '. A triangle on the map has base and perpendicular height both ' + cm +
            ' cm. Find the actual area (m²).'],
        u => u.svg(map, ['地圖上的三角形', 'Triangle on a map']),
        ['先把底和高各乘 ' + denominator + '，再各除以 100 化為 m，然後計算三角形面積。',
          'Multiply each length by ' + denominator + ', divide each by 100 to convert to m, and find the triangle area.'],
        ['先把量度轉成同一個長度單位。', 'Use a common length unit before computing area.']);
    }
    const ratio = choose(random, [.25, .5, .75]), full = rand(random, 4, 12) * 16;
    const h = Math.sqrt(full * 1.5), fullBase = 2 * full / h, cut = h * (1 - ratio), w = fullBase * ratio / 2;
    const view = P.frame(320, 280, 12);
    const body = P.poly(view, [[-fullBase / 2, 0], [fullBase / 2, 0], [w, cut], [-w, cut]], C.ink, '#a2c7eb') +
        P.poly(view, [[-w, cut], [w, cut], [0, h]], C.ink, '#edd5a5') +
      P.line(view, [-w, cut], [w, cut], '#a26726', 3) +
      P.label(view, [0, 0], 'AB', C.teal, 19, [0, 19]) + P.label(view, [0, cut], 'DE', '#a26726', 19, [0, -14]);
    return numeric({kind: 'similar-remaining-area', full, ratio}, full * (1 - ratio ** 2),
      ['DE 平行於 AB，且 DE ÷ AB = ' + fmt(ratio) + '。整個三角形面積為 ' + full + ' cm²。求梯形部分面積（cm²）。',
        'DE is parallel to AB and DE ÷ AB = ' + fmt(ratio) + '. The whole triangle has area ' + full +
        ' cm². Find the area of the trapezium (cm²).'],
      u => u.svg(body, ['三角形由平行線分為三角形及梯形', 'Triangle divided by a parallel line into a triangle and a trapezium']),
      ['上方三角形佔總面積的 ' + fmt(ratio) + '²。用整個面積減去它。',
        'The top triangle is ' + fmt(ratio) + '² of the whole area. Subtract its area from the whole.'],
      ['相似的是上方三角形與原三角形。', 'The smaller top triangle and the full triangle are similar.']);
  }

  const chapter = {
    chapter: 4,
    title: ['面積和體積（三）', 'Areas and Volumes (III)'],
    sections: [
      {path: '4.1-pyramids', title: ['稜錐', 'Pyramids'], modules: [pyramid, frustum(false), pyramidNet, namingPyramid], generate: pyramidQuestion},
      {path: '4.2-circular-cones', title: ['圓錐', 'Circular Cones'], modules: [cone, frustum(true), coneNet], generate: coneQuestion},
      {path: '4.3-spheres', title: ['球體', 'Spheres'], modules: [sphere, water, capsuleLab], generate: sphereQuestion},
      {path: '4.4-similar-figures', title: ['相似圖形', 'Similar Figures'], modules: [scaleLab, similarityCut], generate: similarQuestion}
    ]
  };
  root.AreaVolumeLabs ||= {};
  root.AreaVolumeLabs.s3 = chapter;
  if (typeof module === 'object' && module.exports) module.exports = chapter;
})(globalThis);
