const assert=require('node:assert/strict');
const {test}=require('node:test');
require('../assets/shared/math-renderer.js');
const geometry=require('../assets/s1-planar-geometry.js');
const chapter=require('../assets/s1-chapter-11.js');

const ui={
  t:(zh,en)=>en,
  text:label=>label[1],
  svg:geometry.svg,
  math:line=>line,
  button:()=>'',
  range:()=>''
};
const [lines,rays,angleType]=chapter.sections[0].modules;
const triangle=chapter.sections[2].modules[0];
const layers=html=>Array.from(html.matchAll(/data-angle-reveal="([^"]+)"/g),match=>match[1]);
const printedMeasures=html=>Array.from(html.matchAll(/(-?\d+(?:\.\d+)?)°<\/text>/g),match=>Number(match[1]));
const render=(module,state)=>module.render(state,ui);

test('11.1 pair controls select one relationship and their measures explain it only on request',()=>{
  const initial=lines.initial();
  assert.deepEqual(layers(render(lines,initial)),[]);
  assert.deepEqual(printedMeasures(render(lines,initial)),[]);
  const testOrientations=[[16,73],[16,106],[111,251],[310,38],[359,5],[6,359]];
  for(const [a,b] of testOrientations){
    const input={...initial,a,b};
    let selected=lines.act(input,'adjacent');
    let view=render(lines,selected);
    assert.deepEqual(layers(view),['adjacent','names']);
    assert.doesNotMatch(view,/sum to 180°/);
    selected=lines.act(selected,'values');
    view=render(lines,selected);
    const adjacent=printedMeasures(view);
    assert.equal(adjacent.length,2);
    assert.equal(adjacent[0]+adjacent[1],180);
    assert.match(view,/sum to 180°/);
    selected=lines.act(selected,'opposite');
    for(const pair of [0,1]){
      selected=lines.act(selected,'opposite-pair',pair);
      view=render(lines,selected);
      assert.deepEqual(layers(view),['opposite','values']);
      assert.deepEqual(printedMeasures(view),[adjacent[pair],adjacent[pair]]);
      assert.match(view,pair?/B and D are equal/:/A and C are equal/);
    }
    assert.deepEqual([selected.a,selected.b],[a,b]);
    assert.equal(printedMeasures(render(lines,lines.act(selected,'opposite'))).length,4);
  }
  const moved=lines.act(initial,'a',194);
  assert.equal(moved.a,194);
  assert.equal(lines.act(moved,'a',73),moved);
});

test('11.1 point and type modules keep all answers out of the initial drawing',()=>{
  const start=rays.initial();
  assert.deepEqual(layers(render(rays,start)),[]);
  const highlighted=rays.act(start,'angles');
  assert.deepEqual(layers(render(rays,highlighted)),['at-point']);
  assert.doesNotMatch(render(rays,highlighted),/360°/);
  const revealed=rays.act(highlighted,'values');
  const rotated=rays.act(revealed,'a',350);
  const measures=printedMeasures(render(rays,rotated));
  assert.equal(measures.reduce((a,b)=>a+b),360);
  assert.match(render(rays,rays.act(rotated,'sum')),/= 360°/);
  assert.equal(rotated.presentation,revealed.presentation);
  const initial=angleType.initial();
  for(const [degree,classification] of [[0,'Zero angle'],[90,'Right angle'],[180,'Straight angle'],[360,'Complete turn']]){
    const state=angleType.act(initial,'angle',degree);
    assert.deepEqual(layers(render(angleType,state)),[]);
    assert.match(render(angleType,angleType.act(state,'classification')),new RegExp(classification));
    assert.deepEqual(printedMeasures(render(angleType,angleType.act(state,'measure'))),[degree]);
  }
});

test('11.3 independently shows angles, measures, assembly and formula on three types of triangle',()=>{
  for(const shape of ['acute','right','obtuse']){
    const initial=triangle.act(triangle.initial(),'sample',shape);
    for(let flags=0;flags<16;flags++){
      const keys=['angles','values','assembly','formula'];
      const model=keys.filter((_,i)=>flags&(1<<i)).reduce((s,key)=>triangle.act(s,key),initial);
      assert.equal(model.points,initial.points);
      const html=render(triangle,model);
      assert.equal(html.includes('data-angle-rule="triangle-sum"'),model.presentation.formula);
      assert.equal(html.includes('= 180°'),model.presentation.formula);
      assert.equal(printedMeasures(html).length,model.presentation.values?3:0);
      const expected=['angles','assembly','values'].filter(key=>model.presentation[key]).map(key=>'triangle-'+key);
      assert.deepEqual(layers(html),expected);
    }
  }
});

test('11.3 piece motion uses the current vertices and survives conceal/reveal',()=>{
  const start=triangle.act(triangle.initial(),'assembly');
  const midway=triangle.act(start,'progress',60);
  const hidden=triangle.act(midway,'assembly');
  assert.deepEqual(layers(render(triangle,hidden)),[]);
  assert.equal(hidden.progress,60);
  assert.equal(triangle.act(hidden,'progress',100),hidden);
  const restored=triangle.act(hidden,'assembly');
  assert.equal(render(triangle,restored),render(triangle,midway));
  const moved=triangle.move(restored,'C',[400,146]);
  assert.equal(moved.presentation,restored.presentation);
  assert.equal(moved.progress,60);
  assert.notEqual(render(triangle,moved),render(triangle,restored));
  const assembly=chapter.assembly(moved.points.map((_,i)=>geometry.inner(moved.points,i)),1);
  assert.ok(Math.abs(assembly[2].start+assembly[2].span-180)<1e-7);
});
