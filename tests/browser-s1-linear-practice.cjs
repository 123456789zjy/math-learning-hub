// Exercise only through the published controls. Calculate answers from the
// visible statement, including reversed equations and implicit coefficients.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const origin = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278';

async function verify(engine, width, height) {
  const browser = await engine.launch(engine === chromium ? {channel:'chrome'} : {});
  try {
    const page = await browser.newPage({ viewport:{ width, height } });
    const errors = [];
    page.setDefaultTimeout(3500);
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      let seed = 241214;
      Math.random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2**32;
    });
    const click = key => page.locator('[data-foundation="' + key + '"]').click();
    const input = page.locator('#foundation-answer');
    const feedback = page.locator('#foundation-feedback');
    const statement = page.locator('#foundation-practice .stage.math').first();
    const submit = async (answer, expected) => {
      await input.fill(answer);
      assert.equal(await feedback.isVisible(), false);
      await input.press('Enter');
      assert.ok(await feedback.locator(expected ? '.good' : '.wrong').isVisible(), answer);
    };
    async function enter(slug, level) {
      await page.goto(origin + '/labs/s1/chapter-04/' + slug + '/');
      await click('lang:en');
      await click('practice');
      await click('level:' + level);
      assert.ok(!await feedback.isVisible());
    }
    await enter('4.1-equations', 1);
    for (let i = 0; i < 12; i++) {
      const sides = (await statement.innerText()).replace(/\s/g, '').replaceAll('−', '-').split('=');
      const term = sides.find(s => s.includes('x'));
      const rhs = Number(sides.find(s => !s.includes('x')));
      const [m, c] = term.split('x');
      const factor = m === '-' ? -1 : Number(m || 1);
      const sign = Math.sign(factor);
      await submit((rhs - Number(c)) * sign + '/' + Math.abs(factor), true);
      await click('next');
      assert.ok(!await feedback.isVisible());
    }
    await enter('4.2-applications', 2);
    for (let i = 0; i < 25 && !await page.locator('#foundation-practice .tag').isVisible(); i++)
      await click('next');
    assert.match(await statement.innerText(), /per person/);
    const [rate, fee, total] = (await statement.innerText()).match(/\d+/g).map(Number);
    await submit('x=' + ((total-fee)/rate), false);
    assert.match(await feedback.innerText(), /three charges/);
    await submit(total + '-' + fee + '=' + rate + 'x', true);
    const equation = fee + '=' + total + '−' + rate + 'x';
    await submit(equation, true);
    await click('lang:bi');
    await click('explore');
    await click('lang:zh');
    await click('practice');
    assert.equal(await input.inputValue(), equation);
    assert.ok(await feedback.locator('.good').isVisible());
    await click('next');
    assert.equal(await input.inputValue(), '');
    assert.ok(!await feedback.isVisible());
    assert.deepEqual(errors, []);
    console.log(engine.name(), width, 'signed roots, fee models, language and demonstration return passed');
  } finally { await browser.close(); }
}

(async () => {
  await verify(chromium, 1024, 768);
  await verify(webkit, 390, 844);
})().catch(e => {console.error(e); process.exitCode = 1;});
