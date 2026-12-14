const test=require('node:test');
const assert=require('node:assert/strict');
const N=require('../assets/shared/number-engine.js');
const M=require('../labs/s1/chapter-03/3.3-sequences/pattern.js');

test('Count every assembled figure by rows, including four possible corner choices',()=>{
  let count=0;
  for(const kind of ['odd','even','square','triangle','linear']){
    for(let position=1;position<=9;position++)for(let a=1;a<=5;a++)for(let b=0;b<=7;b++){
      const start={kind,position,a,b,added:[]};
      const g=M.board(start);
      assert.equal(g.fixed.size,Number(M.term(kind,position,a,b)[0]));
      const n=position+1;
      const side=kind==='square'?position+n:kind==='triangle'?n:kind==='linear'?a:2;
      assert.equal(g.need,side);
      const choices=kind==='square'?[[0,0],[0,1],[1,0],[1,1]]:[[1,1]];
      for(const [top,left] of choices){
        const newCells=[];
        for(let i=top;i<top+n;i++)for(let j=left;j<left+(kind==='square'?n:side);j++){
          if(kind!=='square'&&i!==n)continue;
          if(!g.fixed.has(i+','+j))newCells.push(i+','+j);
        }
        assert.equal(newCells.length,side);
        assert(M.board({...start,added:newCells}).complete);
        assert(!M.board({...start,added:newCells.slice(1)}).complete);
        assert(!M.board({...start,added:['0,'+(g.width-1),...newCells.slice(1)]}).complete||kind==='square');
        count++;
      }
    }
  }
  assert.equal(count,2880);
});
test('Overlapping strip corners count once. Wrong positions with the right count must not pass.',()=>{
  const s={kind:'square',position:3,added:[]};
  s.added=M.stroke(M.board(s),'0,0','0,0','row');
  assert.equal(s.added.length,4);
  assert.deepEqual(M.stroke(M.board(s),'0,0','0,0','row'),[]);
  const extra=M.stroke(M.board(s),'0,0','0,0','col');
  assert.equal(extra.length,3);
  s.added.push(...extra);
  assert(M.board(s).complete);
  s.added[0]='4,2';
  assert(!M.board(s).complete);
});
test('Matching two copies preserves their counts and covers precisely all grid positions',()=>{
  for(let n=1;n<=9;n++)for(let x=0;x<=n+2;x++)for(let y=-1;y<=1;y++)for(const turned of [false,true]){
    const {original,clone,complete}=M.pair(n,x,y,turned);
    const count=n*(n+1)/2;
    assert.equal(original.length,count);assert.equal(clone.length,count);
    assert.equal(complete,x===1&&y===0&&(turned||n===1));
    if(complete){
      const occupied=new Set([...original,...clone].map(p=>p.join(',')));
      for(let r=0;r<n;r++)for(let c=0;c<=n;c++)assert(occupied.has(r+','+c));
    }
  }
});
test('A prefix allows multiple continuations. A further observation can reject one.',()=>{
  assert.equal(M.step([2,4],'add',2,2),6);
  assert.equal(M.step([2,4],'times',2,2),8);
  assert.equal(M.mismatch([2,4],'times',2,2),null);
  assert.equal(M.mismatch([2,4,6],'times',2,2),2);
  assert.equal(M.mismatch([2,4,6],'add',2,2),null);
  assert.equal(M.step([10,6,2],'add',-4,2),-2);
  assert.equal(M.step([1,1,2,3,5],'sum'),8);
  assert.equal(M.mismatch([.5,2,8,32],'times',2,4),null);
});
test('Exact position substitution via repeated addition and fraction cross products',()=>{
  for(let p=-9;p<=9;p++)for(let q=-12;q<=60;q++){
    let expected=q;
    for(let i=1;i<=100;i++){
      expected+=p;
      assert(N.same(M.term('linear',i,p,q),N.frac(expected)));
    }
  }
  for(let n=1;n<=100;n++){
    const [x,y]=M.term('fraction',n);
    assert.equal(x*BigInt(n+1),BigInt(n)*y);
  }
  for(const n of [-1,0,2.5,101,NaN])assert.throws(()=>M.term('linear',n,2,4));
});
