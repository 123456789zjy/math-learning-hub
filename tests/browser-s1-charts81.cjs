const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base=process.env.MLH_BASE_URL||'http://127.0.0.1:4697';
const folder=process.env.MLH_SCREENSHOTS||'.school-bank/teacher-sequence/81-candidate';
(async()=>{
const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({channel:'chrome'}));
try{
  console.log(browser.version());
  for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
    const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
    p.setDefaultTimeout(4500);
    const errors=[];
    p.on('pageerror',error=>errors.push(String(error)));
    const control=(key,v)=>p.locator('[data-lab-action="'+key+'"]'+(v==null?'':'[data-value="'+v+'"]')).first();
    const act=(key,v)=>width<1400?control(key,v).tap():control(key,v).click();
    const count=()=>p.locator('#lab-model').innerText();
    const snap=async tag=>{
      await p.screenshot({path:folder+'/'+width+'-'+tag+'.png',fullPage:true});
      const scroll=await p.evaluate(()=>document.documentElement.scrollWidth);
      assert.ok(scroll<=width+1,tag+' width '+scroll);
      assert.deepEqual(errors,[]);
    };
    const drag=async (point,x,y)=>{
      const node=p.locator('[data-lab-point="'+point+'"]');
      await node.scrollIntoViewIfNeeded();
      const [a,b]=await node.evaluate((el,[x,y])=>{const m=el.ownerSVGElement.getScreenCTM();
        return [[+el.dataset.x,+el.dataset.y],[x,y]].map(([x,y])=>{const q=new DOMPoint(x,y).matrixTransform(m);return [q.x,q.y]})},[x,y]);
      await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:12});await p.mouse.up();
    };
    const set=async (key,n)=>{const target=p.locator('input[type=number][data-lab-control="'+key+'"]');await target.fill(''+n);await target.press('Tab')};
    await p.goto(base+'/labs/s1/chapter-08/8.1-statistical-diagrams/');
    await p.evaluate(()=>document.fonts.ready);
    await snap('open');
    await act('reveal','summary');
    await control('vote',3).dragTo(control('vote',1));
    assert.match(await count(),/D · 35/);assert.match(await count(),/B · 32/);
    await act('undo');
    await act('vote',3);await act('vote',1);
    assert.match(await count(),/121/);assert.match(await count(),/B · 32/);
    await act('undo');
    await drag('bar1',210,81);
    assert.match(await count(),/122/);
    await act('undo');await act('redo');
    await act('reveal','trace');await snap('bar');
    await act('reset');await act('reveal','summary');await set('value',36);
    assert.match(await count(),/B · 籃球、D · 棋藝/);
    await drag('bar1',210,350);
    assert.match(await count(),/B · 36/);
    for(let i=0;i<5;i++){
      await p.locator('select[data-lab-control="idx"]').selectOption(String(i));await set('value',0);
    }
    assert.match(await count(),/尚無人投票/);
    await act('module',1);await act('reveal','shares');await act('reveal','rule');
    assert.match(await count(),/96°/);
    await set('value',20);assert.match(await count(),/112\.5°/);
    await act('undo');await act('lock');
    await drag('division1',201+Math.sin(29*Math.PI/30)*130,158-Math.cos(29*Math.PI/30)*130);
    assert.match(await count(),/120°/);await snap('pie');
    await act('inverse');await act('reveal','target');await act('reveal','whole');await act('reveal','rest');
    assert.match(await count(),/48/);assert.match(await count(),/16/);await snap('reverse');
    await act('known');assert.match(await count(),/還欠一組人數/);
    await act('scene','percent');await act('reveal','target');assert.match(await count(),/28/);
    await act('reset');await act('reveal','rule');
    for(let i=0;i<4;i++){
      await p.locator('select[data-lab-control="idx"]').selectOption(String(i));await set('value',0);
    }
    assert.match(await count(),/總數是 0/);assert.doesNotMatch(await count(),/360°/);
    await set('value',20);assert.match(await count(),/360°/);
    await act('module',2);await act('reveal','summary');await act('reveal','total');assert.match(await count(),/91/);
    await drag('a',357,318);assert.match(await count(),/無法判斷趨勢/);
    await act('undo');
    await drag('line2',279,86);assert.match(await count(),/98/);
    await act('reveal','forecast');await set('future',40);assert.match(await count(),/98/);
    await act('language','bi');await snap('line');
    await act('teacher');await snap('projected');
    const total=p.locator('.chart81-sum');
    assert.match(await total.innerText(),/98/);
    const positions=()=>p.locator('.chart81-period select').evaluateAll(list=>list.map(node=>node.value));
    const prior=await positions();
    await act('reveal','total');await act('reveal','total');
    assert.deepEqual(await positions(),prior);
    assert.match(await total.innerText(),/98/);
    if(width>=1024){
      const box=await total.boundingBox();
      assert.ok(box.y+box.height<height,'Total should be visible beside chart');
    }
    await act('teacher');
    await act('practice-open');await act('level',2);await snap('practice');
    await p.locator('[data-upper-answer]').first().fill('9876');await act('submit');
    await act('retry');await act('submit');
    await act('solution');await act('language','en');await snap('worked');
    await act('new');
    const first=p.locator('.chart81-months button').first();
    for(let n=0;n<30&&!(await p.locator('.chart81-months').count());n++)await act('new');
    await first.click();await act('language','zh');
    assert.equal(await first.getAttribute('aria-pressed'),'true');
    assert.equal(await p.locator('#practice [role="status"].upper-correct').count(),0);
    await snap('months');
    await p.close();console.log('ok',width);
  }
}finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
