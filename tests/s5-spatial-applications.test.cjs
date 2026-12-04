const test=require('node:test'),assert=require('node:assert/strict');
for(const k of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','geometry-renderer','s5-spatial-angle'])require('../assets/'+k);
const A=require('../assets/s5-trig-applications');let seed=378;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
test('bearings, reverse bearings and two perpendicular triangles',()=>{
 assert.equal(A.bearing(0,0),null);for(let e=-12;e<=12;e++)for(let n=-12;n<=12;n++){if(!e&&!n)continue;assert.ok(Math.abs((A.bearing(e,n)+180)%360-A.bearing(-e,-n))<1e-8);}
 for(let i=0;i<1100;i++){const x=1+6*rng(),z=1+6*rng(),h=1+13*rng(),v=A.roomValues({x,z,h});assert.ok(Math.abs(v.slant**2-x*x-z*z-h*h)<1e-8);assert.ok(Math.abs(Math.sin(v.elev*Math.PI/180)-h/v.slant)<1e-10);}
});
test('chapter mock and every original practice family',()=>{
 for(const s of [1,3,4])for(let l=0;l<3;l++)for(let v=0;v<2;v++)for(let i=0;i<120;i++){const q=A.practice(s,rng,l,v);assert.ok(q.grade(q.answer));assert.ok(!q.grade(['']));}
 for(let i=0;i<120;i++)for(const {q} of globalThis.FormLabs.s5[29].chapterMock(rng))assert.ok(q.grade(q.answer));
});
test('intersecting bearing rays recover original signed coordinates',()=>{
 for(let i=0;i<600;i++){const x=16*rng()-8,y=12*rng()-6,b=1+6*rng(),sol=A.triangulate(A.bearing(x,y),A.bearing(x-b,y),b);
 assert.ok(Math.abs(sol.e-x)<1e-8&&Math.abs(sol.n-y)<1e-8);}
 assert.equal(A.triangulate(30,30,4),null);assert.equal(A.triangulate(270,90,4),null);
});
