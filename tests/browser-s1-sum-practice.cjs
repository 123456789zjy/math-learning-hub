const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(p,engine,w){
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4200);
  await p.addInitScript(()=>{
    let seed=146207;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  });
  await p.goto(base+'/labs/s1/chapter-06/6.2-addition-and-subtraction/');
  const el=q=>p.locator('css:light='+q).first();
  const act=async(...keys)=>{for(const k of keys)await el('[data-action="'+k+'"]').click();};
  const shot=async tag=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+tag);
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+w+'-'+tag+'.png',fullPage:true});
  };
  await act('language:zh');await p.evaluate(()=>document.fonts.ready);
  const mark=()=>el('#feedback').getAttribute('data-verdict');
  const field=el('[data-answer]'),types=el('[data-type]');
  const problem=()=>el('.question62').innerText();
  await shot('open');
  await act('mode:practice','submit');assert.ok(await el('[role=alert]').innerText());
  await act('answer:no','submit','hint');
  const saved=[await mark(),await problem()];
  await act('scene:combine');
  await el('[data-board=present]').click();await el('[data-board=freeze]').click();
  await act('object:term:0');await p.keyboard.press('Escape');
  assert.equal(await el('[data-action="object:term:0"]').getAttribute('aria-pressed'),'false');
  assert.ok(await p.evaluate(()=>document.body.classList.contains('board-presenting')));
  await act('object:term:0','object:term:1');
  await el('.algebra-result').waitFor();await el('.board-reference').waitFor();await shot('pinned');
  await el('[data-board=remove]').click();
  await act('scene:nested','object:bracket-term:1:1','receiver:bracket-zone');
  const partial=await el('.bench62').innerText();
  await act('scene:combine','undo');assert.equal(await el('.algebra-result').count(),0);
  await act('scene:nested');assert.equal(await el('.bench62').innerText(),partial);
  await act('scene:combine','redo');await el('.algebra-result').waitFor();
  await act('language:en','mode:practice');
  await p.waitForFunction(()=>!document.body.classList.contains('board-presenting'));
  assert.deepEqual([await mark(),await problem()],saved);
  assert.equal(await el('[data-action=hint]').getAttribute('aria-pressed'),'true');
  await act('language:bi');await shot('choice');
  for(const [i,list] of [['0',['combine']],['1',['addition','subtraction']],['2',['nested','unknownAdd']]]){
    await act('level:'+i);
    for(const type of list){
      await types.selectOption(type);
      await act('next');assert.equal(await el('#feedback').count(),0);
      if(type==='unknownAdd'){
        await field.fill('1/2');await act('submit');assert.equal(await mark(),'number');
        await field.fill('78');await field.press('Enter');assert.equal(await mark(),'target');
        assert.doesNotMatch(await el('#feedback').innerText(),/1k/);
      }else{
        await field.fill('x+x');await act('submit');assert.equal(await mark(),'uncollected');
        await field.fill('x^0');await act('submit');assert.equal(await mark(),'format');
        await field.fill('50x');await act('power:2');assert.equal(await field.inputValue(),'50x²');
        await field.press('Enter');assert.equal(await mark(),'coefficient');
      }
      await shot(type);
      const prior=[await field.inputValue(),await problem(),await mark()];
      await act('scene:group','reset','mode:practice');
      assert.deepEqual([await field.inputValue(),await problem(),await mark()],prior);
      assert.doesNotMatch(await el('.bench62').innerText(),/NaN|undefined|\+\s*−/);
    }
  }
  assert.match(await el('.grade62 .tag').innerText(),/\/ 6/);
  await el('.chapter-nav a[href="../review/"]').click();
  await p.waitForURL('**/chapter-06/review/');await el('main').waitFor();
  assert.deepEqual(errors,[]);console.log(engine,w,'6.2 practice, projection, signed extraction, history and review OK');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await run(p,engine,width);await p.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
