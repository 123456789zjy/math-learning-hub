/* Set MATH_HUB_SCREENSHOTS to a private folder to save evidence. */
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-05/5.4-surface-area/';
async function run(p,engine,width){
  const errors=[];
  p.on('pageerror',err=>errors.push(err.message));
  p.setDefaultTimeout(5000);
  const q=sel=>p.locator('css:light='+sel).first(),click=key=>q('[data-package="'+key+'"]').click();
  const lang=k=>q('[data-language="'+k+'"]').click();
  const inspect=async name=>{
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,name+' '+width);
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+width+'-'+name+'.png',fullPage:true});
  };
  const out=()=>q('.pack-results').innerText();
  const band=i=>p.locator('[data-band="'+i+'"] rect:first-child').evaluateAll(els=>els.reduce((n,r)=>n+r.width.baseVal.value,0));
  const solid=q('[data-solid="1"]'), left=q('[data-solid="0"]');
  const choice=k=>q('[data-key="compare"]').selectOption(k);
  const number=k=>q('#pack-'+k).inputValue();
  await p.goto(url);
  await lang('zh');await q('[data-action=tab3]').click();
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await q('.pack-results').isVisible(),false);
  assert.equal(await q('.pack-strips').isVisible(),false);
  await inspect('open');
  const leftBefore=await left.innerHTML(),rightBefore=await solid.innerHTML();
  await solid.press('ArrowLeft');
  assert.notEqual(await left.innerHTML(),leftBefore);
  assert.notEqual(await solid.innerHTML(),rightBefore);
  await solid.press('Home');
  await click('paper0');
  assert.ok(await band(0)>0);assert.equal(await band(1),0);
  await click('paper');
  assert.ok(Math.abs((await band(0))/(await band(1))-16/14)<1e-6);
  await click('measures');assert.equal(await p.locator('.pack-solids [data-right-angle]').count(),2);
  await click('details');
  assert.match(await out(),/104 cm²/);assert.match(await out(),/94 cm²/);
  await inspect('aligned');
  await q('[data-cycle="1"]').click();
  assert.equal(await p.locator('[data-band="1"][data-panel-index="0"] circle').count(),1);
  await q('[data-band="1"][data-panel-index="1"]').click();
  assert.equal(await p.locator('[data-band="1"][data-panel-index="1"] circle').count(),1);
  await q('.pack-bands').press('ArrowRight');
  assert.equal(await p.locator('.pack-bands circle').count()>0,true);
  await solid.scrollIntoViewIfNeeded();
  const grip=async()=>{
    const box=await q('[data-package-grip]').boundingBox();
    return [box.x+box.width/2,box.y+box.height/2];
  };
  if(engine==='chrome'&&width<1400){
    const c=await p.context().newCDPSession(p),[x,y]=await grip();
    const touch=(type,d)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:d==null?[]:[{x:x+d,y,id:1,radiusX:3,radiusY:3}]});
    await touch('touchStart',0);await touch('touchMove',35);
    assert.notEqual(await number('w'),'3');
    await touch('touchCancel');
    assert.equal(await number('w'),'3');
    await c.detach();
  }
  const [x,y]=await grip();
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+32,y,{steps:6});await p.mouse.up();
  const after=await number('w');assert.ok(+after>3);
  await q('[data-history="undo"]').click();assert.equal(await number('w'),'3');
  await q('[data-history="redo"]').click();assert.equal(await number('w'),after);
  await lang('en');assert.equal(await number('w'),after);
  await choice('perimeter');
  assert.match(await out(),/90 cm²/);assert.match(await out(),/94 cm²/);
  assert.ok(Math.abs((await band(0))-(await band(1)))<1e-6);
  await inspect('perimeter');
  await choice('volume');
  assert.equal((await out()).match(/60 cm³/g)?.length,2);
  assert.match(await out(),/104 cm²/);assert.match(await out(),/94 cm²/);
  await q('#pack-w').fill('2');
  assert.match(await out(),/7\.5 cm/);
  await q('#pack-w').press('Tab');
  assert.equal(await number('w'),'2');
  assert.equal((await out()).match(/60 cm³/g)?.length,2);
  await q('#pack-d').fill('2');await q('#pack-d').press('Tab');
  assert.equal(await number('d'),'4');
  assert.equal(await q('.pack-error').isVisible(),true);
  await q('[data-key=pack-kind]').selectOption('triangle');
  await choice('area');await choice('volume');
  assert.equal(await q('[data-key=pack-kind]').inputValue(),'triangle');
  assert.equal((await out()).match(/30 cm³/g)?.length,2);
  await lang('bi');await inspect('triangle');
  await choice('height');await lang('zh');
  await q('#pack-h').fill('1');await q('#pack-h').press('Tab');
  await click('views');await click('top');
  assert.match(await q('.pack-hint').innerText(),/沿視線方向/);
  await inspect('top');
  await click('iso');await inspect('short');
  await q('[data-action=tab4]').click();await q('[data-action=tab3]').click();
  assert.equal(await number('h'),'1');
  await q('[data-history=reset]').click();
  assert.equal(await number('w'),'3');assert.equal(await q('.pack-results').isVisible(),false);
  assert.deepEqual(errors,[]);
  console.log(engine,width,'P54e passed');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const page=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await run(page,engine,width);
        await page.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
