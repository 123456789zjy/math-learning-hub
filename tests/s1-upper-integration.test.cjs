const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {runInNewContext}=require('node:vm');

require('../assets/shared/number-engine.js');
require('../assets/shared/math-renderer.js');
require('../assets/shared/lab-shell.js');
require('../assets/polygon-geometry.js');
require('../assets/s1-planar-geometry.js');
const ReviewMock=require('../assets/shared/review-mock.js');
const TopicalBank=require('../assets/shared/topical-bank.js');

function seeded(seed) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 2 ** 32);
}
const directory=chapter=>'labs/s1/chapter-'+String(chapter).padStart(2,'0')+'/';
const read=file=>readFileSync(file,'utf8');
const chapters=Array.from({length:8},(_,i)=>i+7);
for(const ch of chapters)require('../assets/s1-chapter-'+String(ch).padStart(2,'0')+'.js');

test('all upper sections and chapter reviews have stable, reachable curriculum entries',()=>{
  const base='https://example.test/math-hub/';
  const {chapters:curriculum}=runInNewContext(read('assets/curriculum.js')+'\nCURRICULUM.s1',
    {URL,document:{currentScript:{src:base+'assets/curriculum.js'}}});
  assert.equal(curriculum.length,14);
  let sections=0;
  for(const chapter of chapters){
    const model=globalThis.S1Labs[chapter];
    const routes=model.sections.map(section=>directory(chapter)+section.path+'/');
    assert.deepEqual(Array.from(curriculum[chapter-1][3]),routes);
    assert.equal(curriculum[chapter-1][4],directory(chapter)+'review/');
    for(const route of [...routes,curriculum[chapter-1][4]]){
      const page=read(route+'index.html');
      assert.ok(page.includes('data-chapter="'+chapter+'"'),route);
      if(route.endsWith('/review/')){
        assert.match(page,/shared\/chapter-review\.js[^>]*data-review-form="S1"/,route);
        assert.match(page,/shared\/review-practice\.js/,route);
        assert.doesNotMatch(page,/review-mock|s1-upper-lab\.js/,route);
      }else{
        assert.ok(page.includes('data-section="'+route.split('/').at(-2)+'"'),route);
        assert.equal(page.includes('data-school-bank="local-preview"'),false,route);
      }
    }
    sections+=model.sections.length;
  }
  assert.equal(sections,28);
});

test('generated section and mock responses grade consistently in all language modes',()=>{
  const random=seeded(741632);
  for(const chapter of chapters){
    const sections=globalThis.S1Labs[chapter].sections;
    for(let run=0;run<100;run++){
      for(const item of ReviewMock.original(chapter,sections.length,random)){
        for(const lang of ['zh','en','bi']){
          const description=ReviewMock.describe(item,lang);
          assert.ok(description.prompt.trim());
          assert.ok(description.steps.trim());
          if(description.options)assert.equal(description.options.filter(([response])=>ReviewMock.grade(item,response)).length,1);
          else assert.equal(ReviewMock.grade(item,item.q.answer),true);
        }
      }
      for(const section of sections){
        const q=section.generate(random,run%3), item={source:'upper',q};
        if(q.options)assert.equal(q.options.filter(response=>ReviewMock.grade(item,response)).length,1,section.path);
        else assert.equal(ReviewMock.grade(item,q.answer),true,section.path);
      }
    }
  }
});

test('admit only real upper section keys while preserving old section limits',()=>{
  const record=(id,section)=>({id,chapter:Number(section.split('.')[0]),section,release:'local-review',
    topic:'Topic',title:'Title',question:'Question',exampleHeadingVerified:true,exampleNumber:'Example 1'});
  const candidates=['8.5','9.5','10.4','11.3','12.3','13.2','14.4','7.3','06.1','10.5','14.5','5.5']
    .map((section,i)=>record('quiz-'+i,section));
  const load=TopicalBank.load(candidates,[],{teacher:true,hostname:'127.0.0.1'});
  assert.deepEqual(load.map(item=>item.section),candidates.slice(0,7).map(item=>item.section));
});
