const assert=require('node:assert/strict');
const {browser}=require('./browser-s1-upper.cjs');

const model='#lab-model ';
const ready='!!document.querySelector("#lab-model svg")';
const move=(w,key,delta,touch)=>w.drag(`${model}[data-lab-point="${key}"]`,delta,touch);
const reveal=(w,key)=>w.action('reveal',key);
const value=(w,key,v)=>w.input(`${model}[data-lab-control="${key}"]:not([type=range])`,v);
const pick=(w,key,v)=>w.click(`${model}button[data-lab-action="${key}"][data-value="${v}"]`);
const query=selector=>`document.querySelector(${JSON.stringify(model+selector)})`;
const count=(w,selector)=>w.evalJS(`document.querySelectorAll(${JSON.stringify(model+selector)}).length`);
const exists=async (w,selector,yes)=>assert.equal(await count(w,selector)>0,yes,selector);
const text=(w,selector)=>w.evalJS(`${query(selector)}.textContent`);
const fullText=w=>w.evalJS('document.querySelector("#lab-model").textContent');
const at=(w,key)=>w.evalJS(`Object.values(${query(`[data-lab-point="${key}"]`)}.dataset).join(",")`);
const noOverflow=async w=>assert.ok(await w.evalJS('document.documentElement.scrollWidth<=innerWidth+1'));
const zoomPoint='[data-lab-point="original"]';
const guides='[data-coordinate-guides]';
const result='[data-coordinate-result]';
const target='[data-coordinate-target]';
const image='[data-coordinate-image]';
const property='[data-coordinate-property]';
const congruence='[data-congruence-result]';
const sidePair='[data-congruence-pairs=side]';
const anglePair='[data-congruence-pairs=angle]';
const givens='[data-congruence-givens]';
const proof='[data-congruence-proof]';
const measures='[data-congruence-measures]';

async function open(w,ch,path){
  await w.navigate(`/labs/s1/chapter-${ch}/${path}/`,ready);
  await w.action('language','en');
  await noOverflow(w);
}
async function capture(w,key,enabled){if(enabled&&process.env.MATH_HUB_SCREENSHOTS)await w.snap(key);}

