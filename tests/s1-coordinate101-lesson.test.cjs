const assert=require('node:assert/strict');
const {test}=require('node:test');
const {read,lines,cards,diagonal,grouped,crossing,claim,feedback}=
  require('../labs/s1/chapter-10/10.1-rectangular-coordinates/lesson');
const M=require('../assets/shared/math-renderer');
const plane=([x,y])=>[294+32*x,230-32*y];
const en=(a,b)=>b;
function display(m,s,...shown){
  return m.render(s,{t:en,escape:M.escape,text:pair=>pair[1],visible:key=>shown.includes(key),
    button:()=>'',reveal:()=>'',select:()=>''});
}
function put(m,s,v,k=s.active){
  return m.act(m.act(s,'point',k),'coords',v);
}

test('10.1a · read and locate independently, including the axes and both scales',()=>{
  for(let x=-8;x<=8;x++)for(let y=-6;y<=6;y++){
    const a=put(read,read.initial(),'（'+x+'，'+y+'）');
    assert.deepEqual(a.points.A,[x,y]);
    assert.ok(!a.invalid);
    const projection=display(read,a,'projection');
    assert.match(projection,/data-coordinate-guides/);
    assert.doesNotMatch(projection,/data-coordinate-result/);
    const pos=x*y===0?x?'x-axis':y?'y-axis':'Origin on both axes':
      'Quadrant '+(x>0?y>0?'I':'IV':y>0?'II':'III');
    assert.ok(display(read,a,'location').includes('>'+pos+'<')||display(read,a,'location').includes('>'+pos+' ·'));
    assert.ok(!display(read,a,'position').includes(pos));
    const b=read.act(a,'step');
    assert.deepEqual(b.points.A,[2*x,2*y]);
    assert.deepEqual(read.act(b,'step').points,a.points);
    const c=read.act(b,'swap');
    assert.equal(display(read,c).includes('data-grid-point="A′"'),Math.abs(x)<=6);
    assert.deepEqual(read.move(b,'a',plane([x,y])).points.A,b.points.A);
  }
  const s=read.initial(),a=put(read,s,'(−4, −2)'),b=read.act(a,'connect');
  assert.match(display(read,b),/do not form a triangle/);
  const c=read.move(b,'b',plane([3,6]));
  assert.deepEqual(c.points.A,[-4,-2]);
  assert.equal(c.active,'B');
  assert.equal(read.restore(b,c).active,'A');
  assert.doesNotMatch(display(read,c),/do not form a triangle/);
  assert.deepEqual(read.act(read.act(c,'swap'),'connect').points.B,[3,6]);
  assert.equal(read.dropAt('a',plane([9,0]),s),false);
  assert.equal(read.dropAt('a',plane([3,-2]),s),false);
  assert.equal(read.dropAt('a',plane([-5,6]),s),true);
  assert.equal(read.dropAt('b',plane([-4,-2]),b),true,'a tap can still select a coincident B');
});

test('10.1a–d · bad drafts leave the geometry alone, including off-scale integers',()=>{
  for(const m of [read,lines,cards,diagonal]){
    const start=m.initial();
    assert.deepEqual(m.reset(m.act(start,'coords','(1,1)')),start);
    for(const v of ['(3,2','2,3)','2, ,4','2,3,4','(2.5,1)','(0,7)','(−9, 6)','<img src=x>','']){
      const next=put(m,start,v);
      assert.equal(next.invalid.draft,v);
      assert.equal(next.points,start.points);
      assert.equal(next.group,start.group);
      assert.equal(m.recordChange(start,next),false);
      assert.doesNotMatch(display(m,next,'precise'),/<img/);
      assert.deepEqual(m.cancelSelection(next),start);
    }
    for(const k of ['x','y'])assert.ok(m.act(start,k,'100').invalid);
  }
  const scaled=read.act(read.initial(),'step');
  assert.ok(put(read,scaled,'(1,2)').invalid);
  assert.deepEqual(put(read,scaled,'(16,−12)').points.A,[16,-12]);
  assert.deepEqual(put(read,scaled,'(0,0)').points.A,[0,0]);
});

