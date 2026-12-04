const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../assets/shared/math-renderer.js');
require('../assets/s1-planar-geometry.js');
require('../assets/algebra.js');
require('../assets/polynomial-operations.js');
require('../assets/s3-factor-products.js');
const section = require('../assets/s3-basic-factorization.js');
const workshop = section.modules[0], {target, grouping, identity} = section.models;
const {term} = globalThis.Algebra;
const act = (s, key, value) => workshop.act(s, key, value);
const use = (s, tool) => act(s, 'tool', tool);
const scenario = kind => act(workshop.initial(), 'scenario', kind);
const put = (s, pattern, a, b) => act(act(act(s, 'pattern', pattern), 'a', a), 'b', b);
const evalTerms = (terms, x, y) => terms.reduce((sum, t) => sum + t.n * x ** t.x * y ** t.y, 0);

function verifyProduct(s) {
  // These targets and products are at most quadratic in each variable. Three values on each
  // axis determine all their coefficients by polynomial interpolation.
  for (const x of [-2, 0, 3]) for (const y of [-5, 1, 4]) {
    const value = s.product.reduce((n, f) => n * evalTerms(f, x, y), s.outer);
    assert.equal(value + 0, evalTerms(target(s), x, y) + 0);
  }
}

test('both signed extractions require a valid integer and selection of the remaining bracket', () => {
  const start = use(workshop.initial(), 'common');
  const bad = act(act(start, 'factor', 5), 'apply');
  assert.equal(bad.phase, 'start');
  assert.equal(bad.notice, 'indivisible');
  assert.deepEqual(target(bad), [term(12, 2), term(-75)]);
  for (const f of [-3, 3]) {
    let s = act(act(bad, 'factor', f), 'apply');
    assert.equal(s.outer, f);
    assert.equal(s.selected, null);
    assert.equal(act(s, 'finished').notice, 'remaining');
    assert.equal(use(s, 'identity').notice, 'select');
    s = use(act(s, 'target', 'inside'), 'identity');
    const wrong = put(s, 'difference', '2x', '3y');
    assert.equal(act(wrong, 'apply').phase, 'inside');
    s = act(put(s, 'difference', ...(f < 0 ? ['5', '2x'] : ['2x', '5'])), 'apply');
    assert.equal(s.phase, 'done');
    verifyProduct(s);
    verifyProduct(act(s, 'swap'));
    if (s.outer < 0) {
      const moved = act(s, 'absorb');
      assert.equal(moved.outer, 3);
      verifyProduct(moved);
    }
  }
});

test('all signed groupings preserve four originals, including unsuccessful pairings and opposite brackets', () => {
  const start = use(scenario('groups'), 'group');
  const matches = new Set(['01', '23', '02', '13']);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (i !== j) {
    for (const a of [1, -1]) for (const b of [1, -1]) {
      let s = act(act(start, 'drop', i + '|first'), 'card', j);
      if (a < 0) s = act(s, 'row-sign', 0);
      if (b < 0) s = act(s, 'row-sign', 1);
      assert.equal(act(s, 'drop', i + '|first'), s);
      const extra = [0, 1, 2, 3].find(k => !s.chosen.includes(k));
      assert.deepEqual(act(s, 'card', extra).chosen, [i, j]);
      s = act(s, 'apply');
      const {rows} = grouping(s);
      assert.equal(s.phase, 'grouped');
      for (const x of [0, 1, 4]) for (const y of [-3, 0, 2]) {
        const got = rows.reduce((n, row) => n + evalTerms([row.factor], x, y) * evalTerms(row.inside, x, y), 0);
        assert.equal(got, 6 * x * x + 9 * x - 4 * x * y - 6 * y);
      }
      const final = act(s, 'combine');
      if (matches.has([i, j].sort().join(''))) {
        assert.equal(final.phase, 'done'); verifyProduct(final);
      } else {
        assert.equal(final.phase, 'grouped');
        assert.equal(final.notice, 'unequal');
        assert.deepEqual(act(final, 'drop', j + '|rest').chosen, [i]);
      }
    }
  }
});

test('varying the middle term tests an identity without changing the end terms or the trial bases', () => {
  let s = put(use(scenario('square'), 'identity'), 'minus', '5x', '3y');
  const completed = act(s, 'apply');
  const signed = act(put(s, 'plus', '−5x', '3y'), 'apply');
  assert.equal(signed.phase, 'done');
  verifyProduct(signed);
  assert.equal(completed.phase, 'done'); verifyProduct(completed);
  s = act(completed, 'middle', -31);
  assert.equal(s.product, null);
  assert.deepEqual(identity(s).error, {term: term(-31, 1, 1), got: -30, needed: -31});
  assert.equal(act(s, 'apply').phase, 'start');
  s = act(s, 'middle', 30);
  assert.equal(identity(s).error.needed, 30);
  const plus = act(act(s, 'pattern', 'plus'), 'apply');
  assert.equal(plus.phase, 'done'); verifyProduct(plus);
});

function parseSum(text, letters, values) {
  return text.match(/[+-]?[^+-]+/g).reduce((sum, mono) => {
    const signed = mono[0] === '-' ? -1 : 1;
    let v = signed * Number(mono.match(/^[+-]?(\d+)/)?.[1] || 1);
    for (let i = 0; i < letters.length; i++) {
      const at = mono.indexOf(letters[i]);
      if (at >= 0) v *= values[i] ** (mono[at + 1] === '²' ? 2 : 1);
    }
    return sum + v;
  }, 0);
}

test('5,000 generated original questions agree with independent expansion from visible givens', () => {
  let seed = 451;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const kind of ['extract', 'square', 'group', 'difference', 'nested']) {
    for (let i = 0; i < 1000; i++) {
      const q = section.generate(random, 2, kind);
      const clean = text => text.replace(/<sup>2<\/sup>/g, '²').replace(/<[^>]+>/g, '').replace(/\s/g, '').replace(/−/g, '-');
      const original = clean(q.figure({math: x => x})), answer = clean(q.answer);
      const [, outside, left, right] = answer.match(/^(\d*)\(([^()]+)\)\(([^()]+)\)$/);
      const nested = original.match(/^(\d+)-\(([^()]+)\)²$/);
      const letters = q.data.letters;
      for (const x of [-1, 0, 2]) for (const y of [0, 1, 3]) {
        const values = [x, y];
        const wanted = nested ? +nested[1] - parseSum(nested[2], letters, values) ** 2 : parseSum(original, letters, values);
        const got = Number(outside || 1) * parseSum(left, letters, values) * parseSum(right, letters, values);
        assert.equal(wanted + 0, got + 0, q.answer);
      }
      assert.ok(q.grade(q.answer));
      assert.ok(q.grade(outside + '(' + right + ')(' + left + ')'));
      assert.equal(q.grade(q.answer + ' surprise'), false);
    }
  }
  const q = section.practice(random, 1);
  assert.ok(q.grade('-2(5-2u)(2u+5)'));
  assert.match(q.diagnose('(2u-5)(2u+5)')[1], /numerical factor/);
  assert.match(q.diagnose('2(4u²-25)')[1], /equivalent/);
  assert.match(q.diagnose('2(2u+5)²')[1], /coefficient/);
  const grouped = section.practice(random, 1);
  assert.ok(grouped.grade('(3b-2)(3+2a)'));
  const nested = section.practice(random, 2);
  assert.ok(nested.grade('(7-2u+v)(7+2u-v)'));
  assert.equal(nested.grade('(7-2u-v)(7+2u-v)'), false);
});
