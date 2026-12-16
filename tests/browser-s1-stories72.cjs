'use strict';
// Run against scripts/serve-school-review.py with MLH_PREVIEW_URL set to the local origin.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4697';
const dir=process.env.MATH_HUB_SCREENSHOTS;
async function check(p,tag){
  p.setDefaultTimeout(3800);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const $=sel=>p.locator(sel);
  const action=(key,id)=>$('[data-lab-action="'+key+'"]'+(id==null?'':'[data-value="'+id+'"]')).first();
  const click=(...args)=>action(...args).click();
  const num=key=>$('input[type=number][data-lab-control="'+key+'"]');
  const edit=async(key,n)=>{await num(key).fill(String(n));await num(key).press('Tab');assert.equal(+await num(key).inputValue(),n)};
  const select=(key,value)=>$('select[data-lab-control="'+key+'"]').selectOption(value);
  const read=()=>$('#lab-model').innerText();
  const snap=async name=>{
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tag+' '+name);
    if(dir)await p.screenshot({path:dir+'/'+tag+'-'+name+'.png',fullPage:true});
  };
  const drag=async(a,b,escape=false)=>{
    for(const item of [a,b])await item.scrollIntoViewIfNeeded();
    const from=await a.boundingBox(),to=await b.boundingBox();
    await p.mouse.move(from.x+from.width/2,from.y+from.height/2);
    await p.mouse.down();
    await p.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:10});
    if(escape)await p.keyboard.press('Escape');
    await p.mouse.up();
    assert.equal(await $('.drag-ghost').count(),0);
  };
  await p.goto(base+'/labs/s1/chapter-07/7.2-applications-of-linear-equations/');
  await p.evaluate(()=>document.fonts.ready);
  await click('language','zh');await click('teacher');
  assert.equal(await $('#lab-model [data-lab-result]').count(),0);
  await snap('initial');
  await drag(action('anchor',0),action('anchor',2),true);
  assert.equal(await action('anchor',0).getAttribute('aria-pressed'),'true');
  assert.equal(await action('teacher').getAttribute('aria-pressed'),'true');
  await drag(action('anchor',0),action('anchor',2));
  await select('series','odd');await click('reveal','offsets');await click('reveal','numbers');
  assert.equal(await num('total').inputValue(),'15');
  assert.match(await read(),/3, 5, 7/);
  assert.equal(await action('anchor',2).getAttribute('aria-pressed'),'true');
  await snap('odd');
  await select('series','even');assert.match(await read(),/奇偶性/);
  await click('undo');await click('redo');assert.equal(await $('select[data-lab-control=series]').inputValue(),'even');
  await click('reset');assert.equal(await $('[data-lab-result]').count(),0);
  await click('scene','change');await edit('trial',6);
  await click('pick','extra');await click('place',0);await click('pick','multiply');await click('place',1);
  assert.match(await read(),/14 = 14/);
  await click('module',2);await select('scene','free');
  assert.doesNotMatch(await read(),/24/);
  await click('reveal','amounts');assert.match(await read(),/5 \+ 19 = 24/);
  await select('scene','shop');await edit('small',37);await edit('trial',6.2);await click('reveal','amounts');
  assert.match(await read(),/\$6\.20/);assert.match(await read(),/\$9\.20/);
  await edit('books',1);await edit('pens',1);await edit('small',300);await edit('trial',148.5);
  assert.match(await read(),/300 = 300/);await snap('cents');
  await click('module',4);await click('scene','perimeter');
  await edit('rod',2);await edit('perimeter',14);
  for(const i of [2,1,0]){await click('pick','rod'+i);await click('place','tray')}
  assert.match(await read(),/只能排成直線/);
  if(p.viewportSize().width===1024){
    await p.evaluate(()=>scrollTo(0,0));await p.waitForTimeout(220);
    const rect=await action('reveal','solution').boundingBox();
    assert(rect.y+rect.height<=768,'Reveal should fit within the projection');
  }
  await snap('rods');
  await click('module',5);await click('backwards');
  for(const k of ['parts','trial','totals'])await click('reveal',k);
  await click('pick','pack');await click('place','B');
  assert.match(await read(),/30 ≠ 4 × 6/);
  await edit('finalTrial',20);assert.match(await read(),/32 = 4 × 8/);
  await select('scene','money');await edit('ratio',6);await click('reveal','trial');await edit('trialB',4.8);
  await click('pick','pack');await click('place','B');await click('reveal','totals');
  assert.match(await read(),/\$16\.8 = \$16\.8/);
  await click('language','bi');assert.equal(await num('trialB').inputValue(),'4.8');
  await snap('money');
  assert.deepEqual(errors,[]);
}
(async()=>{
  for(const engine of [chromium,webkit]){
    const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await check(p,engine.name()+width);
        await p.close();
        console.log(engine.name(),browser.version(),width,'OK');
      }
    }finally{await browser.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
