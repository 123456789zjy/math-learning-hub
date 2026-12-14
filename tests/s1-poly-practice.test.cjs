const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/algebra');
require('../labs/s1/chapter-06/6.1-polynomials/questions');
const A=Algebra,Q=PolynomialQuestions;
function check(q){
  const terms=q.terms;
  const degree=t=>'x'.repeat(t.x).length+'y'.repeat(t.y).length;
  const degs=terms.map(degree),top=Math.max(...degs);
  const ids=terms.map((_,i)=>i);
  const ordered=order=>{
    const expected=order.map(id=>terms[id][q.axis]*q.dir);
    return expected.every((k,i)=>!i||k>=expected[i-1]);
  };
  function number(n,d=1){
    assert.ok(Q.grade(q,2*n+'/'+(2*d)));
    for(const input of ['',' ','0/0','9/00','2+1','x','2.0','-2/-3',String(n+d)+'/'+d])
      assert.equal(Q.grade(q,input),false);
  }
  switch(q.type){
  case 'monomial': case 'polynomial':{
    const yes=q.kind!==4&&(q.type==='polynomial'||terms.length===1);
    assert.equal(Q.grade(q,yes),true);assert.equal(Q.grade(q,!yes),false);
    assert.equal(Q.classification(q).includes('marked'),false);
    break;
  }
  case 'coefficient':{
    const t=terms[q.highlight];assert.ok(t.x||t.y);number(t.n,t.d);break;
  }
  case 'count': number(terms.length);break;
  case 'monoDegree':case 'polyDegree':number(top);break;
  case 'order':case 'mixedOrder':{
    assert.ok(!ordered(ids));assert.equal(Q.grade(q,ids),false);
    const order=ids.slice().sort((i,j)=>q.dir*(terms[i][q.axis]-terms[j][q.axis]));
    assert.ok(Q.grade(q,order));
    for(let i=1;i<order.length;i++){
      const trial=order.slice();
      [trial[i-1],trial[i]]=[trial[i],trial[i-1]];
      assert.equal(Q.grade(q,trial),ordered(trial));
    }
    break;
  }
  case 'select':case 'diagnose':{
    const picked=ids.filter(i=>q.labels?q.labels[i]!==degs[i]:degs[i]===top);
    assert.ok(Q.grade(q,picked.reverse()));
    assert.ok(!Q.grade(q,picked.slice(1)));break;
  }
  case 'substitute':case 'mixedValue':{
    let sum=0;
    for(const t of terms){
      let n=t.n;
      for(const k of ['x','y'])for(let i=0;i<t[k];i++)n*=q.values[k];
      sum+=n/t.d;
    }
    number(sum);break;
  }
  case 'construct':
    for(let x=0;x<=q.target;x++){
      assert.equal(Q.grade(q,A.term(q.coefficient,x,q.target-x)),x>0&&x<q.target);
      assert.ok(!Q.grade(q,A.term(-q.coefficient,x,q.target-x)));
    }
    break;
  default: assert.fail(q.type);
  }
}
for(const level of [0,1,2]){
  test('P61f · independent checks, seed '+(146110+level)+', 400 draws per type, level '+level,()=>{
    let state=146110+level;
    const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
    const types=Object.keys(Q.templates).filter(k=>Q.templates[k][0]===level);
    for(const type of types)for(let i=0;i<400;i++)check(Q.generate(type,random));
  });
}
