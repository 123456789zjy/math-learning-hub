const assert = require('node:assert/strict');
const { browser } = require('./browser-s1-upper.cjs');

const path = '/labs/s1/chapter-12/12.2-congruence-conditions/';
const root = '#lab-model ', pane = side => root + `[data-construction-pane="${side}"]`;
const handle = key => root + `[data-lab-point="${key}"]`;
const sel = key => root + `[data-lab-control="${key}"]`;
const number = key => sel(key) + '[type="number"]';
const length = (a, b) => Math.hypot(b[0]-a[0],b[1]-a[1]);
const edges = p => p.map((a,i)=>length(a,p[(i+1)%p.length])).sort((a,b)=>a-b);
const at = (p,r,degrees) => p.map((x,i)=>x + r * (i ? Math.sin(degrees*Math.PI/180) : Math.cos(degrees*Math.PI/180)));
const delta = (a,b) => b.map((x,i)=>x-a[i]);
const midpoint = (a,b) => a.map((x,i)=>(x+b[i])/2);
const near = (a,b) => assert.ok(Math.abs(a-b)<.003,`expected ${b}, got ${a}`);

async function run(width, height, touch) {
 const w = await browser();
 const evalNode = (s,get) => w.evalJS(`(() => {const node=document.querySelector(${JSON.stringify(s)});return ${get};})()`);
 const count = s => w.evalJS(`document.querySelectorAll(${JSON.stringify(s)}).length`);
 const scroll = s => evalNode(s,'node?.scrollIntoView({block:"center",behavior:"instant"})');
 const snap = async (s,n) => {if (process.env.MATH_HUB_SCREENSHOTS) {await scroll(s);await w.snap(n);}};
 const phase = side => evalNode(pane(side),'node?.dataset.constructionPhase');
 const poly = side => evalNode(pane(side)+' [data-constructed-triangle]','node?.getAttribute("data-points-world").split(" ").map(p=>p.split(",").map(Number))');
 const numberVal = key => evalNode(number(key),'Number(node.value)');
 const choose = kind => w.input(sel('construction'),kind);
 const getPoint = key => evalNode(handle(key),'[(Number(node.dataset.x)-180)/29, (147-Number(node.dataset.y))/29]');
 const dragTo = async (key, target, frame=[180,147,29]) => {
   const s = handle(key);
   const [x,y] = await evalNode(s,`(() => {
     const [cx,cy,sc]=${JSON.stringify(frame)}, p=${JSON.stringify(target)}, mt = node.ownerSVGElement.getScreenCTM();
     const dx = cx+sc*p[0]-Number(node.dataset.x),dy=cy-sc*p[1]-Number(node.dataset.y);
     return [mt.a*dx+mt.c*dy,mt.b*dx+mt.d*dy];
   })()`);
   await w.drag(s,[x,y],touch);
 };
 const expectedPhase = async (side,p) => {
   const kind = await evalNode(root + '[data-construction-kind]', 'node.dataset.constructionKind');
   assert.equal(await phase(side),p,`${width}px · ${kind} · ${side}`);
 };
 const overview = () => evalNode(root+'[data-construction-overlay]','node?.dataset.constructionOverlay');
 const solution = async () => Boolean(await count(root+'[data-lab-result]'));
 const extent = key => evalNode(pane(key)+' svg','node.getScreenCTM().a');
 const noOverflow = async () => assert.ok(await w.evalJS('document.documentElement.scrollWidth <= innerWidth+1'));
 const putBar = async (side,i,a,b) => {
   const start = side+':bar:'+i+':0',end = side+':bar:'+i+':1',middle = side+':bar:'+i+':move';
   const [p,q] = [await getPoint(start),await getPoint(end)];
   const direction=delta(a,b);
   const wantEnd=p.map((x,i)=>x+direction[i]),wantStart=q.map((x,i)=>x-direction[i]);
   const safe=([x,y])=>x>=-5.6&&x<=5.6&&y>=-4.35&&y<=4.65;
   if(safe(wantEnd)) await dragTo(end,wantEnd);
   else if(safe(wantStart))await dragTo(start,wantStart);
   else throw Error('No safe endpoint swing: '+JSON.stringify({p,q,wantEnd,wantStart}));
   near(length(await getPoint(start),await getPoint(end)),length(a,b));
   await dragTo(middle,midpoint(a,b));
   near(length(await getPoint(start),await getPoint(end)),length(a,b));
 };
 try {
   await w.size(width,height,touch);
   await w.navigate(path,'Boolean(document.querySelector("[data-construction-pane]"))');
   await w.action('language','bi');
   const cases=[];
   for(const side of ['left','right']) {
     await expectedPhase(side,'building');
     assert.equal(await count(pane(side)+' [data-construction-bar]'),3);
     assert.equal(await count(pane(side)+' [data-constructed-triangle]'),0);
     const mirror=side==='left'?1:-1;
     const A=[-2,-1.2*mirror],B=[2,-1.2*mirror],C=[-1,2.154101966*mirror];
     for(const [i,a,b] of [[0,A,B],[1,A,C],[2,B,C]])await putBar(side,i,a,b);
     await expectedPhase(side,'complete');
     const e=edges(await poly(side));
     e.forEach((v,i)=>near(v,[3.5,4,4.5][i]));
     cases.push(['SSS',side,e]);
   }
   assert(Math.abs(await extent('left')-await extent('right'))<.001);
   await w.action('compare','toggle');
   assert.equal(await overview(),'free');
   await dragTo('compare:move',[-3,-1.15],[320,153,30]);
   await w.action('align-compare');
   assert.equal(await overview(),'aligned');
   await w.action('reflect-compare','toggle');
   assert.equal(await overview(),'coincident');
   assert.equal(await solution(),false);
   await w.action('reveal','construction-result');
   assert.equal(await solution(),true);
   await snap(root+'[data-construction-overlay]','12-2-A-sss-overlap-'+width);
   await w.input(sel('preset'),'2');
   await w.action('show-gap','left');
   assert.equal(await evalNode(pane('left')+' [data-sss-gap]','Number(node.dataset.sssGap)'),1);
   await expectedPhase('left','building');
   await snap(pane('left')+' svg','12-2-A-sss-gap-'+width);

   for(const [kind,a,b] of [['SAS',65,null],['ASA',45,60],['AAS',48,64]]) {
    await choose(kind);
    for(const side of ['left','right']) {
     await expectedPhase(side,'building');
     assert.equal(await count(pane(side)+' [data-constructed-triangle]'),0);
     const mirror=side==='left'?1:-1;
     const A=[-2,-1.45*mirror],B=[2,-1.45*mirror];
     await dragTo(side+':angle-a',at(A,2.6,a*mirror));
     assert(Math.abs(await numberVal(side+':angle-a')-a)<=2);
     if(kind==='ASA')await dragTo(side+':angle-b',at(B,2.6,(180-b)*mirror));
     if(kind==='AAS') {
       const actual=await numberVal(side+':angle-a');
       await dragTo(side+':angle-b',at(at(A,2.35,mirror*actual),2.4,mirror*(180+actual+b)));
     }
     if(b!==null)assert(Math.abs(await numberVal(side+':angle-b')-b)<=2);
     await w.action('lock',side);
     await expectedPhase(side,'locked');
     assert.equal(await count(pane(side)+' [data-constructed-triangle]'),0);
     await w.action('join',side);
     await expectedPhase(side,'complete');
    }
    assert.equal(await solution(),false);
    const checklist={SAS:'B',ASA:'C',AAS:'D'};
    const ea=edges(await poly('left')),eb=edges(await poly('right'));
    ea.forEach((v,i)=>near(v,eb[i]));
    cases.push([kind,ea,eb]);
    await snap(pane('left')+' svg','12-2-'+checklist[kind]+'-'+kind+'-complete-'+width);
   }
   await choose('ASA');
   await w.input(sel('preset'),'2');
   await w.input(number('left:angle-a'),'105');
   await w.input(number('left:angle-b'),'75');
   await w.action('lock','left');
   await expectedPhase('left','building');
   assert.match(await evalNode(pane('left'),'node.textContent'),/less than 180°/);
   await snap(pane('left')+' svg','12-2-C-invalid-rays-'+width);

   await choose('RHS');
   for(const side of ['left','right']){
     await expectedPhase(side,'building');
     await dragTo(side+':compass',[-1.75,(side==='left'?1:-1)*(-1.45+Math.sqrt(18))]);
     await expectedPhase(side,'complete');
     const p=await poly(side);
     near(length(p[0],p[1]),3.5);near(length(p[1],p[2]),5.5);
     near((p[1][0]-p[0][0])*(p[2][0]-p[0][0])+(p[1][1]-p[0][1])*(p[2][1]-p[0][1]),0);
   }
   await snap(pane('left')+' svg','12-2-E-rhs-intersection-'+width);
   await w.input(number('hypotenuse'),'3');
   await expectedPhase('left','building');
   assert.match(await evalNode(pane('left'),'node.textContent'),/cannot reach/);
   await snap(pane('left')+' svg','12-2-E-rhs-cannot-reach-'+width);

   await choose('AAA');
   const before=edges(await poly('right'));
   await dragTo('right:size',[2.65,1.45]);
   const later=edges(await poly('right'));
   assert(later[0]>before[0]);
   later.forEach((v,i)=>near(v/before[i],later[0]/before[0]));
   await w.action('compare','toggle');
   await w.action('align-compare');
   await w.action('reflect-compare','toggle');
   assert.equal(await overview(),'aligned');
   await w.action('reveal','construction-result');
   assert(await solution());
   await snap(root+'[data-construction-overlay]','12-2-F-aaa-not-congruent-'+width);
   await noOverflow();
   console.log(JSON.stringify({width,touch,cases}));
  assert.deepEqual(w.errors,[]);
 } finally { await w.close(); }
}
(async () => {
  for (const viewport of [[390,844,true], [768,1024,true], [1024,768,true], [1440,900,false]]) {
    await run(...viewport);
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
