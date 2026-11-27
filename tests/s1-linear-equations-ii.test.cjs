const {test} = require('node:test');
const assert = require('node:assert/strict');
const model = require('../assets/s1-chapter-07.js');

function seeded(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
}
function independentValue(terms,x) {
  return terms.reduce((sum, term) => sum + Number(term.coefficient[0]) / Number(term.coefficient[1]) *
    (term.terms ? independentValue(term.terms,x) : term.variable ? x : 1), 0);
}
function verify(sides,x) {
  const difference = t => independentValue(sides[0], t) - independentValue(sides[1], t);
  assert.ok(Math.abs(difference(x)) < 1e-8);
  assert.ok(Math.abs(difference(x + 1)) > 1e-5);
}

test('five kinds of equations yield unique solutions checked by substitution and remain equivalent after scaling', () => {
  const random = seeded(409387);
  for (let kind=0;kind<5;kind++) for (let i=0;i<100;i++) {
    const {sides,answer:x}=model.makeEquation(random,kind), s=model.start(kind,sides);
    verify(sides,x);
    const cleared=model.equationAction(s,'clear');
    verify(cleared.sides,x);
    for(let side=0;side<2;side++) for(let term=0;term<sides[side].length;term++){
      assert.equal(cleared.sides[side][term].coefficient[1],1n);
      const before=independentValue([sides[side][term]],9),after=independentValue([cleared.sides[side][term]],9);
      const denominators=sides.flat().map(part=>Number(part.coefficient[1]));
      let multiplier=1;
      while(denominators.some(d=>multiplier%d))multiplier++;
      assert.ok(Math.abs(after-before*multiplier)<1e-9);
    }
    for(const factor of [-5,2,7]){
      verify(model.equationAction({...s,multiplier:factor},'divide').sides,x);
      verify(model.equationAction({...s,multiplier:factor},'multiply').sides,x);
    }
    assert.equal(model.equationAction({...s,multiplier:0},'divide').sides,sides);
    assert.equal(model.equationAction({...s,multiplier:0},'multiply').sides,sides);
  }
});

test('the mixed equation supports clearing, expanding and moving in different orders', () => {
  const s=model.start(), x=model.powerSolution(s.sides);
  assert.deepEqual(x, [13n,5n]);
  const clearThenExpand=model.transfer(model.equationAction(s,'clear'),'0:0:0','0:0');
  const expandThenClear=model.equationAction(model.transfer(s,'0:0:0','0:0'),'clear');
  const partial=model.transfer(s,'0:0:0','0:0:0');
  assert.equal(partial,s);
  const moveThenExpand=model.transfer(model.transfer(s,'0:0','1:side'),'1:2:0','1:2');
  for(const entry of [clearThenExpand,expandThenClear,moveThenExpand]){
    verify(entry.sides,13/5);
    assert.equal(entry.history.length,2);
  }
});

test('four separately seeded application families match story conditions', () => {
  for(let kind=0;kind<4;kind++){
    const random=seeded(76199+kind);
    for(let run=0;run<100;run++){
      let first=true;
      const q=model.chapter.sections[1].generate(()=>first?(first=false,(kind+.1)/4):random());
      const nums=q.prompt[1].match(/\d+/g).map(Number);
      const x=q.answer;
      if(kind===0)assert.equal(nums[0],3*(x+(q.prompt[1].includes('even')||q.prompt[1].includes('odd')?2:1)));
      if(kind===1)assert.equal(nums[2],x+nums[0]*x+nums[1]);
      if(kind===2)assert.equal(nums[3],nums[0]*x+nums[1]*(nums[2]-x));
      if(kind===3)assert.equal(x+nums[0],nums[1]*(x-nums[2]));
      assert.equal(q.grade(x),true);
      assert.equal(q.grade(x+1),false);
    }
  }
});
