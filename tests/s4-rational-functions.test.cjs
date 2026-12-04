const test=require('node:test'),assert=require('node:assert/strict');
for(const asset of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s4-poly'])require('../assets/'+asset);
const L=require('../assets/s4-rational-functions'),P=global.S4Poly,T=global.S4LineTools;
test('all four operations preserve original domains independently of simplification',()=>{
 for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)for(let c=-2;c<=2;c++)for(let d=-2;d<=2;d++)for(const op of ['+','−','×','÷']){
 const m=L.rational({a,b,c,d,op});
 for(const x of [-3,-1,.5,2,4]){
 const v=(x-a)/(x-b),w=(x-c)/(x-d),original={'+':v+w,'−':v-w,'×':v*w,'÷':v/w}[op];
 assert.equal(m.domain.includes(x),x===b||x===d||op==='÷'&&x===c);
 if(!m.domain.includes(x))assert.ok(Math.abs(T.val(P.evaluate(m.num,x))/T.val(P.evaluate(m.den,x))-original)<1e-8);
 }
 }
});
test('generated factor inventories and rational function keys pass their mark schemes',()=>{
 let seed=4;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let n=1;n<=2;n++)for(let l=0;l<3;l++)for(let i=0;i<120;i++){
 const q=L.practice(n,rng,l);assert.ok(q.grade(q.answer.map(String)),q.answer.join(' '));assert.ok(!q.grade(q.answer.map(()=>'?')));}
});
