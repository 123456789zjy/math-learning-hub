const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../assets/polygon-geometry');
require('../assets/geometry-renderer');
require('../assets/prism-model');
const M=global.PrismMath;
const R=global.GeometryRenderer;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} differs from ${b}`);
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const distance=(a,b)=>Math.hypot(...delta(a,b));
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const point=(a,b)=>near(distance(a,b),0);
const pairs=[[0,1],[2,4],[3,5]];
const shapes=['triangle','rectangle','square','trapezium','pentagon','hexagon','regular3',
  'regular5','regular6','notch','slot','fork','house','irregular'];

function checkHeight(g,i,j,height){
  const c=M.checkBases(g,i,j);
  for(const key of ['valid','congruent','parallel','translation','connected'])assert.equal(c[key],true,key);
  const vector=delta(c.head,c.foot);
  near(c.height,height);
  near(distance(c.head,c.foot),height);
  for(const p of g.faces[i])near(dot(vector,delta(c.foot,p)),0);
  for(const p of g.faces[j])near(dot(vector,delta(c.head,p)),0);
  assert.ok(g.faces[j].some(v=>distance(v,c.head)<1e-7));
  near(dot(vector,delta(c.alongBase,c.foot)),0);
  assert.match(R.rightAngle(c.foot,c.head,c.alongBase,R.isometric,320,180,24),/data-right-angle/);
}

test('P52a · editable rings accept concavity and report the edges of invalid moves',()=>{
  for(const k of shapes)for(const w of [2,10])for(const d of [2,8]){
    const p=M.base(k,w,d);
    assert.deepEqual(M.validation(p),{ok:true,edges:[]},k);
    assert.ok(global.PolygonMath.signed(p)>0);
  }
  const examples=[
    [[[0,0],[3,3],[0,3],[3,0]],[0,2]], // crossing
    [[[0,0],[3,0],[3,3],[1,0],[0,3]],[0,2,3]], // non-neighbour touches
    [[[0,0],[3,0],[3,0],[3,3],[0,3]],[1]], // duplicate
    [[[0,0],[3,0],[2,0],[3,3],[0,3]],[0,1]], // folded back
    [[[0,0],[1,0],[2,0],[0,3]],[0,1]], // collinear
    [[[0,0],[.01,0],[2,3],[0,3]],[0]],
    [[[0,0],[1,.001],[2,0],[0,3]],[0,1]],
    [[[0,0],[0,2],[2,2],[2,0]],[0,1,2,3]]
  ];
  for(const [p,edges] of examples){
    const check=M.validation(p);
    assert.equal(check.ok,false);
    assert.ok(edges.every(j=>check.edges.includes(j)));
  }
  for(const p of [[],[[0,0],[1,1]],[[0,0],[0,1],[NaN,2]]])assert.equal(M.validation(p).ok,false);
  const g=M.geometry([[0,0],[2,1],[0,3]],4,3);
  point(g.section(.5)[1],[3.5,2,1]);
  point(g.section(1)[1],[5,4,1]);
  assert.deepEqual(M.geometry(g.p,0).bases,[]);
});

test('P52c · all pairs, winding, face IDs, oblique parallelepiped and broken joins',()=>{
  const cuboid=M.geometry(M.base('rectangle',6,4),5);
  for(const [k,[i,j]] of pairs.entries())checkHeight(cuboid,i,j,[5,4,6][k]);
  const cube=M.geometry(M.base('square',4),4);
  assert.deepEqual(M.checkBases(cube,0,2),{
    valid:false,parallel:false,congruent:true,translation:false,connected:false
  });
  const p=[[0,0],[6,0],[8,4],[2,4]];
  const g=M.geometry(p,5,3);
  assert.deepEqual(g.bases,pairs);
  // Same solid under rigid motion, renumbering and independent reordering
  // of the vertices of each face. No access to base metadata here.
  const permutation=[3,4,1,5,2,0];
  const faces=permutation.map((index,k)=>{
    const f=g.faces[index].map(([x,y,z])=>[y+3,z-1,x+2]);
    if(k%2)f.reverse();
    return f.slice(1).concat(f.slice(0,1));
  });
  for(let i=0;i<faces.length;i++)for(let j=0;j<faces.length;j++){
    const a=permutation[i],b=permutation[j];
    const valid=i!==j&&pairs.some(q=>q.includes(a)&&q.includes(b));
    assert.equal(M.checkBases({faces},i,j).valid,valid);
  }
  checkHeight({faces},1,4,4);
  checkHeight({faces},2,5,5);
  const broken={faces:g.faces.slice()};
  broken.faces[3]=broken.faces[2];
  assert.equal(M.checkBases(broken,0,1).translation,true);
  assert.equal(M.checkBases(broken,0,1).connected,false);
  assert.equal(M.checkBases(broken,0,1).valid,false);
});

test('P52b · paired section examples, endpoint collapse and axial cut',()=>{
  const p=M.base('rectangle',6,4);
  for(const [kind,mid] of Object.entries({prism:24,pyramid:6,frustum:13.5,pinched:6,bend:24})){
    const g=M.geometry(p,5,0,kind),[a,b,c]=g.section(.5);
    near(distance(a,b)*distance(b,c),mid);
    assert.equal(M.checkBases(g,0,1).valid,kind==='prism');
    if(kind==='pyramid')assert.ok(g.section(1).every(v=>distance(v,[3,5,2])===0));
    if(kind==='pinched'||kind==='bend'){
      assert.equal(M.checkBases(g,0,1).translation,true);
      assert.equal(M.checkBases(g,0,1).connected,false);
    }
    if(kind==='bend')point(a,[1.6,2.5,1.2]);
  }
  const equal=M.geometry(M.base('rectangle',6,2),4,0,'equalEnds');
  assert.deepEqual(equal.section(.5),[[.75,2,-.5],[5.25,2,-.5],[5.25,2,2.5],[.75,2,2.5]]);
  assert.equal(M.checkBases(equal,0,1).congruent,false);
  assert.equal(M.checkBases(equal,0,1).parallel,true);
  const rotated=M.geometry(M.base('rectangle',6,3),4,0,'equalEnds');
  assert.equal(M.checkBases(rotated,0,1).congruent,true);
  assert.equal(M.checkBases(rotated,0,1).translation,false);
  const tri=M.geometry([[0,0],[6,0],[2,4]],7);
  assert.deepEqual(M.axial(tri,.5),[[1,0,2],[4,0,2],[4,7,2],[1,7,2]]);
  assert.deepEqual(M.axial(tri,1),[[2,0,4],[2,7,4]]);
});

test('P52b · an x-only bend of a rectangle is a horizontal hexagonal prism after merging coplanar faces',()=>{
  // The old solid consisted of two shears. Join on y=2 and remove the
  // coplanar front and back seams. The real end rings are now at z=0 and 4.
  const lower=M.geometry(M.base('rectangle',6,4),2,2);
  const upper=M.geometry(M.base('rectangle',6,4),2,-2);
  const floor=lower.rows[0],middle=lower.rows[1];
  const ceiling=upper.rows[1].map(([x,y,z])=>[x+2,y+2,z]);
  const front=[floor[0],floor[1],middle[1],ceiling[1],ceiling[0],middle[0]];
  const back=[floor[3],floor[2],middle[2],ceiling[2],ceiling[3],middle[3]];
  assert.deepEqual(front.map(([x,y])=>[x,y]),[[0,0],[6,0],[8,2],[6,4],[0,4],[2,2]]);
  const sides=front.map((p,i)=>{
    const j=(i+1)%6;
    return [p,front[j],back[j],back[i]];
  });
  const g={faces:[front,back.slice().reverse(),...sides]};
  const vertices=new Set(g.faces.flat());
  const edges=new Set(g.faces.flatMap(f=>f.map((p,i)=>[p.join(),f[(i+1)%f.length].join()].sort().join('|'))));
  assert.deepEqual([g.faces.length,edges.size,vertices.size],[8,18,12]);
  checkHeight(g,0,1,4);
  assert.equal(M.checkBases(g,2,5).valid,false);
  near(lower.V+upper.V,96);
  const counter=M.geometry(M.base('rectangle',6,4),4,0,'bend');
  for(const [t,d] of [[.25,1],[.5,2],[.75,1]]){
    const [a,b,c]=counter.section(t);
    point(a,[.8*d,4*t,.6*d]);
    near(distance(a,b)*distance(b,c),24);
  }
});

test('P52b/f · 1,400 edited bends, each mid-vertex retains four real edges, seed 1452053',()=>{
  let seed=1452053;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  for(let k=0;k<1400;k++){
    // Include both exact and near alignment with the preferred displacement.
    const angle=Math.atan2(3,4)+[0,1e-9,-.01,.02,Math.PI,random()*Math.PI][k%6];
    const w=2+8*random(),d=2+6*random(),h=1+11*random(),s=12*random()-6;
    const p=(k%2===0?[[0,0],[w,0],[w+1,d],[1,d]]:M.base(shapes[k%shapes.length],w,d))
      .map(([x,z])=>[x*Math.cos(angle)-z*Math.sin(angle),x*Math.sin(angle)+z*Math.cos(angle)]);
    const g=M.geometry(p,h,s,'bend'),middle=g.rows[1];
    const [dx,,dz]=delta(middle[0],[p[0][0]+s/2,h/2,p[0][1]]);
    near(Math.hypot(dx,dz),2);
    assert.deepEqual(g.bases,[]);
    assert.equal(M.checkBases(g,0,1).translation,true);
    // Midpoint displacement is independent of height, shift and choice of start vertex.
    const moved=M.geometry(p.slice(1).concat([p[0]]),h+1,0,'bend');
    point(moved.rows[1].at(-1),[p[0][0]+dx,(h+1)/2,p[0][1]+dz]);
    let surface=2*g.B;
    for(let i=0;i<p.length;i++){
      const [x,z]=delta(p[(i+1)%p.length],p[i]);
      // The signed area of the horizontal projections vanishes exactly
      // when the lower and upper panels merge into one plane.
      const sine=Math.abs(x*dz-z*dx)/(2*Math.hypot(x,z));
      assert.ok(sine>.08);
      const neighbours=new Set();
      for(const face of g.faces){
        const j=face.indexOf(middle[i]);
        if(j<0)continue;
        neighbours.add(face[(j+1)%face.length]);
        neighbours.add(face[(j+face.length-1)%face.length]);
      }
      assert.equal(neighbours.size,4);
      for(const sign of [1,-1])surface+=Math.hypot(h/2*Math.hypot(x,z),x*sign*dz-z*(s/2+sign*dx));
    }
    near(g.T,surface);
    near(g.V,g.B*h);
    for(const t of [.25,.5,.75,random()]){
      const ring=g.section(t);
      for(let i=0;i<p.length;i++){
        near(distance(ring[i],[p[i][0]+t*s,t*h,p[i][1]]),4*Math.min(t,1-t));
        near(distance(ring[i],ring[(i+1)%p.length]),distance(p[i],p[(i+1)%p.length]));
      }
    }
  }
});

test('P52a–f · 1,400 seeded constructions and paired counterexamples, seed 1452052',()=>{
  let seed=1452052;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
  const half=(a,b)=>a+Math.floor(random()*(2*(b-a)+1))/2;
  for(let k=0;k<1400;k++){
    const shape=shapes[k%shapes.length],h=half(1,12),s=half(-6,6),w=half(2,10),d=half(2,8);
    const p=M.base(shape,w,d),g=M.geometry(p,h,s),t=random();
    const box=shape==='square'||shape==='rectangle';
    const isRegular=shape.startsWith('regular')||shape==='pentagon'||shape==='hexagon'||shape==='square'||(box&&w===d);
    assert.equal(g.regular,isRegular);
    assert.deepEqual(g.bases,box?pairs:[[0,1]]);
    checkHeight(g,0,1,h);
    if(box){
      const depth=shape==='square'?w:d;
      checkHeight(g,2,4,depth);
      // Same volume with the sheared front face as the base.
      checkHeight(g,5,3,w*h/Math.hypot(h,s));
      near(g.T,2*(w*depth+w*h+depth*Math.hypot(h,s)));
    }
    const section=g.section(t);
    for(let i=0;i<p.length;i++){
      const [x,z]=p[i],j=(i+1)%p.length;
      point(section[i],[x+s*t,h*t,z]);
      near(distance(section[i],section[j]),distance(p[i],p[j]));
      near(distance(g.rows[0][i],g.rows[1][i]),Math.hypot(h,s));
      const [a,b,c,e]=g.faces[2+i];
      point(delta(a,b),delta(e,c));
      near(dot(delta(a,b),delta(c,b)),s*(p[j][0]-x));
    }
    // Split the rectangle independently by its edge lengths, rather than
    // relying on PolygonMath's area or the model's returned classification.
    const kind=['pyramid','frustum','pinched','bend','equalEnds'][k%5];
    const example=M.geometry(M.base('rectangle',w,d),h,s,kind);
    assert.deepEqual(example.bases,[]);
    const [a,b,c]=example.section(t),fraction=Math.min(t,1-t);
    const scale={pyramid:1-t,frustum:1-t/2,pinched:1-fraction,bend:1,equalEnds:1-t/2}[kind];
    near(distance(a,b),w*scale);
    near(distance(b,c),d*(kind==='equalEnds'?1+t:scale));
    near((a[0]+b[0])/2,w/2+s*t+(kind==='bend'?3.2*fraction:0));
    near((b[2]+c[2])/2,d/2+(kind==='bend'?2.4*fraction:0));
    near(a[1],h*t);
    const factor={pyramid:1/3,frustum:7/12,pinched:7/12,bend:1,equalEnds:13/12}[kind];
    near(example.V,w*d*h*factor);
  }
});
