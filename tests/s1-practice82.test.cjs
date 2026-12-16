'use strict';
const assert=require('node:assert/strict');
const {levels,build}=require('../labs/s1/chapter-08/8.2-two-data-sets/practice');
const ui={text:v=>v[1],t:(z,e)=>e,svg:body=>body,math:body=>body};
const rng=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
// Decode the printed scales and interpolate independently from SVG positions.
// No model values, stored answer or grading helpers are used as the oracle.
function decode(html){
  const ticks=direction=>Array.from(html.matchAll(/<text x="\d+" y="(\d+)" text-anchor="(start|end)"[^>]*>(\d+)<\/text>/g))
    .filter(m=>m[2]===direction).map(m=>[Number(m[1])-7,Number(m[3])]);
  const read=(t,y)=>{
    const k=t.findIndex(([p])=>p<=y);
    assert.ok(k>0&&k<t.length,'outside labelled scale');
    const [y0,v0]=t[k-1],[y1,v1]=t[k];
    return v0+(v1-v0)*(y-y0)/(y1-y0);
  };
  const bars=[...html.matchAll(/<rect data-bar="\d" x="\d+" y="(\d+)"/g)].map(m=>read(ticks('end'),+m[1]));
  const points=[...html.matchAll(/<circle data-point="\d" cx="\d+" cy="(\d+)"/g)].map(m=>read(ticks('start'),+m[1]));
  assert.equal(bars.length,5);
  assert.equal(points.length,5);
  return {bars,points};
}
const seeds=200;
let comparisons=0,ties=0;
for(const kind of levels.flat()){
  const variations=new Set();
  for(let seed=1;seed<=seeds;seed++){
    const q=build(rng(Math.imul(seed,28411)),kind);
    const html=q.figure(ui), {bars,points}=decode(html);
    variations.add(html);
    assert.doesNotMatch(html,/NaN|undefined|Infinity|data-lab-point|data-lab-action/);
    assert.deepEqual(bars,q.facts.left);
    assert.deepEqual(points,q.facts.right);
    assert.ok(!q.grade(''));
    const {i,end}=q.facts;
    if(kind==='pair'){
      assert.ok(q.isIncomplete('A')&&q.isIncomplete('AA'));
      let found=0;
      for(let a=0;a<5;a++)for(let b=0;b<5;b++){
        if(a===b)continue;
        const code='ABCDE'[a]+'ABCDE'[b];
        const correct=bars[a]!==bars[b]&&(bars[a]-bars[b])*(points[a]-points[b])<=0;
        assert.equal(q.grade(code),correct);
        comparisons++;
        if(correct){
          found++;
          if(points[a]===points[b])ties++;
          assert.ok(q.solutionHtml(ui).includes('$'+points[a])&&q.solutionHtml(ui).includes('$'+points[b]));
        }else assert.equal(q.diagnose(code).length,2);
      }
      assert.ok(found);
    }else{
      const answer={count:bars[i],rate:points[i],pass:bars[i]*points[i]/100,
        total:bars.slice(i,end+1).reduce((a,b)=>a+b),broken:points[i]}[kind];
      assert.ok(Number.isInteger(answer));
      assert.ok(q.grade(String(answer)));
      if(kind==='broken')assert.ok(q.grade('$'+answer));
      if(kind==='rate')assert.ok(q.grade(answer+'%'));
      assert.ok(!q.grade(String(answer+1))&&!q.grade('1/0')&&!q.grade('1 + 1'));
      assert.equal(q.diagnose(answer+1).length,2);
      assert.ok(q.solutionHtml(ui).includes(String(answer)));
    }
    assert.ok(q.grade(q.answer));
    assert.doesNotMatch(q.solutionHtml(ui),/undefined|NaN|Infinity|[A-E] · | · [A-E]\b/);
    assert.match(html,q.facts.sales?/>Stall</:/>Month</);
  }
  assert.ok(variations.size>seeds*.9);
}
assert.ok(ties>0);
console.log(seeds+' seeds × '+levels.flat().length+' families. '+comparisons+' ordered pairs, '+ties+' equal-revenue counterexamples.');
