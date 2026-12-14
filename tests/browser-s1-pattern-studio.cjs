const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-03/3.3-sequences/';
async function inspect(engine,views){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    for(const [width,height] of views){
      const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
      const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(3200);
      const $=sel=>p.locator('css:light='+sel);
      const b=k=>$('[data-model="'+k+'"]'),act=async(...keys)=>{for(const k of keys)await b(k).click()};
      const field=k=>$('[data-parameter="'+k+'"]');
      const choose=(k,v)=>field(k).selectOption(v);
      const set=(k,v)=>field(k).fill(String(v));
      const text=async sel=>(await $(sel).textContent()).replace(/\s/g,'');
      const snap=async key=>{
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,key+' '+width);
        await p.screenshot({path:'.school-bank/teacher-sequence/33/'+engine.name()+width+'-'+key+'.png',fullPage:true});
      };
      await p.goto(url);await p.evaluate(()=>document.fonts.ready);
      await snap('enter');await $('[data-board="present"]').click();
      assert.equal(await $('#dots .sq-dot').count(),10);
      assert.equal(await $('.fresh,#rule').count(),0);
      await act('reveal');assert.equal(await $('.fresh').count(),4);
      await act('reveal');assert.match(await text('#rule'),/=10$/);
      await set('position',1);assert.equal(await $('.fresh').count(),0);assert.match(await text('#rule'),/=1$/);
      await act('reset','copy','turn');
      const xy=await $('[data-pair]').evaluate(el=>{
        const mat=el.getScreenCTM(),r=el.getBoundingClientRect();
        return {x:r.x+r.width/2,y:r.y+r.height/2,u:mat.a};
      });
      const moveCopy=async(offset,cancel=false)=>{
        await p.mouse.move(xy.x,xy.y);
        await p.mouse.down();await p.mouse.move(xy.x-offset*xy.u,xy.y,{steps:8});
        if(cancel)await p.keyboard.press('Escape');
        await p.mouse.up();
      };
      await moveCopy(5,true);assert.equal(await $('.sq-pair>rect').count(),0);
      await moveCopy(6);assert.match(await text('.sq-pair-message'),/重疊/);
      await snap('overlap');await act('undo');await moveCopy(5);
      assert.equal(await $('.sq-pair>rect').count(),1);
      await act('reveal','reveal');await snap('fit');
      for(const n of [1,9,4]){
        await set('position',n);
        assert.equal(await $('.sq-pair>rect').count(),1);
        assert.equal(await $('.duplicate').count(),n*(n+1)/2);
      }
      await $('[data-board="freeze"]').click();
      await act('build');
      await $('.board-reference').waitFor({state:'detached'});
      await act('reveal');assert.match(await text('.sq-evidence'),/5$/);
      await choose('kind','square');await set('position',3);
      if(engine===chromium&&width<1400){
        const cdp=await p.context().newCDPSession(p);
        const from=await b('growth:0,0').boundingBox(),to=await b('growth:0,3').boundingBox();
        const touch=(type,r)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:r?[{x:r.x+22,y:r.y+22}]:[]});
        await touch('touchStart',from);await touch('touchMove',to);await touch('touchCancel');
        assert.equal(await $('.sq-grid [aria-pressed=true]').count(),0);
        await touch('touchStart',from);await touch('touchMove',to);await touch('touchEnd');
      }else await b('growth:0,0').dragTo(b('growth:0,3'));
      assert.equal(await $('.sq-grid [aria-pressed=true]').count(),4);
      await b('strip:col').dragTo(b('growth:0,0'));
      assert.match(await text('[data-demo-details=growth] output'),/7.*已砌/);
      await act('growth:0,0','growth:4,2');
      assert.match(await text('[data-demo-details=growth] output'),/7.*位置/);
      await snap('wrong');await act('undo','undo','advance','undo','reveal','reveal');await snap('square');
      await choose('kind','linear');await set('a',5);await set('b',7);await set('position',9);
      await act('reveal','reveal');assert.match(await text('#rule'),/=57$/);await snap('largest');
      await act('chain');
      await b('rule:add').dragTo(b('destination'));await act('reveal','reveal');
      assert.match(await text('.sq-evidence'),/=6/);await act('rule:times');assert.match(await text('.sq-evidence'),/=8/);
      await b('continue:6').dragTo(b('next-term'));assert.match(await text('.sq-evidence'),/不符/);
      await choose('pattern','six');await act('rule:times','reveal');assert.match(await text('.sq-evidence'),/8≠6/);
      await snap('reject');
      await choose('pattern','multiply');await act('rule:times','reveal','reveal');assert.match(await text('.sq-evidence'),/=128/);
      await choose('pattern','fibonacci');await act('rule:sum','reveal','reveal');assert.match(await text('.sq-evidence'),/=8/);
      await $('[data-foundation="lang:bi"]').click();await snap('fib');
      await act('terms','mark:100','reveal','reveal');assert.match(await text('.sq-paper'),/=302/);
      await set('p',5);await set('q',-4);assert.match(await text('.sq-paper'),/=496/);
      await choose('formula','fraction');await set('index',8);await act('reveal','reveal');assert.match(await text('.sq-paper'),/=89/);
      await choose('formula','linear');await set('p',4);await set('q',-7);await set('index',5);
      await choose('operation','−');await act('reveal','reveal');assert.match(await text('[data-compare]'),/=12$/);
      await snap('terms');await set('index',0);assert(!/12$/.test(await text('.sq-paper')));
      await set('index',1);assert.match(await text('[data-compare]'),/=−4$/);
      const position=field('index');
      await position.blur();await position.focus();await position.selectText();await p.keyboard.type('36');
      assert.equal(await position.inputValue(),'36');
      assert.match(await text('[data-compare]'),/=136$/);
      await act('undo');assert.equal(await position.inputValue(),'1');
      await position.focus();await position.selectText();await p.keyboard.type('100');
      assert.equal(await position.inputValue(),'100');
      await set('index',0);await $('[data-foundation="lang:en"]').click();
      assert.equal(await position.inputValue(),'0');
      assert(!await $('[data-compare]').count());
      assert.match(await text('.sq-warning'),/^Enteraninteger/);
      await set('index',5);assert.match(await text('[data-compare]'),/=12$/);
      await act('reset');
      assert.deepEqual(errors,[]);console.log(engine.name(),width,'passed');await p.close();
    }
  }finally{await browser.close();}
}
(async()=>{await inspect(chromium,[[1024,768],[390,844],[768,1024],[1440,900]]);await inspect(webkit,[[1024,768]]);})().catch(e=>{console.error(e);process.exitCode=1;});
