(function (root) {
  'use strict';

  const G = root.S1Planar, M = root.MathRenderer;
  const view = G.frame(36, 218, 21), width = 367, height = 254;
  const B = [0, 0], C = [12, 0];
  const blue = '#346bb0', teal = '#08786e', purple = '#70459d', ink = G.colors.ink;
  const initial = () => ({mode: 'split', tick: 20, x: 3, y: 8, task: false, saved: {split: null, parallel: null}, checked: false});
  const comparison = {split: ['分割底邊', 'Split the base'], parallel: ['平行截線', 'Parallel cut']};
  const vertices = {split: 'ABD', parallel: 'AEF'};
  const mark = {split: ['BD', 'BC'], parallel: ['AE', 'AB']};
  const caption = s => '<p class="lab-caption">' + s + '</p>';
  function reduce(a, b) {
    let x = Math.abs(a), y = b;
    while (y) [x, y] = [y, x % y];
    return [a / x, b / x];
  }
  const frac = pair => pair[1] === 1 ? String(pair[0]) : M.fraction(...pair);
  const plain = pair => pair[1] === 1 ? String(pair[0]) : pair.join('/');
  const ratioOf = (mode, tick) => mode === 'split' ? reduce(tick, 60) : reduce(tick * tick, 3600);
  const curved = v => Math.round(v * 2) / 2;

  function geometry(state) {
    const {x, y, mode, tick} = state, t = tick / 60, A = [x, y];
    const D = G.lerp(B, C, t), E = G.lerp(A, B, t), F = G.lerp(A, C, t);
    const small = mode === 'split' ? [A, B, D] : [A, E, F];
    const whole = 6 * y, ratio = ratioOf(mode, tick);
    return {A, B, C, D, E, F, P: [x, 0], Q: [x, E[1]], small, whole, ratio,
      area: reduce(whole * ratio[0], ratio[1]), smallHeight: mode === 'split' ? y : y * t};
  }

  function hatch(id) {
    return '<defs><pattern id="' + id + '" width="7" height="7" patternUnits="userSpaceOnUse">' +
      '<rect width="7" height="7" fill="#c4e8df"/><path d="M-2 2l4 -4 M0 7l7 -7 M5 9l4 -4" stroke="#75afa3" stroke-width="1.1"/></pattern></defs>';
  }
  function parallelMark(v, p, size) {
    const [x, y] = v.point(p);
    return '<path d="M' + (x-size) + ' ' + (y-size) + 'l' + size + ' ' + size + 'l-' + size + ' ' + size +
      '" fill="none" stroke="' + blue + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function bracket(x, top, bottom, name, color) {
    const body = '<path d="M' + x + ' ' + top + 'V' + bottom + 'm-3 0h6M' + (x-3) + ' ' + top +
      'h6" fill="none" stroke="' + color + '" stroke-width="1.8"/>';
    return body + G.label(view, view.world([x + 5, (top + bottom) / 2]), name, color, 14, [0, 0], 'start');
  }
  function heights(s, g) {
    const {A, P, Q, F} = g, v = view;
    const top = v.point(A)[1], bottom = v.point(P)[1], inner = v.point(Q)[1], isSplit = s.mode === 'split';
    const guide = (p, x, color) => G.line(v, p, v.world([x, v.point(p)[1]]), color, 1, '3 5');
    let body = G.line(v, A, P, purple, 2, '5 4') + G.right(v, P, 0, .32, purple) +
      guide(A, isSplit ? 316 : 343, '#b6aac8') + guide(C, 316, '#b6aac8');
    if (!isSplit) {
      const marker = Math.min(.27, g.smallHeight * .42, Math.abs(F[0] - Q[0]) * .7);
      body += G.line(v, A, Q, blue, 3) + G.right(v, Q, 0, marker, blue) +
        guide(F, 343, '#a1b7d0') + bracket(343, top, inner, 'h', blue);
    }
    return '<g data-lab-result data-height-evidence>' + body + bracket(316, top, bottom, 'H', purple) + '</g>';
  }

  function picture(s, ui, {id = 'ratio-teaching', handles = false, heightOn = false, labels = true} = {}) {
    const v = view, g = geometry(s), {A, D, E, F} = g, split = s.mode === 'split';
    let body = hatch(id) + '<rect x="1" y="1" width="365" height="252" rx="14" fill="#f6fafb" stroke="#dce6e9"/>';
    body += '<g data-whole="ABC">' + G.poly(v, [A,B,C], ink, '#ecf1f5') + '</g>' +
      '<g data-shaded="' + vertices[s.mode] + '">' + G.poly(v, g.small, teal, 'url(#' + id + ')') + '</g>';
    body += split ? G.line(v, A, D, blue, 2.6) : G.line(v, E, F, blue, 2.6) +
      parallelMark(v, G.lerp(E, F, .72), 3) + parallelMark(v, G.lerp(B, C, .72), 4);
    if (heightOn) body += heights(s, g);
    if (labels) {
      for (const [p, name, offset] of [[A,'A',[0,-14]],[B,'B',[-8,16]],[C,'C',[8,16]]]) {
        body += G.label(v,p,name,ink,18,offset);
      }
      if (split) body += G.label(v,D,'D',blue,17,[0,17]);
      else body += G.label(v,E,'E',teal,17,[-10,4],'end') + G.label(v,F,'F',blue,17,[9,5],'start');
    }
    if (handles) {
      const handle = (p, name, color, description, step, radius) => G.mark(v, p, name, color, ui.t(...description), radius)
        .replace('r="18"', 'r="21"').replace(/data-step="[^"]+"/, 'data-step="' + step + '"');
      body += handle(A,'A',ink,['拖動 A 改變外三角形','Drag A to reshape the whole triangle'],view.scale/2,5.4);
      body += handle(split ? D : E,split ? 'D' : 'E',teal,
        split ? ['沿 BC 移動 D','Move D on BC'] : ['由 A 沿 AB 移動 E','Move E along AB from A'],6,6.8);
    }
    return ui.svg(body, split ? ['三角形 ABC 與陰影三角形 ABD','Triangle ABC with shaded triangle ABD'] :
      ['三角形 ABC 與陰影三角形 AEF，EF 平行 BC','Triangle ABC with shaded triangle AEF, EF parallel to BC'],width,height,handles?'group':'img');
  }

  function setTick(s, value) {
    if (!Number.isInteger(value) || value < 10 || value > 50 || value === s.tick) return s;
    return {...s, tick: value};
  }
  function validMode(mode) {return mode === 'split' || mode === 'parallel';}
  function viewTask(s, ui) {
    const options = ['split', 'parallel'];
    const both = options.every(key => s.saved[key] !== null);
    let cards = '<div style="display:flex;max-width:30rem;gap:.75rem;flex-wrap:wrap">';
    for (const mode of options) {
      const tick = s.saved[mode], name = ui.t(...comparison[mode]);
      cards += '<div class="metric" style="flex:1 1 8rem;margin:0"><strong>' + name + '</strong>' +
        (tick === null ? caption(ui.t('尚未記錄','No cut saved')) :
          picture({...s, mode, tick}, ui, {id:'ratio-saved-' + mode,labels:false}) +
          '<span class="math">' + M.fraction(...mark[mode]) + ' = ' + frac(reduce(tick,60)) + '</span>') + '</div>';
    }
    cards += '</div>';
    let feedback = '';
    if (s.checked && both) {
      const split = s.saved.split === 15, parallel = s.saved.parallel === 30;
      const msg = split && parallel ? ['兩個構造都達到目標。請指出第一幅圖哪個高度保持不變，第二幅圖哪兩個長度一起縮短。',
        'Both cuts meet the target. Point out the unchanged height in the first diagram and the two lengths that shrink in the second.'] :
        !split ? ['再看看分割底邊的構造。兩個三角形共高，哪一段底邊決定陰影面積？','Revisit the base split. With a common height, which base length controls the shaded area?'] :
        ['再看看平行截線的構造。將 E 向 A 移近時，除了 EF，哪個長度也在縮短？','Revisit the parallel cut. As E approaches A, which length shrinks along with EF?'];
      feedback = '<p role="status" class="feedback">' + ui.t(...msg) + '</p>';
    }
    return caption(ui.t('目標是整個 △ABC 面積的四分之一。調好每種截法並記下位置，再檢查。','Make the shaded region one quarter of the whole triangle ABC. Set and save each cut, then check both.')) +
      G.actions(ui.button('save-cut', ['記下這個截法','Save this cut']) +
        (both ? ui.button('check-cuts',['檢查兩個截法','Check both cuts']) : '')) + cards + feedback;
  }

  const lab = {
    title: ['兩種截法','Two ways to cut a triangle'],
    initial, resetPresentationOn: ['mode','target'],
    act(s, key, value) {
      if (key === 'mode' && validMode(value) && value !== s.mode) return {...s, mode: value};
      if (key === 'tick' || key === 'preset') return setTick(s, Number(value));
      if (key === 'target') return {...s, task: !s.task, saved:{split:null,parallel:null}, checked:false};
      if (key === 'save-cut' && s.task) return {...s, saved:{...s.saved,[s.mode]:s.tick}, checked:false};
      if (key === 'check-cuts' && s.task && s.saved.split !== null && s.saved.parallel !== null) return {...s,checked:true};
      return s;
    },
    move(s,key,p) {
      const world = view.world(p);
      if (key === 'A') {
        const x = G.clamp(curved(world[0]),2,10), y = G.clamp(curved(world[1]),4,9);
        return x === s.x && y === s.y ? s : {...s,x,y};
      }
      if (key !== (s.mode === 'split' ? 'D' : 'E')) return s;
      const start = s.mode === 'split' ? B : [s.x,s.y], end = s.mode === 'split' ? C : B;
      const side = G.sub(end,start), t = G.dot(G.sub(world,start),side) / G.dot(side,side);
      return setTick(s,G.clamp(Math.round(60*t),10,50));
    },
    render(s,ui) {
      const split = s.mode === 'split', g = geometry(s), fraction = reduce(s.tick,60), t = frac(fraction);
      const titles = ['split','parallel'].map(mode=>ui.button('mode',comparison[mode],mode,mode===s.mode)).join('');
      const heightOn = ui.visible('height'), areaOn = !s.task && ui.visible('area');
      const instruction = split ? ui.t('沿 BC 拖動 D。若 BD 是整條底邊的三分之一，陰影是否也佔全圖的三分之一？',
        'Drag D along BC. If BD is one-third of the base, does the shading cover one-third of the whole?') :
        ui.t('沿 AB 拖動 E，觀察平行截線 EF。這次是哪些長度一起改變？','Drag E along AB and watch the parallel cut EF. Which lengths change together this time?');
      const symbol = M.fraction(...mark[s.mode]);
      const sliderName = ui.t('標示長度佔整邊的分數','Marked length as a fraction of the side');
      const slider = '<label class="math" style="display:flex;flex-direction:row;align-items:center;flex-wrap:wrap;gap:.6rem">' + symbol + ' = ' + t +
        '<input type="range" data-lab-control="tick" min="10" max="50" value="' + s.tick + '" step="1" aria-label="' + M.escape(sliderName) +
        '" aria-valuetext="' + plain(fraction) + '" style="flex:1;min-width:8rem"></label>';
      const presets = [15,20,30,40].map(n => {
        const p = reduce(n,60), txt = plain(p);
        return ui.button('preset',txt,n,n===s.tick).replace('>'+txt+'</button>', ' aria-label="'+mark[s.mode].join('/')+' = '+txt+'"><span class="math">'+frac(p)+'</span></button>');
      }).join('');
      const actions = G.actions(ui.reveal('height',['顯示高度','Show heights'],['隱藏高度','Hide heights']) +
        (s.task ? '' : ui.reveal('area',['顯示面積比','Show area ratio'],['隱藏面積比','Hide area ratio'])));
      let evidence = '';
      if (heightOn) {
        const smallH = frac(reduce(s.y * 2 * s.tick, 120));
        evidence += '<div data-lab-result data-ratio-evidence="height">' + caption(split ?
          ui.t('△ABD 和 △ABC 共用從 A 到直線 BC 的垂直高度。','Triangles ABD and ABC share the perpendicular height from A to line BC.') :
          ui.t('EF ∥ BC，因此小三角形的對應高度也按相同倍數縮短。','EF ∥ BC, so the corresponding height of the smaller triangle scales by the same factor.')) +
          ui.math(split ? '<i>H</i> = ' + s.y + ' cm' : '<i>H</i> = ' + s.y + ' cm　·　<i>h</i> = '+t+' × '+s.y+' = '+smallH+' cm') + '</div>';
      }
      if (areaOn) {
        const areaRatio = frac(g.ratio), area = frac(g.area), tri = vertices[s.mode];
        evidence += '<div data-lab-result data-ratio-evidence="area">' +
          ui.math(M.fraction('['+tri+']','[ABC]')+' = '+(split?t:t+' × '+t+' = '+areaRatio)) +
          ui.math('[ABC] = '+g.whole+' cm²　·　['+tri+'] = '+areaRatio+' × '+g.whole+' = '+area+' cm²') + '</div>';
      }
      const choices = G.actions(titles) + '<p>'+instruction+'</p>' + slider + G.actions(presets) + actions;
      const model = picture(s,ui,{handles:true,heightOn});
      return G.workspace(model + caption(ui.t('拖動 A 可改變整個三角形的形狀。','Drag A to change the shape of the whole triangle.')),choices) +
        evidence + G.actions(ui.button('target',s.task?['返回探索','Return to exploration']:['試造全圖的四分之一','Make a quarter of the whole'],undefined,s.task)) +
        (s.task?viewTask(s,ui):'');
    }
  };

  // Keep exact decimal and fraction responses exact, including answers such as 0.25 and 2/8.
  function rational(raw, allowRatio = false) {
    const s = String(raw ?? '').replace(/[¼⅓½⅔¾]/g, c => ({'¼':'1/4','⅓':'1/3','½':'1/2','⅔':'2/3','¾':'3/4'})[c])
      .normalize('NFKC').trim().replace(/⁄/g,'/');
    const pair = s.match(/^(\d{1,12})\s*([/:])\s*(\d{1,12})$/);
    if (pair && (pair[2] === '/' || allowRatio) && BigInt(pair[3]) !== 0n) return [BigInt(pair[1]),BigInt(pair[3])];
    if (!/^\+?(?:\d{1,12}(?:\.\d{0,12})?|\.\d{1,12})$/.test(s)) return null;
    const [whole, digits = ''] = s.replace(/^\+/,'').split('.');
    return [BigInt((whole || '0') + digits), 10n ** BigInt(digits.length)];
  }
  function same(raw, pair, allowRatio) {
    const value = rational(raw, allowRatio);
    return value !== null && value[0]*BigInt(pair[1]) === value[1]*BigInt(pair[0]);
  }
  const pick = (rng,items) => items[G.integer(rng,0,items.length-1)];
  const families = [['height','length'],['split-area','parallel-area','remainder','whole'],['transfer','ratio','inverse','target']];
  function figureFor(s, bare = false) {
    return ui => {
      let chart;
      if (bare) {
        const A = [s.x,s.y];
        const body = G.poly(view,[A,B,C],ink,'#edf2f6') + G.label(view,A,'A',ink,18,[0,-14]) +
          G.label(view,B,'B',ink,18,[-8,16]) + G.label(view,C,'C',ink,18,[8,16]);
        chart = ui.svg(body,['整個三角形 ABC','Whole triangle ABC'],width,height);
      } else chart = picture(s,ui,{id:'ratio-question'});
      return '<div style="max-width:25rem">' + chart + '</div>';
    };
  }
  const recoverHeight = ['先確定哪段是底邊，再從 A 向底邊所在的直線作垂線。',
    'Identify each base, then drop a perpendicular from A to its supporting line.'];
  const denominator = ['分母是整個 △ABC。先分清標示長度、餘下長度和整邊。','The denominator is the whole triangle ABC. Distinguish the marked length, the remaining length and the whole side.'];
  const compareSizes = ['先求陰影佔整個 △ABC 的分數。比較兩個三角形的底和高各自怎樣改變。',
    'Find the shaded fraction of triangle ABC first. Compare how the base and height each change.'];

  function paired(family,rng,firstTransfer) {
    const [p,q] = firstTransfer ? [1,2] : pick(rng,[[1,2],[2,3],[1,3],[2,5],[3,5],[3,4]]);
    const multiplier = firstTransfer ? 9 : G.integer(rng,2,8);
    const whole = q*q*multiplier, part = p*p*multiplier, split = reduce(part,whole), parallel = [p,q];
    const s = {...initial(),x:G.integer(rng,3,8),y:G.integer(rng,5,8)};
    const fields = [['分割底邊：BD/BC','Split the base · BD/BC'],['平行截線：AE/AB','Parallel cut · AE/AB']];
    const responses = raw => Array.isArray(raw) ? raw : String(raw).normalize('NFKC').split(/[,;、]/);
    return {family,fields,givens:{whole,part},prompt:[
      '△ABC 的面積為 '+whole+' cm²。用分割底邊和 EF ∥ BC 兩種截法，各造出面積為 '+part+' cm² 的陰影三角形。分別輸入 BD/BC 和 AE/AB 的準確值。',
      'Triangle ABC has area '+whole+' cm². Make a shaded triangle of area '+part+' cm² with each cut, first with D on BC and then with EF ∥ BC. Enter the exact length fractions BD/BC and AE/AB.'],
      figure:figureFor(s,true),answer:[plain(split),plain(parallel)],hint:compareSizes,
      solution:['陰影佔 '+part+'/'+whole+' = '+plain(split)+'。共高時 BD/BC = '+plain(split)+'。平行截線使底和高同倍縮短，所以 AE/AB = '+plain(parallel)+'。',
        'The shaded fraction is '+part+'/'+whole+' = '+plain(split)+'. A common height gives BD/BC = '+plain(split)+'. The parallel cut scales both base and height, giving AE/AB = '+plain(parallel)+'.'],
      grade(raw){const pair=responses(raw);return pair.length===2 && same(pair[0],split) && same(pair[1],parallel);},
      diagnose(raw){
        const [a,b] = responses(raw);
        if (same(a,split)&&same(b,split)) return ['分割底邊的選擇可行。平行截線同時縮短底和高，哪個長度分數乘以自身會得到所需面積分數？',
          'The base split works. The parallel cut scales both base and height. Which length fraction times itself gives the target area fraction?'];
        if (same(a,parallel)&&same(b,parallel)) return ['平行截線的選擇可行。分割底邊時兩個三角形共高，哪個長度分數應等於陰影所佔的分數？',
          'The parallel cut works. With a common height in the base split, which length fraction should equal the shaded area fraction?'];
        if (same(a,parallel)&&same(b,split)) return ['檢查兩個欄位：第一個截法共高，第二個截法是相似三角形。',
          'Check which value belongs to each field. The first cut shares the height. The second makes similar triangles.'];
        if ([a,b].some(v=>same(v,reduce(whole-part,whole)))) return ['你使用了未塗色部分。分子應取目標陰影面積，分母是整個 △ABC。',
          'That uses the unshaded part. Use the target shaded area as numerator and the whole triangle ABC as denominator.'];
        if ([a,b].some(v=>{const f=rational(v);return f && f[0]>=f[1];})) return ['兩個標示長度都是整邊的一部分。檢查比的方向。','Both marked lengths are parts of whole sides. Check the direction of each fraction.'];
        return compareSizes;
      }};
  }

  function generate(rng,level,family=pick(rng,families[level]),firstTransfer=false) {
    if (family === 'transfer' || family === 'target') return paired(family,rng,firstTransfer);
    const mode = family === 'split-area' ? 'split' : ['parallel-area','ratio','inverse'].includes(family) ? 'parallel' : pick(rng,['split','parallel']);
    const [p,q] = pick(rng,[[1,6],[1,4],[1,3],[2,5],[1,2],[3,5],[2,3],[3,4],[5,6]]);
    const multiple = G.integer(rng,2,7), tick = 60*p/q;
    const s = {...initial(),mode,tick,x:G.integer(rng,3,8),y:G.integer(rng,5,8)};
    const length = [p,q], area = ratioOf(mode,tick);
    const whole = multiple*area[1], part = multiple*area[0], rest = whole-part;
    const tri = vertices[mode], [marked,all] = mark[mode], split = mode === 'split';
    const givens = {mode,p,q,whole,part};
    const modeNote = split ? ['D 在 BC 上。','D lies on BC.'] : ['E 在 AB 上，F 在 AC 上，EF ∥ BC。','E lies on AB, F on AC and EF ∥ BC.'];
    let prompt, answer, solution, hint = compareSizes;
    const figure = figureFor(s);
    if (family === 'height') {
      const options = [['兩個高度相等','The heights are equal'],['小三角形的高度較短','The shaded triangle has a shorter height'],
        ['小三角形的高度較長','The shaded triangle has a longer height']];
      const answer = options[split?0:1];
      return {family,givens,prompt:[modeNote[0]+' 比較陰影 △'+tri+' 和整個 △ABC。以水平邊為底，哪句高度描述正確？',
        modeNote[1]+' Compare shaded triangle '+tri+' with the whole triangle ABC. Using the horizontal sides as bases, which statement describes their heights?'],
        options,answer:answer[1],figure,hint:recoverHeight,
        solution:split?['兩者頂點同是 A，而底邊同在直線 BC 上，所以共高。','Both triangles have apex A and their bases lie on line BC, so they share the same height.']:
          ['EF 平行 BC 並較接近 A，所以 A 到 EF 的距離較短。','EF is parallel to BC and closer to A, giving the shaded triangle a shorter height.'],
        diagnose(raw){return raw===options[2]?['從相同頂點 A 向兩條底邊所在的直線作垂線，哪一條會超出整個三角形？','Start both heights at A. Trace each to its horizontal base line and check whether either extends beyond the whole triangle.']:recoverHeight;}};
    }
    if (family === 'length') {
      const other = split?'DC':'EB';
      const joined = marked+' : '+other+' = '+p+' : '+(q-p)+'.';
      prompt = [modeNote[0]+' '+joined+' 求 '+marked+'/'+all+' 的準確分數。',modeNote[1]+' '+joined+' Give the exact fraction '+marked+'/'+all+'.'];
      answer=length; solution=[all+' 包含兩段，故 '+marked+'/'+all+' = '+p+'/('+p+' + '+(q-p)+') = '+plain(length)+'。',
        all+' contains both pieces, so '+marked+'/'+all+' = '+p+'/('+p+' + '+(q-p)+') = '+plain(length)+'.'];hint=denominator;
    } else if (family === 'inverse') {
      const ratio=reduce(part,rest);
      prompt=[modeNote[0]+' 陰影 △AEF 與其餘部分的面積比為 '+ratio.join(' : ')+'。求 AE/AB 的準確值。',
        modeNote[1]+' The area ratio of shaded triangle AEF to the remainder is '+ratio.join(' : ')+'. Find the exact value of AE/AB.'];
      answer=length; solution=['整個圖形包括兩部分，陰影面積分數為 '+plain(area)+'。其對應長度分數是 '+plain(length)+'。',
        'Include both pieces in the whole. The shaded area fraction is '+plain(area)+', so its corresponding length fraction is '+plain(length)+'.'];
      hint=['先把陰影對餘下部分的比，改寫為陰影佔全圖的分數。','Convert shaded-to-remainder into a fraction of the whole before recovering the length fraction.'];
    } else {
      const given = marked+'/'+all+' = '+plain(length)+'.';
      const known = family==='whole' ? part : whole;
      const knownTri = family==='whole' ? tri : 'ABC';
      const zh = modeNote[0]+' '+given+' △'+knownTri+' 的面積為 '+known+' cm²。';
      const en = modeNote[1]+' '+given+' Triangle '+knownTri+' has area '+known+' cm². ';
      const ratio=reduce(part,rest);
      if(family==='ratio'){
        prompt=[zh+'求陰影 △AEF 與未塗色部分的面積比，寫成 m:n。',en+'Give the area ratio of shaded triangle AEF to the unshaded remainder as m:n.'];
        answer=ratio; solution=['陰影佔全圖 '+plain(area)+'，其餘部分佔 '+plain(reduce(rest,whole))+'，所以面積比為 '+ratio.join(':')+'。',
          'The shaded fraction is '+plain(area)+' and the remaining fraction is '+plain(reduce(rest,whole))+'. Their area ratio is '+ratio.join(':')+'.'];
      }else{
        const wanted=family==='whole'?'△ABC':family==='remainder'?null:'△'+tri;
        prompt=[zh+'求'+(wanted || '未塗色部分')+'的面積（cm²）。',en+'Find the area of '+(wanted?'triangle '+wanted.slice(1):'the unshaded remainder')+' in cm².'];
        answer=[family==='whole'?whole:family==='remainder'?rest:part,1];
        const calc=family==='whole'?part+' ÷ ('+plain(area)+') = '+whole:family==='remainder'?whole+' × (1 − '+plain(area)+') = '+rest:whole+' × ('+plain(area)+') = '+part;
        solution=['陰影佔 △ABC 的 '+plain(area)+'。所求面積為 '+calc+' cm²。','The shaded fraction of ABC is '+plain(area)+'. The requested area is '+calc+' cm².'];
      }
    }
    const clean = raw=>answer[1]===1 && ['whole','split-area','parallel-area','remainder'].includes(family)?String(raw).normalize('NFKC').replace(/\s*(?:cm\^?2|平方厘米)$/i,''):raw;
    return {family,givens,prompt,figure,answer:family==='ratio'?answer.join(':'):plain(answer),hint,solution,
      grade:raw=>same(clean(raw),answer,family==='ratio'),
      diagnose(raw) {
        const x=clean(raw);
        if (family==='length' && same(x,[p,q-p],true)) return denominator;
        if (family==='ratio' && same(x,area,true)) return ['這是陰影對全圖。第二項應是未塗色的部分。','That compares the shaded triangle to the whole. Use just the unshaded remainder for the second term.'];
        if (family==='inverse' && same(x,area)) return ['這是面積分數。兩個相似三角形的對應長度分數應是多少？','That is the area fraction. What corresponding length fraction produces it in similar triangles?'];
        if (family==='remainder' && same(x,[part,1])) return ['你已求出陰影部分。從整個面積減去它。','You have found the shaded area. Subtract it from the whole area.'];
        if (!split && same(x,[whole*p,q])) return ['你只縮短了底邊。平行截線使高度也按同一倍數縮短。','That scales only the base. The parallel cut scales the height by the same factor.'];
        if (split && same(x,[whole*p*p,q*q])) return ['這兩個三角形共高。再比較水平底邊，看看有多少個長度改變。','These triangles share a height. Compare their horizontal bases and count how many dimensions change.'];
        return hint;
      }};
  }

  const counts=[0,0,0];
  function practice(rng,level) {
    const turn=counts[level]++;
    return generate(rng,level,families[level][turn%families[level].length],level===2 && turn===0);
  }
  function practiceText(value) {
    // Only the generated segment ratios, numeric fractions and sums form fractions here.
    return M.escape(value).replace(/([A-Z]{2}|\d+)\/(\(\d+ \+ \d+\)|[A-Z]{2}|\d+)/g, (_, a, b) =>
      '<span class="math">' + M.fraction(a, b.replace(/[()]/g, '')) + '</span>');
  }
  const section={number:1,path:'31.1-area-ratios',title:['三角形的面積比','Area Ratios of Triangles'],modules:[lab],generate,practice,practiceText};
  const chapter={review:false,sections:[section],models:{geometry,view}};
  root.FormLabs ||= {};
  root.FormLabs.s6 ||= {};
  root.FormLabs.s6[31]=chapter;
  if(typeof module!=='undefined' && module.exports)module.exports=chapter;
})(globalThis);
