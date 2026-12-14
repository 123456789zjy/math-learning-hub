// Reconstruct the task from its rendered notation. The answer and the
// generator's internal arithmetic are not used to obtain the reference result.
const test=require('node:test');
const assert=require('node:assert/strict');
const {exact}=require('./s1-sequence-review.cjs');
const bank=require('../assets/shared/s1-foundations-questions');
const arithmetic=html=>html.replaceAll('<i>','').replaceAll('</i>','')
  .replaceAll('−','-').replace(/<sup>2<\/sup>/g,'²')
  .replace(/<span class="frac"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/span>/g,'(($1)÷($2))');
const value=(html,k=0)=>{
  const expr=arithmetic(html)
    .replace(/([0-9n])(?=[xn(])/g,'$1×')
    .replace(/[xn]/g,'('+k+')').replace(/(\(-?\d+\)|\d+)²/g,'($1×$1)');
  return exact(expr);
};
function checkPair(a,b,expected=true){
  assert.equal(a[0]*b[1]===a[1]*b[0],expected,a+' / '+b);
}
function checkNumber(q,pair){
  assert(bank.grade(q,(pair[0]*3)+'/'+(pair[1]*3)));
  assert(!bank.grade(q,(pair[0]+1)+'/'+pair[1]));
  checkPair(value(q.steps.split(' = ').at(-1)),pair);
}
let seed=141203;
const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
test('3.1 both directions and grouping, non-equivalence witnessed at x=1',()=>{
  for(let level=0;level<=2;level++){
    const stats=[0,0];
    for(let i=0;i<3200;i++){
      const q=bank.build('3.1',level,rnd);
      const [z,e]=q.prompt,constants=t=>t.match(/\d+/g).map(Number);
      const [a,b]=constants(e);assert.deepEqual(constants(z),constants(e));
      const reverse=[!e.startsWith('Subtract x'),!e.startsWith('Divide x'),e.startsWith('Divide x')][level];
      assert.equal(reverse,[z.startsWith('從 x'),!z.startsWith('把 x'),z.startsWith('把 x')][level]);
      stats[+reverse]++;
      const ref=[[reverse?1-a:a-1,1],reverse?[a,1]:[1,a],reverse?[1+a*b,a]:[a+1,b]][level];
      assert.equal(new Set(q.options).size,2);
      const solutions=q.options.map(opt=>value(opt,1));
      checkPair(solutions[0],solutions[1],false);
      solutions.forEach(([n,d],idx)=>assert.equal(bank.grade(q,idx),n*ref[1]===d*ref[0]));
      for(const x of [1,2,-3])for(const step of q.steps.split(' = '))checkPair(value(step,x),value(q.options[q.answer],x));
    }
    assert(stats.every(n=>n>=1000));
  }
});
test('3.2 every x given the same signed value, all displayed steps agree',()=>{
  for(let level=0;level<=2;level++){
    const stats=[0,0];
    for(let i=0;i<3200;i++){
      const q=bank.build('3.2',level,rnd);
      const [,expr,input]=arithmetic(q.markup).match(/^y = (.+?)\s+x = (-?\d+)$/);
      const answer=value(expr,+input);
      stats[+(expr.split('x').length===3)]++;
      checkNumber(q,answer);
      checkPair(value(q.steps.split(' = ')[1]),answer);
    }
    assert(level?stats.every(n=>n>=1000):stats[0]===3200);
  }
});
test('3.3 positions, general term and operations on two target values',()=>{
  const seen=new Map();
  for(let level=0;level<=2;level++)for(let i=0;i<8400;i++){
    const q=bank.build('3.3',level,rnd);
    const [intro,problem]=q.markup.split('<br>');
    const term=intro.split(' = ')[1];
    const at=k=>{const [p,d]=value(term,k);assert.equal(p%d,0);return p/d};
    const line=problem?.match(/a<\/i><sub>(\d+)<\/sub> ([×+−]) <i>a<\/i><sub>(\d+)<\/sub>/);
    const [k,symbol,j]=line?line.slice(1):[q.prompt[1].match(/term (\d+)/)[1]];
    const m=at(k),n=j?at(j):null;
    const key=level+':'+(symbol??(level===2?'single':term));
    seen.set(key,(seen.get(key)||0)+1);
    checkNumber(q,[symbol==='×'?m*n:symbol==='−'?m-n:symbol==='+'?m+n:m,1]);
    for(const working of q.steps.split('<br>').slice(0,j?2:1)){
      const [label,substitution,result]=working.split(' = ');
      const position=label.match(/<sub>(\d+)<\/sub>/)[1];
      checkPair(value(substitution),[at(position),1]);assert.equal(+result,at(position));
    }
  }
  assert.equal(seen.size,8);
  assert([...seen.values()].every(count=>count>=1000));
});
