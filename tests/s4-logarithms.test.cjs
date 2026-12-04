const test=require('node:test'),assert=require('node:assert/strict');
for(const asset of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+asset);
const L=require('../assets/s4-logarithms');
test('first qualifying period by independent compounding',()=>{
 for(const P of [500,1000,1250])for(const i of [0,.01,.025,.1,-.02])for(const t of [500,900,1000,1210,1500,2075])for(const strict of [false,true]){
 let expected=null,balance=P;for(let n=0;n<=1000;n++){if(strict?balance>t+1e-8:balance>=t-1e-8){expected=n;break;}balance*=1+i;}
 assert.equal(L.firstPeriod(P,i,t,strict),expected);}
});
test('18 practice families have markable keys',()=>{
 let seed=123;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let n=1;n<=6;n++)for(let l=0;l<3;l++)for(let i=0;i<110;i++){const q=L.practice(n,rng,l);assert.ok(q.grade(q.answer),q.prompt[1]);assert.ok(!q.grade(['?']));}
});
