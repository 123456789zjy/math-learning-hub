const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+k);
const T=globalThis.S4LineTools,A=require('../assets/s4-poly'),{long,algebra,remainder,factor,constraints,practice}=require('../assets/s4-poly-labs');
let seed=632;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const ui={t:(z,e)=>e,escape:s=>s,math:s=>s,svg:s=>s,button:()=>'',visible:()=>true,select:()=>'',reveal:()=>''};
test('bounded polynomial parser accepts exact equivalent products and rejects malformed input',()=>{
 for(const s of ['(x-1)(x+2)','x²+x-2','−2 + x + x^2'])assert.deepEqual(A.parse(s),['-2','1','1']);
 for(const s of ['1/0','x^−1','x/(x+1)','x^^2','2 3x','Object()','x^9*x^9',''])assert.equal(A.parse(s),null,s);
 assert.deepEqual(A.parse('3/2x²−x/3'),['0','-1/3','3/2']);assert.equal(A.degree(['0','0']),-1);
});
test('1200 exact polynomial divisions recompose by independent coefficient convolution',()=>{
 const n=()=>Math.floor(rng()*9)-4;
 for(let i=0;i<1200;i++){
   const f=Array.from({length:1+Math.floor(rng()*5)},n),d=Array.from({length:1+Math.floor(rng()*4)},n);
   if(d.every(x=>!x)){assert.equal(A.divide(f,d),null);continue;}
   const {Q,R,steps}=A.divide(f,d);
   const qs=Q.map(T.val),rs=R.map(T.val),coeff=Array(Math.max(d.length+qs.length-1,rs.length)).fill(0);
   for(let j=0;j<d.length;j++)for(let k=0;k<qs.length;k++)coeff[j+k]+=d[j]*qs[k];
   rs.forEach((v,j)=>coeff[j]+=v);
   for(let j=0;j<Math.max(coeff.length,f.length);j++)assert.ok(Math.abs((coeff[j]||0)-(f[j]||0))<1e-8);
   assert.ok(A.degree(R)<A.degree(d));for(const step of steps)assert.ok(A.degree(step.R)>A.degree(step.next));
 }
});
test('5.1 requires the right signed step and maintains columns independently for divisor and dividend',()=>{
 let s=long.initial();s=long.act(s,'drop','cardF3|colD3');assert.equal(s.msg,'column');
 s=long.act(s,'drop','cardF3|colF3');assert.deepEqual(s.placed,['F3']);
 for(const input of ['x²','x/2','-1/4']){s=long.act(s,'proposed',input);s=long.act(s,'advance');}
 assert.equal(s.i,3);assert.match(long.render(s,ui),/19/);s=long.act(s,'D','0');assert.equal(s.msg,'zero');
});
test('canonical degree, invariant remainders, repeated factors and constraint rank',()=>{
 const mod=algebra(false);let s=mod.act(mod.initial(),'shift');assert.equal(s.Q,'x');assert.equal(s.R,'−x + 1');
 assert.match(mod.render(s,ui),/identity holds/);assert.match(mod.render(s,ui),/still at least/);
 s=remainder.act(remainder.initial(),'addQuotient');assert.equal(A.evaluate(A.parse(s.F),'1/2'),'19/4');
 let f=factor.act(factor.initial(),'c','-2');f=factor.act(f,'extract');f=factor.act(f,'extract');assert.deepEqual(f.work,['-1','2']);assert.equal(factor.act(f,'extract').msg,'factor');
 const z={...constraints.initial(),x:'1',y:'1'};assert.match(constraints.render(z,ui),/inconsistent/);assert.match(constraints.render({...z,r:z.s},ui),/infinitely many/);
});
test('all practice levels generate 150 valid seeded instances per branch including alternate equivalent forms',()=>{
 for(let n=1;n<=4;n++)for(let l=0;l<=2;l++)for(let v=0;v<2;v++)for(let i=0;i<150;i++){
   const p=practice(n,rng,l,v);assert.ok(p.grade(p.answer.map(String)),JSON.stringify(p.prompt));assert.ok(!p.grade(p.answer.map(()=>'')));
 }
});
