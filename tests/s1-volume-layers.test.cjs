const test=require('node:test'),assert=require('node:assert/strict');
const A=require('../labs/s1/chapter-05/5.3-volume-of-prisms/layers.js');
const M=require('../labs/s1/chapter-05/5.3-volume-of-prisms/model.js');

test('P53a · equal footprints, hidden layers, half-thickness and a wrong prediction',()=>{
  const ctx={...A.init(),refresh(){}};
  assert.deepEqual(A.measures(ctx.m),{B:12,V:24,h:2,gaps:0});
  A.action(ctx,'plate');
  assert.equal(A.measures(ctx.m).V,6);
  A.action(ctx,'plate');
  A.change(ctx,'row-2',2);A.change(ctx,'row-3',1);
  assert.deepEqual(A.measures(ctx.m),{B:9,V:18,h:2,gaps:3});
  A.change(ctx,'prediction','60');A.action(ctx,'predict');
  assert.match(A.diagnosis(ctx.m,ctx.r,zh=>zh),/3 格/);
  A.change(ctx,'layers',5);A.change(ctx,'isolate','-2');
  assert.equal(A.cubes(ctx.m,ctx.r,M).length,36);
  assert.equal(A.measures(ctx.m).V,45);
  A.change(ctx,'row-1',2);A.change(ctx,'row-3',2);
  assert.equal(ctx.r.checked,false);
  assert.equal(A.measures(ctx.m).V,45);
  A.change(ctx,'layers',4);
  assert.equal(A.measures(ctx.m).V,36);
  A.change(ctx,'length',3);assert.deepEqual(ctx.m.rows,[3,2,2,2]);
  A.change(ctx,'width',3);assert.deepEqual(ctx.m.rows,[3,3,3]);
  A.change(ctx,'layers',3);assert.equal(A.measures(ctx.m).V,27);
});

test('P53a · 1,600 patterns (seed 1453053). Count independent voxel unions and reject internal faces',()=>{
  const rand=M.rng(1453053),pick=n=>1+Math.floor(rand()*n);
  for(let i=0;i<1600;i++){
    const c={...A.init(),refresh(){}};
    A.change(c,'length',pick(6));A.change(c,'width',pick(6));
    A.change(c,'layers',pick(8));const {m,r}=c;
    for(let j=0;j<m.width;j++)A.change(c,'row-'+j,pick(m.length));
    if(rand()<.15)A.action(c,'plate');
    else if(rand()<.6)A.change(c,'isolate',pick(m.layers)*(rand()<.5?-1:1));
    const h=m.plate?.5:m.layers;
    const cells=new Set();
    let volume=0;
    for(let x=0;x<m.length;x++)for(let z=0;z<m.width;z++)for(let y=0;y<h;y++){
      if(x>=m.rows[m.width-1-z])continue;
      volume+=m.plate?.5:1;
      if(!r.isolate||(r.isolate>0?r.isolate===y+1:-r.isolate!==y+1))cells.add([x,y,z].join());
    }
    assert.equal(volume,A.measures(m).V);
    const solids=A.cubes(m,r,M);
    assert.equal(solids.length,cells.size);
    for(const {model,shift,exposed} of solids){
      const [x,y,z]=[shift[0]+(m.length-1)/2,shift[1],shift[2]+(m.width-1)/2];
      assert.ok(cells.has([x,y,z].join()));
      assert.equal(model.V,m.plate?.5:1);
      model.faces.forEach((face,j)=>{
        const [dx,dy,dz]=[0,1,2].map(axis=>Math.sign(face.p.reduce((sum,p)=>sum+p[axis]-(axis===1?model.h/2:0),0)));
        assert.equal(exposed[j],!cells.has([x+dx,y+dy,z+dz].join()));
      });
    }
  }
});
