const test=require('node:test');
const assert=require('node:assert/strict');
const {solve,split,ticket,compare,plan,xAt,money,pct}=require('../labs/s1/chapter-09/9.5-discount/discount');
const plain=html=>html.replace(/<[^>]*>/g,'');

// Independent reference: cents * denominator and tenths of a percentage point.
// Cross-multiply instead of reusing SchoolNumbers or rounding any intermediate.
function check(f,n,d=1n) {
  assert.ok(f && f[1]>0n);
  assert.equal(f[0]*BigInt(d),BigInt(n)*f[1]);
}
function verify(t,M,S,d=1n,C=null) {
  assert.equal(t.error,undefined);
  check(t.marked,M,100n*d);
  check(t.sale,S,100n*d);
  check(t.saved,M-S,100n*d);
  check(t.p,(M-S)*100n,M);
  check(t.paidRate,S*100n,M);
  check(t.change,S-M,100n*d);
  check(t.changeRate,(S-M)*100n,M);
  if(C!==null) {
    check(t.cost,C,100n*d);
    check(t.profit,S-C,100n*d);
    check(t.target,100n*(S-C),C);
    check(t.markup,100n*(M-C),C);
  }
}
const dollars=cents=>Number(cents)/100;
const rate=tenths=>Number(tenths)/10;
test('9.5a–c two prices, discount, paid receipt, saving and two bases · 1,000 cases each',()=>{
  for(let i=1;i<=1000;i++) {
    const M=BigInt(1+i*1553%40000),C=BigInt(1+i*1747%40000);
    const S=BigInt(i*509)%(M+1n),a=BigInt(1+i*97%40000),r=BigInt(1+i*73%999);
    const marked=dollars(M),cost=dollars(C),sale=dollars(S),amount=dollars(a),p=rate(r);
    verify(solve({mode:'prices',marked,sale}),M,S);
    verify(solve({mode:'sale',marked,p}),M*1000n,M*(1000n-r),1000n);
    verify(solve({mode:'receipt',role:'paid',amount,p}),a*1000n,a*(1000n-r),1000n-r);
    verify(solve({mode:'receipt',role:'saved',amount,p}),a*1000n,a*(1000n-r),r);
    verify(solve({mode:'prices',marked,sale,cost}),M,S,1n,C);
    verify(solve({mode:'sale',marked,cost,p}),M*1000n,M*(1000n-r),1000n,1000n*C);
    verify(solve({mode:'marked',sale:amount,cost,p}),a*1000n,a*(1000n-r),1000n-r,C*(1000n-r));
  }
});
test('9.5d percentage or cash off, target marked price or discount · 1,000 cases each',()=>{
  for(let i=1;i<=1000;i++) {
    const C=BigInt(1+i*1517%40000),r=BigInt(i*139%1000),u=BigInt(i*73%1001);
    const t=BigInt(i*149%2000-999),S=C*(1000n+t),M=C*(1000n+u);
    const D=BigInt(i*781)%(M/1000n+1n);
    const cost=dollars(C),p=rate(r),markup=rate(u),target=rate(t);
    const base=solve({mode:'markup',cost,markup,p});
    check(base.first,M,100000);
    verify(base,1000n*M,(1000n-r)*M,1000000n,1000000n*C);
    verify(solve({mode:'amount',cost,markup,amount:dollars(D)}),M,M-1000n*D,1000n,1000n*C);
    const back=solve({mode:'target',cost,target,p});
    check(back.first,S,100000);
    verify(back,1000n*S,S*(1000n-r),1000n*(1000n-r),1000n*C*(1000n-r));
    // A cost up to $200 guarantees that the full range of targets fits a $400 tag.
    const c=(C+1n)/2n;
    verify(solve({mode:'rate',cost:dollars(c),target,marked:400}),40000000n,c*(1000n+t),1000n,1000n*c);
  }
});
test('9.5b receipt changes meaning and only a valid new role clears the answer',()=>{
  const paid=ticket.initial(),saved=ticket.act(paid,'drop','receipt|saved');
  assert.ok(ticket.canDrop(paid,'receipt','saved'));
  assert.equal(ticket.canDrop(paid,'receipt','paid'),false);
  assert.equal(ticket.act(paid,'drop','receipt|outside'),paid);
  assert.deepEqual(saved,{...paid,role:'saved'});
  assert.ok(ticket.clearRevealsOnChange(paid,saved));
  assert.equal(ticket.clearRevealsOnChange(paid,{...paid,amount:96}),false);
  verify(solve(paid),12000n,9000n);
  verify(solve(saved),36000n,27000n);
  verify(solve({...paid,amount:96,p:20}),12000n,9600n);
  assert.deepEqual(solve({...paid,p:50}),solve({...saved,p:50}));
  assert.deepEqual(ticket.act(saved,'role','paid'),paid);
});
test('9.5c same receipt, different bases and exact transfer to a hidden marked price',()=>{
  const s=compare.initial();
  const buyer=compare.act(s,'drop','compare|marked');
  const seller=compare.act(buyer,'route','cost');
  assert.deepEqual(solve(s),solve(buyer));
  assert.deepEqual(solve(buyer),solve(seller));
  assert.ok(compare.clearRevealsOnChange(buyer,seller));
  for(const [cost,target] of [[120,25],[150,0],[200,-25]]) {
    const t=solve({...s,cost});
    check(t.p,25);
    check(t.saved,50);
    check(t.target,target);
  }
  check(solve({...s,marked:250}).p,40);
  check(solve({...s,marked:250}).target,25);
  const loss=solve({...s,cost:200,marked:240,sale:180});
  check(loss.p,25);check(loss.target,-10);
  for(const [sale,p] of [[120,40],[150,25],[200,0]]) {
    const first=compare.move(s,'sale',[xAt(s,'sale',sale),24]);
    const direct=compare.act(first,'mode','sale'),reverse=compare.act(direct,'mode','marked');
    assert.deepEqual(direct,{mode:'sale',cost:120,marked:200,p,route:''});
    assert.deepEqual(reverse,{mode:'marked',cost:120,sale,p,route:''});
    assert.ok(compare.clearRevealsOnChange(direct,reverse));
    assert.deepEqual(solve(first),solve(reverse));
    assert.deepEqual(compare.act(reverse,'mode','prices'),first);
  }
});
test('9.5d changing the task preserves an exact transaction and hides old work',()=>{
  const start=plan.initial(),cash=plan.act(start,'mode','amount');
  assert.deepEqual(cash,{mode:'amount',cost:200,markup:25,amount:50});
  assert.deepEqual(solve(start),solve(cash));
  check(solve(start).target,0);
  check(solve({...start,p:25}).target,-25,4);
  check(solve({...start,cost:240}).sale,240);
  check(solve({...cash,cost:240}).sale,250);
  const target={...plan.act(start,'mode','target'),target:12};
  check(solve(target).sale,224);check(solve(target).marked,280);
  const rate=plan.act(target,'mode','rate');
  assert.deepEqual(rate,{mode:'rate',cost:200,target:12,marked:280});
  assert.ok(plan.clearRevealsOnChange(target,rate));
  check(solve({...rate,target:-10,marked:240}).p,25);
  check(solve({...target,cost:160,target:25}).marked,250);
  assert.equal(solve({...rate,cost:160,target:25,marked:190}).error,'above');
});
test('9.5 endpoints, positive original prices, impossible versus non-unique reverse questions',()=>{
  const reverse=(role,amount,p)=>solve({mode:'receipt',role,amount,p}).error;
  for(const [role,endpoint] of [['paid',100],['saved',0]]) {
    assert.equal(reverse(role,0,endpoint),'many');
    assert.equal(reverse(role,.01,endpoint),'none');
    assert.equal(reverse(role,0,50),'zero');
  }
  for(const p of [0,100])verify(solve({mode:'sale',marked:240,p}),24000n,p?0n:24000n);
  assert.equal(solve({mode:'target',cost:200,target:-100,p:100}).error,'many');
  assert.equal(solve({mode:'target',cost:200,target:-100,p:20}).error,'zero');
  assert.equal(solve({mode:'target',cost:200,target:10,p:100}).error,'none');
  assert.equal(solve({mode:'amount',cost:200,markup:25,amount:250.01}).error,'excess');
  check(solve({mode:'amount',cost:200,markup:25,amount:250}).p,100);
  assert.equal(solve({mode:'prices',marked:0,sale:0}).error,'zero');
  assert.equal(solve({mode:'prices',marked:200,sale:200.01}).error,'above');
});
test('9.5 sub-cent values stay exact, with separate labelled approximations and no negative zero',()=>{
  const a=solve({mode:'sale',marked:.01,p:50});
  check(a.sale,1,200);check(a.saved,1,200);
  assert.match(plain(money(a.sale)),/≈ \$0\.01$/);
  const tiny=solve({mode:'sale',marked:.01,p:1});
  assert.match(plain(money(tiny.change,true)),/^−\$.*≈ \$0\.00$/);
  const b=solve({mode:'marked',sale:100,p:25});
  check(b.marked,400,3);check(b.saved,100,3);
  assert.match(plain(money(b.marked)),/≈ \$133\.33$/);
  assert.match(plain(money(b.saved)),/≈ \$33\.33$/);
  const c=solve({mode:'rate',cost:399.99,target:-75.1,marked:240});
  assert.equal(plain(money(c.sale)),'$99.59751 ≈ $99.60');
  assert.equal(plain(pct(c.target,true)),'−75.1%');
});
test('9.5 direct manipulation, precision and explicit consent for a different example',()=>{
  const first=split.initial();
  assert.equal(split.move(first,'marked',[0,24]).marked,180);
  assert.equal(split.move(first,'sale',[640,24]).sale,240);
  const splitRate=split.act(first,'mode','sale');
  assert.equal(split.move(splitRate,'p',[110,24]).p,100);
  assert.equal(split.move(splitRate,'p',[530,24]).p,0);
  assert.equal(split.act(splitRate,'p',12.5).p,12.5);
  for(const p of [-1,12.55,100.1])assert.equal(split.act(splitRate,'p',p),splitRate);
  assert.equal(split.act(first,'sale',240.01),first);
  assert.equal(split.act(first,'sale',0.001),first);
  assert.equal(split.dropAt('sale',[100,-40]),false);
  const partial={...splitRate,p:50,marked:.01};
  const pending=split.act(partial,'mode','prices');
  assert.equal(pending.reason,'cent');
  assert.deepEqual(split.act(pending,'cancel'),partial);
  assert.deepEqual(split.act(pending,'fresh'),first);
  assert.equal(split.act({...first,sale:100},'mode','sale').reason,'point');
  assert.equal(compare.act({mode:'marked',route:'',cost:100,sale:400,p:20},'mode','prices').reason,'range');
  assert.equal(compare.act({mode:'marked',route:'',cost:100,sale:0,p:100},'mode','prices').reason,'impossible');
  const target=plan.act(plan.initial(),'mode','target');
  assert.equal(plan.move(target,'target',[110,24]).target,-100);
  assert.equal(plan.move(target,'target',[530,24]).target,100);
});
