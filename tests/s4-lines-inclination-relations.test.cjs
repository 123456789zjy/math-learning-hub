const test = require('node:test');
const assert = require('node:assert/strict');
for (const file of ['shared/math-renderer', 's1-planar-geometry', 'shared/number-engine', 's3-coordinate-tools', 's3-coordinate-distance', 's4-line-tools']) require('../assets/' + file);
const T = global.S4LineTools;
const inclination = require('../assets/s4-line-inclination');
const relations = require('../assets/s4-line-relations');
const seeded = seed => () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32);
const asText = line => line.map(T.str);
const coordinates = s => [...s.matchAll(/\((-?\d+), (-?\d+)\)/g)].map(m => m.slice(1).map(Number));
function prettyLine(p, d) {
  return d[1]+'*x - ('+d[0]+')*y = '+(d[1]*p[0]-d[0]*p[1]);
}

test('inclination, reversal, reflection and small finite slopes', () => {
  const {lab,shape}=inclination;
  for(const t of [0,0.000001,30,45,89.999999,90,90.000001,150,179.999999]) {
    const s=lab.act(lab.initial(),'angle',String(t)),g=shape(s);
    const rev=shape(lab.act(s,'opposite')),ref=shape(lab.act(s,'reflect'));
    assert.equal(g.angle,rev.angle);
    assert.ok(Math.abs(g.directed[0]+rev.directed[0])<1e-8);
    assert.ok(Math.abs(g.directed[1]+rev.directed[1])<1e-8);
    assert.ok(Math.abs(g.directed[0]-ref.directed[0])<1e-8);
    assert.ok(Math.abs(g.directed[1]+ref.directed[1])<1e-8);
    if(t===90)assert.equal(g.slope,null);
    else if(t>0&&t<.00001||t>179.99999)assert.equal(Math.sign(Number(g.slope.slice(2).replace('−','-'))),t<90?1:-1);
  }
});

test('exact constructions and degenerate cases',()=>{
  const {meet,related,lineLab,mid,d2}=relations;
  assert.equal(meet([1,0,-2],[0,1,-3]).kind,'perpendicular');
  assert.equal(meet([1,2,0],[-3,-6,0]).kind,'coincident');
  assert.equal(meet([1,2,0],[-3,-6,1]).kind,'parallel');
  assert.equal(meet([0,0,1],[1,2,0]).kind,'invalid');
  const A=[-3,2],B=[5,6],M=mid(A,B),base=T.through(A,B);
  assert.deepEqual(M.map(T.str),['1','4']);
  assert.deepEqual(asText(related(base,M,'perpendicular')),['2','1','-6']);
  assert.equal(T.str(d2(A,[2,2])),T.str(d2(B,[2,2])));
  for(const goal of ['parallel','perpendicular']){
    let s=lineLab.act(lineLab.initial(),'goal',goal),built=lineLab.act(s,'construct');
    assert.equal(meet(T.through(s.A,s.B),T.through(built.P,built.D)).kind,goal);
    assert.deepEqual(lineLab.act(built,'recall').D,s.D);
  }
});

test('all inclination families accept independent solutions from published givens',()=>{
  for(let level=0;level<3;level++)for(let variant=0;variant<2;variant++)for(let seed=0;seed<128;seed++){
    const item=inclination.practice(seeded(seed),level,variant),english=item.prompt[1],points=coordinates(english);
    let answer;
    if(points.length>=2){
      const [p,q,r]=points,dx=q[0]-p[0],dy=q[1]-p[1];
      const theta=dx===0?90:dy===0?0:Math.atan(dy/dx)*180/Math.PI+(dy/dx<0?180:0);
      if(!level)answer=[theta===0?'H':theta===90?'R':theta>90?'O':'A',dx?dy+'/'+dx:'U'];
      else if(!r)answer=[theta.toFixed(1),theta.toFixed(1)];
      else answer=[theta.toFixed(1),prettyLine(r,[dx,dy])];
    }else{
      const degree=Number(english.match(/(\d+)°/)[1]);
      if(level===1)answer=[prettyLine(points[0],{0:[1,0],45:[1,1],90:[0,1],135:[1,-1]}[degree])];
      else answer=[{30:'sqrt(3)/3',60:'sqrt(3)',120:'-sqrt(3)',150:'-sqrt(3)/3'}[degree],String(180-degree)];
    }
    assert.ok(item.grade(answer),JSON.stringify([english,answer]));assert.ok(!item.grade(answer.map(()=>'')));
  }
});

test('all related-line families grade independent constructions and coefficient constraints',()=>{
  for(let level=0;level<3;level++)for(let variant=0;variant<2;variant++)for(let seed=0;seed<128;seed++){
    const item=relations.practice(seeded(seed),level,variant),s=item.prompt[1],points=coordinates(s);
    const target=s.match(/(?: to | as )([^.,]+? = 0)/);
    let answer;
    if(!level){
      const [x,y]=s.slice('Classify the lines '.length,-1).split(' and ').map(e=>T.parseLine(e).map(T.val));
      const det=x[0]*y[1]-y[0]*x[1];
      answer=[!det?(x.every((v,i)=>v===y[i])?'coincident':'parallel'):x[0]*y[0]+x[1]*y[1]===0?'perpendicular':'cross'];
    }else if(level===1&&variant){
      const [a,b]=points,m=a.map((v,i)=>(v+b[i])/2);
      answer=[m.join(','),prettyLine(m,[b[1]-a[1],a[0]-b[0]])];
    }else{
      const ref=T.parseLine(target[1]).map(T.val),p=points[0],parallel=s.includes('parallel')||s.includes('same direction');
      if(level===1)answer=[prettyLine(p,parallel?[ref[1],-ref[0]]:[ref[0],ref[1]])];
      else{
        const w=Number(s.match(/kx \+ (\d+)y/)[1]),n=parallel?w*ref[0]:-w*ref[1],d=parallel?ref[1]:ref[0];
        answer=[n+'/'+d,(-n*p[0]-w*p[1]*d)+'/'+d];
      }
    }
    assert.ok(item.grade(answer),JSON.stringify([s,answer]));assert.ok(!item.grade(answer.map(()=>'')));
  }
});
