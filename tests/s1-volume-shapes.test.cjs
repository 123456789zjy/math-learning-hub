const test=require('node:test');
const assert=require('node:assert/strict');
const {dims,valid,shape,trial,unknowns}=require('../labs/s1/chapter-05/5.3-volume-of-prisms/shapes.js');
const forms=['triangle','step','corner','house','parallel','trapezium'];
const strategies={step:['down','across','fill'],corner:['fill'],house:['roof']};
function manual(m){
  const {base:b,altitude:t,wall:w,drop:v,cut:u,top:a,height:h}=m;
  const expressions={
    triangle:b*t/2,step:(b-u)*t+u*(t-v),corner:b*t-u*v/2,
    house:b*(w+t/2),parallel:b*t,trapezium:(a+b)*t/2
  };
  return expressions[m.kind]*h;
}
function fan(points){
  const [a,b]=points[0];
  return points.slice(2).reduce((sum,[x,y],i)=>{
    const [u,v]=points[i+1];
    return sum+((u-a)*(y-b)-(x-a)*(v-b))/2;
  },0);
}
test('P53c–e · two independent heights and all end-face strategies',()=>{
  const m={...dims('triangle'),base:6,altitude:4,height:4};
  assert.equal(shape(m).V,48);
  assert.equal(shape({...m,height:6}).V,72);
  assert.equal(shape({...m,altitude:6}).V,72);
  assert.equal(shape({...m,height:6}).B,12);
  assert.equal(shape({...m,altitude:6}).B,18);
  const trap={...dims('trapezium'),base:5,altitude:4,top:7,height:5};
  assert.equal(shape(trap).B,24);
  assert.equal(shape(trap).V,120);
  assert.equal(valid({...dims('step'),cut:6}),false);
  assert.throws(()=>shape({...dims('corner'),drop:5}));
  assert.deepEqual(forms.map(k=>shape(dims(k)).V),[140,96,108,84,72,72]);
});
test('P53d/e · seeded 1,800 end faces, full-depth cuts, area and inverse trials',()=>{
  let seed=1453053;
  const size=(min=1,max=12)=>min+Math.floor((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32*(2*(max-min)+1))/2;
  for(const kind of forms)for(let i=0;i<300;i++){
    const cutout=kind==='step'||kind==='corner';
    const m={...dims(kind),base:size(cutout?1.5:1),altitude:size(cutout?1.5:1),height:size(),top:size(),wall:size(),trial:size()};
    if(cutout){m.cut=size(1,m.base-.5);m.drop=size(1,m.altitude-.5);}
    const ref=manual(m),g=shape(m);
    assert.equal(g.V,ref);
    for(const method of strategies[kind]||[]){
      const {pieces}=shape(m,method);
      const sum=pieces.map(fan).reduce((a,b)=>a+b);
      assert.equal(sum,method==='fill'?m.base*m.altitude:ref/m.height);
      assert.ok(pieces.every(p=>fan(p)>0));
    }
    for(const unknown of unknowns(m)){
      const attempt=trial(m,{unknown});
      assert.equal(shape(attempt).V,manual(attempt));
      assert.deepEqual({...attempt,[unknown]:m[unknown]},m);
      assert.equal(shape(m).V,ref);
    }
  }
});
