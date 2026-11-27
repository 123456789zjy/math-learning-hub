(function (root) {
  const N = root.SchoolNumbers || (typeof require === 'function' && require('./shared/number-engine.js'));
  const M = root.MathRenderer || (typeof require === 'function' && require('./shared/math-renderer.js'));
  const {frac, calc, same, solve} = N;
  const integer = (random, min, max) => min + Math.floor(random() * (max - min + 1));
  const minus = value => frac(-value[0], value[1]);
  const number = ([n, d]) => {
    const sign = n < 0n ? '−' : '';
    const digits = String(n < 0n ? -n : n);
    return sign + (d === 1n ? digits : M.fraction(digits, String(d)));
  };
  const atom = (n, variable = false, den = 1) => ({coefficient: frac(n, den), variable});
  const group = (n, terms, den = 1) => ({coefficient: frac(n, den), terms});
  const v = M.variable('x');
  function termMarkup(term, index = 0) {
    const [n, d] = term.coefficient;
    const magnitude = n < 0n ? -n : n;
    const sign = n < 0n ? '−' : index ? '+' : '';
    if (term.terms) {
      const inside = sideMarkup(term.terms);
      return sign + (d === 1n ? (magnitude === 1n ? '' : String(magnitude)) + '(' + inside + ')' :
        M.fraction((magnitude === 1n ? '' : magnitude + '(') + inside + (magnitude === 1n ? '' : ')'), String(d)));
    }
    if (!term.variable) return sign + number([magnitude, d]);
    if (d === 1n) return sign + (magnitude === 1n ? '' : String(magnitude)) + v;
    return sign + M.fraction((magnitude === 1n ? '' : String(magnitude)) + v, String(d));
  }
  const sideMarkup = terms => terms.length ? terms.map(termMarkup).join(' ') : '0';
  const equation = sides => sideMarkup(sides[0]) + ' = ' + sideMarkup(sides[1]);
  const multiply = (term, multiplier) => ({...term, coefficient: calc('×', term.coefficient, multiplier)});
  function affine(terms) {
    const parts = [frac(0), frac(0)];
    terms.forEach(term => {
      if (term.terms) affine(term.terms).forEach((value, i) => {
        parts[i] = calc('+', parts[i], calc('×', value, term.coefficient));
      });
      else {
        const i = term.variable ? 0 : 1;
        parts[i] = calc('+', parts[i], term.coefficient);
      }
    });
    return parts;
  }
  const evaluate = (terms, x) => {
    const [a, b] = affine(terms);
    return calc('+', calc('×', a, x), b);
  };
  const powerSolution = sides => solve(sides.flatMap(affine));
  const nonzero = terms => terms.filter(term => term.coefficient[0] !== 0n);

  function makeEquation(random, kind) {
    const x = integer(random, -7, 9), a = integer(random, 2, 6), b = integer(random, 1, 5);
    const c = integer(random, 1, a - 1), e = integer(random, 2, 7), f = integer(random, 2, 8);
    const left = [
      [atom(a, true), atom(-b, true), atom(e)],
      [group(-a, [atom(1, true), atom(b)]), atom(e)],
      [group(1, [atom(a, true), atom(-b)], 2), atom(e)],
      [group(-a, [atom(1, true), atom(b)], 2), atom(e, false, 3)],
      [group(a, [atom(1, true), group(-b - 1, [atom(1, true), atom(-f)])]), atom(e)]
    ][kind];
    const right = kind === 3 ? [group(c, [atom(1, true), atom(-f)], 3)] :
      [atom(same(affine(left)[0],frac(c)) ? c + 1 : c, true)];
    const remainder = calc('−', evaluate(left, frac(x)), evaluate(right, frac(x)));
    if (remainder[0]) right.push({coefficient: remainder, variable: false});
    return {sides: [left, right], answer: x};
  }
  const examples = [
    [[atom(7, true), atom(-2, true), atom(3)], [atom(3, true), atom(11)]],
    [[group(-2, [atom(1, true), atom(-4)]), atom(3, true)], [atom(15)]],
    [[group(1, [atom(1, true), atom(3)], 2), atom(1)], [atom(2, true, 3), atom(4)]],
    [[group(-1, [atom(1, true), atom(-3)], 2), atom(2)], [group(1, [atom(1, true), atom(1)], 3), atom(1)]]
  ];
  examples.push([[group(3, [atom(1,true), group(-2,[atom(1,true),atom(-3)])])], [atom(-6)]]);
  const notation = [
    ['同類項', 'Like terms'], ['括號', 'Brackets'], ['分數', 'Fractions'], ['混合', 'Mixed'], ['雙重括號', 'Nested brackets']
  ];
  function start(which = 3, sides = examples[which]) {
    return {which, sides, history: [], selected: '', multiplier: 6, operation: null};
  }
  function update(state, sides, operation) {
    return {...state, sides, operation, selected: '',
      history: [...state.history, {sides: state.sides, operation}]};
  }
  const actionNotes = {
    move: ['等式兩邊同時減去該項。', 'Subtract this term from both sides.'],
    combine: ['同類項的係數相加。', 'Add the coefficients of like terms.'],
    distribute: ['括號外的係數乘到每一項。', 'Multiply every term inside the brackets by the outer coefficient.'],
    multiply: ['等式兩邊的每一項都乘以同一個非零數。', 'Multiply every term on both sides by the same nonzero number.'],
    divide: ['等式兩邊的每一項都除以同一個非零數。', 'Divide every term on both sides by the same nonzero number.']
  };
  function transfer(state, from, to) {
    if (!from || !to || from === to) return state;
    const [side, position, part] = from.split(':').map(Number);
    const [other, destination, innerIndex] = to.split(':').map(Number);
    const term = state.sides[side]?.[position];
    if (!term || ![0, 1].includes(other)) return state;
    const sides = state.sides.map(side => [...side]);
    if (Number.isInteger(part)) {
      if (!term.terms || other !== side || destination !== position) return state;
      if (Number.isInteger(innerIndex)) {
        if (!term.terms[innerIndex] || term.terms.length < 2) return state;
        const moved = multiply(term.terms[innerIndex], term.coefficient);
        const remaining = term.terms.filter((_, index) => index !== innerIndex);
        sides[side].splice(position, 1, moved, {...term, terms: remaining});
      } else {
        sides[side].splice(position, 1, ...nonzero(term.terms.map(inner => multiply(inner, term.coefficient))));
      }
      return update(state, sides, 'distribute');
    }
    if (side !== other) {
      sides[side].splice(position, 1);
      sides[other].push(multiply(term, frac(-1)));
      return update(state, sides, 'move');
    }
    const target = sides[side][destination];
    if (!target || term.terms || target.terms || term.variable !== target.variable) return state;
    sides[side][destination] = {...target, coefficient: calc('+', target.coefficient, term.coefficient)};
    sides[side].splice(position, 1);
    sides[side] = nonzero(sides[side]);
    return update(state, sides, 'combine');
  }

  function equationAction(s, key, value) {
    switch (key) {
      case 'form': return start(Number(value));
      case 'fresh': return start(s.which, makeEquation(Math.random, s.which).sides);
      case 'picked': return s.selected ? transfer({...s, selected: ''}, s.selected, value) : {...s, selected: value};
      case 'send': return transfer(s, s.selected, value);
      case 'drop': return transfer(s, ...value.split('|'));
      case 'multiplier': return {...s, multiplier: Number(value)};
      case 'multiply':
      case 'divide':
      case 'clear': {
        if (key !== 'clear' && (!Number.isInteger(s.multiplier) || !s.multiplier || s.multiplier === 1)) return s;
        const operand = key === 'clear' ? s.sides.flat().reduce((multiple, term) => {
          const den = term.coefficient[1];
          return frac(multiple, den)[0] * den;
        }, 1n) : BigInt(s.multiplier);
        if (operand === 1n) return s;
        const factor = key === 'divide' ? frac(1, operand) : frac(operand);
        return update(s, s.sides.map(terms => terms.map(term => multiply(term, factor))), key === 'divide' ? 'divide' : 'multiply');
      }
      default: return s;
    }
  }

  function workspace(s, u) {
    const button = (key, title, val, attr) => '<button type="button" data-lab-action="' + key + '" data-value="' + val + '" ' + attr + '>' + title + '</button>';
    function side(terms, i) {
      const pieces = terms.map((term, j) => {
        const key = i + ':' + j;
        const outer = term.terms ? button('picked', number(term.coefficient), key + ':0',
          'data-object="' + key + ':0" aria-label="' + u.escape(u.t('括號外的係數', 'Outer coefficient')) + '" aria-pressed="' + (s.selected === key + ':0') + '"') : '';
        const card = button('picked', term.terms ? '(' + sideMarkup(term.terms) + ')' : termMarkup(term, j), key,
          'data-object="' + key + '" data-receiver="' + key + '" aria-pressed="' + (s.selected === key) + '"');
        return term.terms ? '<span class="upper-bracket-piece">' +
          (j && term.coefficient[0] > 0n ? '<span aria-hidden="true">+</span>' : '') + outer + card + '</span>' : card;
      });
      return '<div data-receiver="' + i + ':side">' + (pieces.join('') || '0') + '</div>';
    }
    return '<p>' + u.t('把同類項拖到一起，或把括號外的係數拖到括號。移項時，留意等式兩邊做了甚麼。', 'Drag like terms together, or drag an outer coefficient onto its bracket. When moving a term, notice what happens on both sides.') + '</p>' +
      '<div class="controls">' + u.select('form', ['方程類型', 'Equation type'], s.which, notation.map((name, i) => [i, name])) +
      u.button('fresh', ['新方程', 'New equation']) + '</div>' +
      '<div class="stage math upper-equation">' + side(s.sides[0], 0) + '<span>=</span>' + side(s.sides[1], 1) + '</div>' +
      (s.selected ? '<div class="controls">' + u.button('send', ['移到左邊', 'Move left'], '0:side') +
        u.button('send', ['移到右邊', 'Move right'], '1:side') +
        (s.selected.endsWith(':0') && s.selected.split(':').length === 3 ?
          u.button('send', ['分配至括號內各項', 'Distribute to all terms'], s.selected.split(':').slice(0, 2).join(':')) +
          u.button('send', ['先分配至第一項', 'Distribute to the first term'], s.selected.split(':').slice(0, 2).join(':') + ':0') : '') + '</div>' : '') +
      '<div class="controls">' + u.select('multiplier', ['同乘或同除的非零數', 'Nonzero factor for both sides'], s.multiplier,
        [-6,-5,-4,-3,-2,-1,2,3,4,5,6,7,8,9,10,11,12].map(n => [n, String(n)])) +
      u.button('multiply', ['兩邊同乘', 'Multiply both sides']) + u.button('divide', ['兩邊同除', 'Divide both sides']) +
      u.button('clear', ['乘分母的最小公倍數', 'Multiply by LCM of denominators']) + '</div>' +
      '<p data-lab-invalid-drop role="status"></p>' +
      (s.operation ? '<p role="status">' + u.text(actionNotes[s.operation]) + '</p>' : '') +
      (s.history.length ? '<details class="upper-history" open><summary>' + u.t('等價變換記錄', 'Equivalent equations') + '</summary><ol>' +
        [...s.history.map(step => step.sides), s.sides].map(sides => '<li class="math">' + equation(sides) + '</li>').join('') + '</ol></details>' : '') +
      u.reveal('equation-solution', ['驗證解', 'Verify solution'], ['隱藏解', 'Hide solution']) +
      (u.visible('equation-solution') ? u.math(v + ' = ' + number(powerSolution(s.sides)) + '　⇒　' +
        s.sides.map(terms => number(evaluate(terms, powerSolution(s.sides)))).join(' = ')) : '');
  }

  const numeric = (answer, input) => same(N.parse(answer), N.parse(input));
  function equationQuestion(random, level) {
    const kind = level === 0 ? integer(random, 0, 1) : level === 1 ? integer(random, 1, 2) : level === 2 ? integer(random, 3, 4) : integer(random, 0, 4);
    const {sides, answer} = makeEquation(random, kind);
    const [a, b, c, d] = sides.flatMap(affine);
    const cleared = number(calc('−', a, c));
    const constant = number(calc('−', d, b));
    return {kind, sides, prompt: ['解方程，求 x。', 'Solve the equation for x.'], figure: u => u.math(equation(sides)),
      answer, grade: input => numeric(answer, input), hint: kind === 2 || kind === 3 ?
        ['先找分母的公倍數，兩邊每一項都要乘。', 'Find a common multiple of the denominators. Multiply every term on both sides.'] :
        ['先拆括號或合併同類項，然後把含 x 的項集中。', 'Expand brackets or combine like terms, then collect the x-terms.'],
      solution: ['化簡後，x 的係數為 ' + strip(cleared) + '，常數為 ' + strip(constant) + '。兩邊同除以該係數，得 x = ' + answer + '。',
        'After collecting terms, the coefficient of x is ' + strip(cleared) + ' and the constant is ' + strip(constant) + '. Divide both sides by that coefficient to obtain x = ' + answer + '.']};
  }
  const strip = html => html.replace(/<span class="frac"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g, '$1⁄$2');

  const consecutive = s => {
    const step = s.series === 'all' ? 1 : 2;
    const first = s.series === 'odd' ? 2 * s.small + 1 : s.series === 'even' ? 2 * s.small : s.small;
    const values = [first, first + step, first + 2 * step];
    return {values, offsets: values.map(value => value - values[s.anchor]), sum: values.reduce((a, b) => a + b)};
  };
  const xOffset = offset => v + (offset > 0 ? ' + ' + offset : offset < 0 ? ' − ' + -offset : '');
  const modelEquation = (u, expression) => u.reveal('model-equation', ['揭示方程','Reveal equation'], ['隱藏方程','Hide equation']) +
    (u.visible('model-equation') ? u.math(expression) : '');
  function consecutiveView(s, u) {
    const {values, offsets, sum} = consecutive(s);
    const sums=Array.from({length:25},(_,i)=>{
      const small=i-6;
      return [small,String(consecutive({...s,small}).sum)];
    });
    const showOffsets=u.visible('offsets');
    const labelFor=(offset,i)=>showOffsets?xOffset(offset).replace(/<\/?i>/g,''):i===s.anchor?'x':String.fromCharCode(65+i);
    const spots = offsets.map((offset, i) => {
      const x=100+192*i,label=labelFor(offset,i);
      const name=u.t(i===s.anchor?'設定為 x 的數':'選第 '+(i+1)+' 個數作 x',i===s.anchor?'Number represented by x':'Set number '+(i+1)+' as x');
      return '<circle data-lab-point="anchor" data-step="192" cx="'+x+'" cy="72" r="19" tabindex="0" aria-label="'+u.escape(name)+'" fill="'+
        (i===s.anchor?'#137e76':'#dcefed')+'"/><text data-number-line-label x="'+x+'" y="123" text-anchor="middle">'+label+'</text>';
    }).join('');
    return '<p>' + u.t('把青綠色的 x 拖到另一個數。三個數之間的差會怎樣？', 'Drag the teal x to another number. What happens to the gaps?') + '</p>' +
      u.svg('<line x1="62" x2="522" y1="72" y2="72" stroke="#50677d" stroke-width="2"/>' + spots,
        ['連續數的數線', 'Number line of consecutive numbers'], 584, 150) +
      '<div class="controls">' + u.select('series', ['數列', 'Sequence'], s.series, [['all',['連續整數','Consecutive integers']],['even',['連續偶數','Consecutive even integers']],['odd',['連續奇數','Consecutive odd integers']]]) +
      u.select('anchor', ['把哪個數設為 x？','Which number is x?'], s.anchor, [[0,['第一個','First']],[1,['第二個','Second']],[2,['第三個','Third']]]) + '</div>' +
      u.select('small', ['三個數的和', 'Sum of the three numbers'], s.small, sums) +
      u.reveal('offsets',['揭示數列的代數標記','Reveal algebraic number-line labels'],['隱藏代數標記','Hide algebraic number-line labels']) +
      modelEquation(u,offsets.map(offset => '(' + xOffset(offset) + ')').join(' + ') + ' = ' + sum) +
      u.reveal('numbers', ['揭示三個數', 'Reveal the three numbers'], ['隱藏三個數', 'Hide the three numbers']) +
      (u.visible('numbers') ? u.math(values.map(value => number(frac(value))).join(', ')) : '');
  }
  const basicChange = (s, key, value) => key in s ? {...s, [key]: typeof s[key] === 'number' ? Number(value) : value} : s;
  function quantity(s) {
    const countA = Math.min(s.a, s.total - 1), countB = s.total - countA;
    const costB = s.costA + s.gap;
    return {countA, countB, costB, cost: countA * s.costA + countB * costB};
  }
  function quantityView(s, u) {
    const q = quantity(s), useA = s.anchor === 'a', p = useA ? s.costA : q.costB, other = useA ? q.costB : s.costA;
    const showCounts=u.visible('counts');
    const chips=Array.from({length:s.total},(_,i)=>{
      const x=42+(i%10)*51,y=30+Math.floor(i/10)*52,a=i<q.countA;
      return '<rect x="'+x+'" y="'+y+'" rx="7" width="39" height="39" fill="'+(showCounts?(a?'#1b8079':'#4a6ab3'):'#e1ebee')+'"/>'+
        (showCounts?'<text fill="white" x="'+(x+19.5)+'" y="'+(y+26)+'" text-anchor="middle">'+(a?'A':'B')+'</text>':'');
    }).join('');
    const knob = 44 + 480 * q.countA / s.total;
    const bar = '<line x1="44" y1="145" x2="524" y2="145" stroke="#6f8499" stroke-width="3"/>' +
      '<line x1="44" y1="145" x2="' + knob + '" y2="145" stroke="#187f77" stroke-width="5"/>' +
      '<circle cx="' + knob + '" cy="145" r="15" fill="#187f77" data-lab-point="a" data-step="' + (480 / s.total) + '" tabindex="0"/>';
    return '<p>' + u.t('拖動交界改變 A 的件數。總件數固定，多買一件 A 會如何改變總價？', 'Drag the boundary to change the count of A. With the total fixed, how does one more A change the cost?') + '</p>' +
      u.svg(chips + bar, ['A 和 B 的件數模型','Quantity model for A and B'], 590, 178) +
      u.range('total', ['總件數', 'Total items'], s.total, 3, 20) +
      u.range('a', ['A 的件數', 'Number of A items'], q.countA, 1, s.total - 1) +
      '<div class="controls">' + u.select('anchor', ['把哪一類的件數設為 x？', 'Which count is x?'], s.anchor, [['a','A'],['b','B']]) + '</div>' +
      u.range('costA', ['A 單價（$）', 'Price of A ($)'], s.costA, 1, 20) + u.range('gap', ['B 比 A 貴（$）', 'B costs more by ($)'], s.gap, 1, 12) +
      u.reveal('counts', ['揭示件數', 'Reveal counts'], ['隱藏件數', 'Hide counts']) +
      (showCounts ? u.math('A: ' + q.countA + '　 B: ' + q.countB) : '') +
      modelEquation(u,p + v + ' + ' + other + '(' + s.total + ' − ' + v + ') = ' + q.cost);
  }
  function comparisonView(s, u) {
    const target = s.multiple * s.small + s.extra, total = target + s.small;
    const totals=Array.from({length:19},(_,i)=>[i+2,String((s.multiple+1)*(i+2)+s.extra)]);
    const width = 460 / target, small = s.small * width;
    const outline='<text x="15" y="44">A</text><rect x="42" y="22" width="'+small+'" height="32" fill="#16786e"/>'+
      '<text x="15" y="104">B</text>';
    const plain='<rect x="42" y="82" width="460" height="32" fill="#e1ebee" stroke="#50677d"/>';
    const units=Array.from({length:s.multiple},(_,i)=>'<rect data-comparison-unit x="'+(42+i*small)+'" y="82" width="'+small+
      '" height="32" fill="#16786e" stroke="white"/>').join('');
    const extra=s.extra?'<rect x="'+(42+s.multiple*small)+'" y="82" width="'+s.extra*width+'" height="32" fill="#b85d27"/>':'';
    const bars=outline+(u.visible('segments')?units+extra:plain);
    return '<p>' + u.t('比較「多若干」與「若干倍」。哪一段對應每個 x？', 'Compare “more than” and “times as much”. Which part represents each x?') + '</p>' +
      u.svg(bars, ['數量比較線段圖','Comparison bars'], 540, 138) +
      u.select('small', ['兩量的總和', 'Sum of the two amounts'], s.small, totals) +
      u.range('multiple', ['倍數', 'Multiplier'], s.multiple, 1, 5) + u.range('extra', ['額外數量', 'Extra amount'], s.extra, 0, 20) +
      u.reveal('segments',['揭示倍數和額外部分','Reveal equal units and the extra amount'],['隱藏分段','Hide comparison segments']) +
      modelEquation(u,v + ' + (' + (s.multiple === 1 ? '' : s.multiple) + v + (s.extra ? ' + ' + s.extra : '') + ') = ' + total) +
      u.reveal('amounts', ['揭示兩個量', 'Reveal both amounts'], ['隱藏兩個量', 'Hide both amounts']) +
      (u.visible('amounts') ? u.math('A = ' + s.small + '　 B = ' + target) : '');
  }
  function ageView(s, u) {
    const younger = s.younger + s.time, older = younger + s.gap;
    const coord = 60 + (s.time + 8) * 21;
    return '<p>' + u.t('沿時間線拖動。兩人的年齡差和年齡倍數，哪個保持不變？', 'Drag along the timeline. Which remains constant: the age difference or the age ratio?') + '</p>' +
      u.svg('<line x1="60" y1="65" x2="480" y2="65" stroke="#50677d" stroke-width="2"/>' +
        [-8, 0, 12].map(mark => '<text x="' + (60 + (mark + 8) * 21) + '" y="104" text-anchor="middle">' + mark + '</text>').join('') +
        '<circle data-lab-point="time" data-step="21" cx="' + coord + '" cy="65" r="18" tabindex="0" fill="#137e76"/>',
      ['以現在為零的時間線','Timeline with the present at zero'], 540, 122) +
      u.range('time', ['相距現在的年數', 'Years from now'], s.time, -8, 12) +
      u.range('younger', ['較年輕者的現時年齡', 'Present age of the younger person'], s.younger, 9, 22) +
      u.range('older', ['較年長者的現時年齡', 'Present age of the older person'], s.younger+s.gap, s.younger+1, s.younger+32) +
      u.reveal('age-expressions', ['用 x 表示兩人的年齡','Express both ages in x'], ['隱藏年齡代數式','Hide age expressions']) +
      (u.visible('age-expressions') ? u.math(xOffset(s.time) + ' , ' + xOffset(s.time + s.gap)) : '') +
      u.reveal('age-relationship', ['揭示年齡差和倍數', 'Reveal difference and ratio'], ['隱藏年齡差和倍數', 'Hide difference and ratio']) +
      (u.visible('age-relationship') ? u.math(older + ' − ' + younger + ' = ' + s.gap + '　 ·　 ' + older + ' ÷ ' + younger + ' = ' + number(frac(older, younger))) : '');
  }
  function ageAction(s,key,value){
    if(key==='older')return {...s,gap:Number(value)-s.younger};
    if(key==='younger'){
      const younger=Number(value);
      return {...s,younger,gap:Math.max(1,Math.min(32,s.younger+s.gap-younger))};
    }
    return basicChange(s,key,value);
  }
  function applicationQuestion(random, level) {
    const kind = level === 0 ? integer(random, 0, 1) : level === 1 ? integer(random, 1, 2) : level === 2 ? integer(random, 2, 3) : integer(random, 0, 3);
    const x = integer(random, 4, 16), n = integer(random, 2, 6), d = integer(random, 1, 8);
    const youngerAge = integer(random, 3, 9), past = integer(random, 1, youngerAge - 1);
    const ageRatio = 2 + n % 2, currentAge = youngerAge + past, future = ageRatio * youngerAge - currentAge;
    const evenOdd = integer(random, 0, 2), step = evenOdd ? 2 : 1;
    const first = evenOdd ? 2 * x + (evenOdd === 1 ? 0 : 1) : x;
    const total = x + n, priceA = d, priceB = d + 2, cost = x * priceA + n * priceB;
    const names = [['連續整數','consecutive integers'],['連續偶數','consecutive even integers'],['連續奇數','consecutive odd integers']];
    const prompts = [
      [u => u.t('三個' + names[evenOdd][0] + '總和為 ' + (3 * (first + step)) + '。最小的數是多少？',
        'Three ' + names[evenOdd][1] + ' sum to ' + (3 * (first + step)) + '. What is the smallest?'), first, v + ' + (' + v + ' + ' + step + ') + (' + v + ' + ' + (2 * step) + ') = ' + (3 * (first + step))],
      [u => u.t('B 的數量是 A 的 ', 'B is ') + n + u.t(' 倍再多 ', ' times A plus ') + d + u.t('。合共 ', '. Their total is ') + (x + n * x + d) +
        u.t('，A 有多少？', '. How many are in A?'), x, v + ' + (' + n + v + ' + ' + d + ') = ' + (x + n * x + d)],
      [u => u.t('A 每件 $', 'A costs $') + priceA + u.t('，B 每件 $', '. B costs $') + priceB +
        u.t('。共買 ', '. A buyer gets ') + total + u.t(' 件，總共付 $', ' items and pays $') + cost + u.t('。A 買了多少件？', '. How many A items?'),
        x, priceA + v + ' + ' + priceB + '(' + total + ' − ' + v + ') = ' + cost],
      [u => u.t('甲在 ' + future + ' 年後的年齡，是 ' + past + ' 年前的 ' + ageRatio + ' 倍。甲現在幾歲？',
        'In ' + future + ' years, A will be ' + ageRatio + ' times as old as ' + past + ' years ago. How old is A now?'),
        currentAge, xOffset(future) + ' = ' + ageRatio + '(' + xOffset(-past) + ')']
    ];
    const [describe, answer, model] = prompts[kind];
    const hint = [
      ['設最小數為 x。按數列類型找出兩個間隔。', 'Let x be the smallest number. Find the two gaps for this type of sequence.'],
      ['設 A 為 x。先用 x 表示 B，再相加。', 'Let x be A. Express B in x, then add the two amounts.'],
      ['設 A 買了 x 件。用總件數減去 x，便得到 B 的件數。', 'Let x count A. Subtract x from the total number to get the count of B.'],
      ['以現在為零。向前加年數，向後減年數。', 'Use now as zero. Add for years in the future and subtract for years ago.']
    ][kind];
    const plain = model.replace(/<\/?i>/g, '');
    return {kind, prompt: [describe({t: zh => zh}), describe({t: (_, en) => en})], answer, hint,
      grade: input => numeric(answer, input), solution: ['以 x 代表所求，建立 ' + plain + '，得 x = ' + answer + '。',
        'Use x for the required value. Solve ' + plain + ' to obtain x = ' + answer + '.']};
  }
  const chapter = {sections: [
    {path: '7.1-solving-more-complicated-linear-equations', title: ['解較複雜的一元一次方程','Solving More Complicated Linear Equations in One Unknown'],
      modules: [{title: ['等價變換','Equivalent transformations'], initial: start, render: workspace, act: equationAction,
        resetPresentationOn: ['fresh','form'],
        canDrop: (s, from, to) => transfer(s, from, to) !== s,
        invalidDrop: ['在同一邊只能合併同類項。把括號外的係數拖到它所乘的括號。', 'On the same side, combine only like terms. Drag an outer coefficient onto the bracket it multiplies.']}], generate: equationQuestion},
    {path: '7.2-applications-of-linear-equations', title: ['較複雜的一元一次方程的應用','Applications of More Complicated Linear Equations in One Unknown'],
      modules: [
        {title: ['連續數','Consecutive numbers'], initial: () => ({series:'all', anchor:0, small:4}), render: consecutiveView,
          act: basicChange, move: (s, _, [x]) => basicChange(s, 'anchor', Math.max(0, Math.min(2, Math.round((x - 100) / 192))))},
        {title: ['數量及價值','Quantities and value'], initial: () => ({total:8,a:3,costA:4,gap:3,anchor:'a'}), render: quantityView, act: basicChange,
          move: (s, _, [x]) => basicChange(s,'a',Math.max(1,Math.min(s.total-1,Math.round((x-44)*s.total/480))))},
        {title: ['數量比較','Comparison'], initial: () => ({small:5,multiple:3,extra:4}), render: comparisonView, act: basicChange},
        {title: ['年齡時間線','Age timeline'], initial: () => ({younger:12,gap:18,time:0}), render: ageView, act: ageAction,
          move: (s, _, [x]) => basicChange(s, 'time', Math.max(-8, Math.min(12, Math.round((x - 60) / 21) - 8)))}
      ], generate: applicationQuestion}
  ]};
  root.S1Labs ||= {};
  root.S1Labs[7] = chapter;
  if (typeof module !== 'undefined' && module.exports) module.exports = {
    chapter, makeEquation, start, transfer, equationAction, equation, evaluate, affine, powerSolution, consecutive, quantity
  };
})(globalThis);
