const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../assets/shared/math-renderer');
require('../assets/algebra');
require('../labs/s1/chapter-06/6.1-polynomials/questions');
const B=require('../labs/s1/chapter-06/6.1-polynomials/factors');

test('P61a each operation conserves its coefficient and exactly changes the intended factor count',()=>{
  const operations=[[null,'x'],[null,'y'],['x',null],['y',null],['x','y'],['y','x']];
  let checked=0;
  for(const sign of [-1,1])for(let c=1;c<=9;c++)for(let d=1;d<=6;d++)
  for(let x=0;x<=5;x++)for(let y=0;y<=5;y++){
    const t=Object.freeze({n:sign*c,d,x,y});
    for(const [from,to] of operations){
      const factors=[...'x'.repeat(x)+'y'.repeat(y)];
      const after=B.step(t,from,to);
      if((from&&!factors.includes(from))||(to&&factors.filter(z=>z===to).length===5)){
        assert.equal(after,null);
      }else{
        if(from)factors.splice(factors.indexOf(from),1);
        if(to)factors.push(to);
        assert.equal(after.n,t.n);assert.equal(after.d,t.d);
        assert.equal(Algebra.degree(after),factors.length);
        assert.equal([...factors].sort().join(''),'x'.repeat(after.x)+'y'.repeat(after.y));
        assert.deepEqual(B.step(after,to,from),t);
      }
      checked++;
    }
  }
  assert.equal(checked,23328);
});

test('P61b all reachable moves keep a single side for each variable and a unique classification',()=>{
  const start=B.initial(1).form;
  assert.equal(start.n/start.d,-4);
  const choices=['top','bottom','off','sum','product','none'];
  for(const [x,y] of [[1,0],[0,1],[2,1]]){
    const queue=[{...start,piece:{n:1,d:1,x,y}}];
    const seen=new Set();
    for(const f of queue){
      const key=f.place+f.join;
      if(seen.has(key))continue;
      seen.add(key);
      const denominator=f.place==='bottom'?['x'.repeat(x),'y'.repeat(y)].join(''):'';
      const numerator=f.place==='top'?['x'.repeat(x),'y'.repeat(y)].join(''):'';
      const product=numerator+(f.join==='product'?'x':'');
      assert.ok([...product].every(k=>!denominator.includes(k)));
      const terms=[product];
      if(f.join==='sum'){
        assert.equal(denominator,'');
        assert.notEqual(product,'x');
        terms.push('x');
      }
      assert.equal(B.category(f),denominator?'neither':terms.length===2?'many':'one');
      for(const move of choices){
        const revised=B.revise(f,move);
        if(revised)queue.push(revised);
      }
    }
    assert.equal(seen.size,x===0?8:y===0?6:7);
  }
});

test('P61b generated demonstration changes visible structure, including constants and single variables',()=>{
  let seed=6102,form=B.initial(1).form;
  const rng=()=>((seed=(1664525*seed+1013904223)>>>0)/2**32);
  const key=f=>[f.n,f.d,f.place,f.join,f.place==='off'?'':f.piece.x+','+f.piece.y].join('|');
  const found=new Set();
  for(let i=0;i<2000;i++){
    const next=B.nextExample(form,rng);
    assert.notEqual(key(form),key(next));
    assert.ok(Number.isInteger(next.n)&&next.n&&Math.abs(next.n)<=9);
    assert.ok(next.d>0&&next.d<=6&&Number.isInteger(next.d));
    assert.ok(next.piece.x||next.piece.y);
    found.add(B.category(next));
    form=next;
  }
  assert.equal(found.size,3);
});
