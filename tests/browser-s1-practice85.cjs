'use strict';
const {chromium,webkit}=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const root=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4697';
const folder=process.env.MATH_HUB_SCREENSHOTS||'.school-bank/teacher-sequence/85-practice';
const url=root+'/labs/s1/chapter-08/8.5-stem-and-leaf/';

async function answer(page,kind) {
  return page.locator('#practice').evaluate((panel,kind)=>{
    const values=[[],[]];
    let selected;
    for(const row of panel.querySelectorAll('tbody tr')){
      const stem=Number(row.querySelector('th').innerText);
      row.querySelectorAll('td').forEach((group,index)=>{
        for(const leaf of group.querySelectorAll('button')){
          const value=stem*10+Number(leaf.innerText);
          if(leaf.classList.contains('underlined'))selected=value;
          values[index].push(value);
        }
      });
    }
    const [a,b]=values;
    const prompt=panel.querySelector('p').innerText;
    if(kind==='decode')return selected;
    if(kind==='count')return a.length;
    if(kind==='range')return Math.max(...a)-Math.min(...a);
    if(kind==='compare')return Math.abs(Math.max(...a)-Math.max(...b));
    const mark=+prompt.match(/\d+/)[0];
    if(kind==='repeat')return a.filter(x=>x===mark).length;
    return 100*a.filter(x=>prompt.includes('below')?x<mark:x>mark).length/a.length;
  },kind);
}

async function run(engine){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
      const touch=width<1400;
      const page=await browser.newPage({viewport:{width,height},hasTouch:touch});
      const errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.setDefaultTimeout(3600);
      const press=el=>touch?el.tap():el.click();
      const act=(name,v)=>press(page.locator('[data-lab-action="'+name+'"]'+(v==null?'':'[data-value="'+v+'"]')));
      const box=page.locator('#practice'),input=box.locator('#upper-answer');
      const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
      await page.goto(url);
      await act('language','en');
      await act('practice-open');
      const kinds=['decode','count','repeat','range','compare','percent'];
      for(const [index,kind] of kinds.entries()){
        // Fix the generator seed only. Read and solve the rendered problem.
        await page.evaluate(index=>{
          let seed=81351+index,first=true;
          Math.random=()=>{
            if(first){first=false;return index%2?.75:.25;}
            return ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
          };
        },index);
        await act('level',Math.floor(index/2));
        const expected=await answer(page,kind);
        assert.ok(Number.isFinite(expected));
        const leaf=box.locator('[data-leaf]').first();
        assert.ok(await box.locator('[data-leaf]').evaluateAll(items=>items.every(item=>{
          const rect=item.getBoundingClientRect();
          return rect.width>=44 && rect.height>=44;
        })));
        assert.equal(await box.locator('[aria-pressed=true][data-leaf]').count(),0);
        await act('submit');
        assert.ok(await box.locator('[data-practice-message]').innerText());
        await press(leaf);
        await input.fill(String(expected+1));
        await act('hint');
        if(kind==='compare'||kind==='percent'){
          await act('language','bi');
          await fits();
          await box.screenshot({path:folder+'/'+engine.name()+'-'+width+'-'+kind+'.png'});
          await act('teacher');
          assert.equal(await box.count(),0);
          await act('teacher');
          await act('language','en');
        }
        assert.equal(await input.inputValue(),String(expected+1));
        assert.equal(await leaf.getAttribute('aria-pressed'),'true');
        await act('submit');
        assert.ok(await box.locator('.upper-incorrect').isVisible(),kind);
        const lines=box.locator('[data-leaf].underlined');
        const initially=kind==='decode'?1:0;
        assert.equal(await lines.count(),initially);
        assert.equal(await box.locator('[data-leaf-solution]').count(),0);
        if(index>=4){
          await act('solution');
          assert.ok(await lines.count()>=1);
          await act('solution');
          assert.equal(await lines.count(),0);
        }
        await act('retry');
        await input.fill(expected+(kind==='percent'?'%':''));
        await act('submit');
        assert.ok(await box.locator('.upper-correct').isVisible(),kind);
        if(['repeat','count'].includes(kind))assert.equal(await lines.count(),expected);
        if(kind==='percent')assert.equal((await lines.count())*100,expected*(await box.locator('[data-leaf]').count()));
        if(kind==='compare'||kind==='range')assert.ok(await lines.count()>=2);
        assert.ok(await input.isEditable()===false);
        await act('language','zh');
        assert.match(await box.locator('[data-practice-score]').innerText(),new RegExp('0 / '+(index+1)+'$'));
        await fits();
        await act('language','en');
        assert.equal(await leaf.getAttribute('aria-pressed'),'true');
        assert.ok(await leaf.isDisabled());
      }
      await act('new');
      assert.equal(await input.inputValue(),'');
      assert.equal(await box.locator('[data-leaf][aria-pressed=true]').count(),0);
      const nextKind=(await box.locator('p').first().innerText()).includes('percentage')?'percent':'compare';
      await input.fill(String(await answer(page,nextKind)));
      await act('submit');
      assert.match(await box.locator('[data-practice-score]').innerText(),/1 \/ 7$/);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(engine.name(),browser.version(),width,height,'six kinds, question state and first-attempt score passed');
    }
  }finally{await browser.close();}
}
(async()=>{
  fs.mkdirSync(folder,{recursive:true});
  await run(chromium);
  await run(webkit);
})().catch(e=>{console.error(e);process.exitCode=1;});
