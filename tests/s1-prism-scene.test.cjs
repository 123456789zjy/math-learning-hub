const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../assets/geometry-renderer.js');
require('../assets/polygon-geometry.js');
require('../assets/prism-model.js');
require('../labs/s1/chapter-05/5.2-prisms/scene.js');
const {GeometryRenderer:R, PrismMath:M, PrismScene:S} = globalThis;
const ids = (art, what) => Array.from(art.matchAll(new RegExp('data-'+what+'="(\\d+)"','g')), m => +m[1]);
const delta = (p,q) => p.map((x,i) => x-q[i]);
const near = (a,b) => assert(Math.abs(a-b) < 1e-6, a+' ≠ '+b);
const distance = (a,b) => Math.hypot(...delta(a,b).slice(0,2));

test('5.2 assembly stages, teaching scale and projected height follow the same camera', () => {
  const p = M.base('triangle',6,4), full = M.geometry(p,6,3), half = M.geometry(p,3,1.5);
  const cam = {...R.isometric,roll:Math.PI/2};
  const frame = S.frame([full,half],cam,500,360);
  const v = frame.view(full), w = frame.view(half);
  const span = (view,i) => distance(view.project(i[0]),view.project(i[1]));
  near(span(v,full.rows[0]),span(w,half.rows[0]));
  near(span(v,full.rows[0]),span(v,full.rows[1]));
  const start = v.project(full.rows[0][1]), end = v.project(full.rows[1][1]);
  near(distance(start,end)/2,distance(start,v.project(half.rows[1][1])));
  assert.deepEqual(ids(v.draw({stage:0}),'face'),[0]);
  assert.deepEqual(ids(v.draw({stage:1}),'face').sort(),[0,1]);
  const partial = v.draw({stage:2,model:half});
  assert.match(partial, /<path/);
  assert(!/NaN|Infinity/.test(partial));
  const [a,b] = full.rows[0];
  const mark = v.rightAngle(a,[0,6,0],b);
  assert.match(mark, /data-right-angle/);
  assert.equal(v.rightAngle(a,full.rows[1][0],b),'');
  const side = S.frame([full],{yaw:Math.PI/2,pitch:0},500,360).view(full);
  assert.match(side.rightAngle(a,[0,6,0],b),/⊥/);
  const changed = S.frame([full,half],{...cam,zoom:1.5,panX:13,panY:-28},500,360).view(full);
  const moved = changed.project(full.rows[1][1]);
  near(moved[0],250+13+1.5*(end[0]-250));
  near(moved[1],180-28+1.5*(end[1]-180));
});

test('5.2 stable IDs, including a hidden edge which reappears on rotation', () => {
  const g = M.geometry(M.base('triangle',6,4),5);
  const view = cam => S.frame([g],cam,500,380).view(g);
  const initial = view(R.isometric);
  const visible = ids(initial.draw({feature:'edge'}),'structure');
  assert.equal(visible.length,8);
  const all = ids(initial.draw({feature:'edge',hidden:true}),'structure');
  assert.deepEqual(all.sort((a,b) => a-b),[0,1,2,3,4,5,6,7,8]);
  const back = view({...R.isometric,pitch:-R.isometric.pitch,yaw:R.isometric.yaw+Math.PI});
  const more = ids(back.draw({feature:'edge'}),'structure');
  assert.equal(new Set([...visible,...more]).size,9);
  for (const kind of ['notch','fork','slot']) {
    const solid = M.geometry(M.base(kind,6,4),5,2);
    const v = S.frame([solid],R.isometric,460,330).view(solid);
    for (const [feature, expected] of [['vertex',solid.n*2],['edge',solid.n*3]]) {
      const available = ids(v.draw({feature, hidden:true}),'structure');
      assert.equal(available.length,expected);
      assert.equal(new Set(available).size,expected);
      const shown = ids(v.draw({feature}),'structure');
      assert(shown.length > 0 && shown.length < expected);
    }
  }
});

// A separate ray-plane calculation at known interior screen positions checks
// actual element order, including self-occlusion inside concave grooves.
const dot = (a,b) => a.reduce((s,x,i) => s+x*b[i],0);
const cross = ([x,y,z],[a,b,c]) => [y*c-z*b,z*a-x*c,x*b-y*a];
function inside([x,y], polygon) {
  return polygon.reduce((state,[u,v],i) => {
    const [a,b] = polygon[(i+1)%polygon.length];
    return (v>y)!==(b>y) && (a-u)*(y-v)/(b-v)+u>x ? !state : state;
  }, false);
}
test('5.2 the nearest surface covers recessed walls for slanted, rolled and cut solids', () => {
  let overlaps = 0;
  for (let i=0; i<360; i++) {
    const cam = {yaw:i*.431, pitch:1.4*Math.cos(i*.127), roll:i*.103, zoom:1};
    const base = ['notch','fork','slot','rectangle','house','irregular'][i%6];
    const solid = base==='rectangle' ? ['pinched','bend','equalEnds','frustum','pyramid'][Math.floor(i/6)%5] : 'prism';
    const g = M.geometry(M.base(base,6,4),1+(i%11),6*Math.sin(i),solid);
    const v = S.frame([g],cam,480,360).view(g);
    const art = v.draw();
    assert(!/NaN|Infinity/.test(art));
    const order = ids(art,'face');
    const origin = v.project([0,0,0]);
    const axes = [[1,0,0],[0,1,0],[0,0,1]].map(p => delta(v.project(p), origin));
    const scale2 = axes.reduce((s,p) => s+p[0]*p[0],0);
    const ray = axes.map(p => p[2]);
    const faces = g.faces.map((p,j) => {
      const n = cross(delta(p[1],p[0]),delta(p.at(-1),p[0]));
      return {j,ring:p.map(v.project),n,d:dot(n,ray),w:dot(n,p[0])};
    });
    for (let x=39.365; x<458; x+=31.503) for (let y=32.339; y<336; y+=34.885) {
      const covered = faces.filter(f => f.d < -1e-8 && inside([x,y],f.ring));
      if (covered.length < 2) continue;
      overlaps++;
      const o = axes.map(p => ((x-origin[0])*p[0]+(y-origin[1])*p[1])/scale2);
      const z = f => (f.w-dot(f.n,o))/f.d;
      const nearest = covered.sort((f,h) => z(f)-z(h))[0].j;
      const drawn = order.findLast(id => covered.some(f => f.j===id));
      assert.equal(drawn,nearest,JSON.stringify({i,base,solid,x,y,order,nearest,drawn}));
    }
  }
  assert(overlaps > 300);
});
