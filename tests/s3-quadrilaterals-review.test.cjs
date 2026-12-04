const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');
require('../assets/s1-planar-geometry');
const {chapterMock}=require('../assets/s3-quadrilaterals');
test('quadrilateral chapter mock uses visible polygon names, dimensions and original figures',()=>{
  let seed=4554;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
  for(let n=0;n<200;n++){
    const items=chapterMock(rng);
    for(const [i,item] of items.entries()){
      const q=item.q,figure=q.figure({svg:body=>'<svg>'+body+'</svg>',math:t=>t});
      const text=q.prompt[1],nums=(text.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
      let response;
      if(i===0){
        const names=[...figure.matchAll(/>([A-Z])<\/text>/g)].map(m=>m[1]);
        response=[names[2]+names[1],names[3]+names[1]+'，'+names[2]+names[0]];
      }else if(i===1)response=[2*nums[0],nums[1]/2];
      else if(i===2){
        const [base,top]=[...figure.matchAll(/= (\d+) cm/g)].map(m=>Number(m[1]));
        response=[base-top,base];
      }else if(i===3)response=4*Math.hypot(nums[0]/2,nums[1]/2);
      else if(i===4)response=[nums[0]-nums[1],'YM'];
      else response=[nums[0]*2,nums[1]/2];
      assert.match(figure,/<svg>/);assert.ok(!/NaN|undefined/.test(figure));
      assert.ok(q.grade(response),text+' '+response);
      assert.ok(!q.grade(Array.isArray(response)?[response[0],'']:''));
    }
  }
});
