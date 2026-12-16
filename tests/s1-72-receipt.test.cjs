const test=require('node:test');
const assert=require('node:assert/strict');
const {receiptStart,receiptAct,receipt,compareStart,compareAct,comparison,compareFormula}=
  require('../labs/s1/chapter-07/7.2-applications-of-linear-equations/receipt.js');
const modules=globalThis.S1Labs[7].sections[1].modules;

test('Fixed targets and free trial splits remain separate, with exact count boundaries',()=>{
  const initial=receiptStart();
  assert.equal(initial.tried,false);
  const moved=modules[1].move(initial,'a',[54+480*5/8,82]);
  assert.deepEqual([receipt(moved).trial,receipt(moved).target,receipt(moved).a],[41,47,3]);
  for(const [target,status] of [[45,'fraction'],[56,'outside'],[32,'outside'],[47,'ok']]){
    const m=receipt({...moved,target});
    assert.equal(m.status,status);
  }
  const equal={...moved,costB:4};
  assert.equal(receipt({...equal,target:32}).status,'many');
  assert.equal(receipt(equal).status,'none');
  const fruit=receipt(receiptStart('fruit'));
  assert.deepEqual([fruit.a,fruit.b],[6,4]);
  const free=receiptAct(initial,'free');
  assert.equal(receipt(free).target,47);
  const changed=receiptAct(free,'a',4);
  assert.equal(receipt(changed).target,44);
  const fixed=receiptAct(changed,'lock');
  assert.equal(fixed.tried,false);
  assert.equal(receipt(receiptAct(fixed,'a',3)).target,44);
});

test('Half-dollar prices and integer counts agree with exhaustive allocations for 3–20 items',()=>{
  for(let i=0;i<3000;i++){
    const total=i%18+3,costA=1+((i*53)%63)/2,costB=i%7?1+((i*41)%63)/2:costA;
    const target=i%3?costA+(total-1)*costB:(i%188)/2;
    const possible=[];
    for(let a=1;a<total;a++)if(costA*a+(total-a)*costB===target)possible.push(a);
    const r=receipt({...receiptStart(),total,costA,costB,target,a:i%(total+1)});
    assert.equal(r.status==='ok',possible.length===1);
    assert.equal(r.status==='many',possible.length>1);
    if(possible.length===1)assert.deepEqual([r.a,r.b],[possible[0],total-possible[0]]);
  }
});

test('A bundle moves counts together while a value claim is a separate hypothesis',()=>{
  for(const scene of ['coins','notes']){
    const init=receiptStart(scene);
    const next=modules[1].act(init,'drop','bundle|tray');
    assert.equal(next.groups,2);
    assert.equal(next.target,init.target);
    assert.equal(modules[1].act(next,'drop','ratio|value').placed,'value');
    assert.equal(modules[1].act(next,'drop','ratio|count').placed,'count');
    const count=scene==='coins'?6:4;
    assert.equal(init.costA*count+init.costB*count*init.multiple,init.target);
  }
});

test('Changing the comparison does not change the givens or the solution',()=>{
  const sum={...compareStart(),trial:5};
  const once=modules[2].act(sum,'drop','extra|once'),each=modules[2].act(sum,'drop','extra|each');
  assert.equal(comparison(once).trial,24);
  assert.equal(comparison(each).trial,32);
  for(const model of [once,each,compareStart('difference')]){
    const r=comparison(model);
    assert.equal(r.n/r.d,5);
    assert.equal(r.m*r.n/r.d+r.c,19);
  }
  assert.equal(comparison(compareAct(sum,'extra',5)).target,24);
  const reversed=compareFormula({...sum,anchor:'b'},comparison(sum));
  assert.match(reversed,/− 4/);
  assert.match(reversed,/frac/);
  const sameGap={...compareStart('difference'),multiple:1,small:4};
  for(const trial of [2,5]){
    const pair=comparison({...sameGap,trial});
    assert.deepEqual([pair.d,pair.n,pair.trial],[0,0,4]);
  }
  const shop={...compareStart('shop'),trial:6};
  assert.equal(comparison({...shop,mode:'once'}).trial,33);
  assert.equal(comparison({...shop,mode:'each'}).trial,36);
  const weight=comparison({...compareStart('mass'),trial:.75});
  assert.equal(weight.n/weight.d,.75);
  assert.equal(weight.trial,weight.target);
  const time=comparison({...compareStart('time'),trial:60});
  assert.deepEqual([time.n/time.d,time.b,time.trial],[60,20,80]);
});
