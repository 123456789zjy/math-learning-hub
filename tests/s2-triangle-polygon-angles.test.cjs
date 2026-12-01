const assert=require('node:assert/strict'),test=require('node:test');
require('../assets/shared/math-renderer');const G=require('../assets/s1-planar-geometry');
require('../assets/polygon-geometry');
const ch=require('../assets/s2-triangle-polygon-angles');
const {exterior,isoPoints,vertices,triWithAngles}=ch.models;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} / ${b}`);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
test('triangle extensions are collinear and bisected base angles survive rotation',()=>{
  for(const A of [25,35,60,90,112])for(const B of [28,48,80]){
    if(A+B>=178)continue;
    const p=triWithAngles(A,B);
    for(let i=0;i<3;i++){
      const interior=[A,B,180-A-B][i];
      const e=exterior(p,i);
      near(G.cross(G.sub(p[i],p[(i+2)%3]),G.sub(e.end,p[i])),0);
      near(e.span,180-interior);
    }
  }
  for(const h of [.6,1.5,2.5,2.5*Math.sqrt(3),5])for(let turn=-180;turn<=180;turn+=7){
    const p=isoPoints({h,x:0,turn});near(distance(p[0],p[1]),distance(p[0],p[2]));
    near(G.inner(p,1).span,G.inner(p,2).span);
    if(h===2.5*Math.sqrt(3))near(G.inner(p,0).span,60);
  }
});
test('convex constrained drags keep orientation and exterior turns total a circle',()=>{
  const mod=ch.sections[2].modules[0];
  for(let n=3;n<=10;n++){
    let s=mod.act(mod.initial(),'n',n);
    for(let j=0;j<35;j++){
      s=mod.move(s,'vertex',[j*8+160,120+2*j])||s;
      const c=globalThis.PolygonMath.classify(s.p);
      assert.equal(c.concave,false);
      near(s.p.reduce((total,_,i)=>total+exterior(s.p,i).span,0),360);
    }
    s=mod.act(s,'fan','all');assert.equal(s.count,n-3);
  }
  const p=vertices(5,'concave');
  assert.equal(globalThis.PolygonMath.classify(p).angles.filter(a=>a>180).length,1);
});
test('original question data and answers agree in every section and difficulty',()=>{
  let seed=17;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(const [s,sec] of ch.sections.entries())for(let l=0;l<3;l++)for(let i=0;i<300;i++){
    const q=sec.generate(random,l),d=q.data;
    if(s===0)assert.equal(q.answer,d.identify?(d.wrong?'No':'Yes'):l===2?d.B:180-d.C);
    if(s===1){assert.equal(q.answer,d.converse?'AB = AC':l===2?180-d.B:d.B);if(d.converse)assert.notEqual(d.B,60);}
    if(s===2){
      const answers={sum:(d.n-2)*180,regular:G.round(360/d.n,1),reverse:d.n,reflex:d.concave?G.round(d.reflex,1):null,classify:d.concave?'Concave':'Convex'};
      assert.equal(q.answer,answers[d.kind]);
    }
    if(q.grade){assert.equal(q.grade(String(q.answer)),true);assert.equal(q.grade('x'),false);}
  }
});
test('remotes keep their aperture in both seating orders and leave off-line rays unfilled',()=>{
 const m=ch.sections[0].modules[0];
 for(const {x,y} of [{x:.3,y:2.8},{x:-2.5,y:2},{x:3.2,y:.3}])for(const i of [0,1,2])for(const order of [[1,2],[2,1]]){
   const s={...m.initial(),x,y,i,order,fit:true},g=ch.models.anglePieces(s);
   const first=g.pieces[order[0]-1],second=g.pieces[order[1]-1];
   near(first.start,g.outside.start);near(second.start,first.start+first.span);near(second.start+second.span,g.outside.start+g.outside.span);
   for(const w of g.pieces){near(w.span,G.inner(g.p,w.j).span);assert.deepEqual(w.at,g.p[i]);}
   assert(ch.models.anglePieces({...s,wrong:true}).pieces.every(w=>!w.placed));
 }
});
