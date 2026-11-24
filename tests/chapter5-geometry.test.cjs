const assert=require('node:assert/strict');
require('../assets/polygon-geometry.js');
require('../assets/prism-model.js');
const V=require('../labs/s1/chapter-05/5.3-volume-of-prisms/model.js');
const P=global.PrismMath,A=global.PolygonMath;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
const length=(p,q)=>Math.hypot(...p.map((v,i)=>v-q[i]));
assert.equal(A.classify([[0,0],[3,3],[0,3],[3,0]]),'crossed');
assert.equal(A.classify([[0,0],[0,0],[1,1]]),'degenerate');
assert(A.classify(A.rect(0,0,2,2)).regular);
assert(!A.classify([[0,0],[3,0],[4.8,2.4],[1.8,2.4]]).regular);
for(const kind of ['L','T','roof']){
 const g=A.composite(kind,9,8);
 let valid=0;
 g.outline.forEach((a,i)=>g.outline.slice(i+1).forEach(b=>{
   const parts=A.split(g.outline,a,b);
   if(parts){valid++;near(parts.reduce((n,p)=>n+A.area(p),0),A.area(g.outline));}
 }));
 assert(valid>=2);
 near(A.area(g.outline)+g.fills.reduce((n,p)=>n+A.area(p),0),72);
}
assert(A.split(A.rect(0,0,4,4),[2,0],[2,4]));
assert.equal(A.split(A.rect(0,0,4,4),[1,0],[2,0]),null);
let seed=803;
const rand=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
const kinds=['triangle','rectangle','square','trapezium','pentagon','hexagon','notch'];
const samePoint=(a,b)=>length(a,b)<1e-6;
for(let i=0;i<1200;i++){
 const level=['foundation','application','challenge'][i%3];
 const q=A.question(level,rand);
 if(q.type==='area')near(A.area(q.shape.outline),q.answer);
 if(q.type==='inverse'){near(2*A.area(q.shape.outline)/q.b,q.answer);assert(q.shape.outline[2][0]<0);}
 if(['shaded','cut','strategy'].includes(q.type))near(q.b*q.h-q.shape.fills.reduce((n,p)=>n+A.area(p),0),q.answer);
 for(const surface of [false,true]){
  const item=P.question(surface,level,rand),{g,type,answer}=item;
  if(surface){
   const B=A.area(g.p),P0=g.p.reduce((n,v,j)=>n+A.distance(v,g.p[(j+1)%g.n]),0);
   const surfaceArea=2*B+P0*g.h;
   near(answer,{face:B,perimeter:P0,total:surfaceArea,height:(surfaceArea-2*B)/P0,cost:surfaceArea*3.2,open:surfaceArea-B}[type]);
  }else if(type==='section'){
   const sectionArea=A.area(g.section(.55).map(([x,y,z])=>[x,z]));
   assert.equal(Math.abs(sectionArea-g.B)<1e-7?'equal':'different',answer);
  }else if(type==='height')assert(g.s!==0&&answer==='height');
  else if(type==='name')assert.equal(answer,g.p.length);
  else if(type==='bases')assert(g.bases.some(pair=>pair.join()==='0,1'));
 }
 const b=2+8*rand(),d=2+5*rand(),h=1+10*rand(),s=rand()*8-4,p=P.base(kinds[i%kinds.length],b,d);
 for(const kind of ['triangle','parallelogram','trapezium'])near(A.area(A.simple(kind,b,h,d,s)),h*(kind==='triangle'?b/2:kind==='parallelogram'?b:(b+d)/2));
 const g=P.geometry(p,h,s),right=P.geometry(p,h),pyramid=P.geometry(p,h,s,'pyramid');
 const volume=V.prism(p,h);
 near(A.area(p),volume.B);near(A.area(p),right.B);
 near(volume.V,A.area(p)*h);near(right.P,A.perimeter(p));
 assert.deepEqual(volume.faces.map(face=>face.p),right.faces);
 near(right.T,2*A.area(p)+A.perimeter(p)*h);
 for(const t of [0,.25,.5,.75,1]){
  const section=g.section(t);
  section.forEach((v,j)=>{near(v[0]-p[j][0],s*t);near(v[1],h*t);near(v[2],p[j][1]);});
  near(P.area(pyramid.section(t).map(([x,y,z])=>[x,z])),g.B*(1-t)**2);
  const hinge=i%2,net=P.net(right,t,hinge),start=P.net(right,0,hinge);
  net.forEach((face,j)=>face.forEach((v,k)=>face.forEach((w,l)=>near(length(v,w),length(start[j][k],start[j][l])))));
  for(let j=2;j<net.length-1;j++)assert.equal(net[j].filter(v=>net[j+1].some(w=>samePoint(v,w))).length,2);
  assert.equal(net[0].filter(v=>net[2].some(w=>samePoint(v,w))).length,2);
  assert.equal(net[1].filter(v=>net[hinge+2].some(w=>samePoint(v,w))).length,2);
  if(t===1){
   assert(net.flat().every(v=>Math.abs(v[2])<1e-6));
   assert(net[0].every(v=>v[1]<=1e-6)&&net[1].every(v=>v[1]>=h-1e-6));
   near(Math.max(...net.slice(2).flat().map(v=>v[0])),A.perimeter(p));
  }
 }
 near(length(g.rows[0][0],g.rows[1][0]),Math.hypot(h,s));
 near(right.T,right.B*2+right.edges.reduce((n,e)=>n+e*h,0));
}
assert.equal(P.geometry(P.base('rectangle',5,7),3).bases.length,3);
console.log('1200 seeded geometry and area question cases passed; five fold states per prism.');

require('../assets/chapter-five.js');
assert.equal(ChapterFive.normalize('both'),'bi');
assert.equal(ChapterFive.normalize('bi'),'bi');
assert.equal(ChapterFive.normalize('invalid'),'zh');
