const test=require('node:test');
const assert=require('node:assert/strict');
require('../assets/polygon-geometry.js');
require('../labs/s1/chapter-05/5.1-polygons-and-areas/area.js');
const {copy,altitude,shear,copyJoin}=globalThis.AreaLab;
const {simple}=globalThis.PolygonMath;
const length=([x,y],[u,v])=>Math.hypot(u-x,v-y);
const edges=p=>p.map((q,i)=>length(q,p[(i+1)%p.length]));
const area=p=>Math.abs(p.reduce((sum,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return sum+(x-u)*(y+v)},0))/2;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
function span(p,y){
  const xs=[];
  p.forEach(([x,z],i)=>{
    const [u,v]=p[(i+1)%p.length];
    if((z>y)!==(v>y))xs.push(x+(u-x)*(y-z)/(v-z));
  });
  return xs.sort((x,y)=>x-y);
}
test('P51c true perpendiculars on every base, including extensions and reversed winding',()=>{
  for(const kind of ['triangle','parallelogram']){
    for(let b=2;b<=10;b+=.5)for(let h=1;h<=8;h+=.5)for(let s=-4;s<=10;s+=.5){
      const p=simple(kind,b,h,null,s);
      for(const boundary of [p,p.slice().reverse()]){
        for(let i=0;i<boundary.length;i++){
          const {v,a,b,foot,length:len,height}=altitude(boundary,i);
          near((a[0]-b[0])*(v[0]-foot[0])+(a[1]-b[1])*(v[1]-foot[1]),0);
          near((foot[1]-a[1])*(b[0]-a[0]),(foot[0]-a[0])*(b[1]-a[1]));
          near(area(boundary),height*len*(kind==='triangle'?.5:1));
        }
      }
    }
  }
  const alt=altitude([[0,0],[8,0],[4,3]],1);
  near(alt.height,4.8);near(alt.length,5);assert.ok(alt.x>5);
});
test('P51c left and right shears with either sign tile a rectangle including |s| = b',()=>{
  for(let b=2;b<=10;b+=.5)for(let h=1;h<=8;h+=.5)for(let s=-4;s<=10;s+=.5)for(const end of ['left','right']){
    const parts=shear(b,h,s,end,.61);
    if(!s||Math.abs(s)>b){assert.equal(parts,null);continue}
    const {stationary,moving,original,target,minX}=parts;
    edges(original).forEach((e,i)=>near(e,edges(moving)[i]));
    near(area(moving)+area(stationary),b*h);
    for(const z of [.15,.42,.78]){
      const [a,c]=[span(stationary,z*h),span(target,z*h)].sort((x,y)=>x[0]-y[0]);
      near(a[0],minX);near(a[1],c[0]);near(c[1],minX+b);
    }
  }
});
test('P51d two hinge choices preserve every edge. Their exact seam tiles the double-area parallelogram',()=>{
  for(let i=0;i<3000;i++){
    const b=2+(i%17)/2,h=1+(i%15)/2,a=1+(i%19)/2,s=-4+(i%29)/2;
    const kind=i%2?'triangle':'trapezium',p=simple(kind,b,h,a,s);
    for(const end of ['left','right']){
      for(const t of [0,.24,.5,.86,1]){
        const image=copy(p,end,t,[1.25,-.5]);
        near(area(p),area(image));
        edges(p).forEach((e,j)=>near(e,edges(image)[j]));
        assert.equal(copyJoin(p,image,t,.01),undefined);
      }
      const final=copy(p,end,1);
      assert.equal(copyJoin(p,final,1,.01),end);
      near(area(final)+area(p),h*(b+(kind==='triangle'?0:a)));
      for(const z of [.13,.47,.88]){
        const [u,v]=[span(p,z*h),span(final,z*h)].sort((x,y)=>x[0]-y[0]);
        near(u[1],v[0]);near(v[1]-u[0],b+(kind==='triangle'?0:a));
      }
    }
  }
});
