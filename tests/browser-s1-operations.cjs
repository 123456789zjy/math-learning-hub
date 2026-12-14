const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const path='.school-bank/teacher-sequence/check/';
async function run(engine,views){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    for(const [width,height] of views){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1440});
      p.setDefaultTimeout(3000);
      const errors=[];p.on('pageerror',ex=>errors.push(ex.message));
      const item=k=>p.locator('[data-model="'+k+'"]'), act=k=>item(k).click();
      const area=p.locator('.op-expression'), result=p.locator('.reasoning .info');
      const select=i=>p.locator('[data-parameter=form]').selectOption(String(i));
      const strip=async loc=>(await loc.textContent()).replace(/\s+/g,'');
      const shot=async name=>{
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' '+width);
        await p.screenshot({path:path+engine.name()+width+'-'+name+'.png',fullPage:true});
      };
      await p.goto(origin+'/labs/s1/chapter-01/1.4-mixed-operations/');
      await p.evaluate(()=>document.fonts.ready);
      assert.equal(await strip(area),'2+5×3');
      await shot('initial');
      await act('calculate:r');assert.equal(await strip(area),'2+5×3');
      assert.equal(await result.count(),0);
      await shot('wrong');
      await item('card:1').dragTo(item('card:2'));
      assert.equal(await strip(area),'2+15');
      await act('reveal');assert.match(await strip(result),/=17/);
      await act('undo');assert.match(await strip(result),/=17/);
      await act('redo');assert.equal(await strip(area),'2+15');
      await act('compare');assert.match(await strip(result),/=21/);
      await item('slot:1').dragTo(item('slot:2'));
      assert.equal(await strip(area),'2+(5×3)');
      await act('edit');await p.locator('[data-value="1"]').fill('4');
      assert.match(await strip(result),/=14/);
      await act('edit');await select(1);await act('compare');await act('reveal');
      assert.match(await strip(result),/=18.*=2$/);
      await item('grip:right').dragTo(item('slot:3'));
      assert.match(await strip(result),/=18.*=6$/);
      await shot('changed');
      await p.locator('[data-foundation="lang:bi"]').click();assert.match(await strip(result),/=18.*=6$/);
      await act('clear');await act('slot:1');await act('slot:2');assert.match(await strip(result),/=2$/);
      await item('grip:right').press('ArrowRight');assert.match(await strip(result),/=6$/);
      await select(2);await act('compare');await act('slot:1');await act('slot:2');await act('reveal');
      assert.match(await strip(result),/=16.*=4$/);
      await select(3);await act('calculate:rr');await act('calculate:rl');await act('calculate:r');
      assert.match(await strip(area),/=32$/);
      await select(4);await act('calculate:rr');await act('calculate:rl');await act('calculate:r');
      assert.match(await strip(area),/=10$/);
      await select(5);await act('calculate:rrr');await act('calculate:rr');await act('reveal');assert.match(await strip(result),/=0.1$/);
      await act('edit');await p.locator('[data-value="2"]').fill('4');
      assert.equal(await result.count(),0);assert.equal(await p.locator('.bench-warning').count(),1);
      await p.locator('[data-value="2"]').fill('6');
      await select(7);await act('calculate:rr');await act('reveal');assert.deepEqual(await result.locator('.frac').last().locator('span').allTextContents(),['13','15']);
      await shot('fraction');
      await p.locator('[data-board="present"]').click();await p.locator('[data-board="freeze"]').click();await shot('compare');
      await p.locator('[data-board="present"]').click();
      await select(9);await act('reveal');assert.match(await strip(result),/=0.8$/);
      await shot('nested');
      await act('reset');assert.equal(await strip(area),'2+5×3');
      assert.equal(await result.count(),0);
      assert.deepEqual(errors,[]);console.log(engine.name(),width,'passed');await p.close();
    }
  }finally{await browser.close();}
}
(async()=>{await run(chromium,[[1024,768],[390,844],[768,1024],[1440,900]]);await run(webkit,[[768,1024]]);})().catch(e=>{console.error(e);process.exitCode=1;});
