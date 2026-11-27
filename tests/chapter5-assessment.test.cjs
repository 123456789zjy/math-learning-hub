const assert=require('node:assert/strict');
const fs=require('node:fs');
require('../assets/polygon-geometry');
require('../assets/prism-model');
require('../assets/chapter-assessment');
const Q=ChapterAssessment;
const Mock=require('../assets/shared/review-mock');
let seed=20261124;
const random=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
const examples=[];
for(const type of Object.keys(Q.methods)){
 const seen=new Set();
 for(let i=0;i<100;i++){
  const q=Q.make(type,random);
  assert(Q.pedagogy(q)&&Q.mathematics(q));
  assert.deepEqual(q.diagramLabels,q.givenMeasurements);
  assert(!('polygon' in q.givenMeasurements));
  const missing={...q,givenMeasurements:{...q.givenMeasurements}};
  delete missing.givenMeasurements[q.validationRules[0]];
  assert(!Q.pedagogy(missing));
  assert(!Q.pedagogy({...q,allowedSolutionMethods:['coordinateDistance']}));
  if(typeof q.expectedAnswer==='number'){
   assert(!Q.mathematics({...q,expectedAnswer:q.expectedAnswer+1}));
   assert(Q.grade(q,q.expectedAnswer));
   for(const invalid of ['', ' ', null, q.expectedAnswer-.01, q.expectedAnswer+.01]){
    assert(!Q.grade(q,invalid));
    assert(!Mock.grade({source:'geometry',q},invalid));
   }
  }
  if(['open','cost','surface','inverseSurface'].includes(type)){
   const {edges,b,d}=q.givenMeasurements;
   assert(edges.includes(b)&&edges.includes(d)&&edges.length===3&&edges.every(e=>Number.isInteger(e)));
  }
  const key=JSON.stringify(q.givenMeasurements);
  // Binary concept templates deliberately repeat the contrast, with new model sizes.
  const sampleKey=key+JSON.stringify(q.internalGeometry.polygon);
  if(seen.size<5&&!seen.has(sampleKey)){
   seen.add(sampleKey);
   examples.push({type,section:q.section,given:q.givenMeasurements,answer:q.expectedAnswer,steps:q.solutionSteps.map(step=>step[1])});
  }
 }
 assert.equal(seen.size,5,type);
}
assert.equal(examples.length,125);
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(examples,null,2)+'\n');
console.log('PASS: 25 templates × 100 cases = 2,500; 125 distinct worked examples; missing givens and prohibited methods rejected.');
