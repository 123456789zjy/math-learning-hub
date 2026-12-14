const assert=require('node:assert/strict');
const fs=require('node:fs');
const N=require('../assets/shared/number-engine');
require('../assets/shared/math-renderer');
const Q=require('../assets/shared/s1-foundations-questions');
const F=N.frac;
assert.deepEqual(N.factors(1),[1]);
assert.deepEqual(N.primes(1),[]);
assert.deepEqual(N.primes(4).concat(N.primes(9)).sort(),N.primes(6).concat(N.primes(6)).sort());
assert.deepEqual(N.missing([1,7,2,8],1,[8]),[1,3,5,7,9]);
assert.deepEqual(N.missing([1,2],0,[2]),[1,2,3,4,5,6,7,8,9]);
assert.deepEqual(N.missing([1,8],1,[6],1),[]);
assert(Q.grade({kind:'list',answer:[2,2,2,3]},'2^3,3'));
assert(!Q.grade({kind:'digits',answer:[2]},'2^1'));
assert.equal(N.hcf([12,18,24]),6);
assert.equal(N.lcm([12,18,24]),72);
const tree=N.node;
assert.deepEqual(N.value(tree('×',tree('÷',F(48),F(6)),F(2))),F(16));
assert.deepEqual(N.value(tree('+',tree('−',F(18),F(6)),F(2))),F(14));
assert.deepEqual(N.calc('+',N.parse('0.1'),N.parse('0.2')),F(3,10));
assert.deepEqual(N.calc('÷',F(2,3),F(3,4)),F(8,9));
assert.equal(N.parse('1/0'),null);
assert.equal(N.parse('3**2'),null);
assert.equal(Math.sign(0),0);
assert.equal(0%2,0);
assert(-8<-3);
assert.deepEqual(N.calc('+',F(-3),F(3)),F(0));
assert.deepEqual(N.calc('−',F(2),F(-3)),F(5));
assert.deepEqual(N.calc('×',F(-2),F(-4)),F(8));
assert.throws(()=>N.calc('÷',F(0),F(0)),RangeError);
assert.deepEqual(N.calc('÷',F(0),F(-4)),F(0));
assert.deepEqual(N.calc('×',F(-3),F(-3)),F(9));
assert.deepEqual(N.dotCount('triangle',1),1);
for(let i=1;i<=12;i++)assert.equal(N.dotCount('triangle',i),Array.from({length:i},(_,j)=>j+1).reduce((a,b)=>a+b));
assert.equal(N.dotCount('linear',1,3,2),5);
assert.equal(N.dotCount('odd',1),1);
assert.equal(N.dotCount('even',1),2);
const eq=[2,4,0,-2].map(v=>F(v));
let transformed=eq;
for(const [op,k] of [['+',5],['−',4],['×',-2],['÷',3]]){
  transformed=N.transform(transformed,op,F(k));
  assert.deepEqual(N.solve(transformed),F(-3));
}
assert.equal(N.transform(eq,'×',F(0)),null);
assert.equal(N.transform(eq,'÷',F(0)),null);
assert.deepEqual(N.solve([5,7,0,7].map(v=>F(v))),F(0));
assert.deepEqual(N.solve(N.readEquation('2(3x+5)=40')),F(5));
assert.deepEqual(N.solve(N.readEquation('20−3x=5')),F(5));
assert.deepEqual(N.solve(N.readEquation('3x÷2=7.5')),F(5));
for(const input of ['x=x','2x*x=4','x/x=1','3x/0=5','x=1=2','x+1'])assert.equal(N.readEquation(input),null,input);

const examples=[];
let seed=261126;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(const [chapter,count] of [4,3,3,2].entries())for(let i=1;i<=count;i++){
  const section=(chapter+1)+'.'+i;
  for(let level=0;level<3;level++)for(let sample=0;sample<100;sample++){
    const q=Q.build(section,level,random);
    assert(q.verified&&q.prompt.length===2&&q.steps!==null);
    const model=q.kind==='equation'?q.markup[1].match(/\d+/g).map(Number):null;
    const exact=q.kind==='number'?q.answer.join('/'):model?`${model[0]}x + ${model[1]} = ${model[2]}`:q.answer;
    assert(Q.grade(q,exact),section+' '+level);
    if(q.kind==='number')assert(!Q.grade(q,(q.answer[0]+1n)+'/'+q.answer[1]));
    if(model){
      const [rate,fee,total]=model;
      assert(Q.grade(q,`${total} = ${fee} + ${rate} × x`));
      assert(Q.grade(q,`${total} − ${fee} = ${rate}x`));
      assert(Q.grade(q,`${fee} = ${total} - x*${rate}`));
      assert(!Q.grade(q,'x='+q.answer.join('/')));
      assert(!Q.grade(q,`${rate}x = ${total-fee}`));
      assert(!Q.grade(q,`${rate}x + ${fee+1} = ${total}`));
    }
    if(q.kind==='order')assert(!Q.grade(q,exact.slice().reverse()));
    if(q.kind==='digits'||q.kind==='list'){
      assert(Q.grade(q,exact.slice().reverse()));
      assert(!Q.grade(q,exact.concat(99)));
    }
    if(q.kind==='digits'&&section==='1.1'){
      // Independently solve from what the teacher can project in either language.
      assert.match(q.markup,/^\d*□\d*$/);
      for(const [index,prompt] of q.prompt.entries()){
        assert.match(prompt,index?/whole number/:/整個數/);
        const tests=prompt.match(/\d+/g).map(Number);
        assert.equal(tests.length,level);
        const trials=[];
        for(let digit=0;digit<=9;digit++){
          const number=q.markup.replace('□',digit);
          if(number.startsWith('0'))continue;
          if(/奇數|odd/.test(prompt)&&number%2===0)continue;
          if(/偶數|even/.test(prompt)&&number%2!==0)continue;
          if(tests.every(divisor=>number%divisor===0))trials.push(digit);
        }
        assert.deepEqual(q.answer,trials,prompt);
      }
    }
    if(sample<5)examples.push(q);
  }
}
if(process.argv[2])fs.writeFileSync(process.argv[2],JSON.stringify(examples,(_,v)=>typeof v==='bigint'?String(v):v,2)+'\n');
console.log('36 section/level templates × 100 = 3,600 seeded questions; exact arithmetic, divisibility and equation regressions passed.');
