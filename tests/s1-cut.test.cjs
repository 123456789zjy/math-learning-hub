const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../assets/polygon-geometry.js');
require('../labs/s1/chapter-05/5.1-polygons-and-areas/cut.js');
const {composite,area,perimeter,rect}=global.PolygonMath;
const {divide,recognise,snapPoints}=global.CutLab;
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' differs from '+b);
const total=(parts,fn)=>parts.reduce((n,p)=>n+fn(p),0);

test('P51e alternate L cuts, custom notches, translation, T stem and both roof variants',()=>{
  let seed=17321;
  const rand=n=>((seed=(1664525*seed+1013904223)>>>0)%n);
  for(let i=0;i<1600;i++){
    const kind=['L','T','flat','roof'][i%4],b=4+rand(13)/2,h=3+rand(11)/2;
    const symmetric=['T','flat'].includes(kind);
    const x=.5+rand((b-(symmetric?1.5:1))*(symmetric?2:4)+1)/4;
    const y=.5+rand(2*h-1)/2;
    const {outline,fills}=composite(kind,b,h,x,y);
    const expected={L:b*y+x*(h-y),T:b*(h-y)+(b-2*x)*y,flat:b*y+(b-x)*(h-y),roof:b*y+b*(h-y)/2}[kind];
    near(area(outline),expected);near(area(outline)+total(fills,area),b*h);
    assert.ok(!recognise(outline));
    const [a,c]=kind==='L'?[[0,y],[x,y]]:kind==='T'?[[x,y],[b-x,y]]:[[0,y],[b,y]];
    const points=snapPoints([outline]);
    for(const p of [a,c])assert(points.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-7));
    const parts=divide([outline],a,c).parts;
    near(total(parts,area),expected);
    near(total(parts,perimeter),perimeter(outline)+2*(c[0]-a[0]));
    for(const p of parts){
      for(const vertices of [p,p.slice().reverse(),p.map(([u,v])=>[u-3,v+8])]){
        const g=recognise(vertices);
        near(area(p),g.area);
        near((g.foot[0]-g.q[0])*(g.a[0]-g.b[0])+(g.foot[1]-g.q[1])*(g.a[1]-g.b[1]),0);
      }
    }
    if(kind==='L'){
      const alternate=divide([outline],[x,y],[x,0]).parts;
      near(total(alternate,p=>recognise(p).area),expected);
      near(total(alternate,perimeter),perimeter(outline)+2*y);
    }
    if(kind==='T'){
      const more=divide(parts,[b/2,h],[b/2,y]).parts;
      near(total(more,p=>recognise(p).area),expected);
      near(total(more,perimeter),perimeter(outline)+2*(b-2*x+h-y));
    }
  }
});

test('P51e reject external shortcuts, boundary, vertex grazing and cross-piece chord, retain prior cut',()=>{
  const l=composite('L',8,4).outline;
  for(const [a,b] of [[[0,0],[0,0]],[[2,4],[8,2]],[[2,0],[5,0]],[[0,4],[4,0]],[[2,2],[2,4]]])
    assert.equal(divide([l],a,b),null);
  const two=divide([l],[2,2],[0,2]).parts;
  assert.equal(divide(two,[1,4],[1,0]),null);
  assert.deepEqual(two.map(area).sort((a,b)=>a-b),[4,16]);
  const t=composite('T',8,4).outline;
  assert.deepEqual(divide([t],[2,2],[6,2]).parts.map(area).sort((a,b)=>a-b),[8,16]);
  const binary=divide([rect(0,0,8,4)],[0,2],[8,2]).parts;
  const triple=divide(binary,[3,2],[3,4]).parts;
  assert.deepEqual(triple.map(area).sort((a,b)=>a-b),[6,10,16]);
});

test('P51e off-axis decompositions use a corresponding perpendicular height, never the sloping side',()=>{
  for(const p of [[[1,2],[4,5],[6,1]],[[1,1],[3,5],[5,4],[3,0]],[[1,1],[3,5],[5,4],[4,2]],[[0,0],[4,0],[-1,2]]]){
    const g=recognise(p);near(g.area,area(p));
  }
  assert.equal(recognise([[0,0],[2,1],[4,4],[-3,5]]),null);
});
