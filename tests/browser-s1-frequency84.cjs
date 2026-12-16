// BASE_URL=http://127.0.0.1:4697 node tests/browser-s1-frequency84.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:4697';
const out='.school-bank/teacher-sequence/84-candidate';
fs.mkdirSync(out,{recursive:true});
const report=[];
async function run(browser,engine,width,height){
  const touch=width<1200;
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
  p.setDefaultTimeout(4000);
  const record={engine,version:browser.version(),width,height,touch,errors:[],captures:[]};
  report.push(record);
  const file=out+'/'+engine+'-'+width;
  p.on('pageerror',err=>record.errors.push(err.message));
  p.on('response',res=>{if(res.status()>=400&&!res.url().endsWith('favicon.ico'))record.errors.push(res.url())});
  const action=(key,id)=>p.locator('[data-lab-action="'+key+'"]'+(id==null?'':'[data-value="'+id+'"]')).first();
  const press=(key,id)=>touch?action(key,id).tap():action(key,id).click();
  const raw=i=>action('idx',i),row=i=>action('destination',i);
  const meter=async n=>assert.match(await p.locator('.f84-meter').textContent(),new RegExp(' '+n+' / 10$'));
  const capture=async name=>{
    await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)});
    const sizes=await p.evaluate(()=>{
      const box=q=>{const b=document.querySelector(q)?.getBoundingClientRect();return b&&[b.width,b.height,b.bottom+scrollY].map(Math.round)};
      return {scrollWidth:document.documentElement.scrollWidth,card:box('.f84-card'),row:box('.f84-row'),show:box('[data-value="complete"]'),
        last:box('.f84-column:last-child .f84-row:last-child'),short:[...document.querySelectorAll('.f84 button,.f84 select')].filter(el=>el.offsetWidth<44||el.offsetHeight<44).map(e=>e.outerHTML.slice(0,100))};
    });
    record.captures.push({name,...sizes});
    await p.screenshot({path:file+'-'+name+'.png',fullPage:true});
    assert.equal(sizes.scrollWidth,width);
    assert.deepEqual(sizes.short,[]);
    if([1024,1440].includes(width)&&['teacher','percent','score'].includes(name))assert(sizes.show[2]<=height&&sizes.last[2]<=height,JSON.stringify(sizes));
  };
  const drag=async(from,to)=>{
    await from.evaluate(e=>e.scrollIntoView({block:'center'}));
    const a=await from.boundingBox(),b=await to.boundingBox();
    assert(b.y+b.height/2<height&&b.y>=0);
    await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});await p.mouse.up();
  };
  const edit=async n=>{
    const el=p.locator('input[type="number"][data-lab-control="value"]');
    await el.fill(String(n));await el.press('Tab');
  };
  try{
    await p.goto(base+'/labs/s1/chapter-08/8.4-organizing-data/');
    await meter(0);await capture('start');await press('teacher');await capture('teacher');
    await press('reveal','complete');await meter(10);assert(await action('undo').isDisabled());
    await press('reveal','complete');await meter(0);
    await raw(0).evaluate(e=>e.scrollIntoView({block:'center'}));
    const start=await raw(0).boundingBox();
    await p.mouse.move(start.x+12,start.y+20);await p.mouse.down();
    await p.mouse.move(start.x+22,start.y+40);await p.keyboard.press('Escape');await p.mouse.up();
    await meter(0);assert(await action('undo').isDisabled());
    assert.equal(await action('teacher').getAttribute('aria-pressed'),'true');
    await drag(raw(0),row(0));await meter(0);assert.match(await p.locator('.f84-note').textContent(),/2 > 0/);
    await capture('wrong');
    await drag(raw(0),row(2));await meter(1);
    await press('idx',0);await press('destination',2);await meter(1);await press('undo');await meter(0);
    await press('redo');await meter(1);
    await raw(1).press('Enter');await row(4).press('Space');await meter(2);
    for(const id of [6,8]){await press('idx',id);await press('destination',4)}
    await meter(4);await capture('repeat');
    await press('mode','trace');await press('destination',4);
    assert.equal(await p.locator('[data-linked=true]').count(),3);
    await press('mode','span');await press('destination',9);await press('destination',3);await press('reveal','sum');
    assert.match(await p.locator('.f84-result').textContent(),/= 6$/);
    await press('pin',1);await press('destination',2);assert.match(await p.locator('.f84-result').textContent(),/= 8$/);
    await press('module',1);await press('idx',7);await press('destination',0);await meter(1);
    const select=(key,value)=>p.locator('select[data-lab-control='+key+']').selectOption(value);
    await select('width','10');await meter(1);await press('undo');await meter(1);
    await press('reveal','complete');await press('reveal','edit-inputs');
    await edit(1.95);assert.equal(await p.locator('[data-lab-control=value][type=number]').inputValue(),'1.9');
    await edit(2);assert.deepEqual(await p.locator('.f84-row b').allTextContents(),['1','3','3','2','1']);
    await capture('boundary');await press('undo');
    assert.deepEqual(await p.locator('.f84-row b').allTextContents(),['2','2','3','2','1']);
    await press('reveal','edit-inputs');await press('mode','span');
    if(width>=1024){await drag(action('pin',0),row(1));await drag(action('pin',1),row(2))}
    else{await press('destination',1);await press('destination',2)}
    await press('reveal','sum');await press('reveal','rate');
    assert.match(await p.locator('.f84-result').textContent(),/50%/);
    await capture('percent');
    await press('language','bi');await capture('bi');
    await press('conceal');await meter(1);assert.equal(await p.locator('.f84-result').count(),0);
    await press('conceal');await meter(10);assert.match(await p.locator('.f84-result').textContent(),/50%/);
    await press('reveal','cover');assert.equal(await p.locator('.f84-card').count(),0);await press('reveal','cover');
    await select('dataset','score');await meter(0);
    assert.equal(await action('reveal','complete').getAttribute('aria-pressed'),'false');
    await select('width','5');assert.equal(await p.locator('.f84-row').count(),20);
    await capture('score');await select('dataset','time');await meter(1);
    await press('mode','span');assert.equal(await p.locator('.f84-result').count(),0);
    await press('reveal','rate');assert.match(await p.locator('.f84-result').textContent(),/50%/);
    await press('reset');await meter(0);assert(await action('undo').isDisabled());
    await press('teacher');await press('practice-open');
    const q=p.locator('#practice .f84-practice');
    const original=await q.textContent(),input=p.locator('[data-upper-answer]');
    await input.fill('999');await press('language','en');
    assert.equal(await input.inputValue(),'999');assert.equal(await q.textContent(),original);
    await press('submit');await press('retry');
    assert.equal(await input.inputValue(),'999');
    await press('submit');await press('solution');
    assert.match(await p.locator('[data-practice-score]').textContent(),/0 \/ 1/);
    assert.deepEqual(record.errors,[]);
    record.pass=true;
  }catch(err){
    record.failure=err.stack;
    await p.screenshot({path:file+'-failure.png',fullPage:true}).catch(()=>{});
    console.error(engine,width,String(err).slice(0,360));
    process.exitCode=1;
  }finally{await p.close()}
}
(async()=>{
  for(const [engine,driver,options] of [['chrome',chromium,{channel:'chrome'}],['webkit',webkit,{}]]){
    const b=await driver.launch(options);
    try{await Promise.all([[1024,768],[1440,900],[390,844],[768,1024]].map(size=>run(b,engine,...size)))}
    finally{await b.close();fs.writeFileSync(out+'/browser.json',JSON.stringify(report,null,2))}
  }
  console.log(report.map(r=>[r.engine,r.width,!!r.pass]));
})();
