const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  for(const [width,height] of [[390,844],[1024,768]]){
   const pg=await b.newPage({viewport:{width,height},hasTouch:true});
   const cdp=await pg.context().newCDPSession(pg);
   await pg.goto(base+'/labs/s1/chapter-05/5.1-polygons-and-areas/');
   await pg.evaluate(()=>document.fonts.ready);
   const tap=async selector=>pg.locator(selector).first().tap();
   const drag=async(selector,dx,dy,end='touchEnd')=>{
     const handle=pg.locator(selector);
     await pg.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
     await handle.scrollIntoViewIfNeeded();
     const box=await handle.boundingBox();
     const x=box.x+box.width/2,y=box.y+box.height/2;
     assert.ok(box.width>=43.9&&box.height>=43.9);
     const move=(type,t=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t<0?[]:[{x:x+t*dx,y:y+t*dy,id:1,radiusX:4,radiusY:4,force:.7}]});
     await move('touchStart');
     for(let step=1;step<=8;step++)await move('touchMove',step/8);
     await move(end,-1);
   };
   await tap('[data-board=present]');await tap('[data-do=tab4]');await tap('[data-do=guides]');
   await drag('[data-shift]',112,0,'touchCancel');
   assert.equal(await pg.locator('[data-key=s]').inputValue(),'2');
   await drag('[data-shift]',112,0);
   assert.ok(+(await pg.locator('[data-key=s]').inputValue())>=6);
   await pg.screenshot({path:'.school-bank/teacher-sequence/51-regions/'+width+'-shift-touch.png',fullPage:true});
   await tap('[data-scene="1"]');
   await drag('[data-pull=x]',0,-48);
   assert.ok(+(await pg.locator('[type=number][data-rkey=x]').inputValue())>3);
   await tap('[data-do=tab3]');await tap('[data-scene="1"]');
   await drag('[data-pull=u]',0,48);
   assert.ok(+(await pg.locator('[type=number][data-rkey=u]').inputValue())<6);
   await pg.close();console.log('Chrome',width,'touch, cancellation and three handles passed');
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
