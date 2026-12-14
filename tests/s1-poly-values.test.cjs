const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../assets/algebra.js');
require('../labs/s1/chapter-06/6.1-polynomials/values.js');
const B=ValueBench,A=Algebra;
const plain=str=>str.replace(/<[^>]+>/g,'');
const gcd=(a,b)=>b?gcd(b,a%b):a;
function independent(ts,v){
  const total=ts.reduce((sum,t)=>{
    let n=t.n;
    for(const axis of ['x','y'])for(let k=0;k<t[axis];k++)n*=v[axis];
    return sum+n*(60/t.d);
  },0);
  const common=gcd(Math.abs(total),60);
  return [total/common,60/common];
}
test('P61e precise signed values, no exposed operator syntax and no dangling signs',()=>{
  const p=B.initial();
  for(const [x,terms,total] of [[-2,[8,2,3],13],[2,[8,-2,3],9],[0,[0,0,3],3]]){
    const values={x,y:1};
    assert.deepEqual(p.terms.map(t=>A.rationalValue([t],values)[0]),terms);
    assert.deepEqual(A.rationalValue(p.terms,values),[total,1]);
  }
  assert.equal(B.signedNumber([0,1],1),'+ 0');
  const second=B.setup(1);
  const display=(s,t)=>B.notation(t,0,s.values,{x:true,y:true});
  assert.equal(plain(display(second,second.terms[0])),'−(−3)2');
  assert.deepEqual(A.rationalValue([second.terms[0]],second.values),[-9,1]);
  assert.match(display(second,second.terms[0]),/\(−3\)<sup>2<\/sup>/);
  const third=B.setup(2),fourth=B.setup(3);
  assert.deepEqual(A.rationalValue(third.terms,third.values),[8,1]);
  assert.deepEqual(A.rationalValue(fourth.terms,fourth.values),[5,6]);
  assert.equal(plain(display(p,A.term(2,0,1,2))),'(1)');
  assert.equal(plain(display(p,A.term(-1,0,1))),'−(1)');
  assert.equal(plain(display(p,A.term(1))),'1');
});
test('P61e valid edits preserve ID, forbid duplicate variable profiles and leave original terms intact',()=>{
  const {terms}=B.initial();
  for(const [field,n] of [['x',0],['x',6],['x',-1],['num',0],['den',0],['num',10],['den',7],['unknown',1]])
    assert.equal(B.changeTerm(terms,0,field,n),null);
  const t=B.changeTerm(terms,0,'sign',-1);
  assert.deepEqual(t,{...terms[0],n:-2});
  assert.equal(terms[0].n,2);
  assert.deepEqual(B.changeTerm(terms,1,'x',0),{...terms[1],x:0});
});
test('P61e exact sum by common denominator and repeated multiplication, seed 146105, 4,000 edits',()=>{
  let seed=146105;
  const pick=n=>((seed=(1664525*seed+1013904223)>>>0)>>>4)%n;
  const {terms}=B.initial();
  for(let i=0;i<4000;i++){
    const k=pick(3),[key,num]=[['x',pick(6)],['y',pick(6)],['sign',pick(2)?-1:1],['num',pick(9)+1],['den',pick(6)+1]][pick(5)];
    terms[k]=B.changeTerm(terms,k,key,num)||terms[k];
    const v={x:pick(7)-3,y:pick(7)-3};
    assert.deepEqual(A.rationalValue(terms,v),independent(terms,v));
    terms.forEach((t,j)=>{
      assert.deepEqual(A.rationalValue([t],v),independent([t],v));
      const html=B.notation(t,j,v,{x:true,y:true});
      assert.doesNotMatch(html,/\*\*|\+\s*−|−−|NaN|Infinity/);
      assert.equal((html.match(/\(−/g)||[]).length,['x','y'].filter(a=>t[a]&&v[a]<0).length);
      assert.equal((html.match(/<sup>/g)||[]).length,['x','y'].filter(a=>t[a]>1).length);
    });
    assert.equal(new Set(terms.map(A.signature)).size,terms.length);
  }
});
