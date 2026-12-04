const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
require('../assets/shared/number-engine');require('../assets/s3-coordinate-tools');
const K=require('../assets/s3-coordinate-distance'),[pairLab,triLab]=K.section.modules;
const ui={t:(z,e)=>e,svg:x=>'<svg>'+x+'</svg>',math:x=>x,button:()=>'',select:()=>'',range:()=>'',reveal:()=>'',visible:()=>false};
const visible={...ui,visible:()=>true};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function labels(q){
  const prompt=q.prompt[1].replace(/−/g,'-');
  return Object.fromEntries([...prompt.matchAll(/([ABC])\((-?\d+),\s*(-?\d+)\)/g)].map(m=>[m[1],m.slice(2).map(Number)]));
}
function squared(a,b){return (a[0]-b[0])**2+(a[1]-b[1])**2;}
function claim(p){
  for(const [k,i,j] of [['A','B','C'],['B','A','C'],['C','A','B']]){
    if((p[i][0]-p[k][0])*(p[j][0]-p[k][0])+(p[i][1]-p[k][1])*(p[j][1]-p[k][1])===0)return k;
  }return 'none';
}
const area=({A,B,C})=>Math.abs((B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]))/2;
test('axis-aligned corners, non-axis Thales point, locked edits and translation',()=>{
  let s=pairLab.initial(),g=K.distance(s);assert.deepEqual([g.dx,g.dy,g.qs],[6,-8,100]);assert.equal(s.C,null);
  assert.ok(!pairLab.render(s,ui).includes('data-coordinate-evidence'));
  s=pairLab.act(s,'corner-tap','5,-3');g=K.distance(s);assert.ok(g.anyRight);assert.equal(g.match,-1);assert.match(K.cornerFeedback(s)[1],/not axis-parallel/);
  s=pairLab.act(s,'snap','horizontal');assert.deepEqual(s.C,[3,1]);s=pairLab.act(s,'snap','vertical');assert.deepEqual(s.C,[-3,-7]);assert.deepEqual(s.seen,[0,1]);
  s=pairLab.act(s,'lock');s=pairLab.act(s,'translate','forward');assert.deepEqual(s.C,[-1,-4]);assert.equal(K.distance(s).qs,100);
  s=pairLab.act(s,'reverse');assert.equal(K.distance(s).qs,100);assert.deepEqual(s.C,[-1,-4]);
  s=pairLab.move(s,'B',K.plot.fit([s.A,s.B,s.C]).point([4.5,-.5]));assert.deepEqual(s.B,[4.5,-.5]);assert.equal(s.C[0],s.B[0]);assert.equal(s.C[1],s.A[1]);
  s=pairLab.act(s,'point','B');s=pairLab.act(s,'pair-input','(−3/2, 2)');assert.deepEqual(s.B,[-1.5,2]);
  assert.deepEqual(pairLab.act(s,'pair-input','(1/3,0)').B,s.B);assert.equal(pairLab.act(s,'pair-input','(13,0)').msg,'input');
});
test('proof construction checks actual student slots, units and collapsed projections',()=>{
  let s=pairLab.act(pairLab.initial(),'snap','horizontal');
  for(const [i,x] of ['AC','BC²','AB²'].entries())s=pairLab.act(s,'drop',x+'|'+i);
  s=pairLab.act(s,'check-squares');assert.match(pairLab.render(s,visible),/Add the squared legs/);
  s=pairLab.act(s,'drop','AC²|0');s=pairLab.act(s,'check-squares');assert.match(pairLab.render(s,visible),/squared legs add/);
  for(const [id,qs] of [['horizontal',36],['vertical',64],['coincident',0]]){
    const t=pairLab.act(s,'pose',id);assert.equal(K.distance(t).qs,qs);assert.ok(K.distance(t).axis);assert.match(K.cornerFeedback(t)[1],/collapses|coincide/);
  }
});
test('triangle oracle, selected base foot, radical perimeter and degeneracies',()=>{
  for(const side of ['AB','AC','BC']){
    const s=triLab.act(triLab.initial(),'base',side),g=K.triangle(s);assert.deepEqual(g.qs,{AB:25,BC:25,AC:50});
    assert.equal(g.right,'B');assert.equal(g.area,12.5);assert.equal(K.radical(50,false),'5√2');
    assert.ok(Math.abs(Math.hypot(g.apex[0]-g.foot[0],g.apex[1]-g.foot[1])*Math.sqrt(g.qs[side])/2-g.area)<1e-9);
    assert.match(K.perimeter(Object.values(g.qs)),/10 \+ 5/);
  }
  const near=K.triangle(triLab.act(triLab.initial(),'pose','near'));assert.deepEqual(near.qs,{AB:25,BC:18,AC:37});assert.equal(near.right,null);
  for(const k of ['line','repeat']){const t=K.triangle(triLab.act(triLab.initial(),'pose',k));assert.equal(t.valid,false);assert.equal(t.area,0);assert.equal(t.right,null);}
});
test('3000 independently constructed half-grid triangles and metric scale',()=>{
  const r=rng(941),point=()=>[0,1].map(()=>Math.floor(r()*49)/2-12);
  for(let i=0;i<3000;i++){
    const s={A:point(),B:point(),C:point(),base:'AC'},g=K.triangle(s),model=K.distance(s);
    assert.equal(g.area,area(s));assert.equal(g.qs.AB,squared(s.A,s.B));assert.equal(g.qs.AC,squared(s.A,s.C));assert.equal(g.qs.BC,squared(s.B,s.C));
    assert.equal(g.right,area(s)?(claim(s)==='none'?null:claim(s)):null);assert.equal(model.qs,g.qs.AB);
    const v=K.plot.fit([s.A,s.B,s.C]),o=v.point([0,0]),h=v.point([1,0]),y=v.point([0,1]);assert.ok(Math.abs(h[0]-o[0]+y[1]-o[1])<1e-9);
  }
});
for(const [level,families] of K.banks.entries())for(const family of families)test('1000 visible '+family+' prompts reconstructed from givens',()=>{
  const names=new Set(),r=rng(1901+level);
  for(let i=0;i<1000;i++){
    const q=K.generate(r,level,family,i===0),p=labels(q),{A,B,C}=p,dx=Math.abs(B[0]-A[0]),dy=Math.abs(B[1]-A[1]);let answer;
    names.add(q.prompt[1]);
    if(family==='axis')answer=[dx+dy,'same'];
    if(family==='walk')answer=[dx+dy,dx*dx+dy*dy];
    if(family==='projection'){
      answer=['('+A[0]+','+B[1]+')',dx,dy,'sqrt('+squared(A,B)+')'];
      assert.ok(q.grade(['('+B[0]+','+A[1]+')',...answer.slice(1)]));assert.ok(!q.grade([A.join(','),...answer.slice(1)]));
      assert.match(q.diagnose([...answer.slice(0,3),squared(A,B)])[1],/square root/);
    }
    if(family==='perimeter')answer=[Math.sqrt(squared(A,B))+Math.sqrt(squared(B,C))+Math.sqrt(squared(A,C)),area(p)];
    if(family==='axis-area'){
      const a=Number(q.prompt[1].match(/area (\d+) square/)[1]),base=2*a/Math.abs(B[1]),end=[A[0]+base,0];
      const a2=squared(A,B),b2=squared(B,end),c2=base**2;
      answer=[end.join(','),new Set([a2,b2,c2]).size<3?'yes':'no',a2,b2];
      assert.match(q.diagnose([[A[0]-base,0].join(','),...answer.slice(1)])[1],/positive x-axis/);
    }
    if(family==='converse')answer=[claim(p),area(p)];
    assert.ok(q.grade(answer),JSON.stringify({prompt:q.prompt[1],answer}));
    assert.ok(!q.grade(['unknown',...answer.slice(1)]));assert.ok(q.figure(ui).includes('<svg>'));
  }
  assert.ok(names.size>20);
});
test('units validate the dimension of the student answer and format exact fractions and roots',()=>{
  const axis=K.generate(()=>.7,0,'axis',true);assert.ok(axis.grade(['7 units','same']));assert.ok(!axis.grade(['7平方單位','same']));
  const q=K.generate(()=>.7,1,'perimeter');const [p,a]=q.answer;
  assert.ok(q.grade([p+' 單位',a+' square units']));assert.ok(q.grade([p,a+' units²']));assert.ok(!q.grade([p,a+' units']));assert.ok(!q.grade([p+' square units',a]));
  assert.match(K.plot.formatText('−7/2'),/class="frac"/);assert.match(K.plot.formatText('√34'),/msqrt/);assert.ok(!K.plot.formatText('<svg>').includes('<svg>'));
});
