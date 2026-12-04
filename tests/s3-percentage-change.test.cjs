const test=require('node:test'),assert=require('node:assert/strict');
const N=require('../assets/shared/number-engine');require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
const {sections,chainModel,timeModel,stamp,generate}=require('../assets/s3-percentage-change');
const {grade}=require('../assets/shared/review-mock');
const [chain,timeline]=[sections[1].modules[0],sections[2].modules[0]];
const rngFrom=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const ui={t:(_zh,en)=>en,svg:s=>s, math:s=>s,select:()=>'',range:()=>'',button:()=>'',reveal:()=>'',visible:()=>false};
const submit=(q,a)=>grade({source:'upper',q},a);
const n=x=>Number(x[0])/Number(x[1]),close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);

test('successive versus trial references, whole-card swaps and zero-factor boundaries',()=>{
  const starter=chain.initial();let s=starter;
  assert.doesNotMatch(chain.render(s,ui),/data-percent-evidence/);
  s=chain.act(s,'drop','R1|S1');assert.equal(chainModel(s).final,null);
  s=chain.act(chain.act(s,'pick','R0'),'socket','S0');
  let model=chainModel(s);assert.deepEqual(model.after.map(n),[200,160]);
  assert.deepEqual(model.changes.map(n),[40,-40]);
  s=chain.act(s,'base','original');assert.equal(n(chainModel(s).claim),168);
  let other=chain.act(s,'swap');assert.deepEqual(chainModel(other).after.map(n),[128,160]);
  assert.deepEqual(chain.act(s,'drop','R0|S1').slots,[1,0]);
  s=chain.act(s,'r0',20);model=chainModel(s);
  assert.equal(n(model.final),153.6);assert.equal(n(model.net),-4);
  other=chain.act(s,'r0',-100);assert.equal(n(chainModel(other).final),0);
  assert.equal(chain.act(s,'r0',-101),s);assert.equal(chain.act(s,'stock',0),s);
});

test('components retain a common original total at both endpoints and throughout a divider drag',()=>{
  const s=chain.act(chain.initial(),'mode','parts');
  assert.equal(n(chainModel(s).final),176);assert.equal(n(chainModel(s).net),10);
  assert.equal(n(chainModel(chain.act(s,'part',80)).final),160);
  const width=326/1.2;
  for(let i=0;i<=160;i++){
    const moved=chain.move(s,'divider',[22+i*width/160,56]),g=chainModel(moved);
    assert.equal(moved.part,i);assert.equal(n(g.base[0])+n(g.base[1]),160);
    close(n(g.final),i*1.2+(160-i)*.8);
  }
  assert.equal(chain.move(s,'divider',[-100,50]).part,0);
  assert.equal(chain.move(s,'divider',[600,50]).part,160);
});

test('forward and backward time steps, a distinct observation and phase boundary, and exact mixed chains',()=>{
  let s=timeline.initial();
  assert.equal(s.time,0);assert.equal(s.done,0);assert.doesNotMatch(timeline.render(s,ui),/data-percent-evidence/);
  s=stamp(stamp(s,false),false);
  assert.deepEqual([s.time,s.done],[2,2]);assert.equal(n(timeModel(s).amounts[2]),125);assert.equal(n(timeModel(s).fixed[2]),120);
  let repeat=stamp(s,true);assert.deepEqual(timeModel(repeat).amounts.map(n),[80,100,125,156.25]);
  s=timeline.act(s,'mode','mixed');
  repeat=stamp(s,true);assert.deepEqual([repeat.time,repeat.done],[2,2]);
  assert.equal(n(timeModel(stamp(repeat,true)).amounts[3]),100);
  let observed=timeline.move(repeat,'time',[30,52]);assert.equal(observed.time,0);assert.equal(observed.k,2);assert.equal(observed.done,2);
  observed=timeline.move(observed,'boundary',[132,132]);assert.equal(observed.time,0);assert.equal(observed.k,1);assert.equal(n(timeModel(observed).amounts[3]),64);
  s={...timeline.initial(),r:-25,n:2,final:45};s=timeline.act(s,'direction','back');
  assert.deepEqual(timeModel(s).amounts.map(n),[80,60,45]);s=stamp(s,true);assert.equal(s.time,0);
  for(const final of [0,45]){const singular={...s,r:-100,final};assert.equal(timeModel(singular).original,null);assert.equal(stamp(singular,false),singular);}
  assert.deepEqual(timeModel({...timeline.initial(),r:-100}).amounts.map(n),[80,0,0,0]);
  assert.deepEqual(timeModel({...timeline.initial(),n:0,k:0}).amounts.map(n),[80]);
  assert.deepEqual(timeModel({...timeline.initial(),r:0}).amounts.map(n),[80,80,80,80]);
});

function times(start,rate,count){let v=start;for(let j=0;j<count;j++)v=N.calc('×',v,N.frac(100+rate,100));return v;}
const asString=v=>v[0]+'/'+v[1];
const one=N.frac(1),pct=(now,old)=>N.calc('×',N.calc('−',N.calc('÷',now,old),one),N.frac(100));
const num=v=>N.parse(v);
function solve(q){
 const en=q.prompt[1].replace(/−/g,'-'), family=q.family;
 const values=[...en.matchAll(/[-+]?\d+(?:\.\d+)?/g)].map(m=>m[0]);
 const [a,b,c,d,e]=values.map(Number);
 if(family==='chain'){const end=times(times(num(values[0]),b,1),c,1);return [asString(end),asString(pct(end,num(values[0])))];}
 if(family==='single')return asString(pct(num(values[1]),num(values[0])));
 if(family==='weighted')return asString(N.frac(a*c+b*d,a+b));
 if(family==='rectangle'||family==='volume')return asString(pct(times(times(one,a,family==='volume'?2:1),b,1),one));
 if(family==='preserve')return asString(pct(N.frac(100,100+a),one));
 if(family==='inverse')return asString(N.calc('÷',num(values[2]),times(times(one,b,1),a,1)));
 if(['loss','increase'].includes(family)){const end=times(num(values[0]),b,c);return [asString(end),asString(family==='loss'?N.calc('−',num(values[0]),end):N.calc('−',end,num(values[0])))];}
 if(['earlier','reverse-phases'].includes(family)){let prod=times(one,b,c);if(d!==undefined)prod=times(prod,d,e);return asString(N.calc('÷',num(values[0]),prod));}
 if(family==='elapsed'){
   const n=(d-a)*(en.includes('per quarter')?4:2),end=times(num(values[1]),-c,n);
   return String(Math.round(Number(end[0])/Number(end[1])));
 }
 const end=times(times(num(values[0]),b,c),d,e);return [asString(end),asString(pct(end,num(values[0])))];
}
for(const [id,levels] of Object.entries({1:[['chain','single'],['weighted','rectangle'],['preserve','inverse','volume']],2:[['loss','increase'],['earlier','elapsed'],['phases','reverse-phases']]})){
  for(const [level,types] of levels.entries())for(const [j,family] of types.entries()){
    test(family+' • 1,000 original questions independently solved from visible givens',()=>{
      const rng=rngFrom(33132+99*level+j),seen=new Set();
      for(let i=0;i<1000;i++){
        const q=generate(+id,rng,level,family,i===0),answer=solve(q);
        assert.ok(submit(q,answer),q.prompt[1]+' / '+String(answer));
        assert.ok(!submit(q,q.fields?['?','?']:'?'));
        if(q.fields)assert.ok(!submit(q,[answer[0],'']));
        seen.add(q.prompt[1]);
      }
      assert.ok(seen.size>=4);
    });
  }
}
