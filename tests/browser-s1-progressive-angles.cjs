const assert=require('node:assert/strict');
const {browser}=require('./browser-s1-upper.cjs');

const base='/labs/s1/chapter-11/';
const scope='#lab-model ';
const point=key=>`[data-lab-point="${key}"]`;
const group=key=>`[data-angle-reveal="${key}"]`;
const rule=key=>`[data-angle-rule="${key}"]`;
const number=key=>`input[type="number"][data-lab-control="${key}"]`;
const query=selector=>`document.querySelector(${JSON.stringify(scope+selector)})`;
const svgText='document.querySelector("#lab-model svg").textContent';
const layers='Array.from(document.querySelectorAll("#lab-model [data-angle-reveal]"), n=>n.dataset.angleReveal)';
const rules='Array.from(document.querySelectorAll("#lab-model [data-angle-rule]"), n=>n.dataset.angleRule)';

async function checkLayers(w,expected=[],conclusions=[]){
  assert.deepEqual(await w.evalJS(layers),expected);
  assert.deepEqual(await w.evalJS(rules),conclusions);
  assert.ok(await w.evalJS('document.documentElement.scrollWidth <= innerWidth + 1'));
}

async function checkPracticeLevels(w,{name,value,chain}){
  await w.action('language','en');
  await w.evalJS('Math.random=()=>0.6');
  if(await w.evalJS('!!document.querySelector("[data-lab-action=practice-open]")'))await w.action('practice-open');
  await w.action('level',0);
  await w.action('new');
  const options='#practice [data-lab-action=option]';
  const feedback='#practice .upper-correct';
  const correct=await w.evalJS(`[...document.querySelectorAll('${options}')].find(button=>button.textContent===${JSON.stringify(name)}).dataset.value`);
  await w.action('option',correct);
  assert.equal(await w.evalJS('!!document.querySelector('+JSON.stringify(feedback)+')'),false);
  await w.action('submit');
  assert.ok(await w.evalJS('document.querySelector('+JSON.stringify(feedback)+').textContent'));
  await w.action('level',1);
  await w.input('#practice [data-upper-answer]',value+'°');
  await w.action('submit');
  assert.ok(await w.evalJS('document.querySelector('+JSON.stringify(feedback)+').textContent'));
  await w.action('level',2);
  await w.action('hint');
  assert.match(await w.evalJS('document.querySelector("#practice > p").textContent'),/in that order/);
  assert.doesNotMatch(await w.evalJS('document.querySelector("#practice .lab-caption").textContent'),/= .*°/);
  await w.input('#practice [data-upper-answer]',chain.map(n=>n+'°').join('，'));
  await w.action('submit');
  const result=await w.evalJS('document.querySelector('+JSON.stringify(feedback)+').textContent');
  assert.match(result,/y = 180°/);
  assert.match(result,new RegExp('x = .*'+chain[1]+'°'));
  assert.ok(await w.evalJS('document.documentElement.scrollWidth <= innerWidth + 1'));
}

async function atIntersection(w,touch,desktop){
  await w.navigate(base+'11.1-intersecting-lines/');
  await w.action('language','zh');
  await checkLayers(w);
  assert.equal(await w.evalJS(svgText),'');
  if(desktop)await w.snap('11-1-01-initial');
  const before=await w.evalJS(`${query(point('b'))}.dataset.y`);
  await w.drag(point('b'),[26,31],touch);
  const dragged=await w.evalJS(`${query(point('b'))}.dataset.y`);
  assert.notEqual(before,dragged);
  await checkLayers(w);
  await w.action('adjacent');
  await checkLayers(w,['adjacent','names']);
  assert.equal(await w.evalJS(`${query(group('adjacent'))}.querySelectorAll('path').length`),2);
  assert.doesNotMatch(await w.evalJS(svgText),/°/);
  await w.action('opposite');
  await checkLayers(w,['opposite','names']);
  const opposite=await w.evalJS(`${query(group('opposite'))}.innerHTML`);
  await w.action('opposite-pair',1);
  assert.notEqual(await w.evalJS(`${query(group('opposite'))}.innerHTML`),opposite);
  assert.equal(await w.evalJS(`${query(group('names'))}.textContent`),'BD');
  if(desktop)await w.snap('11-1-02-opposite');
  await w.action('values');
  await checkLayers(w,['opposite','values'],['opposite']);
  assert.equal(await w.evalJS(`${query(group('values'))}.querySelectorAll('text').length`),2);
  assert.match(await w.evalJS(`${query(rule('opposite'))}.textContent`),/B、D/);
  if(desktop)await w.snap('11-1-04-opposite-measured');
  await w.action('undo');
  assert.equal(await w.evalJS(`${query(point('b'))}.dataset.y`),before);
  await checkLayers(w,['opposite','values'],['opposite']);
  await w.action('redo');
  assert.equal(await w.evalJS(`${query(point('b'))}.dataset.y`),dragged);
  await w.action('language','en');
  await checkLayers(w,['opposite','values'],['opposite']);
  assert.match(await w.evalJS(`${query(rule('opposite'))}.textContent`),/angles B and D/i);
  await w.action('directions');
  await w.input(number('b'),'244');
  assert.equal(await w.evalJS(`${query(number('b'))}.value`),'244');
  await w.action('reset');
  await checkLayers(w);
  assert.equal(await w.evalJS(`${query(point('b'))}.dataset.y`),before);
  await w.action('module',1);
  await checkLayers(w);
  await w.action('angles');
  await checkLayers(w,['at-point']);
  assert.equal(await w.evalJS(`${query(group('at-point'))}.querySelectorAll('path').length`),3);
  if(desktop)await w.snap('11-1-03-at-point');
  await w.action('values');
  await checkLayers(w,['at-point','values']);
  await w.drag(point('c'),[15,-25],touch);
  const measures=await w.evalJS(`${query(group('values'))}.textContent.match(/\\d+/g).map(Number)`);
  assert.equal(measures.reduce((a,b)=>a+b),360);
  await w.action('sum');
  assert.match(await w.evalJS(`${query(rule('at-point'))}.textContent`),/= 360°/);
  await w.action('module',2);
  await checkLayers(w);
  await w.action('classification');
  await checkLayers(w,[],['classification']);
  await w.action('arc');
  await checkLayers(w,['arc'],['classification']);
  assert.doesNotMatch(await w.evalJS(svgText),/°/);
  await checkPracticeLevels(w,{name:'Straight angle',value:103,chain:[72,72]});
}

