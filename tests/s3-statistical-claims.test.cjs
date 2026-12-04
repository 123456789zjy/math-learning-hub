const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
const {describe,weighted}=require('../assets/s3-statistics-data');
const {repairBoard,services,serviceRows,basket,practice}=require('../assets/s3-statistical-claims');
test('repair and purchase samples keep identities, units and pinned evidence',()=>{
 let s=repairBoard.initial();s=repairBoard.act(s,'pin');
 s=repairBoard.act(s,'time',64);assert.equal(describe(s.data).mean,20);assert.equal(describe(s.data).median,9);assert.deepEqual(describe(s.pinned).modes,[9]);
 s=repairBoard.act(s,'extra');assert.equal(describe(s.data).median,9.5);
 assert.deepEqual(describe([1,1,3,3,4]).modes,[1,3]);assert.deepEqual(describe([0,-2,3]).modes,[]);assert.equal(describe([]).mean,null);
 let t=services.initial();assert.deepEqual(serviceRows(t).map(r=>[r.types,r.mean,r.total]),[[9,5,500],[8.5,5.7,570]]);
 t=services.move(t,'mix-0',[45+180,50]);assert.deepEqual(t.counts,[[50,50],[90,10]]);
 for(const k of ['count0','count1'])t=services.act(t,k,0);assert.equal(serviceRows(t)[0].mean,null);assert.equal(serviceRows(t)[0].total,0);
 assert.deepEqual(weighted([3,7],[0,0]),{weight:0,total:0,mean:null});
 const prices=basket.initial();assert.equal(prices.available,false);assert.equal(describe(prices.p0).mean,16);assert.equal(describe(prices.p0.slice(0,2)).mean,8);assert.equal(describe(prices.p1.slice(0,2)).mean,9);
});
const nums=s=>s.match(/-?\d+(?:\.\d+)?/g)?.map(Number)||[];
function key(level,variant,s){
 const a=nums(s);
 if(!level){const ordered=a.slice().sort((x,y)=>x-y);return variant?['mean',a.reduce((t,x)=>t+x,0)/a.length]:['median',ordered[2]];}
 if(level===1&&!variant){const freq=a.filter(i=>i===a[1]).length;return [a[1],freq+'/'+a.length];}
 if(level===1){const [x,y,,step]=a;return [(x+y)/2,(x+y)/2+step];}
 const [x,y,z,w,n1,n2]=a,v=n1*(z-x)+n2*(w-y);return [(z+w-x-y)/2,v,v+'/'+(n1+n2)];
}
test('6,000 repair, stock and income exercises verified from their given observations',()=>{
 for(let level=0;level<3;level++)for(let v=0;v<2;v++)for(let k=0;k<1000;k++){
  let seed=k*671;const q=practice(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32),level,v);
  const a=key(level,v,q.prompt[1]);assert.ok(q.grade(a),q.prompt[1]+' '+a);a.forEach((_,i)=>{const bad=a.slice();bad[i]='';assert.equal(q.grade(bad),false);});
 }
});
