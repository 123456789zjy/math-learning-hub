const test=require('node:test'),assert=require('node:assert/strict');
const G=require('../assets/s1-planar-geometry');require('../assets/shared/math-renderer');
const {coords,proof,midpoint,midpointGeometry,interceptPoints,rails,proofTask,midpointTask}=require('../assets/s3-midpoint-proofs');
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function add(s,claim,why){return proof.act({...s,statement:claim,reason:why},'prove');}

test('both routes prove the targets, invalid premise withdraws the steps that use it',()=>{
  const s=proof.initial();
  for(const route of [
    [['parallel','collinear'],['rest','subtract'],['quad','pair'],['goal','property'],['side','property']],
    [['triangle','sas'],['side','corr'],['rest','subtract'],['quad','both'],['goal','property']]]){
    const done=route.reduce((s,[k,v])=>add(s,k,v),s);
    assert.deepEqual(done.facts.map(f=>f[0]),route.map(f=>f[0]));
    assert.ok(proof.act(done,'linked').facts.every(([f])=>f==='parallel'));
  }
  assert.equal(add(s,'goal','property').facts.length,0);
  let released=proof.act(s,'linked');
  assert.equal(add(released,'triangle','sas').facts.length,0);
  released=proof.act(released,'f',75);
  const p=coords(released);
  assert.equal(dist(p.D,p.E),4);assert.equal(dist(p.B,p.F),Math.sqrt(32));
  for(let skew=-1;skew<=4;skew+=.25)for(let t=.1;t<=.901;t+=.05){
    const p=coords({...s,skew,t,f:t});
    assert.ok(Math.abs(dist(p.D,p.E)-dist(p.B,p.F))<1e-10);
    assert.ok(Math.abs(G.cross(G.sub(p.D,p.E),G.sub(p.B,p.F)))<1e-10);
  }
});
test('triangle midpoint and three-parallel constructions preserve exactly their constraints',()=>{
  for(let m=.05;m<.96;m+=.05)for(let n=.05;n<.96;n+=.05){
    for(const locked of [true,false]){
      const p=midpointGeometry({apex:4,m,n,parallel:locked});
      const horizontal=Math.abs(p.M[1]-p.N[1])<1e-10;
      assert.equal(horizontal,locked||Math.abs(m-n)<1e-10);
      if(horizontal)assert.ok(Math.abs(dist(p.M,p.N)-10*m)<1e-10);
    }
  }
  for(const height of [.5,2,3,4,5.5])for(const left of [-.75,0,1])for(const right of [.5,2,4]){
    const p=interceptPoints({left,right,height});
    assert.ok(Math.abs(dist(p.A,p.B)/dist(p.B,p.C)-dist(p.D,p.E)/dist(p.E,p.F))<1e-9);
    assert.equal(Math.abs(dist(p.D,p.E)-dist(p.E,p.F))<1e-9,height===3);
  }
  const s=midpoint.act(midpoint.initial(),'parallel');
  assert.deepEqual(midpoint.act(s,'n',40),s);
  assert.equal(rails.act(rails.initial(),'height',3).height,3);
});
test('twelve generated construction and proof families have diagrams and admissible solutions',()=>{
  let seed=73; const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const kinds=[[proofTask,['subtract','recover','same-pair','triangles','transfer','release']],[midpointTask,['half','double','unknown','rails','thirds','four-midpoints']]];
  for(const [task,types] of kinds)for(const kind of types)for(let i=0;i<150;i++){
    const q=task(random,2,kind);
    assert.ok(q.grade(q.answer));assert.ok(!q.grade(q.answer.map(()=>'')));
    const svg=q.figure({svg:s=>s});
    assert.match(svg,/<polygon/);assert.ok(!/NaN|undefined/.test(svg));
    if(kind==='four-midpoints')assert.ok(q.grade(['DB','YX','ZW']));
  }
});
test('transfer proof requires both conclusions and supports either sound justification',()=>{
  let seed=2101;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let i=0;i<150;i++){
    const q=proofTask(rng,2,'transfer');
    const submit=ids=>q.grade([ids.map(id=>q.proofCards.find(card=>card.id===id).code).join(' ')]);
    assert.ok(submit(['parallel','quad','direction','equal']));
    assert.ok(submit(['parallel','angles','sas','correspond','alt']));
    for(const path of [['parallel','quad','equal'],['parallel','quad','direction'],['quad','parallel','equal','direction'],['unsupported'],['parallel','angles','sas','correspond']])assert.equal(submit(path),false);
    const rails=midpointTask(rng,1,'rails');
    const [de,ef,why]=rails.answer;
    assert.equal(rails.grade([de,ef]),false);
    for(const [option] of rails.fieldChoices[2])assert.equal(rails.grade([de,ef,option]),option===why);
  }
});
