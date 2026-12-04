const test=require('node:test'), assert=require('node:assert/strict');
for(const k of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+k);
const {label,solution,panel,exactEnd,practice}=require('../assets/s5-algebraic-inequalities');
const contains=(regions,x)=>regions.some(({lo,hi,lc,rc})=>(x>lo||x===lo&&lc)&&(x<hi||x===hi&&rc));
const cmp=(v,op)=>op==='>'?v>0:op==='<'?v<0:op==='≥'?v>=0:v<=0;
let seed=915;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
test('factor intervals agree with independently expanded polynomial, including repeated roots',()=>{
 for(const a of [-2,1,3])for(let p=-4;p<=4;p++)for(let q=-4;q<=4;q++)for(const op of ['>','≥','<','≤']){
  const sol=solution({a,p,q,op,mode:'factor'});for(let x=-6;x<=6;x+=.5)assert.equal(contains(sol,x),cmp(a*x*x-a*(p+q)*x+a*p*q,op));}
 assert.equal(label(solution({a:1,p:0,q:1,mode:'square',op:'>'})),'ℝ');
});
test('border cutoffs and independently calculated physical intersections',()=>{
 const t={L:18,W:10,A:72,op:'≥'},m=panel(t);assert.equal(exactEnd(t,m.low),'7 − √22');assert.ok(contains(m.overlap,m.low));assert.ok(!contains(m.overlap,m.low+.00001));
 for(let i=0;i<700;i++){const L=8+Math.floor(rng()*13),W=5+Math.floor(rng()*8),A=1+Math.floor(rng()*150),op=['>','≥','<','≤'][i%4],p=panel({L,W,A,op});
 for(let x=-1;x<=15;x+=.25)assert.equal(contains(p.overlap,x),x>=0&&L>2*x&&W>2*x&&cmp(L*W-2*(L+W)*x+4*x*x-A,op));}
});
test('120 examples per family grade, including intervals',()=>{
 for(const sec of [1,2])for(const level of [0,1,2])for(const variant of [0,1])for(let i=0;i<120;i++){
  const q=practice(sec,rng,level,variant);assert.ok(q.grade(q.answer),q.prompt[1]);assert.ok(!q.grade(q.answer.map(()=>'')));assert.ok(!q.grade(q.answer.map(()=>'?')));}
});
