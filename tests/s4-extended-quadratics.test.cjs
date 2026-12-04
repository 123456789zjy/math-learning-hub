const test=require('node:test'),assert=require('node:assert/strict');
for(const dep of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s4-parabola-graphs'])require('../assets/'+dep);
const F=require('../assets/s4-extended-quadratics');
test('complete square and real/complex root residual',()=>{
 for(const a of [-4,-2,1,3])for(let b=-8;b<=8;b++)for(let c=-6;c<=6;c++){const {h,k}=F.squareData({a,b,c});
 for(const x of [-2,0,3.5])assert.ok(Math.abs(a*x*x+b*x+c-(a*(x-h)**2+k))<1e-10);
 for(const [re,im] of F.roots({a,h,k})){assert.ok(Math.abs(a*(re*re-im*im)+b*re+c)<1e-10);assert.ok(Math.abs((2*a*re+b)*im)<1e-10);}
 }});
test('compare integer optimisation with all admissible dimensions',()=>{
 for(let L=8;L<=34;L++)for(let cap=1;cap<16;cap++){const s=F.optimum({L,cap,integer:1}),vs=[];for(let x=1;x<=cap&&2*x<L;x++)vs.push(x*(L-2*x));assert.equal(s.best,Math.max(...vs));assert.equal(s.xs.length,vs.filter(x=>x===s.best).length);}
});
test('complex division independently recomposes, powers cycle, zero divisor excluded',()=>{
 for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)for(let c=-3;c<=3;c++)for(let d=-3;d<=3;d++){const z=F.calculate([a,b],[c,d],'divide');if(c===0&&d===0){assert.equal(z,null);continue;}assert.ok(Math.abs(z[0]*c-z[1]*d-a)<1e-10);assert.ok(Math.abs(z[0]*d+z[1]*c-b)<1e-10);}
 for(let i=0;i<20;i++)assert.deepEqual(F.power(i),F.power(i+4));
});
test('1500 deterministic generated exercises',()=>{
 let seed=8834;const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
 for(let n=1;n<=5;n++)for(let l=0;l<3;l++)for(let i=0;i<100;i++){const q=F.practice(n,r,l);assert.ok(q.grade(q.answer.map(String)));assert.ok(!q.grade(q.answer.map(x=>String(x+1))));}
});
