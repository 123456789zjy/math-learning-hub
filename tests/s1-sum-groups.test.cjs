const assert=require('node:assert/strict'), test=require('node:test');
require('../assets/algebra');require('../assets/polynomial-operations');
const G=require('../labs/s1/chapter-06/6.2-addition-and-subtraction/groups');
const term=i=>'term:'+i;
const members=s=>[...s.loose,...s.groups,...s.gone];
function verify(s){
  const tally=members(s).flat().sort((a,b)=>a-b);
  assert.deepEqual(tally,s.items.map((_,i)=>i));
  for(const g of members(s)){
    const terms=g.map(id=>s.items[id]);
    if(terms.length>1){
      for(const t of terms)assert.equal([...t.letters].sort().join(''),[...terms[0].letters].sort().join(''));
    }
    if(terms.every(t=>t.n!=null&&t.d===1)){
      const total=G.total(s,g);
      assert.equal(total.n,terms.reduce((v,t)=>v+t.n,0));
      assert.equal(s.gone.includes(g),!total.n&&!s.groups.includes(g));
    }
  }
}
test('P62a like factors, third summand, split after changing factors',()=>{
  const a=G.initial('group');const act=(i,j)=>G.join(a,'group',i,j);
  assert.equal(act(term(0),term(2)),false);
  assert.equal(a.error.kind,'mismatch');verify(a);
  act(term(0),'new-pile');act(term(0),'new-pile');
  act('pile:1','pile:0');assert.deepEqual(a.groups,[[0,1]]);
  G.revise(a,0,-9,'xxy');assert.equal(G.total(a,a.groups[0]).n,-11);
  G.revise(a,0,-9,'xyy');assert.equal(a.error.kind,'detached');
  act(a.pick,term(0));act(term(0),term(1));verify(a);
  assert.deepEqual(a.groups,[[1],[2,0],[4,3]]);
  const f=G.initial('group',1);
  assert.ok(G.alike(f.items[0],f.items[1]));
  assert.ok(!G.alike(f.items[1],f.items[2]));
  assert.ok(!G.join(f,'group',term(2),'new-pile'));
  assert.ok(G.join(f,'group',term(0),term(1)));
  assert.equal(G.total(f,f.groups[0]),null);verify(f);
  const abc=G.initial('group',2);
  assert.ok(G.alike(abc.items[0],abc.items[1]));
  assert.ok(!G.alike(abc.items[0],abc.items[2]));
  const triple=G.initial('group',3);
  G.join(triple,'group',term(0),term(1));
  G.join(triple,'group',term(0),'pile:0');verify(triple);
  assert.equal(G.total(triple,triple.groups[0]).n,2);
});
test('P62b all directed orders of three summands over the editable range',()=>{
  const values=Array.from({length:19},(_,i)=>i-9).filter(Boolean);
  let count=0;
  for(const a of values)for(const b of values)for(const c of values){
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)if(i!==j){
      const s=G.initial('combine',1);
      [a,b,c].forEach((n,id)=>G.revise(s,id,n,'xx'));
      G.join(s,'combine',term(i),term(j));verify(s);
      if(s.loose.length===2)G.join(s,'combine',term(0),term(1));
      assert.equal(s.loose.length,(a+b+c)===0?0:1);
      if(s.loose.length){
        const t=G.total(s,s.loose[0]);
        assert.deepEqual([t.n,t.x,t.y],[a+b+c,2,0]);
      }
      verify(s);count++;
    }
  }
  assert.equal(count,34992);
});
test('P62b cancelled terms return on editing and yx remains equivalent to xy',()=>{
  const s=G.initial('combine',2);
  assert.ok(!G.join(s,'combine',term(0),term(2)));
  assert.ok(!G.revise(s,2,0,'xy'));assert.ok(!G.revise(s,2,10,'xy'));
  G.revise(s,2,2,'xy');
  G.join(s,'combine',term(0),term(1));
  G.join(s,'combine',term(0),term(1));assert.equal(s.loose.length,0);
  G.revise(s,2,1,'xy');verify(s);
  assert.equal(G.total(s,s.loose[0]).n,-1);
  G.revise(s,1,-4,'yx');verify(s);assert.equal(s.loose.length,0);
});
