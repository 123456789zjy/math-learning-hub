const assert=require('node:assert/strict');
const {browser}=require('./browser-s1-upper.cjs');

const chapter='/labs/s1/chapter-11/';
const selector=key=>'[data-lab-point="'+key+'"]';
const counted=kind=>'document.querySelectorAll("#lab-model [data-parallel-'+kind+']").length';
const measures='Array.from(document.querySelectorAll("[data-parallel-measure]"), node=>node.textContent)';
const domains='Array.from(document.querySelectorAll("[data-parallel-domain]"), node=>node.dataset.parallelDomain)';
const geometry='document.querySelector("#lab-model svg line").outerHTML';
const practiceText=selector=>'document.querySelector('+JSON.stringify('#practice '+selector)+')?.textContent';
async function thisView(w, expected){
  const size=await w.evalJS('['+['domain','measure','label','mark','conclusion'].map(counted).join(',')+']');
  assert.deepEqual(size,expected);
  const overflow=await w.evalJS('document.documentElement.scrollWidth-innerWidth');
  assert.ok(overflow<=1,'horizontal overflow: '+overflow);
}
async function physicalPick(w,key){
  const coords=await w.evalJS(`(()=>{
    const target=document.querySelector('.parallel-angle-target[data-value="${key}"] path');
    const path=target.getAttribute('d');
    const numbers=path.match(/-?\\d+(?:\\.\\d+)?/g).map(Number);
    const [x,y,x0,y0]=numbers, [x1,y1]=numbers.slice(-2);
    const transform=target.getScreenCTM();
    const p=new DOMPoint(.08*x+.46*x0+.46*x1,.08*y+.46*y0+.46*y1).matrixTransform(transform);
    return [p.x,p.y];
  })()`);
  const [x,y]=coords;
  await w.send('Input.dispatchMouseEvent',{type:'mousePressed',button:'left',clickCount:1,x,y});
  await w.send('Input.dispatchMouseEvent',{type:'mouseReleased',button:'left',clickCount:1,x,y});
}
async function verifyPractice(w){
  await w.evalJS('Math.random=()=>0.6');
  await w.action('level',0);
  assert.match(await w.evalJS(practiceText('> p')),/type of pair/);
  assert.equal(await w.evalJS('document.querySelectorAll("#practice [data-lab-action=option]").length'),3);
  assert.equal(await w.evalJS('document.querySelectorAll("#practice [data-parallel-measure], #practice [data-parallel-mark]").length'),0);
  await w.action('submit');
  assert.ok(await w.evalJS(practiceText('[data-practice-message]')));
  const rightChoice=await w.evalJS(`[...document.querySelectorAll('#practice [data-lab-action=option]')].find(b=>b.textContent==='Alternate angles').dataset.value`);
  await w.action('option',rightChoice);
  await w.action('language','bi');
  assert.equal(await w.evalJS(`document.querySelector('#practice [data-lab-action=option][aria-pressed=true]').dataset.value`),rightChoice);
  await w.action('submit');
  assert.match(await w.evalJS(practiceText('.upper-correct')),/opposite sides/);
  await w.action('language','en');
  await w.action('level',1);
  assert.match(await w.evalJS(practiceText('> p')),/Find x in degrees/);
  assert.equal(await w.evalJS('document.querySelectorAll("#practice [data-parallel-measure]").length'),2);
  await w.input('[data-upper-answer]','62°');
  await w.action('submit');
  assert.match(await w.evalJS(practiceText('.upper-correct')),/x = 62°/);
  await w.action('level',2);
  assert.match(await w.evalJS(practiceText('> p')),/Find y and x/);
  assert.equal(await w.evalJS('document.querySelectorAll("#practice [data-parallel-measure]").length'),3);
  await w.action('hint');
  assert.doesNotMatch(await w.evalJS(practiceText('.lab-caption')),/62°/);
  await w.input('[data-upper-answer]','62');
  await w.action('submit');
  assert.match(await w.evalJS(practiceText('.upper-incorrect')),/order of your entries/);
  await w.action('new');
  await w.input('[data-upper-answer]','62°，62°');
  await w.action('submit');
  assert.match(await w.evalJS(practiceText('.upper-correct')),/y = 180° − 118° = 62°/);
}
async function verifyCompactAngles(w,touch){
  const precise=(key,value)=>w.input('[type=number][data-lab-control='+key+']',String(value));
  await w.action('lock');
  await w.action('directions');
  await precise('transversal',91);
  await precise('base',10);
  await precise('tilt',-15);
  await w.drag(selector('upper'),[0,40],touch);
  await w.drag(selector('lower'),[0,-40],touch);
  await w.action('preset','interior');
  await w.action('show');
  await w.action('labels');
  await thisView(w,[2,2,6,0,1]);
  const angles=await w.evalJS(`[...document.querySelectorAll('#lab-model [data-parallel-measure] text,#lab-model [data-parallel-label] text')].map(el=>{
    const {x,y,width,height}=el.getBBox();return [x,y,x+width,y+height,el.textContent];
  })`);
  for(let i=0;i<angles.length;i++)for(let j=i+1;j<angles.length;j++){
    const [l,t,r,b,a]=angles[i], [il,it,ir,ib,a2]=angles[j];
    assert.ok(r<=il||ir<=l||b<=it||ib<=t,`${a} overlaps ${a2}`);
  }
}
async function viewport(w,width,height,touch){
  await w.size(width,height,touch);
  await w.navigate(chapter+'11.2-parallel-lines/');
  await w.action('language','zh');
  await thisView(w,[0,0,0,2,0]);
  assert.equal(await w.evalJS('document.querySelector("#lab-model [data-lab-control]")===null'),true);
  if(width===1440)await w.snap('11-2-01-initial');
  await w.action('preset','corresponding');
  await thisView(w,[2,0,0,2,0]);
  const first=await w.evalJS(domains);
  if(width===1440)await w.snap('11-2-02-corresponding');
  await w.action('show');
  await thisView(w,[2,2,0,2,1]);
  assert.deepEqual(await w.evalJS(measures),['61°','61°']);
  if(width===1440)await w.snap('11-2-03-reveal');
  await w.action('next-pair');
  const second=await w.evalJS(domains);
  assert.notDeepEqual(second,first);
  await thisView(w,[2,2,0,2,1]);
  if(width===1440)await w.snap('11-2-04-next-pair');
  const pairs=new Set([first.join(),second.join()]);
  for(let i=0;i<2;i++){
    await w.action('next-pair');
    pairs.add((await w.evalJS(domains)).join());
  }
  assert.equal(pairs.size,4);
  const selected=await w.evalJS(domains);
  await w.evalJS('scrollTo(0,0)');
  await physicalPick(w,'U0');
  assert.deepEqual(await w.evalJS(domains),first);
  assert.notDeepEqual(await w.evalJS(domains),selected);
  const beforeLine=await w.evalJS(geometry);
  await w.action('lock');
  assert.equal(await w.evalJS(geometry),beforeLine);
  await thisView(w,[2,2,0,2,1]);
  await w.drag(selector('tilt'),[0,-28],touch);
  await thisView(w,[2,2,0,0,1]);
  const skew=await w.evalJS(measures);
  assert.notEqual(skew[0],skew[1]);
  assert.match(await w.evalJS('document.querySelector("[data-parallel-conclusion]").textContent'),/≠.*不平行/);
  if(width>=1024){
    await w.evalJS('scrollTo(0,0)');
    await w.snap(width===1440?'11-2-05-unlocked':'11-2-ipad-landscape');
  }
  await w.action('preset','alternate');
  await thisView(w,[2,0,0,0,0]);
  const alt=await w.evalJS(domains);
  await w.action('next-pair');
  assert.notDeepEqual(await w.evalJS(domains),alt);
  await w.action('next-pair');
  assert.deepEqual(await w.evalJS(domains),alt);
  await w.action('preset','interior');
  const interior=await w.evalJS(domains);
  await w.action('next-pair');
  assert.notDeepEqual(await w.evalJS(domains),interior);
  await w.action('next-pair');
  assert.deepEqual(await w.evalJS(domains),interior);
  await w.action('show');
  assert.doesNotMatch(await w.evalJS('document.querySelector("[data-parallel-conclusion]").textContent'),/180°/);
  await w.action('preset','opposite');
  await thisView(w,[2,0,0,0,0]);
  const opposites=new Set();
  for(let i=0;i<4;i++){
    const pair=await w.evalJS(domains);
    assert.equal(pair[0][0],pair[1][0]);
    opposites.add(pair.join());
    await w.action('next-pair');
  }
  assert.equal(opposites.size,4);
  await w.action('show');
  const opposite=await w.evalJS(measures);
  assert.equal(opposite[0],opposite[1]);
  await w.action('labels');
  await thisView(w,[2,2,6,0,1]);
  await w.action('show');
  await thisView(w,[2,0,8,0,0]);
  const beforeDrag=await w.evalJS('document.querySelector("[data-lab-point=transversal]").dataset.x');
  const practice=await w.evalJS('document.querySelector("#practice").textContent');
  await w.drag(selector('transversal'),[20,22],touch);
  const afterDrag=await w.evalJS('document.querySelector("[data-lab-point=transversal]").dataset.x');
  assert.notEqual(beforeDrag,afterDrag);
  await thisView(w,[2,0,8,0,0]);
  await w.action('undo');
  assert.equal(await w.evalJS('document.querySelector("[data-lab-point=transversal]").dataset.x'),beforeDrag);
  await w.action('redo');
  assert.equal(await w.evalJS('document.querySelector("[data-lab-point=transversal]").dataset.x'),afterDrag);
  await w.action('language','en');
  await thisView(w,[2,0,8,0,0]);
  assert.notEqual(await w.evalJS('document.querySelector("#practice").textContent'),practice);
  await w.action('show');
  const updated=await w.evalJS(measures);
  assert.equal(updated[0].split(' ')[1],updated[1].split(' ')[1]);
  await w.drag(selector('transversal'),[-22,-16],touch);
  const live=await w.evalJS(measures);
  assert.notDeepEqual(live,updated);
  assert.equal(live[0].split(' ')[1],live[1].split(' ')[1]);
  await w.action('practice-open');
  await w.action('level',1);
  const prompt=await w.evalJS('document.querySelector("#practice > p").textContent');
  await w.input('[data-upper-answer]','99');
  await w.action('teacher');
  assert.equal(await w.evalJS('document.querySelector("#practice")===null'),true);
  await w.action('language','bi');
  await thisView(w,[2,2,6,0,1]);
  assert.deepEqual(await w.evalJS(measures),live);
  await w.action('teacher');
  await w.action('language','en');
  assert.equal(await w.evalJS('document.querySelector("#practice > p").textContent'),prompt);
  assert.equal(await w.evalJS('document.querySelector("[data-upper-answer]").value'),'99');
  await w.action('preset','opposite');
  await thisView(w,[0,0,8,0,0]);
  await w.action('reset');
  await thisView(w,[0,0,0,2,0]);
  assert.equal(await w.evalJS('document.querySelector("#lab-model [aria-pressed=true][data-lab-action=preset]")===null'),true);
  await verifyPractice(w);
  await verifyCompactAngles(w,touch);
  console.log('11.2:',width,'px — clean opening, each pair, direct selection, live/skewed values, history, reset');
}
async function main(){
  const w=await browser();
  try{
    for(const [width,height,touch] of [[1440,970,false],[1024,768,true],[768,1024,true],[390,844,true]]){
      await viewport(w,width,height,touch);
    }
    assert.deepEqual(w.errors,[]);
  }finally{await w.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
