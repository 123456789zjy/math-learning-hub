const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../assets/geometry-renderer.js');
require('../assets/polygon-geometry.js');
require('../assets/prism-model.js');
require('../labs/s1/chapter-05/5.2-prisms/scene.js');
const C=require('../labs/s1/chapter-05/5.4-surface-area/compare.js');
const {PrismScene:S}=globalThis;
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-7,x+' ≠ '+y);
const modes=['area','perimeter','volume','height'];
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
function faceArea(face){
  // An independent sum of triangles in the actual rendered prism.
  const [origin,...p]=face;
  return p.slice(1).reduce((tot,v,i)=>{
    const [x,y,z]=minus(v,origin),[a,b,c]=minus(p[i],origin);
    return tot+Math.hypot(y*c-z*b,z*a-x*c,x*b-y*a)/2;
  },0);
}
test('P54e · three paper comparisons and an independent change of height',()=>{
  const s=C.initial();
  for(const [mode,Va,Vb,Ta,Tb] of [['area',60,60,104,94],['perimeter',50,60,90,94],['volume',60,60,104,94],['height',60,84,94,122]]){
    C.choose(s,'mode',mode);
    const [a,b]=C.pair(s);
    assert.deepEqual([a.V,b.V,a.T,b.T],[Va,Vb,Ta,Tb]);
    if(mode==='area')assert.equal(a.P-b.P,2);
    if(mode==='perimeter')assert.equal(a.P,b.P);
    if(mode==='height')assert.deepEqual(a.p,b.p);
  }
});
test('P54e · both shapes across all half-centimetre trials and non-finite boundaries',()=>{
  for(const kind of ['triangle','rectangle']){
    const s=C.initial();C.choose(s,'kind',kind);
    for(const mode of modes){
      C.choose(s,'mode',mode);
      assert.equal(s.kind,kind);
      const visit=(state,remaining)=>{
        if(remaining.length){
          const [key,...rest]=remaining;
          const s={...state};
          const [lo,hi]=C.limits(s,key);
          for(const v of [NaN,Infinity,-Infinity,0,lo-.5,hi+.5,lo+.1]){
            const snapshot=structuredClone(s);
            assert.equal(C.change(s,key,v),false);
            assert.deepEqual(s,snapshot);
          }
          for(let v=lo;v<=hi;v+=.5){
            assert.ok(C.change(s,key,v));
            visit(s,rest);
          }
          return;
        }
        const [a,b]=C.pair(state);
        for(const item of [a,b]){
          assert.equal(item.n,kind==='triangle'?3:4);
          near(item.B,item.w*item.d*(item.n===3?.5:1));
          near(item.T,item.faces.reduce((sum,f)=>sum+faceArea(f),0));
          near(item.P*item.h,item.faces.slice(2).reduce((sum,f)=>sum+faceArea(f),0));
          near(item.V,faceArea(item.faces[0])*item.h);
          assert.ok(item.h>=1&&item.h<=12);
        }
        if(mode==='area'||mode==='height')near(a.B,b.B);
        if(mode==='perimeter'||mode==='height')near(a.P,b.P);
        if(mode==='volume'||mode==='area')near(a.V,b.V);
        if(mode==='height')assert.deepEqual(a.p,b.p);
      };
      visit(s,C.fields(mode));
    }
  }
});
test('P54e · 1,200 linked views and cap/strip identities, seed 145405',()=>{
  let seed=145405;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let i=0;i<1200;i++){
    const s=C.initial();C.choose(s,'mode',modes[i%4]);C.choose(s,'kind',i%8<4?'rectangle':'triangle');
    for(const key of C.fields(s.mode)){
      const [lo,hi]=C.limits(s,key);
      C.change(s,key,lo+Math.round(2*random()*(hi-lo))/2);
    }
    const models=C.pair(s);
    const cam={yaw:random()*Math.PI*2,pitch:(random()-.5)*Math.PI,zoom:.8+random()*.4};
    const frame=S.frame(models,cam,300,250,models.flatMap(m=>m.faces.flat()));
    const [a,b]=models.map(m=>frame.view(m));
    for(const p of [[0,0,0],[0,1,0],[1,0,0],[0,0,1]])a.project(p).forEach((x,j)=>near(x,b.project(p)[j]));
    for(const m of models){
      const edges=m.rows[0].map((v,j)=>Math.hypot(...minus(v,m.rows[0][(j+1)%m.n])));
      edges.forEach((x,j)=>near(x,m.edges[j]));
      near(m.T,edges.reduce((sum,x)=>sum+x*m.h,0)+2*faceArea(m.faces[0]));
    }
  }
});
