const test=require('node:test'),assert=require('node:assert/strict');
for(const asset of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+asset);
const L=require('../assets/s5-circle-loci'),dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('computed contacts and intersections satisfy independent incidence, distance and orthogonality',()=>{
 for(const O of [[0,0],[2,-1]])for(const r of [1,3,5])for(let x=-7;x<=7;x++)for(let y=-7;y<=7;y++){
 const p=[x,y],d=dist(p,O),pts=L.contacts(O,r,p);assert.equal(pts.length,d<r?0:d===r?1:2);
 for(const t of pts){assert.ok(Math.abs(dist(t,O)-r)<1e-8);assert.ok(Math.abs((p[0]-t[0])*(t[0]-O[0])+(p[1]-t[1])*(t[1]-O[1]))<1e-8);}
 }
 for(const n of [[0,1],[1,0],[3,4]])for(let c=-20;c<=20;c++){
 for(const p of L.crossings([1,2],3,n,c).pts){assert.ok(Math.abs(dist(p,[1,2])-3)<1e-8);assert.ok(Math.abs(p[0]*n[0]+p[1]*n[1]-c)<1e-8);}}
});
test('ratio circle and generated items',()=>{
 for(const k of [.5,1.5,2,3])for(const a of [-3,0,2]){const A=[a,1],B=[3,2],m=L.ratio(A,B,k);for(let t=0;t<360;t+=5){const p=[m.o[0]+m.r*Math.cos(t),m.o[1]+m.r*Math.sin(t)];assert.ok(Math.abs(dist(p,A)-k*dist(p,B))<1e-8);}}
 let seed=12;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let n=1;n<=6;n++)for(let l=0;l<3;l++)for(let i=0;i<100;i++){const q=L.practice(n,rng,l);assert.ok(q.grade(q.answer),q.prompt[1]);assert.ok(!q.grade(q.answer.map(()=>'?')));}
});
