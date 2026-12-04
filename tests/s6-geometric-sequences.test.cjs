const test=require('node:test'),assert=require('node:assert/strict');
for(const f of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+f);
const F=require('../assets/s6-geometric-sequences');
test('signed terms, finite sums and tails from independent successive multiplication',()=>{
 for(const a of [-8,-3,1,4,6])for(const r of F.ratios){const s={a,r};let x=a,total=0;
 for(let n=1;n<=24;n++){total+=x;assert.ok(Math.abs(F.term(s,n)-x)<1e-8);assert.ok(Math.abs(F.sum(s,n)-total)<1e-8);x*=r;
 if(Math.abs(r)<1)assert.ok(Math.abs((F.limit(s)-total)-x/(1-r))<1e-8);
 else assert.equal(F.limit(s),null);}}
 assert.equal(F.act(F.initial(),'r',0).r,.5);
});
test('1200 reproducible tasks accept correct and reject differing responses',()=>{
 let seed=844;const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
 for(let n=1;n<=4;n++)for(let l=0;l<3;l++)for(let i=0;i<100;i++){const q=F.practice(n,r,l);assert.ok(q.grade(q.answer.map(String)));assert.ok(!q.grade(q.answer.map(x=>String(x+1))));}
});
