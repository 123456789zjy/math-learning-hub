const {test}=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');
require('../assets/s1-planar-geometry.js');
require('../assets/shared/number-engine.js');
const section=require('../assets/s3-compound-interest.js');
const [calendar,offers]=section.modules,{measures,cents,pairResult,offerResult}=section.models;
const apply=(s,k,v)=>calendar.act(s,k,v);
const val=([n,d])=>Number(n)/Number(d);
function seed(seed){return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;}
// Independent repeated crediting of interest. Store the changing opening amount as a
// fraction of a dollar; do not discard any part of a cent inside a period.
function credit(p,bp,m,years){
 let n=BigInt(p),d=1n;
 for(let i=0;i<m*years;i++){n=n*BigInt(10000*m)+n*BigInt(bp);d*=BigInt(10000*m);}
 return [n,d];
}
function money([n,d]){return Number((n*200n+d)/(2n*d))/100;}
function positiveGap(a,b){const diff=a[0]*b[1]-b[0]*a[1];return [diff<0n?-diff:diff,a[1]*b[1]];}
test('half-yearly, quarterly and monthly calculations preserve the principal, year and nominal rate',()=>{
 const initial=calendar.initial();
 assert.equal(cents(measures(initial).amount),112000);
 for(const m of [1,2,4,12])for(const years of [1,2,3])for(const rate of [0,1,7,12,23,24]){
   let s=apply(apply(apply(initial,'calendar',m),'years',years),'nominal',rate);
   s=apply(s,'stage',m*years);
   const amounts=measures(s),[n,d]=credit(1000,100*rate,m,years);
   assert.equal(amounts.amount[0]*d,n*amounts.amount[1]);
   assert.deepEqual(amounts.amount,amounts.closing);
   assert.equal(val(amounts.amount)-val(amounts.annualAmount)>=-1e-8,true);
   if(!rate||m*years===1)assert.deepEqual(amounts.amount,amounts.separateAmount);
 }
 const h=apply(apply(initial,'calendar',2),'transfer','capitalise');
 assert.equal(h.stage,2);
 assert.deepEqual([measures(h).opening,measures(h).periodInterest,measures(h).amount].map(cents),[106000,6360,112360]);
 assert.equal(cents(measures(apply(h,'transfer','apart')).separateAmount),112000);
 assert.equal(cents(measures(apply(h,'calendar',4)).amount),112551);
 assert.equal(apply(initial,'calendar',7),initial);
 assert.equal(apply(initial,'nominal',-2),initial);
 assert.equal(apply(initial,'nominal',null),initial);
});
test('calendar, rate, count and capitalisation can be changed independently by drag or buttons',()=>{
 let s=apply(calendar.initial(),'drop','cal-2|timeline');
 s=apply(apply(s,'drop','count-1|count-target'),'drop','rate-1|rate-target');
 assert.equal(pairResult(s).countOK,false);assert.equal(pairResult(s).rateOK,false);
 assert.equal(val(pairResult(s).rate),12);
 s=apply(s,'count',2);assert.equal(pairResult(s).countOK,true);assert.equal(pairResult(s).rateOK,false);
 s=apply(s,'rate-card',2);assert.equal(pairResult(s).rateOK,true);assert.equal(val(pairResult(s).rate),6);
 assert.equal(apply(s,'drop','rate-2|count-target'),s);
 const next=apply(s,'drop','first-interest|capitalise');assert.equal(next.stage,2);
 assert.equal(next.transfer,'capitalise');assert.equal(s.transfer,null);
 assert.equal(apply(next,'drop','first-interest|apart').transfer,'apart');
 const monthly=apply(s,'calendar',12);assert.equal(monthly.trialDivisor,2);assert.equal(pairResult(monthly).rateOK,false);
 assert.equal(calendar.move(monthly,'stage',[412,50]).stage,12);
 assert.equal(calendar.move(monthly,'stage',[0,50]).stage,1);
});
test('offers distinguish a higher nominal quote, actual greater maturity, calendar ties and zero-rate ties',()=>{
 const s=offers.initial(),v=offerResult(s);
 assert.equal(v.winner,'B');assert.equal(cents(v.a),212100);assert.equal(cents(v.b),212273);assert.equal(cents(v.diff),173);
 const fixed=offers.act(offers.act(s,'rateB',6.05),'mB',1);
 assert.equal(offerResult(fixed).winner,'tie');
 assert.equal(offerResult(offers.act(offers.act(s,'rateA',0),'rateB',0)).winner,'tie');
 assert.equal(offerResult(offers.act(s,'rateA',7)).winner,'A');
});
test('6,000 generated questions: recalculate actual visible contract terms, amounts, rate, principal and winner',()=>{
 const rng=seed(8541),dollars=s=>Number(s.replaceAll(',',''));
 for(const kind of ['amount-interest','interest','inverse-rate','inverse-principal','compare','advantage']){
   for(let i=0;i<1000;i++){
     const q=section.generate(rng,2,kind),en=q.prompt[1];let correct,wrong;
     if(kind==='amount-interest'||kind==='interest'){
       const [,p0,r0,months0,t0]=en.match(/principal of \$([\d,.]+).*?rate of ([\d.]+)%, compounded every (\d+) months? for (\d+) years?/);
       const p=dollars(p0),bp=Math.round(Number(r0)*100),m=12/Number(months0),t=Number(t0);
       const [num,den]=credit(p,bp,m,t),a=money([num,den]),interest=money([num-BigInt(p)*den,den]);
       correct=kind==='interest'?String(interest):[String(a),String(interest)];
       wrong=kind==='interest'?String(a):[String(interest),String(a)];
       assert.match(q.diagnose(wrong)[1],/principal|deposit/i);
     }else if(kind==='inverse-rate'){
       const [,p,amount]=en.match(/deposit of \$([\d,.]+).*?becomes \$([\d,.]+) after/);
       const rate=Math.round((Math.sqrt(dollars(amount)/dollars(p))-1)*2000000)/10000;
       correct=rate+'%';wrong=String(rate/2);assert.match(q.diagnose(wrong)[1],/half-year rate/);
     }else if(kind==='inverse-principal'){
       const [,r,a]=en.match(/earns ([\d.]+)%.*?is \$([\d,.]+)\./);
       correct=String(Math.round(dollars(a)/(1+Number(r)/200)**2));wrong=String(dollars(a));
     }else{
       const [,p0,t0]=en.match(/Deposit \$([\d,.]+) for (\d+) year/),p=dollars(p0),t=Number(t0);
       const terms=[...en.matchAll(/Offer ([AB]) quotes ([\d.]+)% nominal p.a., compounded (annually|quarterly)/g)];
       const [a,b]=terms.map(([,name,r,frequency])=>credit(p,Math.round(Number(r)*100),frequency==='annually'?1:4,t));
       const win=a[0]*b[1]>b[0]*a[1]?'A':'B';
       correct=kind==='compare'?[win,String(money(a)),String(money(b))]:[win,String(money(positiveGap(a,b)))];
       wrong=[win==='A'?'B':'A',...correct.slice(1)];
     }
     assert.ok(q.grade(correct),JSON.stringify([kind,correct,q.answer]));
     assert.equal(q.grade(wrong),false);
     assert.equal(q.grade('garbage'),false);
   }
 }
 const foundation=section.practice(rng,0);
 assert.ok(foundation.grade(['$882.00','$82']));
 assert.ok(section.practice(rng,1).grade('5%'));
 assert.ok(section.practice(rng,2).grade(['B','$2,121.00','2122.73']));
});
