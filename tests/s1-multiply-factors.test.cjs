const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/algebra');require('../assets/polynomial-operations');require('../assets/polynomial-validator');
const F=require('../labs/s1/chapter-06/6.3-multiplication/factors');
const P=PolynomialOperations,A=Algebra,V=PolynomialValidator;
test('P63a joins only powers of the same base and preserves the count over all legal cuts',()=>{
  const s=F.initial('monomial',3);
  for(const a of [2,3,4,5,6,'a','b'])for(const b of [2,3,4,5,6,'a','b']){
    s.bases=[a,b];
    for(const add of [false,true]){
      s.add=add;
      for(let m=1;m<=6;m++)for(let n=1;n<=6;n++){
        s.counts=[m,n];
        assert.equal(F.pair(s,'left:0','top:0'),add?'addition':a===b?'join':'bases');
        const {min,max,total}=F.cuts(s);
        assert.equal(total,m+n);
        assert.ok(m>=min&&m<=max);
        for(let x=min;x<=max;x++)assert.ok(x>=1&&x<=6&&total-x>=1&&total-x<=6);
      }
    }
  }
  assert.equal(F.cuts(F.initial('monomial',5)).total,25);
});
test('P63b all signs, absent letters, implicit units and powers up to 12',()=>{
  const s=F.initial('monomial',0);
  assert.equal(F.pair(s,'top:x','left:y'),'mismatch');
  assert.equal(F.pair(s,'left:n','left:x'),'side');
  assert.equal(F.pair(s,'left:x','top:x'),'x');
  s.paired=['x'];
  assert.equal(F.pair(s,'top:x','left:x'),null);
  let seed=20261214;
  const r=n=>((seed=Math.imul(seed,1664525)+1013904223>>>0)%n);
  const draw=()=>A.term((r(9)+1)*(r(2)?-1:1),r(7),r(7));
  for(let i=0;i<2000;i++){
    const [a,b]=s.terms=[draw(),draw()],left=P.leaf(a),right=P.leaf(b);
    s.add=false;
    assert.ok(V.equivalent(P.product(left,right),[F.result(s)]));
    s.add=true;
    if(a.x===b.x&&a.y===b.y)assert.ok(V.equivalent(P.sum(left,right),[F.result(s)]));
    else assert.equal(F.result(s),null);
  }
});
test('P63c every legal rectangle has positive parts with the same scale, area and sum',()=>{
  const s=F.initial('area');
  assert.equal(F.measure(s),'3 × (4 + 5) = 12 + 15 = 27');
  assert.equal(F.measure({...s,...F.dimensions(s,'split',6)}),'3 × (6 + 3) = 18 + 9 = 27');
  assert.equal(F.dimensions(s,'split',4),null);
  assert.equal(F.dimensions(s,'split',NaN),null);
  for(let w=3;w<=13;w++)for(let h=1;h<=6;h++)for(let i=1;i<w;i++)for(const apart of [false,true]){
    Object.assign(s,{width:w,height:h,split:i,apart});
    const {l,t,m,r,b,gap}=F.rectangle(s);
    assert.ok(l>0&&t>0&&r<=520&&b<=284);
    assert.equal((m-l)*(b-t)/900,i*h);
    assert.equal((r-m-gap)*(b-t)/900,(w-i)*h);
    assert.equal((r-l-gap)*(b-t)/900,w*h);
    const resize=F.dimensions(s,'width',-5);
    if(resize)assert.ok(resize.width>=3&&resize.split>0&&resize.split<resize.width);
  }
});
