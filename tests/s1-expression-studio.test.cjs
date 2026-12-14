const assert=require('node:assert/strict');
const test=require('node:test');
const N=require('../assets/shared/number-engine.js');
require('../assets/shared/math-renderer.js');
const M=require('../labs/s1/chapter-03/3.1-introduction-to-algebra/expression.js');
test('each or once is observable in the actual items and recomputes the mass',()=>{
  for(let k=1;k<=20;k++)for(let x=1;x<=12;x++)for(let d=2;d<=9;d++){
    const per=M.mass(k,x,d,true),bundle=M.mass(k,x,d,false);
    for(const model of [per,bundle]){
      assert.equal(model.pieces.length,k);
      assert.equal(model.pieces.reduce((sum,p)=>sum+p.base+p.extra,model.wrap),model.total);
    }
    assert.equal(per.total-bundle.total,(k-1)*d);
  }
});
test('all ten scenarios agree with independent exact calculations, including undefined divisors',()=>{
  for(let x=-5;x<=12;x++)for(let y=-5;y<=12;y++)for(let a=2;a<=12;a++)for(let b=2;b<=12;b++){
    const s={a,b,x,y};
    const expected={product:[b*(a-x)],difference:[a-x],sum:[a+x],times:[a*x],quotient:[x,b],
      average:[x+a,b],reciprocal:[a,x-b],powers:[y*y,b*x*x*x],letters:[(a-x)*y],ratio:[x,y]};
    for(const [form,args] of Object.entries(expected)){
      const t=M.parse(M.goals[form]);
      const result=M.evaluate(t,s);
      if(args[1]===0)assert.equal(result,null);
      else assert.equal(result[0]*BigInt(args[1]??1),result[1]*BigInt(args[0]));
    }
  }
});
test('word order and grouping, fractional form and accidental single matches',()=>{
  const s={a:8,b:3,x:8,y:6};
  const signature=t=>M.structure(t,s);
  const parse=t=>M.parse([...t]);
  assert.equal(signature(parse('b(a−x)')),signature(parse('(a−x)×b')));
  assert.equal(signature(M.proposal([['a','+','x'],['b']])),signature(parse('(x+a)÷b')));
  assert.equal(signature(parse('y²÷(x³×b)')),signature(parse('y²÷(bx³)')));
  assert.notEqual(signature(parse('a+x÷b')),signature(parse('(x+a)÷b')));
  assert.notEqual(signature(parse('a−x')),signature(parse('x−a')));
  assert(N.same(M.evaluate(parse('a−x'),s),M.evaluate(parse('x−a'),s)));
  assert.equal(M.formula(parse('b(a−x)'),s,true),'3 × (8 − 8)');
  assert.match(M.formula(parse('y²÷(bx³)'),{...s,x:-2},true),/\(−2\)<sup>3/);
  for(const text of ['(','(x','x)','x++','x÷','a□x','a*b','a²³','<abc>','xy−','x'.repeat(20)])assert.equal(parse(text),null);
});