// Independent oracle: line coefficients, followed by interval checks on BOTH
// axes. The lesson grid uses directed parameters and a dot product instead.
function reference(a,b,c,d){
  const line=([x,y],[u,v])=>[y-v,u-x,x*v-u*y];
  const box=(p,q,r)=>r.every((v,i)=>Math.min(p[i],q[i])<=v&&v<=Math.max(p[i],q[i]));
  const same=(p,q)=>p.every((v,i)=>v===q[i]);
  if(same(a,b)||same(c,d))return {kind:'invalid'};
  const [u,v,w]=line(a,b),[l,m,n]=line(c,d),div=u*m-v*l;
  if(div){
    const point=[(v*n-w*m)/div,(w*l-u*n)/div].map(x=>x||0);
    return box(a,b,point)&&box(c,d,point)?{kind:'one',point}:{kind:'none'};
  }
  if(u*c[0]+v*c[1]+w)return {kind:'none'};
  const shared=[a,b,c,d].filter(p=>box(a,b,p)&&box(c,d,p));
  if(!shared.length)return {kind:'none'};
  return shared.every(p=>same(p,shared[0]))?{kind:'one',point:shared[0]}:{kind:'overlap'};
}
function checkCross(s){
  const {A,B,C,D}=s.points;
  const ref=s.target==='x'?reference(A,B,[-9,0],[9,0]):
    s.target==='y'?reference(A,B,[0,-7],[0,7]):reference(A,B,C,D);
  const actual=crossing(s);
  assert.equal(actual.kind,ref.kind);
  assert.deepEqual(actual.point,ref.point);
  assert.equal(!!actual.exact,ref.kind==='one');
}

test('10.1b · moving the pair, editing one end, testing a segment or an axis',()=>{
  for(let x=-4;x<=4;x++)for(let y=-3;y<=3;y++)for(const slope of [1,-1]){
    const s=lines.act(lines.move(lines.initial(),'cross',plane([x,y])),'slope',slope);
    assert.deepEqual(crossing(s).point,[x,y]);
    const copy=lines.act(s,'mode','free');
    assert.deepEqual(copy.points,grouped(s));
    assert.equal(lines.clearRevealsOnChange(s,copy),true);
    checkCross(copy);
  }
  let s=lines.act(lines.initial(),'mode','free');
  assert.equal(lines.dropAt('cross',plane([-5,0]),lines.initial()),false);
  assert.equal(lines.dropAt('a',plane([-5,0]),s),true);
  s=put(lines,s,'(−3,−3)','A');
  assert.equal(crossing(s).kind,'none');
  assert.doesNotMatch(display(lines,s,'coordinates'),/data-grid-point="P"/);
  s=put(lines,s,'(-3, -3)','C');
  assert.deepEqual(crossing(s).point,[-3,-3]);
  assert.deepEqual(lines.act(lines.act(s,'mode','group'),'mode','free').points,s.points);
  s=lines.act(s,'example');
  for(const [target,answer] of [['x',[-2,0]],['y',[0,2]],['both',[-1,1]]]){
    const view=lines.act(s,'target',target);
    assert.deepEqual(crossing(view).point,answer);
    assert.deepEqual(view.points,s.points);
  }
  s=lines.act(s,'example');
  assert.equal(crossing(s).kind,'overlap');
  assert.equal(crossing(lines.act(s,'target','x')).kind,'overlap');
  assert.deepEqual(crossing(put(lines,s,'2,0','C')).point,[2,0]);
  assert.equal(crossing(put(lines,s,'3,0','C')).kind,'none');
  assert.equal(crossing(put(lines,s,'2,0','A')).kind,'invalid');
});

