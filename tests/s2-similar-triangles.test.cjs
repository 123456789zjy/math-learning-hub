const assert=require('node:assert/strict');
const test=require('node:test');
require('../assets/shared/math-renderer');
const G=require('../assets/s1-planar-geometry');
const chapter=require('../assets/s2-similar-triangles');
const grader=require('../assets/shared/review-mock');
const sides=p=>p.map(([x,y],i)=>Math.hypot(x-p[(i+1)%p.length][0],y-p[(i+1)%p.length][1]));
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} versus ${b}`);
test('rotations, reflections and scale preserve corresponding shape and perimeter',()=>{
  const p=[[-2,-1],[2,-1],[1,2.5]],a=sides(p);
  for(const k of [.5,.75,1,1.25,1.5,1.75])for(let angle=-180;angle<=180;angle+=7)for(const flip of [false,true]){
    const q=chapter.models.copy(p,k,angle,flip);
    sides(q).forEach((len,i)=>near(len,k*a[i]));
    near(chapter.models.perimeter(q),k*a.reduce((x,y)=>x+y));
    near(G.inner(p,1).span,G.inner(q,1).span);
  }
});
test('independent side ratios identify exactly the matched hinge/third side',()=>{
  const m=chapter.sections[1].modules[0];
  for(const mode of ['aaa','sss','sas'])for(const third of [1.7,3.6,4.999,5,5.001,6.6])for(const hinge of [20,89,90,91,145]){
    const {a,b,similar}=chapter.models.conditionModel({...m.initial(),mode,third,hinge});
    const ratio=sides(b).map((x,i)=>x/sides(a)[i]);
    assert.equal(similar,Math.max(...ratio)-Math.min(...ratio)<1e-8);
    assert.equal(similar,mode==='aaa'||(mode==='sss'?third===5:hinge===90));
  }
});
test('generated questions have unique choices and computable answers at all three levels',()=>{
  let seed=20;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(const [i,section] of chapter.sections.entries())for(let level=0;level<3;level++)for(let sample=0;sample<200;sample++){
    const q=section.generate(random,level),{k,n,m,rule,fraction}=q.data;
    let expected;
    if(i===0) expected=level===0?q.prompt[1].match(/∼ △([A-F]{3})/)[1]['ABC'.indexOf(q.prompt[1].match(/to ([ABC])\?/)[1])]:level===1?3*n*k:fraction===undefined?3*n:4*n*(1-fraction);
    if(q.data.nestedWhole){const [ad,db,bc]=Array.from(q.prompt[1].matchAll(/= ([.0-9]+) cm/g),m=>Number(m[1]));expected=bc*ad/(ad+db);}
    if(i===1) expected={aaa:'AAA',sss:'Three sides proportional',sas:'Two sides proportional and included angle equal',two:'Insufficient evidence'}[rule];
    if(q.data.ordered){const given=q.prompt[1];expected=given[1]+given[0]+given.split(' = ')[1][0];}
    if(i===2) expected=level===0?(m+n)*k:level===1?(4*n+2*m)*k:n;
    assert.equal(q.answer,expected);
    if(q.options)assert.equal(new Set(q.options.map(JSON.stringify)).size,q.options.length);
    assert.equal(grader.grade({source:'upper',q},String(expected)),true);
    assert.equal(grader.grade({source:'upper',q},'invalid'),false);
  }
});
