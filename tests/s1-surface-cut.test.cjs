const {test}=require('node:test');
const assert=require('node:assert/strict');
const {surface,initial,allowed}=require('../labs/s1/chapter-05/5.4-surface-area/cut.js');
const solve=options=>surface({...initial(),...options});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
test('P54f · corner versus groove, contact with both ends and charge for the actual order',()=>{
  const whole=solve({}),corner=solve({kind:'corner'}),groove=solve({kind:'groove',depth:4});
  assert.deepEqual([whole.total,whole.g.P,whole.g.B],[392,40,96]);
  assert.deepEqual([corner.total,corner.g.P,corner.g.B,corner.added,corner.lost],[380,40,90,5,5]);
  assert.deepEqual([groove.total,groove.g.P,groove.g.B,groove.cents],[340,44,60,136000]);
  for(const [h,total,before]of [[18,912,912],[20,1000,992]]){
    const res=solve({kind:'groove',depth:4,h});
    assert.equal(res.total,total);assert.equal(res.before,before);
  }
  assert.equal(solve({kind:'groove',depth:4,open:true}).total,280);
  assert.equal(solve({open:true}).total,296);
});
test('P54f · dimensions, prices and decimal count rejection',()=>{
  for(const [key,v] of [['width',0],['width',12],['floor',.1],['floor',12],['depth',8],['depth',0],['h',0],['h',21],['price',0],['price',.015],['count',1.5],['count',101],['count',0],['count',NaN],['h',Infinity]]){
    assert.equal(allowed(key,v),false);
    assert.throws(()=>solve({[key]:v}),RangeError);
  }
});
// Cross product triangulation of the drawn faces, with signed triangles for a concave end.
function area(face){
  const [o,...rest]=face;
  const delta=v=>v.map((x,i)=>x-o[i]);
  let sum=[0,0,0];
  for(let i=1;i<rest.length;i++){
    const [a,b,c]=delta(rest[i-1]),[x,y,z]=delta(rest[i]);
    sum=[b*z-c*y,c*x-a*z,a*y-b*x].map((n,j)=>n+sum[j]);
  }
  return Math.hypot(...sum)/2;
}
test('P54f · 2400 seeded positions (145406) from material removed, plus direct 3D face sums',()=>{
  let seed=145406;
  function random(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return 1+Math.floor(n*seed/4294967296);}
  for(let i=0;i<2400;i++){
    const corner=i%2===0,open=i%4<2,h=.5+random(39)/2,w=random(23)/2,b=random(23)/2,d=random(15)/2;
    const price=random(10000),count=random(100);
    const {g,removed,fresh,total,cents,ends}=solve({kind:corner?'corner':'groove',width:w,depth:d,floor:b,h,price:price/100,count,open});
    const removal=corner?w*d:(6+b/2)*d;
    const newWall=corner?w+d:b+Math.sqrt((12-b)**2+4*d*d);
    const expected=40*h+(open?1:2)*(96-removal)+(newWall-(corner?w+d:12))*h;
    near(total,expected);
    near(total,g.faces.reduce((n,face,j)=>n+(j===1&&open?0:area(face)),0));
    near(removed.V+g.V,12*8*h);near(removed.V,removal*h);
    near(fresh.reduce((n,k)=>n+area(g.faces[k+2]),0),newWall*h);
    assert.equal(ends,open?1:2);
    assert.equal(cents,Math.round(expected*price*count));
  }
});
