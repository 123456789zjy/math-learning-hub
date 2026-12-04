const test=require('node:test'),assert=require('node:assert/strict');
for(const a of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s5-circle-loci','s5-circle-tools','s5-circle-properties','s5-circle-tangents','s5-circle-practice'])require('../assets/'+a);
const K=S5Circle,{dist,dot,sub,add,mul,at,midpoint,angle,intersections,contacts}=K,near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' / '+b);
const ui={t:(z,e)=>e,visible:()=>true,svg:s=>s,math:s=>s,button:()=>'',range:()=>'',select:()=>'',reveal:()=>''};let seed=1624;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
test('2000 chord, central, circumferential angle and tangent constructions independently measured',()=>{
 for(let i=0;i<2000;i++){
 const r=1+rng()*5,d=(2*rng()-1)*r,theta=rng()*360,[a,b,m]=S5ChordModel(d,theta,r);
 near(dist(a,[0,0]),r);near(dist(b,m),dist(a,m));near(dot(m,sub(a,b)),0);near(dist(a,b),2*Math.sqrt(r*r-d*d));
 const start=rng()*360,span=5+rng()*350,P=at(start+span+(360-span)*(.1+.8*rng()));near(angle(at(start),P,at(start+span))*2,span);
 const p=at(rng()*360,1.2*r+rng()*3),ts=contacts(p,[0,0],r);assert.equal(ts.length,2);
 for(const t of ts){near(dot(t,sub(p,t)),0);near(dist(t,[0,0]),r);}near(dist(ts[0],p),dist(ts[1],p));
 const sec=intersections(p,sub([0,0],p),[0,0],r);near(dist(sec[0],p)*dist(sec[1],p),dist(ts[0],p)**2);
 }
});
test('common tangent boundary counts and nine point circle',()=>{
 const common=S5CircleTangents.commonLines;for(const [r,s,d,n] of [[2,1,4,4],[2,1,3,3],[2,1,2,2],[2,1,1,1],[2,1,.9,0],[2,2,0,null]])assert.equal(common(r,s,d)?.length??null,n);
 for(const points of [[[0,0],[4,0],[0,3]],[[0,0],[5,0],[-1,2]],[[1,2],[2,-1],[4,3]]]){
 const o=K.triangleCentre(points,'O'),h=K.triangleCentre(points,'H'),n=midpoint(o,h),r=dist(o,points[0])/2;
 for(let i=0;i<3;i++){const a=points[i],b=points[(i+1)%3],c=points[(i+2)%3];near(dist(midpoint(a,h),n),r);near(dist(midpoint(b,c),n),r);near(dist(K.G.projectOntoLine(a,b,c),n),r);}
 }
});
test('3,000 seeded items, all tiers and all sections, every transfer figure renders',()=>{
 for(const ch of [16,24])for(const s of FormLabs.s5[ch].sections){
  for(const board of s.modules)assert.doesNotMatch(board.render(board.initial(),ui),/NaN|Infinity/);
  for(let l=0;l<3;l++)for(let i=0;i<100;i++){
   const q=s.generate(rng,l);assert.ok(q.grade(q.answer.map(String)),JSON.stringify(q));assert.ok(!q.grade(q.fields.map(()=>'')));
   assert.doesNotMatch(q.figure(ui),/NaN|Infinity/);
  }
 }
});

test('right pose restores a right triangle after the original base was moved',()=>{
 const m=S5CircleTangents.modules[5][0],changed=m.move(m.initial(),'B',K.v.point([1,-2])),s=m.act(changed,'pose','right');
 near(dot(sub(s.A,s.B),sub(s.C,s.B)),0);
});
