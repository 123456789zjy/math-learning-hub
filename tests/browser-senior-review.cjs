// Run with scripts/serve-school-review.py. The test never writes school content to Git.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.REVIEW_ORIGIN||'http://127.0.0.1:4285';
assert(['127.0.0.1','localhost'].includes(new URL(base).hostname));
async function check(engine){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
    const errors=[],missing=[],report={chapters:0,records:0,Conventional:0,MC:0,unknown:0};
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(6000);
    const $=sel=>page.locator(sel);
    const action=key=>$('[data-review-action="'+key+'"]');
    const practice=key=>$('[data-practice="'+key+'"]');
    const filter=key=>$('[data-review-filter="'+key+'"]');
    const id=()=>$('[data-review-item]').getAttribute('data-review-item');
    const checkLayout=async()=>{
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
      assert(await page.evaluate(()=>[...document.querySelectorAll('.review-question-nav button,.review-difficulty,.review-bookmark')].every(el=>{
        const r=el.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth+1;
      })),page.url());
    };
    const images=async(selector,paths)=>{
      await page.waitForFunction(selector=>[...document.querySelectorAll(selector)].every(el=>el.complete&&el.naturalWidth),selector);
      assert.deepEqual(await $(selector).evaluateAll(images=>images.map(el=>decodeURIComponent(new URL(el.src).pathname))),paths.map(p=>'/__school_review/media/'+p));
    };
    for(const [form,expected] of [['S4',12],['S5',14],['S6',5]]){
      await page.goto(base+'/review/?form='+form);
      await $('.chapter-list').waitFor();
      await $('[data-lang=bi]').tap();
      const {notes,past}=await page.evaluate(async form=>(await fetch('/__school_review/bank?form='+form)).json(),form);
      assert.equal(notes.length,0);assert(past.length);
      report.records+=past.length;
      const cards=await $('.chapter-list article').evaluateAll(nodes=>nodes.map(el=>({
        chapter:Number(el.id.slice(1)),count:Number(el.querySelector('b')?.textContent||0),
        url:el.querySelector('.sources a')?.href
      })));
      assert.equal(cards.length,expected);
      await checkLayout();
      for(const {chapter,count,url} of cards){
        report.chapters++;
        const rows=past.filter(r=>r.chapter===chapter||r.secondaryTopics?.some(t=>t.section.startsWith(chapter+'.')));
        assert.equal(count,new Set(rows.map(r=>r.canonicalQuestionId||r.id)).size,form+' Ch'+chapter);
        if(!count){missing.push(form+' Ch'+chapter);continue;}
        assert(url.endsWith('?source=past'));
        await page.goto(url);
        await action('tools-toggle').waitFor();
        assert.equal(await action('tab-notes').count(),0);
        assert.match(await action('jump-toggle').textContent(),new RegExp('/ '+count+' '));
        const width=[390,768,1024,1440][report.chapters%4];
        await page.setViewportSize({width,height:width<768?844:width===768?1024:768});
        await checkLayout();
        const paperForms=new Set(rows.map(r=>r.paperForm));
        assert.equal(await filter('paperForm').count(),Number(paperForms.size>1));
        if(paperForms.size>1){
          await action('filters-toggle').tap();
          const selected=[...paperForms].sort().at(-1);
          await filter('paperForm').selectOption(selected);
          assert((await $('.review-source').textContent()).includes(selected+' '));
          const matches=rows.filter(r=>r.paperForm===selected);
          const projected=new Set(matches.map(r=>r.canonicalQuestionId||r.id)).size;
          assert.match(await action('jump-toggle').textContent(),new RegExp('/ '+projected+' '));
          await action('clear').tap();await action('filters-toggle').tap();
        }
        for(const format of ['Conventional','MC']){
          const options=rows.filter(r=>r.questionType===format);
          if(!options.length)continue;
          await action('filters-toggle').tap();await action('clear').tap();
          await filter('format').selectOption(format);
          const target=options.find(r=>r.sourceMarksUnknown);
          if(target){
            await filter('type').selectOption(target.assessmentType);
            await filter('year').selectOption(target.academicYear);
          }
          await action('filters-toggle').tap();
          if(target){
            await action('jump-toggle').tap();
            await $('button[data-question-id="'+target.id+'"]').tap();
          }
          const current=await id(),row=options.find(r=>r.id===current);
          assert(row);
          const source=await $('.review-source').textContent();
          assert(source.includes(row.academicYear));
          assert(source.includes(row.paperForm+' '+row.assessmentType));
          if(row.paperNumber)assert(source.includes('P'+row.paperNumber));
          if(row.sourceMarksUnknown)assert.doesNotMatch(source,/\d+ (?:分|marks?)$/);
          if(!row.sourceMarksUnknown)assert.match(source,/\d+ (?:分|marks?)$/);
          await images('.revision-left>.review-media img',row.images);
          const level=await $('.review-difficulty').getAttribute('data-difficulty');
          assert.match(level,/^[1-5]$/);
          await action('filters-toggle').tap();await filter('difficulty').selectOption(level);
          await action('filters-toggle').tap();
          assert.equal(await id(),row.id);
          assert.equal(await $('.revision-scheme').count(),0);
          await action('info-toggle').tap();
          assert(await $('.review-info-link a').count());
          if(row.sourceMarksUnknown)assert.match(await $('.review-info-panel').innerText(),/No mark allocation is stated/);
          await checkLayout();
          await action('info-toggle').tap();
          await action('save').tap();
          if(format==='Conventional')await $('[data-written]').fill('x + 1');
          else await practice(row.answer).tap();
          await $('[data-language=en]').tap();
          assert.equal(await id(),row.id);
          assert.equal(await action('save').getAttribute('aria-pressed'),'true');
          if(format==='Conventional')assert.equal(await $('[data-written]').inputValue(),'x + 1');
          else assert.equal(await practice(row.answer).getAttribute('aria-pressed'),'true');
          await practice('finish').tap();
          await images('.revision-scheme .review-media img',row.solutionImages);
          if(format==='Conventional'){
            await practice('points-'+row.marks).tap();
            await practice('save').tap();
          }
          await $('[data-language=bi]').tap();
          if(row.sourceMarksUnknown){
            report.unknown++;
            assert.match(await $('.revision-saved').textContent(),/答對 \/ Correct/);
            assert.equal(await $('.revision-total').count(),0);
            assert.match(await $('.revision-count').textContent(),/1 of 1 correct/);
          }else assert((await $('.revision-saved').textContent()).includes(row.marks+' / '+row.marks));
          await checkLayout();
          report[format]++;
        }
      }
    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),browser.version(),report,{missing});
  }finally{await browser.close();}
}
(async()=>{await check(chromium);await check(webkit);})().catch(e=>{console.error(e.message,e.stack?.split('\n').slice(-3));process.exitCode=1;});
