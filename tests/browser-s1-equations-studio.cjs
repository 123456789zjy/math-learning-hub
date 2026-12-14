const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-04/4.1-equations/';
async function inspect(engine,views){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    for(const [width,height] of views){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
      const errors=[];p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack);});p.setDefaultTimeout(3200);
      const $=sel=>p.locator('css:light='+sel);
      const b=k=>$('[data-model="'+k+'"]'),act=async(...keys)=>{for(const k of keys)await b(k).click()};
      const field=k=>$('[data-parameter="'+k+'"]');
      const choose=(k,v)=>field(k).selectOption(String(v));
      const set=(k,v)=>field(k).fill(String(v));
      const text=async sel=>(await $(sel).textContent()).replace(/\s/g,'');
      const snap=async key=>{
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,key+' '+width);
        await p.screenshot({path:'.school-bank/teacher-sequence/41/'+engine.name()+width+'-'+key+'.png',fullPage:true});
      };
      await p.goto(url);await p.evaluate(()=>document.fonts.ready);
      await snap('enter');await $('[data-board="present"]').click();
      assert.equal(await text('.eq-main'),'2x+5=−1');
      await act('eq:−','reveal','undo');assert.match(await text('.eq-lab .info'),/−3/);
      await act('reset');
      await b('term:1').dragTo(b('side:1'));
      assert.equal(await text('.eq-main'),'2x=−6');
      await act('why','factor:0');assert.equal(await text('.eq-main'),'x=−3');
      await snap('divide');await act('undo','undo','factor:0','term:1');
      assert.equal(await text('.eq-main'),'x=−3');
      await set('k',0);await act('eq:×');assert.match(await text('.eq-paper'),/0=0/);
      await set('trial','-3');assert.match(await text('.eq-paper'),/−1=−1/);
      await act('eq:÷');assert.match(await text('.eq-tools [role=status]'),/零/);
      for(const [n,actions,answer] of [[1,['term:2','term:1','factor:0'],'x=3'],[4,['term:3','factor:2'],'−6=x'],[5,['outer','term:1'],'x=19'],[6,['outer','term:1'],'x=−1'],[7,['outer','term:1'],'x=24']]){
        await choose('index',n);await act(...actions);assert.equal(await text('.eq-main'),answer);
      }
      await act('mode:identify','reset','equal','category:0');assert.equal(await $('.eq-lab .right-answer').count(),1);
      await act('equal','category:1','square','category:2');assert.equal(await $('.eq-lab .right-answer').count(),1);
      await choose('index',2);await set('trial',2);await act('trial','verdict');assert.match(await text('.eq-check'),/5≠4/);
      await set('trial','5/2');assert.match(await text('.eq-check'),/92=92/);
      await snap('check');await act('second');assert.equal(await field('trial').count(),0);
      await choose('index',3);await act('swap','trial','verdict');assert.match(await text('.eq-check'),/0=0/);
      await act('mode:balance','reset');await choose('take',2);
      await b('pan:0').dragTo(b('remove'));assert.equal(await text('.eq-current'),'2x<8');await p.evaluate(()=>Promise.all(document.getAnimations().filter(a=>a.effect.target?.closest('.eq-scale')).map(a=>a.finished)));await snap('tilt');
      await act('pan:1','divide');assert.equal(await text('.eq-current'),'x=3');
      await act('undo','undo','undo','divide');assert.equal(await text('.eq-current'),'x+1=4');
      await choose('take',1);await act('remove-both','why','reveal');assert.equal(await text('.eq-current'),'x=3');
      await $('[data-foundation="lang:bi"]').click();await snap('both');assert.equal(await text('.eq-current'),'x=3');
      await $('.eq-edit summary').click();await choose('units',1);await act('divide');assert.match(await text('.eq-tools [role=status]'),/Wholepieces/);
      await choose('bags',4);await choose('units',8);await choose('total',6);await snap('max');
      assert.deepEqual(errors,[]);console.log(engine.name(),width,'passed');await p.close();
    }
  }finally{await browser.close();}
}
(async()=>{await inspect(chromium,[[1024,768],[390,844],[768,1024],[1440,900]]);await inspect(webkit,[[1024,768]]);})().catch(e=>{console.error(e);process.exitCode=1;});
