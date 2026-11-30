const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

async function run() {
  const page = await browser();
  const model = '.foundation-model ';
  const click = key => page.click(model + '[data-model="' + key + '"]');
  const input = (field,value) => page.input(model + '[data-parameter="' + field + '"]', value);
  const read = selector => page.evalJS('document.querySelector(' + JSON.stringify(model + selector) + ').textContent');
  try {
    for (const [width,height] of [[390,844],[1024,768]]) {
      await page.size(width,height,width===390);
      await page.navigate('/labs/s1/chapter-01/1.1-divisibility/');
      await page.click('[data-foundation="lang:en"]');
      for(const [i,digit] of [3,2,1,6].entries()){
        await click('digit:'+digit);
        await click('slot:'+i);
      }
      await input('missing',1);
      assert.match(await read('[data-model="slot:1"]'),/□/);
      await click('digit:0');
      await click('slot:1');
      await click('reveal');
      assert.match(await read('.info'),/Last three digits = 016/);
      assert.doesNotMatch(await read('.info'),/Digit sum/);
      await click('reveal');
      assert.match(await page.evalJS('document.querySelector(".foundation-model").innerText'),/0, 2, 4, 6, 8/);
      if(process.env.MATH_HUB_SCREENSHOTS)await page.snap('1-1-missing-digit-'+width);
      await input('missing',0);
      await click('digit:0');
      await click('slot:0');
      assert.match(await read('[data-model="slot:0"]'),/□/);
      await page.navigate('/labs/s1/chapter-03/3.3-sequences/');
      await input('kind','square');
      await input('position',3);
      await page.click(model+'[data-demo-details=growth] summary');
      for(const coord of ['0,0','0,1','0,2','0,3','1,0','2,0','3,4']) await click('growth:'+coord);
      assert.doesNotMatch(await read('[data-demo-details=growth] output'),/complete/);
      await click('growth:3,4');
      await click('growth:3,0');
      assert.match(await read('[data-demo-details=growth] output'),/Added 7 dots · Next figure complete/);
      if(process.env.MATH_HUB_SCREENSHOTS){
        await page.evalJS('document.querySelector("[data-demo-details=growth]").scrollIntoView({block:"center"})');
        await page.snap('3-3-constructed-square-'+width);
      }
      await click('undo');
      assert.doesNotMatch(await read('[data-demo-details=growth] output'),/complete/);
      for(const [kind,count] of [['triangle',4],['odd',2],['even',2],['linear',2]]){
        await input('kind',kind);
        for(let col=1;col<=count;col++)await click('growth:4,'+col);
        assert.match(await read('[data-demo-details=growth] output'),/Next figure complete/,kind);
      }
      assert.ok(await page.evalJS('document.documentElement.scrollWidth<=innerWidth+1'));
    }
    assert.deepEqual(page.errors,[]);
  } finally { await page.close(); }
}
run().catch(e=>{console.error(e);process.exitCode=1;});
