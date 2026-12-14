const test=require('node:test'),assert=require('node:assert/strict');
const source='../labs/s1/chapter-05/5.3-volume-of-prisms/';
const comparison=require(source+'compare');
const M=require(source+'model');
require('../assets/chapter-assessment');
require(source+'practice');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-9,x+' vs '+y);
test('P53b · exact unlocking, free changes, relocking and limits over 16,709 dimension pairs',()=>{
  for(let v=24;v<=240;v++)for(let b=4;b<=80;b++){
    const m=comparison.init().m;
    assert.ok(comparison.set(m,'V',v));
    const changed=comparison.set(m,'B',b);
    assert.equal(changed,v<=30*b);
    if(!changed){assert.equal(m.B,20);continue;}
    const h=comparison.height(m);
    comparison.set(m,'lock',false);assert.equal(comparison.height(m),h);
    close(h*b,v);
    comparison.set(m,'shape','triangle');
    comparison.set(m,'B',17);
    close(comparison.height(m),h);
    comparison.set(m,'lock',true);close(comparison.height(m),v/17);
  }
});
test('P53b · h = 60/17 survives shape and lock toggles',()=>{
  const m=comparison.init().m;
  for(let i=0;i<100;i++){
    comparison.set(m,'B',17);
    comparison.set(m,'lock',false);
    comparison.set(m,'shape',i%2?'triangle':'rectangle');
    assert.equal(m.h,60/17);
    close(M.prism(M.areaBase(m.shape,m.B),m.h).V,60);
    comparison.set(m,'lock',true);
  }
});
const measure=(p)=>Math.abs(p.reduce((t,[a,b],i)=>t+a*p[(i+1)%p.length][1]-b*p[(i+1)%p.length][0],0))/2;
for(const [index,[level,types]] of Object.entries(VolumePractice.levels).entries()){
  test('P53g · '+level+' 1,200 visible-data and geometric checks, seed '+(145307+index),()=>{
    const r=M.rng(145307+index);
    for(let i=0;i<1200;i++){
      const type=types[i%types.length],q=VolumePractice.make(type,r),{g,m,answer}=q;
      const {b,d,h,a,u,v,limit,receiver,depth,volume,area}=m;
      const B=measure(g.rows[0].map(([x,y,z])=>[x,z]));
      close(g.V,B*g.h);close(g.B,B);
      switch(type){
        case 'cubes':close(answer,b*d*h);break;
        case 'gaps':case 'notch':close(answer,((b-u)*d+u*(d-v))*h);break;
        case 'triangleVolume':close(2*answer,b*h*d);break;
        case 'trapeziumVolume':close(answer,(a*d+(b-a)*d/2)*h);break;
        case 'inverseVolume':close(answer*area,volume);break;
        case 'casting':close((a+b)*d*answer,2*receiver*depth);break;
        case 'spill':close(b*d*h-answer,Math.min(b*d*h,receiver*limit));break;
        case 'transfer':close(answer*receiver,b*d*h);break;
        case 'pickHeight':{
          const p=[g.rows[1][0],...g.rows[0].slice(1)][('ABC'.indexOf(answer)+3-m.order)%3];
          assert.equal(p[1],g.h);assert.equal(p[0],g.rows[0][0][0]);assert.equal(p[2],g.rows[0][0][2]);break;
        }
        default:assert.fail(type);
      }
      if(['gaps','cubes','notch','triangleVolume','trapeziumVolume'].includes(type))close(answer,g.V);
      assert.ok(VolumePractice.reasoning(q,(z,e)=>e).every(t=>t&&!/NaN|undefined|Infinity/.test(t)));
      assert.ok(ChapterAssessment.grade({expectedAnswer:answer},String(answer)));
    }
  });
}
