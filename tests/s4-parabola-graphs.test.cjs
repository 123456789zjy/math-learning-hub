const test=require('node:test'), assert=require('node:assert/strict');
for(const src of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+src);
const {at,metrics,vertexData,standard,vertex,ruler,practice,mock,rule}=require('../assets/s4-parabola-graphs');
const T=globalThis.S4LineTools, ui={t:(z,e)=>e,math:s=>s,svg:s=>s,visible:()=>false,button:()=>'',select:()=>'',reveal:()=>''};
const read=v=>T.val(v);
let seed=246;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
test('all three activities start without solutions and handle exact degenerate models',()=>{
 for(const board of [standard,vertex,ruler])assert.doesNotMatch(board.render(board.initial(),ui),/data-line-evidence/);
 for(const [c,roots,y] of [[6,[1,3],-2],[8,[2],0],[10,[],2]]){
   const m=metrics([2,-8,c]);assert.deepEqual(m.roots,roots);assert.equal(read(m.k),y);assert.equal(read(m.h),2);}
 assert.equal(metrics([0,0,6],6).all,true);assert.deepEqual(metrics([0,2,5],1).roots,[-2]);
 assert.equal(vertexData({...vertex.initial(),dx:'0',dy:'0'}).kind,'underdetermined');
 assert.equal(vertexData({...vertex.initial(),dx:'0',dy:'1'}).kind,'impossible');
 assert.equal(vertexData({...vertex.initial(),dy:'0'}).kind,'constant');
 const f=vertexData({...vertex.initial(),h:'-1',k:'8',dx:'1',dy:'-2'}).f;
 assert.deepEqual(f.map(read),[-2,-4,6]);assert.deepEqual(metrics(f).roots,[-3,1]);
 const s=ruler.initial();for(const [t,xs] of [[-3,[]],[-2,[1]],[0,[-.4,2.4]],[2,[-1,3]]]){
   assert.deepEqual(metrics(rule(s),t).roots.map(x=>Math.round(10*x)/10),xs);}
});
test('1,800 sampled models satisfy their original curve and reflection relationships',()=>{
 for(let i=0;i<1800;i++){
   const a=Math.floor(rng()*9)-4,h=Math.floor(rng()*21)-10,k=Math.floor(rng()*15)-7,step=Math.floor(rng()*8)/2;
   const f=[a,-2*a*h,k+a*h*h],target=k+a*step*step,m=metrics(f,target);
   assert.equal(read(at(f,h)),k);assert.equal(read(at(f,h+step)),target);assert.equal(read(at(f,h-step)),target);
   if(!a){assert.equal(m.all,true);continue;}
   assert.deepEqual(m.roots,step?[h-step,h+step]:[h]);assert.equal(read(m.h),h);assert.equal(read(m.k),k);
 }
});
test('every section/level renders 180 original items and rejects blank responses',()=>{
 for(const n of [1,2,3])for(const l of [0,1,2])for(let i=0;i<180;i++){
   const q=practice(n,rng,l);assert.ok(q.grade(q.answer.map(String)),JSON.stringify(q.answer));assert.ok(!q.grade(q.fields.map(()=>'')));
   if(q.figure)assert.match(q.figure(ui),/<path/);}
 assert.deepEqual(mock(rng).map(v=>v.info.section),['4.1','4.1','4.2','4.2','4.3','4.3']);
});
test('the restricted graphical ruler filters the complete solution set and keeps the chosen level separate',()=>{
 const shown={...ui,visible:()=>true};let s={...ruler.initial(),target:'2',restricted:true,min:'0',max:'4',left:'3',right:'1'};
 assert.match(ruler.render(s,shown),/nearest 0.1\): 3\./);
 assert.match(ruler.render(s,shown),/estimates agree/);
 s=ruler.act(s,'max','-2');assert.equal(s.max,'4');assert.equal(s.message,'interval');
 s=ruler.act(s,'target','0');assert.match(ruler.render(s,shown),/check the ruler height/);
});
test('two zeros and an optimum determine a unique scale only when the third condition is independent',()=>{
 const board=globalThis.FormLabs.s4[4].sections[1].modules[1],shown={...ui,visible:()=>true},s={...board.initial(),given:true};
 assert.match(board.render({...s,guess:'-2'},shown),/meets the given conditions/);
 assert.match(board.render({...s,r1:'1'},shown),/conditions conflict/);
 assert.match(board.render({...s,r1:'1',k:'0'},shown),/every nonzero scale/);
 assert.match(board.render({...s,k:'0'},shown),/cannot also lie/);
});
