// Integrated classroom comparison and the ten active transfer tasks on local 5.3.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium,webkit}=require('playwright');
const dir='.school-bank/teacher-sequence/53-comparison/';
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const M=require('../labs/s1/chapter-05/5.3-volume-of-prisms/model');
require('../assets/chapter-assessment');
require('../labs/s1/chapter-05/5.3-volume-of-prisms/practice');
fs.mkdirSync(dir,{recursive:true});
async function run(browser,engine,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
  p.setDefaultTimeout(4200);
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const el=k=>p.locator('css:light='+k).first(),tap=k=>el(k).click();
  const press=k=>tap('[data-action="'+k+'"]');
  const panel=k=>tap('[data-panel="'+k+'"]');
  const lang=k=>tap('[data-language="'+k+'"]');
  const set=async(k,n)=>{const input=el('#b-'+k+'-number');await input.fill(String(n));await input.press('Tab');};
  const read=()=>el('#b-equation').innerText();
  async function save(name){
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false,name);
    await p.evaluate(()=>window.scrollTo(0,0));
    await p.screenshot({path:dir+engine+'-'+width+'-'+name+'.png',fullPage:true});
  }
  async function drag(selector,dx,dy){
    const handle=el(selector);await el("#compare").scrollIntoViewIfNeeded();
    const b=await handle.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    await p.mouse.move(x,y);await p.mouse.down();
    await p.mouse.move(x+dx,y+dy,{steps:6});await p.mouse.up();
  }
  try{
    await p.goto(base+'/labs/s1/chapter-05/5.3-volume-of-prisms/');
    await lang('zh');await panel('b');await p.evaluate(()=>document.fonts.ready);
    await save('comparison');
    assert.equal(await read(),'');
    assert.equal(await el('#inverse').isVisible(),false);
    await set('B',17);await press('comparison-height');await press('reveal');
    assert.match(await el('#compare').textContent(),/≈ 3.529/);
    await tap('#volume-lock');
    assert.match(await read(),/乙.+60 cm³/);
    await press('comparison-graph');assert.ok(await el('#inverse path').isVisible());await save('unlocked');
    await el('#base-shape').selectOption('triangle');
    await lang('en');assert.match(await read(),/B.+60 cm³/);
    await lang('bi');await set('h',2);assert.match(await read(),/34 cm³/);
    await lang('zh');await set('B',20);assert.match(await read(),/40 cm³/);
    await set('h',5);assert.match(await read(),/100 cm³/);
    await press('record-b');await press('reset-b');
    await drag('#compare [data-drag=B]',17,18);
    assert.notEqual(await el('#b-B-number').inputValue(),'20');
    await press('undo');assert.equal(await el('#b-B-number').inputValue(),'20');
    await tap('#volume-lock');await drag('#compare [data-drag=h]',0,-26);
    assert.ok(+await el('#b-h-number').inputValue()>3);
    await press('undo');await press('redo');
    await press('reveal');await save('free');
    await press('reset-b');await set('V',240);await set('B',4);
    assert.equal(await el('#b-B-number').inputValue(),'20');
    assert.match(await el('#b-hint').innerText(),/30/);
    await set('B',8);await tap('#volume-lock');
    assert.equal(await el('#b-h-number').inputValue(),'30');
    await press('comparison-height');await save('tall');
    await press('reset-b');
    await panel('p');
    let seed=1453100;
    for(const [level,types] of Object.entries(VolumePractice.levels)){
      await tap('[data-assess-level="'+level+'"]');
      for(const type of types){
        await p.evaluate(seed=>{Math.random=VolumeModel.rng(seed);},++seed);
        await el('[data-assess-type]').selectOption(type);
        const q=VolumePractice.make(type,M.rng(seed));
        assert.equal(await el('#practice output').innerText(),'');
        await save(type);
        await tap('[data-assess-rotate]');
        const before=await el('#item53').innerHTML();
        const pick=type==='pickHeight';
        if(pick)await tap('[data-assess-option="'+q.answer+'"]');
        else await el('[data-assess-answer]').fill(String(q.answer));
        await lang('en');await panel('a');await panel('p');await lang('bi');
        if(!pick)assert.equal(await el('[data-assess-answer]').inputValue(),String(q.answer));
        await lang('zh');if(!pick)assert.equal(await el('#item53').innerHTML(),before);
        await tap('[data-assess-check]');
        assert.match(await el('#practice output').innerText(),/^正確/);
        assert.equal(await el('[data-assess-check]').isDisabled(),true);
        await lang('en');assert.match(await el('#practice output').innerText(),/^Correct/);
        await lang('zh');await tap('[data-assess-next]');
      }
    }
    assert.match(await el('#practice').innerText(),/10 \/ 10/);
    assert.deepEqual(errors,[]);
    console.log(engine,width,'unlocked, replay, drag, limits, ten types and preserved answers OK');
  }finally{await p.close();}
}
(async()=>{
  for(const [name,kind] of [['chrome',chromium],['webkit',webkit]]){
    const browser=await kind.launch(name==='chrome'?{channel:name}:{});
    try{for(const [w,h] of [[1024,768],[390,844],[768,1024],[1440,900]])await run(browser,name,w,h);}
    finally{await browser.close();}
  }
})();
