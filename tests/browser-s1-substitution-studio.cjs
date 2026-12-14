// Set NODE_PATH to playwright and MLH_PREVIEW_URL to the local review server.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-03/3.2-formulas/';
const folder='.school-bank/teacher-sequence/32/';
async function check(engine,views){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    for(const [width,height] of views){
      const touch=engine===chromium&&width<1400;
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
      const errors=[];
      p.setDefaultTimeout(3500);p.on('pageerror',e=>errors.push(e.message));
      const cdp=touch?await p.context().newCDPSession(p):null;
      const $=sel=>p.locator('css:light='+sel);
      const model=k=>$('[data-model="'+k+'"]').first();
      const click=k=>model(k).click();
      const field=k=>$('[data-parameter="'+k+'"]');
      const mode=v=>field('mode').selectOption(v);
      const param=(k,v)=>field(k).fill(String(v));
      const text=async sel=>(await $(sel).textContent()).replace(/\s+/g,'');
      const shot=async tag=>{
        assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tag+' layout '+width);
        await p.screenshot({path:folder+engine.name()+'-'+width+'-'+tag+'.png',fullPage:true});
      };
      const center=async tgt=>{const b=await tgt.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2}};
      async function drag(from,to,cancel=false){
        await from.scrollIntoViewIfNeeded();if(to.boundingBox)await to.scrollIntoViewIfNeeded();
        const a=await center(from),b=to.boundingBox?await center(to):{x:a.x+to.x,y:a.y+to.y};
        if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[a]});
        else {await p.mouse.move(a.x,a.y);await p.mouse.down();}
        for(let j=1;j<=6;j++){
          const pt={x:a.x+(b.x-a.x)*j/6,y:a.y+(b.y-a.y)*j/6};
          if(touch)await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[pt]});
          else await p.mouse.move(pt.x,pt.y);
        }
        if(touch)await cdp.send('Input.dispatchTouchEvent',{type:cancel?'touchCancel':'touchEnd',touchPoints:[]});
        else {if(cancel)await p.keyboard.press('Escape');await p.mouse.up();}
      }
      await p.goto(url);await p.evaluate(()=>document.fonts.ready);
      await $('[data-board="present"]').click();await shot('initial');
      assert.equal(await $('.sub-work,.substitution .info').count(),0);
      await drag(model('card:a'),$('[data-receiver=unknown]'));assert.equal(await $('.sub-error').count(),1);
      await drag(model('card:a'),$('[data-receiver=a]').last(),true);assert.equal(await $('.sub-work').count(),0);
      await drag(model('card:a'),$('[data-receiver=a]').last());
      assert.equal(await text('.sub-work'),'y=2×(−2)2+3×(−2)+5');
      assert.equal(await $('.sub-used').count(),2);
      await drag(model('take:a'),$('.sub-tray'));
      assert.equal(await $('.sub-work').count(),0);
      await click('undo');await click('parts');await click('reveal');
      assert.equal(await text('.sub-parts'),'y=8−6+5');assert.equal(await text('.substitution .info'),'y=7');
      await shot('both-x');
      if(width===1024){
        await $('[data-board=freeze]').click();await param('a',2);
        assert.equal(await text('.substitution .info'),'y=19');await shot('pinned');
        await $('[data-board=freeze]').click();
      }
      await param('a',-.5);assert.equal(await text('.substitution .info'),'y=4');
      await param('a',0);assert.equal(await text('.substitution .info'),'y=5');
      await click('reset');await mode('dual');
      await click('slot:other');assert.match(await text('.sub-work'),/2x2\+3x\+\(−3\)/);
      await click('reveal');assert.equal(await text('.substitution .info'),'y=−1');
      await click('conceal');assert.equal(await $('.sub-used').count(),1);
      await click('formula-zone');assert.equal(await $('.sub-used').count(),3);await shot('dual');
      await mode('grid');assert.equal(await $('[data-cell]').count(),12);
      await model('drag:length').scrollIntoViewIfNeeded();
      const u=(await $('.sub-grid').boundingBox()).width*23/400;
      await drag(model('drag:length'),{x:4*u,y:0});
      assert.equal(await $('[data-cell]').count(),24);
      await drag(model('drag:width'),{x:0,y:3*u});
      assert.equal(await $('[data-cell]').count(),48);
      await click('undo');assert.equal(await $('[data-cell]').count(),24);await click('redo');
      await drag($('[data-object=A]'),$('[data-object=lw]'));
      assert.equal(await text('.sub-builder'),'A=lw');
      await click('swap');await click('reverse');assert.equal(await text('.sub-builder'),'wl=A');
      await click('parts');await click('reveal');assert.match(await text('.substitution .info'),/48cm²/);await shot('quadruple');
      await param('length',1);await param('width',1);await click('compare');await shot('formula');
      assert.equal(await $('[data-cell]').count(),1);
      await mode('temperature');await shot('zero-before');
      await click('parts');await click('reveal');assert.match(await text('.substitution .info'),/≈−31.67°C/);
      await shot('negative');
      for(const [f,c] of [[23,'−5'],[32,'0'],[41,'5']]){
        await param('F',f);assert.equal(await text('.substitution .info'),'C='+c+'°C');
      }
      const span=await $('.sub-thermo').boundingBox();
      await drag(model('marker'),{x:0,y:18*span.height/386});
      // Browser pointer coordinates round at CSS pixel boundaries. One pixel is about 1 °F.
      const moved=Number(await field('F').inputValue());
      assert(Math.abs(moved-23)<=1);
      assert.equal(await model('marker').textContent(),moved+'°F');
      await p.keyboard.press('Tab');
      await model('marker').focus();await p.keyboard.press('ArrowUp');
      assert.equal(Number(await field('F').inputValue()),moved+1);
      for(const bad of ['','23.5','201']){
        await param('F',bad);assert.equal(await field('F').getAttribute('aria-invalid'),'true');
        assert(!await $('#work').isVisible());
      }
      await param('F',-100);await shot('scale-low');await param('F',200);await shot('scale-high');
      await mode('prices');await click('reveal');assert.match(await text('.substitution .info'),/26.*剛好/);
      await param('count1',6);assert.match(await text('.substitution .info'),/38.*不足/);
      await mode('ribbon');await click('reveal');assert.match(await text('.substitution .info'),/38cm/);
      await mode('triangle');await click('parts');await click('reveal');await shot('triangle');
      assert.match(await text('.substitution .info'),/12cm²/);
      await mode('square');await click('reveal');assert.match(await text('.substitution .info'),/16cm/);
      await mode('speed');await click('reveal');assert.match(await text('.substitution .info'),/6m\/s/);
      await mode('index');await click('reveal');assert.match(await text('.substitution .info'),/16kg/);
      await param('height',1.2);await click('parts');
      assert.equal(await $('.sub-parts .frac').count(),1);
      assert.equal(await text('.sub-parts .frac>span:last-child'),'1.44');
      assert.match(await text('.substitution .info'),/25kg/);
      await $('[data-foundation="lang:bi"]').click();await shot('index');
      await click('reset');assert.equal(await $('.substitution .info').count(),0);
      await mode('grid');await shot('grid-bi');
      await $('[data-foundation="lang:en"]').click();await click('compare');await shot('classify');
      assert.deepEqual(errors,[]);
      console.log(engine.name(),width,touch?'touch':'mouse','OK');await p.close();
    }
  }finally{await browser.close()}
}
(async()=>{await check(chromium,[[1024,768],[390,844],[768,1024],[1440,900]]);await check(webkit,[[1024,768]])})().catch(e=>{console.error(e);process.exitCode=1});
