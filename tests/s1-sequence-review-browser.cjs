// Run with a local Math Learning Hub server. Validate the actual visible terminal
// values, mathematical feedback and scored work independently of the studio state.
const {chromium}=require('playwright');
const {plain,solve,checkWork}=require('./s1-sequence-review.cjs');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const root=process.env.SEQUENCE_URL||'http://127.0.0.1:4278';
const dir='.school-bank/teacher-sequence/math';
const sections=['1.3-hcf-lcm','1.4-mixed-operations','2.1-directed-numbers','2.2-directed-add-subtract','2.3-directed-multiply-divide'];
fs.mkdirSync(dir,{recursive:true});
(async()=>{
  const browser=await chromium.launch({channel:'chrome'});
  const errors=[];
  try{
    const page=await browser.newPage({viewport:{width:1024,height:768}});
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(3500);
    await page.addInitScript(()=>{let seed=84121;Math.random=()=>((seed=(Math.imul(seed,48271)>>>0))/2**32);});
    const loc=s=>page.locator(s);
    const model=k=>loc('[data-model="'+k+'"]');
    const click=async(...names)=>{for(const name of names)await model(name).click();};
    const param=k=>loc('[data-parameter="'+k+'"]');
    const choose=(k,v)=>param(k).selectOption(String(v));
    const set=async(k,v)=>{await param(k).fill(String(v));if(await param(k).count()) await param(k).press('Tab');};
    const txt=async s=>(await loc(s).innerText()).replace(/[\s\n]+/g,' ').trim();
    const snap=async tag=>{await loc('.foundation-model').screenshot({path:dir+'/'+tag+'.png'});};
    const given=async(s,expected)=>assert.match(await txt(s),expected);
    const f=k=>loc('[data-foundation="'+k+'"]');
    const drag=async(a,b)=>{
      await a.scrollIntoViewIfNeeded();await b.scrollIntoViewIfNeeded();
      const p=await a.boundingBox(),q=await b.boundingBox();
      await page.mouse.move(p.x+p.width/2,p.y+p.height/2);
      await page.mouse.down();
      await page.mouse.move(q.x+q.width/2,q.y+q.height/2,{steps:10});
      await page.mouse.up();
    };
    async function practice(section){
      await f('practice').click();
      const block='#foundation-practice';
      for(let level=0;level<3;level++){
        if(level)await f('level:'+level).click();
        assert.equal(await loc('#foundation-feedback').count(),0);
        const prompt=await txt(block+' h2');
        const cards=loc(block+' .term-card');
        const options=await cards.evaluateAll(els=>els.map(x=>x.innerHTML));
        const markup=options.length?'':await loc(block+' .stage').first().innerHTML();
        const result=solve(section,level,prompt,markup,options);
        if(result.order){
          const current=[0,1,2,3];
          for(let idx=0;idx<3;idx++){
            const from=current.indexOf(result.order[idx]);
            if(from===idx)continue;
            await cards.nth(from).click();await cards.nth(idx).click();
            current.splice(idx,0,current.splice(from,1)[0]);
          }
        }else{
          const [n,d]=result.value;
          await loc('#foundation-answer').fill((n*2)+'/'+(d*2));
        }
        await f('check').click();
        const feedback='#foundation-feedback';
        assert.equal(await loc(feedback+' .good').count(),1);
        const steps=await loc(feedback+' .stage').innerHTML();
        checkWork(section,level,steps,result,options);
        await f('lang:en').click();
        assert.equal(await loc(feedback+' .stage').innerHTML(),steps);
        await f('lang:zh').click();
        console.log('practice',section,level,plain(markup),plain(steps).replaceAll('\n','; '));
      }
    }
    for(const path of sections){
      const section=path.slice(0,3);
      if(process.argv.length>2&&!process.argv.includes(section))continue;
      try{
        await page.goto(root+'/labs/s1/chapter-0'+path[0]+'/'+path+'/');
        await f('lang:zh').click();
        assert.equal(await loc('.foundation-model').count(),1);
        if(section==='1.3'){
          assert.equal(await loc('.cm-proof').count(),0);
          await drag(model('divide:3'),model('divide-row'));
          await given('.cm-active',/4 6 8/);
          await click('divide:2','divide-row','divide:2','divide-row');
          await given('.cm-active',/1 3 照抄 2/);
          await click('divide:3','divide-row');
          assert.equal(await loc('.cm-step').count(),3);
          await click('reveal','reveal');
          await given('.cm-side',/72 = 3 × 2 × 2 × 3 × 2/);
          await snap('h1');
          await click('reset','view:matching');
          await set('c',30);await set('candidate',90);await click('check-common');
          await given('.cm-checks',/90 = 12 × 7 \+ 6/);
          await click('match:2','keep-candidate','match:2','optimal');
          await given('.cm-saved',/180 < 360/);
          await given('[data-optimal-result]',/180.*1 個 2/);
          await snap('h2');
          await click('reset','view:cycle');
          await set('time',36);
          await given('.cm-side',/36 = 24 × 1 \+ 12/);
          await set('time',72);await click('reveal','reveal');
          await given('.cm-side',/72 = 12 × 6 \+ 0.*72 = 18 × 4 \+ 0.*72 = 24 × 3 \+ 0/);
          await given('.cm-proof',/= 72/);
          await snap('h3');
          await choose('count',2);await given('.cm-proof',/= 36/);
          await click('reset');await choose('mode','hcf');
          await click('divide:2','divide-row','divide:2','divide-row');
          await given('.cm-active',/6 9 12/);await given('.cm-status',/9 .*2 .*1/);
          await click('divide:3','divide-row','reveal','reveal');await given('.cm-side',/H.C.F. = 6/);
        }
        if(section==='1.4'){
          await click('card:0','card:1');await given('.bench-warning',/乘除/);
          await drag(model('card:1'),model('card:2'));
          await given('.op-expression',/2 *\+ *15/);
          await click('reveal','undo');await given('.info',/= 17/);
          await snap('m1');
          await choose('form',1);await click('compare','reveal');
          await given('.info',/= 18.*= 2$/);
          await drag(model('grip:right'),model('slot:3'));
          await given('.info',/= 18.*= 6$/);await snap('m2');
          await choose('form',7);await click('reveal');
          assert(plain(await loc('.info').innerHTML()).includes('(13÷15)'));await snap('m3');
          await choose('form',3);await click('reveal');await given('.info',/= 32/);
          await choose('form',5);await click('reveal');await given('.info',/= 0.1$/);
          await choose('form',6);await click('reveal');await given('.info',/= 0.5$/);
        }
        if(section==='2.1'){
          await click('reading','move:reference:-1','move:reference:-1');
          await given('.directed-result',/非正非負.*偶數/);
          await click('move:reference:-1');
          await given('[data-position]',/^\+1$/);await given('[data-for=floor]',/−2/);
          await snap('n21-reference');await click('mode:compare','unit:2','reading');
          await given('[data-comparison]',/−2 < −1/);
          await click('move:b:-1','move:b:-1');await given('[data-comparison]',/−2 = −2/);
          await given('.directed-result',/相同/);await snap('n21-equals');
          await click('mode:opposite','reading');await loc('[data-line=opposite]').press('ArrowLeft');
          await given('[data-comparison]',/−1.5 < \+1.5/);await snap('n21-opp');
        }
        if(section==='2.2'){
          await click('zero-pair','zero-pair','zero-pair','zero-pair');
          await given('[data-counter-net]',/= 2/);
          for(const v of [3,4,5]){
            await drag(loc('.dc-chip.minus').first(),model('remove-counter'));
            assert((await txt('[data-counter-net]')).endsWith(String(v)));
          }
          assert.equal(await loc('.dc-chip.plus').count(),6);
          assert.equal(await loc('.dc-chip.minus').count(),1);
          await click('cancel-pair');await given('[data-counter-net]',/= 5/);
          await click('endpoint');await given('[data-line=b]',/5/);await snap('n22-tokens');
          await choose('a',-5);await given('[data-line=b]',/−2/);
          await click('grid:10');await given('[data-line=b]',/−0.7/);await snap('n22-decimal');
          await click('grid:6');assert(plain(await loc('[data-line=b]').innerHTML()).includes('(1÷6)'));await snap('n22-frac');
          await click('grid:10');await choose('a',5.9);await choose('b',-0.1);await click('conceal','reveal');
          await snap('n22-direction');
          assert.equal(await loc('.dc-scale .dc-arrow').count(),0,'First reveal must not draw an invented displacement on the ruler');
          await click('reveal');await given('[data-line=b]',/6/);await snap('n22-end');
          await choose('a',-5.9);await choose('b',0.1);await given('[data-line=b]',/−6/);await click('conceal','reveal');
          assert.equal(await loc('.dc-scale .dc-arrow').count(),0);
          await click('reset');await choose('a',0);await choose('b',0);await click('endpoint');
          assert.equal(await loc('.dc-arrow').count(),0);await given('[data-answer]',/= 0/);
        }
        if(section==='2.3'){
          await click('reveal','score:0','score-target');await given('.info',/−6 − \(−9\) = \+3/);
          await click('score:1','score-target','reveal');await given('.info',/−3 − \(−9\) = \+6/);
          for(let k=-4;k<=4;k++)assert.equal(Number(plain(await model('bar:'+k).locator('.metric').innerText())),k===0?0:-3*k);
          await snap('n23-scores');
          await set('b',6);await set('a',0);await click('score:1','score-target');
          await given('[data-score-tally]',/1 \/ 6.*原來 0.*現在 0/);
          assert.equal(await loc('svg [marker-end]').count(),0);
          await set('a',4);await set('b',-3);await given('.info',/−12$/);
          await choose('op','÷');await set('a',-2);await set('dividend',5);await set('trialNumerator',-10);await set('trialDenominator',4);
          await click('test-quotient');await given('[data-score-check]',/= 5 = 5/);
          await click('reveal');await snap('n23-trial');
          assert.match(plain(await loc('.info').innerHTML()),/^5 ÷ \(-2\) = -\(5÷2\)\n\(-2\) × \(-\(5÷2\)\) = 5$/);
          await set('a',0);await given('.info',/沒有定義/);await set('dividend',0);await given('.info',/不唯一/);
          await set('a',4);await given('.info',/0 ÷ \(4\) = 0/);
          await choose('op','power');await set('base',3);await set('exp',2);await click('sign','reveal');
          await given('.factor-lines',/= −9.*= 9/);await snap('n23-power');
          await set('exp',3);await given('.factor-lines',/= −27.*= −27/);
          await choose('op','mixed');await set('a',-2);await set('b',-3);await click('calc:0');await given('.wrong',/乘積/);
          await click('calc:1','calc:0');await given('.signed-steps',/= 7$/);
          await click('form:1','calc:0','calc:0','calc:0');await given('.signed-steps',/= 6$/);await snap('n23-mixed');
        }
        console.log(section,'model OK');
      }catch(e){console.log(section,e.message,e.stack.split('\n').slice(-2));errors.push(section+' model '+e.message);}
      try{await practice(section);}catch(e){console.log(section,e.message,e.stack.split('\n').slice(-2));errors.push(section+' practice '+e.message);}
    }
    assert.deepEqual(errors,[]);
    console.log('Chrome',browser.version(),'OK');
  }finally{await browser.close();}
})().catch(e=>{console.error(e.message);process.exitCode=1;});
