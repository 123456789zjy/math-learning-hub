const test = require('node:test');
const assert = require('node:assert/strict');
require('../assets/polygon-geometry.js');
const {start,outline,inspect,resize,tiles,rope}=require('../labs/s1/chapter-05/5.1-polygons-and-areas/boundary.js');
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,String(a)+' ≠ '+b);
test('P51a · figures retain their intended property from three to nine points',()=>{
  for(let n=3;n<=9;n++){
    const closed=start('regular',n), report=inspect(closed);
    assert.equal(report.regular,true);
    close(report.angles.reduce((u,v)=>u+v),180*(n-2));
    const c=start('concave',n);
    assert.equal(c.bumped,n===3);
    assert.equal(inspect(c).concave,true);
    assert.equal(inspect(c).angles.filter(v=>v>180).length,1);
    c.points.reverse();assert.equal(inspect(c).concave,true);
    assert.equal(inspect(start('crossed',n)),'crossed');
    const gap=start('open',n),bend=start('curve',n);
    assert.equal(inspect(gap),'open');assert.equal(inspect(bend),'curve');
    gap.gap=bend.bend=0;
    assert.equal(inspect(gap).regular,true);assert.equal(inspect(bend).regular,true);
  }
});
test('P51a · straight-edge midpoint, invalid corners and precision near a square',()=>{
  const m=start();
  m.points=[[0,0],[2,0],[4,0],[4,4],[0,4]];
  assert.deepEqual(inspect(m).ids,[0,2,3,4]);
  assert.equal(inspect(m).regular,true);
  m.points[2]=[4.00001,0];
  assert.equal(inspect(m).regular,false);
  m.points[2]=[2,0];assert.equal(inspect(m),'degenerate');
  m.points=[[0,0],[1,0],[3,0]];assert.equal(inspect(m),'degenerate');
});
test('P51a · equal sides and equal angles are independent',()=>{
  for(let angle=30;angle<=150;angle++){
    const m={...start('rhombus'),angle},report=inspect(m);
    report.angles.forEach((x,i)=>close(x,i%2?180-angle:angle));
    report.lengths.forEach(v=>close(v,4));
    assert.equal(report.regular,angle===90);
    const p=outline(m);
    close(PolygonMath.area(p),16*Math.sin(angle*Math.PI/180));
  }
  const rect=inspect({...start('rectangle'),width:6});
  rect.angles.forEach(v=>close(v,90));
  assert.deepEqual(rect.lengths,[6,4,6,4]);assert.equal(rect.regular,false);
});
test('P51b · area, length and clipped tiles, independent of the side used to resize',()=>{
  let seed=351;
  const next=()=>((seed=Math.imul(seed,16807)>>>0)%19+2)/2;
  for(let i=0;i<2000;i++){
    const m={w:next(),h:next(),lock:['area','perimeter','square','free'][i%4]};
    const a=m.w*m.h,p=2*(m.w+m.h);
    resize(m,i%3?'w':'h',next());
    assert.ok(m.w>1-1e-8&&m.w<10+1e-8&&m.h>1-1e-8&&m.h<10+1e-8);
    if(m.lock==='area')close(m.w*m.h,a);
    if(m.lock==='perimeter')close(2*(m.w+m.h),p);
    if(m.lock==='square')close(m.w,m.h);
    const t=tiles(m,10,10);
    assert.ok(t.every(([x,y,w,h])=>x+w<=m.w+1e-8&&y+h<=m.h+1e-8));
    close(t.reduce((sum,[,,w,h])=>sum+w*h,0),m.w*m.h);
    const len=2*(m.w+m.h)*(i%101)/100, points=rope(m,len);
    close(points.slice(1).reduce((s,[x,y],j)=>s+Math.abs(points[j][0]-x)+Math.abs(points[j][1]-y),0),len);
  }
});
