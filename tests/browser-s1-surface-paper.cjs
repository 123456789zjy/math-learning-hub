const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(p,engine,w,h){
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  await p.goto(base+'/labs/s1/chapter-05/5.4-surface-area/');
  const el=q=>p.locator('css:light='+q).first();
  const act=k=>el('[data-action="'+k+'"]').click();
  const lang=k=>el('[data-language="'+k+'"]').click();
  const out=()=>el('section > output').innerText();
  const pick=i=>el('[data-pick="'+i+'"]').click();
  const get=k=>el('[data-key="'+k+'"]');
  const select=(k,v)=>get(k).selectOption(v);
  const num=async(k,v)=>{
    const input=el('[data-num="'+k+'"]');
    await input.fill(String(v));await input.blur();
  };
  const snap=async tag=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+tag);
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+w+'-'+tag+'.png',fullPage:true});
  };
  const drag=async(selector,dx,dy)=>{
    const node=el(selector);
    await el(m).scrollIntoViewIfNeeded();
    const r=await node.boundingBox(),x=r.x+(selector===m?12:r.width/2),y=r.y+(selector===m?12:r.height/2);
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:10});await p.mouse.up();
  };
  const m='#main-view',poly=m+' polygon[data-face="2"]',mark='[data-right-angle]';
  await lang('zh');await p.evaluate(()=>document.fonts.ready);
  assert.equal(await out(),'已塗 0');await snap('start');
  const top=await el('[data-action="display-details"]').boundingBox();
  if(w>=1024)assert.ok(top.y+top.height<h);
  await el(poly).click();
  assert.match(await out(),/已塗 1/);
  await act('display-details');assert.match(await out(),/21 cm²/);
  await drag(m,45,16);assert.match(await out(),/已塗 1/);await act('undo');
  await act('display-gaps');await snap('selected');
  for(const i of [0,1,3,4])await pick(i);
  assert.match(await out(),/96 cm²/);
  await act('remove');await pick(2);assert.match(await el('.error54').innerText(),/側面/);
  await pick(1);assert.match(await out(),/90 cm²/);await snap('open-end');
  await act('tab1');assert.equal(await el('[data-pick="1"]').isDisabled(),true);
  await act('tab0');await act('undo');assert.match(await out(),/96 cm²/);
  await act('clear');await pick(0);await act('tab1');
  assert.equal(await el('[data-pick="0"]').getAttribute('aria-pressed'),'true');
  assert.doesNotMatch(await out(),/cm/);
  const grip=m+' [data-drag="t"]';
  if(engine==='chrome'&&w===1024){
    const cd=await p.context().newCDPSession(p);
    await el(m).scrollIntoViewIfNeeded();const r=await el(grip).boundingBox();
    const touch=(type,x)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{id:1,x:r.x+23+x,y:r.y+23}]});
    await touch('touchStart',0);await touch('touchMove',60);await touch('touchMove',110);
    assert.ok(+await get('t').inputValue()>0);await touch('touchCancel');assert.equal(await get('t').inputValue(),'0');
    await cd.detach();
  }
  await drag(grip,w<500?95:150,0);
  const progress=+await get('t').inputValue();
  assert.ok(progress>10&&progress<98,'drag '+progress);
  await drag(m,42,10);await lang('bi');assert.equal(+await get('t').inputValue(),progress);
  await snap('partial');await lang('zh');
  await num('t',100);
  await act('flat');await act('display-measureNet');
  assert.equal(await p.locator('[data-net-measure]').count(),4);
  assert.equal(await p.locator(mark).count(),1);
  assert.match(await out(),/12 cm/);assert.doesNotMatch(await out(),/2B/);
  await act('display-details');assert.match(await out(),/96 cm²/);
  await snap('net');
  await act('display-roles');await act('display-letters');await snap('all-labels');
  for(const view of ['side','topView']){
    await act(view);assert.equal(await p.locator('[data-net-measure]').count(),0);
    assert.match(await out(),/正看紙帶/);
  }
  await act('flat');await act('display-roles');await act('display-letters');
  await act('display-measureNet');await act('display-details');
  const edge=async token=>el(m+' [data-edge="'+token+'"]').click();
  await edge('2:1');await edge('1:1');
  assert.match(await out(),/不同/);await snap('mismatch');
  await edge('2:1');await edge('4:3');
  assert.match(await out(),/吻合/);await act('reverse');
  await p.waitForFunction(()=>Number(document.querySelector('[data-key=t]').value)<95);
  await act('play');const paused=await get('t').inputValue();await p.waitForTimeout(170);assert.equal(await get('t').inputValue(),paused);
  await num('t',0);await snap('refold');
  await select('kind','notch');await el('#hinge54 summary').click();
  await select('top','2');assert.match(await el('.error54').innerText(),/重疊/);
  assert.equal(await get('top').inputValue(),'1');
  await select('cut','3');await select('bottom','4');await num('t',58);
  await act('iso');await snap('concave');
  await act('reset');assert.equal(await get('t').inputValue(),'0');
  await act('tab2');await select('kind','trapezium');
  assert.ok(await el('#net-view').isHidden());
  for(const i of [0,1,2,3])await act('walk-'+i);
  assert.equal(await get('t').inputValue(),'100');
  await act('display-measureNet');await act('display-details');
  assert.match(await out(),/22 cm/);assert.match(await out(),/184 cm²/);
  await el('#dims54 summary').click();await num('h',7);assert.match(await out(),/206 cm²/);
  await num('h',90);assert.match(await out(),/206 cm²/);assert.equal(await get('h').inputValue(),'7');
  await snap('strip');await act('reverseWalk');await act('walk-1');assert.equal(await get('t').inputValue(),'100');
  assert.match(await out(),/BA → AD → DC → CB/);
  assert.match(await out(),/56 . 28 . 35 . 35/);
  await select('kind','parallel');await act('display-inner');assert.match(await out(),/面內/);
  await num('w',2);assert.match(await out(),/延長/);
  assert.equal(await p.locator('[data-extension]').count(),1);
  await num('w',3);assert.match(await out(),/端點/);
  await num('w',7);
  await drag(m+' [data-drag=h]',0,-23);assert.ok(+await get('h').inputValue()>6);
  await act('undo');assert.equal(await get('h').inputValue(),'6');
  await act('tab7');await select('claim','oblique');assert.doesNotMatch(await out(),/cm/);
  await act('display-details');assert.match(await out(),/斜柱/);assert.equal(await p.locator(mark).count(),1);await snap('oblique');
  for(const view of ['side','topView']){
    await act(view);assert.equal(await p.locator(mark).count(),0);assert.match(await out(),/正面/);
  }
  await act('front');assert.equal(await p.locator(mark).count(),1);
  await act('tab5');await el('[data-assess-level="challenge"]').click();
  await el('[data-practice-kind]').selectOption('cost');
  await el('[data-assess-answer]').fill('0');await lang('en');
  assert.equal(await el('[data-assess-answer]').inputValue(),'0');
  await el('[data-assess-check]').click();assert.equal(await p.locator('#practice ol').count(),0);
  await lang('bi');await el('[data-assess-solution]').click();assert.ok(await el('#practice ol').isVisible());await snap('practice');
  await act('tab1');await act('tab5');assert.equal(await el('[data-practice-kind]').inputValue(),'cost');
  assert.ok(await el('#practice ol').isVisible());await el('[data-assess-retry]').click();
  assert.equal(await el('[data-assess-answer]').inputValue(),'');
  await lang('zh');await act('tab0');await act('reset');assert.equal(await out(),'已塗 0');
  assert.deepEqual(errors,[]);
  console.log(engine,w,'paper, joins, strip, error, languages and practice OK');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const page=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await run(page,engine,width,height);
        await page.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
