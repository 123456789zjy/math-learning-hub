// Run locally with Playwright. No credentials, screenshots or private source IDs.
const {chromium,webkit}=require('playwright');
const {pathToFileURL,fileURLToPath}=require('node:url');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const local=pathToFileURL(path.resolve(__dirname,'..')+path.sep);
const base=process.env.REVIEW_ORIGIN?new URL(process.env.REVIEW_ORIGIN.replace(/\/?$/,'/')):local;
const fromFile=base.protocol==='file:';
const seq=n=>Array.from({length:n},(_,i)=>i+1);
const orders=[seq(14),seq(13),seq(11),seq(12),[13,14,23,15,16,24,18,19,17,25,21,22,29,20],[26,27,28,30,31]];

async function run(engine){
  const browser=await engine.launch(engine===chromium?{channel:process.env.CHROME_CHANNEL||'chrome'}:{});
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768},hasTouch:true});
    page.setDefaultTimeout(6000);
    // Exercise GitHub Pages subpath resolution without fetching external pages.
    if(base.hostname==='review.test')await page.route('**/*',route=>{
      const url=new URL(route.request().url());
      if(url.origin!==base.origin||!url.pathname.startsWith(base.pathname))return route.abort();
      const relative=url.pathname.slice(base.pathname.length);
      if(!/^(?:(?:assets|review|labs|forms|school-review)\/|index\.html)/.test(relative))return route.abort();
      const asset=new URL(relative+(relative.endsWith('/')?'index.html':''),local);
      return fs.existsSync(asset)?route.fulfill({path:fileURLToPath(asset)}):route.abort();
    });
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message+' @ '+page.url()));
    page.on('request',r=>{
      if(r.url().includes('review-mock.js')||fromFile&&(/__school_review|\/bank\.json/.test(r.url())))errors.push(r.url());
    });
    const $=selector=>page.locator(selector);
    const action=key=>$('[data-review-action="'+key+'"]');
    async function checkLayout(){
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),page.url());
      if(fromFile){
        const links=await $('a').evaluateAll(as=>as.map(a=>a.href));
        for(const href of links){
          assert(href.startsWith('file:'),href);
          const file=fileURLToPath(href);
          assert(fs.statSync(file).isFile(),file);
        }
      }
    }
    let pages=0,questions=0;
    for(const [i,numbers] of orders.entries()){
      const form='S'+(i+1),senior=i>=3;
      await page.goto(new URL('forms/'+form.toLowerCase()+'.html',base).href);
      const chapterLinks=await $('.section-live.review').evaluateAll(as=>as.map(a=>a.href));
      assert.equal(chapterLinks.length,numbers.length,form);
      await $('.library-title a').click();
      await $('.chapter-list').waitFor();
      await checkLayout();
      assert.equal(await $('.directory-title nav a').count(),6);
      assert.equal(await $('.directory-title nav [aria-current]').textContent(),form);
      assert.deepEqual(await $('.chapter-list article').evaluateAll(rows=>rows.map(r=>Number(r.id.slice(1)))),numbers);
      assert.equal(await $('.sources a[href*="source=mock"]').count(),0);
      if(senior)assert.equal(await $('.sources > :nth-child(2)').count(),0);
      for(const [j,href] of chapterLinks.entries()){
        const url=new URL(href);
        url.searchParams.set('source',senior&&j%2?'notes':'mock');
        await page.goto(url.href);
        await action('tools-toggle').waitFor();
        assert.equal(await action('tab-notes').count(),senior?0:1);
        assert.equal(await action('tab-past').count(),1);
        assert.equal(await $('[data-review-action*="mock"],.review-mock,.review-generator-filters,.lab-practice').count(),0);
        const back=new URL(await $('.revision-index').getAttribute('href'));
        assert.equal(back.searchParams.get('form'),form);
        assert.equal(back.hash,'#c'+numbers[j]);
        if(fromFile)assert(back.pathname.endsWith('/review/index.html'));
        if(senior)assert.equal(await action('tab-past').getAttribute('aria-pressed'),'true');
        if(await action('tab-past').getAttribute('aria-pressed')!=='true')await action('tab-past').click();
        const ready=await $('[data-review-item]').count();
        if(!senior)assert(ready,'Missing junior paper '+href);
        if(ready){
          questions++;
          assert.equal(await $('.revision-scheme').count(),0);
          await page.waitForFunction(()=>[...document.querySelectorAll('.review-media img')].every(img=>img.complete&&img.naturalWidth));
          const level=await $('.review-difficulty').getAttribute('data-difficulty');
          assert.match(level,/^[1-5]$/);
          await action('filters-toggle').click();
          await $('[data-review-filter=difficulty]').selectOption(level);
          assert.equal(await $('.review-difficulty').getAttribute('data-difficulty'),level);
          await action('clear').click();await action('filters-toggle').click();
        }else assert(await $('.review-empty').isVisible());
        await checkLayout();pages++;
      }
    }
    await page.goto(new URL('review/index.html?form=S1',base).href);
    await $('#c3 a[href*="source=past"]').click();
    await action('save').click();
    await $('.revision-index').click();
    await $('[data-status=saved]').click();
    await $('#c3 a[href*="source=past"]').click();
    assert.equal(await action('save').getAttribute('aria-pressed'),'true');
    await action('info-toggle').click();await checkLayout();
    await action('info-toggle').click();
    await $('.languages button').last().click();
    for(const [width,height] of [[390,844],[768,1024],[1024,768],[1440,900]]){
      await page.setViewportSize({width,height});await checkLayout();
      assert.equal(await action('save').getAttribute('aria-pressed'),'true');
    }
    await $('.revision-index').click();
    await $('.directory-title nav a').last().click();
    await $('.chapter-list').waitFor();
    await page.setViewportSize({width:390,height:844});await checkLayout();
    if(base.hostname==='review.test'){
      const bank='**/school-review/s1/bank.json*';
      await page.route(bank,r=>r.fulfill({status:503,body:'Offline'}));
      await page.goto(new URL('review/?form=S1',base).href);
      await $('#chapters > p > a').waitFor();
      await page.unroute(bank);
      await $('#chapters > p > a').click();
      await $('#c3 a[href*="source=past"]').waitFor();
      await page.route(bank,r=>r.fulfill({status:503,body:'Offline'}));
      await $('#c3 a[href*="source=past"]').click();
      await action('reload-bank').waitFor();
      assert.equal(await $('[data-review-item],.review-mock').count(),0);
      await page.unroute(bank);
      await action('reload-bank').click();
      await $('[data-review-item]').waitFor();
      // In-memory metadata only. No real school content or fake question in any bank.
      const fixtureScript=fs.readFileSync(new URL('assets/shared/topical-bank.js',local),'utf8')
        .replace("publishedForms=Object.freeze(['S1','S2','S3'])","publishedForms=Object.freeze(['S1','S2','S3','S4'])");
      await page.route('**/assets/shared/topical-bank.js*',route=>route.fulfill({
        contentType:'application/javascript',body:fixtureScript
      }));
      const senior={form:'S4',chapter:1,section:'1.8',paperForm:'S6',assessmentType:'Mock',term:1,
        paperNumber:1,paperId:'test-form6',questionNumber:'1',marks:2,questionType:'MC',
        academicYear:'2025–26',title:'Fixture',source:'Fixture',topic:'Fixture',
        release:'public-approved',publicationScope:'public',studentReleaseApproved:true,
        assessmentCompleted:true,answer:'A',images:['media/test.png'],solutionImages:['media/test.png']};
      await page.route('**/school-review/s4/media/test.png',route=>route.fulfill({
        path:path.resolve(__dirname,'../assets/math-mark.svg'),contentType:'image/svg+xml'
      }));
      await page.route('**/school-review/s4/bank.json*',route=>route.fulfill({json:{
        form:'S4',notes:[],past:[
          ...['A','B'].map(letter=>({...senior,id:'fixture-'+letter,paperSection:letter})),
          {...senior,id:'fixture-count',paperSection:'B',questionNumber:'2',marks:1,
            sourceMarksUnknown:true,gradingUnit:'correct-item'}
        ]
      }}));
      await page.goto(new URL('labs/s4/chapter-01/review/?source=notes&type=Mock',base).href);
      await $('[data-review-item]').waitFor();
      assert.match(await $('.review-source').textContent(),/S6 Mock1 · P1 · A Q1/);
      assert.equal(await action('tab-notes').count(),0);
      assert.equal(await $('[data-review-filter=type]').inputValue(),'Mock');
      assert.equal(await $('.revision-scheme').count(),0);
      await action('next').click();
      assert.match(await $('.review-source').textContent(),/S6 Mock1 · P1 · B Q1/);
      await action('info-toggle').click();
      assert.match(await $('.review-info-panel').innerText(),/5.*Challenge/);
      await checkLayout();
      await action('info-toggle').click();
      await $('[data-practice=B]').click();await $('[data-practice=finish]').click();
      assert.match(await $('.revision-saved').textContent(),/0 \/ 2/);
      await $('[data-practice=retry]').click();
      await $('[data-practice=A]').click();await $('[data-practice=finish]').click();
      assert.match(await $('.revision-total').textContent(),/2 \/ 2/);
      await action('tools-toggle').click();await action('teacher').click();
      assert.equal(await $('.revision-scheme').count(),0);
      assert.equal(await $('.review-ink-paper').count(),0);
      await action('reveal').click();await $('.revision-scheme').waitFor();
      await action('teacher').click();
      assert.match(await $('.revision-saved').textContent(),/2 \/ 2/);
      await action('next').tap();
      assert.match(await $('.review-source').textContent(),/B Q2$/);
      await action('info-toggle').tap();
      assert.match(await $('.review-info-panel').innerText(),/No mark allocation is stated/);
      await action('info-toggle').tap();
      await $('[data-practice=B]').tap();await $('[data-practice=finish]').tap();
      assert.match(await $('.revision-saved').textContent(),/Incorrect$/);
      assert.match(await $('.revision-count').textContent(),/0 of 1 correct/);
      assert.match(await $('.revision-total').textContent(),/2 \/ 2/);
      await $('[data-practice=retry]').tap();
      await $('[data-practice=A]').tap();await $('[data-practice=finish]').tap();
      assert.match(await $('.revision-saved').textContent(),/Correct$/);
      assert.match(await $('.revision-count').textContent(),/1 of 1 correct/);
      assert.match(await $('.revision-total').textContent(),/2 \/ 2/);
      assert.doesNotMatch(await $('[data-attempt]').textContent(),/\d\s*\/\s*1/);
      await checkLayout();
      await $('.revision-index').tap();
      assert.match(await $('#c1 .revision-count').textContent(),/1 of 1 correct/);
      assert.match(await $('#c1').textContent(),/2 \/ 2/);
      await $('[data-status=incorrect]').tap();
      assert.match(await $('#c1 .revision-count').textContent(),/1 of 1 correct/);
      await checkLayout();

    }
    assert.deepEqual(errors,[]);
    console.log(engine.name(),browser.version(),base.protocol,{pages,questions});
  }finally{await browser.close();}
}
(async()=>{await run(chromium);await run(webkit);})().catch(err=>{console.error(err);process.exitCode=1;});
