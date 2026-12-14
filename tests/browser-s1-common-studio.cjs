const {chromium,webkit} = require('playwright');
const assert = require('node:assert/strict');
const url = (process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278')+'/labs/s1/chapter-01/1.3-hcf-lcm/';

async function test(engine,viewports){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  const errors=[];
  try{
    for(const [width,height] of viewports){
      const page=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
      page.on('pageerror',err=>errors.push(err.message));
      page.setDefaultTimeout(2500);
      await page.goto(url);
      await page.evaluate(()=>document.fonts.ready);
      const field=k=>page.locator(`css:light=[data-parameter="${k}"]`);
      const model=k=>page.locator(`[data-model="${k}"]`);
      const tap=k=>width<1400?model(k).tap():model(k).click();
      const lang=id=>page.locator(`[data-foundation="lang:${id}"]`).click();
      const fill=(key,v)=>field(key).fill(String(v));
      const shot=async name=>{
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
        if(process.env.MLH_COMMON_SHOTS) await page.screenshot({
          path:`.school-bank/redesign14/common/${engine.name()}-${width}-${name}.png`
        });
      };
      const view=name=>width<500 ? field('view').selectOption(name) : tap('view:'+name);
      const text=()=>page.locator('.foundation-model').innerText();
      const row=()=>model('divide-row').locator('span+span').evaluateAll(v=>v.map(n=>parseInt(n.textContent)));
      const move=async n=>{await tap('divide:'+n);await tap('divide-row');};
      await shot('initial'); assert.doesNotMatch(await text(),/L.C.M. =/);
      if(width===1024){
        // Hover and cancel an actual pointer drag. No division may remain.
        const pick=await model('divide:2').boundingBox();
        const drop=await model('divide-row').boundingBox();
        await page.mouse.move(pick.x+10,pick.y+10);
        await page.mouse.down();
        await page.mouse.move(drop.x+100,drop.y+20,{steps:3});
        assert.match(await page.locator('[data-preview]').innerText(),/÷ 2/);
        await page.mouse.move(15,15);
        await page.mouse.up();
        assert.deepEqual(await row(),[12,18,24]);
        assert.equal(await page.locator('[data-preview]').innerText(),'');
      }
      await model('divide:2').dragTo(model('divide-row'));
      assert.deepEqual(await row(),[6,9,12]);
      await move(2);
      assert.deepEqual(await row(),[3,9,6]);
      await shot('carry');
      await tap('undo');assert.deepEqual(await row(),[6,9,12]);
      await tap('redo');await move(3);
      await move(3);
      assert.deepEqual(await row(),[1,3,2]);
      await tap('reveal'); assert.doesNotMatch(await text(),/L.C.M. =/);
      await tap('reveal'); assert.match(await text(),/L.C.M. = 72/);
      await lang('en');await shot('proof');
      await tap('conceal');await field('mode').selectOption('hcf');
      await move(2);await move(2);
      assert.deepEqual(await row(),[6,9,12]);assert.match(await text(),/9 ÷ 2 leaves 1/);
      await move(3);await tap('reveal');await tap('reveal');assert.match(await text(),/H.C.F. = 6/);
      await fill('a',1);assert.match(await text(),/1 has no prime factors/);
      await fill('a',12);await fill('c',30);await view('matching');
      await fill('candidate',3);await tap('check-common');await tap('keep-candidate');
      await model('match:2').dragTo(model('factor-match'));
      assert.equal(await field('candidate').inputValue(),'6');
      await tap('match:2');
      assert.equal(await field('candidate').inputValue(),'12');
      assert.equal(await page.locator('.cm-rem').count(),2);
      await model('factor-out:2').first().click();assert.equal(await field('candidate').inputValue(),'6');
      await field('mode').selectOption('lcm');
      await fill('candidate',90);await tap('check-common');assert.match(await text(),/remainder 6/);
      await fill('candidate',180);await tap('keep-candidate');await tap('match:2');
      await tap('optimal');assert.match(await text(),/L.C.M. = 180/);await shot('matching');
      assert.match(await text(),/Extra copies of 2 · 1/);
      await tap('optimal');assert.doesNotMatch(await text(),/L.C.M. =/);
      await tap('reveal');assert.doesNotMatch(await text(),/L.C.M. =/);
      await tap('reveal');assert.match(await text(),/L.C.M. = 180/);
      await lang('bi');await shot('matching-bi');
      for(const invalid of ['','2.5','2000001','-1','0']){
        await fill('candidate',invalid);
        assert.equal(await page.locator('[data-common-result]').count(),0);
        assert.match(await text(),/2,000,000/);
      }
      await fill('candidate',360);await tap('reset');await view('cycle');await shot('cycle-bi');
      await fill('time',36);assert.match(await text(),/36 = 24 × 1 \+ 12/);
      await fill('time',72);assert.equal(await page.locator('.cm-time.hit').count(),3);
      await lang('zh');await shot('cycles');await tap('reveal');
      assert.equal(await page.locator('[data-cycle-coincidence]').count(),3);
      await tap('reveal');assert.match(await text(),/L.C.M. = 72/);
      await field('count').selectOption('2');assert.match(await text(),/L.C.M. = 36/);
      await page.locator('[data-cursor]').press('ArrowRight');
      assert.equal(await field('time').inputValue(),'1');
      await tap('undo');assert.equal(await field('time').inputValue(),'0');
      await page.locator('.cm-track svg').scrollIntoViewIfNeeded();
      const svg=await page.locator('.cm-track svg').boundingBox();
      const at=n=>svg.x+svg.width*(45+660*n/55)/770;
      await page.mouse.move(at(1),svg.y+22);
      await page.mouse.down();await page.mouse.move(at(36),svg.y+22,{steps:6});await page.mouse.up();
      assert.equal(await field('time').inputValue(),'36');
      await page.locator('[data-board=present]').click();
      await page.locator('[data-board=freeze]').click();
      await page.locator('.board-reference').waitFor();
      await fill('time',12);await shot('pinned');
      await page.locator('[data-board=present]').click();
      await page.locator('[data-foundation=practice]').click();
      await page.locator('#foundation-answer').fill('42');
      await lang('en');assert.equal(await page.locator('#foundation-answer').inputValue(),'42');
      await page.locator('[data-foundation=explore]').click();
      assert.equal(await field('time').inputValue(),'12');
      await page.close();
      console.log(engine.name(),width,height,'passed');
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close()}
}
(async()=>{
  await test(chromium,[[1024,768],[390,844],[768,1024],[1440,900]]);
  await test(webkit,[[1024,768]]);
})().catch(e=>{console.error(e);process.exitCode=1});