async function triangle(w,touch,desktop,mobile){
  await w.navigate(base+'11.3-triangle-angle-sum/');
  await w.action('language','zh');
  await checkLayers(w);
  assert.equal(await w.evalJS(svgText),'');
  if(desktop)await w.snap('11-3-01-initial');
  await w.action('practice-open');
  await w.action('level',1);
  const question=await w.evalJS('document.querySelector("#practice > p").textContent');
  await w.input('[data-upper-answer]','99');
  await w.evalJS('scrollTo(0,0)');
  const modelBefore=await w.evalJS(`${query('polygon')}.getAttribute('points')`);
  await w.drag(point('C'),[24,21],touch);
  const modelMoved=await w.evalJS(`${query('polygon')}.getAttribute('points')`);
  assert.notEqual(modelMoved,modelBefore);
  await checkLayers(w);
  await w.action('formula');
  await checkLayers(w,[],['triangle-sum']);
  assert.match(await w.evalJS(`${query(rule('triangle-sum'))}.textContent`),/= 180°/);
  await w.action('formula');
  await w.action('values');
  await checkLayers(w,['triangle-values']);
  const values=await w.evalJS(`${query(group('triangle-values'))}.textContent.match(/\\d+(?:\\.\\d+)?/g).map(Number)`);
  assert.equal(values.length,3);
  assert.ok(Math.abs(values.reduce((a,b)=>a+b)-180)<.11);
  await w.action('angles');
  await checkLayers(w,['triangle-angles','triangle-values']);
  await w.action('undo');
  assert.equal(await w.evalJS(`${query('polygon')}.getAttribute('points')`),modelBefore);
  await checkLayers(w,['triangle-angles','triangle-values']);
  await w.action('redo');
  assert.equal(await w.evalJS(`${query('polygon')}.getAttribute('points')`),modelMoved);
  await w.action('values');
  await w.action('assembly');
  await w.input(number('progress'),'50');
  const intermediate=await w.evalJS(`${query(group('triangle-assembly'))}.innerHTML`);
  assert.equal(await w.evalJS(`${query(number('progress'))}.value`),'50');
  if(desktop)await w.snap('11-3-02-assembly-halfway');
  await w.action('progress',100);
  assert.notEqual(await w.evalJS(`${query(group('triangle-assembly'))}.innerHTML`),intermediate);
  await checkLayers(w,['triangle-angles','triangle-assembly']);
  assert.doesNotMatch(await w.evalJS(svgText),/°/);
  await w.action('assembly');
  await checkLayers(w,['triangle-angles']);
  await w.action('language','en');
  await w.action('assembly');
  assert.equal(await w.evalJS(`${query(number('progress'))}.value`),'100');
  await w.action('formula');
  await w.action('values');
  await w.action('language','zh');
  assert.equal(await w.evalJS('document.querySelector("#practice > p").textContent'),question);
  assert.equal(await w.evalJS('document.querySelector("[data-upper-answer]").value'),'99');
  assert.equal(await w.evalJS(`${query('polygon')}.getAttribute('points')`),modelMoved);
  await w.action('language','bi');
  await checkLayers(w,['triangle-angles','triangle-assembly','triangle-values'],['triangle-sum']);
  await w.evalJS(mobile?'document.querySelector("#lab-model").scrollIntoView({block:"start",behavior:"instant"})':'scrollTo(0,0)');
  if(desktop||mobile)await w.snap(desktop?'11-3-03-assembly-result':'11-3-mobile-bilingual');
  await w.action('parallel');
  await checkLayers(w,['triangle-angles','triangle-parallel','triangle-assembly','triangle-values'],['triangle-sum']);
  await w.action('reset');
  await checkLayers(w);
  assert.equal(await w.evalJS(`${query('polygon')}.getAttribute('points')`),modelBefore);
  await checkPracticeLevels(w,{name:'Right triangle',value:64,chain:[64,116]});
}

async function main(){
  const w=await browser();
  try{
    for(const [width,height,touch] of [[1440,970,false],[1024,768,true],[768,1024,true],[390,844,true]]){
      await w.size(width,height,touch);
      await atIntersection(w,touch,width===1440);
      await triangle(w,touch,width===1440,width===390);
      console.log(`11.1 and 11.3, ${width} × ${height}: initial, reveal, drag, history, language, practice, reset`);
    }
    assert.deepEqual(w.errors,[]);
  }finally{await w.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
