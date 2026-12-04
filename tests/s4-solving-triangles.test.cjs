const test=require('node:test'),assert=require('node:assert/strict');
for(const d of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s4-triangle-area'])require('../assets/'+d);
const F=require('../assets/s4-solving-triangles');const rad=d=>d*Math.PI/180;
test('SSS and Heron agree with circle-intersection height; impossible and degenerate',()=>{
 for(let a=1;a<=12;a++)for(let b=1;b<=12;b++)for(let c=1;c<=12;c++){
 const z=F.sss(a,b,c),A=F.heron(a,b,c),x=(b*b+c*c-a*a)/(2*c);
 if(z){assert.ok(Math.abs(A-c*Math.sqrt(b*b-x*x)/2)<1e-8);assert.ok(Math.abs(a/Math.sin(rad(z.A))-c/Math.sin(rad(z.C)))<1e-7);}
 else assert.ok(A===0||A===null);}
});
test('SSA tangent, two intersections and collapsed root; domains and inconsistent givens',()=>{
 for(const [a,n] of [[3,0],[4,1],[6,2],[8,1]])assert.equal(F.ssa(a,8,30).length,n);
 const x={a:5,b:5,c:6,A:30,B:60,C:90};assert.equal(F.solveKnown({...x,given:['A','B','C']}).kind,'insufficient');
 assert.equal(F.solveKnown({...x,given:['a','b','c','C']}).kind,'impossible');
 assert.equal(F.solveKnown({...x,given:['a','b','C']}).values.length,1);
});
test('all solutions include endpoint duplicates as distinct angles and exclude poles',()=>{
 assert.deepEqual(F.anglesFor('sin',0),[0,180,360]);assert.deepEqual(F.anglesFor('tan',0),[0,180,360]);assert.deepEqual(F.anglesFor('cos',2),[]);
 for(const fn of ['sin','cos','tan'])for(const r of [-2,-1,-.5,0,.5,1,2])for(const theta of F.anglesFor(fn,r))assert.ok(Math.abs(Math[fn](rad(theta))-r)<1e-8);
});
test('1500 reproducible original tasks',()=>{let seed=222;const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);for(let sec=2;sec<=6;sec++)for(let l=0;l<3;l++)for(let i=0;i<100;i++){const q=F.practice(sec,r,l);assert.ok(q.grade(q.answer.map(String)));assert.ok(!q.grade(q.answer.map(v=>String(v+1))));}});
