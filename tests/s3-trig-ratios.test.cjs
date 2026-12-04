const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');
const G=require('../assets/s1-planar-geometry');
const {lab,geometry,move,practice,view}=require('../assets/s3-trig-ratios');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} vs ${b}`);
test('acute projections, side role changes, pinned poses and scaling follow independent distances',()=>{
  const s=lab.initial(),g=geometry(s);
  near(g.lengths.OF,8);near(g.lengths.FP,6);near(g.values.sin,.6);
  for(let tenth=5;tenth<=895;tenth+=2)for(const h of [2,Math.sqrt(21),20]){
    const angle=tenth/10, base={...s,h,angle};
    const gp=geometry(base),other=geometry({...base,ref:'P'});
    near(Math.hypot(...gp.p.P),h);
    near(gp.p.F[0],gp.p.P[0]); near(gp.p.F[1],0);
    near(gp.values.sin,gp.p.P[1]/h);near(gp.values.sin,other.values.cos);
    near(gp.values.tan*other.values.tan,1);
    near(geometry({...base,h:h/2}).values.cos,gp.values.cos);
  }
  let pinned=lab.act(s,'pin');pinned=move(pinned,'P',view.point([6,8]));
  near(geometry(pinned.pin).values.sin,.6);
  assert.ok(Math.abs(geometry(pinned).values.sin-.8)<.001);
  const scaled=move(s,'scale',view.point([9.6,7.2]));
  near(scaled.h,20);near(scaled.angle,s.angle);
  assert.deepEqual(lab.act(s,'angle',90),s);
});
test('six exercise variants independently solved from displayed givens and diagrams',()=>{
  let seed=17;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let n=0;n<250;n++)for(const level of [0,1,2])for(const variant of [0,1]){
    const q=practice(rng,level,variant),prompt=q.prompt[1],nums=Array.from(prompt.matchAll(/\b(?:\d+(?:\.\d+)?)/g),m=>Number(m[0]));
    let answer;
    if(level===0){
      const [right,ref,fn]=[prompt.match(/Angle ([A-Z])/)[1],prompt.match(/With ([A-Z])/)[1],prompt.match(/side of (sin|cos|tan)/)[1]];
      const svg=q.figure({svg:s=>s}),vs=Array.from(svg.matchAll(/>([A-Z])<\/text>/g),m=>m[1]),other=vs.find(x=>x!==ref&&x!==right);
      answer=[fn==='cos'?right+ref:other+right,fn==='tan'?ref+right:ref+other];
    }else if(level===1&&!variant){answer=[Math.min(...nums),Math.max(...nums),'cos-down'];}
    else if(level===1){answer=[nums[0]*nums[2],nums[0]/nums[1]];}
    else if(!variant){answer=[nums[0]/nums[1]>nums[2]/nums[3]?'A':'P',Math.max(nums[0]/nums[1],nums[2]/nums[3]),'sine'];}
    else{const lengths=Array.from(prompt.matchAll(/= (\d+)/g),m=>Number(m[1]));answer=['tan',lengths[1]/lengths[0]];}
    assert.ok(q.grade(answer),prompt+' '+answer);
    assert.ok(!q.grade([...answer.slice(0,-1),'']),prompt);
  }
});
