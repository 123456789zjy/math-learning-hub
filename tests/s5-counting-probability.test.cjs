const test=require('node:test'),assert=require('node:assert/strict');
for(const asset of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+asset);
const L=require('../assets/s5-counting-probability');
test('ordered sampling and grouping into equal-probability sets agree with counts',()=>{
 for(let n=0;n<=7;n++)for(let r=0;r<=Math.min(5,n);r++){
 const seq=L.outcomes(n,r),teams=new Set(seq.map(p=>p.slice().sort().join(',')));assert.equal(seq.length,L.perm(n,r));assert.equal(teams.size,L.choose(n,r));
 for(let red=0;red<=n;red++)for(let k=0;k<=r;k++){
 const favorable=seq.filter(p=>p.filter(x=>x<red).length===k).length;
 assert.equal(favorable,L.choose(red,k)*L.choose(n-red,r-k)*L.perm(r,r));}
 }
});
test('conditional bag counts and 21 reproducible practice schedules',()=>{
 for(let red=0;red<=6;red++)for(let blue=0;blue<=6;blue++)for(const replace of [0,1])for(const br of L.drawBranches({red,blue,replace})){
 if(br.count)assert.equal(br.second[0]+br.second[1],red+blue-(replace?0:1));else assert.deepEqual(br.second,[0,0]);}
 let seed=22;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let n=1;n<=7;n++)for(let l=0;l<3;l++)for(let i=0;i<120;i++){const q=L.practice(n,rng,l);assert.ok(q.grade(q.answer));assert.ok(!q.grade(['?']));}
});
