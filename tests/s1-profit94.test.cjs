const test=require('node:test');
const assert=require('node:assert/strict');
const text=html=>html.replace(/<[^>]*>/g,'');
const {trade,portfolio,hidden,equal,solve,pair,equalPair,paid,percent,xFor} =
  require('../labs/s1/chapter-09/9.4-profit-and-loss/profit');

// Independent integer arithmetic in cents and tenths of a percentage point.
// Compare by cross multiplication, without invoking the chapter's number engine.
function check(f,n,d=1n) {
  assert.ok(f && f[1]>0n);
  assert.equal(f[0]*BigInt(d),BigInt(n)*f[1]);
}
function checkDeal(tx,base,sale,d=1n) {
  check(tx.base,base,100n*d);
  check(tx.sale,sale,100n*d);
  check(tx.diff,sale-base,100n*d);
  if(base===0n)assert.equal(tx.rate,null);
  else check(tx.rate,100n*(sale-base),base);
}
test('9.4 exact price, signed percentage, missing price and gain/loss givens (1,000 reproducible cases each)',()=>{
  for(let i=1;i<=1000;i++){
    const x=BigInt(1+((i*1543)%40000)),y=BigInt(1+((i*113)%40000)),r=BigInt((i*17)%2200-999);
    const sale=Number(y)/100,base=Number(x)/100,p=Number(r)/10;
    checkDeal(solve({mode:'direct',base,sale}),x,y);
    checkDeal(solve({mode:'apply',base,p}),x*1000n,x*(1000n+r),1000n);
    checkDeal(solve({mode:'reverse',sale,p}),y*1000n,y*(1000n+r),1000n+r);
    checkDeal(solve({mode:'amount',sale,delta:Math.abs(Number(y-x))/100,direction:y<x?'loss':'gain'}),x,y);
    const magnitude=r===0n?1n:r<0n?-r:r;
    const signed=r===0n?1n:r;
    checkDeal(solve({mode:'delta',delta:base,p:Number(signed)/10}),1000n*x,(1000n+signed)*x,magnitude);
  }
});
test('9.4 exact totals from two costs or one hidden cost, plus equal sale/cost counterexamples (1,000 cases each)',()=>{
  for(let i=1;i<=1000;i++){
    const a=BigInt((i*1751)%40001),b=BigInt(1+((i*159)%40000));
    const c=BigInt((i*1109)%40001),d=BigInt((i*433)%40001),r=BigInt((i*43)%901);
    const prices={a:Number(a)/100,b:Number(b)/100,c:Number(c)/100,d:Number(d)/100};
    checkDeal(pair({mode:'direct',...prices}).total,a+c,b+d);
    const p=Number(r)/10,price=prices.b;
    checkDeal(pair({mode:'reverse',...prices,p:-p}).total,1000n*b+c*(1000n-r),(b+d)*(1000n-r),1000n-r);
    const sale=equalPair({mode:'sale',price,p}),cost=equalPair({mode:'cost',price,p});
    checkDeal(sale.first,1000n*b,b*(1000n+r),1000n+r);
    checkDeal(sale.second,1000n*b,b*(1000n-r),1000n-r);
    const denominator=(1000n+r)*(1000n-r);
    checkDeal(sale.total,2000000n*b,2n*b*denominator,denominator);
    checkDeal(cost.first,b*1000n,b*(1000n+r),1000n);
    checkDeal(cost.second,b*1000n,b*(1000n-r),1000n);
    checkDeal(cost.total,2n*b,2n*b);
  }
});
test('9.4 one cent, half-cent, sub-cent signed totals and no rounded negative zero',()=>{
  const unit=solve({mode:'reverse',sale:.01,p:100});
  check(unit.base,1,200);
  assert.match(text(paid(unit.base)),/≈ \$0\.01$/);
  const third=solve({mode:'reverse',sale:100,p:20});
  check(third.base,250,3);
  assert.match(text(paid(third.base)),/≈ \$83\.33$/);
  const tiny=equalPair({mode:'sale',price:.01,p:20});
  check(tiny.total.diff,-1,1200);
  assert.match(text(paid(tiny.total.diff,true)),/^−\$.*≈ \$0\.00$/);
  assert.equal(percent(tiny.total.rate,true),'−4%');
  for(const [sale,diff] of [[139.99,'−$0.01'],[140,'$0.00'],[140.01,'+$0.01']]){
    assert.equal(text(paid(solve({...trade.initial(),sale}).diff,true)),diff);
  }
});
test('9.4 zero denominators, impossible/nonunique inputs and independent overall rates',()=>{
  const reverse=(sale,p)=>solve({mode:'reverse',sale,p}).status;
  const delta=(amount,p)=>solve({mode:'delta',delta:amount,p}).status;
  assert.equal(reverse(0,-100),'many');
  assert.equal(reverse(1,-100),'none');
  assert.equal(reverse(0,10),'zero');
  assert.equal(reverse(40,-100.1),'excess');
  assert.equal(delta(0,0),'many');
  assert.equal(delta(1,0),'none');
  assert.equal(delta(0,-7.5),'zero');
  assert.equal(solve({mode:'amount',sale:10,delta:10,direction:'gain'}).status,'cost');
  assert.equal(solve({mode:'amount',sale:10,delta:15,direction:'gain'}).status,'cost');
  assert.equal(solve({mode:'apply',base:0,p:20}).status,'zeroBase');
  checkDeal(solve({mode:'apply',base:240,p:-100}),24000n,0n);
  checkDeal(solve({mode:'delta',delta:240,p:-100}),24000n,0n);
  const zero=pair({mode:'direct',a:0,b:10,c:50,d:50});
  assert.equal(zero.first.rate,null);
  check(zero.total.rate,20);
  assert.equal(pair({mode:'direct',a:0,b:10,c:0,d:50}).total.rate,null);
  assert.equal(pair({mode:'reverse',b:0,p:-100,c:50,d:50}).status,'many');
  assert.equal(pair({mode:'reverse',b:0,p:-100,c:50,d:50}).fixedRate,null);
  for(const c of [0,.01,80,400])check(pair({mode:'reverse',b:0,p:-100,c,d:0}).fixedRate,-100);
});
test('9.4 changing the unknown either carries the exact transaction or asks before changing it',()=>{
  const start=trade.initial(), reverse=trade.act(start,'mode','reverse');
  assert.deepEqual(reverse,{mode:'reverse',sale:175,p:25});
  assert.deepEqual(trade.act(reverse,'mode','direct'),start);
  const loss=trade.act(start,'sale',100),block=trade.act(loss,'mode','reverse');
  assert.equal(block.reason,'rate');
  assert.equal(block.mode,'direct');
  assert.equal(block.p,undefined);
  assert.deepEqual(trade.act(block,'cancel'),loss);
  assert.equal(trade.act(block,'fresh').mode,'reverse');
  assert.equal(trade.act({...reverse,sale:100,p:20},'mode','direct').reason,'cent');
  assert.equal(trade.act({...reverse,sale:200,p:-75},'mode','direct').reason,'range');
  assert.equal(trade.act({...start,base:0},'mode','reverse').reason,'unknown');
  const a=hidden.initial(),b=hidden.act(a,'mode','amount'),c=hidden.act(b,'mode','apply');
  assert.deepEqual(b,{mode:'amount',sale:180,delta:60,direction:'loss'});
  assert.deepEqual(c,{mode:'apply',base:240,p:-25});
  assert.deepEqual(hidden.act(c,'mode','reverse'),a);
  const d=hidden.act(a,'repurpose');
  assert.deepEqual(d,{mode:'delta',delta:180,p:-25});
  check(solve(d).base,720);check(solve(d).sale,540);
  assert.deepEqual(hidden.act(d,'repurpose'),a);
  assert.equal(hidden.clearRevealsOnChange(a,d),true);
  assert.equal(hidden.clearRevealsOnChange(a,{...a,p:-30}),false);
});
test('9.4 controls keep linked prices, one scale, memory of B and legal ranges',()=>{
  const drag=(m,s,k,x)=>m.move(s,k,[xFor(x),24]);
  const first=trade.initial();
  check(solve(drag(trade,first,'sale',105)).rate,-25);
  assert.equal(trade.act(first,'even').sale,first.base);
  assert.equal(trade.act(first,'sale',10.005),first);
  assert.equal(trade.act(first,'base',-1),first);
  assert.equal(trade.dropAt('base',[100,-30]),false);
  assert.equal(trade.dropAt('base',[500,34]),true);
  const both=portfolio.initial();
  for(const [sale,n] of [[240,-5],[250,0],[260,5]]){
    const s=drag(portfolio,both,'d',sale);
    check(pair(s).total.rate,n,2);
    const r=portfolio.act(s,'mode','reverse');
    assert.deepEqual(pair(s),pair(r));
    assert.deepEqual(portfolio.act(r,'mode','direct'),s);
  }
  const linked=equal.initial(),moved=drag(equal,linked,'twin',150);
  assert.deepEqual(moved,drag(equal,linked,'price',150));
  assert.equal(equal.act(linked,'price',0),linked);
  assert.equal(equal.act(linked,'p',100),linked);
  check(equalPair({...moved,p:25}).total.rate,-25,4);
  check(equalPair(equal.act(moved,'mode','cost')).total.rate,0);
  const initial=hidden.initial();
  assert.equal(hidden.act(initial,'p',-101),initial);
  assert.equal(hidden.act(initial,'p',120.1),initial);
  assert.equal(hidden.act(initial,'p',7.5).p,7.5);
  assert.equal(hidden.act(initial,'p',7.55),initial);
});
