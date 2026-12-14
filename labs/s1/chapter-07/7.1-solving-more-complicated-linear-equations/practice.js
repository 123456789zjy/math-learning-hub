(function (root) {
  'use strict';

  const E = root.S1EquationBoard || require('../../../../assets/s1-chapter-07.js');
  const N = root.SchoolNumbers || require('../../../../assets/shared/number-engine.js');
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer.js');
  const {atom, group, number, evaluate, multiply, termMarkup} = E;
  const {calc, frac, parse, same} = N;
  const levels = [['collect', 'balance'], ['brackets', 'mixed'], ['nested', 'three']];
  const hints = {
    collect: ['在同一邊找出兩個含相同字母的項。把係數連同符號相加。', 'Find two terms with the same letter on one side. Add their signed coefficients.'],
    balance: ['選一邊保留未知數。要消去另一邊的未知項，兩邊要同加或同減甚麼？',
      'Pick a side for the unknown. What can you add to or subtract from both sides to cancel the other variable term?'],
    brackets: ['每個括號外的因數要乘多少項？留意負號。', 'How many terms does each factor multiply? Track the minus sign.'],
    mixed: ['找分母的公倍數。兩邊哪些項沒有分母？它們也要乘嗎？',
      'Find a common multiple. Which terms have no visible denominator? Do they need to be multiplied too?'],
    nested: ['先看內括號。拆開後，外面的因數還管着哪些項？',
      'Start with the inner brackets. Which terms are still multiplied by the outer factor?'],
    three: ['清分母前，先圈起每個完整分子。減號影響哪幾項？',
      'Circle each whole numerator before clearing denominators. Which terms does the minus sign affect?']
  };
  const symbol = c => atom(c, true);
  const negate = term => multiply(term, frac(-1));
  const shift = (terms, i) => terms.slice(0, i).concat(terms.slice(i + 1));
  const mapSides = (sides, fn) => sides.map(terms => terms.map(fn));
  const isConstant = term => !term.variable && !term.terms;
  const pick = (r, list) => list[Math.floor(r() * list.length)];

  // Templates deliberately vary the location of the leading sign and of the unknown.
  function draw(r, kind) {
    const flip = () => r() < .5;
    const signed = (min = 1, max = 6) => (flip() ? -1 : 1) * (min + Math.floor(r() * (max - min + 1)));
    const order = (a, b) => flip() ? [b, a] : [a, b];
    const inside = () => {
      const terms = order(symbol(signed(1, 3)), atom(signed()));
      return terms[0].coefficient[0] < 0n ? terms.map(negate) : terms;
    };
    switch (kind) {
      case 'collect':
        return order([symbol(signed()), atom(signed()), symbol(signed())], order(symbol(signed()), atom(signed(1, 12))));
      case 'balance':
        return order(order(symbol(signed()), atom(signed(1, 12))), order(symbol(signed()), atom(signed(1, 12))));
      case 'brackets':
        return order([group(signed(2, 5), inside())], [group(signed(2, 5), inside())]);
      case 'mixed': {
        const [a, b] = pick(r, [[2, 3], [3, 4], [4, 6], [3, 6], [2, 5]]);
        return order(order(group(1, inside(), a), atom(signed())), order(group(-1, inside(), b), atom(signed())));
      }
      case 'nested':
        return order([group(signed(2, 4), order(symbol(signed(1, 5)), group(signed(2, 4), [symbol(1), atom(signed())])))],
          [atom(signed(1, 24))]);
      case 'three': {
        const [a, b, c] = pick(r, [[4, 3, 6], [3, 4, 6], [5, 3, 6], [2, 3, 6], [5, 4, 10], [4, 6, 8]]);
        return order([group(1, inside(), a), group(-1, inside(), b)], [group(1, inside(), c)]);
      }
    }
  }

  function expand(term) {
    return term.terms ? term.terms.map(t => multiply(t, term.coefficient)) : [term];
  }

  // The first row keeps separate terms so one changed constant is visible in the foil.
  function firstStep(kind, sides) {
    const [left, right] = sides;
    let valid, other, why, clue;
    if (kind === 'collect' || kind === 'balance') {
      const i = left.findIndex(isConstant), c = left[i];
      valid = [shift(left, i), [...right, negate(c)]];
      other = [valid[0], [...right, c]];
      const k = number(c.coefficient[0] < 0n ? E.minus(c.coefficient) : c.coefficient);
      why = c.coefficient[0] < 0n ? ['兩邊同加 ' + math(k), 'Add ' + math(k) + ' to both sides'] :
        ['兩邊同減 ' + math(k), 'Subtract ' + math(k) + ' from both sides'];
      clue = ['兩邊同加左邊常數的相反數，左邊的常數便抵消。', 'Add the opposite of the left constant to both sides to cancel it on the left.'];
    } else if (kind === 'brackets') {
      valid = sides.map(side => side.flatMap(expand));
      other = [valid[0].map((t, i) => isConstant(t) ? left[0].terms[i] : t), valid[1]];
      why = ['兩邊分別拆括號', 'Expand the brackets on each side'];
      clue = ['左邊括號外的因數也要乘常數。', 'The factor outside the left bracket must also multiply its constant.'];
    } else if (kind === 'nested') {
      valid = mapSides(sides, t => t.terms ? {...t, terms: t.terms.flatMap(expand)} : t);
      other = valid.map((side, i) => side.map(t => t.terms ? {...t, terms: t.terms.map(inner =>
        isConstant(inner) ? sides[i][0].terms.find(k => k.terms).terms[1] : inner)} : t));
      why = ['只拆內括號', 'Expand just the inner brackets'];
      clue = ['內括號的常數也要乘內括號外的因數，再處理外層。', 'Multiply the inner constant by the inner factor before handling the outer brackets.'];
    } else {
      const multiple = E.lcm(sides);
      valid = mapSides(sides, term => multiply(term, frac(multiple)));
      why = ['兩邊每一項同乘', 'Multiply every term on both sides by', String(multiple)];
      if (kind === 'mixed') {
        other = [valid[0].map((t, i) => isConstant(t) ? left[i] : t), valid[1]];
        clue = ['左邊的整數項也要乘同一個公倍數。', 'The integer on the left must also be multiplied by the common multiple.'];
      } else {
        other = mapSides(valid, t => t.coefficient[0] < 0n ?
          {...t, terms: t.terms.map(inner => isConstant(inner) ? negate(inner) : inner)} : t);
        clue = ['減號仍在括號外，不能另改括號內常數的符號。', 'The minus sign is still outside the brackets. Keep the sign of the constant inside.'];
      }
    }
    return {valid, other, why, clue};
  }

  function route(first) {
    const steps = [{sides: first.valid, why: first.why}];
    let line = first.valid;
    function record(next, why) {
      steps.push({sides: next, why});
      line = next;
    }
    if (line.some(side => side.some(t => t.terms))) {
      record(line.map(side => side.flatMap(expand)), ['把外面的因數逐項分配', 'Distribute each factor to every term inside']);
    }
    const [left, right] = line;
    const variables = terms => terms.filter(t => t.variable);
    const constants = terms => terms.filter(isConstant);
    if (constants(left).length || variables(right).length) {
      record([[...variables(left), ...variables(right).map(negate)],
        [...constants(right), ...constants(left).map(negate)]],
      ['移項，未知項放左邊，常數放右邊', 'Transpose variable terms to the left and constants to the right']);
    }
    const [a,,,d] = line.flatMap(E.affine);
    if (line.some(side => side.length > 1)) {
      record([[{coefficient: a, variable: true}], [{coefficient: d, variable: false}]],
        ['在各邊合併同類項', 'Collect like terms on each side']);
    }
    if (!same(a, frac(1))) {
      record([[symbol(1)], [{coefficient: calc('÷', d, a), variable: false}]],
        ['兩邊同除以', 'Divide both sides by', number(a)]);
    }
    return steps;
  }

  // Verify the constructed route independently by evaluating the original and
  // each proposed line directly at the solution and at a different value.
  function holds(sides, x) {
    const value = terms => terms.reduce((sum, t) =>
      calc('+', sum, calc('×', t.coefficient, t.terms ? value(t.terms) : t.variable ? x : frac(1))), frac(0));
    return same(...sides.map(value));
  }
  function parseAnswer(input, letter) {
    let raw = String(input ?? '').trim().replace(/[！-～]/g, c => c.normalize('NFKC')).replace(/[−–]/g, '-');
    raw = raw.replace(new RegExp('^' + letter + '\\s*=\\s*'), '');
    // Normalising a whole string would turn 1½ into 11/2 and 2³ into 23.
    if (/^[+-]?[¼½¾⅐-⅞]$/.test(raw)) raw = raw.normalize('NFKC');
    return parse(raw.replace(/⁄/g, '/'));
  }

  const math = html => '<span class="math">' + html + '</span>';
  const reason = (ui, [zh, en, operand]) => ui.t(zh, en) + (operand ? ' ' + math(operand) : '');
  function display(sides, letter) {
    return '<span class="math eq71-line">' + sides.map(side =>
      side.map((t, i) => '<span>' + termMarkup(t, i, letter) + '</span>').join(' ') || '0').join(' = ') + '</span>';
  }
  function checkRow(ui, sides, letter, value) {
    const [a, b] = sides.map(terms => evaluate(terms, value));
    const left = ui.t('左邊', 'Left'), right = ui.t('右邊', 'Right');
    return '<div class="eq71-check"><div>' + ui.t('代回原式', 'Substitute in the original') + '　' +
      math(M.variable(letter) + ' = ' + number(value)) + '</div>' +
      '<div class="eq71-values"><span>' + left + ' ' + math(number(a)) + '</span>' + math(same(a, b) ? '=' : '≠') +
      '<span>' + right + ' ' + math(number(b)) + '</span></div></div>' +
      '<details class="eq71-substitution"><summary>' + ui.t('逐邊代入', 'See both substitutions') + '</summary>' +
      sides.map((terms, i) => '<div>' + (i ? right : left) + '　' +
        math(E.substitution(terms, value) + ' = ' + number(i ? b : a)) + '</div>').join('') + '</details>';
  }

  function build(kind, sides, letter, correct) {
    const answer = E.powerSolution(sides);
    const first = firstStep(kind, sides);
    const steps = route(first), wrong = first.other;
    const valid = line => holds(line, answer) && !holds(line, calc('+', answer, frac(1)));
    if (!valid(sides) || !steps.every(step => valid(step.sides)) || holds(wrong, answer)) {
      throw new Error('The equation route failed independent substitution');
    }
    const candidates = correct === 'A' ? [first.valid, wrong] : [wrong, first.valid];
    return {
      kind, letter, sides, answer, correct, candidates, steps, retry: true,
      prompt: ['解方程。可用整數、分數或準確小數作答。', 'Solve the equation. Use an integer, a fraction or an exact decimal.'],
      hint: hints[kind],
      grade: input => same(parseAnswer(input, letter), answer),
      figure(ui) {
        return '<div class="stage eq71-question" data-equation-practice="' + kind + '">' + display(sides, letter) + '</div>' +
          '<details data-equation-compare><summary>' + ui.t('比較兩個下一步', 'Compare two possible next steps') + '</summary>' +
          '<p>' + ui.t('哪一行保留原來的解？另一行的第一處錯誤在哪裏？', 'Which line keeps the original solution? Find the first error in the other line.') + '</p>' +
          candidates.map((candidate, i) => '<div class="eq71-option"><b>' + (i ? 'B' : 'A') + '</b>' + display(candidate, letter) + '</div>').join('') + '</details>';
      },
      diagnoseHtml(ui, draft) {
        const value = parseAnswer(draft, letter);
        if (!value) return ui.t('請輸入整數、準確小數或分數。分母不可為零。', 'Enter an integer, an exact decimal or a fraction with a nonzero denominator.');
        const advice = holds(wrong, value) ? first.clue : same(value, E.minus(answer)) ?
          ['檢查移項和最後同除時的正負號。', 'Check signs when transposing and when dividing both sides.'] :
          kind === 'collect' || kind === 'balance' ?
            ['合併後，未知數的係數是多少？最後兩邊應同除以哪個數？', 'What coefficient remains after collecting terms? Which number should divide both sides?'] :
            hints[kind];
        return checkRow(ui, sides, letter, value) + ui.text(advice);
      },
      solutionHtml(ui) {
        return '<div class="eq71-solution"><p>' + ui.t('其中一種解法', 'One possible solution') + '</p><ol>' +
          steps.map(step => '<li><div>' + display(step.sides, letter) + '<span class="eq71-why">' +
            reason(ui, step.why) + '</span></div></li>').join('') + '</ol>' +
          checkRow(ui, sides, letter, answer) +
          '<details><summary>' + ui.t('核對兩個下一步', 'Check the two candidate steps') + '</summary>' +
          '<b>' + correct + '</b>　' + ui.text(first.clue) + '</details></div>';
      }
    };
  }
  function practice(random, level) {
    const kind = pick(random, levels[level] || levels.flat());
    const letter = pick(random, ['x', 'p', 'y', 'm', 'n', 't']);
    const correct = pick(random, ['A', 'B']);
    let seed = 71;
    const fallback = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 96; i++) {
      // A constant random source can repeatedly draw the same degenerate equation.
      const sides = draw(i < 48 ? random : fallback, kind);
      const [a,,c] = sides.flatMap(E.affine);
      if (same(a, c)) continue;
      const [n, d] = E.powerSolution(sides);
      if (d <= 24n && n >= -96n && n <= 96n) return build(kind, sides, letter, correct);
    }
    throw new Error('Could not construct a unique solution in range');
  }
  root.S1Labs[7].sections[0].practice = practice;
  if (typeof module !== 'undefined' && module.exports) module.exports = {practice, levels, build};
})(globalThis);
