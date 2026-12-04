const test=require('node:test'),assert=require('node:assert/strict');
for(const asset of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+asset);
const lab=require('../assets/s6-linear-programming');
test('integer decision plans match exhaustive independently scored lattice; continuous triangle bound',()=>{
 for(let a=1;a<=4;a++)for(let b=1;b<=4;b++)for(let c=1;c<=12;c++)for(let p=1;p<=4;p++)for(let q=1;q<=4;q++){
 const s={...lab.initial(4),a,b,c,p,q},profits=[];
 for(let i=0;i<=c;i++)for(let j=0;j<=c;j++)if(i+j<=s.stock&&a*i+b*j<=c)profits.push(i*p+j*q);
 assert.equal(lab.opt(s,4,true).best,Math.max(...profits));assert.ok(Math.abs(lab.opt(s,3,false).best-c*Math.max(p/a,q/b))<1e-8);
 }
});
test('all generated majors accept the solution and reject garbage',()=>{
 let seed=1204;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let n=1;n<=4;n++)for(let l=0;l<=2;l++)for(let i=0;i<105;i++){
 const item=lab.practice(n,rng,l);assert.ok(item.grade(item.answer.map(String)));assert.ok(!item.grade(item.answer.map(()=>'?')));
 }
});
