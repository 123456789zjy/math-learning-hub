const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/polygon-geometry');
require('../labs/s1/chapter-05/5.1-polygons-and-areas/regions');
require('../labs/s1/chapter-05/5.1-polygons-and-areas/transfer');
const {RegionLab:R,TransferLab:Q}=globalThis;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);
let seed=1451051;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
test('common base and actual intersection, extremes and shear',()=>{
  for(const b of [4,8,10])for(let u=2;u<=8;u+=.5)for(let v=2;v<=8;v+=.5){
    for(const shift of [0,-Math.min(b/4,2),.125,Math.min(b/4,2)])for(const parallel of [false,true]){
      const h=parallel?u*v/(u+v):b*u*v/((b+shift)*u+(b-shift)*v);
      for(const wings of [true,false]){
        const {E,area,values}=R.overlap({b,u,v,wings,shift,parallel});
        near(E[1],h);
        near(E[0],(parallel?b:b+shift)*h/v);
        assert.ok(E[0]>0&&E[0]<b&&E[1]>0&&E[1]<Math.min(u,v));
        near(values[2],b*h/2);
        near(area,(u+v)*b/(parallel?1:2)-(wings?2:1)*b*h/2);
      }
    }
  }
});
test('unknown length has a fixed target, area sign reverses for the cutout',()=>{
  for(const triangle of [true,false]){
    for(let target=1;target<=50;target+=.5)for(let x=.5;x<=(triangle?8:5.5);x+=.5){
      const m=R.reverse({triangle,x,target});
      near(m.area,triangle?3*x:48-5*x);
      assert.equal(m.valid,triangle?target>=1.5&&target<=24:target>18&&target<48);
      if(m.valid)near(R.reverse({triangle,x:m.solution,target}).area,target);
    }
  }
});
for(const type of Object.keys(Q.templates))test(type+' • check 1000 items and visible data independently',()=>{
  const examples=new Set();
  for(let i=0;i<1000;i++){
    const q=Q.make(type,random),m=q.given;
    let answer;
    if(type==='classify'){
      answer=({open:'invalid',curved:'invalid',crossed:'invalid',diamond:'other',rectangle:'other',square:'regular'})[m.kind];
    }else if(type==='foot'){
      const p=q.geometry;
      answer=q.choices[p.feet.findIndex(f=>f[0]===p.polygon[2][0])];
    }else if(type==='turn')answer=m.h?m.b*m.h/2:m.area/(m.b/2);
    else{
      near(m.height,m.u*m.v/(m.u+m.v));
      answer=m.b/2*(m.u-m.height)+m.b/2*(m.v-m.height)+(m.wings?0:m.b*m.height/2);
    }
    if(typeof answer==='number'){
      near(q.expected,answer);
      assert.ok(Q.grade(q,Math.round(answer*100)+'/100 '+q.unit));
      assert.ok(!Q.grade(q,answer+(q.unit==='cm'?' cm²':' cm')));
      assert.ok(!Q.grade(q,answer+.01));
    }else assert.equal(q.expected,answer);
    assert.ok(Q.grade(q,answer));assert.ok(!Q.grade(q,''));
    assert.ok(!Q.validFigure({...q,expected:'invalid-answer'}));
    assert.ok(!Q.validQuestion({...q,given:{}}));
    for(const T of [(a,b)=>a,(a,b)=>b]){
      const text=Q.content(q,T).join(' ')+Q.steps(q,T);
      assert.doesNotMatch(text,/NaN|undefined|Infinity/);
      examples.add(text);
    }
  }
  assert.ok(examples.size>=5);
});
