const {test}=require('node:test'), assert=require('node:assert/strict');
require('../assets/algebra');
require('../labs/s1/chapter-06/6.1-polynomials/terms');
const A=global.Algebra, B=global.TermBench;

test('P61c signed terms, twins, capacity, remove and restore',()=>{
  const s=B.initial(2), original=structuredClone(s.terms);
  assert.equal(A.polynomialDegree(s.terms),4);
  assert.equal(B.insert(s,A.term(-1,2,2)),false);
  assert.deepEqual(s.terms,original);
  assert.ok(B.remove(s,1));
  assert.equal(A.polynomialDegree(s.terms),4);
  assert.ok(B.insert(s,s.removed.at(-1).term,true));assert.deepEqual(s.terms,original);
  assert.ok(B.insert(s,B.nextTerm(s)));
  assert.deepEqual(s.terms.filter(t=>t.x+t.y===4).map(t=>t.id),[2,4]);
  assert.ok(B.remove(s,2));assert.equal(A.polynomialDegree(s.terms),4);
  assert.ok(B.remove(s,3));assert.equal(A.polynomialDegree(s.terms),1);
  while(s.terms.length>1)assert.ok(B.remove(s,0));
  assert.equal(B.remove(s,0),false);
  while(s.removed.length)assert.ok(B.insert(s,s.removed.at(-1).term,true));
  assert.ok(B.insert(s,A.term(-1,5,5,6)));
  assert.equal(A.polynomialDegree(s.terms),10);
  assert.ok(B.insert(s,B.nextTerm(s)));
  assert.equal(B.insert(s,B.nextTerm(s)),false);
  assert.equal(new Set(s.terms.map(t=>t.id)).size,7);
});

function permutations(items){
  return items.length?items.flatMap((t,i)=>permutations(items.filter((_,j)=>i!==j)).map(list=>[t,...list])):[[]];
}
test('P61d every permutation of two tied pairs, on each axis and in both directions',()=>{
  const s=B.initial(3), terms=s.examples.mixed.original;
  for(const axis of ['x','y'])for(const dir of [1,-1]){
    const legal=[];
    for(const trial of permutations(terms)){
      const expectedIndex=trial.findIndex((t,i)=>i&&(dir===1?trial[i-1][axis]>t[axis]:trial[i-1][axis]<t[axis]));
      const copy=structuredClone(trial), {index,reference}=B.rank(trial,axis,dir);
      assert.equal(index,expectedIndex);assert.deepEqual(trial,copy);
      assert.equal(A.evaluate(trial,{x:-2,y:1}),-21);
      assert.equal(A.evaluate(reference,{x:-2,y:1}),-21);
      if(index===-1)legal.push(trial);
    }
    assert.equal(legal.length,2);
    for(const list of legal)assert.deepEqual(B.rank(list,axis,dir).reference,list);
  }
});

test('P61c,d 1600 variations preserve each ID, exact signed sum, order and highest degree',()=>{
  let seed=146103;
  const draw=n=>Math.floor((seed=(1664525*seed+1013904223)>>>0)/4294967296*n);
  const repeat=(v,n)=>Array(n).fill(v).reduce((a,b)=>a*b,1);
  for(let run=0;run<1600;run++){
    const pool=Array.from({length:36},(_,id)=>id);
    const terms=Array.from({length:1+draw(7)},(_,id)=>{
      const key=pool.splice(draw(pool.length),1)[0];
      return {...A.term((1+draw(9))*(draw(2)?1:-1),Math.floor(key/6),key%6,1+draw(6)),id};
    });
    const control=structuredClone(terms), values={x:draw(7)-3,y:draw(7)-3};
    const total=control.reduce((a,t)=>a+(60/t.d)*t.n*repeat(values.x,t.x)*repeat(values.y,t.y),0);
    const degree=Math.max(...control.map(t=>t.x+t.y));
    const i=draw(terms.length),j=draw(terms.length);
    assert.equal(B.move(terms,i,j),i!==j);
    assert.equal(terms[j].id,i);
    for(const axis of ['x','y'])for(const dir of [1,-1]){
      const result=B.rank(terms,axis,dir);
      assert.equal(A.polynomialDegree(terms),degree);
      assert.equal(A.polynomialDegree(result.reference),degree);
      for(const list of [terms,result.reference]){
        assert.deepEqual([...list].sort((a,b)=>a.id-b.id),control);
        const [n,d]=A.rationalValue(list,values);assert.equal(n*60,total*d);
      }
      assert.equal(A.ordered(result.reference,axis,dir),true);
      assert.equal(result.index===-1,A.ordered(terms,axis,dir));
    }
  }
});
