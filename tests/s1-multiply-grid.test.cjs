'use strict';
const {test}=require('node:test'),a=require('node:assert/strict');
require('../assets/algebra');
require('../assets/polynomial-operations');
require('../labs/s1/chapter-06/6.3-multiplication/grid');
const G=ProductGrid;
function verify(s){
  const seen=new Set();
  for(const pack of s.packs){
    const total=G.value(s,pack);
    let n=0;
    for(const id of pack){
      a.ok(!seen.has(id));
      seen.add(id);
      const [i,j]=id.split(':'),l=s.left[i],r=s.top[j];
      a.equal(total.x,l.x+r.x);a.equal(total.y,l.y+r.y);
      n+=l.n*r.n;
    }
    a.equal(total.n,n);
  }
  // Value check uses both unsimplified factors, with outstanding cells
  // included once exactly as they are on the board.
  const terms=s.packs.map(pack=>G.value(s,pack));
  for(const id of G.keys(s))if(!seen.has(id))terms.push(G.value(s,[id]));
  for(const [x,y] of [[0,0],[1,1],[-2,3],[3,-2],[1,0]]){
    const evalAt=rs=>rs.reduce((n,t)=>n+t.n*x**t.x*y**t.y,0);
    a.ok(evalAt(terms)===evalAt(s.left)*evalAt(s.top));
  }
  if(s.linked)a.deepEqual(s.left,s.top);
}
test('P63d–f source identity survives arbitrary pairing order, transposition and edits, seed 146303',()=>{
  let seed=146303;
  const pick=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/2**32*n);};
  for(const scene of ['grid','square','distribute']){
    for(let i=0;i<500;i++){
      const s=G.initial(scene,i),pool=G.keys(s);
      while(pool.length){
        const [id]=pool.splice(pick(pool.length),1);
        G.fill(s,[id,id]);
        const row=s.packs.length-1;
        for(let j=0;j<row;j++)if(G.merge(s,row,j))break;
        verify(s);
      }
      a.equal(s.packs.flat().length,s.left.length*s.top.length);
      G.transpose(s);verify(s);
      for(let n=0;n<6;n++){
        const axis=pick(2)?'left':'top',field=['n','x','y'][n%3];
        G.changeTerm(s,axis,pick(s[axis].length),field,field==='n'?(pick(2)?-1:1)*(1+pick(9)):pick(6));
        verify(s);
      }
    }
  }
});
test('P63d two negative factors and absent letters in the trace',()=>{
  const s=G.initial('distribute');
  a.match(G.trace(s,'0:1'),/\(−2\) × \(−2\)\].*<sup>2<\/sup>/);
  a.match(G.trace(s,'0:2'),/= −6<i>x<\/i>/);a.doesNotMatch(G.trace(s,'0:2'),/<sup>0|\+ 0/);
  G.fill(s,['0:0','0:1','0:2']);
  s.top[2].n*=-1;
  a.deepEqual(s.packs.map(p=>G.value(s,p).n),[-6,4,6]);
});
test('P63e unlike letters remain separate and a changed index splits the correct group',()=>{
  const s=G.initial('grid');G.fill(s,['0:1','1:0','0:2']);
  a.equal(G.merge(s,0,2),false);
  a.ok(G.merge(s,1,0));a.equal(G.value(s,s.packs[0]).n,3);
  a.ok(G.changeTerm(s,'left',0,'x',2));a.equal(s.packs.length,3);
  verify(s);
});
test('P63f mirror cells remain independent through cancellation and sign edits',()=>{
  const s=G.initial('square');G.fill(s,['0:1','1:0','0:1']);
  a.equal(s.packs.length,2);a.ok(G.merge(s,0,1));
  a.equal(G.value(s,s.packs[0]).n,12);
  G.changeTerm(s,'top',1,'n',-3);a.equal(G.value(s,s.packs[0]).n,-12);
  s.linked=false;G.changeTerm(s,'top',1,'n',3);a.equal(G.value(s,s.packs[0]).n,0);
  G.fill(s,G.keys(s));a.equal(s.packs.flat().length,4);verify(s);
});
