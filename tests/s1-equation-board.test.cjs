const {test} = require('node:test');
const assert = require('node:assert/strict');
const B = require('../assets/s1-chapter-07.js');
const {chapter, start, equationAction: act, transfer, canDrop, at} = B;
const board = chapter.sections[0].modules[0];
const scale = (state, n, op = 'multiply') => act(act(state, 'multiplier', n), op);
const plain = s => B.equation(s.sides, s.letter).replace(/<\/?i>/g, '').replaceAll(' ', '');

// Derive the root from two samples, without using the application's fraction,
// linear coefficient or substitution functions.
const decimal = ([n, d]) => Number(n) / Number(d);
const evaluate = (terms, x) => terms.reduce((sum, t) => sum + decimal(t.coefficient) *
  (t.terms ? evaluate(t.terms, x) : t.variable ? x : 1), 0);
function infer(sides) {
  const diff = x => evaluate(sides[0], x) - evaluate(sides[1], x);
  const b = diff(0), a = diff(1) - b;
  assert.ok(Math.abs(a) > 1e-8, 'nonzero slope difference');
  return -b / a;
}
function near(a, b) {
  assert.ok(Math.abs(a - b) < 1e-8, a + ' ≈ ' + b);
}
function verify(state, root) {
  const lines = [...state.history.map(step => step.sides), state.sides];
  assert.equal(lines[0], state.original);
  for (const sides of lines) {
    near(infer(sides), root);
    near(evaluate(sides[0], root), evaluate(sides[1], root));
    near(decimal(B.powerSolution(sides)), root);
  }
}
function refused(state, candidate, reason) {
  assert.equal(candidate.sides, state.sides);
  assert.equal(candidate.history, state.history);
  assert.equal(candidate.original, state.original);
  assert.equal(candidate.error, reason);
  assert.equal(B.errors[reason].length, 2);
}

test('E71a–b. The two balance routes agree. Cancellation leaves an explicit zero.', () => {
  const s = board.initial();
  assert.equal(plain(s), '7x−2x+3=3x+11');
  assert.equal(s.multiplier, '');
  assert.equal(s.trial, '');
  assert.equal(s.selected, '');
  const picked = act(s, 'picked', '0:1');
  assert.equal(picked.sides, s.sides);
  assert.deepEqual(act(picked, 'cancel'), s);
  const combined = act(picked, 'picked', '0:0');
  assert.equal(plain(combined), '5x+3=3x+11');
  assert.deepEqual(transfer(s, '0:0', '0:1').sides, combined.sides);
  assert.equal(transfer(s, '0:0', '0:00'), s);
  assert.equal(canDrop(s, '0:1', '0:0'), true);
  assert.equal(canDrop(s, '0:2', '0:0'), false);
  const error = transfer(combined, '0:1', '0:0');
  refused(combined, error, 'unlike');
  assert.equal(error.errorInfo.term.variable, false);
  assert.equal(error.errorInfo.target.variable, true);
  const cancelled = transfer(start(5), '0:0', '0:1');
  assert.equal(plain(cancelled), '0=3x+12');
  verify(cancelled, -4);

  const negative = act(s, 'drop', '0:1|1:side');
  assert.equal(plain(negative), '7x+3=3x+11+2x');
  assert.deepEqual(negative.detail.result.coefficient, [2n, 1n]);
  verify(negative, 4);
  let lhs = transfer(combined, '1:0', '0:side');
  assert.equal(plain(lhs), '5x+3−3x=11');
  lhs = transfer(lhs, '0:2', '0:0');
  lhs = transfer(lhs, '0:1', '1:side');
  lhs = transfer(lhs, '1:1', '1:0');
  assert.equal(plain(lhs), '2x=8');
  lhs = scale(lhs, 2, 'divide');
  assert.equal(plain(lhs), 'x=4');
  verify(lhs, 4);
  let rhs = transfer(combined, '0:0', '1:side');
  rhs = transfer(rhs, '1:1', '0:side');
  rhs = transfer(rhs, '1:0', '1:1');
  rhs = transfer(rhs, '0:0', '0:1');
  assert.equal(plain(rhs), '−8=−2x');
  rhs = scale(rhs, '−2', 'divide');
  assert.equal(plain(rhs), '4=x');
  verify(rhs, 4);
  assert.equal(plain(start(6)), '5p+1=3p+2');
  assert.deepEqual(B.check(start(6), '1/2'), B.check(start(6), '0.5'));
});

