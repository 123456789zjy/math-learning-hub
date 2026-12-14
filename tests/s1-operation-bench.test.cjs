const test=require('node:test');
const assert=require('node:assert/strict');
const N=require('../assets/shared/number-engine.js');
const M=require('../labs/s1/chapter-01/1.4-mixed-operations/operations.js');
require('../assets/shared/math-renderer.js');
const Q=require('../assets/shared/s1-foundations-questions.js');
test('every permitted order preserves each value, independent groups may commute',()=>{
  function routes(s,answer){
    const tree=M.build(s);
    assert.deepEqual(tree.value,answer);
    if(tree.leaf)return 1;
    return M.nodes(tree).filter(M.ready).reduce((sum,t)=>sum+routes(M.reduce(s,t.path),answer),0);
  }
  const expected=['17','18','16','32','10','1/10','1/2','13/15','23/24','4/5'];
  expected.forEach((v,i)=>assert.ok(routes(M.start(i),N.parse(v))>=(i===4?2:1)));
  assert.throws(()=>M.reduce(M.start(),'r'),/pending/);
  assert.throws(()=>M.regroup(M.start(),1,1),/group/);
  assert.throws(()=>M.build({...M.start(2),values:['1','1/0','2']}),/zero/);
  assert.throws(()=>M.build({...M.start(2),values:['1','0','2']}),/zero/);
  assert.throws(()=>M.build({...M.start(1),values:['2','5','1','1']}),/negative/);
  assert.equal(M.decimal(N.frac(1,3)),null);
  assert.equal(M.decimal(N.frac(1,8)),'0.125');
});
test('a single pair of brackets changes scope, never the operands',()=>{
  for(let a=0;a<=10;a++)for(let b=0;b<=10;b++)for(let c=0;c<=10;c++){
    const values=[a,b,c].map(String);
    const s={...M.start(),values};
    assert.deepEqual(M.build(s).value,N.frac(a+b*c));
    assert.deepEqual(M.build(M.regroup(s,0,1)).value,N.frac((a+b)*c));
    assert.deepEqual(M.build(M.regroup(s,1,2)).value,N.frac(a+b*c));
    if(b*c){
      const d={...M.start(2),values};
      assert.deepEqual(M.build(d).value,N.frac(a*c,b));
      assert.deepEqual(M.build(M.regroup(d,1,2)).value,N.frac(a,b*c));
    }
  }
});
test('teacher practice from displayed quantities, no negative answer before chapter 2',()=>{
  let seed=1214;const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const counts={};
  for(const id of ['1.3','1.4'])for(let level=0;level<3;level++)for(let i=0;i<1200;i++){
    const q=Q.build(id,level,rand);
    let expected,template;
    const [a,b,c,d,e]=q.markup.match(/\d+(?:\.\d+)?/g).map(Number);
    if(id==='1.3'){
      const nums=q.markup.split(', ').map(Number),l=q.prompt[1].includes('L.C.M.')||level===2;
      let n=l?1:Math.min(...nums);
      while(!nums.every(x=>l?n%x===0:x%n===0))n+=l?1:-1;
      expected=n;template=nums.length+'-'+l+'-'+level;
      assert.ok(q.diagnose('0')[1].includes('positive'));
    }else{
      template=q.markup.replace(/[^×÷+−\[\]()]/g,'');
      if(level===2){
        expected=a+b*d/(c*e);
      }else{
        expected={'×÷':a*b/c,'÷×':a/b*c,'+−':a+b-c,'(+)×':(a+b)*c,'÷[×(−)]':a/(b*(c-d))}[template];
      }
    }
    counts[template]=(counts[template]||0)+1;
    assert.ok(expected>=0&&Math.abs(Number(q.answer[0])/Number(q.answer[1])-expected)<1e-9,q.markup);
    assert.ok(Q.grade(q,q.answer[0]*2n+'/'+(q.answer[1]*2n)));
  }
  assert.equal(Object.keys(counts).length,11);
  assert.ok(Math.min(...Object.values(counts))>=100);
});
