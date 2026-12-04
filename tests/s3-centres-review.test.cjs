const test=require('node:test'), assert=require('node:assert/strict');
require('../assets/shared/math-renderer');
require('../assets/s1-planar-geometry');
const {chapterMock}=require('../assets/s3-centres-chapter');
test('a new triangle-centres mock can be solved from each diagram and its stated conditions',()=>{
  let seed=367;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let i=0;i<500;i++){
    const items=chapterMock(rng);
    assert.equal(items.length,6);
    for(const [j,{q}] of items.entries()){
      const prompt=q.prompt[1],numbers=Array.from(prompt.matchAll(/[0-9]+(?:\.[0-9]+)?/g),m=>Number(m[0]));
      const answers=[['否','90°'],['UZ','UX'],['D','K',Math.hypot(...numbers)/2],[numbers[0]/2,1.5*numbers[0]],['A','P','TI'],[numbers[1]/2-numbers[0],'=']];
      const svg=q.figure({svg:body=>body});
      assert.match(svg,/<polygon/);assert.doesNotMatch(svg,/undefined|NaN/);
      assert.ok(q.grade(answers[j]),prompt+' '+answers[j]);
      const wrong=[...answers[j]];wrong[wrong.length-1]='';assert.ok(!q.grade(wrong));
    }
  }
});
