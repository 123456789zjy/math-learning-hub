'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium,webkit}=require('playwright');
const url=(process.env.MLH_BASE_URL||'http://127.0.0.1:4697')+'/labs/s1/chapter-09/9.3-percentage-change/';
const folder=process.env.MLH_SCREENSHOTS||'.school-bank/teacher-sequence/93-candidate/'+(process.env.WEBKIT?'webkit':'chrome');

async function run(browser,width,height,log){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(4000);
  await p.goto(url);
  await p.waitForSelector('#lab-model .s93-chart');
  await p.evaluate(()=>document.fonts.ready);
  const find=s=>p.locator('#lab-model '+s).first();
  const press=node=>width<1400?node.tap():node.click();
  const action=(k,v)=>p.locator('[data-lab-action="'+k+'"]'+(v==null?'':'[data-value="'+v+'"]')).first();
  const act=(k,v)=>press(action(k,v)),reveal=k=>act('reveal',k);
  const board=k=>press(p.locator('[data-board="'+k+'"]').first());
  const model=()=>p.locator('#lab-model').innerText();
  const number=k=>find('input[type=number][data-lab-control="'+k+'"]');
  const edit=async(k,v)=>{await number(k).fill(String(v));await number(k).press('Tab');};
  const value=async k=>Number(await number(k).inputValue());
  const mode=k=>find('select').selectOption(k);
  const grip=k=>find('[data-lab-point="'+k+'"]');
  const snap=async tag=>{
    await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    const scene=await p.evaluate(()=>{
      const root=document.querySelector('#lab-model');
      const rect=n=>n.getBoundingClientRect();
      const overlaps=[...root.querySelectorAll('[data-bar]')].filter(bar=>{
        const role=bar.querySelector('.s93-role'),n=bar.querySelector('.s93-number');
        return rect(role).right>rect(n).left;
      });
      const targets=[...root.querySelectorAll('button,select,input,[data-lab-point]')].map(n=>Math.min(rect(n).width,rect(n).height));
      return {width:innerWidth,doc:document.documentElement.scrollWidth,height:innerHeight,targets,
        overlaps:overlaps.map(b=>b.innerHTML),read:rect(root.querySelector('[data-value=calculation]')).bottom+scrollY,
        text:root.innerText};
    });
    log.push({...scene,tag});
    await p.screenshot({path:folder+'/'+width+'-'+tag+'.png',fullPage:true});
    assert.ok(scene.doc<=width+1,tag+' overflow '+scene.doc+' > '+width);
    assert.ok(Math.min(...scene.targets)>=43.9,tag+' smallest control '+Math.min(...scene.targets));
    assert.deepEqual(scene.overlaps,[]);
    assert.doesNotMatch(scene.text,/undefined|Infinity|NaN|\+ −/);
    if(width>=1024&&tag==='direct')assert.ok(scene.read<=height,'teacher calculation off screen');
    assert.deepEqual(errors,[]);
  };
  const drag=async (k,target,interrupt)=>{
    const point=grip(k);
    await point.evaluate(n=>n.scrollIntoView({block:'center',behavior:'instant'}));
    await p.waitForTimeout(30);
    const [x,y,end]=await point.evaluate((n,value)=>{
      const rect=n.getBoundingClientRect(),ctm=n.ownerSVGElement.getScreenCTM();
      return [rect.x+rect.width/2,rect.y+rect.height/2,new DOMPoint(68+504*value/240,26).matrixTransform(ctm).x];
    },target);
    await p.mouse.move(x,y);await p.mouse.down();
    await p.mouse.move(end,target===-1?y-90:y,{steps:5});
    if(interrupt)await interrupt();
    await p.mouse.up();
  };
  await snap('open');
  assert.equal(await find('[data-lab-result]').count(),0);
  await act('teacher');
  for(const stop of [()=>p.keyboard.press('Escape'),()=>action('language','en').evaluate(n=>n.click()),
    ()=>grip('current').evaluate(n=>n.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true,pointerId:1})))]){
    await drag('current',150,stop);
    assert.equal(await value('current'),102);
  }
  await drag('current',-1);
  assert.equal(await value('current'),102);
  await act('language','zh');
  await reveal('basis');
  assert.match(await model(),/變化量為 \+22/);
  assert.doesNotMatch(await model(),/27.5%/);
  await reveal('calculation');
  await snap('direct');
  assert.match(await model(),/27.5%/);
  await drag('current',60);assert.equal(await value('current'),60);
  assert.match(await model(),/−25%/);await snap('drop');
  await act('undo');assert.equal(await value('current'),102);
  await act('redo');assert.equal(await value('current'),60);
  await grip('current').press('ArrowRight');assert.equal(await value('current'),61);
  await act('undo');await act('swap');assert.match(await model(),/≈ \+33.3%/);
  await act('conceal');assert.doesNotMatch(await model(),/33.3%/);
  await drag('current',60);await act('conceal');assert.match(await model(),/沒有變化/);
  assert.equal(await find('[data-percent-change]').count(),0);
  await edit('original',0);assert.match(await model(),/沒有定義/);await snap('zero');
  await edit('original',80);await mode('apply');await edit('p',200);
  assert.match(await model(),/80 × \(1 \+ 200%\) = 240/);await snap('increase');
  await edit('p',-25);assert.match(await model(),/減少量為 20/);await snap('decrease');
  await reveal('calculation');await reveal('basis');
  assert.equal(await find('[data-bar=end] [data-quantity]').count(),0);
  await mode('reverse');await edit('current',24);await edit('p',-20);await snap('unknown');
  await reveal('basis');assert.match(await model(),/24 ↔ 80%/);
  assert.doesNotMatch(await model(),/÷/);
  await reveal('calculation');assert.match(await model(),/24 ÷ \(1 − 20%\) = 30/);await snap('reverse');
  await act('repurpose');assert.equal(await value('delta'),-24);await snap('delta');
  assert.match(await model(),/24 ÷ 20% = 120/);assert.match(await model(),/= 96/);
  await edit('delta',24);assert.match(await model(),/沒有符合/);
  await edit('delta',0);await edit('p',0);assert.match(await model(),/不唯一/);
  await mode('reverse');await edit('p',-100);assert.match(await model(),/無解/);
  await edit('current',0);assert.match(await model(),/不唯一/);
  await edit('current',240);await edit('p',-99);assert.match(await model(),/= 24000/);
  await edit('p',47);await snap('fraction');
  await act('reset');assert.equal(await value('current'),102);
  assert.equal(await find('[data-lab-result]').count(),0);
  await act('module','1');await reveal('basis');await snap('one-scale');
  await reveal('align');await reveal('calculation');await snap('aligned');
  assert.match(await model(),/50%/);assert.match(await model(),/25%/);
  const amounts=()=>p.locator('#lab-model [data-quantity]').evaluateAll(ns=>ns.map(n=>Number(n.dataset.quantity)));
  assert.deepEqual(await amounts(),[1,1.5,1,1.25]);
  await edit('d',140);assert.match(await model(),/16.7%/);
  await reveal('align');await drag('d',180);
  // At phone width one physical pointer pixel can span over one unit.
  const landed=await value('d');
  assert.ok(Math.abs(landed-180)<=(width<450?1:0));
  if(landed!==180)await grip('d').press(landed<180?'ArrowRight':'ArrowLeft');
  assert.equal(await value('d'),180);
  await reveal('align');assert.deepEqual(await amounts(),[1,1.5,1,1.5]);
  await act('language','bi');await snap('aligned-bi');
  await edit('a',1);await edit('c',240);await snap('extreme');
  await act('module','2');await reveal('basis');assert.doesNotMatch(await model(),/91/);
  await reveal('calculation');assert.match(await model(),/130 − 39 = 91/);await snap('consecutive');
  await edit('p',100);assert.match(await model(),/200 − 200 = 0/);
  await edit('p',0);assert.match(await model(),/100 − 0 = 100/);
  if(width===1024||width===1440){
    await board('freeze');await edit('p',30);await snap('frozen');
    assert.equal(await p.locator('.board-copy .s93').count(),1);
    await board('remove');await board('pen');
    const {x,y}=await grip('original').boundingBox();
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+60,y,{steps:6});await p.mouse.up();
    assert.equal(await p.locator('.board-ink path').count(),1);
    await board('undo');assert.equal(await p.locator('.board-ink path').count(),0);await board('pointer');
  }
  await act('teacher');await act('language','en');await act('practice-open');
  const input=i=>p.locator('[data-upper-answer]').nth(i);
  const score=()=>p.locator('[data-practice-score]').innerText();
  await act('level','2');
  for(let i=0;i<20&&await p.locator('[data-upper-answer]').count()!==2;i++)await act('new');
  assert.equal(await p.locator('[data-upper-answer]').count(),2);
  const prompt=()=>p.locator('#practice > p').first().innerText();
  const text=await prompt();
  const [d,r]=Array.from(text.matchAll(/\d+(?:\.\d+)?/g),m=>Number(m[0]));
  const a=Math.round(100*d/r),b=Math.round(100*(a+(text.includes('decreased')?-d:d)))/100;
  await input(0).fill('1/0');await act('submit');assert.match(await score(),/0 \/ 0/);
  await input(1).fill('123');await act('hint');assert.equal(await p.locator('#practice .stage').count(),0);
  await act('language','zh');assert.equal(await input(0).inputValue(),'1/0');await act('submit');
  assert.match(await score(),/0 \/ 1/);await act('language','en');assert.equal(await prompt(),text);
  await act('retry');await input(0).fill(String(2*a)+'/2');await input(1).fill(String(b));
  await act('submit');assert.equal(await p.locator('.upper-correct').count(),1);
  await act('language','zh');assert.match(await score(),/0 \/ 1/);
  assert.equal(await p.locator('#practice .stage').count(),3);
  await snap('practice');
  await p.close();
}
(async()=>{
  const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({channel:'chrome'}));
  fs.mkdirSync(folder,{recursive:true});
  const log={version:browser.version(),scenes:[]};
  try{
    for(const [w,h] of [[1024,768],[390,844],[768,1024],[1440,900]]){
      await run(browser,w,h,log.scenes);
      console.log('9.3',w,h,'passed');
    }
  }finally{
    fs.writeFileSync(folder+'/check.json',JSON.stringify(log,null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
