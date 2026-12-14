const { chromium,webkit }=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const url=base+'/labs/s1/chapter-05/5.1-polygons-and-areas/';
async function verify(browser,width,height){
 const pg=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
 const folder='.school-bank/teacher-sequence/51-regions/'+browser.browserType().name()+'-'+width+'-';
 const errors=[];pg.on('pageerror',e=>errors.push(e.message));pg.setDefaultTimeout(4500);
 await pg.addInitScript(()=>{let seed=1451;Math.random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;});
 const el=s=>pg.locator('css:light='+s),first=s=>el(s).first(),text=()=>el('.work > output').innerText();
 const a=async(...ids)=>{for(const id of ids)await first('[data-do="'+id+'"]').click()};
 const r=async(...ids)=>{for(const id of ids)await first('[data-r51="'+id+'"]').click()};
 const v=k=>el('[data-rkey="'+k+'"][type=number]');
 const set=async(k,n)=>{await v(k).fill(String(n));await v(k).press('Tab');};
 const scene=()=>el('[data-scene="1"]').click();
 const snap=async name=>{
   await pg.evaluate(async()=>{window.scrollTo(0,0);await document.fonts.ready;});
   await pg.screenshot({path:folder+name+'.png',fullPage:true});
   assert.ok(await pg.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' viewport');
 };
 try{
   await pg.goto(url);await a('zh','tab3');await scene();
   await snap('begin');assert.doesNotMatch(await text(),/cm²/);
   await r('layers','patch','height','sum');
   assert.match(await text(),/24 \+ 12 − 8 = 28 cm²/);await snap('count');
   await r('wings');assert.match(await text(),/24 \+ 12 − 2 × 8 = 20 cm²/);
   await r('open');assert.equal(await el('[data-counted=copy]').count(),2);await snap('open');
   await r('open','together');
   const pull=k=>el('[data-pull='+k+']');
   const move=async(k,x,y)=>{
     await pull(k).scrollIntoViewIfNeeded();
     const box=await pull(k).boundingBox();
     const start=[box.x+box.width/2,box.y+box.height/2];
     await pg.mouse.move(...start);await pg.mouse.down();await pg.mouse.move(start[0]+x,start[1]+y,{steps:8});await pg.mouse.up();
   };
   await move('u',0,64);const after=await v('u').inputValue();assert.ok(+after<6);
   await r('undo');assert.equal(await v('u').inputValue(),'6');await r('redo');assert.equal(await v('u').inputValue(),after);
   await a('bi');assert.equal(await v('u').inputValue(),after);await snap('bi');
   await a('en');await el('.tools51 summary').click();await set('shift',1);
   await set('b',4);await set('u',2);await set('v',8);await snap('shear');
   await r('parallel');assert.match(await text(),/33.6 cm²|36.8 cm²/);await snap('parallel');
   await r('reset');assert.doesNotMatch(await text(),/cm²/);
   await a('zh','tab4');await scene();assert.doesNotMatch(await text(),/28|48/);
   await r('compare');assert.match(await text(),/33 cm²/);await r('equation');assert.match(await text(),/48 − 5x = 28/);
   await r('answer');assert.match(await text(),/4 cm/);await snap('reverse');
   await r('answer','rotate');await move('x',55,0);assert.ok(+(await v('x').inputValue())>3);
   await r('undo');assert.equal(await v('x').inputValue(),'3');
   await set('x',4);assert.match(await text(),/28 cm²/);
   await set('target',30);assert.match(await text(),/48 − 5x = 30/);
   await set('x',3.6);assert.match(await text(),/剛好/);
   await set('target',48);assert.match(await text(),/超出/);await set('target',28);
   await r('external','equation','compare','answer','rotate');assert.match(await text(),/5 cm/);await snap('external');
   await a('tab5');await scene();
   const choose=k=>el('.work select').selectOption(k);
   const submit=()=>el('[data-transfer-check]').click();
   await snap('identify');
   await choose('foot');
   const foot=first('svg [data-pick]');await foot.focus();await pg.keyboard.press('Enter');
   assert.equal(await foot.getAttribute('aria-pressed'),'true');
   await submit();assert.match(await text(),/垂線/);await snap('alt');
   await choose('turn');
   const answer=el('[data-transfer-answer]');
   await answer.fill('6');await a('en','tab1','tab5');
   assert.equal(await answer.inputValue(),'6');await submit();assert.match(await text(),/copies/i);await snap('turn');
   await choose('twice');
   const facts=await el('.tools51 p').innerText();
   const lengths=[...facts.matchAll(/([0-9.]+) cm/g)].map(m=>+m[1]);
   const b=Number((await el('.work svg text').allTextContents()).find(x=>x.includes('cm')).split(' ')[0]);
   const [u,w,h]=lengths;
   const expected=b*(u+w-h*(/wings/.test(await el('.tools51 h3').innerText())?2:1))/2;
   await answer.fill(String(expected));await submit();assert.match(await text(),/^Correct/);
   await a('bi');await snap('twice');assert.match(await text(),/正確/);await el('[data-transfer-next]').click();assert.equal(await answer.inputValue(),'');
   await a('zh','tab3');await el('[data-board=present]').click();
   await el('[data-board=freeze]').click();await pull('v').press('ArrowUp');await pg.waitForTimeout(130);
   assert.ok(await el('.board-reference').isVisible());await snap('frozen');
   await a('tab4');await pg.waitForTimeout(130);assert.equal(await el('.board-reference').isVisible(),false);
   assert.deepEqual(errors,[]);
   console.log(browser.browserType().name(),width,'regions passed');
 }finally{await pg.close()}
}
(async()=>{
 for(const engine of [chromium,webkit]){
   const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
   try{for(const [w,h] of [[1024,768],[390,844],[768,1024],[1440,900]])await verify(browser,w,h);}
   finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
