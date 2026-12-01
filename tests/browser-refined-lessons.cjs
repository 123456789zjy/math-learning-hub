const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

async function circleTrial(page, [width,height]) {
  await page.size(width,height,width<600);
  const route = '/labs/s2/chapter-13/13.2-areas-of-sectors/#circle-area';
  await page.navigate(route);
  await page.action('language','en');
  const field = key => 'input[type=number][data-lab-control="'+key+'"]';
  const count = 'select[data-lab-control=count]';
  const result = () => page.evalJS('document.querySelector("#lab-model").innerText');
  assert.doesNotMatch(await result(), /MS ≈|Total curved length on top =/);
  await page.input(count,4);
  await page.input(field('r'),4);
  await page.input(field('progress'),100);
  await page.click('button[data-lab-action=inspect-arc]');
  assert.match(await result(), /MS ≈ 1\.172 cm/);
  for (const [pieces,rise] of [[8,'0.3045'],[16,'0.07686'],[4,'1.172']]) {
    await page.input(count,pieces);
    assert.ok((await result()).includes('MS ≈ '+rise+' cm'));
    assert.match(await result(), /Total curved length on top = 4π cm/);
  }
  await page.input(count,64);
  await page.input(field('r'),1);
  assert.match(await result(), /MS ≈ 0\.001205 cm/);
  assert.doesNotMatch(await result(), /A = πr/);
  await page.action('language','bi');
  assert.match(await result(), /MS ≈ 0\.001205 cm/);
  await page.input(field('progress'),50);
  assert.doesNotMatch(await result(), /MS ≈/);
  await page.input(field('progress'),100);
  assert.match(await result(), /MS ≈ 0\.001205 cm/);
  assert.ok(await page.evalJS('document.documentElement.scrollWidth<=innerWidth'));
  await page.snap('dec01-s2-13.2-after-'+width);
  await page.action('reset');
  assert.doesNotMatch(await result(), /MS ≈|A = πr/);
}

async function histogramTrial(page) {
  await page.size(1024,768,false);
  await page.navigate('/labs/s2/chapter-07/7.1-frequency-distributions/');
  await page.action('language','en');
  await page.action('reference');
  const model = () => page.evalJS('document.querySelector("#lab-model").innerText');
  const value = 'input[type=number][data-lab-control=datum]';
  await page.input(value,13);
  assert.match(await model(), /The observations changed while every class frequency stayed the same/);
  await page.input(value,15);
  assert.match(await model(), /10–14 cm: 3 → 2/);
  assert.match(await model(), /15–19 cm: 3 → 4/);
  await page.snap('dec01-s2-7.1-histogram-comparison-1024');
  await page.input('select[data-lab-control=width]',10);
  assert.match(await model(), /The observations changed while every class frequency stayed the same/);
  await page.action('reset');
  assert.equal(await page.evalJS('document.querySelectorAll("[data-histogram-reference]").length'),0);
}

async function main() {
  const page=await browser();
  try {
    for(const screen of [[1280,800],[1024,768],[390,844]]) await circleTrial(page,screen);
    await histogramTrial(page);
    assert.deepEqual(page.errors,[]);
    console.log('Circle and histogram comparisons passed.');
  } finally { await page.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
