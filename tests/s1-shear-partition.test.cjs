const test=require('node:test');
const assert=require('node:assert/strict');
require('../assets/polygon-geometry');
const {shearPartition}=globalThis.PolygonMath;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' does not equal '+b);
const dist=([a,b],[x,y])=>Math.hypot(x-a,y-b);
const area=p=>Math.abs(p.reduce((acc,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return acc+(x-u)*(y+v);},0))/2;
const edges=p=>p.map((pt,i)=>dist(pt,p[(i+1)%p.length]));
function span(poly,y){
  const xs=[];
  for(let i=0;i<poly.length;i++){
    const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length];
    if(y>Math.min(b,d)&&y<Math.max(b,d))xs.push(a+(y-b)*(c-a)/(d-b));
  }
  return xs.sort((a,b)=>a-b);
}
test('both legal cuts preserve rigid edges and exactly tile the target rectangle',()=>{
  for(let b=2;b<=10;b+=.5)for(let h=1;h<=8;h+=.5)for(let s=.5;s<=b;s+=.5)for(const end of ['left','right']){
    const model=shearPartition(b,h,s,end,.43);
    near(area(model.moving),s*h/2);
    near(area(model.stationary)+area(model.moving),b*h);
    edges(model.original).forEach((l,i)=>near(l,edges(model.moving)[i]));
    for(const f of [.12,.5,.8]){
      const [a,c]=[span(model.stationary,f*h),span(model.target,f*h)].sort((x,y)=>x[0]-y[0]);
      near(a[0],end==='left'?s:0);near(a[1],c[0]);near(c[1],(end==='left'?s:0)+b);
    }
  }
  for(const offset of [-1,0,6.1])assert.equal(shearPartition(6,4,offset),null);
});
