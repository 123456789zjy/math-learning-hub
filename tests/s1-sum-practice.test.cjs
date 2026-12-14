'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
for(const file of ['algebra','polynomial-operations','polynomial-validator','chapter-six-questions'])require('../assets/'+file);
require('../labs/s1/chapter-06/6.2-addition-and-subtraction/practice');
const P=SumPractice;
function randomState(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);}
function coeffs(node){
  if(node.terms){
    const result={};
    for(const t of node.terms){
      const key=t.x+','+t.y;
      result[key]=(result[key]||0)+t.n;
    }
    return result;
  }
  a.ok(['+','−'].includes(node.op));
  const result=coeffs(node.left);
  for(const [key,value] of Object.entries(coeffs(node.right))){
    result[key]=(result[key]||0)+(node.op==='+'?value:-value);
  }
  return result;
}
const factor=(letter,n)=>n===0?'':letter+(n===1?'':'⁰¹²³'[n]);
function format(key,n){
  const [x,y]=key.split(',').map(Number),stem=factor('y',y)+factor('x',x);
  return (n<0?'-':'+')+(Math.abs(n)===1&&stem?'':Math.abs(n))+stem;
}
test('P62h · 6 × 600 structures, signed columns and order-independent marking',()=>{
  const rng=randomState(146206);
  for(const kind of P.levels.flat()){
    const visible=new Set();
    for(let i=0;i<600;i++){
      const q=P.generate(kind,rng);
      const printed=P.statement(q);
      visible.add(printed);
      a.doesNotMatch(printed,/NaN|undefined|\+\s*−/);
      let right,wrong;
      if(kind==='like'){
        const [u,v]=q.terms;
        right=u.x===v.x&&u.y===v.y;wrong=!right;
      }else if(kind==='unknownAdd'){
        right=String(q.node.left.terms[0].n-q.target);wrong=String(+right-1);
        a.match(printed,/<i>k<\/i><i>x<\/i>/);
      }else{
        const c=coeffs(q.node);
        const key=Object.keys(c)[0];
        const print=o=>Object.keys(o).reverse().filter(k=>o[k]).map(k=>format(k,o[k])).join('').replace(/^\+/,'')||'0';
        right=print(c);wrong=print({...c,[key]:c[key]+1});
        for(const key of Object.keys(c)){
          const [x,y]=key.split(',').map(Number);
          const trail=P.steps(q.node,{x,y});
          a.equal(trail.reduce((sum,term)=>sum+term.finish,0),c[key]);
        }
      }
      a.equal(P.diagnose(q,right).kind,'correct');
      const report=P.diagnose(q,wrong);
      a.notEqual(report.kind,'correct');
      if(q.mode==='expression')a.equal(report.expected,report.actual-1);
      for(const T of [(zh,en)=>en,(zh,en)=>zh]){
        const solution=P.feedback(q,wrong,report,T);
        a.doesNotMatch(solution,/NaN|undefined|\+\s*−|1<i>k/);
      }
    }
    a.ok(visible.size>70,kind);
  }
});
test('P62h · format versus uncollected, double negative and absent power',()=>{
  const {leaf:l,T:t,subtract:d}=PolynomialOperations;
  const q={mode:'expression',node:l(t(2,1,1),t(-5,1,1)),answer:[t(-3,1,1)]};
  for(const wrong of ['x+x','2xy−5yx','−x+x','1+2'])a.equal(P.diagnose(q,wrong).kind,'uncollected');
  for(const wrong of ['+','0x','---3yx','1/0','x^0','x^13','alert(1)','2 3x','x²++y'])a.equal(P.diagnose(q,wrong).kind,'format');
  a.equal(P.diagnose(q,'−3yx').kind,'correct');
  q.node=d(l(t(3,2)),d(l(t(2,2),t(-1,1)),l(t(1,2),t(4))));
  q.answer=[t(2,2),t(1,1),t(4)];
  const wrong=P.diagnose(q,'2x²+x−4');
  a.equal(wrong.expected,4);
  a.match(P.feedback(q,'2x²+x−4',wrong,z=>z),/−\(−\(4\)\) → 4/);
  a.equal(P.diagnose(q,'x+4+2x^2').kind,'correct');
  a.equal(P.diagnose(q,'x+4+2x^2+y').expected,0);
});
