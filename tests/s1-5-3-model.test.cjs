const assert=require('node:assert/strict');
const M=require('../labs/s1/chapter-05/5.3-volume-of-prisms/model.js');
const vm=require('node:vm'),fs=require('node:fs');
const context={window:{VolumeModel:M}};
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../assets/geometry-renderer.js'),'utf8'),context);
vm.runInNewContext(fs.readFileSync(require('node:path').join(__dirname,'../labs/s1/chapter-05/5.3-volume-of-prisms/geometry.js'),'utf8'),context);
const rotate=context.window.VolumeGeometry.rotate;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} != ${b}`);
let assertions=0;
function check(a,b){close(a,b);assertions++;}
function independentAnswer(q){const d=q.data;switch(q.type){
case'layers':return d.a*d.b*d.h;case'units':return 'cm³';case'compare':assert(d.B1*d.h1>d.B2*d.h2);return 'A';case'same':return 'equal';
case'triangle':return d.a*d.b*d.h/2;case'trapezium':return (d.a+d.top)*d.b*d.h/2;case'step':return (d.a*d.b-d.cut*d.cutH)*d.h;
case'height':return d.V/d.B;case'base':return d.V/d.h;case'triangleHeight':return 2*d.V/d.h/d.a;
case'transfer':return Math.max(0,d.a*d.b*d.h-d.A*d.H);case'roof':return d.a*(d.wall+d.roof/2)*d.h;case'design':return d.V/d.B;default:throw Error(q.type);}}
for(const a of [1,2.5,12])for(const b of [1,3.5,12])for(const h of [.3,1,7.5,30]){
 const points=M.base('triangle',a,b),p=M.prism(points,h);check(p.B,a*b/2);check(p.V,a*b*h/2);
 const xs=points.map(x=>x[0]),zs=points.map(x=>x[1]);check(Math.max(...xs)-Math.min(...xs),a);check(Math.max(...zs)-Math.min(...zs),b);
 const rect=M.prism(M.base('rectangle',a,b),h);check(rect.V,a*b*h);
}
for(const V of [24,60,120,240])for(const B of [4,12,30,80]){
 const h=M.height(V,B);check(B*h,V);for(const shape of ['rectangle','triangle'])check(M.prism(M.areaBase(shape,B),h).V,V);
 assert(M.height(V,B*2)<h);
}
for(const a of [1,3,8])for(const b of [1,2,8])for(const H of [1,5,12])for(const A of [4,10,80])for(const cap of [2,8,15])for(const t of [0,.001,.2,.5,1]){
 const v=M.transfer(a,b,H,A,cap,t);check(v.left+v.received+v.overflow,v.initial);check(v.received,v.targetDepth*A);check(v.left,v.sourceDepth*a*b);assert(v.targetDepth<=cap&&v.targetDepth>=0);assert(v.overflow>=0);check(v.received,Math.min(a*b*H*t,A*cap));
}
for(const bad of [0,-1,NaN,Infinity]){assert.throws(()=>M.volume(bad,2));assert.throws(()=>M.height(60,bad));assert.throws(()=>M.base('triangle',bad,2));}
const renderer=context.window.GeometryRenderer;
const unitVector=(origin,axis,camera)=>{
 const end=origin.map((coordinate,i)=>coordinate+Number(i===axis));
 const start=renderer.project(origin,camera,380,240,25);
 const finish=renderer.project(end,camera,380,240,25);
 return [finish[0]-start[0],finish[1]-start[1]];
};
for(const size of [[1,1,1],[3,4,2],[4,4,4],[1,5,3],[6,1,2],[1,1,8],[6,6,1]]){
 for(let axis=0;axis<3;axis++){
  const iso=unitVector([0,0,0],axis,renderer.isometric);
  check(Math.hypot(...iso),25*Math.sqrt(2/3));
  if(axis===1)check(iso[0],0);
  else check(Math.abs(iso[1]/iso[0]),Math.tan(Math.PI/6));
  for(let angle=0;angle<16;angle++){
   const camera={yaw:angle*.39,pitch:angle*.21,zoom:1.3};
   const near=unitVector([0,0,0],axis,camera);
   const far=unitVector(size,axis,camera);
   check(near[0],far[0]);check(near[1],far[1]);
   check(Math.hypot(...near),Math.hypot(...far));
  }
 }
}
for(let i=0;i<1000;i++){
 const camera={yaw:i*.039,pitch:i*.071},p=[3,4,5],q=rotate(p,camera);
 check(Math.hypot(...q),Math.hypot(...p));
 const altitude=rotate([0,0,4],camera),prismHeight=rotate([0,5,0],camera);
 check(altitude.reduce((sum,v,j)=>sum+v*prismHeight[j],0),0);
 check(Math.hypot(...altitude),4);check(Math.hypot(...prismHeight),5);
}
assert.throws(()=>M.transfer(1,1,1,1,1,-.1));assert.throws(()=>M.transfer(1,1,1,1,1,1.1));
check(M.cmToMm(2),20);check(M.cubicCmToCubicMm(2),2000);check(M.volume(4,2)*1000,M.volume(4*100,2*10));
const random=M.rng(20261124),coverage={};
for(const level of ['foundation','application','challenge']){
 coverage[level]={};for(let i=0;i<1000;i++){
  const q=M.question(level,random),expected=independentAnswer(q);coverage[level][q.type]=(coverage[level][q.type]||0)+1;
  if(typeof expected==='number')check(q.answer,expected);else assert.equal(q.answer,expected);
  assert(M.check(q,String(q.answer)).correct);assert(!M.check(q,'').valid);assert(!M.check(q,null).valid);
  if(q.mode==='mc'){
   assert.equal(q.options.length,4);assert.equal(new Set(q.options.map(o=>String(o.value))).size,4);assert.equal(q.options.filter(o=>String(o.value)===String(q.answer)).length,1);
   for(const o of q.options){assert(o.code);if(o.code!=='correct'){assert(!M.check(q,String(o.value)).correct);assert.equal(M.check(q,String(o.value)).code,o.code);}}
  }else{assert(Number.isFinite(q.answer)&&q.answer>=0);assert(['cm','cm²','cm³'].includes(q.unit));assert(!M.check(q,'NaN').valid);}
  const d=q.data;
  if(q.type==='triangle'||q.type==='triangleHeight')check(d.B,d.a*d.b/2);
  if(q.type==='trapezium'){assert(d.top>0&&d.top<d.a);check(M.area(M.base('trapezium',d.a,d.b,d.top)),d.B);}
  if(q.type==='step'){assert(d.cut>0&&d.cut<d.a&&d.cutH<d.b);check(d.B,d.a*d.b-d.cut*d.cutH);}
 }
}
assert.deepEqual(M.question('application',M.rng(42)),M.question('application',M.rng(42)));
for(const value of Object.values(coverage))assert(Object.keys(value).length>=4);
console.log(JSON.stringify({status:'PASS',numericAssertions:assertions,generatedQuestions:3000,coverage},null,2));
