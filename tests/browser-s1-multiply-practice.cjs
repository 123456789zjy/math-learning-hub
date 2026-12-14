const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(p,engine,w){
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4200);
  await p.addInitScript(()=>{
    let seed=146307;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  });
  await p.goto(base+'/labs/s1/chapter-06/6.3-multiplication/');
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
  await act('scene:more');
  const extra=async(...ids)=>{for(const id of ids)await el('[data-ext="'+id+'"]').click();};
  const read=selector=>el(selector).evaluate(e=>e.textContent.replace(/\s/g,''));
  await el('[data-board=present]').click();
  await extra('spread','copy:2','copy:0','row:0','row:1','collect');
  assert.equal(await read('[data-ext-answer]'),'x2−4x+4');
  await shot('third-copy');
  await extra('continue');
  await el('[data-ext=fill]').press('Enter');
  assert.equal(await p.evaluate(()=>document.activeElement.dataset.ext),'collect');
  await p.keyboard.press('Space');
  assert.equal(await read('[data-ext-answer]'),'x3−6x2+12x−8');
  await extra('sign');assert.equal(await read('[data-ext-answer]'),'x3+6x2+12x+8');
  await extra('hide');await act('undo');assert.equal(await el('[data-ext-answer]').count(),0);
  await extra('hide');assert.equal(await read('[data-ext-answer]'),'x3−6x2+12x−8');
  await shot('cube');
  await extra('switch','spread','col:1','cell:3','cell:1','cell:3');
  assert.equal(await read('[data-ext-pair]'),'ab+ab=2ab');
  await extra('fill','collect','sign');
  assert.equal(await read('[data-ext-answer]'),'a2+2ab−2ac+b2−2bc+c2');
  await shot('three');
  await act('language:bi','mode:practice');
  await p.waitForFunction(()=>!document.body.classList.contains('board-presenting'));
  for(const [i,list] of [['0',['monomial']],['1',['distribute','grid','square']],['2',['mixed','unknownMultiply']]]){
    await act('level:'+i);
    for(const type of list){
      await types.selectOption(type);
      await act('next');assert.equal(await el('#feedback').count(),0);
      if(type==='unknownMultiply'){
        await field.fill('1/2');await act('submit');assert.equal(await mark(),'number');
        await field.fill('78');await field.press('Enter');assert.equal(await mark(),'target');
        assert.doesNotMatch(await el('#feedback').innerText(),/1k/);
      }else{
        await el('.scratch63 summary').click();
        const pair=async id=>el('[data-link="'+id+'"]').click();
        await pair('0:0:0');await pair('0:1:0');
        assert.equal(await el('.scratch63 line').count(),1);
        await act('language:en','language:bi');await el('.scratch63 line').waitFor({state:'attached'});
        await field.fill('x+x');await act('submit');assert.equal(await mark(),'uncollected');
        await field.fill('x^0');await act('submit');assert.equal(await mark(),'format');
        await field.fill('50x');await act('power:2');assert.equal(await field.inputValue(),'50x²');
        await field.press('Enter');assert.equal(await mark(),'coefficient');
      }
      await shot(type);
      const prior=[await field.inputValue(),await problem(),await mark()];
      await act('scene:area','reset','mode:practice');
      assert.deepEqual([await field.inputValue(),await problem(),await mark()],prior);
      assert.doesNotMatch(await el('.bench63').innerText(),/NaN|undefined|\+\s*−/);
    }
  }
  assert.match(await el('.grade62 .tag').innerText(),/\/ 6/);
  await el('.chapter-nav a[href="../review/"]').click();
  await p.waitForURL('**/chapter-06/review/');await el('main').waitFor();
  assert.deepEqual(errors,[]);console.log(engine,w,'6.3 practice, projection, extension, history and review OK');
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
