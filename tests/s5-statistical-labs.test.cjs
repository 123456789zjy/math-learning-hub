const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s3-statistics-data'])require('../assets/'+k);
const F=require('../assets/s5-statistical-labs');
const rng=()=>{let seed=816;return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);};
test('quartile conventions and independently computed transformed moments',()=>{
 assert.deepEqual(F.stats([1,2,3,4,5,6,7,8,9]).summary,[1,2.5,5,7.5,9]);
 const r=rng();
 for(let i=0;i<1000;i++){const xs=Array.from({length:6+i%5},()=>Math.floor(r()*21)),a=i%7-3,b=i%5,z=F.stats(xs),y=F.stats(xs.map(x=>a*x+b));
 assert.ok(Math.abs(y.variance-a*a*(xs.reduce((v,x)=>v+x*x,0)/xs.length-z.mean**2))<1e-9);
 assert.equal(y.iqr,Math.abs(a)*z.iqr);assert.equal(y.range,Math.abs(a)*z.range);}
});
test('sampling without replacement, proportional allocation and complete frames',()=>{
 const r=rng();for(const method of ['random','system','strata'])for(const frame of ['A','B','all'])for(let n=5;n<=100;n+=5){
 const s=F.draw(n,method,frame,r);assert.equal(new Set(s.map(p=>p.id)).size,s.length);assert.ok(s.every(p=>frame==='all'||p.group===frame));assert.equal(s.length,Math.min(n,frame==='A'?30:frame==='B'?70:100));
 if(method==='strata'&&frame==='all')assert.equal(s.filter(p=>p.group==='A').length,Math.round(n*.3));}
 assert.equal(F.population.filter(p=>p.yes).length,38);
});
test('2400 original generated tasks, diagnostic and open-construction grading',()=>{
 const r=rng();for(const [c,count] of [[18,4],[19,2],[20,2]])for(let s=1;s<=count;s++)for(let l=0;l<3;l++)for(let i=0;i<100;i++){const q=F.exercise(c,s,r,l);assert.ok(q.grade(q.answer.map(String)));assert.ok(!q.grade(q.answer.map(v=>String(v+1))));}
});
