// Run against a local review server. MLH_SCREENSHOTS can point to a private folder.
const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');
const origin=(process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4697').replace(/\/$/,'');
const url=origin+'/labs/s1/chapter-09/9.4-profit-and-loss/';
const folder=process.env.MLH_SCREENSHOTS;

async function audit(browser,engine,width,height){
  const touch=width<1400;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  page.setDefaultTimeout(4500);
  const live=css=>page.locator('css:light='+css);
  const act=(name,n)=>live('[data-lab-action="'+name+'"]'+(n===undefined?'':'[data-value="'+n+'"]'));
  const click=element=>touch?element.tap():element.click();
  const tap=(...args)=>click(act(...args));
  const number=k=>live('#lab-model input[type=number][data-lab-control="'+k+'"]');
  const value=async k=>Number(await number(k).inputValue());
  const set=async(k,n)=>{
    await number(k).fill(String(n));
    await number(k).press('Tab');
    assert.equal(await value(k), n, k);
  };
  const point=k=>live('#lab-model [data-lab-point="'+k+'"]');
  const text=async()=>(await live('#lab-model').innerText()).replace(/\s+/g,'');
  const mode=name=>live('#lab-model select[data-lab-control="mode"]').selectOption(name);
  const reveal=(key='calculation')=>tap('reveal',key);
  const clean=async()=>assert.equal(await live('#lab-model [data-lab-result]:visible').count(),0);
  const frame=async name=>{
    await live('.lab-header [data-board="freeze"]').waitFor({state:'attached'});
    await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo({top:0,behavior:'instant'})});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name);
    assert.doesNotMatch(await text(),/NaN|Infinity|undefined|\+−|\$−/);
    if(folder) await page.screenshot({path:folder+'/'+engine+'-'+width+'-'+name+'.png'});
    assert.deepEqual(errors,[]);
  };
  // Use the rendered scale. Grab away from the centre so a jump on first
  // contact is distinguishable from rounding to a whole dollar.
  async function drag(key,delta,kind='drop') {
    const handle=point(key);
    await handle.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const [x,y,end]=await handle.evaluate((el,delta)=>{
      const matrix=el.ownerSVGElement.getScreenCTM();
      const p=new DOMPoint(+el.dataset.x,+el.dataset.y).matrixTransform(matrix);
      const step=Number(el.dataset.step)*matrix.a;
      const dx=Math.min(16,el.getBoundingClientRect().width/3);
      return [p.x+dx,p.y,p.x+dx+delta*step];
    },delta);
    if(touch&&engine==='chrome'&&kind!=='escape'&&kind!=='outside'){
      const cdp=await page.context().newCDPSession(page);
      const send=(type,x,y)=>cdp.send('Input.dispatchTouchEvent',{type,
        touchPoints:type==='touchEnd'||type==='touchCancel'?[]:[{x,y}]});
      try{
        await send('touchStart',x,y);
        for(let i=1;i<=6;i++)await send('touchMove',x+i*(end-x)/6,y);
        await send(kind==='cancel'?'touchCancel':'touchEnd');
      }finally{await cdp.detach()}
    } else {
      await page.mouse.move(x,y);await page.mouse.down();
      await page.mouse.move(end,y,{steps:6});
      if(kind==='outside')await page.mouse.move(end,y+90);
      if(kind==='escape'||kind==='cancel')await page.keyboard.press('Escape');
      await page.mouse.up();
    }
  }

  try{
    await page.goto(url);await tap('language','zh');await tap('teacher');
    await clean();await frame('initial');
    assert.equal(await value('sale'),175);
    assert.doesNotMatch(await text(),/25%|35\.00/);
    await reveal('difference');await reveal('basis');await reveal();
    assert.match(await text(),/\+25%/);
    await drag('sale',-70);
    assert.ok(Math.abs(await value('sale')-105)<=1, 'Grip should travel with the selling price, got '+await value('sale'));
    await tap('undo');assert.equal(await value('sale'),175);
    await tap('redo');await set('sale',105);
    assert.match(await text(),/−25%/);
    await frame('loss');
    await drag('sale',60,'escape');assert.equal(await value('sale'),105);
    await drag('sale',60,'outside');assert.equal(await value('sale'),105);
    await point('sale').focus();await page.keyboard.press('ArrowRight');
    assert.equal(await value('sale'),106);await tap('undo');assert.equal(await value('sale'),105);
    await drag('base',70,'cancel');assert.equal(await value('base'),140);
    await tap('even');assert.equal(await value('sale'),140);
    assert.match(await text(),/回本/);
    await set('sale',139.99);assert.match(await text(),/−\$0\.01/);
    await set('sale',140.01);assert.match(await text(),/\+\$0\.01/);
    await tap('conceal');await clean();await set('sale',100);
    await mode('reverse');assert.equal(await value('sale'),100);
    assert.equal(await value('base'),140);assert.equal(await number('p').count(),0);
    await tap('cancel');await tap('reset');await clean();
    await mode('reverse');await clean();
    assert.doesNotMatch(await text(),/\$140/);
    await reveal();assert.match(await text(),/\$175\.00÷\(1\+25%\)=\$140\.00/);
    await set('p',-100);assert.match(await text(),/無解/);
    await set('sale',0);assert.match(await text(),/不唯一/);

    await tap('module',2);await clean();
    assert.equal(await value('sale'),180);assert.equal(await value('p'),-25);
    await reveal('basis');assert.match(await text(),/75%/);assert.doesNotMatch(await text(),/\$240/);
    await reveal();assert.match(await text(),/\$240/);
    await frame('sale');
    await tap('repurpose');await clean();
    assert.equal(await value('delta'),180);assert.equal(await value('p'),-25);
    await reveal('basis');await reveal();assert.match(await text(),/\$720.*\$540/);
    await frame('difference');
    await set('delta',36);await set('p',15);assert.match(await text(),/\$276/);
    await tap('direction','loss');assert.match(await text(),/\$204/);
    await set('p',0);assert.match(await text(),/沒有符合/);
    await set('delta',0);assert.match(await text(),/不唯一/);
    await tap('reset');await set('sale',0.01);await set('p',100);await reveal();
    assert.match(await text(),/≈\$0\.01/);assert.match(await text(),/不足一仙/);
    await tap('reset');await mode('amount');
    assert.equal(await value('delta'),60);await reveal();assert.match(await text(),/−25%/);
    await mode('apply');await clean();assert.equal(await value('base'),240);
    await reveal();assert.match(await text(),/\$180/);

    await tap('module',1);await clean();
    assert.doesNotMatch(await text(),/\$390|−2.5%/);
    await reveal('basis');await reveal('difference');await reveal();
    assert.match(await text(),/−2\.5%/);
    await frame('joined');
    await set('d',250);assert.match(await text(),/=0%/);
    await set('d',260);assert.match(await text(),/\+2\.5%/);
    await mode('reverse');await clean();assert.equal(await number('a').count(),0);
    await set('b',180);await set('p',-10);await set('c',100);await set('d',135);
    await reveal();assert.match(await text(),/\$200.*\+5%/);
    await frame('reverse-pair');
    await set('p',-100);await set('b',0);await set('d',0);
    const conclusion=()=>live('#lab-model .s94-work').innerText();
    assert.match(await conclusion(),/−100%/);
    await set('d',15);assert.match(await conclusion(),/不唯一/);

    await tap('module',3);await clean();
    // The unmarked $100 ruler tick is present for every sale, including $120.
    assert.deepEqual(await live('#lab-model .s94-price').allTextContents(),['$120.00','$120.00']);
    assert.doesNotMatch(await text(),/\$100\.00|\$150|−4%/);
    await frame('predict');
    await reveal('basis');await reveal('difference');await reveal();
    assert.match(await text(),/−4%/);assert.match(await text(),/−\$10\.00/);
    await frame('same-sale');
    await click(live('[data-board=freeze]'));await live('.board-copy').waitFor();
    await mode('cost');await clean();
    assert.equal(await value('price'),120);assert.equal(await value('p'),20);
    await reveal('basis');await reveal('difference');await reveal();
    assert.match(await text(),/\+\$24\.00.*−\$24\.00/);assert.match(await text(),/=0%/);
    assert.ok(await live('.board-copy').evaluate(el=>el.shadowRoot.textContent.includes('−4%')));
    await frame('pinned');
    await click(live('[data-board=remove]'));await frame('same-cost');
    await mode('sale');await set('price',150);await set('p',25);
    await reveal();assert.match(await text(),/−6\.25%/);
    await tap('language','bi');await frame('bilingual');
    await tap('language','en');assert.match(await text(),/−6\.25%/);
    await set('price',0.01);await set('p',20);
    assert.match(await text(),/−4%/);assert.doesNotMatch(await text(),/−\$0\.00/);
    await set('p',0);assert.match(await text(),/=0%/);
    await tap('reset');await clean();assert.equal(await value('price'),120);
    assert.equal(await value('p'),20);assert.deepEqual(errors,[]);

    // Enter practice via the public anchor, independently of the lesson. Pin
    // just the challenge draw for A sold at $38.40 (+20%), B $48 → $38.40.
    await page.goto('about:blank');
    await page.goto(url+'#practice');await tap('language','zh');
    const prompt=()=>live('#practice>p').first().innerText();
    const ans=live('[data-upper-answer]'), score=live('[data-practice-score]');
    await page.evaluate(()=>{
      const values=[.95,.01,.02,.1,.8,.1,.5],original=Math.random;
      Math.random=()=>values.length?values.shift():original();
    });
    await tap('level',2);
    const q=await prompt();assert.match(q,/38\.40.*20%.*48.*38\.40/);
    await tap('hint');assert.equal(await live('#practice .math').count(),0);
    await ans.fill('0');await tap('submit');
    assert.match(await score.innerText(),/0 \/ 1/);
    assert.ok(await live('.upper-incorrect').count());
    await tap('solution');
    await page.evaluate(()=>document.fonts.ready);
    assert.match(await live('#practice').innerText(),/−4%/);
    if(folder)await live('#practice').screenshot({path:folder+'/'+engine+'-'+width+'-worked.png'});
    await tap('language','bi');
    assert.ok((await prompt()).includes(q));assert.equal(await ans.inputValue(),'0');
    await tap('teacher');assert.equal(await live('#practice').count(),0);
    await tap('teacher');await tap('solution');await tap('retry');
    await ans.fill('−８／２％');await tap('submit');
    assert.ok(await live('.upper-correct').count());assert.match(await score.innerText(),/0 \/ 1/);
    await tap('language','en');await tap('new');
    assert.equal(await ans.inputValue(),'');assert.equal(await live('#practice .math').count(),0);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log(engine,browser.version(),width,height,'S94a–e OK');
  }finally{await page.close()}
}
(async()=>{
  for(const [engine,launcher] of [['chrome',chromium],['webkit',webkit]]){
    const b=await launcher.launch(engine==='chrome'?{channel:'chrome'}:{});
    try{
      const sizes=[[1024,768],[390,844],[768,1024],[1440,900]];
      await Promise.all(sizes.map(([w,h])=>audit(b,engine,w,h)));
    } finally {await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
