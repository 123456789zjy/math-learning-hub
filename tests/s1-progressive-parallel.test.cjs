const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../assets/shared/math-renderer.js');
const G=require('../assets/s1-planar-geometry.js');
const chapter=require('../assets/s1-chapter-11.js');
const lab=chapter.sections[1].modules[0];
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);
const t=(zh,en)=>en, text=value=>Array.isArray(value)?value[1]:value;
const ui={...G,t,text,escape:M.escape,math:M.equation,range:()=>'',button:(key,name)=>`<button data-test="${key}">${text(name)}</button>`};

test('Parallel reveal renders no initial answers, then only the selected pair, with optional neutral labels',()=>{
  const initial=lab.initial();
  const render=s=>lab.render(s,ui);
  const counts=html=>['domain','measure','label'].map(kind=>(html.match(new RegExp('data-parallel-'+kind+'=', 'g'))||[]).length);
  assert.deepEqual(counts(render(initial)),[0,0,0]);
  assert.doesNotMatch(render(initial),/data-parallel-conclusion|data-lab-action="pick"|[0-9]°/);
  let s=lab.act(initial,'preset','corresponding');
  assert.deepEqual(counts(render(s)),[2,0,0]);
  assert.doesNotMatch(render(s),/data-parallel-conclusion|[0-9]°/);
  const initialPair=chapter.parallelPairs(chapter.parallelGeometry(s),'corresponding')[0];
  s=lab.act(s,'pick','L3');
  assert.notEqual(s.presentation.pair,0);
  assert.notDeepEqual(chapter.parallelPairs(chapter.parallelGeometry(s),'corresponding')[s.presentation.pair],initialPair);
  s=lab.act(s,'show');
  assert.deepEqual(counts(render(s)),[2,2,0]);
  assert.match(render(s),/data-parallel-conclusion/);
  s=lab.act(s,'labels');
  assert.deepEqual(counts(render(s)),[2,2,6]);
  s=lab.act(s,'preset','interior');
  assert.deepEqual(counts(render(s)),[2,0,8]);
  assert.doesNotMatch(render(s),/data-parallel-conclusion/);
  s=lab.act(s,'preset','interior');
  assert.deepEqual(counts(render(s)),[0,0,8]);
  const rightAngle=lab.act(lab.act(initial,'transversal',90),'preset','corresponding');
  const shownDomains=html=>[...html.matchAll(/<g data-parallel-domain="[^"]+">([^]*?)<\/g>/g)].map(match=>match[1]);
  assert.ok(shownDomains(render(rightAngle)).every(body=>!body.includes('<line ')));
  assert.ok(shownDomains(render(lab.act(rightAngle,'show'))).every(body=>body.includes('<line ')));
  const {presentation:_,...geometry}=s;
  const {presentation:__,...original}=initial;
  assert.deepEqual(geometry,original);
});

test('All position pairings stay valid under rotation, spread and skew, including the minimum crossing angle',()=>{
  const relations={corresponding:4,alternate:2,interior:2,opposite:4};
  let cases=0;
  for(const transversal of [30,31,45,61,90,135,149,150])
    for(const base of [-10,-3,0,8,10])
      for(const tilt of [-15,-9,0,8,15]){
        const model=chapter.parallelGeometry({...lab.initial(),transversal,base,tilt,lock:false,upper:2,lower:-2});
        assert.equal(model.parallel,tilt===0);
        for(const point of [model.top,model.bottom]){
          const [x,y]=G.frame(320,182,39).point(point);
          assert.ok(x>25&&x<615&&y>25&&y<335);
        }
        for(const [relation,count] of Object.entries(relations)){
          const pairs=chapter.parallelPairs(model,relation);
          assert.equal(pairs.length,count);
          assert.equal(new Set(pairs.flat()).size,2*count);
          for(const [p,q] of pairs){
            assert.equal(chapter.angleRelation(model,q,p),relation);
            const [a,b]=[model.angles[p],model.angles[q]];
            assert.ok(a.span>=5-1e-8&&b.span>=5-1e-8,'bounded away from a coincident line');
            if(relation==='opposite'){
              assert.equal(a.id,b.id);
              close(G.angle(a.ray,b.ray),180);
              close(a.span,b.span);
            }else{
              assert.notEqual(a.id,b.id);
              const relativeSide=x=>Math.sin(G.radians(x.start+x.span/2-transversal))>0;
              assert.equal(relativeSide(a)===relativeSide(b),relation!=='alternate');
              if(relation==='interior'||relation==='alternate'){
                const interiorDirection=x=>x.id==='U'?transversal+180:transversal;
                const lineDirection=x=>x.id==='U'?base:base+tilt;
                [a,b].forEach(x=>assert.ok(
                  Math.sin(G.radians(interiorDirection(x)-lineDirection(x)))*
                  Math.sin(G.radians(x.start+x.span/2-lineDirection(x)))>0));
              }
              if(relation==='interior')close(Math.abs(a.span+b.span-180),Math.abs(tilt));
              else close(Math.abs(a.span-b.span),Math.abs(tilt));
            }
          }
        }
        cases++;
      }
  assert.equal(cases,200);
});

test('Unlocking leaves the current drawing in place, tilting preserves its selected relationship and updates its measurements',()=>{
  let s=lab.act(lab.act(lab.initial(),'preset','alternate'),'show');
  const initial=lab.render(s,ui);
  assert.match(initial,/alternate angles are equal/i);
  s=lab.act(s,'lock');
  assert.equal(chapter.parallelGeometry(s).parallel,true);
  const bottom=chapter.parallelGeometry(s).bottom;
  const target=G.frame(320,182,39).point(G.at(bottom,-13,2.05));
  s=lab.move(s,'tilt',target);
  const result=lab.render(s,ui);
  assert.equal(s.tilt,-13);
  assert.equal(s.presentation.relation,'alternate');
  assert.match(result,/≠/);
  assert.match(result,/The lines are not parallel/);
  assert.doesNotMatch(result,/alternate angles are equal/i);
  const opposite=lab.act(lab.act(s,'preset','opposite'),'show');
  assert.match(lab.render(opposite,ui),/vertically opposite angles are equal/i);
  assert.doesNotMatch(lab.render(opposite,ui),/The lines are not parallel/);
  assert.equal(lab.move(s,'transversal',[318,182]).transversal,30);
});
