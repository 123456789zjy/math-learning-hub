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
  // The same tree is used by the cards, history, verification and practice.
  function formatTerm(term, index, variable, substituting) {
    const [n, d] = term.coefficient;
    if (!n) return index ? '+0' : '0';
    const magnitude = n < 0n ? -n : n;
    const sign = n < 0n ? '−' : index ? '+' : '';
    const prefix = magnitude === 1n ? '' : String(magnitude);
    let top;
    if (term.terms) {
      const inside = formatSide(term.terms, variable, substituting);
      const [left, right] = term.terms.some(t => t.terms) ? ['[', ']'] : ['(', ')'];
      top = !prefix && d !== 1n ? inside : prefix + left + inside + right;
    } else if (term.variable) {
      top = prefix + (prefix && substituting ? ' × ' : '') + variable;
    } else {
      top = String(magnitude);
    }
    return sign + (d === 1n ? top : M.fraction(top, String(d)));
  }
  function formatSide(terms, variable, substituting) {
    return terms.map((term, i) => formatTerm(term, i, variable, substituting)).join(' ') || '0';
  }
  const termMarkup = (term, index = 0, letter = 'x') => formatTerm(term, index, M.variable(letter), false);
  const sideMarkup = (terms, letter = 'x') => formatSide(terms, M.variable(letter), false);
  const equation = (sides, letter = 'x') => sides.map(terms => sideMarkup(terms, letter)).join(' = ');
  function substitution(terms, value) {
    const literal = value[0] < 0n || value[1] !== 1n ? '(' + number(value) + ')' : number(value);
    return formatSide(terms, literal, true);
  }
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
    [[group(-1, [atom(1, true), atom(-3)], 2), atom(2)], [group(1, [atom(1, true), atom(1)], 3), atom(1)]],
    [[group(3, [atom(1, true), group(-2, [atom(1, true), atom(-3)])])], [atom(-6)]],
    [[atom(7, true), atom(-7, true)], [atom(3, true), atom(12)]],
    [[atom(5, true), atom(1)], [atom(3, true), atom(2)]],
    [[group(-1, [atom(1, true), atom(-4)]), atom(3, true)], [atom(15)]],
    [[group(2, [atom(1, true), atom(1)])], [group(-1, [atom(1, true), atom(-8)])]],
    [[group(3, [atom(1, true), group(-2, [atom(1, true), atom(3)])])], [atom(-6)]],
    [[group(1, [atom(1, true), atom(1)], 4), group(-1, [atom(2, true), atom(-3)], 3)],
      [group(1, [atom(1, true), atom(-1)], 6)]],
    [[group(1, [atom(2, true), atom(-3)], 5)], [atom(1, true)]],
    [[group(1, [atom(1, true), atom(1)], 4), group(-1, [atom(2, true), atom(-3)], 4)],
      [group(1, [atom(1, true), atom(-1)], 2)]]
  ];
  const notation = [
    ['同類項', 'Like terms'], ['括號', 'Brackets'], ['分數', 'Fractions'], ['混合', 'Mixed'], ['雙重括號', 'Nested brackets'],
    ['相反項', 'Opposite terms'], ['兩邊都有 p', 'p on both sides'], ['括號前的負號', 'Minus before brackets'],
    ['兩邊都有括號', 'Brackets on both sides'], ['內層改加號', 'Plus inside'],
    ['三個分母', 'Three denominators'], ['一個分母', 'One denominator'], ['減去一組', 'Subtract a group']
  ];
  // Keep the structural contrast in a new example. The coefficients of x on
  // the two sides differ by construction, including the cancellation case.
  function newSides(which, random = Math.random) {
    const a = integer(random, 2, 6), b = integer(random, 1, 6);
    const c = integer(random, 1, 8), d = integer(random, 2, 4);
    const pair = (factor, coeff, constant, den) => group(factor, [atom(coeff, true), atom(constant)], den);
    switch (which) {
      case 0: return [[atom(a + 3, true), atom(-2, true), atom(b)], [atom(a - 1, true), atom(c + 2)]];
      case 1: return [[pair(-a, 1, -b), atom(a + 1, true)], [atom(2 * c + 1)]];
      case 2: return [[pair(1, 1, b, d), atom(a)], [atom(d, true, d + 1), atom(c)]];
      case 3: return [[pair(-1, 1, -a, d), atom(b)], [pair(1, 1, c, d + 1), atom(d)]];
      case 4:
      case 9: return [[group(a, [atom(1, true), pair(-d, 1, which === 4 ? -b : b)])], [atom(-c)]];
      case 5: return [[atom(a, true), atom(-a, true)], [atom(d, true), atom(c)]];
      case 6: return [[atom(a + 2, true), atom(b)], [atom(a, true), atom(b + d * 2 - 1)]];
      case 7: return [[pair(-1, 1, -b), atom(a, true)], [atom(c)]];
      case 8: return [[pair(a, 1, b)], [pair(-d, 1, -c)]];
      case 10: return [[pair(1, 1, b, 4), pair(-1, a, -c, 3)], [pair(1, 1, -d, 6)]];
      case 11: return [[pair(1, a, -b, a + 1)], [atom(c, true)]];
      case 12: return [[pair(1, 1, b, 2 * d), pair(-1, a, -c, 2 * d)], [pair(1, 1, -b, d)]];
    }
  }

  function start(which = 3, sides = examples[which]) {
    return {which, original: sides, sides, letter: which === 6 ? 'p' : 'x', history: [],
      selected: '', multiplier: '', trial: '', operation: null, detail: null, error: null, errorInfo: null};
  }
  const sameTerms = (a, b) => a.length === b.length && a.every((term, i) =>
    same(term.coefficient, b[i].coefficient) && term.variable === b[i].variable &&
    (!term.terms || (b[i].terms && sameTerms(term.terms, b[i].terms))));
  const reset = s => start(s.which, s.original);
  const errors = {
    unlike: ['常數和含未知數的項不可合併。試代入兩個不同的數，比較結果。', 'A constant and a variable term are unlike. Compare them at two different values.'],
    level: ['這個因數只可直接乘它所管的那一層。把內括號連同它的因數當作一項。', 'Use the factor on its own level. Treat the inner bracket and its factor as one term.'],
    inner: ['括號內的一項仍受外面的因數影響。先分配，或移動整組。', 'The outer factor still applies to that term. Distribute first or move the whole group.'],
    scope: ['先拆括號，或把整組連同符號移到另一邊。', 'Expand the bracket or move the entire group with its sign to the other side.'],
    side: ['在同一邊可把一項拖到它的同類項上。', 'On the same side, drop a term onto a like term.'],
    zeroMultiply: ['兩邊同乘 0 會得到 0 = 0，任何數都符合，原來的限制就消失了。', 'Multiplying by zero gives 0 = 0. Every value would satisfy it.'],
    zeroDivide: ['除以 0 沒有定義。', 'Division by zero is undefined.'],
    integer: ['請填一個整數，例如 2 或 −3。', 'Enter an integer such as 2 or −3.'],
    unit: ['乘或除以 1，兩邊的式子不變。', 'Multiplying or dividing by 1 leaves both sides unchanged.'],
    clear: ['目前各項已沒有分母需要消去。', 'There are no denominators left to clear.'],
    denominator: ['分母可填 1 至 12 的整數，括號內的項請用整數。', 'Use a denominator from 1 to 12 and integers inside brackets.'],
    range: ['係數請用 −9 至 9 的整數，常數請用 −24 至 24 的整數。', 'Choose integer coefficients from −9 to 9 and integer constants from −24 to 24.'],
    unique: ['這樣改會令兩邊的未知項互相抵消。請保留一個唯一解。', 'The variable terms would cancel across the two sides. Keep a unique solution.'],
    large: ['數值過大，請用較小的整數或先約分。', 'These numbers are too large. Try a smaller integer or simplify first.']
  };
  const clean = s => ({...s, selected: '', error: null, errorInfo: null});
  const reject = (s, error, errorInfo = null) => ({...clean(s), error, errorInfo});
  function update(s, sides, operation, detail) {
    // Stop a sequence of very large multipliers from growing the display
    // without limit. Calculations and substitution always remain exact.
    if (sides.flat().some(t => t.coefficient.some(n => String(n < 0n ? -n : n).length > 12))) return reject(s, 'large');
    return {...clean(s), sides, operation, detail,
      history: [...s.history, {sides: s.sides, operation, detail}]};
  }

  // A whole group, its factor and its first element have distinct keys.
  // 0:2 denotes the third left term, 0:2:0 its factor and 0:2:i0 its first child.
  function address(key) {
    if (typeof key !== 'string' || !/^[01]:(?:0|[1-9]\d*)(?::i(?:0|[1-9]\d*))*(?::0)?$/.test(key)) return null;
    const [side, index, ...parts] = key.split(':');
    const factor = parts.at(-1) === '0';
    if (factor) parts.pop();
    const path = [Number(index), ...parts.map(part => Number(part.slice(1)))];
    return {side: Number(side), path, factor, index: path.at(-1), parent: path.slice(0, -1)};
  }
  function child(terms, path) {
    return path.reduce((list, index) => list?.[index]?.terms, terms);
  }
  function at(sides, key) {
    const p = address(key);
    if (!p) return null;
    const term = child(sides[p.side], p.parent)?.[p.index];
    return p.factor && !term?.terms ? null : term || null;
  }
  function replace(terms, path, mutate) {
    const next = terms.slice();
    if (path.length) {
      const [index, ...tail] = path;
      const group = next[index], inside = replace(group.terms, tail, mutate);
      if (inside.length) next[index] = {...group, terms: inside};
      else next.splice(index, 1);
    } else {
      mutate(next);
    }
    return nonzero(next);
  }

  function transfer(s, from, to) {
    if (!from || !to || from === to) return s;
    const src = address(from), dest = address(to), term = at(s.sides, from);
    const other = dest?.side ?? (/^[01]:side$/.test(to) ? Number(to[0]) : -1);
    const target = at(s.sides, to);
    if (!term || other === -1 || (dest && !target)) return s;
    const {side, parent, index} = src;
    const detail = {from, to, side, index, term, other, target};
    const fail = code => reject(s, code, detail);
    const sides = s.sides.slice();

    if (src.factor) {
      const whole = from.slice(0, -2);
      if (to !== whole && (!dest || dest.factor || side !== other || String(src.path) !== String(dest.parent))) return fail('level');
      const part = to === whole || term.terms.length === 1 ? null : dest.index;
      const result = part === null ? term.terms.map(t => multiply(t, term.coefficient)) :
        [multiply(term.terms[part], term.coefficient)];
      const remaining = part === null ? [] : term.terms.filter((_, i) => i !== part);
      if (remaining.length) result.push({...term, terms: remaining});
      sides[side] = replace(sides[side], parent, list => list.splice(index, 1, ...result));
      return update(s, sides, 'distribute', {...detail, result, part});
    }

    if (parent.length && (other !== side || !dest || String(parent) !== String(dest.parent))) return fail('inner');
    if (other !== side) {
      if (dest?.factor || dest?.parent.length) return fail('level');
      const result = multiply(term, frac(-1));
      sides[side] = sides[side].filter((_, i) => i !== index);
      sides[other] = [...sides[other], result];
      return update(s, sides, 'move', {...detail, result});
    }
    if (!dest) return fail('side');
    if (dest.factor || String(parent) !== String(dest.parent)) return fail('level');
    if (term.terms || target.terms) return fail('scope');
    if (term.variable !== target.variable) return fail('unlike');
    const result = {...target, coefficient: calc('+', target.coefficient, term.coefficient)};
    sides[side] = replace(sides[side], parent, list => {
      list[dest.index] = result;
      list.splice(index, 1);
    });
    return update(s, sides, 'combine', {...detail, result, part: dest.index});
  }
  const canDrop = (s, from, to) => transfer(s, from, to).sides !== s.sides;

  function lcm(sides) {
    // Every fractional multiplier lives at the top level. Editable inner
    // coefficients stay integral so clearing cannot count a numerator twice.
    return sides.flat().reduce((multiple, term) => {
      const d = term.coefficient[1];
      return frac(multiple, d)[0] * d;
    }, 1n);
  }
  function omitted(s) {
    const k = lcm(s.sides);
    if (k === 1n || !s.sides.flat().some(t => t.coefficient[1] === 1n)) return null;
    return s.sides.map(terms => terms.map(t => t.coefficient[1] === 1n ? t : multiply(t, frac(k))));
  }
  function check(s, raw = s.trial) {
    const value = Array.isArray(raw) ? raw : N.parse(raw);
    if (!value) return null;
    const both = sides => sides.map(terms => evaluate(terms, value));
    return {value, original: both(s.original), current: both(s.sides)};
  }
  const integerInput = raw => {
    const text = String(raw).trim().replace(/^−/, '-');
    return text.length <= 14 && /^[+-]?\d+$/.test(text) ? BigInt(text) : null;
  };
  function scale(s, key) {
    const operand = key === 'clear' ? lcm(s.sides) : integerInput(s.multiplier);
    if (operand === null) return reject(s, 'integer');
    if (!operand) return reject(s, key === 'divide' ? 'zeroDivide' : 'zeroMultiply');
    if (operand === 1n) return reject(s, key === 'clear' ? 'clear' : 'unit');
    const factor = key === 'divide' ? frac(1, operand) : frac(operand);
    const sides = s.sides.map(terms => {
      const scaled = terms.map(term => multiply(term, factor));
      // A common outside multiplier has cancelled. Leave the terms inside
      // available for the teacher to move individually on the next line.
      if (key === 'divide' && scaled.length === 1 && scaled[0].terms && same(scaled[0].coefficient, frac(1))) {
        return scaled[0].terms;
      }
      return scaled;
    });
    return update(s, sides, key === 'divide' ? 'divide' : 'multiply', {factor, operand, all: lcm(sides) === 1n});
  }
  function edit(s, value) {
    const [key, numerator, denominator = '1'] = String(value).split('|');
    const term = at(s.original, key);
    if (!term) return s;
    const {side, parent, index} = address(key);
    const n = integerInput(numerator), d = integerInput(denominator);
    const limit = term.variable || term.terms ? 9n : 24n;
    if (n === null || n < -limit || n > limit) return reject(s, 'range');
    if (!d || d < 1n || d > 12n || (parent.length && d !== 1n)) return reject(s, 'denominator');
    const coefficient = frac(n, d);
    if (same(coefficient, term.coefficient)) return s.error ? clean(s) : s;
    const sides = s.original.slice();
    sides[side] = replace(sides[side], parent, list => {
      list[index] = {...term, coefficient};
    });
    if (same(affine(sides[0])[0], affine(sides[1])[0])) return reject(s, 'unique');
    return start(s.which, sides);
  }
  function equationAction(s, key, value) {
    switch (key) {
      case 'form': return examples[Number(value)] ? start(Number(value)) : s;
      case 'fresh': {
        const sides = newSides(s.which);
        // Avoid silently resetting the work to the same question. The two
        // fixed draws always differ for every family, even in seeded tests.
        const repeated = pair => pair.every((terms, i) => sameTerms(terms, s.original[i]));
        if (!repeated(sides)) return start(s.which, sides);
        const alternate = newSides(s.which, () => 0);
        return start(s.which, repeated(alternate) ? newSides(s.which, () => .9) : alternate);
      }
      case 'reset': return reset(s);
      case 'edit': return edit(s, value);
      case 'cancel': return clean(s);
      case 'picked':
        if (s.selected === value) return clean(s);
        if (s.selected) return transfer(s, s.selected, value);
        return at(s.sides, value) ? {...clean(s), selected: value} : s;
      case 'send': return transfer(s, s.selected, value);
      case 'drop': return transfer(s, ...String(value).split('|'));
      case 'trial': return {...s, trial: String(value)};
      case 'multiplier': return {...clean(s), multiplier: String(value)};
      case 'multiply':
      case 'divide':
      case 'clear': return scale(s, key);
      default: return s;
    }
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
      modules: [{title: ['等價變換','Equivalent transformations'], initial: () => start(0),
        render: (s, u) => root.S1EquationView.render(s, u), act: equationAction,
        reset, resetPresentationOn: ['fresh', 'form', 'edit'],
        presentationActions: ['trial', 'multiplier', 'cancel'], canDrop}], generate: equationQuestion},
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
  root.S1EquationBoard = {
    makeEquation, start, reset, transfer, canDrop, equationAction, equation, evaluate, affine, powerSolution,
    examples, notation, newSides, errors, atom, group, number, termMarkup, sideMarkup, substitution,
    multiply, minus, at, lcm, omitted, check
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = {
    ...root.S1EquationBoard, chapter, consecutive, quantity
  };
})(globalThis);
