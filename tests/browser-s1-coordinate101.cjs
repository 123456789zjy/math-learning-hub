// Run with the school review server. Keep MLH_SCREENSHOTS in a private folder.
const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');
const base = (process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4697').replace(/\/$/, '');
const url = base+'/labs/s1/chapter-10/10.1-rectangular-coordinates/';
const folder = process.env.MLH_SCREENSHOTS;

async function audit(browser,engine,width,height){
  const touch=width<1400;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
  page.setDefaultTimeout(8000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const live=s=>page.locator('css:light='+s);
  const act=(key,n)=>live('[data-lab-action="'+key+'"]'+(n==null?'':'[data-value="'+n+'"]')).first();
  const click=el=>touch?el.tap():el.click();
  const tap=(key,n)=>click(act(key,n));
  const reveal=k=>tap('reveal',k);

  const point=k=>live('#lab-model [data-lab-point="'+k+'"]');
  const text=async()=>(await live('#lab-model').innerText()).replace(/\s+/g,'');
  const clean=async()=>assert.equal(await live('#lab-model [data-lab-action="reveal"][aria-pressed=true]').count(),0);
  const path=name=>folder+'/'+engine+'-'+width+'-'+name+'.png';
  async function check(){
    assert.deepEqual(errors,[]);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.doesNotMatch(await text(),/NaN|Infinity|undefined|\+−|\$−/);
  }
  async function frame(name) {
    await live('.lab-header [data-board=freeze]').waitFor({state:'attached'});
    await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo({top:0,behavior:'instant'});});
    await check();
    if(folder)await page.screenshot({path:path(name)});
  }
  async function gesture(start,end,kind='drop'){
    const at=i=>({x:start.x+(end.x-start.x)*i/8,y:start.y+(end.y-start.y)*i/8});
    if(engine==='chrome' && touch && kind!=='escape'){
      const session=await page.context().newCDPSession(page);
      const send=(type,...touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      try{
        await send('touchStart',at(0));
        for(let i=1;i<=8;i++)await send('touchMove',at(i));
        await send(kind==='cancel'?'touchCancel':'touchEnd');
      }finally{await session.detach()}
    }else{
      await page.mouse.move(start.x,start.y);await page.mouse.down();
      await page.mouse.move(end.x,end.y,{steps:8});
      if(kind==='escape'||kind==='cancel')await page.keyboard.press('Escape');
      await page.mouse.up();
    }
    assert.equal(await live('.drag-ghost').count(),0);
  }

  const board=live('#lab-model .grid101');
  const result=live('#lab-model [data-coordinate-result]');
  const readout=async()=> (await result.innerText()).replace(/\s+/g,'');
  async function at(x,y,svg=board){
    await svg.scrollIntoViewIfNeeded();
    await svg.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    return svg.evaluate((el,[x,y])=>{
      const pos=new DOMPoint(294+x*32,230-y*32).matrixTransform(el.getScreenCTM());
      return {x:pos.x,y:pos.y};
    },[x,y]);
  }
  async function place(x,y,svg=board){
    const p=await at(x,y,svg);
    if(touch)await page.touchscreen.tap(p.x,p.y);else await page.mouse.click(p.x,p.y);
  }
  async function drag(from,to,kind,svg=board){
    const a=await at(...from,svg),b=await at(...to,svg);
    const target=await page.evaluate(({x,y})=>document.elementFromPoint(x,y)?.outerHTML.slice(0,180),a);
    if(svg===board)assert.match(target,/g101-hit/,JSON.stringify({a,b,target,from,to}));
    await gesture(a,b,kind);
  }
  const pos=k=>point(k).evaluate(e=>[(e.dataset.x-294)/32,(230-e.dataset.y)/32]);
  const exact=live('#lab-model input[data-lab-control=coords]');
  async function edit(pair){
    await exact.fill(pair);await exact.press('Tab');
  }
  async function read(){
    await page.goto(url);await tap('language','zh');await tap('teacher');await clean();
    assert.equal(await result.count(),0);await frame('initial');
    assert.ok((await point('a').boundingBox()).width>=43.9);
    await reveal('projection');
    assert.equal(await live('[data-coordinate-guides]').count(),1);assert.equal(await result.count(),0);
    await reveal('position');assert.match(await readout(),/3,−2/);assert.doesNotMatch(await readout(),/象限/);
    for(const mode of ['cancel','escape']){
      await drag([3,-2],[-2,1],mode);assert.deepEqual(await pos('a'),[3,-2]);
    }
    await drag([3,-2],[0,-2]);assert.deepEqual(await pos('a'),[0,-2]);
    await tap('undo');assert.deepEqual(await pos('a'),[3,-2]);await tap('redo');assert.deepEqual(await pos('a'),[0,-2]);
    await reveal('location');assert.match(await readout(),/y軸.*不屬/);await frame('axis');
    await tap('conceal');assert.equal(await result.isVisible(),false);
    await point('a').focus();await page.keyboard.press('ArrowLeft');assert.deepEqual(await pos('a'),[-1,-2]);
    await tap('conceal');assert.match(await readout(),/−1,−2/);
    await tap('language','bi');assert.deepEqual(await pos('a'),[-1,-2]);assert.match(await readout(),/QuadrantIII/);
    await tap('language','zh');await tap('reset');await clean();
    await tap('swap');await reveal('position');await frame('swap');
    await drag([3,-2],[3,3]);assert.match(await readout(),/重合/);
    await frame('same');
    await tap('step');assert.match(await readout(),/6,6/);await tap('zoom',1);
    assert.match(await readout(),/6,6/);await tap('zoom',-1);
    await tap('step');await reveal('precise');
    await edit('（−４，−２）');assert.deepEqual(await pos('a'),[-4,-2]);
    for(const raw of ['(99,3','(2,99)','(2.5,0)']){
      await edit(raw);assert.deepEqual(await pos('a'),[-4,-2]);
      assert.equal(await exact.getAttribute('aria-invalid'),'true');
      assert.equal(await exact.inputValue(),raw);
    }
    await edit('(-4,-2)');await tap('connect');
    assert.match(await text(),/重合/);await tap('point','B');
    await drag([-4,-2],[-5,1]);assert.deepEqual(await pos('a'),[-4,-2]);assert.deepEqual(await pos('b'),[-5,1]);
    await tap('reset');await clean();
    assert.ok(await act('undo').isDisabled());assert.ok(await act('redo').isDisabled());
  }
  async function lines(){
    await tap('module',1);await clean();
    await drag([1,1],[0,-1]);assert.deepEqual(await pos('cross'),[0,-1]);
    await reveal('coordinates');assert.match(await readout(),/P\(0,−1\)/);
    await tap('reset');await tap('mode','free');await clean();
    await drag([-3,1],[-3,-3]);await reveal('coordinates');assert.match(await readout(),/延長/);
    await frame('outside');
    await drag([-2,-2],[-3,-3]);assert.match(await readout(),/P\(−3,−3\)/);await frame('endpoint');
    await tap('example');await reveal('coordinates');assert.match(await readout(),/−1,1/);
    for(const [key,re] of [['x',/−2,0/],['y',/0,2/],['both',/−1,1/]]){
      await tap('target',key);assert.equal(await result.count(),0);await reveal('coordinates');
      assert.match(await readout(),re);
    }
    await tap('example');await reveal('coordinates');assert.match(await readout(),/重疊/);
    await frame('overlap');
    await drag([0,0],[2,0]);assert.match(await readout(),/2,0/);
    await drag([2,0],[3,0]);assert.doesNotMatch(await readout(),/P\(/);
    await tap('reset');await clean();
  }
  async function cards(){
    await tap('module',2);await clean();
    await tap('mode','seats');await tap('rank',3);
    assert.equal(await live('.s101-chair.in-row').count(),5);await frame('row');
    await tap('seat',2);await reveal('grid');assert.match(await readout(),/2,3/);await frame('seat');
    const [dx,dy]=await live('#lab-model .s101-chair').evaluateAll(nodes=>{
      const [first,second,below]=[nodes[0],nodes[1],nodes[5]].map(node=>node.getBoundingClientRect());
      return [second.x-first.x,below.y-first.y];
    });
    assert.ok(Math.abs(dx-dy)<1&&Math.min(dx,dy)>=43.9,JSON.stringify({dx,dy}));
    await tap('mode','plot');await clean();assert.equal(await live('[data-grid-point]').count(),0);
    await place(2,-4);assert.deepEqual(await pos('a'),[2,-4]);
    await reveal('column');await reveal('row');await reveal('compare');assert.match(await readout(),/次序/);
    await frame('reverse');
    await drag([2,-4],[-4,2]);assert.match(await readout(),/都符合/);await frame('correct');
    await tap('undo');assert.deepEqual(await pos('a'),[2,-4]);await tap('redo');
    for(const [id,x,y] of [['B',0,-3],['C',5,-1],['D',2,4]]){
      await tap('point',id);await clean();await place(x,y);assert.deepEqual(await pos(id.toLowerCase()),[x,y]);
    }
    await tap('links','loop');assert.equal(await live('[data-segment]').count(),4);
    await tap('language','en');assert.deepEqual(await pos('b'),[0,-3]);
    await tap('language','zh');await frame('loop');await tap('reset');
  }
  async function claim(){
    await tap('module',3);await clean();
    assert.equal(await live('[data-segment]').count(),0);
    await reveal('sides');await reveal('ac');await frame('one');
    await reveal('bd');await reveal('check');
    assert.equal(await live('[data-pass=true]').count(),1);
    await drag([1,-1],[0,0]);assert.equal(await live('[data-pass=true]').count(),2);
    await reveal('coordinates');assert.match(await readout(),/P\(0,0\)/);await frame('agree');
    await click(live('[data-board=freeze]'));await live('.board-copy').waitFor();
    // Wait for the projection toolbar to finish its reflow before moving D.
    await live('.board-copy').evaluate(async el=>{
      const next=()=>new Promise(done=>requestAnimationFrame(done));
      const bounds=()=>[el.clientWidth,el.clientHeight,el.shadowRoot.querySelector('svg.grid101')?.getBoundingClientRect().width];
      let last=bounds();
      for(let n=0;n<12;++n){
        await next();
        const current=bounds();
        if(current.every((v,i)=>v>0&&Math.abs(v-last[i])<.1))return;
        last=current;
      }
      throw Error('Pin view has not settled');
    });
    await point('d').focus();await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');
    assert.deepEqual(await pos('d'),[4,2]);
    assert.match((await live('.board-copy').evaluate(el=>el.shadowRoot.textContent)).replace(/\s+/g,''),/0,0/);
    await frame('pin');await click(live('[data-board=remove]'));
    assert.equal(await live('#lab-model [data-pass=true]').count(),1);
    assert.deepEqual(await live('#lab-model .frac span').allTextContents(),['4','7','4','7']);
    await frame('fraction');
    await drag([4,2],[4,-4]);assert.match(await text(),/凸四邊形/);assert.equal(await result.count(),0);
    await tap('undo');assert.equal(await live('#lab-model .frac').count(),2);
    await tap('reset');await clean();await check();
  }
  async function practice(){
    await page.goto(url+'#practice');await tap('language','zh');
    const choose=async(level,values)=>{
      await page.evaluate(vals=>{
        const original=Math.random;
        Math.random=()=>{const n=vals.shift();if(!vals.length)Math.random=original;return n;};
      },values);
      await tap('level',level);
    };
    const score=live('[data-practice-score]');
    const answer=live('#practice [data-grid-answer] .grid101');
    const field=live('#practice [data-practice-builder] input');
    await choose(1,[.4,.21,.7]);
    assert.match(await live('#practice>p').first().innerText(),/−4, 2/);
    await place(2,-4,answer);assert.equal(await field.inputValue(),'(2, −4)');
    await tap('submit');assert.match(await live('.upper-incorrect').innerText(),/次序/);
    await tap('language','bi');assert.equal(await field.inputValue(),'(2, −4)');
    await tap('teacher');await tap('teacher');await tap('solution');
    assert.ok(await live('.g101-solution [data-coordinate-guides]').count());
    await tap('solution');await tap('retry');
    await drag([2,-4],[-4,2],'escape',answer);assert.equal(await field.inputValue(),'(2, −4)');
    await drag([2,-4],[-4,2],'drop',answer);assert.equal(await field.inputValue(),'(−4, 2)');
    await tap('submit');assert.equal(await live('.upper-correct').count(),1);
    assert.match(await score.innerText(),/0 \/ 1/);
    if(folder)await live('#practice').screenshot({path:path('practice')});
    await choose(1,[.1,.21,.7]);
    const raw=live('[data-upper-answer]');
    await raw.fill('（－４，２）');await tap('submit');assert.match(await score.innerText(),/1 \/ 2/);
    await tap('new');assert.equal(await live('.g101-solution').count(),0);
    await check();
  }
  try{
    await read();await lines();await cards();await claim();
    await page.goto('about:blank');await practice();
    console.log(engine,browser.version(),width,height,'S101a–e OK');
  }catch(error){
    console.error(engine,width,await text());throw error;
  }finally{await page.close()}
}

(async()=>{
  for(const [engine,launcher] of [['chrome',chromium],['webkit',webkit]]){
    const b=await launcher.launch(engine==='chrome'?{channel:'chrome'}:{});
    try{
      await Promise.all([[1024,768],[390,844],[768,1024],[1440,900]].map(([w,h])=>audit(b,engine,w,h)));
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
