const test=require('node:test');
const assert=require('node:assert/strict');
require('../assets/algebra');
require('../assets/polynomial-operations');
require('../assets/polynomial-validator');
const B=require('../labs/s1/chapter-06/6.2-addition-and-subtraction/brackets.js');
const A=Algebra,M=PolynomialOperations,V=PolynomialValidator;

// Independently read the actual intermediate line as a sum with bounded
// integer powers, parentheses and brackets. No JS evaluation.
function read(line){
  const source=line.replace(/<sup>(\d)<\/sup>/g,'^$1').replace(/<[^>]*>|\s/g,'');
  let pos=0;
  const parse=(end='',mult=1)=>{
    const out=[];
    while(pos<source.length&&source[pos]!==end){
      let scale=mult;
      if(source[pos]==='−'){scale*=-1;pos++;}
      else if(source[pos]==='+')pos++;
      else assert.equal(out.length,0,'missing sign in '+source);
      const close={'[':']','(':')'}[source[pos]];
      if(close){pos++;out.push(...parse(close,scale));}
      else{
        const match=/^(\d*)(x(?:\^\d)?)?(y(?:\^\d)?)?/.exec(source.slice(pos));
        assert.ok(match[0],source+' @'+pos);
        pos+=match[0].length;
        const power=i=>match[i]?Number(match[i][2]||1):0;
        out.push(A.term(scale*Number(match[1]||1),power(2),power(3)));
      }
    }
    if(end)assert.equal(source[pos++],end,'unbalanced bracket');
    return out;
  };
  return parse();
}
function original(s){
  const leaf=n=>M.leaf(...s.source.filter(t=>t.row===n).map(t=>t.term));
  const a=s.first<0?M.subtract(M.leaf(),leaf(0)):leaf(0);
  const b=s.nested?(s.inner>0?M.sum:M.subtract)(leaf(1),leaf(2)):leaf(1);
  return (s.outer>0?M.sum:M.subtract)(a,b);
}
function verify(s){
  const expr=original(s);
  const rendered=B.equality(s);
  assert.ok(V.equivalent(expr,read(rendered)),rendered);
  const result=B.solution(s);
  assert.ok(V.equivalent(expr,result));
  assert.ok(result.every(x=>x.n!==0));
  assert.ok(A.ordered(result,s.view.axis,-1));
  const rest=[1,2].flatMap(row=>B.pending(s,row));
  const cols=B.keys(s).flatMap(k=>B.column(s,k));
  assert.ok(V.equivalent(expr,cols.concat(rest.map(t=>B.effective(s,t)))));
  assert.equal(rest.length+s.released.length,s.source.filter(t=>t.row).length);
}
const numeric=s=>B.solution(s).map(t=>[t.n,t.x,t.y]);
test('P62c–e: original conditions, nested signs, missing powers and descending variable',()=>{
  const s=B.initial('addition');
  assert.deepEqual(numeric(s),[[3,2,0],[-2,0,0]]);
  B.take(s,['0:1','0:1']);verify(s);
  s.outer=-1;verify(s);
  assert.deepEqual(numeric(s),[[1,2,0],[6,1,0],[-6,0,0]]);
  const n=B.initial('nested');
  B.take(n,['1:1']);verify(n);
  assert.deepEqual(numeric(n),[[1,2,0],[4,1,0],[-7,0,0]]);
  n.inner=1;
  assert.deepEqual(numeric(n),[[1,2,0],[8,1,0],[-5,0,0]]);
  const d=B.initial('subtract',1);
  d.view.axis='y';
  assert.deepEqual(numeric(d),[[3,0,2],[-3,1,1],[4,2,0]]);
  assert.deepEqual(numeric(B.initial('nested',3)),[[6,1,0],[3,0,0]]);
  assert.deepEqual(numeric(B.initial('subtract',4)),[]);
});
test('P62c–e: every extraction subset, each bracket sign, first sign and two inner representations',()=>{
  let count=0;
  for(const scene of ['subtract','nested'])for(let index=0;index<5;index++){
    const start=B.initial(scene,index);
    const ids=start.source.filter(t=>t.row).map(t=>t.id);
    for(let subset=0;subset<2**ids.length;subset++){
      const s=structuredClone(start);
      B.take(s,ids.filter((_,i)=>subset&(1<<i)).reverse());
      for(s.first of [1,-1])for(s.outer of [1,-1])for(s.inner of s.nested?[1,-1]:[1]){
        for(s.opened of s.nested?[true,false]:[false]){
          for(s.collected of [[],B.keys(s)]){
            verify(s);
            count++;
          }
        }
      }
    }
  }
  console.log('Partial equations independently parsed and checked',count);
});
test('P62c–e: 1,800 reproducible coefficient, reveal, order and group variations',()=>{
  let seed=146203;
  const random=n=>((seed=(1664525*seed+1013904223)>>>0)%65537)%n;
  const pick=()=>random(2)?1:-1;
  for(let i=0;i<1800;i++){
    const s=B.initial(['addition','subtract','nested'][i%3],random(5));
    for(const x of s.source)x.term.n=pick()*(1+random(9));
    s.first=pick();s.outer=pick();s.inner=pick();
    s.view.axis=pick()===1?'x':'y';
    s.opened=!!random(2);
    const remaining=s.source.filter(t=>t.row).map(t=>t.id);
    while(remaining.length){
      const [id]=remaining.splice(random(remaining.length),1);
      B.take(s,[id]);
      s.collected=B.keys(s).filter(()=>random(2));
      verify(s);
    }
    const once={...s,released:[],collected:[]};
    B.take(once,once.source.map(i=>i.id));
    assert.deepEqual(numeric(s),numeric(once));
  }
});
