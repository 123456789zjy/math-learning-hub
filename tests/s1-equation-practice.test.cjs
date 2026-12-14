'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {practice, levels, build} = require('../labs/s1/chapter-07/7.1-solving-more-complicated-linear-equations/practice.js');
const {atom} = require('../assets/s1-chapter-07.js');
const N = require('../assets/shared/number-engine.js');

const en = {t: (_, en) => en, text: ([, en]) => en};
const plain = html => html.replace(/<span class="frac"><span>(.*?)<\/span><span>(\d+)<\/span><\/span>/g, '(($1)/$2)')
  .replace(/<[^>]*>/g, '').replaceAll('[', '(').replaceAll(']', ')').replace(/\s+/g, '');
const seed = k => () => ((k = Math.imul(k, 1664525) + 1013904223 >>> 0) / 2 ** 32);

// Parse what was typeset. This takes a different route from the equation
// board's coefficient walk. It catches a missing sign or a short fraction bar.
function visible(html, letter) {
  const line = plain(html).replaceAll(letter, 'x');
  const eq = N.readEquation(line);
  assert.ok(eq, line);
  return N.solve(eq);
}

test('E71h · 3 levels × 2000 equations, both candidate rows and every displayed transformation', () => {
  const random = seed(710014);
  for (const [level, types] of levels.entries()) {
    const seen = Object.fromEntries(types.map(k => [k, new Set()]));
    const coverage = new Set();
    for (let i = 0; i < 2000; i++) {
      const q = practice(random, level);
      const html = q.figure(en), report = q.solutionHtml(en);
      assert.doesNotMatch(html, /Correct|eq71-solution|eq71-check|data-correct/);
      assert.doesNotMatch(html + report, /NaN|undefined|\+\s*−|×\s*−|\*\*|<i>undefined/);
      const original = html.split('</div>')[0];
      assert.match(original, new RegExp('<i>' + q.letter + '</i>'));
      assert.ok(!original.replaceAll('<i>' + q.letter + '</i>', '').includes('<i>'));
      seen[q.kind].add(plain(original));
      const [n,d] = visible(original, q.letter);
      assert.deepEqual(q.answer,[n,d]);
      assert.ok(q.grade(n + '/' + d));
      assert.ok(q.grade(q.letter + ' = ' + (n * 3n) + '/' + (d * 3n)));
      assert.ok(!q.grade((n + 1n) + '/' + d));
      if (1000000n % d === 0n) assert.ok(q.grade(String(Number(n) / Number(d))));
      const options = Array.from(html.matchAll(/<div class="eq71-option"><b>([AB])<\/b>(.*?)<\/div>/g));
      assert.equal(options.length, 2);
      for (const [, letter, candidate] of options) {
        const candidateValue = visible(candidate, q.letter);
        const isValid = N.same(candidateValue, q.answer);
        assert.equal(isValid, letter === q.correct);
        if (!isValid) {
          const diagnosis = q.diagnoseHtml(en, candidateValue.join('/'));
          assert.match(diagnosis, /≠/);
          assert.ok(!diagnosis.includes('eq71-solution'));
        }
      }
      const worked = Array.from(report.matchAll(/<li><div>(.*?)<span class="eq71-why">/g));
      assert.ok(worked.length >= 2);
      for (const [, step] of worked) assert.deepEqual(visible(step, q.letter), q.answer);
      assert.ok(plain(worked.at(-1)[1]).startsWith(q.letter + '='));
      coverage.add(q.correct);
      if (n < 0n) coverage.add('-');
      if (n === 0n) coverage.add('0');
      if (d > 1n) coverage.add('/');
      if (d === 2n) coverage.add('half');
    }
    assert.deepEqual(coverage, new Set(['A','B','-','0','/','half']));
    for (const items of Object.values(seen)) assert.ok(items.size > 700);
  }
});

test('E71h · 5p + 1 = 3p + 2, counterexample and exact alternative answers', () => {
  const q = build('balance', [[atom(5,true), atom(1)], [atom(3,true), atom(2)]], 'p', 'B');
  for (const entry of ['1/2','2/4','0.5','p = .5','−1/−2','½','０．５']) assert.ok(q.grade(entry), entry);
  for (const entry of ['0/0', '1/0', '', '0.4999', 'x = 0.5', 'p =', 'alert(1)', '<svg>', 'Infinity', '1 / 2 + 0']) {
    assert.equal(q.grade(entry), false, entry);
    assert.doesNotMatch(q.diagnoseHtml(en, entry), /<svg>|alert/);
  }
  const diag = plain(q.diagnoseHtml(en, '2'));
  assert.match(diag, /Left11≠Right8/);
  assert.match(diag, /dividebothsides/);
  assert.match(plain(q.diagnoseHtml(en, '−1/2')), /5×\(−\(\(1\)\/2\)\)\+1/);
  const zero = build('balance', [[atom(4,true),atom(1)],[atom(-1,true),atom(1)]], 'n', 'A');
  assert.ok(zero.grade('0'));
  assert.equal(zero.grade(''), false);
  const elevenHalves = build('balance', [[atom(4,true),atom(1)],[atom(2,true),atom(12)]], 'p', 'A');
  assert.equal(elevenHalves.grade('1½'), false);
  assert.equal(elevenHalves.grade('11/2'), true);
  const twentyThree = build('balance', [[atom(2,true),atom(1)],[atom(1,true),atom(24)]], 'x', 'B');
  assert.equal(twentyThree.grade('2³'), false);
  for (const level of [0,1,2]) {
    for (const value of [0, 0.5, 0.9999]) assert.ok(levels[level].includes(practice(() => value, level).kind));
  }
});
