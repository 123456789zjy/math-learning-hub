(function (root) {
  'use strict';

  const G = root.S1Planar, M = root.MathRenderer;
  const C = [0, 0], ink = G.colors.ink, base = G.colors.teal, arm = G.colors.blue;
  const altitude = '#6943a5', trace = '#65758a';
  const width = 440, height = 252;
  const initial = () => ({a: 8, b: 6, angle: 30, saved: null});
  const display = value => G.number(G.round(value, 2));
  const relation = value => G.near(value, G.round(value, 2)) ? ' = ' : ' ≈ ';
  const caption = content => '<p class="lab-caption">' + content + '</p>';
  const evidence = (key, content) => '<div data-lab-result data-evidence="' + key + '">' + content + '</div>';

  function geometry({a, b, angle}) {
    const A = G.at(C, angle, b);
    if (angle === 90) A[0] = 0;
    return {A, B: [a, 0], C, D: [A[0], 0], h: A[1], area: a * A[1] / 2};
  }

  // The arc including both extreme positions must fit at one scale during every swing.
  function frame({a, b}) {
    const right = Math.max(a, b);
    const scale = Math.min((width - 80) / (b + right), 150 / b);
    return G.frame((width + (b - right) * scale) / 2, 201, scale);
  }

  function setParameter(state, key, value) {
    const [min, max] = key === 'angle' ? [5, 175] : [3, 12];
    if (!Number.isInteger(value) || value < min || value > max || value === state[key]) return state;
    return {...state, [key]: value, saved: key === 'angle' ? state.saved : null};
  }

  function diagramBody(state, ui) {
    const {a, b, angle, saved} = state, {A, B, D, h} = geometry(state), v = frame(state);
    const footX = D[0] * v.scale, baseLength = a * v.scale;
    const footAtC = G.near(D[0], 0), footAtB = G.near(D[0], a);
    const showHeight = ui.visible('height');
    let body = '<rect x="1" y="1" width="438" height="250" rx="14" fill="#f3f8fa" stroke="#d8e5e8"/>';
    body += G.arc(v, C, 5, 170, b, '#97aeb9', 1.3).replace('fill="none"', 'fill="none" stroke-dasharray="4 5"');
    if (saved !== null && saved !== angle) {
      const prior = geometry({...state, angle: saved});
      body += '<g data-saved-angle="' + saved + '">' + G.poly(v, [C, B, prior.A], trace, 'none', 1, '6 5') +
        G.point(v, prior.A, trace, 4) + '</g>';
      if (showHeight) {
        body += '<g data-lab-result>' + G.line(v, [Math.min(A[0], prior.A[0]), prior.h],
          [Math.max(A[0], prior.A[0]), prior.h], altitude, 1.3, '4 5') + '</g>';
      }
    }
    body += G.poly(v, [C, B, A], '#698896', '#a7dbd4', .52);
    body += G.wedge(v, C, 0, angle, Math.min(a, b) * .18, '#b17226');
    body += G.line(v, C, B, base, 5) + G.line(v, C, A, arm, 5);

    if (showHeight) {
      let overlay = '';
      if (D[0] < 0) overlay += G.line(v, C, [D[0] - 8 / v.scale, 0], altitude, 2, '5 4');
      if (D[0] > a) overlay += G.line(v, B, [D[0] + 8 / v.scale, 0], altitude, 2, '5 4');
      const marker = Math.min(10 / v.scale, h * .5);
      overlay += G.line(v, A, D, altitude, 2.5, '6 4') +
        G.right(v, D, D[0] <= a / 2 ? 0 : 90, marker, altitude) + G.point(v, D, altitude, 3);
      if (!footAtC && !footAtB) {
        const crowded = Math.min(Math.abs(footX), Math.abs(footX - baseLength)) < 30;
        const offset = crowded ? (footX < baseLength / 2 ? -26 - footX : baseLength + 26 - footX) : 0;
        if (crowded) overlay += G.line(v, D, [D[0] + offset / v.scale, -14 / v.scale], altitude, 1);
        overlay += G.label(v, D, 'D', altitude, 16, [offset, crowded ? 23 : 15]);
      }
      if (h * v.scale > 40) overlay += G.label(v, [D[0], h / 2], 'h', altitude, 17, [D[0] <= a / 2 ? -10 : 10, 0]);
      body += '<g data-lab-result data-altitude="AD">' + overlay + '</g>';
    }

    body += G.point(v, C, base, 6) + G.point(v, B, base, 4);
    body += G.label(v, C, 'C', ink, 18, [-7, 15]) + G.label(v, B, 'B', ink, 18, [6, 15]);
    if (showHeight && (footAtC || footAtB)) {
      body += '<g data-lab-result>' + G.label(v, D, 'D', altitude, 16, [footAtC ? 10 : -10, 15]) + '</g>';
    }
    body += G.label(v, G.midpoint(C, B), 'a = ' + a + ' cm', base, 17, [0, 38]);
    // A fixed, named dimension stays readable even when the short arm folds onto the base.
    body += G.label(v, v.world([width - 16, 22]), 'CA = b = ' + b + ' cm', arm, 17, [0, 0], 'end');
    body += G.label(v, A, 'A', ink, 18, [angle > 120 ? -12 : 12, -14]);
    body += '<text x="16" y="27" font-family="var(--font-math)" font-size="18" fill="' + ink +
      '">∠BCA = ' + angle + '°</text>';
    body += G.mark(v, A, 'A', arm, ui.t('拖動 A 改變夾角', 'Drag A to change the included angle'), 8)
      .replace('r="18"', 'r="30"').replace(/data-step="[^"]+"/, 'data-step="6"');
    return body;
  }

  const hinge = {
    title: ['擺動一邊，比較面積', 'Swing a side and compare areas'],
    initial,
    act(state, key, value) {
      if (key === 'pin') return {...state, saved: state.saved === null ? state.angle : null};
      if (['angle', 'a', 'b'].includes(key)) return setParameter(state, key, value);
      return state;
    },
    move(state, key, point) {
      if (key !== 'A') return state;
      const [x, y] = frame(state).world(point);
      if (Math.hypot(x, y) < .02) return state;
      const angle = G.degrees(Math.atan2(Math.max(0, y), x));
      return setParameter(state, 'angle', G.clamp(Math.round(angle), 5, 175));
    },
    render(state, ui) {
      const {a, b, angle, saved} = state, {h, area, D} = geometry(state);
      const prior = saved === null ? null : geometry({...state, angle: saved});
      const picture = ui.svg(diagramBody(state, ui), ['可擺動的三角形 ABC', 'Hinged triangle ABC'], width, height, 'group');
      const actions = G.actions(ui.button('pin', saved === null ? ['記下目前位置', 'Save this position'] :
        ['移除記錄 ' + saved + '°', 'Clear saved ' + saved + '°'], undefined, saved !== null));
      let comparison = '';
      if (prior) comparison = caption(ui.t('虛線保留 ' + saved + '° 的位置。改動邊長會清除記錄。',
        'The dashed outline marks ' + saved + '°. Changing a side clears the saved position.'));
      const half = M.fraction(1, 2);
      let readings = '';
      if (ui.visible('height')) {
        const footNote = D[0] < -G.epsilon ? ui.t('D 在底邊越過 C 的延長線上。', 'D lies on the extension of the base beyond C.') :
          D[0] > a + G.epsilon ? ui.t('D 在底邊越過 B 的延長線上。', 'D lies on the extension of the base beyond B.') :
          angle === 90 ? ui.t('D 與 C 重合。', 'D coincides with C.') : '';
        const derivation = '<i>h</i> = ' + (angle > 90 ? '<i>b</i> sin (180° − <i>C</i>) = ' : '') +
          '<i>b</i> sin <i>C</i> = ' + b + ' sin ' + angle + '°' + relation(h) + display(h) + ' cm';
        readings += evidence('height', ui.math(derivation) + (footNote ? caption(footNote) : '') +
          (prior ? caption(ui.t('記錄的高度', 'Saved height') + relation(prior.h) + display(prior.h) + ' cm') : ''));
      }
      if (ui.visible('area')) {
        readings += evidence('area', ui.math('<i>K</i> = ' + half + '<i>ah</i> = ' + half + '<i>ab</i> sin <i>C</i>') +
          ui.math('<i>K</i> = ' + half + ' × ' + a + ' × ' + b + ' × sin ' + angle + '°' + relation(area) + display(area) + ' cm²') +
          (prior ? caption(ui.t('記錄的面積', 'Saved area') + relation(prior.area) + display(prior.area) + ' cm²') : ''));
      }
      const controls = ui.range('angle', ['夾角 ∠BCA（°）', 'Included angle ∠BCA (°)'], angle, 5, 175) +
        G.actions(ui.reveal('height', ['顯示垂直高度', 'Show perpendicular height'], ['隱藏垂直高度', 'Hide perpendicular height']) +
          ui.reveal('area', ['顯示面積關係', 'Show area relationship'], ['隱藏面積關係', 'Hide area relationship'])) +
        ui.range('a', ['底邊 CB（cm）', 'Base CB (cm)'], a, 3, 12) +
        ui.range('b', ['擺動邊 CA（cm）', 'Swinging side CA (cm)'], b, 3, 12);
      const guide = ui.t('保持兩邊不變。記下目前位置，再拖動 A 越過 90°。哪個新位置能重現原來的面積？',
        'Keep both sides fixed. Save this position, then drag A past 90°. Where can you make the original area again?');
      return G.workspace(picture + actions + comparison, '<p style="margin-top:0">' + guide + '</p>' + controls) + readings;
    }
  };

  const two = (zh, en) => [zh, en];
  const choose = (rng, values) => values[G.integer(rng, 0, values.length - 1)];
  const families = [['included', 'foot'], ['forward', 'side'], ['transfer', 'sector', 'inverse', 'maximum', 'impossible']];
  const sf = n => n.toPrecision(3);
  const precision = two('答案取三位有效數字。', 'Give your answer to 3 significant figures.');
  const roundToTenth = n => Math.round(n * 10) / 10;

  // Diagrams of known configurations scale uniformly. Unknown angles are given two loose sides
  // so students cannot read either solution from a sketch or infer that the triangle is acute.
  function questionDiagram(ui, body, title, w, h) {
    return '<div style="max-width:30rem">' + ui.svg(body, title, w, h) + '</div>';
  }

  function looseSides(a, b) {
    return ui => {
      const v = G.frame(52, 35, 185 / Math.max(a, b));
      let body = '';
      for (const [i, length, names, color] of [[0, a, 'CB', base], [1, b, 'CA', arm]]) {
        const y = -i * 58 / v.scale, p = [0, y], q = [length, y];
        body += G.line(v, p, q, color, 5) + G.point(v, p, color) + G.point(v, q, color) +
          G.label(v, p, names[0], ink, 18, [-16, 0]) + G.label(v, q, names[1], ink, 18, [16, 0]) +
          G.label(v, G.midpoint(p, q), length + ' cm', color, 17, [0, -16]);
      }
      return questionDiagram(ui, body, ['兩條已知邊長', 'The two given side lengths'], 300, 114);
    };
  }

  function problemTriangle(a, b, angle, {names = 'CBA', aText = a + ' cm', bText = b + ' cm', angleText = angle + '°', sector = false} = {}) {
    return ui => {
      const {A, B} = geometry({a, b, angle});
      const xmin = Math.min(0, A[0]), xmax = Math.max(a, A[0]);
      const scale = Math.min(250 / (xmax - xmin), 106 / (sector ? b : A[1]));
      const v = G.frame(165 - (xmax + xmin) * scale / 2, 153, scale);
      let body = G.poly(v, [C, B, A], ink, '#c5e7e1', .55);
      if (sector) {
        const start = v.point(B).join(' '), end = v.point(A).join(' '), r = b * scale;
        const path = 'M ' + start + ' A ' + r + ' ' + r + ' 0 0 0 ' + end + ' Z';
        body += '<path data-region="minor-segment" d="' + path + '" fill="#edc37e" stroke="#91611f" stroke-width="2"/>';
      }
      body += G.line(v, C, B, base, 3) + G.line(v, C, A, arm, 3);
      if (angleText) body += G.arc(v, C, 0, angle, Math.min(a, b) * .2, '#976324', 2);
      body += G.label(v, C, names[0], ink, 17, [-8, 17]) + G.label(v, B, names[1], ink, 17, [8, 17]) +
        G.label(v, A, names[2], ink, 17, [0, -15]) +
        G.label(v, G.midpoint(C, B), aText, base, 16, [0, 24]) +
        G.label(v, G.midpoint(C, A), bText, arm, 16, [-13, -5], 'end');
      if (angleText) body += G.label(v, G.at(C, angle / 2, Math.min(a, b) * .34), angleText, ink, 15);
      return questionDiagram(ui, body, sector ? ['扇形及陰影弓形', 'Sector and shaded circular segment'] : ['題目中的三角形', 'Triangle in the question'], 334, 190);
    };
  }

  function readNumber(raw, unit) {
    let text = G.normalize(raw);
    if (unit === 'area') text = text.replace(/\s*(?:cm\s*\^?2|平方厘米)$/i, '');
    if (unit === 'length') text = text.replace(/\s*(?:cm|厘米)$/i, '');
    if (unit === 'angle') text = text.replace(/\s*(?:°|度)$/, '');
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(text.trim()) ? Number(text.trim()) : NaN;
  }

  function readAngles(raw) {
    const text = G.normalize(raw).replace(/^[{(]\s*|\s*[})]$/g, '');
    return text.split(/\s*(?:[,;、]|\bor\b|\band\b|或|及|和)\s*/i).map(n => readNumber(n, 'angle'));
  }

  function numeric(family, prompt, figure, answer, unit, hint, solution, diagnoses) {
    return {family, prompt, figure, answer: Number(sf(answer)), hint, solution,
      grade: raw => G.near(readNumber(raw, unit), Number(sf(answer))) || G.near(readNumber(raw, unit), answer),
      diagnose(raw) {
        const n = readNumber(raw, unit);
        if (!Number.isFinite(n)) return two('按題目所求輸入一個數值，並核對單位。', 'Enter one number in the requested units.');
        return diagnoses.find(([value]) => Math.abs(value - n) <= Math.max(.006, Math.abs(value) * .005))?.[1] || hint;
      }};
  }

  function inverse(family, rng) {
    const a = family === 'transfer' ? 10 : G.integer(rng, 6, 14);
    const b = family === 'transfer' ? 4 : G.integer(rng, 4, 10);
    const ratio = family === 'transfer' ? .5 : choose(rng, [.4, .5, .6, .7, .75, .8]);
    const area = G.round(a * b * ratio / 2, 4);
    const acute = G.degrees(Math.asin(2 * area / (a * b))), obtuse = 180 - acute;
    const answers = [roundToTenth(acute), roundToTenth(obtuse)];
    const givens = 'CB = ' + a + ' cm, CA = ' + b + ' cm';
    const hint = two('從面積找出所需的垂直高度，再想像 A 能在底邊上方哪些位置達到這個高度。',
      'Find the required perpendicular height from the area. Where above the base line could A reach that height?');
    return {family, prompt: two('三角形 ABC 中，' + givens + '，面積為 ' + area + ' cm²。求所有可能的夾角 ∠BCA，以逗號分隔，答案取一位小數。',
      'In triangle ABC, ' + givens + ' and the area is ' + area + ' cm². Find all possible included angles ∠BCA to 1 decimal place, separated by a comma.'),
      figure: looseSides(a, b), answer: answers.join(', '), hint,
      solution: two('高 = 2 × ' + area + ' ÷ ' + a + ' = ' + display(b * ratio) + ' cm。sin C = ' + ratio + '。銳角和它的補角給出同一高度，故 C = ' + answers.join('° 或 ') + '°。',
        'Height = 2 × ' + area + ' ÷ ' + a + ' = ' + display(b * ratio) + ' cm. Hence sin C = ' + ratio + '. The acute angle and its supplement give this height, so C = ' + answers.join('° or ') + '°.'),
      grade(raw) {
        const pair = readAngles(raw).sort((p, q) => p - q);
        return pair.length === 2 && answers.every((value, i) => G.near(value, pair[i]) || G.near([acute, obtuse][i], pair[i]));
      },
      diagnose(raw) {
        const angles = readAngles(raw);
        if (angles.some(x => !Number.isFinite(x))) return two('請以逗號分隔角度，例如 x, y。', 'Separate your angle values with a comma, for example x, y.');
        if (angles.some(x => x <= 0 || x >= 180)) return two('三角形的內角必須大於 0° 及小於 180°。檢查每個角。', 'Each interior angle of a triangle lies strictly between 0° and 180°. Check each entry.');
        if (angles.length > 1 && angles.every(x => x === angles[0])) return two('兩次輸入的是同一位置。在鉸位另一邊找一個高度相等的不同位置。', 'That repeats the same position. Find a different position at the same height on the other side of the hinge.');
        if (angles.some(x => G.near(x, roundToTenth(90 - acute)))) return two('這是餘角。從底邊 CB 量度夾角，想想 A 越過正上方後何時回到同一高度。', 'That is a complementary angle. Measure from CB and follow A beyond the vertical until it returns to the same height.');
        if (angles.length === 1 && answers.some(x => G.near(angles[0], x))) return two('這是一個可行位置。A 可否在 C 另一側達到同一高度？請輸入所有可能的角。',
          'That is one valid position. Could A reach the same height on the other side of C? Enter every possible angle.');
        return hint;
      }};
  }

  function generate(rng, level, family = choose(rng, families[level])) {
    if (family === 'transfer' || family === 'inverse') return inverse(family, rng);
    const a = G.integer(rng, 6, 12), b = G.integer(rng, 4, 10);
    const angle = choose(rng, [35, 48, 58, 67, 76, 98, 112, 128]);
    const {area, h} = geometry({a, b, angle});
    const givens = 'CB = ' + a + ' cm, CA = ' + b + ' cm, ∠BCA = ' + angle + '°';
    if (family === 'included') {
      const names = choose(rng, ['CBA', 'PQR', 'ZXY', 'EGF']);
      const [v, w, u] = names, edges = v + w + ', ' + v + u;
      const options = ['∠' + w + v + u, '∠' + v + w + u, '∠' + w + u + v].sort();
      const answer = '∠' + w + v + u;
      return {family, prompt: two('已知兩邊 ' + edges + '。使用三角形面積公式時，應選用哪個夾角？',
        'You know the two sides ' + edges + '. Which included angle belongs in the triangle area formula?'),
        figure: problemTriangle(a, b, angle, {names, angleText: ''}), options, answer,
        hint: two('用手指沿着兩條已知邊，找出它們相接的頂點。', 'Trace the two given sides to the vertex where they meet.'),
        solution: two('兩條已知邊在 ' + v + ' 相接，所以夾角是 ' + answer + '。', 'The given sides meet at ' + v + ', so the included angle is ' + answer + '.'),
        diagnose: raw => two('你選的角以 ' + String(raw)[2] + ' 為頂點。沿着兩條已知邊，哪一點同時在兩邊上？',
          'Your angle is at ' + String(raw)[2] + '. Trace the two given sides. Which vertex belongs to both?')};
    }

    if (family === 'foot') {
      const configuration = choose(rng, [[a, b, 67], [a, b, 124], [5, 10, 48]]);
      const [baseLength, armLength, theta] = configuration;
      const foot = armLength * Math.cos(G.radians(theta));
      const options = [two('線段 CB 上', 'On the segment CB'), two('越過 C 的延長線上', 'On the extension beyond C'),
        two('越過 B 的延長線上', 'On the extension beyond B')];
      const answer = options[foot < 0 ? 1 : foot > baseLength ? 2 : 0];
      const hint = two('從 A 向底邊所在的直線作垂線，垂足在哪裡？', 'Drop a perpendicular from A to the line through C and B. Where does it land?');
      return {family, prompt: two('以 CB 為底邊。從 A 作垂線，垂足在哪裡？',
        'Use CB as the base. Where is the foot of the perpendicular from A?'),
        figure: problemTriangle(...configuration), options, answer: answer[1], hint,
        solution: two('垂線從 A 直落至底邊所在的直線，垂足在' + answer[0] + '。', 'Drop a vertical line from A to the horizontal line through CB. Its foot is ' + answer[1].toLowerCase() + '.'),
        diagnose: raw => raw === options[0] ? two('底邊所在的直線可向兩端延伸。請從 A 垂直向下看。', 'The base line extends past both endpoints. Look straight down from A.') :
          two('從 A 直向下畫。檢查這條垂線先遇到線段 CB，還是某一端的延長線。', 'Draw straight down from A. Check whether that line meets CB itself or an extension past one endpoint.')};
    }

    if (family === 'forward') {
      const formula = 'K = (' + a + ' × ' + b + ' × sin ' + angle + '°) ÷ 2 ≈ ' + sf(area) + ' cm².';
      return numeric(family, two(givens + '。求三角形 ABC 的面積（cm²）。' + precision[0],
        givens + '. Find the area of triangle ABC in cm². ' + precision[1]),
        problemTriangle(a, b, angle), area, 'area',
        two('對着夾角找出垂直高度，再使用底乘高除以二。', 'Use the included angle to find the perpendicular height, then take half the base times that height.'),
        two(formula, formula), [
          [a * b / 2, two('CA 是斜邊。留意 A 距底邊所在直線的垂直高度。', 'CA is the swinging side. Find the perpendicular distance from A to the base line.')],
          [2 * area, two('底乘高是長方形面積，相應三角形佔多少？', 'Base times height gives a rectangle. What fraction of it does the triangle occupy?')],
          [h, two('你已找出高度。題目所求的是面積。', 'You have found the height. Use it to find the area.')]] );
    }

    if (family === 'side') {
      const givenArea = G.integer(rng, 10, 38);
      const x = 2 * givenArea / (a * Math.sin(G.radians(angle)));
      const facts = 'CB = ' + a + ' cm, ∠BCA = ' + angle + '°';
      const formula = 'CA = (2 × ' + givenArea + ') ÷ (' + a + ' × sin ' + angle + '°) ≈ ' + sf(x) + ' cm.';
      return numeric(family, two(facts + '，面積為 ' + givenArea + ' cm²。求 CA（cm）。' + precision[0],
        facts + ' and the area is ' + givenArea + ' cm². Find CA in cm. ' + precision[1]),
        problemTriangle(a, x, angle, {bText: 'x'}), x, 'length',
        two('先由面積及底邊算出高。哪條邊乘以夾角的正弦可得此高？', 'Use area and base to find the height. Which side times the sine of the included angle gives that height?'),
        two(formula, formula), [[2 * givenArea / a, two('這個數是垂直高度。CA 與該高度之間還有一個正弦比。', 'That is the perpendicular height. Use the sine ratio to recover CA.')],
          [x / 2, two('三角形面積有一個二分之一的因數，移項時要乘二。', 'Account for the factor of one half in the area before dividing by the base and sine.')]] );
    }

    if (family === 'sector') {
      const r = G.integer(rng, 4, 12), theta = choose(rng, [60, 72, 84, 96, 108, 120, 135]);
      const sector = Math.PI * r * r * theta / 360;
      const triangle = geometry({a: r, b: r, angle: theta}).area;
      const start = 'OA = OB = ' + r + ' cm, ∠AOB = ' + theta + '°';
      const hint = two('弦 AB 把扇形分成三角形及弓形。找出兩個可計算的面積。',
        'Chord AB splits the sector into a triangle and a segment. Identify two areas you can calculate.');
      const difference = '(' + theta + ' ÷ 360) × π × ' + r + '² − (' + r + '² × sin ' + theta + '°) ÷ 2 ≈ ' + sf(sector - triangle) + ' cm².';
      return numeric(family, two('O 是圓心，' + start + '。求弦 AB 與小弧 AB 之間的陰影面積（cm²）。' + precision[0],
        'O is the centre, ' + start + '. Find the shaded area between chord AB and the minor arc AB in cm². ' + precision[1]),
        problemTriangle(r, r, theta, {names: 'OBA', sector: true}), sector - triangle, 'area', hint,
        two('弓形面積 = 扇形面積 − 三角形面積 = ' + difference, 'Segment area = sector area − triangle area = ' + difference), [
          [sector, two('這是整個扇形的面積。弦 AB 下還有未塗色的三角形。', 'That is the whole sector. The unshaded triangle lies inside it.')],
          [triangle, two('你算出未塗色的三角形。看看小弧與弦之間的區域。', 'You found the unshaded triangle. Look between the chord and the minor arc.')]] );
    }

    const upper = a * b / 2, target = family === 'maximum' ? upper : upper + G.integer(rng, 1, 5);
    const facts = 'CA = ' + b + ' cm, CB = ' + a + ' cm';
    const hint = two('兩邊固定時，從 A 到底邊的垂直高度最高可達多少？',
      'With these two sides fixed, how high above the base line can A reach?');
    if (family === 'maximum') {
      return numeric(family, two(facts + '，面積為 ' + target + ' cm²。求夾角 ∠BCA（°）。',
        facts + ' and the area is ' + target + ' cm². Find the included angle ∠BCA in degrees.'),
        looseSides(a, b), 90, 'angle', hint,
        two('所需高度為 ' + b + ' cm，等於 CA。只有 CA 垂直於 CB 時才可達到這個高度，所以 C = 90°。',
          'The required height is ' + b + ' cm, equal to CA. Only CA perpendicular to CB achieves this height, so C = 90°.'),
        [[1, two('1 是 sin C 的值。題目要求角度。', 'One is the value of sin C. Give the angle in degrees.')]]);
    }
    const options = [two('沒有', 'None'), two('一個', 'One'), two('兩個', 'Two')];
    return {family, prompt: two(facts + '。有多少個不同的夾角能使面積達到 ' + target + ' cm²？',
      facts + '. How many different included angles can give an area of ' + target + ' cm²?'), figure: looseSides(a, b),
      options, answer: options[0][1], hint,
      solution: two('最大的垂直高度為 ' + b + ' cm，最大面積為 ' + upper + ' cm²，低於所要求的 ' + target + ' cm²。',
        'The greatest possible height is ' + b + ' cm and the maximum area is ' + upper + ' cm², below the requested ' + target + ' cm².'),
      diagnose: raw => raw === options[2] ? two('銳角和其補角可以有相同面積。請先核對所要求的高度是否可達。',
        'An acute angle and its supplement can share an area. First check whether the requested height is attainable.') : hint};
  }

  // The classroom sequence guarantees that a new visit to Challenge opens on the transfer task.
  // Other callers can sample every family through the stateless generator.
  const counts = [0, 0, 0];
  function practice(rng, level) {
    const sequence = families[level];
    return generate(rng, level, sequence[counts[level]++ % sequence.length]);
  }

  const section = {path: '12.1-triangle-area', title: ['三角形面積', 'Area of a Triangle'], modules: [hinge], generate, practice};
  const chapter = {review: false, sections: [section], models: {geometry, frame}};
  root.FormLabs ||= {};
  root.FormLabs.s4 ||= {};
  root.FormLabs.s4[12] = chapter;
  if (typeof module !== 'undefined' && module.exports) module.exports = chapter;
})(globalThis);
