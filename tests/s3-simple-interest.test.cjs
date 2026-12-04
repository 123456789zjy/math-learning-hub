const test = require('node:test');
const assert = require('node:assert/strict');
const N=require('../assets/shared/number-engine');
const numeric = ([n,d])=>Number(n)/Number(d);
require('../assets/s1-planar-geometry');
const {contract,reinvest,lastPeriod,amount,question}=require('../assets/s3-simple-interest');

test('trial changing the reference never changes the legal simple-interest contract',()=>{
  for(const principal of [100,1200,5123])for(const rate of [0,4,9])for(let months=0; months<=36; months++){
    const s={principal,rate,months,basis:'current'};
    const row=lastPeriod(s);
    let total=principal;for(let t=0;t<months;t++) total+=principal*rate/1200;
    assert.ok(Math.abs(total-numeric(amount(principal,rate,months)))<1e-8);
    assert.equal(numeric(row.actual),principal*rate*(months-row.earlier)/1200);
    assert.ok(numeric(row.trial)+1e-10>=numeric(row.actual));
  }
  const picked=contract.act(contract.initial(),'select-source','current');
  assert.deepEqual(lastPeriod(contract.act(picked,'place-source','interest-slot')),{earlier:12,elapsed:12,opening:N.frac(1260),actual:N.frac(60),trial:N.frac(63)});
  assert.equal(contract.move(picked,'months',[126,50]).months,9);
  let s=reinvest.act(reinvest.initial(),'drop','matured|new-principal');
  assert.ok(s.transferred);
  assert.deepEqual(amount(amount(s.principal,s.rate,s.months),s.secondRate,s.secondMonths),N.frac(1134));
  assert.ok(!reinvest.act(s,'withdraw').transferred);
});

test('practice answers can be recovered from the given principal, amounts, time and rate',()=>{
  let seed=990;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(const kind of ['interest-amount','find-months','annual-rate','principal','redeposit','reverse-transfer']){
    const seen=new Set();
    for(let i=0;i<500;i++){
      const q=question(random,0,kind), figure=q.figure({math:x=>x}).replace(/,/g,'');
      const ns=figure.match(/\d+(?:\.\d+)?/g).map(Number);
      seen.add(figure);
      const [a,b,c,d,e]=ns;
      let result;
      if(kind==='interest-amount')result=[a*b*c/1200,a*(1+b*c/1200)];
      if(kind==='find-months')result=[c/(a*b/1200)];
      if(kind==='annual-rate')result=[(b-a)/a*1200/c];
      if(kind==='principal')result=[a/(1+b*c/1200)];
      if(kind==='redeposit')result=[a*(1+b*c/1200),a*(1+b*c/1200)*(1+d*e/100)];
      if(kind==='reverse-transfer')result=[a/(1+d*e/100)/(1+b*c/1200)];
      const response=result.map(n=>String(+n.toFixed(7)));
      assert.ok(q.grade(response),figure+' '+response);
      assert.ok(!q.grade([]));
      assert.ok(!q.grade([...response.slice(0,-1),'0.001']));
      if(kind==='principal')assert.ok(q.grade([Number(response[0]).toLocaleString('en-HK')]));
    }
    assert.ok(seen.size>80);
  }
});

test('half cents on either side of a whole dollar use exact contract amounts',()=>{
  const matured=amount(101,1,18);
  assert.ok(N.same(matured,N.frac(102515,1000)));
  assert.equal(N.scaledRounded(matured,2),10252n);
  assert.equal(N.scaledRounded(N.frac(-1515,1000),2),-152n);
  const next=amount(matured,5,12);
  assert.ok(N.same(next,N.frac(10764075,100000)));
  assert.equal(N.scaledRounded(next,2),10764n);
});
