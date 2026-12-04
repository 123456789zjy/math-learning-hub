const test=require('node:test'),assert=require('node:assert/strict');
for(const asset of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+asset);
const T=global.S4LineTools,lab=require('../assets/s5-compound-inequalities');
const compare={'<':(x,y)=>x<y,'≤':(x,y)=>x<=y,'>':(x,y)=>x>y,'≥':(x,y)=>x>=y};
test('open cells, coincident endpoints, singleton, empty and whole line',()=>{
 for(const join of ['and','or'])for(const a of [-2,0,2])for(const b of [-2,0,2])for(const opA of Object.keys(compare))for(const opB of Object.keys(compare)){
   const pieces=lab.spans({a,b,opA,opB,join});
   for(let x=-4;x<=4;x+=.5){
     const first=compare[opA](x,a),second=compare[opB](x,b);
     assert.equal(pieces.some(i=>(i.l===null||compare[i.lc?'≥':'>'](x,T.val(i.l)))&&(i.r===null||compare[i.rc?'≤':'<'](x,T.val(i.r)))),join==='and'?first&&second:first||second);
   }
 }
});
test('all nine practice modes accept their key and reject malformed answers',()=>{
 let seed=731;const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let n=1;n<=3;n++)for(let level=0;level<=2;level++)for(let i=0;i<150;i++){
   const q=lab.practice(n,rand,level);
   assert.ok(q.grade(q.answer.map(String)),q.prompt[1]);
   assert.ok(!q.grade(q.answer.map(()=>'?')));
 }
});
