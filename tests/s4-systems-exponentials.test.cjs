const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+k);
const E=require('../assets/s4-equation-systems'),X=require('../assets/s4-exponential-functions');
let seed=779;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
test('intersections satisfy original system and match geometric circle distance classification',()=>{
 for(let m=-3;m<=3;m+=.25)for(let k=-6;k<=6;k+=.5)for(const kind of ['parabola','circle']){
  const c=-2,s=E.crossing({m,k,c,kind}),d=kind==='circle'?25*(1+m*m)-k*k:m*m+4*(k-c);assert.equal(s.length,d>0?2:d<0?0:1);
  for(const [x,y] of s){assert.ok(Math.abs(y-m*x-k)<1e-7);assert.ok(Math.abs(kind==='circle'?x*x+y*y-25:x*x+c-y)<1e-7);}
 }});
test('domain ledger and wire feasibility',()=>{for(let k=1;k<=6;k++)for(let j=-4;j<=8;j++)for(const kind of ['fraction','quartic','radical']){
 const m=E.reducible({k,j,kind});for(const x of m.valid)assert.ok(m.ok(x));for(const x of m.proposed)assert.equal(m.valid.includes(x),m.ok(x));}
 for(let L=16;L<=56;L++)for(let x=0;x<=L;x++){const [a,b]=E.wireAreas(L,x);assert.equal(4*(Math.sqrt(a)+Math.sqrt(b)),L);}});
test('powers respect reduced denominators, inverse and real domains',()=>{
 for(let a=-9;a<=9;a++)for(let m=-6;m<=6;m++)for(let d=1;d<=8;d++){const p=X.power(a,m,d);
  if(p.reason){assert.ok(a===0&&m<=0||a<0&&p.bottom%2===0);continue;}assert.ok(Math.abs(p.value**p.bottom-a**p.top)<1e-7*Math.max(1,Math.abs(a**p.top)));}
 assert.equal(X.power(-8,2,3).value,4);assert.equal(X.power(-8,-1,3).value,-.5);
});
test('120 seeded cases for every exposed family in both chapters',()=>{
 for(const [api,count] of [[E,4],[X,3]])for(let s=1;s<=count;s++)for(let l=0;l<3;l++)for(let v=0;v<2;v++)for(let i=0;i<120;i++){
 const q=api.practice(s,rng,l,v);assert.ok(q.grade(q.answer),q.prompt[1]);assert.ok(!q.grade(q.answer.map(()=>'')));assert.ok(!q.grade(q.answer.map(()=>'?')));}
});
