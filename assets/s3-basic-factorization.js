/* S3 1.1: choose a bracket, transform it, and compare exact integer coefficients. */
(function (root) {
  'use strict';
  const A = root.Algebra, O = root.PolynomialOperations, P = root.S1Planar, M = root.MathRenderer;
  const T = A.term, check = root.S3FactorProducts;
  const operations = {common: ['公因式', 'Common factor'], group: ['分組', 'Group'], identity: ['恆等式', 'Identity']};
  const cases = {extract: ['算式 A', 'Expression A'], groups: ['算式 B', 'Expression B'], square: ['算式 C', 'Expression C']};
  const bases = {'2x': T(2, 1), '5': T(5), '5x': T(5, 1), '3y': T(3, 0, 1), '3x': T(3, 1), '2y': T(2, 0, 1)};
  for (const [label, term] of Object.entries(bases)) bases['−' + label] = O.negate(term);
  const patterns = {difference: 'a² − b²', minus: '(a − b)²', plus: '(a + b)²'};
  const factors = [2, 3, -3, 5, -5];
  const initial = (scenario = 'extract') => ({
    scenario, m: -30, tool: null, selected: 'whole', outer: 1, phase: 'start', trialFactor: null,
    chosen: [], signs: [1, 1], pattern: '', a: '', b: '', product: null, notice: ''
  });
  const target = s => s.scenario === 'extract' ? [T(12, 2), T(-75)] : s.scenario === 'groups'
    ? [T(6, 2), T(9, 1), T(-4, 1, 1), T(-6, 0, 1)] : [T(25, 2), T(s.m, 1, 1), T(9, 0, 2)];
  const negate = terms => terms.map(O.negate);
  const scale = (terms, n) => terms.map(t => ({...t, n: t.n * n}));
  const multiply = (a, b) => O.simplify(a.flatMap(x => b.map(y => O.multiply(x, y))));
  const current = s => target(s).map(t => ({...t, n: t.n / s.outer}));
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const coeff = (terms, term) => terms.find(t => O.like(t, term))?.n || 0;
  function mismatch(actual, expected) {
    const left = O.simplify(actual), right = O.simplify(expected);
    const term = [...right, ...left].find(t => coeff(left, t) !== coeff(right, t));
    return term && {term, got: coeff(left, term), needed: coeff(right, term)};
  }

  function grouping(s) {
    if (s.chosen.length !== 2) return null;
    const terms = target(s), rest = [0, 1, 2, 3].filter(i => !s.chosen.includes(i));
    const rows = [s.chosen, rest].map((ids, i) => {
      const pair = ids.map(id => terms[id]);
      const lead = O.simplify(pair)[0];
      const factor = T(Math.sign(lead.n) * s.signs[i] * gcd(pair[0].n, pair[1].n),
        Math.min(pair[0].x, pair[1].x), Math.min(pair[0].y, pair[1].y));
      const inside = pair.map(t => T(t.n / factor.n, t.x - factor.x, t.y - factor.y));
      return {factor, inside};
    });
    const [first, second] = rows;
    const sign = check.equal(first.inside, second.inside) ? 1 : check.equal(first.inside, negate(second.inside)) ? -1 : 0;
    const product = sign ? [first.inside, [first.factor, {...second.factor, n: second.factor.n * sign}]] : null;
    return {rows, product};
  }

  function identity(s) {
    if (!s.pattern || !s.a || !s.b) return null;
    const a = bases[s.a], b = bases[s.b], minus = [a, O.negate(b)], plus = [a, b];
    const product = s.pattern === 'difference' ? [minus, plus] : s.pattern === 'minus' ? [minus, minus] : [plus, plus];
    const expanded = multiply(...product);
    return {product, expanded, error: mismatch(expanded, current(s))};
  }

  function apply(s) {
    if (s.phase === 'done') return s;
    if (!s.selected) return {...s, notice: 'select'};
    if (s.tool === 'common') {
      if (s.trialFactor === null) return {...s, notice: 'factor'};
      if (current(s).some(t => t.n % s.trialFactor)) return {...s, notice: 'indivisible'};
      return {...s, phase: 'inside', outer: s.outer * s.trialFactor, tool: null, selected: null, notice: 'extracted'};
    }
    if (s.tool === 'group') {
      if (s.scenario !== 'groups') return {...s, notice: 'four'};
      const trial = grouping(s);
      if (!trial) return {...s, notice: 'pair'};
      const actual = trial.rows.flatMap(row => multiply([row.factor], row.inside));
      if (!check.equal(actual, target(s))) return s;
      return {...s, phase: 'grouped', notice: 'grouped'};
    }
    if (s.tool === 'identity') {
      const trial = identity(s);
      if (!trial) return {...s, notice: 'bases'};
      if (trial.error) return {...s, notice: 'unmatched'};
      return {...s, phase: 'done', product: trial.product, notice: 'matched'};
    }
    return s;
  }

  function changeCard(s, id, inFirst) {
    if (s.scenario !== 'groups' || s.tool !== 'group' || s.phase === 'done' || !Number.isInteger(id) || id < 0 || id > 3) return s;
    const had = s.chosen.includes(id);
    if (had === inFirst) return s;
    if (inFirst && s.chosen.length === 2) return {...s, notice: 'overflow'};
    const chosen = inFirst ? [...s.chosen, id] : s.chosen.filter(i => i !== id);
    return {...s, chosen, phase: 'start', notice: ''};
  }
  function act(s, key, value) {
    if (key === 'scenario' && Object.hasOwn(cases, value)) return value === s.scenario ? s : initial(value);
    if (key === 'middle' && s.scenario === 'square' && [-31, -30, 30].includes(Number(value))) {
      return Number(value) === s.m ? s : {...s, m: Number(value), phase: 'start', product: null, selected: 'whole', notice: ''};
    }
    if (key === 'target' && ((s.phase === 'inside' && value === 'inside') || (s.phase === 'start' && value === 'whole'))) {
      return s.selected === value ? s : {...s, selected: value, notice: ''};
    }
    if (key === 'tool' && Object.hasOwn(operations, value) && s.phase !== 'done') {
      if (!s.selected) return {...s, notice: 'select'};
      return {...s, tool: value, notice: '', phase: s.phase === 'grouped' ? 'start' : s.phase};
    }
    if (key === 'factor' && factors.includes(Number(value))) return {...s, trialFactor: Number(value), notice: ''};
    if ((key === 'a' || key === 'b') && (value === '' || Object.hasOwn(bases, value))) return {...s, [key]: value, notice: ''};
    if (key === 'pattern' && (value === '' || Object.hasOwn(patterns, value))) return {...s, pattern: value, notice: ''};
    if (key === 'card') return changeCard(s, Number(value), !s.chosen.includes(Number(value)));
    if (key === 'drop') {
      const [id, to] = String(value).split('|');
      return ['first', 'rest'].includes(to) ? changeCard(s, Number(id), to === 'first') : s;
    }
    if (key === 'row-sign' && ['0', '1'].includes(String(value))) {
      const signs = s.signs.slice();
      signs[Number(value)] *= -1;
      return {...s, signs, notice: ''};
    }
    if (key === 'apply') return apply(s);
    if (key === 'combine' && s.phase === 'grouped') {
      const {product} = grouping(s);
      if (!product || !check.equal(multiply(...product), target(s))) return {...s, notice: 'unequal'};
      return {...s, phase: 'done', product, notice: 'matched'};
    }
    if (key === 'swap' && s.product) return {...s, product: [...s.product].reverse()};
    if (key === 'absorb' && s.product && s.outer < 0) return {...s, outer: -s.outer, product: [negate(s.product[0]), s.product[1]]};
    if (key === 'finished') return {...s, notice: s.phase === 'done' ? 'complete' : s.phase === 'inside' ? 'remaining' : 'inspect'};
    return s;
  }

  const html = terms => O.show(terms);
  const bracket = terms => '(' + html(terms) + ')';
  const button = (key, value, markup, pressed, extra = '') => '<button type="button" class="term-card math" data-lab-action="' +
    key + '" data-value="' + value + '" aria-pressed="' + !!pressed + '" ' + extra + '>' + markup + '</button>';
  const controls = (...parts) => P.actions(parts.join(''));
  const para = (u, zh, en) => '<p class="lab-caption">' + M.escape(u.t(zh, en)) + '</p>';
  const output = (key, markup) => '<div data-lab-result data-evidence="' + key + '">' + markup + '</div>';
  const scalar = n => n === 1 ? '' : n === -1 ? '−' : M.number(n);
  function productHTML(outer, factors) {
    const same = check.equal(factors[0], factors[1]);
    return scalar(outer) + (same ? M.power(bracket(factors[0]), 2) : factors.map(bracket).join(''));
  }
  function rowHTML(rows) {
    return rows.map(({factor, inside}, i) => {
      const sign = factor.n < 0 ? '−' : i ? '+' : '';
      const absolute = {...factor, n: Math.abs(factor.n)};
      const prefix = absolute.n === 1 && !absolute.x && !absolute.y ? '' : A.display(absolute);
      return sign + ' ' + prefix + bracket(inside);
    }).join(' ');
  }
  const messages = {
    select: ['點選要處理的括號。', 'Select the bracket you want to work on.'],
    factor: ['先選擇要提出的有號因數。', 'Choose the signed factor you want to take out.'],
    indivisible: ['至少有一項不能整除，原式已保留。', 'At least one term is indivisible by that integer. The expression stays in place.'],
    extracted: ['已提出公因式。點選剩餘括號，或檢查是否已完成。', 'Common factor extracted. Select the remaining bracket, or check whether you have finished.'],
    bases: ['選擇恆等式及兩個基本項。', 'Choose a pattern and both base terms.'],
    unmatched: ['此乘積展開後與所選算式有異，試核對這一步。', 'The product expands to a different expression. Check this step to find the difference.'],
    matched: ['乘積展開後與原式相同。', 'The product expands to the original expression.'],
    four: ['這個分組工具讓你把四項分成兩對。試選另一種工具。', 'This grouping tool splits four terms into two pairs. Choose another tool here.'],
    pair: ['選擇兩個完整的有號項放入第一組。', 'Choose two whole signed terms for the first group.'],
    overflow: ['第一組已經有兩項，先移出其中一項再重新配對。', 'The first group already has two terms. Return one before choosing a different pair.'],
    grouped: ['觀察兩個括號，決定能否提出共同括號。', 'Inspect both brackets. Can you take out a common bracket?'],
    unequal: ['兩括號不同，整體變號亦不能配對。再試一個分組。', 'These brackets differ even after reversing every sign. Try a different pair.'],
    complete: ['各個非常數因式均已是整係數的一次原始因式。', 'Each variable factor is linear and its coefficients have no common factor greater than one.'],
    remaining: ['這一步保持等值。再看看括號內兩項的平方結構。', 'This step is equivalent. Inspect the squares still inside the bracket.'],
    inspect: ['能否提出一個公因式、配成共同括號，或使用恆等式？', 'Could a common factor, repeated bracket or identity still give a product?']
  };
  function nextHint(s) {
    if (s.phase === 'done') return messages.complete;
    if (s.scenario === 'extract') return s.phase === 'inside' ? messages.remaining :
      ['找一個能整除兩個係數的非單位整數。', 'Find a non-unit integer dividing both coefficients.'];
    if (s.scenario === 'groups') return ['先配成兩組，再比較所得括號。整組變號時，外面的乘數也要變號。', 'Compare the brackets left by two pairs. When every term in a bracket changes sign, its multiplier must change sign too.'];
    return ['平方的中間項來自兩個相等的交叉乘積。', 'The middle term of a square comes from two equal cross-products.'];
  }
  function coefficientRead(u, error) {
    const symbol = (error.term.x || error.term.y) ? A.display({...error.term, n: 1}) : '1';
    return para(u, '比較對應係數，依次為試算值及目標值。', 'Compare the coefficients, first in your expansion and then in the target.') +
      u.math(symbol + '　 ' + M.number(error.got) + ' ≠ ' + M.number(error.needed));
  }
  function evidence(s, u) {
    let detail = '';
    if (s.phase === 'done') detail = u.math(productHTML(s.outer, s.product) + ' = ' + html(scale(multiply(...s.product), s.outer)));
    else if (s.tool === 'identity' && identity(s)) {
      const trial = identity(s);
      detail = u.math(productHTML(1, trial.product) + ' = ' + html(trial.expanded)) +
        (trial.error ? coefficientRead(u, trial.error) : para(u, '每項的係數相同。', 'All corresponding coefficients match.'));
    } else if (s.tool === 'group' && grouping(s)) {
      const {rows, product} = grouping(s);
      detail = u.math(rowHTML(rows) + ' = ' + html(target(s))) + para(u, ...(product ?
        ['兩組有相同或整體相反的括號。', 'The brackets match up to an overall sign.'] : messages.unequal));
    } else if (s.tool === 'common' && s.trialFactor !== null) {
      const factors = current(s), bad = factors.find(t => t.n % s.trialFactor);
      detail = bad ? para(u, '此項的係數不能被選定因數整除。', 'This term’s coefficient is indivisible by the selected factor.') +
        u.math(A.display(bad) + '　 ' + M.fraction(M.number(bad.n), M.number(s.trialFactor))) :
        u.math(scalar(s.trialFactor) + bracket(factors.map(t => ({...t, n: t.n / s.trialFactor}))) + ' = ' + html(factors));
    } else if (s.phase === 'inside') detail = u.math(scalar(s.outer) + bracket(current(s)) + ' = ' + html(target(s)));
    else detail = para(u, '先選擇工具並建立想核對的步驟。', 'Choose a tool and build the step you want to check.');
    return output('check', detail);
  }
  function completeRoute(s, u) {
    if (s.scenario === 'extract') return u.math(html(target(s)) + ' = 3' + bracket([T(4, 2), T(-25)]) +
      ' = ' + productHTML(3, [[T(2, 1), T(-5)], [T(2, 1), T(5)]]));
    if (s.scenario === 'groups') {
      const {rows, product} = grouping({...s, chosen: [0, 1], signs: [1, 1]});
      return u.math(rowHTML(rows)) + u.math('= ' + productHTML(1, product));
    }
    if (s.m === -31) return para(u, '平方的中間係數應為 −30。此式不符合所試的完全平方模式。', 'The square would require a middle coefficient of −30. This expression does not fit that square pattern.');
    const f = [T(5, 1), T(Math.sign(s.m) * 3, 0, 1)];
    return u.math(html(target(s)) + ' = ' + productHTML(1, [f, f]));
  }
  function groupControls(s, u) {
    if (s.scenario !== 'groups') return para(u, ...messages.four);
    const terms = target(s), card = (term, id) => button('card', id, A.display(term, id !== 0), s.chosen.includes(id), 'data-object="' + id + '"');
    const tray = (id, names, cards) => '<div class="algebra-tray" data-receiver="' + id + '"><span>' + M.escape(u.t(...names)) +
      '</span>' + controls(...cards) + '</div>';
    return para(u, '點選或拖動兩張有號項卡到第一組。', 'Tap or drag two signed terms into the first group.') +
      tray('first', ['第一組', 'First group'], s.chosen.map(i => card(terms[i], i))) +
      tray('rest', ['其餘項', 'Remaining terms'], terms.map((t, i) => s.chosen.includes(i) ? '' : card(t, i)).filter(Boolean)) +
      (s.chosen.length === 2 ? controls(...[0, 1].map(i => u.button('row-sign',
        ['反轉第 ' + (i + 1) + ' 組內外的符號', 'Reverse signs in group ' + (i + 1)], i, s.signs[i] < 0))) : '');
  }
  function render(s, u) {
    const expr = s.phase === 'done' ? productHTML(s.outer, s.product) : s.phase === 'inside' ?
      scalar(s.outer) + button('target', 'inside', bracket(current(s)), s.selected === 'inside') : s.phase === 'grouped' ?
        rowHTML(grouping(s).rows) : button('target', 'whole', html(target(s)), s.selected === 'whole');
    let board = '<div data-factor-expression>' + u.math(expr) + '</div>';
    if (s.phase === 'done') {
      board += controls(u.button('swap', ['交換因式次序', 'Reverse factor order']), s.outer < 0 ? u.button('absorb', ['把負號移入第一個括號', 'Move the minus into the first bracket']) : '');
    }
    if (s.tool === 'group' && s.phase !== 'done') board += groupControls(s, u);
    let panel = u.select('scenario', ['選擇算式', 'Choose an expression'], s.scenario, Object.entries(cases));
    if (s.scenario === 'square') panel += u.select('middle', ['中間項係數', 'Middle coefficient'], s.m,
      [-31, -30, 30].map(n => [n, String(n).replace('-', '−')]));
    if (s.phase !== 'done') panel += controls(...Object.entries(operations).map(([key, title]) => u.button('tool', title, key, s.tool === key)));
    if (s.tool === 'common' && s.phase !== 'done') panel += para(u, '選擇要提出的有號因數。', 'Choose a signed factor.') +
      controls(...factors.map(n => button('factor', n, M.number(n), n === s.trialFactor)));
    if (s.tool === 'identity' && s.phase !== 'done') {
      const options = [['', ['選擇', 'Choose']], ...Object.keys(bases).map(key => [key, key])];
      panel += u.select('pattern', ['恆等式', 'Identity pattern'], s.pattern, [['', ['選擇', 'Choose']], ...Object.entries(patterns)]) +
        u.select('a', ['基本項 a', 'Base term a'], s.a, options) + u.select('b', ['基本項 b', 'Base term b'], s.b, options);
    }
    if (s.tool && s.phase !== 'done') panel += controls(s.phase === 'grouped' ?
      u.button('combine', ['提出共同括號', 'Take out the common bracket']) : u.button('apply', ['套用這一步', 'Apply this step']));
    if (s.notice) panel += '<p role="status">' + M.escape(u.t(...messages[s.notice])) + '</p>';
    if (s.phase !== 'start' || s.tool) panel += u.button('finished', ['已完全分解？', 'Is this completely factorized?']);
    panel += controls(u.reveal('check', ['核對這一步', 'Check this step'], ['收起核對', 'Hide step check']),
      u.reveal('hint', ['下一步提示', 'Show a next step'], ['收起提示', 'Hide next step']),
      u.reveal('route', ['顯示一個分解過程', 'Show one factorization'], ['收起分解過程', 'Hide factorization']));
    if (u.visible('check')) panel += evidence(s, u);
    if (u.visible('hint')) panel += output('hint', para(u, ...nextHint(s)));
    if (u.visible('route')) {
      panel += output('route', completeRoute(s, u));
      if (s.scenario === 'groups') panel += output('oral', para(u, '口頭遷移：哪個完整的括號可以從下式提出？', 'Oral transfer: which whole bracket can you take out of this expression?') +
        u.math('(2<i>u</i> − <i>v</i>)<i>M</i> − 5(2<i>u</i> − <i>v</i>)'));
    }
    return P.workspace(board, panel);
  }

  const workshop = {title: ['選擇分解步驟', 'Choose a factorization step'], fragment: 'factor-board', initial: () => initial(),
    resetPresentationOn: ['scenario'], canDrop: (s, from, to) => /^[0-3]$/.test(from) && ['first', 'rest'].includes(to) && s.tool === 'group', act, render};

  function namedHTML(terms, letters) {
    return html(terms).replace(/<i>([xy])<\/i>/g, (_, axis) => M.variable(letters[axis === 'x' ? 0 : 1]));
  }
  function plain(terms, letters) {
    return namedHTML(terms, letters).replace(/<sup>2<\/sup>/g, '²').replace(/<[^>]+>/g, '');
  }
  const levels = [['square', 'difference'], ['extract', 'group'], ['nested', 'group', 'extract']];
  function exercise(random, level, fixed, canonical = false) {
    const pick = values => values[P.integer(random, 0, values.length - 1)];
    const kind = fixed || pick(levels[level]);
    let letters = ['u', 'v'], left, right, scalar = 1, shown;
    const k = canonical ? 2 : pick([2, 3, 4, 5]), p = canonical ? 5 : pick([3, 5, 7]), sign = random() < .5 ? -1 : 1;
    if (kind === 'group') {
      letters = ['a', 'b'];
      left = [T(2, 1), T(canonical ? 3 : pick([3, 5, 7]))];
      right = [T(3, 0, 1), T(canonical ? -2 : sign * pick([1, 2, 4]))];
      shown = namedHTML(left.flatMap(a => right.map(b => O.multiply(a, b))), letters);
    } else if (kind === 'nested') {
      const c = canonical ? 7 : pick([4, 6, 7, 8]), inner = [T(2, 1), T(-1, 0, 1)];
      left = [T(c), ...negate(inner)]; right = [T(c), ...inner];
      shown = c ** 2 + ' − ' + M.power('(' + namedHTML(inner, letters) + ')', 2);
    } else {
      letters = kind === 'square' ? ['x', 'y'] : ['u', 'v'];
      if (kind === 'extract') scalar = k;
      left = [T(2, 1), kind === 'square' ? T(sign * p, 0, 1) : T(-p)];
      right = kind === 'square' ? left : [T(2, 1), T(p)];
    }
    const expected = scale(multiply(left, right), scalar);
    shown ||= namedHTML(expected, letters);
    const correct = (scalar === 1 ? '' : scalar) + '(' + plain(left, letters) + ')(' + plain(right, letters) + ')';
    const hint = ['先檢查每項的公因式，再檢查剩下的因式。可以用分配律核對。', 'Inspect factors shared by every term, then inspect each remaining factor. Use distribution to check.'];
    const diagnose = raw => {
      const tested = check.check(raw, expected, letters);
      if (tested.reason === 'syntax') return ['用括號輸入完整乘積，係數和變數須與題目一致。', 'Enter a product using brackets and the variables in the question.'];
      if (tested.reason === 'incomplete') return ['你的式子保持等值。至少一個因式仍可再分解或提出整數公因數。', 'Your expression is equivalent. A factor still splits further or has a common integer factor.'];
      if (scalar !== 1 && check.equal(scale(tested.actual, scalar), expected)) return ['括號的形狀正確，但原式的整體公因數還未放回。', 'The brackets have the right shape. Restore the numerical factor taken from the whole expression.'];
      const error = mismatch(tested.actual, expected);
      if (!error) return hint;
      const term = error.term.x || error.term.y ? plain([{...error.term, n: 1}], letters) : '1';
      return ['展開後，' + term + ' 的係數為 ' + error.got + '，原式需要 ' + error.needed + '。請檢查符號與乘數。',
        'After expansion, the coefficient of ' + term + ' is ' + error.got + '. The target needs ' + error.needed + '. Check the signs and multipliers.'];
    };
    const leftText = plain(left, letters), rightText = plain(right, letters);
    const reasoning = {
      group: ['把首兩項和末兩項分組，每組都含括號 (' + rightText + ')。提出後，組外的兩項組成 (' + leftText + ')。',
        'Pair the first two terms and the last two. Both groups contain (' + rightText + '), and their multipliers form (' + leftText + ').'],
      nested: ['把 (2u − v) 當作一個整體，利用平方差恆等式，再整理兩個括號的符號。',
        'Treat (2u − v) as one base in the difference of two squares, then distribute the signs in the two factors.'],
      extract: ['先提出公因數 ' + scalar + '，餘下兩項是平方差。', 'Take out the common factor ' + scalar + '. The remaining bracket is a difference of two squares.'],
      difference: ['兩項都是平方，符號相反，因此可用兩個基本項的和與差。', 'The two squared terms have opposite signs, giving the sum and difference of their bases.'],
      square: ['中間項是兩個有號基本項乘積的兩倍，兩個括號相同。', 'The middle term is twice the product of the signed bases, giving two identical brackets.']
    }[kind];
    return {data: {kind, letters, expected}, answer: correct, prompt: ['將下式在整數範圍內完全因式分解。', 'Factorize completely over the integers.'],
      figure: u => u.math(shown), grade: raw => check.check(raw, expected, letters).ok, diagnose, hint,
      solution: [reasoning[0] + ' 完全分解得 ' + correct + '。', reasoning[1] + ' The complete product is ' + correct + '.']};
  }
  const visits = [0, 0, 0];
  function practice(random, level) {
    const n = visits[level]++, family = levels[level][n % levels[level].length];
    return exercise(random, level, family, n < levels[level].length);
  }
  const section = {path: '1.1-basic-factorization', title: ['重溫基本因式分解', 'Revision on Basic Factorization'],
    modules: [workshop], generate: exercise, practice, models: {target, grouping, identity, mismatch}};
  root.S3BasicFactorSection = section;
  if (typeof module !== 'undefined' && module.exports) module.exports = section;
})(globalThis);
