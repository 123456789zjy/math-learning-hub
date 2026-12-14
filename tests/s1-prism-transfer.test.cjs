const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../assets/geometry-renderer');
require('../assets/polygon-geometry');
require('../assets/prism-model');
require('../labs/s1/chapter-05/5.2-prisms/transfer');
const Q=PrismTransfer;
const close=(a,b)=>Math.abs(a-b)<1e-7;
const delta=(a,b)=>a.map((x,j)=>x-b[j]);
const norm=v=>Math.hypot(...v);
const same=(a,b)=>norm(delta(a,b))<1e-7;
const letters=['A','B','C'];
// These stimuli are extrusions, homotheties and one-bend paths. Check each
// question from actual vertices, without using model.bases, .regular or .kind.
const matching=(row,next)=>row.every((p,i)=>same(delta(p,next[i]),delta(row[0],next[0])));
function facts(g) {
  const first=g.rows[0],last=g.rows.at(-1),mid=g.section(.5);
  const straight=first.every((v,i)=>same(delta(mid[i],v),delta(last[i],mid[i])));
  return {straight,same:matching(first,last),planes:true,middle:matching(first,mid),prism:straight&&matching(first,last)};
}
function solutions(q) {
  const {models,lines}=q.internalGeometry,g=models[0],{labels,t}=q.givenMeasurements;
  const r=g.rows[0],last=g.rows.at(-1),offset=delta(last[0],r[0]),n=r.length;
  const center=r.reduce((o,p)=>o.map((v,i)=>v+p[i]/n),[0,0,0]);
  const regular=r.every((v,i)=>close(norm(delta(v,center)),norm(delta(r[0],center)))&&
    close(norm(delta(v,r[(i+1)%n])),norm(delta(r[0],r[1]))));
  switch(q.questionType) {
    case 'prism':return [facts(g).prism?'yes':'no'];
    case 'name':return [String(n)];
    case 'bases':{
      const ids=[[0,1]];
      if(n===4&&same(delta(r[1],r[0]),delta(r[2],r[3])))ids.push([2,4],[3,5]);
      return ids.map(a=>a.map(i=>labels[i]).sort().join('+'));
    }
    case 'heightLine':return lines.flatMap(([p,r],i)=>{
      assert(close(p[1],0)&&close(r[1],g.h));
      return close(p[0],r[0])&&close(p[2],r[2])?[letters[i]]:[];
    });
    case 'section':return [matching(r,g.section(t))?'yes':'no'];
    case 'whichPrism':return models.flatMap((m,i)=>facts(m).prism?[letters[i]]:[]);
    case 'wrongClaim':return q.choices.filter(key=>!facts(g)[key]);
    case 'classification':return [close(offset[0],0)&&close(offset[2],0)?regular?'regular':'right':'oblique'];
  }
}
for(const [k,type] of Object.keys(Q.types).entries())test('P52g · '+type+' · 200 seeded cases',()=>{
  let seed=145200+k;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const answers=new Set(),shapes=new Set(),poses=new Set();
  for(let i=0;i<200;i++){
    const q=Q.make(type,random),valid=solutions(q).sort();
    const {labels,shape}=q.givenMeasurements;
    if(q.internalGeometry.solids.includes('bend'))assert.equal(shape,'triangle');
    assert(q.solutionSteps.every(step=>step.length===2&&step.every(text=>text.length>4)));
    shapes.add(shape);poses.add(q.camera.roll);answers.add(valid.join(','));
    assert(valid.length);
    if(!['heightLine','bases'].includes(type))assert.equal(valid.length,1);
    assert.deepEqual(q.expectedAnswer.slice().sort(),valid);
    assert(Q.mathematics(q)&&Q.pedagogy(q));
    assert(!Q.mathematics({...q,expectedAnswer:['bogus']}));
    assert(!Q.pedagogy({...q,allowedSolutionMethods:['coordinateDistance']}));
    assert(!Q.pedagogy({...q,givenMeasurements:{}}));
    if(type==='bases'){
      for(const a of labels)for(const b of labels){
        assert.equal(Q.grade(q,[a,b]),valid.includes([a,b].sort().join('+')));
      }
      assert(!Q.grade(q,labels));
    }else if(type==='name'){
      assert(Q.grade(q,valid[0]));
      for(const bad of ['',String(+valid[0]+2),'0','x',-1])assert(!Q.grade(q,bad));
    }else{
      for(const key of q.choices)assert.equal(Q.grade(q,key),valid.includes(key));
      assert.equal(new Set(q.choices).size,q.choices.length);
    }
  }
  assert(shapes.size>=3&&poses.size===2&&answers.size>=2);
  if(type==='bases')assert([...answers].some(a=>a.split(',').length===3));
  if(type==='heightLine')assert.equal(answers.size,6); // each letter alone and each pair
});
