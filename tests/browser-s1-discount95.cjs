// Run with the school review server. Keep MLH_SCREENSHOTS in a private folder.
const assert = require('node:assert/strict');
const {chromium,webkit} = require('playwright');
const base = (process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4697').replace(/\/$/, '');
const url = base+'/labs/s1/chapter-09/9.5-discount/';
const folder = process.env.MLH_SCREENSHOTS;

async function audit(browser,engine,width,height){
  const touch=width<1400;
  const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
  page.setDefaultTimeout(5000);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
  const live=s=>page.locator('css:light='+s);
  const act=(key,n)=>live('[data-lab-action="'+key+'"]'+(n==null?'':'[data-value="'+n+'"]')).first();
  const click=el=>touch?el.tap():el.click();
  const tap=(key,n)=>click(act(key,n));
  const reveal=k=>tap('reveal',k||'calculation');
  const mode=m=>live('#lab-model select[data-lab-control=mode]').selectOption(m);
  const point=k=>live('#lab-model [data-lab-point="'+k+'"]');
  const number=k=>live('#lab-model input[type=number][data-lab-control="'+k+'"]');
  const value=async k=>Number(await number(k).inputValue());
  const set=async(k,n)=>{
    await number(k).fill(String(n));await number(k).press('Tab');
    assert.equal(await value(k),n,k);
  };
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
  async function drag(key,delta,kind){
    const handle=point(key);
    await handle.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const [start,end]=await handle.evaluate((el,delta)=>{
      const m=el.ownerSVGElement.getScreenCTM();
      const p=new DOMPoint(+el.dataset.x,+el.dataset.y).matrixTransform(m);
      const x=p.x+Math.min(15,el.getBoundingClientRect().width/4);
      return [{x,y:p.y},{x:x+m.a*Number(el.dataset.step)*delta,y:p.y}];
    },delta);
    await gesture(start,end,kind);
  }
  async function drop(item,to,kind){
    const tag=live('[data-object="'+item+'"]');
    await tag.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const centre=async el=>{
      const rect=await el.boundingBox();
      return {x:rect.x+rect.width/2,y:rect.y+rect.height/2};
    };
    await gesture(await centre(tag),to?await centre(live('[data-receiver="'+to+'"]')):{x:5,y:height/2},kind);
  }
  async function practice(){
    await page.goto(url+'#practice');await tap('language','zh');
    const field=live('[data-upper-answer]'),score=live('[data-practice-score]');
    const prompt=()=>live('#practice>p').first().innerText();
    const choose=async(level,draws)=>{
      await page.evaluate(values=>{
        const original=Math.random;
        Math.random=()=>{
          const n=values.shift();
          if(!values.length)Math.random=original;
          return n;
        };
      },draws);
      await tap('level',level);
    };
    await choose(1,[.625,.16,.06,.5]);
    const q=await prompt();
    assert.match(q,/12\.60.*7\.5%/);
    await tap('hint');assert.equal(await live('#practice .math').count(),0);
    await field.fill('13.621622');await tap('submit');
    assert.ok(await live('.upper-incorrect').count());
    assert.match(await score.innerText(),/0 \/ 1/);
    await tap('language','bi');assert.ok((await prompt()).includes(q));
    assert.equal(await field.inputValue(),'13.621622');
    await tap('teacher');assert.equal(await live('#practice').count(),0);
    await tap('teacher');await tap('solution');
    assert.match(await live('#practice .s95-steps').innerText(),/\$155\.40/);
    if(folder)await live('#practice').screenshot({path:path('practice')});
    await tap('solution');await tap('retry');await field.fill('＄７７７／５');await tap('submit');
    assert.ok(await live('.upper-correct').count());assert.match(await score.innerText(),/0 \/ 1/);
    await tap('language','en');
    await choose(2,[.01,0,0,0,0]);
    assert.match(await prompt(),/\$40.*25%.*20%/);
    await field.fill('0');await tap('submit');assert.match(await score.innerText(),/1 \/ 2/);
    await tap('new');assert.equal(await field.inputValue(),'');
    assert.equal(await live('#practice .s95-steps').count(),0);
    await check();
  }
  async function split(){
    await page.goto(url);
    await tap('language','zh');await tap('teacher');await clean();
    assert.equal(await value('marked'),240);assert.equal(await value('sale'),180);
    assert.doesNotMatch(await text(),/25%|75%|−\$60/);
    await frame('initial');
    await tap('focus','saved');await reveal('basis');await reveal();await reveal('change');
    assert.match(await text(),/−\$60\.00/);assert.match(await text(),/−25%/);
    await frame('signed');
    for(const kind of ['cancel','escape']){
      await drag('sale',-30,kind);assert.equal(await value('sale'),180);
    }
    await drag('sale',-120);
    const moved=await value('sale');
    assert.ok(Math.abs(moved-60)<3,'sale dragged to '+moved);
    await tap('undo');assert.equal(await value('sale'),180);
    await tap('redo');assert.equal(await value('sale'),moved);
    await set('sale',60);
    assert.match(await text(),/−75%/);
    await tap('focus','paid');
    if(await act('reveal','basis').getAttribute('aria-pressed')!=='true')await reveal('basis');
    assert.match(await text(),/實付25%/);
    if(await act('reveal','calculation').getAttribute('aria-pressed')!=='true')await reveal();
    const work=live('.s95-work');
    assert.match(await work.innerText(),/25%/);
    assert.doesNotMatch(await work.innerText(),/75%/);
    await tap('conceal');assert.doesNotMatch(await text(),/25%|75%/);
    await point('sale').focus();await page.keyboard.press('ArrowRight');
    assert.equal(await value('sale'),61);
    await tap('conceal');assert.match(await work.innerText(),/\$61\.00/);
    await tap('reset');await clean();await mode('sale');
    assert.equal(await value('p'),25);assert.doesNotMatch(await text(),/\$180/);
    await set('p',35);await reveal();assert.match(await text(),/\$156\.00/);
    await set('p',20);await reveal('basis');assert.match(await text(),/8折|八折/);
    await drag('p',-15);assert.ok(Math.abs(await value('p')-35)<2);
    await tap('undo');assert.equal(await value('p'),20);
    await set('p',0);assert.match(await text(),/×\(1−0%\)=\$240\.00/);
    await set('p',100);assert.match(await text(),/×\(1−100%\)=\$0\.00/);
    await set('marked',.01);await set('p',50);
    assert.match(await text(),/≈\$0\.01/);
    await mode('prices');assert.ok(await live('.s95-warning').count());
    await tap('cancel');assert.equal(await value('marked'),.01);
    await mode('prices');await tap('fresh');assert.equal(await value('marked'),240);
    await tap('undo');assert.equal(await value('marked'),.01);
    await tap('reset');await clean();
  }
  async function ticket(){
    await tap('module',1);await clean();
    const role=async k=>assert.equal(await act('role',k).getAttribute('aria-pressed'),'true');
    await drop('receipt',null);await role('paid');
    await drop('receipt','saved','cancel');await role('paid');
    await reveal('basis');await reveal();await reveal('other');
    assert.match(await text(),/\$120\.00/);assert.match(await text(),/\$30\.00/);
    await frame('paid');
    await drop('receipt','saved');await role('saved');await clean();
    assert.doesNotMatch(await text(),/\$360/);
    await tap('undo');await role('paid');await tap('redo');await role('saved');
    await reveal('basis');await reveal();await reveal('other');
    assert.match(await text(),/\$360\.00/);assert.match(await text(),/\$270\.00/);
    await frame('saved');
    await tap('language','bi');assert.match(await text(),/\$270\.00/);await role('saved');
    // Keep the percentage caption separate from both ends of the strip.
    assert.ok(await live('#lab-model .s95-chart').first().evaluate(el=>{
      // WebKit supplies a nonempty bounding box for text inside a hidden SVG group.
      const visible=[...el.querySelectorAll('text')].filter(t=>t.checkVisibility())
        .map(t=>t.getBoundingClientRect()).filter(r=>r.width && r.height);
      return !visible.some((r,i)=>visible.slice(i+1).some(q=>
        Math.min(r.bottom,q.bottom)>Math.max(r.top,q.top)&&Math.min(r.right,q.right)>Math.max(r.left,q.left)));
    }),'coupon captions overlap');
    await frame('bi');await tap('language','zh');
    await set('p',50);assert.match(await text(),/\$180\.00/);
    await set('p',0);assert.match(await text(),/無解/);
    await set('amount',0);assert.match(await text(),/不唯一/);
    await tap('role','paid');await clean();
    await set('p',100);await reveal();assert.match(await text(),/不唯一/);
    await set('amount',100);assert.match(await text(),/無解/);
    await set('p',25);assert.match(await text(),/≈\$133\.33/);
    await check();
  }
  async function compare(){
    await tap('module',2);await clean();
    await drop('compare','cost');await reveal();
    assert.match(await text(),/盈利\$30\.00/);assert.doesNotMatch(await text(),/\$50\.00/);
    await drop('compare','marked');await clean();
    await tap('route','both');await reveal('basis');await reveal();
    assert.match(await text(),/節省\$50\.00/);assert.match(await text(),/盈利\$30\.00/);
    assert.ok((await text()).match(/25%/g).length>=2);
    await frame('equal');
    await click(live('[data-board=freeze]'));await live('.board-copy').waitFor();
    await set('cost',180);assert.match(await text(),/虧損\$30\.00/);
    assert.ok(await live('.board-copy').evaluate(el=>el.shadowRoot.textContent.includes('盈利')));
    await frame('pinned');await click(live('[data-board=remove]'));await frame('loss');
    await set('cost',120);await set('sale',120);assert.match(await text(),/回本/);
    await mode('sale');await clean();assert.equal(await value('p'),40);
    await reveal();assert.match(await text(),/\$200\.00×\(1−40%\)=\$120\.00/);
    await mode('marked');await clean();assert.equal(await value('sale'),120);
    assert.doesNotMatch(await text(),/\$200\.00|\$250\.00/);
    await reveal();assert.match(await text(),/\$120\.00÷\(1−40%\)=\$200\.00/);
    await frame('reverse');
    await set('p',100);assert.match(await text(),/無解/);
    await set('sale',0);assert.match(await text(),/不唯一/);
    await tap('reset');await clean();
    await set('marked',240);await set('sale',180);await set('cost',200);
    await tap('route','both');await reveal();
    assert.match(await text(),/25%/);assert.match(await text(),/−10%/);
    await tap('teacher');await tap('language','en');await tap('teacher');
    assert.equal(await value('sale'),180);assert.match(await text(),/−10%/);
    await tap('language','zh');
  }
  async function plan(){
    await tap('module',3);await clean();
    const show=async()=>{await reveal('first');await reveal('second');await reveal()};
    assert.doesNotMatch(await text(),/\$250\.00|回本/);
    await reveal('first');assert.match(await text(),/\$250\.00/);
    assert.doesNotMatch(await text(),/回本/);
    await reveal('second');await reveal();assert.match(await text(),/回本/);
    await frame('even');
    await set('p',25);assert.match(await text(),/\$187\.50/);assert.match(await text(),/−6\.25%/);
    await frame('unequal');
    await tap('reset');await mode('amount');await clean();assert.equal(await value('amount'),50);
    await set('cost',240);await show();assert.match(await text(),/盈利\$10\.00/);
    await set('amount',301);assert.match(await text(),/超過標價/);
    await tap('reset');await mode('target');await set('target',12);
    await show();assert.match(await text(),/\$224\.00/);assert.match(await text(),/\$280\.00/);
    await frame('target');await mode('rate');await clean();await set('target',-10);
    await set('marked',240);await show();assert.match(await text(),/25%/);
    await set('marked',150);assert.match(await text(),/高於標價/);
    await frame('impossible');await tap('reset');await clean();
    await mode('target');await set('cost',399.99);await set('target',99.9);
    await set('p',99.9);await reveal('second');
    const tag=live('.s95-chain .s95-marked .math');
    assert.match(await tag.innerText(),/\$799580\.01/);
    assert.ok(await tag.evaluate(el=>{
      const r=document.createRange();r.selectNodeContents(el);
      const lines=[...r.getClientRects()].filter(b=>b.height>0&&b.width>0);
      return new Set(lines.map(b=>b.top)).size===1 && el.scrollWidth<=el.clientWidth+1;
    }),'do not break the last cent onto a new line');
    await frame('large');await tap('reset');await clean();await check();
  }
  try{
    await split();await ticket();await compare();await plan();
    await page.goto('about:blank');await practice();
    console.log(engine,browser.version(),width,height,'S95a–e OK');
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