test('E71c. A signed factor reaches a single child or the whole group, never itself.', () => {
  const s = start(1);
  assert.equal(transfer(s, '0:0:0', '0:0:0'), s);
  assert.equal(canDrop(s, '0:0:0', '0:0:0'), false);
  assert.equal(canDrop(s, '0:0:0', '0:0:i0'), true);
  const partial = act(act(s, 'picked', '0:0:0'), 'send', '0:0:i0');
  assert.equal(plain(partial), '−2x−2(−4)+3x=15');
  assert.equal(partial.detail.part, 0);
  assert.equal(partial.history.length, 1);
  assert.deepEqual(at(partial.sides, '0:1:0').coefficient, [-2n, 1n]);
  const full = transfer(s, '0:0:0', '0:0');
  assert.equal(plain(full), '−2x+8+3x=15');
  assert.deepEqual(transfer(partial, '0:1:0', '0:1').sides, full.sides);
  assert.equal(plain(transfer(s, '0:0:0', '0:0:i1')), '8−2(x)+3x=15');
  refused(s, transfer(s, '0:0:i1', '1:side'), 'inner');
  const moved = transfer(s, '0:0', '1:side');
  assert.equal(plain(moved), '3x=15+2(x−4)');
  verify(transfer(moved, '1:1:0', '1:1'), 7);
  assert.equal(plain(transfer(start(7), '0:0:0', '0:0')), '−x+4+3x=15');
  const either = start(8);
  verify(transfer(either, '1:0:0', '1:0'), 2);
  verify(transfer(either, '0:0:0', '0:0'), 2);
});

test('E71d. Two nested bracket levels support independent inner, outer and division paths.', () => {
  const s = start(4);
  assert.equal(plain(s), '3[x−2(x−3)]=−6');
  const inner = transfer(s, '0:0:i1:0', '0:0:i1');
  assert.equal(plain(inner), '3(x−2x+6)=−6');
  assert.equal(plain(transfer(inner, '0:0:i1', '0:0:i0')), '3(−x+6)=−6');
  const outer = transfer(s, '0:0:0', '0:0');
  assert.equal(plain(outer), '3x−6(x−3)=−6');
  const divided = scale(s, 3, 'divide');
  assert.equal(plain(divided), 'x−2(x−3)=−2');
  assert.equal(plain(transfer(divided,'0:0','1:side')),'−2(x−3)=−2−x');
  for (const path of [inner, outer, divided, transfer(outer, '0:1:0', '0:1')]) verify(path, 8);
  verify(start(9), -4);
  refused(s, transfer(s, '0:0:0', '0:0:i1:i1'), 'level');
  refused(s, transfer(s, '0:0:i1:i1', '0:0:i0'), 'inner');
  refused(s, transfer(s, '0:0:i1:0', '1:side'), 'level');
  assert.deepEqual(act(divided, 'reset'), s);
});

test('E71e–f. Non-minimal and partial multiples are legal, a forgotten integer stays in a draft.', () => {
  const s = start(2);
  const partial = scale(s, 2), full = scale(s, 6), twice = scale(s, 12);
  assert.equal(partial.detail.all, false);
  assert.deepEqual(at(partial.sides, '1:0').coefficient, [4n, 3n]);
  assert.equal(plain(full), '3(x+3)+6=4x+24');
  assert.equal(plain(twice), '6(x+3)+12=8x+48');
  assert.deepEqual(act(s, 'clear').sides, full.sides);
  assert.equal(plain({sides:B.omitted(s)}), '3(x+3)+1=4x+4');
  assert.equal(s.history.length, 0);
  for (const path of [partial, full, twice, scale(s, 24), scale(s, 36)]) verify(path, -9);
  const three = start(10);
  assert.equal(B.lcm(three.sides), 12n);
  const cleared = act(three, 'clear');
  assert.equal(plain(cleared), '3(x+1)−4(2x−3)=2(x−1)');
  const expanded = transfer(cleared, '0:1:0', '0:1');
  assert.equal(plain(expanded), '3(x+1)−8x+12=2(x−1)');
  const moved = act(transfer(three, '0:1', '1:side'), 'clear');
  assert.equal(plain(moved), '3(x+1)=2(x−1)+4(2x−3)');
  verify(expanded, 17 / 7);
  verify(moved, 17 / 7);
  assert.equal(plain(act(start(12), 'clear')), '(x+1)−(2x−3)=2(x−1)');
});

