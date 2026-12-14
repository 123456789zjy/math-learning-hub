const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(page,engine,width){
  page.setDefaultTimeout(3700);
  const errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  await page.goto(base+'/labs/s1/chapter-06/6.2-addition-and-subtraction/');
  const el=sel=>page.locator(sel).first();
  const btn=id=>el('[data-action="'+id+'"]');
  const get=async sel=>(await el(sel).textContent()).replace(/\s/g,'');
  const click=async(...ids)=>{for(const id of ids)await btn(id).click();};
  const input=key=>el('[data-coefficient="'+key+'"]');
  const set=async(key,n)=>{await input(key).fill(String(n));await input(key).press('Enter');};
  const type=async(key,n,before)=>{
    const f=input(key);
    await f.focus();await f.selectText();await f.pressSequentially(String(n));await f.press('Tab');
    assert.equal(await f.inputValue(),String(before));
  };
  const snap=async name=>{
    await page.evaluate(()=>scrollTo(0,0));
    if(dir)await page.screenshot({path:dir+'/'+engine+'-'+width+'-'+name+'.png',fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+name);
    assert.doesNotMatch(await get('.c62-studio'),/NaN|undefined/);
  };
  const add=async i=>click('object:source:'+i,'receiver:contributors');
  const drag=async(from,to,cancel=false)=>{
    const start=btn(from),end=btn(to);
    await start.scrollIntoViewIfNeeded();
    const [a,b]=await Promise.all([start.boundingBox(),end.boundingBox()]);
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();
    await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:9});
    await el('.drag-ghost').waitFor();
    if(cancel)await page.keyboard.press('Escape');
    await page.mouse.up();
  };
  await click('language:zh','scene:coefficient');
  await page.evaluate(()=>document.fonts.ready);
  await el('[data-board=present]').click();
  await snap('open');
  assert.equal(await input('guess').count(),0);
  assert.doesNotMatch(await get('.c62-studio'),/p=9/);
  await drag('object:source:3','receiver:contributors',true);
  assert.equal(await el('.board-presenting').count(),1);
  assert.ok(await btn('undo').isDisabled());
  if(engine==='chrome'&&width===1024){
    const cd=await page.context().newCDPSession(page);
    const point=async k=>{const b=await btn(k).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};};
    const start=await point('object:source:3'),end=await point('receiver:contributors');
    const fire=(type,p)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
    for(const finish of ['touchCancel','touchEnd']){
      await fire('touchStart',start);await fire('touchMove',end);await fire(finish);
      assert.equal(await btn('undo').isDisabled(),finish==='touchCancel');
    }
    await click('undo');
  }
  await add(1);assert.match(await get('[data-c-error]'),/一次項/);
  assert.ok(await btn('undo').isDisabled());
  await drag('object:source:3','receiver:contributors');
  await add(3);assert.match(await get('[data-c-error]'),/重計/);
  await snap('first');
  await btn('object:source:0').press('Enter');await btn('receiver:contributors').press('Space');
  assert.match(await get('.c62-goal'),/p−4=5/);
  await set('guess',9);assert.match(await get('[data-c-test]'),/符合目標/);
  await type('known',-10,-4);await type('target',13,5);await type('known',4.5,-4);
  await type('guess',31,9);
  assert.match(await get('[data-c-test]'),/符合目標/);
  await type('target',-12,-12);await click('undo');assert.equal(await input('target').inputValue(),'5');
  await type('target',13,5);await click('redo');assert.equal(await input('target').inputValue(),'-12');
  await click('undo','undo');assert.equal(await input('guess').inputValue(),'');await click('redo');
  await set('other',5);assert.match(await get('[data-c-test]'),/符合目標/);
  await click('coeff-sign','language:bi','coeff-show');
  assert.match(await get('.c62-slot:nth-child(2)'),/−\(−4\)=\+4/);
  assert.match(await get('[data-c-test]'),/13.*Targetnotreached/);
  assert.match(await get('[data-c-proof]'),/p=5−4=1/);
  await snap('proof');
  console.log(engine,width,'bi guess',Math.round((await input('guess').boundingBox()).y));
  await set('guess',1);
  await set('known',0);
  assert.equal(await input('known').inputValue(),'-4');assert.match(await get('[data-c-error]'),/zero/);
  await set('guess',31);assert.equal(await input('guess').inputValue(),'1');
  await set('target',0);await set('guess',-4);
  assert.match(await get('[data-c-test]'),/Matchestarget/);
  await click('undo');assert.equal(await input('guess').inputValue(),'1');
  await click('redo');assert.equal(await input('guess').inputValue(),'-4');
  await set('target',4);await set('guess',0);assert.match(await get('[data-c-test]'),/Matchestarget/);
  await click('language:en','example');assert.equal(await input('guess').count(),0);
  await add(3);await add(0);await set('guess',4);assert.match(await get('[data-c-test]'),/Matchestarget/);
  await click('example');await add(0);await add(3);
  await set('guess',-7);assert.match(await get('[data-c-test]'),/3−\(−7\)=10/);
  await click('coeff-show');assert.match(await get('[data-c-proof]'),/p=3−\(−4\)=7/);
  await snap('second');
  await click('language:zh','coeff-pair');
  assert.equal(await el('[data-column]').count(),0);
  await snap('pair');
  await click('pair-select:2');assert.match(await get('[data-c-error]'),/−2−1=−3/);
  await drag('object:part:right:0','pair-select:0');
  assert.match(await get('[data-column=q]'),/1−\(−4\)=q/);
  await set('trialQ',-3);assert.match(await get('[data-column=q]'),/減號/);
  await click('pair-show:q','pair-select:3');
  await type('cube',-10,2);await type('constantB',11,-4);
  await type('trialP',-31,'');await type('trialQ',32,-3);
  assert.match(await get('[data-column=q]'),/q=5/);assert.doesNotMatch(await get('[data-column=p]'),/p=5−2/);
  await snap('q');
  await click('pair-show:p','pair-switch','pair-sign','language:bi');
  assert.match(await get('[data-column=q]'),/3−2=q.*q=1/);
  assert.match(await get('[data-column=p]'),/p=5−2=3/);
  await set('cube',-9);assert.match(await get('[data-column=p]'),/p=5−\(−9\)=14/);
  await set('constantB',-9);assert.match(await get('.c62-goals'),/10\+qx−3x2−9x3/);
  await snap('changed');
  await click('pair-show:q','undo');
  assert.equal(await el('[data-column=q] [data-c-solution]').count(),0);
  await click('object:part:left:3','pair-select:0');
  assert.match(await get('[data-c-error]'),/samepower/);
  await click('object:part:left:3');await page.keyboard.press('Escape');
  assert.equal(await el('.board-presenting').count(),1);
  assert.equal(await btn('object:part:left:3').getAttribute('aria-pressed'),'false');
  await click('scene:group','scene:coefficient');
  assert.match(await get('[data-column=p]'),/p=5−\(−9\)=14/);
  await click('reset');assert.equal(await input('guess').count(),0);
  await click('coeff-negative');
  await set('known',-9);await set('target',-12);
  await add(0);await add(3);await set('guess',-3);
  assert.match(await get('.c62-goal'),/−9\+p=−12/);
  assert.match(await get('[data-c-test]'),/Matchestarget/);
  await click('coeff-show');await snap('negatives');
  assert.deepEqual(errors,[]);
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const page=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await run(page,engine,width);await page.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
