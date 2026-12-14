const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-05/5.3-volume-of-prisms/';
async function run(page,engine,width,height){
  const problems=[];
  page.on('pageerror',e=>problems.push(e.message));
  page.setDefaultTimeout(4500);
  const q=selector=>page.locator('css:light='+selector).first();
  const act=name=>q('[data-action="'+name+'"]').click();
  const lang=name=>q('[data-language="'+name+'"]').click();
  const text=()=>q('#count53').textContent();
  const check=async tag=>{
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2),false,engine+'/'+width+'/'+tag);
    if(dir){
      await page.evaluate(()=>scrollTo(0,0));
      await page.screenshot({path:dir+'/'+engine+'-'+width+'-'+tag+'.png',fullPage:true});
    }
  };
  await page.goto(url);
  await lang('zh');
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await text(),'');
  assert.equal(await page.locator('#stack polygon').count(),26);
  if(width>=1024){
    assert.ok((await q('[data-action="reveal"]').boundingBox()).y+44<=height);
    await page.locator('#stack polygon').first().waitFor({state:'visible'});
    const span=await page.locator('#stack polygon').evaluateAll(polys=>{
      const bounds=polys.map(p=>p.getBoundingClientRect());
      return Math.max(...bounds.map(b=>b.right))-Math.min(...bounds.map(b=>b.left));
    });
    assert.ok(span>=220,'cube stack span '+span);
  }
  await check('start');
  await act('edit-plan');
  const row=(index,pos)=>q('[data-drag="row-'+index+'"] rect[rx]:nth-of-type('+(pos+1)+')');
  await row(2,2).click();
  const third=row(3,3);
  await third.scrollIntoViewIfNeeded();
  const r=await third.boundingBox(),s=await row(3,1).boundingBox();
  const x0=r.x+r.width/2,x1=s.x+s.width/2,y0=r.y+r.height/2;
  if(engine==='chrome'&&width<1400){
    const cdp=await page.context().newCDPSession(page);
    const move=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t==null?[]:
      [{x:x0+t*(x1-x0),y:y0,id:1,radiusX:3,radiusY:3,force:.7}]});
    await move('touchStart',0);await move('touchMove',1);
    assert.equal(await q('[data-key="row-3"]').inputValue(),'1');
    await move('touchCancel');
    assert.equal(await q('[data-key="row-3"]').inputValue(),'3');
    await move('touchStart',0);
    for(let t=1;t<=6;t++)await move('touchMove',t/6);
    await move('touchEnd');
    await cdp.detach();
  }else{
    await page.mouse.move(x0,y0);await page.mouse.down();
    await page.mouse.move(x1,y0,{steps:8});await page.mouse.up();
  }
  await act('base');await act('reveal');await act('rows');
  assert.match(await text(),/3 \+ 3 \+ 2 \+ 1 = 9.*18 cm³/);
  await check('footprint');
  await act('edit-plan');
  await q('#stack').scrollIntoViewIfNeeded();
  const rail=await q('#stack').boundingBox(),x=rail.x+rail.width-27;
  const y=n=>rail.y+rail.height-28-(rail.height-56)*(n-1)/7;
  await page.mouse.move(x,y(2));await page.mouse.down();await page.mouse.move(x,y(5),{steps:9});await page.mouse.up();
  assert.match(await text(),/45 cm³/);
  await act('undo');assert.match(await text(),/18 cm³/);
  await act('redo');assert.match(await text(),/45 cm³/);
  await q('#isolate').selectOption('-2');assert.match(await text(),/45 cm³/);
  assert.match(await q('#layer-unit').innerText(),/隱藏第 2 層/);
  await lang('en');assert.match(await q('#layer-unit').innerText(),/Layer 2 hidden/);
  await q('#aim53 summary').click();await q('#predict').fill('60');await act('predict');
  assert.match(await q('#prediction-result').innerText(),/3 empty/);
  await lang('bi');assert.match(await text(),/45 cm³/);
  await check('hidden');await lang('zh');
  await act('reset-a');assert.equal(await text(),'');
  await act('play-layers');
  await page.waitForFunction(()=>document.getElementById('a-layers-number').value==='3');
  await act('play-layers');
  const p=await q('#a-layers-number').inputValue();
  await page.waitForTimeout(725);
  assert.equal(await q('#a-layers-number').inputValue(),p);
  assert.equal(await text(),'');
  await act('play-layers');
  await page.waitForFunction(()=>document.getElementById('a-layers-number').value==='5');
  await act('plate');await act('reveal');assert.match(await text(),/6 cm³/);
  await act('record-a');assert.match(await q('#a-samples').textContent(),/0\.56$/);
  await check('half');
  await act('reset-a');assert.equal(await text(),'');
  await act('edit-plan');await q('#layer-size53 summary').click();
  await q('#a-length-number').fill('6');await q('#a-width-number').fill('6');
  await q('[data-key="row-5"]').press('ArrowLeft');
  await act('base');assert.match(await text(),/= 35/);
  await act('full-plan');assert.match(await text(),/= 36/);
  await q('#a-length-number').fill('7');await q('#a-length-number').press('Tab');
  assert.equal(await q('#a-length-number').inputValue(),'6');
  await act('reset-a');assert.equal(await text(),'');
  assert.deepEqual(problems,[]);
  console.log(engine,width,'layers passed');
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
