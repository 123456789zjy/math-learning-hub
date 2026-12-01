const assert=require('node:assert/strict'),test=require('node:test');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
const {models,sections}=require('../assets/s2-trigonometry');
const tol=(a,b)=>Math.abs(a-b)<1e-8;
test('right triangles reconstructed from any given leg or hypotenuse satisfy cosine law and angular agreement',()=>{
  for(let theta=10;theta<=80;theta++)for(let len=2;len<=12;len++)for(const role of ['O','A','H']){
    const l=models.lengthsFor(theta,role,len);
    assert.ok(tol(l[role],len));assert.ok(tol(l.A*l.A+l.O*l.O,l.H*l.H));
    assert.ok(tol(Math.atan2(l.O,l.A)*180/Math.PI,theta));
    for(const r of ['O','A','H'])for(const ref of ['A','C'])assert.equal(models.roleAt(ref,models.edgeFor(ref,r)),r);
  }
});
test('geometric lengths and labelled givens determine 1575 practice answers',()=>{
  let state=197;const rng=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
  const u={svg:s=>s,t:(_,en)=>en};
  for(const [i,section] of sections.entries())for(let level=0;level<3;level++)for(let j=0;j<105;j++){
    const q=section.generate(rng,level),en=q.prompt[1],fig=q.figure(u);
    assert.ok(fig&&!fig.includes('NaN'));if(i===0){
      assert.ok(q.options.some(o=>(Array.isArray(o)?o[1]:o)===q.answer)); continue;
    }
    const labels=[...fig.matchAll(/<text\b[^>]*>([^<]+)<\/text>/g)].map(x=>x[1]);
    const known=labels.filter(s=>s.endsWith(' cm')).map(parseFloat);
    let exact;
    if(i===1){
      const [fn,ref]=en.match(/(sin|cos|tan) ∠([AC])/).slice(1);
      const [a,b,h]=known,o=ref==='A'?b:a,d=ref==='A'?a:b;
      exact=fn==='sin'?o/h:fn==='cos'?d/h:o/d;
    }else if(i===2){
      const [,ref,deg]=en.match(/∠([AC]) = (\d+)°/);
      const legLengths=ref==='A'?{AB:Math.cos(+deg*Math.PI/180),BC:Math.sin(+deg*Math.PI/180),AC:1}:
        {AB:Math.sin(+deg*Math.PI/180),BC:Math.cos(+deg*Math.PI/180),AC:1};
      const tagged=[...fig.matchAll(/data-labelled-edge="([A-C]{2})"><text[^>]*>([^<]+)<\/text>/g)];
      const given=tagged.find(([,edge,label])=>label.endsWith(' cm')),target=tagged.find(([,edge,label])=>label==='x');
      exact=known[0]*legLengths[target[1]]/legLengths[given[1]];
    }else if(i===3){
      const [a,b]=known,ref=en.match(/∠([AC])/)[1];
      const theta=(level===1?Math.acos(a/b):Math.atan2(b,a))*180/Math.PI;
      exact=ref==='A'?theta:90-theta;
    }else{
      const [h,d,angle]=en.match(/[\d.]+(?= m|°)/g).map(Number);
      const run=h/Math.tan(angle*Math.PI/180);
      exact=level===0?Math.atan2(h,d)*180/Math.PI:level===1?run:(run+d)*h/2;
    }
    assert.equal(q.answer,Number(exact.toPrecision(3)),en);
    assert.ok(q.grade(String(q.answer)));
  }
});