test('10.1b · 2,000 integer examples, both directions and both axes',()=>{
  let seed=101;
  const rnd=n=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)%n);
  const point=()=>[rnd(17)-8,rnd(13)-6];
  for(let i=0;i<2000;i++){
    const A=point(),B=point(),C=point(),D=point();
    if(i%5===0)B[0]=C[0]=D[0]=A[0];
    if(i%7===0)B[1]=C[1]=D[1]=A[1];
    const points={A,B,C,D};
    for(const target of ['both','x','y']){
      checkCross({mode:'free',points,target});
      checkCross({mode:'free',points:{A:B,B:A,C:D,D:C},target});
    }
  }
});

test('10.1c · seat hints and attempts remain distinct, including reordered and coincident points',()=>{
  let s=cards.initial();
  assert.doesNotMatch(display(cards,s),/data-grid-point=/);
  s=cards.tap(s,'board',plane([2,-4]));
  assert.match(feedback({t:en},s.points.A,s.cards.A),/reversed/);
  const before=s;
  s=cards.move(s,'a',plane([-4,2]));
  assert.deepEqual(before.points.A,[2,-4]);
  assert.deepEqual(s.points.A,s.cards.A);
  const b=cards.act(s,'point','B');
  assert.ok(cards.clearRevealsOnChange(s,b));
  s=cards.tap(b,'a',plane([-4,2]));
  assert.deepEqual(s.points.B,s.points.A);
  s=cards.move(s,'b',plane([0,-3]));
  assert.deepEqual(s.points.A,[-4,2]);
  assert.match(display(cards,cards.act(s,'links','loop')),/data-segment="AB"/);
  assert.doesNotMatch(display(cards,cards.act(s,'links','loop')),/data-segment="CD"/);
  s=cards.act(s,'goal','(0,−4)');
  assert.deepEqual(s.cards.B,[0,-4]);
  assert.deepEqual(s.points.B,[0,-3]);
  const seats=cards.act(s,'mode','seats');
  for(let rank=1;rank<=5;rank++)for(let seat=1;seat<=5;seat++){
    const chair=cards.act(cards.act(seats,'rank',rank),'seat',seat);
    assert.ok(display(cards,chair,'grid').includes('('+seat+', '+rank+')'));
    assert.deepEqual(cards.act(chair,'mode','plot').points,s.points);
  }
  assert.deepEqual(cards.act(s,'deck').points,{});
});

test('10.1d · the claim and the exact intersection are independent of each other',()=>{
  let s=diagonal.initial();
  assert.doesNotMatch(display(diagonal,s),/data-grid-point="P"|data-segment=/);
  assert.equal(claim(s.points).ac,true);
  assert.equal(claim(s.points).bd,false);
  s=put(diagonal,s,'0,0');
  assert.equal(claim(s.points).bd,true);
  assert.match(display(diagonal,s,'check'),/Agreed/);
  s=put(diagonal,s,'4,2','D');
  const check=claim(s.points);
  assert.deepEqual(check.intersection.point,[4/7,-4/7]);
  assert.deepEqual([check.ac,check.bd],[true,false]);
  assert.match(display(diagonal,s,'check'),/Disagree/);
  assert.doesNotMatch(display(diagonal,s,'check'),/class="frac"/);
  assert.match(display(diagonal,s,'coordinates'),/class="frac"/);
  const moved=put(diagonal,s,'0,1','T');
  assert.deepEqual(claim(moved.points).intersection,check.intersection);
  for(const [v,reason] of [['-4,-4','duplicate'],['0,0','flat'],['-2,-2','concave'],['-6,2','crossed']]){
    const invalid=put(diagonal,diagonal.initial(),v,'D');
    assert.equal(claim(invalid.points).error,reason);
    assert.doesNotMatch(display(diagonal,invalid,'check','coordinates'),/data-grid-point="P"|Agreed/);
  }
});
