// P53f, against the local review server. Screenshots remain in .school-bank.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('fs');
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-05/5.3-volume-of-prisms/';
const shots=process.env.MATH_HUB_SCREENSHOTS;
if(shots)fs.mkdirSync(shots,{recursive:true});
async function run(browser,engine,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:true});
  page.setDefaultTimeout(3500);
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const one=s=>page.locator(s).first();
  const click=k=>one('[data-action="'+k+'"]').click();
  const language=code=>one('[data-language="'+code+'"]').click();
  const input=key=>one('#d-'+key+'-number');
  const set=async(key,value)=>{
    const el=input(key);await el.fill(String(value));await el.press('Tab');
  };
  const progress=async()=>+await input('progress').inputValue();
  const text=selector=>one(selector).textContent();
  const shot=async tag=>{
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tag+' overflow');
    if(shots){
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:shots+'/'+engine+'-'+width+'-'+tag+'.png',fullPage:true});
    }
  };
  const touch=engine==='chrome'&&width!==1440?await page.context().newCDPSession(page):null;
  const gesture=async(dy,cancel=false)=>{
    const el=one('[data-drag=level]');
    await one('#source-tank').scrollIntoViewIfNeeded();
    const b=await el.boundingBox();
    assert.ok(b.width>=43.9);
    const x=b.x+b.width/2,y=b.y+b.height/2;
    if(touch){
      const move=(type,Y)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:Y?[{x,y:Y}]:[]});
      await move('touchStart',y);
      for(let i=1;i<=4;i++)await move('touchMove',y+dy*i/4);
      await move(cancel?'touchCancel':'touchEnd');
    }else{
      await page.mouse.move(x,y);await page.mouse.down();
      await page.mouse.move(x,y+dy,{steps:5});await page.mouse.up();
    }
  };
  try{
    await page.goto(url);
    await language('zh');await one('[data-panel=d]').tap();
    assert.equal(await page.locator('.tanks53 text').count(),0);
    assert.equal(await text('#d-equation'),'?');
    assert.equal(await progress(),0);
    await shot('initial');
    if(touch){await gesture(28,true);assert.equal(await progress(),0);}
    await gesture(28);assert.ok(await progress()>0);
    await click('undo');assert.equal(await progress(),0);
    await click('redo');assert.ok(await progress()>0);
    await click('liquid-depth');await set('progress',50);
    assert.match(await text('#source-tank'),/2\.5 cm/);
    assert.match(await text('#target-tank'),/1\.5 cm/);
    assert.equal(await page.locator('.tanks53 [data-right-angle]').count(),2);
    assert.equal(await text('#d-equation'),'?');
    await click('reveal');
    assert.match(await text('#d-equation'),/15 \+ 15 \+ 0 = 30 cm³/);
    await shot('half');
    await set('capacity',2);await click('pour-all');
    assert.match(await text('#d-equation'),/0 \+ 20 \+ 10 = 30 cm³/);
    assert.equal(await page.locator('#source-tank [data-right-angle]').count(),0);
    await shot('spill');
    await set('A',15);assert.equal(await progress(),100);
    assert.match(await text('#d-equation'),/0 \+ 30 \+ 0 = 30 cm³/);
    await set('A',20);assert.match(await text('#target-tank'),/1\.5 cm/);
    await click('pour-mould');await language('en');
    assert.match(await text('#target-tank'),/1\.5 cm/);
    await shot('mould');
    await click('pour-reverse');
    assert.equal(await text('#d-equation'),'?');
    await gesture(-30);assert.ok(+await input('depth').inputValue()>2);
    await set('depth',4);await click('liquid-depth');
    assert.match(await text('#source-tank'),/4 cm/);assert.match(await text('#target-tank'),/3 cm/);
    await click('reveal');assert.match(await text('#d-equation'),/36 ÷ 9 = 4 cm/);
    await shot('reverse');
    await click('pour-reverse');assert.equal(await progress(),100);
    assert.equal(await input('A').inputValue(),'20');
    await one('#pour-settings summary').click();
    await one('#transfer-predict').fill('1.5');await click('predict-transfer');
    assert.match(await text('#transfer-feedback'),/fits/);
    await set('a',6);assert.equal(await text('#transfer-feedback'),'');
    await language('bi');assert.equal(await one('#transfer-predict').inputValue(),'1.5');
    await click('top');await gesture(-42);
    assert.ok(await progress()<100);
    await shot('axial');
    await click('reset-d');await click('pour');
    await page.waitForFunction(()=>+document.querySelector('#d-progress-number').value>0);
    await click('pour');
    const paused=await progress();
    await page.waitForTimeout(100);assert.equal(await progress(),paused);
    await click('pour');
    await page.waitForFunction(x=>+document.querySelector('#d-progress-number').value>x,paused);
    await click('pour');await click('reset-d');assert.equal(await progress(),0);
    assert.deepEqual(errors,[]);
    console.log(engine,width,'transfer, casting, undo, replay, language OK');
  }finally{await page.close();}
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const b=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [w,h] of [[1024,768],[390,844],[768,1024],[1440,900]])await run(b,engine,w,h);
    }finally{await b.close()}
  }
})();
