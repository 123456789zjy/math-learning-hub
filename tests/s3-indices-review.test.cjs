const assert=require('node:assert/strict');
const test=require('node:test');
require('../assets/shared/math-renderer');
require('../assets/shared/school-decimal');
require('../assets/s1-planar-geometry');
require('../assets/s3-scientific-notation');
const {chapterMock}=require('../assets/s3-indices');
const {grade}=require('../assets/shared/review-mock');

test('generated indices mock can be solved from rendered quantities, with all fields graded',()=>{
  let seed=2034;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  const distinct=Array.from({length:6},()=>new Set());
  for(let n=0;n<250;n++){
    for(const [i,item] of chapterMock(rng).entries()){
      const figure=item.q.figure({math:s=>s}).replace(/<sup>([^<]*)<\/sup>/g,'^$1').replace(/<sub>[^<]*<\/sub>/g,'').replace(/<[^>]+>/g,'').replace(/−/g,'-');
      distinct[i].add(figure);
      let response;
      if(i===0){
        const m=figure.match(/\(-([0-9]+)r\^(\d+)\)\^(\d+) × r\^(\d+)/);assert.ok(m,figure);
        response=[(-Number(m[1]))**Number(m[3]),Number(m[2])*Number(m[3])+Number(m[4])];
      }else if(i===1){
        const m=figure.match(/\((\d+)a\^-(\d+)b\^(\d+)\)\^-(\d+)/);assert.ok(m,figure);
        response=[m[2]*m[4],m[1]**m[4],m[3]*m[4]];
      }else if(i===2){
        const s=Number(figure);
        response=[s<0?'-1.00':'1.00',Number(s.toExponential().split('e')[1])+1];
        assert.ok(!grade(item,[Number(response[0]),response[1]]));
      }else if(i===3){
        const m=figure.match(/([\d.]+) m ÷ \((\d+) × 10\^-(\d+) m\)/);assert.ok(m,figure);
        response=(Number(m[1])/Number(m[2])*10**Number(m[3])).toExponential(1).split('e');
      }else if(i===4){
        const powers=[...figure.matchAll(/2\^(-?\d+)/g)].map(m=>Number(m[1]));
        assert.equal(powers.length,3);
        response='0'+powers.reduce((s,e)=>s+2**e,0).toString(2)+'00';
      }else{
        const [binary,decimal]=figure.split(' □ '),a=Array.from(binary).reduce((s,bit)=>2*s+Number(bit),0),b=Number(decimal);
        response=[a===b?'=':a>b?'>':'<',Math.max(a,b)];
      }
      assert.ok(grade(item,response),figure+' '+response);
      assert.ok(!grade(item,Array.isArray(response)?[...response.slice(0,-1),'']:''),figure);
    }
  }
  assert.ok(distinct.every(set=>set.size>=8));
});
