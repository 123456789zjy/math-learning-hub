'use strict';
const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),a=require('node:assert/strict');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function trial(page,engine,width){
  const errors=[];
  page.setDefaultTimeout(3000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(base+'/labs/s1/chapter-06/6.3-multiplication/');
  const el=css=>page.locator(css).first(),btn=id=>el('[data-action="'+id+'"]');
  const click=async(...keys)=>{for(const key of keys)await btn(key).click();};
  const text=async css=>(await el(css).textContent()).replace(/\s/g,'');
  const snapshot=async name=>{
    await page.evaluate(()=>window.scrollTo(0,0));
    if(dir)await page.screenshot({path:dir+'/'+engine+'-'+width+'-'+name+'.png',fullPage:true});
    a.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflow');
    a.doesNotMatch(await text('.pg-board'),/undefined|NaN/);
    a.deepEqual(errors,[]);
  };
  const drag=async(from,to,cancel=false)=>{
    const start=el('[data-object="'+from+'"]'),end=el('[data-receiver="'+to+'"]');
    await start.scrollIntoViewIfNeeded();await end.scrollIntoViewIfNeeded();
    const [p,q]=await Promise.all([start.boundingBox(),end.boundingBox()]);
    await page.mouse.move(p.x+p.width/2,p.y+p.height/2);await page.mouse.down();
    await page.mouse.move(q.x+q.width/2,q.y+q.height/2,{steps:9});
    if(cancel)await page.keyboard.press('Escape');
    await page.mouse.up();
  };
  const trace=()=>text('[data-grid-trace]');
  const filled=()=>page.locator('.pg-table [data-taken]').count();
  const result=()=>text('[data-grid-result]');
  const example=n=>el('[data-grid-sample]').selectOption(String(n));
  await click('language:zh');await page.evaluate(()=>document.fonts.ready);
  a.equal(await filled(),0);await snapshot('open');
  await drag('left:0','top:1',true);a.equal(await filled(),0);
  await drag('top:0','top:1');a.match(await text('.pg-board [role=alert]'),/同一括號/);
  a.ok(await btn('undo').isDisabled());
  await drag('left:0','top:1');
  a.equal(await filled(),1);a.equal(await trace(),'（−2x）×（−2x）=[（−2）×（−2）]x2=4x2'.replaceAll('（','(').replaceAll('）',')'));
  a.match(await text('.pg-state'),/已取部分還欠2格/);a.equal(await el('[data-grid-result]').count(),0);
  if(width===1024)console.log('evidence',engine,(await el('[data-grid-trace]').boundingBox()).y);
  await snapshot('partial');await click('undo');a.equal(await filled(),0);
  await click('redo','hide');a.doesNotMatch(await text('.pg-board'),/4x2/);
  await snapshot('hidden');await click('fill','undo','redo');a.equal(await filled(),3);
  a.equal(await el('[data-grid-result]').count(),0);
  await click('hide','pg-sort');a.equal(await result(),'=−6x3+4x2−6x');
  await click('pg-last');a.equal(await result(),'=−6x3+4x2+6x');
  await click('pg-swap','receiver:cell:2:0');a.match(await trace(),/^\(−3\)×\(−2x\)/);
  await click('pg-sign');a.equal(await result(),'=6x3−4x2−6x');
  await click('language:bi','scene:grid');
  await drag('left:1','cell:0:1');a.match(await text('[role=alert]'),/行首是.*2x/);
  a.equal(await filled(),0);
  await snapshot('row-error');
  await drag('top:1','left:0');await click('object:left:1','receiver:cell:1:0');
  await drag('term:1','term:0');a.match(await trace(),/=3x$/);a.equal(await filled(),2);
  await click('pg-gaps');a.equal(await page.locator('[data-missing]').count(),4);
  await snapshot('cross');await click('pg-extra');a.equal(await filled(),2);
  await drag('whole:top','left:0');a.equal(await filled(),3);
  await click('fill','pg-sort');a.equal(await result(),'=2x2+3x−9');
  await click('pg-swap','pg-extra','fill','pg-sort');a.equal(await result(),'=2x2+4xy+3x−6y−9');
  await click('object:term:1','object:term:2');a.match(await text('[role=alert]'),/y.*1≠0/);
  await click('pg-order','object:term:1','object:term:2');a.equal(await result(),'=2x2+3x+4xy−6y−9');
  await click('pg-order','pg-edit');await el('[data-grid-term="top:0:x"]').selectOption('2');
  a.match(await text('[role=alert]'),/分開/);
  await snapshot('changed');await example(2);await click('fill','pg-collect','pg-sort');
  a.equal(await result(),'=2x3−5x2+7x−6');await snapshot('cubic');
  await click('scene:distribute');a.equal(await result(),'=6x3−4x2−6x');
  await click('scene:square');a.equal(await el('.pg-table').count(),0);
  await drag('exponent','copy');
  await btn('object:left:0').press('Enter');await btn('object:top:1').press('Space');
  await click('object:top:0','object:left:1');await drag('term:1','term:0');
  a.equal(await trace(),'6xy+6xy=12xy');await snapshot('square');
  await click('pg-test','fill','pg-sort');
  a.equal(await result(),'=4x2+12xy+9y2');a.match(await text('.pg-board'),/13.*25/);
  await click('pg-both');a.equal(await result(),'=4x2−12xy+9y2');
  await click('pg-one','language:en');a.equal(await result(),'=4x2−9y2');
  await snapshot('cancel');await click('undo','undo','reset');
  await el('[data-board=present]').click();
  await click('pg-open');
  await btn('object:left:0').press('Space');await page.keyboard.press('Escape');
  a.equal(await el('.board-presenting').count(),1);
  if(engine==='chrome'&&width===1024){
    const cd=await page.context().newCDPSession(page);
    const point=async k=>{const b=await btn(k).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};};
    const start=await point('object:left:1'),end=await point('object:top:0');
    const fire=(type,p)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:p?[p]:[]});
    for(const finish of ['touchCancel','touchEnd']){
      await fire('touchStart',start);await fire('touchMove',end);await fire(finish);
      a.equal(await filled(),finish==='touchCancel'?0:1);
    }
  }
  await click('language:bi','fill','pg-collect','pg-sort');
  a.equal(await result(),'=4x2+12xy+9y2');await snapshot('projected');
  console.log(engine,width,'P63d–f OK');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const b=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const page=await b.newPage({viewport:{width,height},hasTouch:width<1400});
        await trial(page,engine,width);await page.close();
      }
    }finally{await b.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
