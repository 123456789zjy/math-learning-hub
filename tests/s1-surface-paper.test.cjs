const assert=require('node:assert/strict');
const test=require('node:test');
require('../assets/geometry-renderer');
require('../assets/polygon-geometry');
require('../assets/prism-model');
require('../assets/chapter-assessment');
const base='../labs/s1/chapter-05/5.4-surface-area/';
const M=require(base+'paper-model');
require(base+'practice');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' ≠ '+b);
const length=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const area=face=>{
  const sum=[0,0,0];
  face.forEach((p,i)=>{
    const q=face[(i+1)%face.length];
    for(let j=0;j<3;j++)sum[j]+=p[(j+1)%3]*q[(j+2)%3]-p[(j+2)%3]*q[(j+1)%3];
  });
  return Math.hypot(...sum)/2;
};
function checkSweep(faces){
  const cross=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
  for(let i=2;i<faces.length;i++)for(let j=i+2;j<faces.length;j++){
    const [a,b]=faces[i],[c,d]=faces[j];
    assert.ok(!(cross(a,b,c)*cross(a,b,d)<-1e-9&&cross(c,d,a)*cross(c,d,b)<-1e-9),'Self-intersection');
  }
}
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
test('P54a–c · 1,600 solids, seed 145401, edge incidence, hinge axes, diagonal rigidity, face area and net span',()=>{
  const rand=rng(145401);
  for(let i=0;i<1600;i++){
    const s=M.initial();
    M.change(s,['triangle','rectangle','square','pentagon','hexagon','trapezium','parallel','notch'][i%8]);
    Object.assign(s,{w:2+Math.floor(rand()*17)/2,d:2+Math.floor(rand()*13)/2,h:1+Math.floor(rand()*23)/2});
    const g=M.model(s),n=g.n,valid=M.order(n,0).filter(j=>M.supports(g.p,j));
    const choose=arr=>arr[Math.floor(rand()*arr.length)];
    s.cut=Math.floor(n*rand());s.bottom=choose(valid);s.top=choose(valid);
    const half=M.seams(n,s);
    const free=half.filter(h=>h.cut);
    assert.equal(free.length,2*(2*n-1));
    for(const a of free){
      const matches=free.filter(b=>M.matched(half,[a.token,b.token]));
      assert.equal(matches.length,1);
      assert.equal(matches[0].key,a.key);
    }
    const coords=h=>[h.a,h.b];
    const at=(faces,h)=>[faces[h.id][h.k],faces[h.id][(h.k+1)%faces[h.id].length]];
    for(const t of [0,19,30,30+rand()*70,99,100]){
      const {faces}=M.layout(g,s,t);
      checkSweep(faces);
      faces.forEach((face,j)=>{
        close(area(face),M.area(g,j));
        face.forEach((p,k)=>{
          if(!t)close(length(p,g.faces[j][k]),0);
          face.forEach((q,l)=>close(length(p,q),length(g.faces[j][k],g.faces[j][l])));
        });
      });
      close(faces.reduce((x,r)=>x+area(r),0),g.T);
      for(const h of half){
        if(!t||h.hinge){
          const pair=half.find(b=>b!==h&&b.key===h.key);
          assert.deepEqual(coords(pair).reverse(),coords(h));
          at(faces,h).forEach((p,i)=>close(length(p,at(faces,pair)[1-i]),0));
        }
      }
      if(t===100){
        const u=faces[s.cut+2][1],v=faces[2+(s.cut+n-1)%n][0];
        close(length(u,v),g.P);
        for(const p of faces.flat())close((p[0]-u[0])*(v[2]-u[2])-(v[0]-u[0])*(p[2]-u[2]),0);
        assert.ok(faces[0].every(p=>p[1]<1e-7)&&faces[1].every(p=>p[1]>=g.h-1e-7));
      }
    }
  }
});
test('P54b · all 1,326 L-shaped slit configurations checked at 141 stages, rejected non-supporting edges',()=>{
  const s=M.initial();M.change(s,'notch');
  for(let w=2;w<=10;w+=.5)for(let d=2;d<=8;d+=.5)for(let cut=0;cut<6;cut++){
    Object.assign(s,{w,d,cut});
    const g=M.model(s);
    for(let i=0;i<=140;i++)checkSweep(M.layout(g,s,30+i/2).faces);
    for(const key of ['top','bottom'])for(const i of [2,3])assert.throws(()=>M.layout(g,{...s,[key]:i}),RangeError);
  }
});
test('P54a–c · uncovered ends, equal-length false pair, perimeter traversal, open and closed totals',()=>{
  const s=M.initial(),g=M.model(s);
  close(g.T,96);close(g.T-g.B,90);
  s.missing=1;
  assert.ok(M.seams(3,s).every(h=>h.id!==1));
  M.change(s,'square');
  const sides=M.seams(4,s).filter(h=>h.vertical);
  assert.equal(M.matched(sides,[sides[0].token,sides[1].token]),false);
  s.missing=-1;M.change(s,'trapezium');
  close(M.model(s).T,184);s.h=7;close(M.model(s).T,206);
  s.from=2;s.reverse=true;M.trace(s,4,3);
  assert.deepEqual(s.trace,[2,1,0,3]);
  for(const claim of ['oblique','edge']){
    const q=M.initial(7);q.claim=claim;const leaned=M.model(q);
    assert.ok(leaned.T>96);assert.throws(()=>M.layout(leaned,q),RangeError);
  }
});
for(const [index,[level,types]] of Object.entries(SurfacePractice.levels).entries()){
  test('P54g · '+level+' 1,200 original items from visible lengths, seed '+(145407+index),()=>{
    const random=rng(145407+index),counts={};
    let prev;
    for(let i=0;i<1200;i++){
      const t=types[i%types.length],q=SurfacePractice.next(t,prev,random);
      counts[t]=(counts[t]||0)+1;
      if(t===prev?.questionType)assert.notDeepEqual(q.givenMeasurements,prev.givenMeasurements);
      prev=q;
      const {b,d,h,edges,total,cutW,cutH,rate,copies}=q.givenMeasurements;
      const p=edges?.reduce((a,b)=>a+b,0),box=(w,z,H)=>2*(w*z+w*H+z*H);
      const side=edges?.reduce((x,n)=>x+n*h,0);
      const answer={perimeter:p,side:b*h,surface:side+b*d,
        inverseSurface:(total-b*d)/p,composite:box(b,d,h)-2*cutH*cutW,
        open:side+b*d/2,cost:(side+b*d/2)*rate*copies,compare:box(2*b,d,h/2)-box(b,d,h)}[t];
      close(answer,q.expectedAnswer);
      assert.ok(ChapterAssessment.grade(q,answer));
      assert.equal(ChapterAssessment.grade(q,answer+1),false);
      assert.equal(ChapterAssessment.grade(q,''),false);
      assert.ok(SurfacePractice.hint(q,answer+1).every(Boolean));
      const m=q.internalGeometry.model;
      close(m.faces.reduce((v,r)=>v+area(r),0),m.T);
    }
    assert.ok(types.every(t=>counts[t]>=100));
  });
}