async function coordinates(w,touch,desktop){
  await open(w,10,'10.1-rectangular-coordinates');
  await exists(w,guides,false);
  await exists(w,result,false);
  await exists(w,'[data-lab-control=x]',false);
  const a0=await at(w,'a');
  await move(w,'a',[26,-23],touch);
  assert.notEqual(await at(w,'a'),a0);
  await reveal(w,'projection');
  await exists(w,guides,true);
  await exists(w,result,false);
  await w.action('undo');
  assert.equal(await at(w,'a'),a0);
  await exists(w,guides,true);
  await reveal(w,'position');
  assert.match(await text(w,result),/3, .?2/);
  await reveal(w,'precise');
  await value(w,'x',-2);
  assert.match(await text(w,result),/.?2, .?2/);
  await w.action('module',1);
  await exists(w,'[data-lab-control=x]',false);
  const cross=await at(w,'cross');
  await move(w,'cross',[-26,23],touch);
  assert.notEqual(await at(w,'cross'),cross);
  await reveal(w,'coordinates');
  assert.match(await fullText(w),/P\s*\(/);

  await open(w,10,'10.2-coordinate-distances');
  assert.doesNotMatch(await fullText(w),/\|.*\| = 7/);
  await reveal(w,'length');
  assert.match(await fullText(w),/\|.*\| = 7/);
  await w.action('module',1);
  await exists(w,target,false);
  await reveal(w,'target');
  await exists(w,target,true);
  assert.equal(await text(w,target),'B');
  await exists(w,result,false);
  await reveal(w,'coordinates');
  assert.match(await text(w,result),/B.*.?4, 2/);
  await reveal(w,'target');
  await exists(w,result,true);

  await open(w,10,'10.3-coordinate-areas');
  await exists(w,guides,false);
  await exists(w,result,false);
  await value(w,'skew',8);
  await reveal(w,'parts');
  assert.equal(await count(w,`${guides} line`),4,'external perpendicular including two right-angle strokes and base extension');
  await exists(w,result,false);
  await reveal(w,'area');
  assert.match(await text(w,result),/17\.5/);
  await reveal(w,'parts');
  await exists(w,guides,false);
  await exists(w,result,true);

  await open(w,10,'10.4-coordinate-transformations');
  const original=await at(w,'original');
  await move(w,'original',[26,-22],touch);
  assert.notEqual(await at(w,'original'),original);
  for(const selector of [image,guides,result,property])await exists(w,selector,false);
  await capture(w,'10-4-01-initial',desktop);
  await reveal(w,'image-translation');
  await exists(w,image,true);
  await exists(w,guides,false);
  await reveal(w,'guides-translation');
  await exists(w,guides,true);
  await exists(w,result,false);
  await reveal(w,'coordinates-translation');
  const before=await text(w,result);
  await move(w,'image',[-29,18],touch);
  assert.notEqual(await text(w,result),before);
  await exists(w,property,false);
  await reveal(w,'property-translation');
  await exists(w,property,true);
  await w.action('language','bi');
  await noOverflow(w);
  await capture(w,'10-4-02-independent-layers',desktop);
  await value(w,'kind','reflection');
  for(const selector of [image,guides,result,property])await exists(w,selector,false);
  await exists(w,'[data-lab-point=axis]',true);
  await reveal(w,'guides-reflection');
  await exists(w,guides,true);
  await exists(w,image,false);
  await value(w,'kind','rotation');
  await reveal(w,'image-rotation');
  await exists(w,guides,false);
  await exists(w,'[data-lab-point=angle]',true);
  await reveal(w,'guides-rotation');
  await exists(w,`${guides} path`,true);
  await reveal(w,'image-rotation');
  await exists(w,`${guides} path`,true);
  await w.action('reset');
  for(const selector of [image,guides,result,property])await exists(w,selector,false);
  await exists(w,zoomPoint,true);
}

async function congruentFigures(w,touch,desktop){
  await open(w,12,'12.1-congruent-triangles');
  const position=await at(w,'position');
  await move(w,'position',[-24,-25],touch);
  assert.notEqual(await at(w,'position'),position);
  for(const selector of [sidePair,anglePair,congruence])await exists(w,selector,false);
  await value(w,'mode','side');
  await exists(w,sidePair,false);
  await pick(w,'match','left:0');
  assert.equal(await count(w,`${sidePair} line`),4,'two paired edges and matching ticks');
  const marked=await w.evalJS(`${query(sidePair)}.innerHTML`);
  await pick(w,'match','left:1');
  assert.notEqual(await w.evalJS(`${query(sidePair)}.innerHTML`),marked);
  assert.equal(await count(w,`${sidePair} line`),4);
  await w.action('undo');
  assert.equal(await at(w,'position'),position);
  assert.equal(await count(w,`${sidePair} line`),4);
  await value(w,'mode','angle');
  await exists(w,sidePair,false);
  await pick(w,'match','left:2');
  assert.equal(await count(w,`${anglePair} path`),2);
  await capture(w,'12-1-one-angle-pair',desktop);
  await reveal(w,'angles');
  assert.equal(await count(w,`${anglePair} path`),6);
  await exists(w,congruence,false);
  await reveal(w,'statement');
  assert.match(await text(w,congruence),/≅/);
  await w.action('language','bi');
  await exists(w,congruence,true);
  await noOverflow(w);

  await open(w,12,'12.2-congruence-conditions');
  assert.doesNotMatch(await fullText(w),/fix the shape|The two triangles are congruent/);
  assert.match(await fullText(w),/Angle–angle–angle/);
  assert.equal(await count(w,'[data-construction-bar]'),6);
  await exists(w,'[data-constructed-triangle]',false);
  await w.action('module',2);
  await exists(w,'[data-lab-action=branch]',false);
  assert.doesNotMatch(await fullText(w),/valid constructions/);
  const polygons=()=>w.evalJS('Array.from(document.querySelectorAll("#lab-model polygon"),polygon=>polygon.getAttribute("points"))');
  const original=await polygons();
  await reveal(w,'branches');
  await exists(w,'[data-lab-action=branch]',true);
  await w.action('branch');
  assert.notDeepEqual(await polygons(),original);
  await reveal(w,'branches');
  assert.notDeepEqual(await polygons(),original);
  await reveal(w,'criterion');
  assert.match(await fullText(w),/not congruent/);
  await w.action('module',1);
  await exists(w,givens,false);
  await exists(w,proof,false);
  await exists(w,'[data-lab-control=reason]',false);
  await capture(w,'12-2-01-proof-initial',desktop);
  await exists(w,'[data-lab-action=reveal][data-value=proof]',false);
  await reveal(w,'givens');
  await exists(w,givens,true);
  assert.equal(await w.evalJS(`${query('[data-lab-control=reason]')}.value`),'');
  await pick(w,'pick','result');
  assert.match(await fullText(w),/equality has yet to be established/);
  await exists(w,'[data-lab-action=reveal][data-value=proof]',false);
  await pick(w,'pick','result');
  for(const which of ['side','other','common'])await pick(w,'pick',which);
  await value(w,'reason','SSS');
  await exists(w,proof,false);
  await reveal(w,'proof');
  assert.match(await text(w,proof),/ABC ≅ △ADC.*\[SSS\]/);
  await capture(w,'12-2-02-proof-revealed',desktop);
  await value(w,'case','SAS');
  await exists(w,givens,false);
  await exists(w,proof,false);
  await reveal(w,'givens');
  for(const which of ['side','angle','common'])await pick(w,'pick',which);
  await value(w,'reason','SAS');
  await reveal(w,'proof');
  assert.match(await text(w,proof),/≅.*\[SAS\]/);
  await value(w,'case','ASA');
  await reveal(w,'givens');
  for(const which of ['parallelOne','parallelTwo','common'])await pick(w,'pick',which);
  await value(w,'reason','ASA');
  await exists(w,proof,false);
  await reveal(w,'proof');
  assert.match(await text(w,proof),/alternate angles.*ABC ≅ △CDA.*\[ASA\]/s);
  await capture(w,'12-2-03-proof-parallel-revealed',desktop);
  await w.action('practice-open');
  for(const [level,kind] of ['correspondence','missing-given','enough-evidence'].entries()){
    const index=await w.evalJS(`(()=>{
      const makeRandom=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
      const section=S1Labs[12].sections[1];
      for(let seed=1000;seed<4000;seed++){
        const q=section.practice(makeRandom(seed),${level});
        if(q.kind===${JSON.stringify(kind)}){
          Math.random=makeRandom(seed);
          return q.options.findIndex(option=>q.grade(option));
        }
      }
      return -1;
    })()`);
    assert.ok(index>=0,kind+' appears with a valid option');
    await w.action('level',level);
    assert.equal(await w.evalJS('document.querySelector("#practice .upper-correct, #practice .upper-incorrect")'),null);
    await w.action('option',index);
    await w.action('submit');
    assert.equal(await w.evalJS('!!document.querySelector("#practice .upper-correct")'),true,kind+' submits');
  }

  await open(w,12,'12.3-congruent-figures');
  await value(w,'test','area');
  await exists(w,congruence,false);
  await exists(w,measures,false);
  await reveal(w,'comparison');
  assert.match(await text(w,measures),/Areas.*6.*6/);
  await exists(w,congruence,false);
  await reveal(w,'conclusion');
  assert.match(await text(w,congruence),/does not establish/);
  await reveal(w,'comparison');
  await exists(w,measures,false);
  await exists(w,congruence,true);
  await noOverflow(w);
}

async function main(){
  const w=await browser();
  try{
    for(const [width,height,touch] of [[1440,970,false],[1024,768,true],[768,1024,true],[390,844,true]]){
      await w.size(width,height,touch);
      await coordinates(w,touch,width===1440);
      await congruentFigures(w,touch,width===1440);
      console.log(`Ch10 and Ch12 — all 10 modules at ${width} × ${height}`);
    }
    assert.deepEqual(w.errors,[]);
  }finally{await w.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
