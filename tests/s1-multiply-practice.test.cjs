'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
for(const file of ['algebra','polynomial-operations','polynomial-validator','chapter-six-questions'])require('../assets/'+file);
const dir='../labs/s1/chapter-06/6.3-multiplication/';
require(dir+'extension');require(dir+'practice');
const P=ProductPractice,J=ProductExtension;
test('P63j · cube keeps a third copy, three-letter square retains both off-diagonal sources',()=>{
  for(let index=0;index<4;index++){
    const s=J.initial('more',index);
    for(const factor of [s.factor,-s.factor]){
      s.factor=factor;
      for(const phase of s.tri?[1]:[1,2]){
        s.phase=phase;
        const {cells,answer}=J.model(s);
        assert.equal(cells.length,s.tri?9:phase===1?4:6);
        if(s.tri){
          assert.equal(answer.length,6);
          for(const k of ['0,1,1','1,0,1','1,1,0']){
            assert.equal(cells.filter(t=>t.count.join(',')===k).length,2);
            assert.equal(answer.find(t=>t.count.join(',')===k).n,k.endsWith('1')?factor*2:2);
          }
        }
        for(let a=-3;a<4;a++)for(let b=-3;b<4;b++)for(let c=-3;c<4;c++){
          const expected=s.tri?(a+b+factor*c)**2:(a+factor)**(phase+1);
          const sum=terms=>terms.reduce((n,t)=>n+t.count.reduce((v,k,i)=>v*[a,b,c][i]**k,t.n),0);
          assert.equal(sum(answer),expected);assert.equal(sum(cells),expected);
        }
      }
    }
  }
});
function evaluate(node,x,y){
  if(node.terms)return node.terms.reduce((n,t)=>n+t.n*x**t.x*y**t.y,0);
  const l=evaluate(node.left,x,y);
  if(node.op==='²')return l*l;
  const r=evaluate(node.right,x,y);
  return node.op==='×'?l*r:node.op==='+'?l+r:l-r;
}
function answer(terms){
  const letter=(k,v)=>k?v+(k===1?'':'^'+k):'';
  return terms.slice().reverse().map(t=>(t.n>0?'+':'')+t.n+letter(t.y,'y')+letter(t.x,'x')).join('').replace(/^\+/,'')||'0';
}
test('P63k · seed 146306, 6 types × 1000 at signed values, with an incorrect column each time',()=>{
  let state=146306;
  const r=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
  for(const kind of P.levels.flat()){
    const seen=new Set();
    for(let i=0;i<1000;i++){
      const q=P.generate(kind,r),printed=P.statement(q);
      seen.add(printed);
      let right,wrong;
      if(q.mode==='number'){
        const [a,b]=q.node.left.terms,[d]=q.node.right.terms;
        right=String((q.target-b.n*d.n)/a.n);wrong=String(+right+1);
        assert.equal(P.diagnose(q,wrong).actual,q.target+a.n);
      }else{
        const partial=P.pairs(q.node).map(p=>p.term);
        for(const [x,y] of [[-2,3],[3,-1],[0,0],[4,1],[-1,-3],[0,2]]){
          const expected=evaluate(q.node,x,y)||0;
          assert.equal(evaluate({terms:partial},x,y),expected);
          assert.equal(evaluate({terms:q.answer},x,y),expected);
        }
        right=answer(q.answer);
        wrong=answer(q.answer.length?q.answer.map((t,i)=>i?t:{...t,n:t.n+(t.n>0?1:-1)}):[{n:1,x:0,y:0}]);
      }
      assert.equal(P.diagnose(q,right).kind,'correct');
      const report=P.diagnose(q,wrong);
      assert.equal(report.kind,q.mode==='number'?'target':'coefficient');
      for(const T of [zh=>zh,(zh,en)=>en]){
        const html=printed+P.feedback(q,wrong,report,T);
        assert.doesNotMatch(html,/NaN|undefined|\+\s*−|\*\*|×\s*−|<sup>0/);
      }
    }
    assert.ok(seen.size>75,kind);
  }
});
test('P63k · two identical products are both required, but must be collected',()=>{
  const {square,leaf,T,raw,simplify}=PolynomialOperations;
  const node=square(leaf(T(1,1),T(-3,0,1))),q={type:'square',mode:'expression',node,answer:simplify(raw(node))};
  const report=P.diagnose(q,'x²−3xy+9y²');
  assert.equal(report.expected,-6);
  assert.equal(report.actual,-3);
  assert.equal(P.diagnose(q,'x²−3xy−3yx+9y²').kind,'uncollected');
  assert.equal(P.diagnose(q,'9y²−6yx+x²').kind,'correct');
  for(const x of ['0x+x²−6xy+9y²','(x-3y)²','alert(1)','x**2'])assert.equal(P.diagnose(q,x).kind,'format');
});
