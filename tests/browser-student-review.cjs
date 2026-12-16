// Run with the loopback preview server. Do not commit source screenshots.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=process.env.REVIEW_ORIGIN||'http://127.0.0.1:4285';
const output='.school-bank/review-ipad/acceptance';
fs.mkdirSync(output,{recursive:true});
async function run(engine){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  const name=engine.name();
  try{
    const p=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
    const errors=[];
    p.setDefaultTimeout(5000);
    p.on('pageerror',e=>errors.push(e.message));
    const loc=s=>p.locator(s),activity=s=>loc('[data-review-action="'+s+'"]'),practice=s=>loc('[data-practice="'+s+'"]');
    const item=()=>loc('[data-review-item]').getAttribute('data-review-item');
    const shot=async key=>p.screenshot({path:output+'/'+name+'-'+key+'.png',fullPage:true});
    async function layout(){
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,p.url());
    }
    for(const [i,ct] of [[1,14],[2,13],[3,11]]){
      await p.goto(base+'/forms/s'+i+'.html');
      const launch=loc('.library-title a');
      assert.match(await launch.getAttribute('href'),new RegExp('/review/\\?form=S'+i+'$'));
      await launch.click();
      await loc('article').first().waitFor();
      assert.equal(await loc('article').count(),ct);await layout();
      if(i===1)await shot('chapters');
      const chapters=await loc('article').evaluateAll(articles=>articles.map(a=>Array.from(a.querySelectorAll('a'),el=>el.href)));
      for(const [j,entries] of chapters.entries()){
        assert(entries.length,'No questions in chapter '+i+'-'+(j+1));
        await p.goto(entries[0]);await activity('tools-toggle').waitFor();
        assert.equal(await loc('.review-bank .module-tabs button').count(),2);
        assert.equal(await loc('.review-filters:visible').count(),0);
        for(const tab of ['notes','past']){
          await activity('tab-'+tab).click();
          assert.equal(await loc('.revision-scheme').count(),0);
          if(entries.some(url=>url.endsWith('source='+tab))){
            await loc('[data-review-item]').waitFor();
            await p.waitForFunction(()=>Array.from(document.querySelectorAll('.review-media img')).every(img=>img.complete&&img.naturalWidth));
            await loc('.review-ink-paper').waitFor();
          }
          await layout();
        }
      }
      console.log(name,'S'+i,ct, 'chapter routes');
    }
    await p.goto(base+'/labs/s1/chapter-03/review/');
    await activity('tools-toggle').waitFor();
    await loc('[data-written]').fill('y(5−x)');
    const q1=await item();
    await activity('next').click();assert.notEqual(await item(),q1);
    assert.match(await loc('.review-source').textContent(),/Example 2/);
    assert.equal(await loc('[data-written]').inputValue(),'');
    await activity('prev').click();
    const paper=loc('.review-ink-paper');
    await p.waitForFunction(()=>document.querySelector('[data-ink-host] [aria-busy=false]'));
    const b=await paper.boundingBox();
    await p.mouse.move(b.x+24,b.y+44);await p.mouse.down();await p.mouse.move(b.x+105,b.y+96,{steps:8});await p.mouse.up();
    const strokes=loc('[data-ink-layer=work]>*');
    await strokes.first().waitFor();
    await loc('.languages button').nth(1).click();
    await strokes.first().waitFor();
    assert.equal(await loc('[data-written]').inputValue(),'y(5−x)');
    await practice('finish').click();
    assert(await loc('[data-written]').isEditable()===false);
    assert.equal(await loc('.revision-fraction').count(),1);
    await loc('[data-point]').first().check();
    assert.equal(await loc('[data-score]').inputValue(),'1');
    await practice('save').click();
    await p.reload();await strokes.first().waitFor();
    assert.match(await loc('.revision-saved').textContent(),/1 \/ 4/);
    await loc('[data-score]').fill('5');await practice('save').click();
    assert(await loc('[data-practice-warning]').textContent());
    await loc('[data-score]').fill('0');await practice('save').click();
    assert.match(await loc('.revision-saved').textContent(),/0 \/ 4/);
    await shot('score');
    await practice('retry').click();assert.equal(await loc('[data-point]').count(),0);
    assert.equal(await loc('[data-written]').inputValue(),'');
    await loc('[data-attempt]').selectOption('0');
    await strokes.first().waitFor();
    await practice('latest').click();
    await activity('save').click();
    await activity('filters-toggle').click();await loc('[data-review-filter=status]').selectOption('saved');
    assert.match(await activity('jump-toggle').textContent(),/1 \/ 1/);
    await loc('[data-review-filter=section]').selectOption('3.3');
    assert.equal(await loc('[data-review-item]').count(),0);
    await activity('clear').click();await activity('filters-toggle').click();
    await activity('jump-toggle').click();await loc('[data-review-jump-input]').fill('2');await loc('[data-review-jump-input]').press('Enter');
    assert.match(await loc('.review-source').textContent(),/Example 2/);
    const q2=await item();
    await activity('tools-toggle').click();await activity('teacher').click();
    assert.equal(await loc('.review-ink-paper').count(),0);await activity('reveal').click();
    assert.match(await loc('.revision-scheme').textContent(),/20/);
    await activity('teacher').click();assert.equal(await item(),q2);
    assert.equal(await loc('.revision-scheme').count(),0);
    await activity('tab-past').click();
    await activity('filters-toggle').click();await loc('[data-review-filter=type]').selectOption('UT');
    await loc('[data-review-filter=format]').selectOption('MC');await activity('filters-toggle').click();
    const mc=await item();
    const row=await p.evaluate(async id=>(await (await fetch('/__school_review/bank?form=S1')).json()).past.find(r=>r.id===id),mc);
    await practice(row.answer).click();await practice('finish').click();
    assert((await loc('.revision-saved').textContent()).includes(row.marks+' / '+row.marks));
    await practice('retry').click();await practice(row.answer==='B'?'C':'B').click();await practice('finish').click();
    assert((await loc('.revision-saved').textContent()).includes('0 / '+row.marks));
    for(const [width,height] of [[390,844],[768,1024],[1024,768],[1440,900]]){
      await p.setViewportSize({width,height});await layout();
      await shot('mc-'+width);
    }
    await activity('tools-toggle').click();
    assert.equal(await activity('tab-mock').count(),0);
    assert.equal(await activity('mock-start').count(),0);
    await p.goto(base+'/labs/s2/chapter-01/review/');
    await loc('[data-review-item]').waitFor();
    assert.equal(await activity('tab-past').getAttribute('aria-pressed'),'true');
    await activity('filters-toggle').click();
    assert(await loc('[data-review-filter=type]').evaluate(e=>e.getBoundingClientRect().height>=44));
    await loc('[data-review-filter=type]').selectOption('Quiz');
    assert.match(await loc('.review-source').textContent(),/Quiz/);
    await activity('filters-toggle').click();
    const original=await item();
    await activity('layout').click();
    assert.equal(await item(),original);
    assert.equal(await loc('.revision-split.stacked').count(),1);
    await p.route('**/__school_review/**',route=>route.fulfill({status:404,body:'No private preview'}));
    await p.goto(base+'/labs/s1/chapter-03/review/?source=notes');
    await loc('[data-review-item]').waitFor();
    assert.match(await loc('.review-media img').first().getAttribute('src'),/school-review\/s1\/media\//);
    for(const form of ['s2','s3']){
      await p.goto(base+'/labs/'+form+'/chapter-01/review/?source=past');
      await loc('[data-review-item]').waitFor();
      assert((await loc('.review-media img').first().getAttribute('src')).includes('/school-review/'+form+'/media/'));
      await activity('tools-toggle').click();await activity('teacher').click();await activity('reveal').click();
      assert((await loc('.revision-scheme img').first().getAttribute('src')).includes('/school-review/'+form+'/media/'));
    }
    assert.deepEqual(errors,[]);
    console.log(name, browser.version(),'PASS');
  }finally{await browser.close();}
}
(async()=>{await run(chromium);await run(webkit);})().catch(e=>{console.error(e);process.exitCode=1;});
