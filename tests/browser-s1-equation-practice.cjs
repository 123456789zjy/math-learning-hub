'use strict';
const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const N = require('../assets/shared/number-engine.js');
const base = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278';
const dir = process.env.MATH_HUB_SCREENSHOTS;
const samples = [];
if (dir) fs.mkdirSync(dir, {recursive: true});

async function inspect(p, name, width) {
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  p.setDefaultTimeout(4200);
  const mobile = width < 1400;
  const act = (key, value) => {
    const button = p.locator('[data-lab-action="' + key + '"]' + (value == null ? '' : '[data-value="' + value + '"]')).first();
    return mobile ? button.tap() : button.click();
  };
  const saved = new Set();
  const snap = async tag => {
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), name + width + tag);
    if (dir && !saved.has(tag)) {
      saved.add(tag);
      await p.screenshot({path: dir + '/' + name + '-' + width + '-' + tag + '.png', fullPage: true});
    }
  };
  await p.addInitScript(() => {
    let seed = 711214;
    Math.random = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 2 ** 32);
  });
  await p.goto(base + '/labs/s1/chapter-07/7.1-solving-more-complicated-linear-equations/');
  await p.evaluate(() => document.fonts.ready);
  await act('language','bi');
  await act('practice-open');
  const field = p.locator('#upper-answer'), question = p.locator('.eq71-question');
  const comparison = p.locator('details[data-equation-compare]');
  const count = () => p.locator('[data-practice-count]').textContent();
  const score = () => p.locator('[data-practice-score]').textContent();
  const solution = p.locator('.eq71-solution');
  const questionText = () => question.evaluate(el => {
    const node = el.cloneNode(true);
    for (const frac of node.querySelectorAll('.frac')) {
      frac.replaceWith('((' + frac.firstChild.textContent + ')/' + frac.lastChild.textContent + ')');
    }
    return node.textContent.replaceAll('[', '(').replaceAll(']', ')');
  });
  await act('submit');
  assert.ok(await p.locator('[data-practice-message]').innerText());
  assert.match(await score(), /0 \/ 0/);
  let attempts = 0, right = 0;
  const needed = name === 'chrome' && !mobile ? 5 : 1;
  for (let level = 0; level < 3; level++) {
    const seen = {};
    await act('level', level);
    for (let n = 0; n < 60; n++) {
      if (n) await act('new');
      assert.equal(await solution.count(), 0);
      assert.equal(await comparison.getAttribute('open'), null);
      const kind = await question.getAttribute('data-equation-practice');
      if (seen[kind] === needed) continue;
      const original = await questionText();
      const printed = original.replace(/[a-z]/g, 'x');
      const eq = N.readEquation(printed);
      assert.ok(eq, original);
      const [num, den] = N.solve(eq);
      const correct = den === 2n ? String(Number(num) / 2) : (2n * num) + '/' + (2n * den);
      const wrong = (num + den) + '/' + den;
      if (!seen[kind]) {
        await comparison.locator('summary').press('Enter');
        await act('hint');
        assert.equal(await p.locator('[data-practice-hint]').count(), 1);
        assert.equal(await p.locator('.eq71-option:visible').count(), 2);
        assert.equal(await solution.count(), 0);
        await field.fill(wrong);
        await act('submit'); attempts++;
        assert.match(await p.locator('#practice .upper-incorrect').innerText(), /≠/);
        await snap('wrong-' + kind);
        const before = [await count(), await score(), await field.inputValue()];
        await act('language', 'en');
        await act('language', 'zh');
        await act('language', 'bi');
        assert.deepEqual([await count(), await score(), await field.inputValue()], before);
        assert.equal(await questionText(), original);
        assert.equal(await p.locator('.eq71-option:visible').count(), 2);
        assert.equal(await solution.count(), 0);
        await act('solution');
        assert.equal(await solution.count(), 1);
        await act('solution');
        await act('retry');
        assert.equal(await solution.count(), 0);
      } else {
        attempts++;
        right++;
      }
      await field.fill(correct);
      await field.press('Enter');
      assert.equal(await p.locator('#practice .upper-correct').count(), 1);
      assert.ok((await score()).endsWith(right + ' / ' + attempts));
      assert.match(await solution.innerText(), /代回原式/);
      assert.doesNotMatch(await solution.innerText(), /undefined|NaN|\+\s*−/);
      await solution.locator('.eq71-substitution summary').click();
      await solution.locator('details:last-child summary').click();
      if (name === 'chrome' && !mobile) samples.push({level, kind, original, correct, solution: await solution.innerText()});
      await snap(kind);
      seen[kind] = (seen[kind] || 0) + 1;
      if (Object.values(seen).reduce((a, b) => a + b, 0) === needed * 2) break;
    }
    assert.deepEqual(Object.values(seen), [needed, needed]);
  }
  assert.deepEqual(errors, []);
  console.log(name, width, 'E71h checked all six types', attempts, 'first attempts', right, 'first correct');
}

(async () => {
  for (const name of ['chrome', 'webkit']) {
    const browser = name === 'chrome' ? await chromium.launch({channel:'chrome'}) : await webkit.launch();
    try {
      console.log(name, browser.version());
      for (const [width, height] of [[390,844],[1024,768],[768,1024],[1440,900]]) {
        const p = await browser.newPage({viewport:{width,height},hasTouch:width < 1400});
        await inspect(p,name,width);
        await p.close();
      }
      if (dir && samples.length) fs.writeFileSync(dir + '/samples.json', JSON.stringify(samples, null, 2));
    } finally { await browser.close(); }
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
