const test=require('node:test'),assert=require('node:assert/strict');
for(const f of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s6-area-ratios'])require('../assets/'+f);
const F=require('../assets/s6-applied-strands');
test('fits and exact intersection constraints',()=>{
 for(let m=-3;m<=3;m++)for(let c=-4;c<=4;c++){const [M,C]=F.fit([[-2,c-2*m],[0,c],[4,c+4*m]]);assert.ok(Math.abs(M-m)+Math.abs(C-c)<1e-10);}
 assert.equal(F.fit([[1,3],[1,7]]),null);
 assert.equal(F.meeting({m:2,c:0,b:2,d:1}),'parallel');assert.equal(F.meeting({m:2,c:0,b:2,d:0}),'same');
});
test('discounted payments and running loan balance independently agree',()=>{
 for(let P=100;P<=1000;P+=100)for(let i=0;i<=.1;i+=.005)for(let n=1;n<=12;n++){
 const pv=Array.from({length:n},(_,j)=>(1+i)**(-j-1)).reduce((a,b)=>a+b,0);
 assert.ok(Math.abs(F.repayment(P,i,n)-P/pv)<1e-8);assert.ok(Math.abs(F.balances(P,i,n).at(-1))<1e-8);}
});
test('600 original items and OHLC constraints',()=>{let seed=4800;const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
 let s={low:8,high:24,open:13,close:18};for(let n=2;n<=3;n++)for(let l=0;l<3;l++)for(let i=0;i<100;i++){
 const q=F.practice(n,r,l);assert.ok(q.grade(q.answer.map(String)));assert.ok(!q.grade(q.answer.map(v=>String(v+1))));
 s=F.dayAct(s,['low','high','open','close'][i%4],Math.floor(r()*35));assert.ok(s.low<=Math.min(s.open,s.close)&&s.high>=Math.max(s.open,s.close));}
});
