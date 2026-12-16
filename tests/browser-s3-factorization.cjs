const checkChapterPapers=require('./check-chapter-papers.cjs');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const site = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4263';
const chapter = '/labs/s3/chapter-01/';
const paths = ['1.1-basic-factorization', '1.2-one-variable-cross-method', '1.3-two-variable-cross-method'];
const action = (page, key, value) => page.locator('[data-lab-action="' + key + '"]' + (value ? '[data-value="' + value + '"]' : ''));

async function enter(page, path) {
  await page.goto(site + '/forms/s3.html#ch-1');
  await page.locator('a.section-live[href$="' + path + '/"]').click();
  assert.equal(new URL(page.url()).pathname, chapter + path + '/');
  assert.ok((await page.locator('h1').textContent()).includes(path.slice(0, 3)));
  assert.equal(await page.locator('.chapter-nav a').count(), 4);
  const reveal = page.locator('#lab-model [data-lab-action="reveal"]');
  assert.ok(await reveal.count());
  assert.equal(await page.locator('#lab-model [data-lab-action="reveal"][aria-pressed="true"]').count(), 0);
  await reveal.first().click();
  assert.equal(await reveal.first().getAttribute('aria-pressed'), 'true');
  await action(page, 'practice-open').click();
  const field = page.locator('[data-upper-answer]').first();
  if (await field.count()) await field.fill('17');
  const prompt = await page.locator('#practice > p').first().textContent();
  await action(page, 'language', 'bi').click();
  assert.ok((await page.locator('#practice > p').first().textContent()).includes(prompt));
  await action(page, 'teacher').click();
  await action(page, 'teacher').click();
  if (await field.count()) assert.equal(await field.inputValue(), '17');
  await action(page, 'reset').click();
  assert.equal(await page.locator('#lab-model [data-lab-action="reveal"][aria-pressed="true"]').count(), 0);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

(async () => {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    const errors = [];
    for (const [width, height] of [[390,844],[768,1024],[1024,768],[1440,900]]) {
      const page = await browser.newPage({viewport:{width,height}});
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
      for (const path of paths) await enter(page, path);
      await checkChapterPapers(page, site + chapter);
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log('Passed 12 grade-to-section journeys and four past paper reviews across phone, tablet and desktop sizes.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
