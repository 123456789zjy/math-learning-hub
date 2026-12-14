const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const root=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
async function run(engine,views){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    for(const [width,height] of views){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3200);
      const $=selector=>p.locator('css:light='+selector);
      const action=k=>$('[data-model="'+k+'"]');
      const click=async(...keys)=>{for(const k of keys)await action(k).click();};
      const val=(k,n)=>$('[data-parameter="'+k+'"]').fill(String(n));
      const choose=f=>$('[data-parameter="form"]').selectOption(f);
      const txt=async s=>(await $(s).textContent()).replace(/\s/g,'');
      const tokens=async(...keys)=>{for(const k of keys)await $('[data-token="'+k+'"]').click();};
      const shot=async k=>{
        await p.screenshot({path:'.school-bank/teacher-sequence/31/'+engine.name()+width+'-'+k+'.png',fullPage:true});
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,k+' page fit '+width);
      };
      await p.goto(root+'/labs/s1/chapter-03/3.1-introduction-to-algebra/');
      await p.evaluate(()=>document.fonts.ready);
      await shot('open');assert.equal(await txt('#total'),'');
      assert.equal(await $('#groups .ex-extra').count(),3);
      await $('[data-board="present"]').click();
      await click('unit','numeric','reveal');assert.match(await txt('#total'),/27g$/);
      await shot('mass');
      await $('[data-grab=extra]').first().dragTo($('[data-receiver=bundle]'));
      assert.match(await txt('#total'),/17g$/);assert.equal(await $('#groups .ex-extra').count(),0);
      await click('undo');assert.match(await txt('#total'),/27g$/);
      await click('redo');assert.match(await txt('#total'),/17g$/);
      await val('k',1);assert.match(await txt('#total'),/9g$/);
      await click('each');assert.match(await txt('#total'),/9g$/);
      await $('[data-board=freeze]').click();await val('k',3);await shot('pinned');
      await click('price');await $('.board-reference').waitFor({state:'detached'});
      await val('quantity',0);await click('reveal','notation');assert.match(await txt('.ex-tools'),/×0=0/);
      assert.match(await txt('.ex-tools'),/2×x=2x.*2×0=0/);
      await click('mass');await val('k',20);await val('mass',12);await val('d',9);
      await click('reveal');assert.match(await txt('#total'),/420g$/);await shot('max');
      await click('words');await shot('blank');assert.equal(await $('[data-reference]').count(),0);
      await tokens('a','−','x');await click('brackets');await tokens('×','b');
      await click('trial','reveal');
      assert.match(await txt('.ex-tools'),/18/);assert.match(await txt('.ex-note'),/符合/);
      await shot('correct');
      await action('slot:0:4').dragTo(action('slot:0:6'));
      assert.match(await txt('.ex-preview'),/8−3x/);
      await click('undo');assert.match(await txt('.ex-note'),/符合/);
      await click('clear');await tokens('a','−','b','×','x');
      assert.match(await txt('.ex-tools'),/2語句.*18/);await shot('mistake');
      await choose('average');await tokens('a','+','x');await click('fraction');await tokens('b');
      await click('reveal','trial');assert.match(await txt('.ex-note'),/符合/);
      assert.match(await txt('.ex-tools'),/6語句/);
      await choose('reciprocal');await click('reveal','trial');assert.match(await txt('.ex-tools'),/=4/);
      await val('x',2);assert.match(await txt('.ex-tools'),/沒有定義/);
      await choose('powers');await tokens('y','²');await click('fraction');await tokens('b','×','x','³');
      await click('trial','reveal');assert.match(await txt('.ex-note'),/符合/);
      assert.deepEqual(await $('.ex-trial .frac').last().locator('span').allTextContents(),['3','2']);
      await val('x',-2);await val('y',-3);
      const lines=await $('.ex-field strong').evaluateAll(items=>items.filter(e=>e.textContent.startsWith('−')).map(e=>{
        const range=document.createRange();range.selectNodeContents(e);
        return new Set([...range.getClientRects()].map(r=>Math.round(r.top))).size;
      }));
      assert.deepEqual(lines,[1,1]);
      await $('[data-foundation="lang:bi"]').click();await shot('powers');
      assert.match(await txt('.ex-note'),/match/);
      await click('reset');assert.equal(await txt('#total'),'');
      assert.deepEqual(errors,[]);console.log(engine.name(),width,'passed');await p.close();
    }
  }finally{await browser.close();}
}
(async()=>{await run(chromium,[[1024,768],[390,844],[768,1024],[1440,900]]);await run(webkit,[[1024,768]]);})().catch(e=>{console.error(e);process.exitCode=1});
