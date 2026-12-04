const test=require('node:test'),assert=require('node:assert/strict');
for(const dep of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+dep);
const F=require('../assets/s6-arithmetic-sequences');
test('finite recurrence, signed sum, opposite pairs and scaling',()=>{
 for(let a=-8;a<=8;a++)for(let d=-4;d<=4;d+=.5){const s={a,d};let x=a,total=0;
 for(let n=1;n<=12;n++){assert.equal(F.term(s,n),x);total+=x;assert.equal(F.sum(s,n),total);
 for(let i=1;i<=n;i++)assert.equal(F.term(s,i)+F.term(s,n+1-i),a+x);
 x+=d;}}
});
test('900 reproducible generated tasks',()=>{let seed=428;const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
 for(let n=1;n<4;n++)for(let l=0;l<3;l++)for(let i=0;i<100;i++){const q=F.practice(n,r,l);assert.ok(q.grade(q.answer.map(String)));assert.ok(!q.grade(q.answer.map(v=>String(v+1))));}
});
