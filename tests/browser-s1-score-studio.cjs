const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-02/2.3-directed-multiply-divide/';
async function run(engine,views){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    for(const [width,height] of views){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3000);
      const $=selector=>p.locator('css:light='+selector),act=k=>$('[data-model="'+k+'"]');
      const choose=v=>$('[data-parameter="op"]').selectOption(v);
      const clicks=async(...keys)=>{for(const k of keys)await act(k).click()};
      const value=(k,v)=>$('[data-parameter="'+k+'"]').fill(String(v));
      const text=async s=>(await $(s).textContent()).replace(/\s/g,'');
      const shot=async key=>{
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
        await p.screenshot({path:'.school-bank/teacher-sequence/check/'+engine.name()+width+'-'+key+'.png',fullPage:true});
      };
      await p.goto(url);await p.evaluate(()=>document.fonts.ready);
      await $('[data-board="present"]').click();
      await shot('hand');
      await act('score:1').dragTo(act('score-target'));
      await clicks('reveal');
      assert.match(await text('.score-tools .info'),/−6−\(−9\)=\+3/);
      await clicks('score:0','score-target','reveal');
      await shot('pattern');
      assert.match(await text('.score-tools .info'),/−3−\(−9\)=\+6/);
      const bars=await $('.score-chart').boundingBox();
      if(width===1024)assert(bars.y+bars.height<=height);
      await act('bar:-1').dragTo(act('bar:1'));
      assert.equal(await $('[data-parameter="b"]').inputValue(),'1');
      await clicks('undo');assert.equal(await $('[data-parameter="b"]').inputValue(),'-2');
      await value('b',6);
      assert.equal(await $('.bar').count(),13);
      await clicks('bar:0');assert.equal(await $('.score-card').count(),1);
      await $('[data-board="freeze"]').click();
      await choose('÷');
      await $('.board-reference').waitFor({state:'detached'});
      await value('a',-2);await value('dividend',5);await value('trialNumerator',5);await value('trialDenominator',2);
      await clicks('test-quotient');assert.match(await text('[data-score-check]'),/−5≠5/);
      await value('trialNumerator',-10);await value('trialDenominator',4);
      assert.equal(await $('[data-score-check]').count(),0);
      await clicks('test-quotient','reveal');assert.match(await text('[data-score-check]'),/=5=5/);
      await shot('trial');
      await choose('power');
      assert.equal(await $('.factor-lines').count(),0);
      await act('sign').dragTo(act('place'));
      assert.equal(await $('.factor-lines').count(),1);
      await clicks('reveal');assert.match(await text('.factor-lines'),/−\(3×3\)=−9.*=9$/);
      await value('exp',3);
      assert.equal((await text('.factor-lines')).split('=−27').length,3);
      await shot('factors');
      await choose('mixed');await value('b',-3);
      await clicks('calc:0');assert.equal(await $('.wrong').count(),1);
      await clicks('calc:1','calc:0');assert.match(await text('.signed-steps'),/=7$/);
      await clicks('form:1','calc:0','calc:0','calc:0');assert.match(await text('.signed-steps'),/=6$/);
      await $('[data-foundation="lang:bi"]').click();assert.match(await text('.signed-steps'),/=6$/);
      await shot('mixed');await clicks('reset');assert.equal(await $('.score-card').count(),3);
      assert.deepEqual(errors,[]);console.log(engine.name(),width,'passed');await p.close();
    }
  }finally{await browser.close();}
}
(async()=>{await run(chromium,[[1024,768],[390,844],[768,1024],[1440,900]]);await run(webkit,[[1024,768]]);})().catch(e=>{console.error(e);process.exitCode=1});