test('E71g. Substitution distinguishes current and original values, including zero and negatives.', () => {
  const mixed = start(3);
  const s = act(act(mixed, 'trial', '0'), 'clear');
  assert.deepEqual(B.check(s), {value:[0n,1n], original:[[7n,2n],[4n,3n]], current:[[21n,1n],[8n,1n]]});
  assert.deepEqual(B.check(s, '13/5'), {value:[13n,5n], original:[[11n,5n],[11n,5n]], current:[[66n,5n],[66n,5n]]});
  for (const text of ['', '  ', '1/0', 'x', '1.2.3']) assert.equal(B.check(s, text), null);
  assert.match(B.substitution(s.sides[0], [-3n,1n]), /\(−3\)/);
  assert.equal(B.substitution([B.atom(-2,true)], [-3n,1n]), '−2 × (−3)');
  assert.deepEqual(board.reset(s), mixed);
});

test('E71 board. Editing and forbidden arithmetic preserve a unique equation and its original.', () => {
  const s = start(0);
  for (const [input, reason] of [['0:0|10|1','range'], ['1:1|-25|1','range'], ['0:0|5|1','unique'],
    ['1:0|3|0','denominator'], ['0:1|4|13','denominator'], ['0:0||2','range']]) {
    refused(s, act(s, 'edit', input), reason);
  }
  const previous = transfer(s, '0:1', '0:0');
  const updated = act(previous, 'edit', '0:0|-9|12');
  assert.deepEqual(at(updated.original, '0:0').coefficient, [-3n,4n]);
  assert.deepEqual(board.reset(updated), updated);
  assert.equal(updated.history.length, 0);
  assert.equal(plain(act(s, 'edit', '0:1|0')), '7x+3=3x+11');
  assert.equal(plain(act(start(4), 'edit', '0:0:i1:i1|3')), plain(start(9)));
  assert.equal(plain(s), '7x−2x+3=3x+11');
  for (const raw of ['', '-', '1.2', '0.5', '1/2', '1e5']) refused(previous, scale(previous, raw), 'integer');
  refused(previous, scale(previous, '0'), 'zeroMultiply');
  refused(previous, scale(previous, '0', 'divide'), 'zeroDivide');
  refused(previous, scale(previous, '1'), 'unit');
  refused(previous, scale(previous, '9999999999999'), 'large');
});

test('E71 seeded boards. Two-point inference and direct substitution over 13 × 100 examples and alternate operations.', () => {
  let seed = 710017;
  const random = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 2 ** 32;
  for (let k = 0; k < B.examples.length; k++) {
    const distinct = new Set();
    for (let i = 0; i < 100; i++) {
      const s = start(k, B.newSides(k, random));
      distinct.add(plain(s));
      const x = infer(s.original);
      verify(s, x);
      verify(scale(s, -5), x);
      verify(scale(s, 7, 'divide'), x);
      const first = B.lcm(s.sides) > 1n ? act(s, 'clear') : s;
      verify(first, x);
      for (let side = 0; side < 2; side++) {
        const opposite = (1 - side) + ':side';
        for (let index = 0; index < first.sides[side].length; index++) {
          const key = side + ':' + index;
          const term = at(first.sides, key);
          verify(transfer(first, key, opposite), x);
          if (term.terms) {
            verify(transfer(first, key + ':0', key), x);
            verify(transfer(first, key + ':0', key + ':i0'), x);
          }
        }
      }
    }
    assert.ok(distinct.size > 20, 'variation in family ' + k);
  }
});
