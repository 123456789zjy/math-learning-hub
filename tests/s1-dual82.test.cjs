const assert=require('node:assert/strict');
const {act,initial,move,geometry,rate,compareAll,section}=require('../labs/s1/chapter-08/8.2-two-data-sets/dual.js');
const sums=a=>a.reduce((x,y)=>x+y,0);
const base=initial(false);
assert.equal(sums(base.bars),204);
assert.equal(rate(base,1),50);
assert.equal(rate(base,4),50);
assert.equal(rate(base,2).toFixed(1),'75.8');
const low=act(base,'bar',30);
assert.equal(rate(low,1),80);
const zero=act(low,'bar',0);
assert.equal(rate(zero,1),null);
assert.equal(zero.limited,true);
assert.equal(rate(act(zero,'bar',30),1),0);
assert.equal(rate(low,1),80);
assert.equal(move(base,'month',[300,364]).idx,2);
assert.equal(geometry(base).line(50),geometry(base).bar(30));
assert.equal(geometry(act(base,'scale')).line(50),geometry(act(base,'scale')).bar(60));
let points=0;
for(let n=0;n<=60;n++)for(let k=0;k<=n;k++)for(const scale of [true,false])for(const split of [0,.3,1]){
  const s={...act(base,'bar',n),split,scale};
  const g=geometry(s);
  const changed=move(s,'line1',[204,g.line(n?k/n*100:0)]);
  assert.equal(changed.values[1],k);
  assert.equal(changed.bars[1],n);
  const b=move(changed,'bar1',[204,g.bar(60-n)]);
  assert.equal(b.values[1],Math.min(k,60-n));
  assert.equal(b.bars[1],60-n);
  points++;
}
const shop=initial(true);
assert.deepEqual(compareAll(shop),[]);
for(const value of [240,260]){
  const adjusted=act(act(shop,'idx',2),'line',value);
  assert.deepEqual(compareAll(adjusted),[1,2]);
}
assert.equal(compareAll({...shop,bars:Array(5).fill(3)}),null);
assert.equal(section.modules[1].dropAt('pin0',[300,364],shop),false);
assert.deepEqual(move(shop,'pin0',[300,364]),shop);
assert.deepEqual(move(shop,'pin0',[108,364]).pins,[0,2]);
let seed=82;
const int=max=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)%max;
for(let i=0;i<2000;i++){
  const s={...shop,bars:shop.bars.map(()=>1+int(12)),values:shop.values.map(()=>200+10*int(21)),scale:!!(i%2)};
  const g=geometry(s),ordered=s.bars.map((n,j)=>[n,s.values[j]]).sort((a,b)=>a[0]-b[0]);
  const hit=compareAll(s);
  const valid=ordered.every(([n,v],i)=>ordered.slice(i+1).every(([m,w])=>n===m||w>v));
  if(new Set(s.bars).size===1)assert.equal(hit,null);
  else if(valid)assert.deepEqual(hit,[]);
  else{
    const [a,b]=hit;
    assert.ok(s.bars[a]<s.bars[b]&&s.values[a]>=s.values[b]);
  }
  for(let j=0;j<5;j++){
    assert.equal(move(s,'line'+j,[0,g.line(s.values[j])]).values[j],s.values[j]);
    assert.equal(move(s,'bar'+j,[0,g.bar(s.bars[j])]).bars[j],s.bars[j]);
  }
}
console.log(points,'visitor count pairs and scales, 2000 seeded stall charts passed');
