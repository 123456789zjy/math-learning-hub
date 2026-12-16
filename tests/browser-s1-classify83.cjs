const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const target=(process.env.MLH_BASE_URL||'http://127.0.0.1:4697')+'/labs/s1/chapter-08/8.3-classifying-data/';
const folder=process.env.MLH_SCREENSHOTS||'.school-bank/teacher-sequence/83-candidate/'+(process.env.WEBKIT?'webkit':'chrome');
async function review(browser,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400}), errors=[];
  p.setDefaultTimeout(3700);
  p.on('pageerror',e=>errors.push(String(e)));
  const q=s=>p.locator(s).first();
  const a=(k,v)=>q('[data-lab-action="'+k+'"]'+(v==null?'':'[data-value="'+v+'"]'));
  const act=(k,v)=>width<1400?a(k,v).tap():a(k,v).click();
  const reveal=k=>act('reveal',k);
  const number=q('input[type=number][data-lab-control=length]');
  const model=()=>q('#lab-model').innerText();
  const enter=async n=>{await number.fill(String(n));await number.press('Tab')};
  const snap=async tag=>{
    await p.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await p.screenshot({path:folder+'/'+width+'-'+tag+'.png',fullPage:true});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=width+1,tag);
    assert.doesNotMatch(await model(),/undefined|NaN/);
    assert.deepEqual(errors,[]);
  };
  async function drag(cm,cancel=false){
    const cut=q('[data-lab-point=cut]');
    await cut.evaluate(node=>node.scrollIntoView({block:'center',behavior:'instant'}));
    const [x,y,to]=await cut.evaluate((node,c)=>{
      const m=node.ownerSVGElement.getScreenCTM();
      return [m.e+m.a*Number(node.dataset.x),m.f+m.d*189,m.e+m.a*(50+1.5*c)]
    },cm);
    await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(to,y,{steps:6});
    if(cancel)await p.keyboard.press('Escape');
    await p.mouse.up();
  }
  try{
    await p.goto(target);await p.evaluate(()=>document.fonts.ready);await snap('open');
    await act('teacher');await snap('show');
    const grip=await q('[data-grip]').boundingBox();
    assert.ok(Math.min(grip.width,grip.height)>=44,JSON.stringify(grip));
    assert.doesNotMatch(await model(),/離散|連續/);
    if(width>=1024)assert.ok(await a('reveal','type').evaluate(n=>n.getBoundingClientRect().bottom)<height);
    if(!process.env.WEBKIT&&width<1400){
      const cdp=await p.context().newCDPSession(p);
      const [x,y,dx]=await q('[data-lab-point=cut]').evaluate(node=>{
        const m=node.ownerSVGElement.getScreenCTM();
        return [m.e+350*m.a,m.f+189*m.d,150*m.a];
      });
      const finger=(type,target)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{x:target,y}]});
      await finger('touchStart',x);
      for(let step=1;step<=5;step++)await finger('touchMove',x+dx*step/5);
      await finger('touchEnd');
      await p.waitForFunction(()=>Number(document.querySelector('[data-lab-control=length]').value)>2.97);
      assert.ok(Math.abs(Number(await number.inputValue())-3)<=.021);
      await act('undo');assert.equal(await number.inputValue(),'2');
      await cdp.detach();
    }
    await drag(225);
    // Some touch-size viewports have fewer horizontal pixels than centimetres.
    // Verify the nearest rendered position before fine-tuning with the keyboard.
    const actual=Math.round(100*Number(await number.inputValue()));
    assert.ok(Math.abs(actual-225)<=2,'raw drag was '+actual);
    for(let i=0;i<Math.abs(actual-225);i++)await q('[data-lab-point=cut]').press(actual<225?'ArrowRight':'ArrowLeft');
    assert.equal(await number.inputValue(),'2.25');
    await reveal('possible');await reveal('type');
    assert.match(await model(),/4 × 0.5 m = 2 m/);assert.match(await model(),/還差 0.25 m/);
    assert.equal(await p.locator('[data-whole-tick]').count(),9);
    await snap('gap');await act('unit',25);assert.match(await model(),/9 × 0.25 m = 2.25 m/);
    await act('undo');assert.match(await model(),/還差 0.25 m/);await act('redo');
    await q('[data-lab-point=cut]').press('ArrowRight');assert.match(await model(),/還差 0.01 m/);
    await drag(330,true);assert.equal(await number.inputValue(),'2.26');
    await act('conceal');assert.doesNotMatch(await model(),/離散|連續/);await act('conceal');
    const ruler=q('[data-r83-ruler]');
    await ruler.click({position:{x:(await ruler.boundingBox()).width/2,y:10}});
    assert.equal(await number.inputValue(),'2');
    await enter(0);assert.match(await model(),/尚未取貨/);await enter(4);assert.match(await model(),/16 ×/);
    await enter(4.1);assert.equal(await number.inputValue(),'4');
    await enter(2.14);await act('experiment','record');await act('mark');await enter(2.36);
    await reveal('compare');assert.match(await model(),/2.14 m → 2 m/);assert.match(await model(),/2.36 m → 2 m/);
    await act('precision',10);await snap('precision');assert.match(await model(),/2.14 m → 2.1 m/);assert.match(await model(),/2.36 m → 2.4 m/);
    await act('language','bi');await reveal('readingType');await snap('bi');assert.equal(await number.inputValue(),'2.36');
    if(width===1024){
      await q('[data-board=freeze]').click();await p.waitForSelector('.board-copy');
      await enter(2.8);await snap('pin');await q('[data-board=remove]').click();
      await q('[data-board=pen]').click();await drag(220);assert.equal(await number.inputValue(),'2.8');
      await q('[data-board=pointer]').click();
    }
    await act('language','en');await act('reset');await snap('reset');
    assert.equal(await number.inputValue(),'2');assert.doesNotMatch(await model(),/Continuous data/);
    await act('module',1);await reveal('placements');assert.match(await model(),/Unclassified/);await reveal('placements');
    await act('place','continuous');await snap('wrong');assert.doesNotMatch(await model(),/counted one/);
    await reveal('classification');await snap('revealed');assert.match(await model(),/People are counted one/);
    await q('[data-object="1"]').dragTo(q('[data-receiver="discrete"] button'));
    await snap('drag');assert.match(await model(),/Actual height/);assert.equal(await p.locator('[data-classification-result]').count(),0);
    await reveal('classification');await act('undo');assert.doesNotMatch(await model(),/counted one|178.2/);
    await act('redo');await reveal('classification');await act('item',5);
    await snap('switch');assert.match(await model(),/Actual air temperature/);assert.equal(await p.locator('[data-classification-result]').count(),0);
    await act('teacher');await act('practice-open');await act('level',2);
    await act('submit');assert.equal(await q('[data-practice-score]').innerText(),'First try 0 / 0');
    await act('option',0);await act('language','zh');assert.equal(await a('option',0).getAttribute('aria-pressed'),'true');
    await act('submit');const score=await q('[data-practice-score]').innerText();assert.match(score,/\/ 1$/);
    await act('language','bi');await snap('practice');assert.ok((await q('[data-practice-score]').innerText()).endsWith(score.slice(-5)));
    console.log(width,height,'passed');
  }catch(e){await p.screenshot({path:folder+'/'+width+'-error.png',fullPage:true});throw Error(width+' '+e.stack)}
  finally{await p.close()}
}
(async()=>{
  const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({channel:'chrome'}));
  try{
    console.log(browser.version());
    const results=await Promise.allSettled([[1024,768],[390,844],[768,1024],[1440,900]].map(([w,h])=>review(browser,w,h)));
    for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
  }finally{await browser.close()}
})();
