/* S2 Chapter 13 original teaching models and question generators. */
(function (root) {
  const G = root.S1Planar;
  const M = root.MathRenderer;
  const C = G.colors;
  const tau = 2 * Math.PI;
  const center = [0, 0];
  const radiusLabel = ['半徑 r（cm）', 'Radius r (cm)'];
  const innerLabel = ['內半徑（cm）', 'Inner radius (cm)'];
  const heightLabel = ['柱高 h（cm）', 'Height h (cm)'];
  const angleLabel = ['圓心角 θ', 'Central angle θ'];
  const [teal, orange, blue, purple] = [C.teal, C.orange, C.blue, C.purple];
  const n = G.number;
  const rounded = value => Number(value.toPrecision(3));
  const displayRounded = value => Number(value).toLocaleString('en', {useGrouping: false, maximumSignificantDigits: 3, minimumSignificantDigits: 3});
  const pick = (random, values) => values[G.integer(random, 0, values.length - 1)];
  const value = (raw, min, max, step = 1) => G.clamp(G.round(Math.round(Number(raw) / step) * step, 2), min, max);
  const caption = (u, zh, en) => '<p class="lab-caption">' + u.escape(u.t(zh, en)) + '</p>';
  const answerLine = (u, content) => '<div data-lab-result>' + u.math(content) + '</div>';
  const actions = (u, ...buttons) => G.actions(buttons.join(''));
  const variable = M.variable;
  const mathPi = coefficient => n(coefficient) + 'π';
  const radiusMath = variable('r');
  const heightMath = variable('h');
  const sectorRatio = angle => M.fraction(n(angle) + '°', '360°');

  function circle(draw, origin, radius, stroke = C.ink, fill = 'none', opacity = 1) {
    const [cx, cy] = draw.point(origin);
    return `<circle cx="${cx}" cy="${cy}" r="${draw.scale * radius}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="2.4"/>`;
  }

  function sectorModel(r, angle, inner = 0) {
    const fraction = angle / 360;
    return {r, angle, inner, fraction, arc: fraction * tau * r,
      sectorArea: fraction * Math.PI * r ** 2,
      ringArea: fraction * Math.PI * (r ** 2 - inner ** 2),
      perimeter: fraction * tau * r + 2 * r};
  }

  const sectorView = G.frame(320, 180, 14);

  function ringShape(view, r, inner, angle, arcColor = teal) {
    const a = [inner, 0], b = G.at(center, angle, inner);
    return G.wedge(view, center, 0, angle, r, teal, true) +
      G.wedge(view, center, 0, angle, inner, C.paper, true).replace('fill-opacity="0.28"', 'fill-opacity="1"') +
      G.arc(view, center, 0, angle, inner, teal, 3.4) +
      G.line(view, a, [r, 0], teal, 3) + G.line(view, b, G.at(center, angle, r), teal, 3) +
      G.line(view, center, a, C.muted, 1.9, '5 4') + G.line(view, center, b, C.muted, 1.9, '5 4') +
      G.arc(view, center, 0, angle, r, arcColor, 4);
  }

  function sectorDrawing(u, {r, angle, inner}, {mode, radius, angleMark, angleText, outerArc, boundary, other, draggable, baseAngle} = {}) {
    const f = sectorView;
    const a = [r, 0];
    const b = G.at(center, angle, r);
    let body = circle(f, center, r, C.thin);
    if (inner > 0) {
      body += ringShape(f, r, inner, angle, outerArc ? purple : teal);
      if (radius) body += G.label(f, [inner / 2, 0], 'r = ' + n(inner) + ' cm', C.ink, 17, [0, 21]);
    } else {
      if (mode === 'area') body += G.wedge(f, center, 0, angle, r, teal, true);
      body += G.line(f, center, a, boundary ? orange : C.muted, boundary ? 3.2 : 1.8);
      body += G.line(f, center, b, boundary ? orange : C.muted, boundary ? 3.2 : 1.8);
      body += G.arc(f, center, 0, angle, r, teal, 4);
    }
    if (other) body += G.arc(f, center, angle, 360 - angle, r, purple, 3.3);
    if (angleMark) {
      const arcRadius = Math.min(r * .39, 2.2);
      body += G.arc(f, center, 0, angle, arcRadius, orange, 2.6);
      body += G.label(f, G.at(center, angle / 2, arcRadius + 1.5), angleText ?? n(angle) + '°', orange);
    }
    if (baseAngle !== undefined) {
      const start = G.bearing(G.sub(b, a));
      const boundaryStart = angle > 180 ? 180 : start;
      body += G.line(f, a, b, C.muted, 1.5, '5 4');
      body += G.arc(f, a, boundaryStart, baseAngle, 1.3, orange, 2.5);
      body += G.label(f, G.at(a, boundaryStart + baseAngle / 2, 2.3), n(baseAngle) + '°', orange, 17);
    }
    if (radius) body += G.label(f, [r * .64, 0], (inner > 0 ? 'R = ' : '') + n(r) + ' cm',
      C.ink, 18, inner > 0 ? [20, 42] : [0, baseAngle !== undefined && angle > 180 ? -14 : 14]);
    body += G.point(f, center, C.ink, 4) + G.label(f, center, 'O', C.ink, 17, [-14, inner > 0 ? -9 : 12]);
    if (draggable) {
      body += G.mark(f, a, 'r', blue, u.t('拖動 A 改變半徑', 'Drag A to change the radius'));
      body += G.mark(f, b, 'angle', orange, u.t('拖動 B 改變圓心角', 'Drag B to change the central angle'));
    } else body += G.point(f, a, C.ink) + G.point(f, b, C.ink);
    const labelPoint = (point, bearing, name) => G.label(f, G.at(point, bearing, 1.15), name, C.ink, 18);
    body += labelPoint(a, 0, 'A') + labelPoint(b, angle, 'B');
    return u.svg(body, ['可變半徑和圓心角的圓', 'Circle with variable radius and central angle']);
  }

  // Unbend each semicircle's chord chain without scaling any of its sectors.
  function circlePieces(count, radius, progress) {
    const half = count / 2, alpha = Math.PI / count;
    const a = radius * Math.sin(alpha), h = radius * Math.cos(alpha);
    const fan = Math.min(progress / .72, 1);
    const join = Math.max(0, (progress - .72) / .28);
    const headings = Array.from({length:half}, (_, i) => (2*i+1-half)*alpha*(1-fan));
    let x = -headings.reduce((width, angle) => width+a*Math.cos(angle), 0);
    let y = -h*fan + h*join/2;
    x -= a*fan/2;
    const poses = [];
    for (const angle of headings) {
      const dx = Math.cos(angle), dy = Math.sin(angle);
      const px = x+a*dx-h*dy, py = y+a*dy+h*dx;
      poses.push({x:px,y:py,angle}, {x:-px,y:-py,angle:angle+Math.PI});
      x += 2*a*dx;
      y += 2*a*dy;
    }
    // Until both rows straighten, keep their tips on opposite sides of the centreline.
    // Each sector arc lies behind its tip in this half-circle fan.
    if (fan < 1) {
      const offset = Math.max(0, ...poses.filter((_, i) => i % 2 === 0).map(p => p.y));
      poses.forEach((p, i) => { p.y += i % 2 === 0 ? -offset : offset; });
    }
    return poses;
  }

  function diskArcMeasure(count, radius) {
    const halfAngle = Math.PI / count;
    return {
      halfChord: radius * Math.sin(halfAngle),
      chordOffset: radius * Math.cos(halfAngle),
      rise: 2 * radius * Math.sin(halfAngle / 2) ** 2
    };
  }

  const diskArea = {
    title:['圓面積公式推導','Derive the area of a circle'],
    fragment:'circle-area',
    playbackKey:'progress',
    presentationActions:['inspect-arc'],
    initial:()=>({count:0,r:3,progress:0,arc:null}),
    act(s,key,raw){
      if(key==='count' && [0,4,8,16,32,64].includes(Number(raw)))
        return {...s,count:Number(raw),progress:Number(raw)?s.progress:0};
      if(key==='r')return {...s,r:value(raw,1,6,.5)};
      if(key==='progress')return {...s,count:s.count||8,progress:value(raw,0,100)};
      if(key==='inspect-arc' && s.count && s.progress===100){
        const position = raw===undefined ? (s.arc===null ? .5 : null) : Number(raw)/s.count;
        return {...s,arc:position};
      }
    },
    render(s,u){
      const R=s.r*22, count=s.count, full=s.progress===100;
      const show=u.visible('disk-formula');
      const inspect=full && count && s.arc!==null;
      let drawing='';
      if(!count){
        drawing='<circle cx="0" cy="0" r="'+R+'" fill="#d6efec" stroke="'+teal+'" stroke-width="2"/>'+
          '<path d="M0 0H'+R+'" stroke="'+C.ink+'" stroke-width="2"/><circle r="3" fill="'+C.ink+'"/>'+
          '<text x="'+R/2+'" y="-8" text-anchor="middle">r</text>';
      }else{
        const {halfChord:a,chordOffset:h}=diskArcMeasure(count,R);
        const selectedArc=inspect?2*Math.min(count/2-1,Math.floor(s.arc*count/2)):-1;
        const path='M0 0 L'+(-a)+' '+(-h)+' A'+R+' '+R+' 0 0 1 '+a+' '+(-h)+' Z';
        drawing=circlePieces(count,R,s.progress/100).map((p,i)=>{
          const color=i%2?blue:teal;
          const curve='M'+(-a)+' '+(-h)+' A'+R+' '+R+' 0 0 1 '+a+' '+(-h);
          const target=full && i%2===0?'<path data-lab-action="inspect-arc" data-value="'+i+
            '" d="'+curve+'" fill="none" stroke="transparent" stroke-width="16" style="cursor:pointer"/>':'';
          const measurement=i===selectedArc?
            '<path d="'+curve+'" fill="none" stroke="'+orange+'" stroke-width="3" pointer-events="none"/>'+
            '<path d="M'+(-a)+' '+(-h)+' H'+a+'" fill="none" stroke="'+C.ink+'" stroke-width="1.5" stroke-dasharray="3 2" pointer-events="none"/>'+
            '<path d="M0 '+(-h)+' V'+(-R)+'" fill="none" stroke="'+purple+'" stroke-width="2" pointer-events="none"/>'+
            '<circle cx="0" cy="'+(-h)+'" r="2.6" fill="none" stroke="'+C.ink+'" pointer-events="none"/>'+
            '<circle cx="0" cy="'+(-R)+'" r="2" fill="'+purple+'" pointer-events="none"/>'+
            '<path d="M0 '+(-h)+' L-18 '+(-R-17)+' M0 '+(-R)+' L18 '+(-R-17)+
            '" fill="none" stroke="'+C.ink+'" stroke-width="1" pointer-events="none"/>'+
            '<text x="-21" y="'+(-R-19)+'" text-anchor="middle" pointer-events="none">M</text>'+
            '<text x="21" y="'+(-R-19)+'" text-anchor="middle" pointer-events="none">S</text>':'';
          return '<g data-disk-piece="'+i+'" transform="translate('+p.x+' '+p.y+') rotate('+p.angle*180/Math.PI+')">'+
            '<path d="'+path+'" fill="'+(i%2?'#ccddf4':'#b9e1d9')+'" stroke="'+color+'" stroke-width="0.8"/>'+
            '<path d="'+curve+'" fill="none" stroke="'+color+'" stroke-width="2.8"/>'+target+measurement+'</g>';
        }).join('');
        if(full && show){
          drawing+='<rect x="'+(-Math.PI*R/2)+'" y="'+(-R/2)+'" width="'+Math.PI*R+'" height="'+R+'" fill="none" stroke="'+C.ink+'" stroke-dasharray="6 5"/>'+
            '<text x="0" y="'+(R/2+28)+'" text-anchor="middle">πr</text><text x="'+(Math.PI*R/2+16)+'" y="5">r</text>';
        }
      }
      const figure=u.svg('<g transform="translate(320 180)">'+drawing+'</g>',this.title,640,360);
      const controls=u.select('count',['等分圓','Divide the circle'],count,[[0,['完整圓','Whole circle']],...[4,8,16,32,64].map(k=>[k,[k+' 份',k+' sectors']])])+
        u.range('progress',['重組進度（%）','Rearrangement (%)'],s.progress,0,100)+
        actions(u,u.playback())+u.range('r',radiusLabel,s.r,1,6,.5)+
        caption(u,'拼好後把份數加倍。一小段弧的拱高和上排總弧長，哪一個會變？','After rearranging, double the number of pieces. Which changes, one arc’s bulge or the total curved length along the top?')+
        (full && count?u.button('inspect-arc',inspect?['隱藏弧與弦的量度','Hide arc and chord measurements']:['量度一段弧與弦','Measure one arc and its chord'],undefined,Boolean(inspect)):'')+
        u.reveal('disk-formula',['揭示長、闊與公式','Reveal dimensions and formula'],['收起推導','Hide derivation']);
      const readings=inspect?caption(u,'MS 是弦中點至弧中點的距離。','MS is the distance from the midpoint of the chord to the midpoint of the arc.')+
        answerLine(u,u.t('拱高','Bulge')+' MS ≈ '+n(Number(diskArcMeasure(count,s.r).rise.toPrecision(4)))+' cm<br>'+
          u.t('上排總弧長','Total curved length on top')+' = '+mathPi(s.r)+' cm'):'';
      const explanation=show?caption(u,'每排弧合起來恰好是半個圓周。分得越細，上下邊越平，拼圖越接近長為 πr、闊為 r 的長方形。','The arcs in each row make exactly half the circumference. With finer cuts the edges flatten and the figure approaches a rectangle of length πr and width r.')+
        answerLine(u,'A = πr × r = πr<sup>2</sup> = '+mathPi(s.r*s.r)+' cm²'):'';
      return G.workspace(figure,controls+readings+explanation);
    }
  };

  function sectorModule(mode) {
    const area = mode !== 'arc';
    const ring = mode === 'ring';
    return {
      title: ring ? ['陰影環形扇形', 'Shaded annular sector'] : area ? ['扇形佔全圓多少？', 'What fraction is the sector?'] : ['圓心角與弧長', 'Central angle and arc length'],
      initial: () => ({r: area && !ring ? 5 : 7, angle: 90, inner: ring ? 3 : 0, arcUnits: null}),
      resetPresentationOn: ring ? ['angle-source'] : [],
      act(s, key, raw) {
        if (key === 'angle-source' && ring) {
          return raw === 'arc' ? {...s, arcUnits: s.angle * 2 * s.r} :
            {...s, angle: Math.round(ringAngle(s)), arcUnits: null};
        }
        if (key === 'angle') {
          const angle = value(raw, 20, 340, 1);
          return s.arcUnits === null ? {...s, angle} : {...s, arcUnits: angle * 2 * s.r};
        }
        if (key === 'r') {
          const r = value(raw, ring ? 3 : 2, 10, .5);
          return {...s, r, inner: Math.min(s.inner, r - .5),
            arcUnits: s.arcUnits === null ? null : G.clamp(s.arcUnits, 40 * r, 680 * r)};
        }
        if (key === 'inner' && ring) return {...s, inner: value(raw, .5, s.r - .5, .5)};
      },
      move(s, key, point) {
        const world = sectorView.world(point);
        if (key === 'r') return this.act(s, key, world[0]);
        if (key === 'angle' && G.norm(world) > 0.1) return this.act(s, key, G.bearing(world));
      },
      render(s, u) {
        if (ring) return ringWorkspace(s, u);
        const model = sectorModel(s.r, s.angle, s.inner);
        const result = u.visible('measure');
        const boundary = u.visible('boundary');
        const other = u.visible('other');
        const figure = sectorDrawing(u, model, {mode: area ? 'area' : 'arc', radius: result, angleMark: result, boundary, other, draggable: true});
        const settings = u.range('r', radiusLabel, s.r, 2, 10, .5) +
          u.range('angle', angleLabel, s.angle, 20, 340);
        const prompt = area ? caption(u, '保持角度不變，把半徑加倍。扇形佔全圓的比例和面積哪一個會變？', 'Keep the angle fixed and double the radius. What happens to the fraction of the disk, and to the sector area?') :
            caption(u, '保持半徑不變。把圓心角由 90° 調到 180°，這段弧會怎樣變？', 'Keep the radius fixed. Move from 90° to 180°. What happens to the arc?');
        const show = actions(u, u.reveal('measure', ['揭示量度與關係', 'Reveal measurements and relationship'], ['隱藏量度與關係', 'Hide measurements and relationship']),
          !area ? u.reveal('boundary', ['標出扇形周界', 'Mark the sector perimeter'], ['隱藏周界標記', 'Hide perimeter marks']) : '',
          u.reveal('other', ['標出另一段弧', 'Mark the complementary arc'], ['隱藏另一段弧', 'Hide the complementary arc']));
        let disclosure = '';
        if (result) {
          const r = n(s.r);
          const base = sectorRatio(s.angle);
          const expression = area ? `${base} × π × ${r}<sup>2</sup> ≈ ${displayRounded(model.sectorArea)} cm²` : `${base} × 2π × ${r} ≈ ${displayRounded(model.arc)} cm`;
          disclosure = answerLine(u, expression);
          if (area) disclosure += u.button('module', ['圓面積公式怎樣得出？', 'How is the circle area formula derived?'], 2);
          if (boundary) disclosure += answerLine(u, `${displayRounded(model.arc)} + 2 × ${r} ≈ ${displayRounded(model.perimeter)} cm`);
          if (other) disclosure += caption(u, `${s.angle}° 與 ${360 - s.angle}° 合成一周。`, `The angles ${s.angle}° and ${360 - s.angle}° make one full turn.`);
        }
        return G.workspace(figure, settings + prompt + show + disclosure);
      }
    };
  }

  // In the arc-given activity an integer unit is π/360 cm.
  function ringAngle(s) {
    return s.arcUnits === null ? s.angle : s.arcUnits / (2 * s.r);
  }

  function exactMultiple(numerator, denominator, unit) {
    let a = numerator, b = denominator;
    while (b) [a, b] = [b, a % b];
    const reduced = numerator / a, divisor = denominator / a;
    if (divisor === 1) return (reduced === 1 && unit === 'π' ? '' : reduced) + unit;
    return unit === '°' ? M.fraction(reduced, divisor) + unit :
      M.fraction((reduced === 1 ? '' : reduced) + unit, divisor);
  }

  function ringParts(u, {r, inner, angle}) {
    const view = G.frame(100, 98, 8.5);
    const parts = [
      [G.wedge(view, center, 0, angle, r, teal, true), ['大扇形', 'Outer sector']],
      [G.wedge(view, center, 0, angle, inner, orange, true), ['小扇形', 'Inner sector']],
      [ringShape(view, r, inner, angle), ['陰影部分', 'Shaded region']]
    ];
    return '<div class="annular-parts" data-lab-result>' + parts.map(([shape, title], index) =>
      (index ? '<span aria-hidden="true">' + (index === 1 ? '−' : '=') + '</span>' : '') +
      '<figure>' + u.svg(shape, title, 200, 196) + '<figcaption>' + u.escape(u.t(...title)) + '</figcaption></figure>'
    ).join('') + '</div>';
  }

  function ringWorkspace(s, u) {
    const byArc = s.arcUnits !== null;
    const angle = ringAngle(s);
    const model = sectorModel(s.r, angle, s.inner);
    const showAngle = u.visible('ring-angle');
    const showArea = u.visible('ring-area');
    const displayedAngle = G.round(angle, 2);
    const angleText = showAngle ? 'θ ' + (Math.abs(angle - displayedAngle) < 1e-10 ? '= ' : '≈ ') + displayedAngle + '°' : undefined;
    const diagram = sectorDrawing(u, model, {mode: 'area', radius: true, angleMark: showAngle, angleText, outerArc: byArc, draggable: true});
    const settings = u.select('angle-source', ['已知條件', 'Given information'], byArc ? 'arc' : 'angle', [
      ['angle', ['圓心角', 'Central angle']], ['arc', ['外弧長', 'Outer arc length']]
    ]) + u.range('r', ['外半徑 R（cm）', 'Outer radius R (cm)'], s.r, 3, 10, .5) +
      u.range('inner', ['內半徑 r（cm）', 'Inner radius r (cm)'], s.inner, .5, s.r - .5, .5);
    const length = byArc ? exactMultiple(s.arcUnits, 360, 'π') : '';
    const input = byArc ? caption(u, '已知外弧長。拖動 B 可換一個弧長。', 'The outer arc length is given. Drag B to change it.') +
      u.math(variable('L') + ' = ' + length + ' cm') :
      u.range('angle', ['已知圓心角 θ（°）', 'Given central angle θ (°)'], s.angle, 20, 340);
    const controls = actions(u, u.reveal('ring-angle', ['顯示共用圓心角', 'Show shared central angle'],
      ['隱藏圓心角講解', 'Hide angle explanation']),
    u.reveal('ring-area', ['展開大減小', 'Show outer minus inner'], ['收起面積分解', 'Hide area subtraction']));
    const theta = variable('θ');
    const reasoning = showAngle ? '<div data-lab-result>' + caption(u, '由 OA 轉至 OB，沿所選外弧所掃過的角是 θ。大、小扇形共用這個角。',
      'Sweep from OA to OB along the selected outer arc. Both sectors share this central angle θ.') +
      (byArc ? u.math(theta + ' = ' + M.fraction(length, (2 * s.r) + 'π') + ' × 360° = ' + exactMultiple(s.arcUnits, 2 * s.r, '°')) :
        caption(u, '本例的圓心角已知，可拖動 B 或調整角度。', 'The angle is given in this example. Drag B or change the angle control.')) + '</div>' : '';
    let area = '';
    if (showArea) {
      area = caption(u, '陰影面積＝大扇形面積 − 小扇形面積。', 'Shaded area = outer sector area − inner sector area.');
      const unknown = byArc && !showAngle;
      const ratioN = byArc ? s.arcUnits : s.angle;
      const ratioD = byArc ? 720 * s.r : 360;
      const ratio = M.fraction(unknown ? theta : exactMultiple(byArc ? s.arcUnits : s.angle, byArc ? 2 * s.r : 1, '°'), '360°');
      const big = ratioN * (2 * s.r) ** 2, small = ratioN * (2 * s.inner) ** 2;
      const exactArea = units => exactMultiple(units, 4 * ratioD, 'π');
      const sectorTerm = (radius, units) => ratio + ' × π × ' + n(radius) + '<sup>2</sup>' +
        (unknown ? '' : ' = ' + exactArea(units) + ' cm²');
      area += caption(u, '大扇形面積', 'Outer sector area') + u.math(sectorTerm(s.r, big)) +
        caption(u, '小扇形面積', 'Inner sector area') + u.math(sectorTerm(s.inner, small)) +
        (unknown ? caption(u, '先由外弧長求 θ，再代入兩個扇形。', 'Find θ from the outer arc length, then use it in both sectors.') :
          u.math(exactArea(big) + ' − ' + exactArea(small) + ' = ' + exactArea(big - small) + ' cm²' +
            '<wbr> ≈ ' + displayRounded(model.ringArea) + ' cm²'));
      area = '<div data-lab-result>' + area + '</div>';
    }
    return G.workspace(diagram + (showArea ? ringParts(u, model) : ''), settings + input + controls + reasoning + area);
  }

  function cameraAction(s, key, raw) {
    if (key === 'reset-camera') return {...s, camera: {...root.GeometryRenderer.isometric}};
    if (key !== 'camera') return;
    const cameras = {
      front: {yaw: 0, pitch: 0}, side: {yaw: Math.PI / 2, pitch: 0},
      top: {yaw: 0, pitch: -Math.PI / 2}, iso: root.GeometryRenderer.isometric
    };
    if (cameras[raw]) return {...s, camera: {...cameras[raw], zoom: 1}};
  }

  function solidOrbit(s, dx, dy) {
    const camera = s.camera;
    return {...s, camera: {...camera, yaw: camera.yaw + dx * .012, pitch: camera.pitch + dy * .012}};
  }

  function cameraButtons(u) {
    return actions(u, u.button('reset-camera', ['等軸測', 'Isometric']),
      u.button('camera', ['正面', 'Front'], 'front'), u.button('camera', ['側面', 'Side'], 'side'),
      u.button('camera', ['頂面', 'Top'], 'top'));
  }

  function cylinderFigure(u, r, h, {camera, radius = true, height = true, slice, draggable = false, scale = 18, shear = 0} = {}) {
    const A = root.AreaVolumeSolids;
    const mesh = A.cylinder(r, h, shear);
    const dimensions = [];
    const sections = [];
    const [radiusA, radiusB] = mesh.dimensions.radius, [heightA, heightB] = mesh.dimensions.height;
    if (radius) dimensions.push({a: radiusA, b: radiusB, text: n(r) + ' cm', color: teal, dy: 15});
    if (height) dimensions.push({a: heightA, b: heightB, text: 'h = ' + n(h) + ' cm', color: orange,
      dx: 19, dash: true, rightAngleTo: shear === 0 ? radiusB : radiusA});
    if (slice !== undefined) sections.push({points: mesh.section(slice), color: orange, opacity: .18});
    const body = A.draw([{mesh, opacity: slice !== undefined ? .56 : 1}], {scale, camera, dimensions, sections});
    const label = ['圓柱模型', 'Circular cylinder model'];
    return draggable && u.orbitSvg ? u.orbitSvg(body, label) : u.svg(body, label);
  }

  function cylinderInitial() {
    return {r: 4, h: 8, slice: 50, shear: 0, camera: {...root.GeometryRenderer.isometric}};
  }

  function cylinderChange(s, key, raw) {
    if (key === 'r') return {...s, r: value(raw, 2, 6, .5)};
    if (key === 'h') return {...s, h: value(raw, 2, 12, .5)};
    if (key === 'slice') return {...s, slice: value(raw, 0, 100)};
    if (key === 'shear') return {...s, shear: value(raw, -5, 5, .5)};
    return cameraAction(s, key, raw);
  }

  const cylinderControls = (s, u) => u.range('r', radiusLabel, s.r, 2, 6, .5) + u.range('h', heightLabel, s.h, 2, 12, .5);

  const cylinderDiagram = {width: 640, height: 360, scale: 16};
  const diagramCoordinates = G.frame(0, 0, 1);

  function cylinderView(s, mesh = root.AreaVolumeSolids.cylinder(s.r, s.h, s.shear), diagram = cylinderDiagram) {
    const {width, height, scale} = diagram;
    const renderer = root.GeometryRenderer;
    const {camera} = s;
    const project = point => renderer.project(point, camera, width / 2, height / 2, scale).slice(0, 2);
    const [lower, upper] = mesh.dimensions.axis.map(project);
    const position = G.lerp(lower, upper, (s.slice ?? 50) / 100);
    const radiusX = s.r * scale * camera.zoom;
    const radiusY = radiusX * Math.abs(Math.sin(camera.pitch));
    const offset = [radiusX, radiusY].map((projectedRadius, i) => {
      const margin = i === 0 ? (diagram.sideMargin ?? 54) : 25;
      const first = margin + projectedRadius - Math.min(lower[i], upper[i]);
      const last = [width, height][i] - margin - projectedRadius - Math.max(lower[i], upper[i]);
      return first <= last ? G.clamp(s.pan[i], first, last) : (first + last) / 2;
    });
    return {lower, upper, position, radiusX, offset};
  }

  function cylinderViewTool(s, key, raw) {
    if (key === 'cylinder-view-tool' && (raw === 'rotate' || raw === 'pan')) return {...s, viewTool: raw};
    if (key === 'reset-camera') return {...cameraAction(s, key, raw), pan: [0, 0]};
  }

  function cylinderViewTools(u, pan) {
    return actions(u, u.button('cylinder-view-tool', ['旋轉', 'Rotate'], 'rotate', !pan),
      u.button('cylinder-view-tool', ['移動', 'Move'], 'pan', pan)) +
      (pan ? caption(u, '拖動圖形可移動畫面中的圓柱。', 'Drag to move the cylinder within the diagram.') :
        caption(u, '拖動圖形可自由旋轉圓柱。', 'Drag to rotate the cylinder freely.'));
  }

  function movableCylinder(u, art, title, pan) {
    const instructions = pan ?
      ['拖動或用方向鍵移動圓柱，按 Home 重設視角。', 'Drag or use arrow keys to move the cylinder. Press Home to reset the view.'] : undefined;
    return u.orbitSvg ? u.orbitSvg(art, title, 640, 360, instructions) : u.svg(art, title);
  }

  function radiusMarks(f, origin, rim, centreName, color, radius, kind, symbol = 'r') {
    const leftward = rim[0] < origin[0];
    const mark = radius ?
      '<g data-cylinder-radius="' + kind + '">' +
      G.line(f, origin, rim, color, 3, kind === 'slice' || kind === 'hollow-inner' ? '5 4' : '') +
      G.point(f, rim, color, 4) +
      G.label(f, G.midpoint(origin, rim), symbol + ' = ' + n(radius) + ' cm', color, 18, [0, leftward ? 15 : -14]) + '</g>' : '';
    return mark + (centreName ? '<g data-cylinder-centre="' + kind + '">' + G.point(f, origin, color, 5) +
      G.label(f, origin, centreName, color, 19, [leftward ? 14 : -14, leftward ? -12 : 13], leftward ? 'start' : 'end') + '</g>' : '');
  }

  function cylinderStructureFigure(s, u, show, measure, mesh, view, canDragCut) {
    const {camera} = s;
    const {lower, upper, position, radiusX, offset} = view;
    const sections = show ? [{points: mesh.section(s.slice / 100), color: orange, opacity: .18}] : [];
    const body = root.AreaVolumeSolids.draw([{mesh, opacity: show ? .56 : 1}], {...cylinderDiagram, camera, sections});
    const world = diagramCoordinates.world;
    const flat = diagramCoordinates;
    const base = root.GeometryRenderer.facesViewer(mesh.faces[0].points, camera) ? lower : upper;
    let overlay = measure ? radiusMarks(flat, world(base), world(G.add(base, [radiusX, 0])), 'O', teal, s.r, 'base') : '';
    if (show && measure && G.norm(G.sub(position, base)) >= 25) {
      overlay += radiusMarks(flat, world(position), world(G.sub(position, [radiusX, 0])), 'O′', orange, s.r, 'slice');
    }
    if (canDragCut) {
      const anchor = G.add(position, [radiusX, 0]);
      overlay += G.mark(G.frame(...anchor, 7), center, 'cylinder-slice', orange,
        u.t('拖動切面，位置 ' + s.slice + '%', 'Drag the section, position ' + s.slice + '%'), 7);
    }
    const art = `<g data-cylinder-view transform="translate(${offset[0]} ${offset[1]})">${body}${overlay}</g>`;
    const title = ['可自由旋轉及移動的圓柱', 'Cylinder with free rotation and movement'];
    return movableCylinder(u, art, title, s.viewTool === 'pan');
  }

  const cylinderStructure = {
    title: ['旋轉與橫切面', 'Rotation and cross-sections'],
    initial: () => ({...cylinderInitial(), pan: [0, 0], viewTool: 'rotate'}),
    act(s, key, raw) {
      return cylinderViewTool(s, key, raw) || cylinderChange(s, key, raw);
    },
    orbit(s, dx, dy, local) {
      if (s.viewTool === 'rotate') return solidOrbit(s, dx, dy);
      return {...s, pan: G.add(cylinderView(s).offset, local || [dx, dy])};
    },
    move(s, key, point) {
      if (key !== 'cylinder-slice') return s;
      const {lower, upper, radiusX, offset} = cylinderView(s);
      const axis = G.sub(upper, lower);
      if (G.norm(axis) < 25) return s;
      const relative = G.sub(point, G.add(G.add(lower, [radiusX, 0]), offset));
      return cylinderChange(s, 'slice', 100 * G.dot(relative, axis) / G.dot(axis, axis));
    },
    render(s, u) {
      const show = u.visible('cut');
      const measure = u.visible('measure');
      const mesh = root.AreaVolumeSolids.cylinder(s.r, s.h, s.shear);
      const view = cylinderView(s, mesh);
      const canDragCut = show && G.norm(G.sub(view.upper, view.lower)) >= 25;
      const diagram = cylinderStructureFigure(s, u, show, measure, mesh, view, canDragCut);
      const face = G.frame(320, 113, cylinderDiagram.scale);
      const sectionTitle = ['切面真形', 'True shape of the section'];
      const crossSection = show ? caption(u, ...sectionTitle) + u.svg(
        circle(face, center, s.r, orange, orange, .12) +
        radiusMarks(face, center, [s.r, 0], 'O′', orange, measure ? s.r : null, 'true-shape'),
        sectionTitle, 640, 226) : '';
      const cutHint = !show ? '' : canDragCut ?
        caption(u, '拖動切面邊上的橙色控制點，或使用滑桿。', 'Drag the orange handle on the section rim or use the slider.') :
        caption(u, '這個視角請用滑桿移動切面。', 'Use the slider to move the section in this view.');
      const result = measure ? caption(u, '半徑由圓心量到圓周。' + (show ? `O 是底面圓心，O′ 是切面圓心，兩者的半徑同為 ${n(s.r)} cm。` : 'O 是底面的圓心。'),
        'A radius joins the centre to the circumference. ' + (show ? `O is the base centre and O′ is the section centre. Both radii are ${n(s.r)} cm.` : 'O is the centre of the base.')) : '';
      const prompt = show ? caption(u, '移動切面時，切出的圓形有甚麼不變？', 'What stays the same as you move the cutting plane?') : '';
      const controls = prompt + cylinderControls(s, u) + u.range('shear', ['底面水平位移（cm）', 'Horizontal displacement of the base (cm)'], s.shear, -5, 5, .5) +
        cameraButtons(u) + actions(u, u.reveal('cut', ['顯示平行切面', 'Show parallel section'], ['隱藏平行切面', 'Hide parallel section']),
        u.reveal('measure', ['標示圓心與半徑', 'Show centres and radii'], ['隱藏半徑標示', 'Hide radius marks'])) +
        (show ? u.range('slice', ['切面位置（%）', 'Section position (%)'], s.slice, 0, 100) : '') + cutHint + result;
      return G.workspace(cylinderViewTools(u, s.viewTool === 'pan') + diagram + crossSection, controls);
    }
  };

  const cylinderVolume = {
    title: ['底面積、柱高與體積', 'Base area, height and volume'],
    initial: () => ({...cylinderInitial(), r: 3, h: 6}),
    act: cylinderChange,
    orbit: solidOrbit,
    render(s, u) {
      const dims = u.visible('dims');
      const area = u.visible('area');
      const volume = u.visible('volume');
      const diagram = cylinderFigure(u, s.r, s.h, {camera: s.camera, radius: dims || area || volume, height: dims || volume, draggable: true});
      const prompt = caption(u, '固定半徑，只把柱高加倍。再改為固定柱高，只把半徑加倍。兩次變化對體積的影響一樣嗎？',
        'First double only the height. Then double only the radius. Do the two changes have the same effect on the volume?');
      const reveals = actions(u, u.reveal('dims', ['標示半徑與高', 'Mark radius and height'], ['隱藏尺寸', 'Hide dimensions']),
        u.reveal('area', ['揭示底面積', 'Reveal base area'], ['隱藏底面積', 'Hide base area']),
        u.reveal('volume', ['揭示體積', 'Reveal volume'], ['隱藏體積', 'Hide volume']));
      const results = (area ? answerLine(u, `π${radiusMath}<sup>2</sup> = ${mathPi(s.r ** 2)} cm²`) : '') +
        (volume ? answerLine(u, `π${radiusMath}<sup>2</sup>${heightMath} = ${mathPi(s.r ** 2)} × ${n(s.h)} = ${mathPi(s.r ** 2 * s.h)} cm³`) : '');
      return G.workspace(diagram, prompt + cylinderControls(s, u) + cameraButtons(u) + reveals + results);
    }
  };

  function annularFigure(u, r, inner, height, measures = true) {
    const f = G.frame(320, 157, 13);
    const shape = circle(f, center, r, teal, teal, .2) + circle(f, center, inner, orange, C.paper);
    const outer = G.line(f, center, [r, 0], teal, 2.7) + G.label(f, [r * .65, 0], 'R = ' + n(r) + ' cm', teal, 17, [0, 14]);
    const hole = G.line(f, center, [-inner, 0], purple, 2.7, '5 4') +
      G.label(f, [-inner * .54, 0], 'r = ' + n(inner) + ' cm', purple, 17, [-5, -14]);
    const h = G.label(f, [0, -r - 2.3], u.t('柱高 ', 'Height ') + n(height) + ' cm', C.ink, 18);
    return u.svg(shape + (measures ? outer + hole + h : '') + G.point(f, center, C.ink) +
      G.label(f, center, 'O', C.ink, 18, [5, 17]), ['空心圓柱的環形底面', 'Annular base of a hollow cylinder']);
  }

  const hollowDiagram = {...cylinderDiagram, scale: 14, sideMargin: 78};
  const hollowFaceOrder = {inner: 0, lateral: 1, base: 2, top: 2};

  function hollowCylinderFigure(u, s, mesh, measure) {
    const {r, inner, h, camera} = s;
    const {width, height, scale} = hollowDiagram;
    const {offset} = cylinderView(s, mesh, hollowDiagram);
    const dimensions = [];
    const [cos, sin] = [Math.cos(camera.yaw), Math.sin(camera.yaw)];
    const heightFoot = [-r * cos, -h / 2, -r * sin];
    const radialY = Math.sin(camera.pitch) > 0 ? -h / 2 : h / 2;
    const axisPoint = [0, radialY, 0];
    if (measure) {
      dimensions.push({a: heightFoot, b: [-r * cos, h / 2, -r * sin], text: 'h = ' + n(h) + ' cm', color: orange, dx: -32,
        rightAngleTo: [0, -h / 2, 0]});
    }
    const body = root.AreaVolumeSolids.draw([{mesh}], {...hollowDiagram, camera, dimensions, faceOrder: hollowFaceOrder});
    const project = point => diagramCoordinates.world(
      root.GeometryRenderer.project(point, camera, width / 2, height / 2, scale).slice(0, 2));
    const origin = project(axisPoint);
    const radii = measure ?
      radiusMarks(diagramCoordinates, origin, project([-inner * cos, radialY, -inner * sin]), '', purple, inner, 'hollow-inner') +
      radiusMarks(diagramCoordinates, origin, project([r * cos, radialY, r * sin]), 'O', teal, r, 'hollow-outer', 'R') : '';
    const art = `<g data-cylinder-view transform="translate(${offset[0]} ${offset[1]})">${body}${radii}</g>`;
    return movableCylinder(u, art, ['可旋轉及移動的空心圓柱', 'Rotatable hollow cylinder with an open bore'], s.viewTool === 'pan');
  }

  const hollowVolume = {
    title: ['空心圓柱', 'Hollow cylinder'],
    initial: () => ({r: 7, inner: 3, h: 8, camera: {...root.GeometryRenderer.isometric}, pan: [0, 0], viewTool: 'rotate'}),
    act(s, key, raw) {
      if (key === 'r') {
        const r = value(raw, 3, 9);
        return {...s, r, inner: Math.min(s.inner, r - 1)};
      }
      if (key === 'inner') return {...s, inner: value(raw, 1, s.r - 1)};
      if (key === 'h') return {...s, h: value(raw, 2, 12)};
      return cylinderViewTool(s, key, raw) || cameraAction(s, key, raw);
    },
    orbit(s, dx, dy, local) {
      if (s.viewTool === 'rotate') return solidOrbit(s, dx, dy);
      const mesh = root.AreaVolumeSolids.hollowCylinder(s.r, s.inner, s.h);
      return {...s, pan: G.add(cylinderView(s, mesh, hollowDiagram).offset, local || [dx, dy])};
    },
    render(s, u) {
      const {r, inner, h} = s;
      const measure = u.visible('dims');
      const visible = u.visible('result');
      const controls = u.range('r', ['外半徑 R（cm）', 'Outer radius R (cm)'], r, 3, 9) +
        u.range('inner', ['內半徑 r（cm）', 'Inner radius r (cm)'], inner, 1, r - 1) + u.range('h', heightLabel, h, 2, 12);
      const prompt = caption(u, '保持外半徑和柱高，逐步擴大中間的孔。哪些部分的體積有變化？', 'Keep the outside radius and height fixed. As the hole widens, which volume changes?');
      const mesh = root.AreaVolumeSolids.hollowCylinder(r, inner, h);
      const result = visible ? caption(u, '空心圓柱體積＝外圓柱體積 − 孔的體積。', 'Volume of material = volume of outer cylinder − volume of the bore.') +
        answerLine(u, `π(${r}<sup>2</sup> − ${inner}<sup>2</sup>) × ${h} = ${mathPi(mesh.volume / Math.PI)} cm³`) : '';
      const section = u.visible('annulus') ? caption(u, '環形底面的真形', 'True shape of the annular base') +
        annularFigure(u, r, inner, h, measure) : '';
      const picture = cylinderViewTools(u, s.viewTool === 'pan') + hollowCylinderFigure(u, s, mesh, measure) + section;
      return G.workspace(picture, prompt + controls + cameraButtons(u) +
        actions(u, u.reveal('dims', ['標示內外半徑與柱高', 'Show both radii and height'], ['隱藏尺寸', 'Hide dimensions']),
          u.reveal('annulus', ['顯示環形底面', 'Show the annular base'], ['隱藏環形底面', 'Hide the annular base']),
          u.reveal('result', ['揭示剩餘體積', 'Reveal remaining volume'], ['隱藏體積', 'Hide volume'])) + result);
    }
  };

  function displacementModel(r, w, d, h) {
    const block = w * d * h;
    return {r, w, d, h, block, rise: block / root.AreaVolumeSolids.cylinder(r, 1).baseArea};
  }

  function displacementFigure(u, s, immersed, measures) {
    const f = G.frame(320, 302, 20);
    const text = {before: u.t('放入前', 'Before'), after: u.t('放入後', 'After')};
    const before = 6;
    const after = before + (immersed ? s.rise : 0);
    const diagram = (x, level, name) => {
      const l = x - s.r, r = x + s.r;
      return G.poly(f, [[l, 0], [r, 0], [r, level], [l, level]], blue, blue, .23) +
        G.line(f, [l, 10], [l, 0], C.ink, 2.7) + G.line(f, [r, 10], [r, 0], C.ink, 2.7) +
        G.line(f, [l, 0], [r, 0], C.ink, 2.7) + G.label(f, [x, -1.35], name, C.ink, 17);
    };
    let body = diagram(-7.7, before, text.before) + diagram(7.7, after, text.after);
    if (immersed) {
      const x = 7.7;
      body += G.poly(f, [[x - s.w / 2, .5], [x + s.w / 2, .5], [x + s.w / 2, s.h + .5], [x - s.w / 2, s.h + .5]], orange, orange, .5);
      const e = x + s.r;
      body += G.line(f, [e - .35, before], [e + .78, before], orange, 1.8, '4 3');
      body += G.line(f, [e + .36, before], [e + .36, after], orange, 2.8);
      if (measures) body += G.label(f, [e, after], displayRounded(s.rise) + ' cm', orange, 17, [7, -17]);
    }
    if (measures) body += G.label(f, [0, 12.25], u.t('底面半徑 ', 'Base radius ') + n(s.r) + ' cm', teal, 16);
    return u.svg(body, ['相同比例的水位側視圖', 'Water levels in two same-scale elevations']);
  }

  const waterView = G.frame(280, 307, 18);
  const initialWaterLevel = 6;
  const vesselRim = 10;
  const usableHalfWidth = s => Math.sqrt(s.r ** 2 - (s.d / 2) ** 2) - s.w / 2;
  const insideVessel = s => s.bottom < vesselRim && Math.abs(s.x) <= usableHalfWidth(s) + 1e-8;

  function waterLevel(s) {
    const area = Math.PI * s.r ** 2;
    const footprint = s.w * s.d;
    const wetDepth = insideVessel(s) ?
      G.clamp((initialWaterLevel - s.bottom) * area / (area - footprint), 0, s.h) : 0;
    const displaced = footprint * wetDepth;
    return {wetDepth, displaced, rise: displaced / area};
  }

  function waterWorkspaceFigure(u, s, model) {
    const f = waterView;
    const {r, w, h, x, bottom} = s;
    const level = initialWaterLevel + model.rise;
    const [blockX, blockY] = f.point([x - w / 2, bottom + h]);
    const [handleX, handleY] = f.point([x, bottom + h / 2]);
    const blockLabel = u.escape(u.t('用滑鼠、觸控或方向鍵移動方塊', 'Move the block with a pointer or the arrow keys'));
    const width = w * f.scale, height = h * f.scale;
    const wetHeight = model.wetDepth * f.scale;
    const submerged = wetHeight > 0 ? `<rect x="${blockX}" y="${blockY + height - wetHeight}" width="${width}" height="${wetHeight}" fill="${blue}" fill-opacity=".18" pointer-events="none"/>` : '';
    const block = `<g data-lab-point="block" data-x="${handleX}" data-y="${handleY}" data-step="${f.scale / 2}" role="button" tabindex="0" aria-label="${blockLabel}">
      <rect x="${handleX - 32}" y="${Math.max(0, handleY - 32)}" width="64" height="${Math.min(64, 360 - Math.max(0, handleY - 32))}" fill="transparent"/>
      <rect x="${blockX}" y="${blockY}" width="${width}" height="${height}" fill="#f9d8af"/>${submerged}
      <rect x="${blockX}" y="${blockY}" width="${width}" height="${height}" fill="none" stroke="${orange}" stroke-width="2.5"/>
      <circle cx="${handleX}" cy="${handleY}" r="3" fill="${orange}" pointer-events="none"/></g>`;
    const water = G.poly(f, [[-r, 0], [r, 0], [r, level], [-r, level]], blue, blue, .22);
    const outline = G.line(f, [-r, vesselRim], [-r, 0], C.ink, 2.7) +
      G.line(f, [-r, 0], [r, 0], C.ink, 2.7) + G.line(f, [r, 0], [r, vesselRim], C.ink, 2.7);
    const baseline = G.line(f, [-r, initialWaterLevel], [r + .8, initialWaterLevel], C.muted, 1.8, '5 4') +
      G.label(f, [r + 1, initialWaterLevel], u.t('原水位', 'Initial level'), C.muted, 17, [0, 0], 'start');
    const current = model.rise > 0 ? G.line(f, [-r, level], [r, level], blue, 3) +
      G.label(f, [-r - .5, level], u.t('目前水位', 'Water level'), blue, 17, [0, -9], 'end') : '';
    return u.svg(`<g data-water-level="${level}" data-wet-depth="${model.wetDepth}">` +
      water + baseline + current + outline + block + '</g>',
      ['可拖動方塊與圓柱容器的水位側視圖', 'Draggable block and water level in a cylindrical vessel'], 560, 360, 'group');
  }

  const displaceVolume = {
    title: ['排水與水位', 'Displacement and water level'],
    initial: () => ({r: 4, w: 4, d: 4, h: 3, x: 8, bottom: 10.6}),
    act(s, key, raw) {
      if (!['r', 'w', 'd', 'h'].includes(key)) return s;
      const bounds = {r: [3, 6], w: [2, 4], d: [2, 4], h: [1, 4]};
      const [min, max] = bounds[key];
      const next = {...s, [key]: value(raw, min, max, .5)};
      if (next.bottom >= vesselRim) return {...next, bottom: Math.min(next.bottom, 16 - next.h)};
      const limit = usableHalfWidth(next);
      const x = insideVessel(s) ? G.clamp(next.x, -limit, limit) :
        Math.sign(next.x) * Math.max(Math.abs(next.x), next.r + next.w / 2 + .2);
      return {...next, x};
    },
    move(s, key, point) {
      if (key !== 'block') return s;
      let [x, centreY] = waterView.world(point);
      let bottom = G.clamp(centreY - s.h / 2, 0, 16 - s.h);
      x = G.clamp(x, -12, 13);
      const limit = usableHalfWidth(s);
      const outside = s.r + s.w / 2 + .2;
      if (bottom < vesselRim) {
        if (insideVessel(s)) x = G.clamp(x, -limit, limit);
        else if (s.bottom < vesselRim) x = Math.sign(s.x) * Math.max(Math.sign(s.x) * x, outside);
        else if (Math.abs(x) > limit && Math.abs(x) < outside) bottom = vesselRim;
      }
      return {...s, x, bottom};
    },
    render(s, u) {
      const model = waterLevel(s);
      const visible = u.visible('result');
      const prompt = caption(u, '把方塊移到容器開口上方，再向下拖。留意水位何時開始上升。', 'Move the block above the opening and drag it down. Watch when the water starts to rise.');
      const controls = u.range('r', radiusLabel, s.r, 3, 6, .5) + u.range('w', ['方塊長（cm）', 'Block length (cm)'], s.w, 2, 4, .5) +
        u.range('d', ['方塊闊（cm）', 'Block width (cm)'], s.d, 2, 4, .5) + u.range('h', ['方塊高（cm）', 'Block height (cm)'], s.h, 1, 4, .5);
      const displaced = '<i>V</i>';
      const displayDepth = rounded(model.wetDepth), displayVolume = rounded(model.displaced);
      const sign = displayDepth === model.wetDepth && displayVolume === model.displaced ? '=' : '≈';
      const result = visible ? caption(u, '方塊在水面以下的部分排開水。', 'The part of the block below the water displaces water.') +
        answerLine(u, `${displaced} ${sign} ${n(s.w)} × ${n(s.d)} × ${n(displayDepth)} ${sign} ${n(displayVolume)} cm³`) +
        answerLine(u, `Δ${heightMath} = ${M.fraction(displaced, 'π × ' + n(s.r) + '<sup>2</sup>')} ≈ ${n(rounded(model.rise))} cm`) : '';
      return G.workspace(waterWorkspaceFigure(u, s, model), prompt + controls +
        actions(u, u.reveal('result', ['揭示排水量和水位升幅', 'Reveal displaced volume and rise'], ['隱藏排水量和水位升幅', 'Hide displaced volume and rise'])) + result);
    }
  };

  function netGeometry(r, h) {
    return {r, h, width: tau * r,
      rectangle: [[-Math.PI * r, -h / 2], [Math.PI * r, -h / 2], [Math.PI * r, h / 2], [-Math.PI * r, h / 2]],
      bases: [[0, h / 2 + r], [0, -h / 2 - r]]};
  }

  function netFigure(u, {r, rectangle, bases}) {
    const f = G.frame(320, 180, 8);
    const body = G.poly(f, rectangle, blue, blue, .27) +
      bases.map(base => circle(f, base, r, teal, teal, .23)).join('');
    return u.svg(body, ['圓柱展開的長方形和兩個圓', 'The rectangle and two circles in the cylinder net']);
  }

  function unrolledRim(u, r, progress, measure) {
    const f = G.frame(320, 272, 14);
    const remaining = 1 - progress / 100;
    const halfLength = Math.PI * r;
    let body;
    if (remaining === 0) {
      body = G.line(f, [-halfLength, 0], [halfLength, 0], teal, 4);
      body += G.point(f, [-halfLength, 0], orange) + G.point(f, [halfLength, 0], orange);
    } else {
      const bendRadius = r / remaining;
      const halfTurn = 180 * remaining;
      const pivot = [0, bendRadius];
      body = G.arc(f, pivot, 270 - halfTurn, 2 * halfTurn, bendRadius, teal, 4);
      body += G.point(f, G.at(pivot, 270 - halfTurn, bendRadius), orange) + G.point(f, G.at(pivot, 270 + halfTurn, bendRadius), orange);
    }
    if (measure) body += G.label(f, [0, -2.3], '2π × ' + n(r) + ' cm', teal, 21);
    return u.svg(body, ['保持弧長的圓周展開', 'A circumference unrolled while preserving length']);
  }

  function developingCylinderFigure(u, s, mesh, measure) {
    const {r, h, camera, parts} = s;
    const width = 520, height = 390, scale = 9.8;
    const dimensions = [];
    if (measure) {
      const tangent = (1 - mesh.progress) * Math.PI;
      const a = mesh.lower.at(-1);
      dimensions.push(
        {a, b: mesh.upper.at(-1), text: 'h = ' + n(h) + ' cm', color: orange, dx: 19,
          rightAngleTo: [a[0] - r * Math.cos(tangent), a[1], a[2] - r * Math.sin(tangent)]},
        {a: mesh.discPoint(1, 0, r), b: mesh.discPoint(1, r, r), text: 'r = ' + n(r) + ' cm', color: teal}
      );
      if (mesh.progress === 1) dimensions.push(
        {a: mesh.lower[0], b: mesh.lower.at(-1), text: '2πr = ' + mathPi(2 * r) + ' cm', color: blue, dy: 20});
    }
    const displayMesh = parts === 'whole' ? mesh : {...mesh,
      faces: mesh.faces.map(face => {
        const focus = parts === 'curve' ? face.role === 'lateral' : face.role !== 'lateral';
        return {...face, opacity: focus ? 1 : .22};
      })};
    const body = root.AreaVolumeSolids.draw([{mesh: displayMesh}], {width, height, scale, camera, dimensions});
    const art = `<g data-cylinder-net-progress="${s.unfold}">${body}</g>`;
    const label = ['可旋轉及逐步展開的圓柱', 'Cylinder with a rotatable, continuously developing net'];
    return u.orbitSvg ? u.orbitSvg(art, label, width, height) : u.svg(art, label, width, height);
  }

  const cylinderNet = {
    title: ['曲面與展開圖', 'Curved surface and net'],
    animation: {key: 'unfold'},
    initial: () => ({...cylinderInitial(), layout: 'solid', parts: 'whole', unfold: 0, unroll: 0}),
    act(s, key, raw) {
      if (key === 'layout' && ['solid', 'rim'].includes(raw)) return {...s, layout: raw};
      if (key === 'parts' && ['whole', 'curve', 'bases'].includes(raw)) return {...s, parts: raw};
      if (key === 'unfold') return {...s, unfold: value(raw, 0, 100)};
      if (key === 'unroll') return {...s, unroll: value(raw, 0, 100)};
      return cylinderChange(s, key, raw);
    },
    orbit: solidOrbit,
    render(s, u) {
      const measure = u.visible('measure');
      const result = u.visible('area');
      const mesh = root.AreaVolumeSolids.developCylinder(s.r, s.h, s.unfold / 100);
      const rim = s.layout === 'rim';
      const diagram = rim ? unrolledRim(u, s.r, s.unroll, measure) : developingCylinderFigure(u, s, mesh, measure);
      const mode = actions(u, u.button('layout', ['立體展開', 'Develop the cylinder'], 'solid', !rim),
        u.button('layout', ['只展開圓周', 'Unroll the rim only'], 'rim', rim));
      const progress = rim ? u.range('unroll', ['圓周展開程度（%）', 'Rim unrolled (%)'], s.unroll, 0, 100) :
        u.range('unfold', ['立體展開程度（%）', 'Cylinder unfolded (%)'], s.unfold, 0, 100) +
        (u.animate ? actions(u, u.animate()) : '');
      const views = rim ? '' : cameraButtons(u) + (s.unfold > 0 ? u.select('parts', ['聚焦部分', 'Focus on'], s.parts, [
        ['whole', ['全部表面', 'All surfaces']], ['curve', ['側面', 'Lateral surface']], ['bases', ['兩個圓形底面', 'Two circular bases']]]) : '');
      const prompt = caption(u, '預測打開曲面後兩個方向的長度。只改半徑，哪一個方向會變？',
        'Predict both dimensions of the unwrapped surface. Which changes when you adjust only the radius?');
      const instructions = rim ? '' : caption(u, '用滑桿逐步展開或捲回，拖動圖形可旋轉。', 'Use the slider to unfold or roll up the cylinder. Drag the figure to rotate it.');
      const reveal = actions(u, u.reveal('measure', ['揭示尺寸', 'Reveal dimensions'], ['隱藏尺寸', 'Hide dimensions']),
        u.reveal('area', ['揭示曲面與總表面面積', 'Reveal curved and total surface areas'], ['隱藏面積', 'Hide areas']));
      const results = result ? answerLine(u, `2π${radiusMath}${heightMath} = ${mathPi(mesh.lateralArea / Math.PI)} cm²`) +
        answerLine(u, `2π${radiusMath}${heightMath} + 2π${radiusMath}<sup>2</sup> = ${mathPi(mesh.area / Math.PI)} cm²`) : '';
      return G.workspace(instructions + diagram, mode + progress + prompt + cylinderControls(s, u) + reveal + views + results);
    }
  };

  function joinedFigure(u, r, h, smallR, smallH, {camera, caps = false, draggable = false} = {}) {
    const A = root.AreaVolumeSolids;
    const main = A.cylinder(r, h);
    const little = A.cylinder(smallR, smallH);
    const shift = (h + smallH) / 2;
    const dimensions = [];
    if (caps) {
      dimensions.push(
        {a: [r, -h / 2, 0], b: [r, h / 2, 0], rightAngleTo: [0, -h / 2, 0], text: n(h) + ' cm', color: orange, dx: 30},
        {a: [0, h / 2, 0], b: [r, h / 2, 0], text: n(r) + ' cm', color: teal, dx: 13, dy: -10},
        {a: [0, shift + smallH / 2, 0], b: [smallR, shift + smallH / 2, 0], text: n(smallR) + ' cm', color: teal, dx: 7, dy: -20},
        {a: [smallR, h / 2, 0], b: [smallR, h / 2 + smallH, 0], rightAngleTo: [0, h / 2, 0],
          text: n(smallH) + ' cm', color: orange, dx: 29, dy: 3});
    }
    const art = A.draw([{mesh: main}, {mesh: little, offset: [0, shift, 0]}], {camera, scale: 15, dimensions});
    const label = ['連接的兩個同軸直圓柱', 'Two joined coaxial right cylinders'];
    return draggable && u.orbitSvg ? u.orbitSvg(art, label) : u.svg(art, label);
  }

  const cylinderContact = {
    title: ['接合面與外露表面', 'Contact and exposed surfaces'],
    initial: () => ({...cylinderInitial(), r: 5, h: 7, smallR: 2, smallH: 3}),
    act(s, key, raw) {
      if (key === 'r') {
        const r = value(raw, 3, 6, .5);
        return {...s, r, smallR: Math.min(s.smallR, r - .5)};
      }
      if (key === 'smallR') return {...s, smallR: value(raw, 1, s.r - .5, .5)};
      if (key === 'h') return {...s, h: value(raw, 3, 9, .5)};
      if (key === 'smallH') return {...s, smallH: value(raw, 1, 5, .5)};
      return cameraAction(s, key, raw);
    },
    orbit: solidOrbit,
    render(s, u) {
      const {r, h, smallR, smallH, camera} = s;
      const reveal = u.visible('result');
      const picture = joinedFigure(u, r, h, smallR, smallH, {camera, caps: reveal, draggable: true});
      const f = G.frame(320, 180, 18);
      const diagram = circle(f, center, r, teal, teal, .2) + circle(f, center, smallR, orange, orange, .42);
      const layers = u.visible('contact') ? u.svg(diagram, ['有色內圓是接觸區域', 'The inner disk is the contact region']) : '';
      const prompt = caption(u, '若兩個圓柱緊貼，哪部分從外面看不見？較小頂面露出的圓，和大圓被蓋住的部分如何比較？',
        'When the cylinders are joined, which surfaces are hidden from outside? How does the exposed smaller top compare with the covered part of the large circle?');
      const parameters = u.range('r', ['大圓柱半徑（cm）', 'Large cylinder radius (cm)'], r, 3, 6, .5) +
        u.range('h', ['大圓柱高（cm）', 'Large cylinder height (cm)'], h, 3, 9, .5) +
        u.range('smallR', ['小圓柱半徑（cm）', 'Small cylinder radius (cm)'], smallR, 1, r - .5, .5) +
        u.range('smallH', ['小圓柱高（cm）', 'Small cylinder height (cm)'], smallH, 1, 5, .5);
      const count = root.AreaVolumeSolids.cylinder(r, h).area + root.AreaVolumeSolids.cylinder(smallR, smallH).lateralArea;
      const answer = reveal ? caption(u, '從兩個完整圓柱的總表面面積扣除兩個接觸圓。', 'Subtract both contact disks from the surface areas of the two separate cylinders.') +
        answerLine(u, `2π × ${n(r)} × ${n(h)} + 2π × ${n(smallR)} × ${n(smallH)} + 2π × ${n(r)}<sup>2</sup> = ${mathPi(count / Math.PI)} cm²`) : '';
      return G.workspace(picture + layers, prompt + parameters + cameraButtons(u) +
        actions(u, u.reveal('contact', ['顯示接觸區域俯視圖', 'Show contact region from above'], ['隱藏俯視圖', 'Hide top view']),
          u.reveal('result', ['揭示外露總面積', 'Reveal exposed surface area'], ['隱藏結果', 'Hide result'])) + answer);
    }
  };

  function quantitative(kind, data, rawAnswer, prompt, figure, solution, hint, approximate = false) {
    const answer = approximate ? rounded(rawAnswer) : rawAnswer;
    return {kind, data, answer, prompt, figure, solution, hint, feedback: hint,
      grade: input => G.gradeNumber(input, answer)};
  }

  function selected(random, kind, data, prompt, figure, options, correct, solution, hint) {
    const start = G.integer(random, 0, options.length - 1);
    const rotated = options.slice(start).concat(options.slice(0, start));
    const answer = (correct - start + options.length) % options.length;
    return {kind, data, answer, prompt, figure, options: rotated, solution, hint, feedback: hint,
      grade: input => Array.isArray(input) ? input.every((label, i) => label === rotated[answer][i]) && input.length === 2 :
        input !== '' && Number(input) === answer};
  }

  const sectorQuestionFigure = (model, options) => u => sectorDrawing(u, model, options);
  const circleAngles = [30, 45, 60, 75, 90, 105, 120, 135, 150, 165, 195, 210, 225, 240, 270, 315, 330];
  const sectorGiven = random => ({r: G.integer(random, 3, 10), angle: pick(random, circleAngles)});
  const calcArc = ['弧長佔圓周的比例等於圓心角佔一周的比例。', 'The fraction of the circumference is the central angle divided by a full turn.'];
  const calcSector = ['把圓面積乘以圓心角佔一周的比例。', 'Multiply the circle area by the fraction of a full turn at the centre.'];
  const calcVolume = ['先求圓形底面積，再乘以垂直柱高。', 'Find the area of the circular base and multiply by the perpendicular height.'];
  const calcCurve = ['曲面展開為長方形，長是底面圓周，闊是柱高。', 'The curved surface unwraps to a rectangle with the base circumference and the cylinder height as its dimensions.'];
  const calcSurface = ['把曲面和兩個圓形底面的面積相加。', 'Add the curved surface area and the areas of both circular bases.'];

  function generateArc(random, level) {
    const data = sectorGiven(random);
    const s = sectorModel(data.r, data.angle);
    const {r, angle} = data;
    const variant = G.integer(random, 0, 1);
    const diagram = sectorQuestionFigure(s, {radius: true, angleMark: true});
    const arcPerimeter = ['扇形周界包括弧和兩條半徑。', 'The sector perimeter includes the arc and both radii.'];
    if (level === 0 && !variant) {
      const major = angle > 180;
      return selected(random, 'arc-kind', data, ['有色弧是優弧還是劣弧？', 'Is the coloured arc major or minor?'], diagram,
        [['優弧', 'Major arc'], ['劣弧', 'Minor arc']], major ? 0 : 1,
        major ? ['圖示弧對着大於 180° 的圓心角。', 'The shown arc subtends a central angle greater than 180°.'] :
          ['圖示弧對着小於 180° 的圓心角。', 'The shown arc subtends a central angle less than 180°.'],
        ['把圖示圓心角和 180° 比較。', 'Compare the shown angle with 180°.']);
    }
    if (level === 0) return quantitative('arc-circumference', data, 2 * r,
      [`圓的半徑是 ${r} cm。圓周是 kπ cm，求 k。`, `The radius is ${r} cm. The circumference is kπ cm. Find k.`],
      u => u.svg(circle(sectorView, center, r) + G.line(sectorView, center, [r, 0]) + G.label(sectorView, [r / 2, 0], `${r} cm`, C.ink, 18, [0, 15]), ['標有半徑的圓', 'Circle with radius marked']),
      [`圓周是 2π × ${r} = ${2 * r}π cm。`, `The circumference is 2π × ${r} = ${2 * r}π cm.`],
      ['用兩倍半徑得出直徑。', 'Double the radius to get the diameter.']);
    if (level === 1 && !variant) return quantitative('arc-length', data, s.arc,
      ['求有色弧的長度（cm，取三位有效數字）。', 'Find the length of the coloured arc (cm, 3 significant figures).'], diagram,
      [`把 ${angle}° 佔 360° 的比例乘以 2π × ${r}，得 ${displayRounded(s.arc)} cm。`, `Multiply the fraction of a turn at ${angle}° by 2π × ${r} to get ${displayRounded(s.arc)} cm.`], calcArc, true);
    if (level === 1) return quantitative('arc-sector-perimeter', data, s.perimeter,
      ['求以有色弧為邊界的扇形周界（cm，取三位有效數字）。', 'Find the perimeter of the sector bounded by the coloured arc (cm, 3 significant figures).'], diagram,
      [`弧長約 ${displayRounded(s.arc)} cm，加上兩條半徑，得 ${displayRounded(s.perimeter)} cm。`, `The arc is about ${displayRounded(s.arc)} cm. Include both radii to get ${displayRounded(s.perimeter)} cm.`], arcPerimeter, true);
    if (random() < 1 / 3) {
      const baseAngle = G.integer(random, 4, 12) * 5;
      const reflex = random() < .5;
      const minor = 180 - 2 * baseAngle;
      const chosen = reflex ? 360 - minor : minor;
      const perimeter = sectorModel(r, chosen).perimeter;
      return quantitative('arc-perimeter-isosceles', {r, baseAngle, angle: chosen, reflex}, perimeter,
        ['弧和兩條半徑圍成有色扇形。求它的周界（cm，取三位有效數字）。', 'The coloured sector is bounded by an arc and two radii. Find the perimeter (cm, 3 significant figures).'],
        sectorQuestionFigure(sectorModel(r, chosen), {mode: 'area', radius: true, baseAngle}),
        [`兩條半徑相等，三角形的頂角是 ${minor}°。有色扇形的圓心角是 ${chosen}°，把所得弧長加兩條半徑，得 ${displayRounded(perimeter)} cm。`,
         `The equal radii make an isosceles triangle with a vertex angle of ${minor}°. The shaded angle is ${chosen}°. Add both radii to its arc to get ${displayRounded(perimeter)} cm.`],
        ['先用兩條相等的半徑及三角形內角和找出圓心角，再查有色弧屬優弧還是劣弧。', 'Use the equal radii and the angle sum of the triangle, then check whether the shaded arc is major or minor.'], true);
    }
    const givenArc = Number(s.arc.toPrecision(5));
    if (!variant) return quantitative('arc-reverse-angle', {...data, givenArc}, angle,
      [`圖中半徑是 ${r} cm，有色弧長是 ${n(givenArc)} cm（近似值）。求圓心角至最接近的整數。`, `The radius is ${r} cm and the coloured arc is approximately ${n(givenArc)} cm long. Find the central angle to the nearest degree.`],
      sectorQuestionFigure(s, {radius: true}),
      [`以弧長除以圓周 2π × ${r}，再乘 360°，最接近 ${angle}°。`, `Divide the arc length by 2π × ${r}, then multiply by 360°. The closest degree is ${angle}°.`], calcArc);
    return quantitative('arc-reverse-radius', data, r,
      [`扇形周界約 ${displayRounded(s.perimeter)} cm。求半徑至最接近的整數（cm）。`, `The sector perimeter is about ${displayRounded(s.perimeter)} cm. Find the radius to the nearest centimetre.`],
      sectorQuestionFigure(s, {angleMark: true}),
      [`以周界除以 2 加上「${angle}° 佔一周比例 × 2π」所得的總倍數，得約 ${r} cm。`, `Divide the perimeter by the sum of 2 and the ${angle}° fraction of 2π. This gives about ${r} cm.`], arcPerimeter);
  }

  function generateSector(random, level) {
    const data = sectorGiven(random);
    const {r, angle} = data;
    const s = sectorModel(r, angle);
    const figure = sectorQuestionFigure(s, {mode: 'area', radius: true, angleMark: true});
    if (level === 0) return selected(random, 'sector-scale', data,
      ['有色面積佔全圓面積的一半以上還是一半以下？',
       'Is the coloured area greater or less than half the area of the whole disk?'], figure,
      [['一半以上', 'Greater than half'], ['一半以下', 'Less than half']], angle > 180 ? 0 : 1,
      [`同一個圓中，${angle}° 所對的面積和 180° 所對的半圓面積按同一比例比較。`,
       `In the same circle, compare the fraction of a turn at ${angle}° with a half turn at 180°.`],
      ['把圓心角與 180° 比較。', 'Compare the central angle with 180°.']);
    if (level === 1) return quantitative('sector-area', data, s.sectorArea,
      ['求有色扇形面積（cm²，取三位有效數字）。', 'Find the area of the coloured sector (cm², 3 significant figures).'], figure,
      [`以 ${angle}° 佔一周的比例乘以 π × ${r}²，得 ${displayRounded(s.sectorArea)} cm²。`, `Multiply π × ${r}² by the fraction of a turn at ${angle}° to get ${displayRounded(s.sectorArea)} cm².`], calcSector, true);
    if (random() < .5) return quantitative('sector-reverse-radius', data, r,
      [`有色扇形面積約 ${displayRounded(s.sectorArea)} cm²。求半徑至最接近的整數（cm）。`, `The coloured sector has area about ${displayRounded(s.sectorArea)} cm². Find the radius to the nearest centimetre.`],
      sectorQuestionFigure(s, {mode: 'area', angleMark: true}),
      [`用扇形面積除以 ${angle}° 佔一周的比例，得全圓面積。將結果除以 π，再開平方，得約 ${r} cm。`, `Divide the sector area by the fraction of a turn at ${angle}° to get the circle area. Divide by π and take the square root, about ${r} cm.`], calcSector);
    const inner = G.integer(random, 1, r - 1);
    const byArc = random() < .5;
    const ringAngle = byArc ? pick(random, [45, 90, 135, 225, 270, 315]) : angle;
    const ring = sectorModel(r, ringAngle, inner);
    const outerArc = mathPi(ring.arc / Math.PI);
    return quantitative(byArc ? 'sector-annular-from-arc' : 'sector-annular', {r, angle: ringAngle, inner}, ring.ringArea,
      byArc ? [`外弧長是 ${outerArc} cm。求有色區域面積（cm²，取三位有效數字）。`, `The outer arc is ${outerArc} cm long. Find the coloured area (cm², 3 significant figures).`] :
        ['求有色區域面積（cm²，取三位有效數字）。', 'Find the area of the coloured region (cm², 3 significant figures).'],
      sectorQuestionFigure(ring, {mode: 'area', radius: true, angleMark: !byArc, outerArc: byArc}),
      [`${byArc ? `外弧長 ÷ 外圓周 × 360° = ${outerArc} ÷ ${2 * r}π × 360° = ${ringAngle}°。` : `圖中兩個扇形共用圓心角 ${ringAngle}°。`}大扇形面積減去小扇形面積：（${ringAngle} ÷ 360）× π × ${r}² −（${ringAngle} ÷ 360）× π × ${inner}²，得 ${displayRounded(ring.ringArea)} cm²。`,
        `${byArc ? `Outer arc length ÷ outer circumference × 360° = ${outerArc} ÷ ${2 * r}π × 360° = ${ringAngle}°.` : `Both sectors share the given angle of ${ringAngle}°.`} Subtract the inner sector area from the outer sector area: (${ringAngle} ÷ 360) × π × ${r}² − (${ringAngle} ÷ 360) × π × ${inner}². This gives ${displayRounded(ring.ringArea)} cm².`],
      byArc ? ['先比較外弧長和整個外圓周。', 'Start by comparing the outer arc length with the full outer circumference.'] :
        ['內外扇形使用相同圓心角。', 'Both sectors have the same central angle.'], true);
  }

  function generateStructure(random, level) {
    const r = G.integer(random, 3, 6);
    const h = G.integer(random, 5, 10);
    const shear = pick(random, [-3, -2, 0, 2, 3]);
    const camera = {yaw: random() * 2 * Math.PI, pitch: -(0.36 + random() * .54), zoom: 1};
    const data = {r, h, shear, camera};
    const figure = u => cylinderFigure(u, r, h, {camera, shear, radius: false, height: false});
    const parallel = ['找兩個大小相同而互相平行的圓形平面。', 'Look for two circular planes of the same size that are parallel.'];
    if (level === 0) return selected(random, 'cylinder-base-count', data,
      ['這個圓柱有幾個圓形底面？', 'How many circular bases does this cylinder have?'], figure,
      [['1 個', '1'], ['2 個', '2'], ['3 個', '3']], 1, parallel, parallel);
    if (level === 1) return selected(random, 'cylinder-section', data,
      ['若切面平行於底面，截面的真實形狀是甚麼？', 'What is the true shape of a cross-section parallel to the bases?'],
      u => cylinderFigure(u, r, h, {camera, shear, radius: false, height: false, slice: .2 + r / 10}),
      [['圓形', 'Circle'], ['橢圓形', 'Ellipse'], ['長方形', 'Rectangle']], 0,
      ['切面和底面平行，截出的是與底面全等的圓。', 'A parallel section is a circle congruent to the bases.'],
      ['想像正對切面觀看，並比較它和底面的關係。', 'Imagine viewing the section face-on, and compare it with the bases.']);
    const topR = pick(random, [0, r - 1, r + 1]);
    const swap = random() < .5;
    const comparison = u => {
      const A = root.AreaVolumeSolids;
      const meshes = [A.cylinder(r, h, shear), A.cone(r, h, topR)];
      if (swap) meshes.reverse();
      const figures = meshes.map((mesh, i) => {
        const rendered = A.draw([{mesh}], {camera, scale: 15, width: 320, height: 295});
        return rendered + G.label(G.frame(160, 273), center, i ? 'B' : 'A');
      });
      return u.svg(figures[0] + '<g transform="translate(320 0)">' + figures[1] + '</g>', ['A 和 B 兩個立體', 'Two solids, A and B'], 640, 295);
    };
    return selected(random, 'cylinder-counterexample', {...data, topR, swap},
      ['哪一個立體符合圓柱的定義？', 'Which solid satisfies the definition of a circular cylinder?'], comparison,
      [['A', 'A'], ['B', 'B']], swap ? 1 : 0,
      ['符合條件的立體有兩個大小相同、互相平行的圓形底面，以曲面相連。', 'The qualifying solid has two identical parallel circular bases joined by a curved surface.'], parallel);
  }

  function generateVolume(random, level) {
    const A = root.AreaVolumeSolids;
    const r = G.integer(random, 3, 6), h = G.integer(random, 4, 11);
    const data = {r, h};
    const mesh = A.cylinder(r, h);
    const figure = u => cylinderFigure(u, r, h);
    if (level === 0) return quantitative('volume-coefficient', data, r * r * h,
      ['體積是 kπ cm³。求 k。', 'The volume is kπ cm³. Find k.'], figure,
      [`底面積 ${r * r}π cm² 乘以 ${h} cm，得 ${r * r * h}π cm³。`, `Multiply base area ${r * r}π cm² by ${h} cm to get ${r * r * h}π cm³.`], calcVolume);
    if (level === 1) return quantitative('volume-reverse-radius', data, r,
      [`圓柱體積是 ${mathPi(mesh.volume / Math.PI)} cm³。求半徑（cm）。`, `The volume is ${mathPi(mesh.volume / Math.PI)} cm³. Find the radius (cm).`],
      u => cylinderFigure(u, r, h, {radius: false}),
      [`將體積除以 ${h} cm 得 ${r * r}π cm²，再除以 π 及開平方，得 ${r} cm。`, `Divide volume by ${h} cm to get ${r * r}π cm², then divide by π and take a square root to get ${r} cm.`], calcVolume);
    if (random() < .5) {
      const inner = G.integer(random, 1, r - 1);
      const raw = mesh.volume - A.cylinder(inner, h).volume;
      return quantitative('volume-hollow', {...data, inner}, raw,
        ['求空心圓柱的物料體積（cm³，取三位有效數字）。', 'Find the volume of material in the hollow cylinder (cm³, 3 significant figures).'],
        u => annularFigure(u, r, inner, h),
        [`外圓柱體積減去孔洞的體積，得 ${displayRounded(raw)} cm³。`, `Subtract the hole volume from the whole cylinder volume to get ${displayRounded(raw)} cm³.`],
        ['先求外圓柱及空心部分的體積，兩者柱高相同。', 'Find the two cylinder volumes using the same height.'], true);
    }
    const [w, d, b] = [G.integer(random, 2, 4), G.integer(random, 2, 4), G.integer(random, 1, 4)];
    const model = displacementModel(r, w, d, b);
    return quantitative('volume-displacement', {r, w, d, b}, model.rise,
      [`把 ${w} cm × ${d} cm × ${b} cm 的長方體完全浸入底半徑為 ${r} cm 的圓柱容器，沒有溢水。求水位升幅（cm，取三位有效數字）。`,
       `A ${w} cm × ${d} cm × ${b} cm block is fully submerged in a circular cylinder of base radius ${r} cm without overflow. Find the rise (cm, 3 significant figures).`],
      u => displacementFigure(u, model, true, false),
      [`水位上升部分的體積等於長方體的 ${model.block} cm³。除以底面積 ${r * r}π cm²，升幅約 ${displayRounded(model.rise)} cm。`,
       `The raised band of water has the block's volume, ${model.block} cm³. Divide it by the base area, ${r * r}π cm², to get about ${displayRounded(model.rise)} cm.`],
      ['用排開的水體積除以容器的底面積。', 'Divide the displaced water volume by the vessel’s base area.'], true);
  }

  function coatingFigure(u, innerR, insideH, thickness, widthShown) {
    const outerR = innerR + thickness;
    const f = G.frame(320, 306, 17);
    const shell = [[-outerR, insideH + thickness], [-outerR, 0], [outerR, 0], [outerR, insideH + thickness],
      [innerR, insideH + thickness], [innerR, thickness], [-innerR, thickness], [-innerR, insideH + thickness]];
    const liner = G.line(f, [-innerR, insideH + thickness], [-innerR, thickness], teal, 3.8) +
      G.line(f, [-innerR, thickness], [innerR, thickness], teal, 3.8) +
      G.line(f, [innerR, thickness], [innerR, insideH + thickness], teal, 3.8);
    const width = widthShown ? G.line(f, [0, thickness], [innerR, thickness], blue, 2.5) +
      G.label(f, [innerR / 2, thickness], `${innerR} cm`, blue, 17, [0, -14]) : '';
    return u.svg(G.poly(f, shell, C.ink, C.thin, .45) + liner + width +
      G.label(f, [outerR, (insideH + thickness) / 2], n(insideH + thickness) + ' cm', orange, 18, [45, 0]) +
      G.label(f, [0, -1.25], u.t('厚度 ', 'Thickness ') + n(thickness) + ' cm', C.ink, 17),
    ['圓柱容器的剖面，露出的內側與底部有塗層', 'Cross-section of the cylindrical container with the inside wall and floor coated']);
  }

  function generateSurface(random, level) {
    const A = root.AreaVolumeSolids;
    const r = G.integer(random, 3, 6), h = G.integer(random, 4, 9);
    const mesh = A.cylinder(r, h);
    const data = {r, h};
    const figure = u => cylinderFigure(u, r, h);
    const variant = G.integer(random, 0, 1);
    if (level === 0 && !variant) return selected(random, 'surface-net-width', data,
      [`底半徑為 ${r} cm 的直圓柱曲面展開成長方形。其中與圓形底面相接的一邊有多長？`, `A right cylinder of base radius ${r} cm unwraps to a rectangle. How long is the edge that joined the circular base?`],
      u => netFigure(u, netGeometry(r, h)), [[`${r}π cm`, `${r}π cm`], [`${2 * r}π cm`, `${2 * r}π cm`], [`${2 * r} cm`, `${2 * r} cm`]], 1,
      [`那一邊原本繞底面一周，長 ${2 * r}π cm。`, `That side wrapped once around the base, so its length is ${2 * r}π cm.`], calcCurve);
    if (level === 0) return quantitative('surface-lateral', data, 2 * r * h,
      ['曲面面積是 kπ cm²。求 k。', 'The curved surface area is kπ cm². Find k.'], figure,
      [`長方形的兩個尺寸為 ${2 * r}π cm 和 ${h} cm，曲面面積 ${2 * r * h}π cm²。`, `The rectangle measures ${2 * r}π cm by ${h} cm, giving ${2 * r * h}π cm².`], calcCurve);
    if (level === 1 && !variant) return quantitative('surface-total', data, 2 * r * (r + h),
      ['總表面面積是 kπ cm²。求 k。', 'The total surface area is kπ cm². Find k.'], figure,
      [`曲面面積 ${2 * r * h}π cm²，加上兩個各 ${r * r}π cm² 的底面。`, `Add ${2 * r * h}π cm² for the side and ${r * r}π cm² for each base.`], calcSurface);
    if (level === 1) return quantitative('surface-reverse-height', data, h,
      [`曲面面積是 ${mathPi(mesh.lateralArea / Math.PI)} cm²。求柱高（cm）。`, `The curved surface area is ${mathPi(mesh.lateralArea / Math.PI)} cm². Find the cylinder height (cm).`],
      u => cylinderFigure(u, r, h, {height: false}),
      [`曲面面積除以底面圓周 ${2 * r}π cm，得 ${h} cm。`, `Divide the curved surface area by the base circumference, ${2 * r}π cm, to get ${h} cm.`], calcCurve);
    if (!variant) {
      const smallR = G.integer(random, 1, r - 1), smallH = G.integer(random, 2, 5);
      const raw = mesh.area + A.cylinder(smallR, smallH).lateralArea;
      return quantitative('surface-joined', {...data, smallR, smallH}, raw,
        [`兩個直圓柱沿共同中心貼合，大圓柱半徑 ${r} cm、高 ${h} cm，小圓柱半徑 ${smallR} cm、高 ${smallH} cm。求外露總表面面積（cm²，取三位有效數字）。`,
         `Two right cylinders are joined concentrically. The larger one has radius ${r} cm and height ${h} cm, and the smaller one has radius ${smallR} cm and height ${smallH} cm. Find the exposed surface area (cm², 3 significant figures).`],
        u => joinedFigure(u, r, h, smallR, smallH),
        [`兩個圓柱的曲面加上兩個大底面的面積，得 ${displayRounded(raw)} cm²。小圓柱頂面的面積等於大圓柱被遮蓋的面積。`,
         `Add both curved surfaces and two large disks to get ${displayRounded(raw)} cm². The smaller exposed top has the same area as the covered part of the large disk.`],
        ['兩個接觸圓均在立體內部。', 'Both contact disks are internal.'], true);
    }
    const t = 1, cost = pick(random, [.05, .1, .2, .25]);
    const capacity = r * r * h;
    const coating = A.cylinder(r, h).lateralArea + A.cylinder(r, h).baseArea;
    return quantitative('surface-coating', {...data, t, cost}, Math.round(coating * cost),
      [`開口容器內部容積是 ${capacity}π cm³，外高 ${h + t} cm，側壁及底厚 ${t} cm。塗內壁及內底每 cm² 收 $${cost}。求總價至最接近的整數。`,
       `An open container has capacity ${capacity}π cm³, outer height ${h + t} cm and uniform thickness ${t} cm. Coating the inside wall and floor costs $${cost} per cm². Find the cost to the nearest dollar.`],
      u => coatingFigure(u, r, h, t, false),
      [`內高 ${h} cm。由容積求得內半徑 ${r} cm。把內曲面及一個內底的面積相加，再乘以單價，約 $${Math.round(coating * cost)}。`,
       `The inner height is ${h} cm and the capacity gives an inner radius of ${r} cm. Add the inside curved area and one disk, then multiply by the rate to get about $${Math.round(coating * cost)}.`],
      ['開口不用塗；先用容積求內半徑。', 'The opening is uncoated. Use the capacity to get the inner radius first.']);
  }

  const chapter = {
    chapter: 13,
    title: ['面積與體積（二）', 'Areas and Volumes (II)'],
    sections: [
      {path: '13.1-arc-lengths', title: ['弧長', 'Arc Lengths'], modules: [sectorModule('arc')], generate: generateArc},
      {path: '13.2-areas-of-sectors', title: ['扇形面積', 'Areas of Sectors'], modules: [sectorModule('area'), sectorModule('ring'), diskArea], generate: generateSector},
      {path: '13.3-circular-cylinders', title: ['圓柱', 'Circular Cylinders'], modules: [cylinderStructure], generate: generateStructure},
      {path: '13.4-volumes-of-circular-cylinders', title: ['圓柱體積', 'Volumes of Circular Cylinders'], modules: [cylinderVolume, hollowVolume, displaceVolume], generate: generateVolume},
      {path: '13.5-total-surface-areas-of-right-circular-cylinders', title: ['直圓柱總表面面積', 'Total Surface Areas of Right Circular Cylinders'], modules: [cylinderNet, cylinderContact], generate: generateSurface}
    ],
    models: {circlePieces, diskArcMeasure, sectorModel, displacementModel, netGeometry}
  };
  root.AreaVolumeLabs ||= {};
  root.AreaVolumeLabs.s2 = chapter;
  if (typeof module !== 'undefined' && module.exports) module.exports = chapter;
})(globalThis);
