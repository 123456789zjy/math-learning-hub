const {test}=require('node:test');
const assert=require('node:assert/strict');
const K=require('../labs/s1/chapter-10/10.1-rectangular-coordinates/grid.js');

test('10.1 • parse whole signed pairs only; screen and world are inverse at both scales',()=>{
  for(const input of ['(-2, 3)','  −2，+3 ','（－２，＋３）'])assert.deepEqual(K.parsePair(input),[-2,3]);
  for(const input of ['2 3','3,','2, 1.2','1, 2,3','②,3','(3,1','4,2)','3-,2','1e3,2','x,0','0xff,2','2,3²','1,− 6','((1,2))','', '9007199254740992,0'])assert.equal(K.parsePair(input),null,input);
  for(const s of [1,2])for(let x=-9;x<=9;x++)for(let y=-7;y<=7;y++){
    const p=K.snap([294+x*32+.3,230-y*32-.4],s);
    assert.deepEqual(p,[s*x,s*y]);
    assert.equal(K.inside(p,s),Math.abs(x)<=8&&Math.abs(y)<=6);
  }
});

// Independent oracle uses signed side tests and the two implicit equations.
// For collinear intervals only common endpoints are needed.
const line=([x,y],[u,v])=>[y-v,u-x,x*v-y*u];
const side=([a,b,c],[x,y])=>a*x+b*y+c;
const within=(p,a,b)=>p.every((n,i)=>(n-a[i])*(n-b[i])<=0);
function verify(result,a,b,c,d){
  const [A,B,C]=line(a,b),[D,E,F]=line(c,d);
  if(!(A||B)||!(D||E))return assert.deepEqual(result,{kind:'invalid'});
  const denom=A*E-D*B;
  if(!denom){
    const pts=new Set([a,b,c,d].filter(p=>side([A,B,C],p)===0&&side([D,E,F],p)===0&&within(p,a,b)&&within(p,c,d)).map(String));
    if(pts.size===0)return assert.deepEqual(result,{kind:'none'});
    if(pts.size===1){assert.equal(result.kind,'one');return assert.ok(pts.has(String(result.point)));}
    assert.equal(result.kind,'overlap');
    return assert.deepEqual(new Set(result.overlap.map(String)),pts);
  }
  const opposed=(x,y,z,w)=>side(line(x,y),z)*side(line(x,y),w)<=0;
  if(!opposed(a,b,c,d)||!opposed(c,d,a,b))return assert.deepEqual(result,{kind:'none'});
  assert.equal(result.kind,'one');
  assert.deepEqual(result.point,[(B*F-E*C)/denom||0,(C*D-F*A)/denom||0]);
  const values=result.exact.replaceAll('−','-').replace(/<span class="frac"><span>(\d+)<\/span><span>(\d+)<\/span><\/span>/g,(_,n,d)=>{
    assert.ok(d>1&&n>0);
    for(let i=2;i<=Math.min(n,d);i++)assert.ok(n%i||d%i);
    return n+'/'+d;
  }).slice(1,-1).split(', ').map(value=>{const [n,d=1]=value.split('/');return n/d;});
  assert.deepEqual(values,result.point);
}
test('10.1 • 10,000 deterministic endpoint sets, order reversals, coincident segments and axes',()=>{
  let seed=101;
  const next=n=>(seed=(seed*48271)%2147483647)%n;
  const p=()=>[next(17)-8,next(13)-6];
  for(let i=0;i<10000;i++){
    const a=p(),b=p(),c=p(),d=p();
    if(!(i%10))for(const t of [a,b,c,d])t[i%20?0:1]=0;
    if(!(i%11))b.splice(0,2,...c);
    for(const pts of [[a,b,c,d],[d,c,a,b]])verify(K.meet(...pts),...pts);
    verify(K.axis(a,b,'x'),a,b,[-20,0],[20,0]);
    verify(K.axis(a,b,'y'),a,b,[0,-20],[0,20]);
  }
});
test('10.1 • assert finite boundary cases and the non-lattice diagonal intersection',()=>{
  const a=[-4,0], b=[2,0];
  assert.equal(K.meet(a,b,[3,0],[8,0]).kind,'none');
  assert.deepEqual(K.meet(a,b,b,[8,0]).point,b);
  assert.deepEqual(K.meet(a,b,[1,0],[-8,0]).overlap,[a,[1,0]]);
  assert.deepEqual(K.meet([-4,4],[4,-4],[-4,-4],[4,2]).point,[4/7,-4/7]);
});
