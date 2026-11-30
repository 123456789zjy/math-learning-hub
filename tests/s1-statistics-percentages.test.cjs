const test=require('node:test');
const assert=require('node:assert/strict');
const statistics=require('../assets/s1-chapter-08');
const percentages=require('../assets/s1-chapter-09');

let seed=0xcfa91287;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const number=f=>Number(f[0])/Number(f[1]);
const approximately=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} differs from ${b}`);
const ui={
  text:value=>Array.isArray(value)?value.join(' / '):String(value),
  escape:String, t:(zh,en)=>zh+' / '+en, svg:String, math:String, button:()=>'', range:()=>'', select:()=>'', visible:()=>false, reveal:()=>''
};

test('Statistics engine conserves frequency, pie angles and ordered raw data',()=>{
  const m=statistics.model;
  assert.deepEqual(m.sectors([0,0]).map(v=>v.angle),[0,0]);
  assert.deepEqual(m.sectors([0,4]).map(v=>v.angle),[0,360]);
  assert.deepEqual(m.frequency([19,20,21,39,40],20,0,3),[
    {lo:0,hi:19,count:1},{lo:20,hi:39,count:3},{lo:40,hi:59,count:1}]);
  assert.equal(m.frequency([50],10,0,5),null);
  assert.deepEqual(m.stemRows([20,32,33,32],[21,13,32,34,35]),[
    {stem:1,left:[],right:[3]},{stem:2,left:[0],right:[1]},{stem:3,left:[3,2,2],right:[2,4,5]}]);
  for(let sample=0;sample<160;sample++){
    const values=Array.from({length:18},()=>Math.floor(random()*100));
    const right=Array.from({length:17},()=>Math.floor(random()*100));
    const width=[1,4,5,10,20,25][sample%6];
    const buckets=m.frequency(values,width,0,Math.ceil(100/width));
    assert.equal(buckets.reduce((a,b)=>a+b.count,0),values.length);
    for(const [i,row] of buckets.entries()){
      assert(row.lo===i*width && row.hi-row.lo+1===width);
      assert.equal(row.count,values.filter(v=>row.lo<=v&&v<=row.hi).length);
    }
    assert(values.every(value=>buckets.filter(row=>row.lo<=value&&value<=row.hi).length===1));
    const samplePie=values.slice(0,4), sectors=m.sectors(samplePie);
    const total=samplePie.reduce((sum,value)=>sum+value,0);
    approximately(sectors.reduce((a,b)=>a+b.angle,0),total?360:0);
    assert(sectors.every((v,i)=>Math.abs(v.angle/360-samplePie[i]/total)<1e-10||total===0));
    const adjusted=m.reallocate(samplePie,1,1+Math.floor(random()*200));
    assert.equal(adjusted[0]+adjusted[1]+adjusted[2]+adjusted[3],total);
    assert.equal(adjusted[0],samplePie[0]);
    assert.equal(adjusted[3],samplePie[3]);
    assert(adjusted.every(v=>v>=0&&Number.isInteger(v)));
    const stems=m.stemRows(values,right);
    assert.deepEqual(m.reconstruct(stems,'left').sort((a,b)=>a-b),[...values].sort((a,b)=>a-b));
    assert.deepEqual(m.reconstruct(stems,'right').sort((a,b)=>a-b),right.sort((a,b)=>a-b));
  }
});

test('Dual axes use their own physical coordinates and draggable bounds',()=>{
  const m=statistics.model;
  const bars=m.chartCoordinates([0,30,60],60);
  const line=m.chartCoordinates([0,50,100],100);
  assert.deepEqual(bars.map(p=>p.y),line.map(p=>p.y));
  assert.deepEqual(bars.map(p=>p.x),line.map(p=>p.x));
  assert.equal(bars[1].y,173);
  assert.equal(m.chartValue(173,60),30);
  assert.equal(m.chartValue(173,100),50);
  const module=statistics.sections[1].modules[0];
  const preset=module.initial(),s=module.move(preset,'line1',[200,173]),t=module.move(s,'bar1',[200,68]);
  assert.equal(s.passes[1]/s.bars[1],0.5);assert.equal(t.bars[1],60);assert.equal(s.bars[1],preset.bars[1]);
  assert.equal(t.passes[1],s.passes[1]);
  assert.equal(t.passes[1]/t.bars[1],0.4);
  const html=module.render(t,ui);
  assert.match(html,/Pass rate/);assert.match(html,/Visitors/);assert.match(html,/data-lab-point="line1"/);
});

test('Statistics reveal changes explanations without replacing the plotted mathematical data',()=>{
  const teacher = (...keys) => ({...ui,visible:value=>keys.includes(value)});
  const pie=statistics.sections[0].modules[1],pieModel=pie.initial();
  const hiddenPie=pie.render(pieModel,ui),markedPie=pie.render(pieModel,teacher('focus'));
  const shownPie=pie.render(pieModel,teacher('shares')),rulePie=pie.render(pieModel,teacher('rule'));
  assert.doesNotMatch(hiddenPie,/data-pie-(focus|reading|rule)|360°/);
  assert.match(markedPie,/data-pie-focus="B"/);
  assert.doesNotMatch(markedPie,/data-pie-(reading|rule)|360°/);
  assert.match(shownPie,/B · 26\.67% · 96°/);
  assert.doesNotMatch(shownPie,/360°/);
  assert.match(rulePie,/data-pie-rule.*× 360° = 96°/);
  assert.doesNotMatch(rulePie,/data-pie-reading/);
  const paths=html=>html.match(/<path d="M201 158[^"]*"/g);
  assert.deepEqual(paths(shownPie),paths(hiddenPie));
  assert.deepEqual(paths(markedPie),paths(hiddenPie));
  const dual=statistics.sections[1].modules[0],dualModel=dual.initial();
  assert.doesNotMatch(dual.render(dualModel,ui),/50% = 24/);
  assert.match(dual.render(dualModel,teacher('derived-count')),/48 × 50% = 24/);
  assert.doesNotMatch(dual.render(dualModel,ui),/Equal heights can represent different readings/);
  assert.match(dual.render(dualModel,teacher('axes')),/Equal heights can represent different readings/);
  const sort=statistics.sections[2].modules[0],placement=sort.act(sort.initial(),'place','continuous');
  assert.doesNotMatch(sort.render(placement,ui),/data-classification-result/);
  assert.match(sort.render(placement,teacher('classification')),/data-classification-result.*Discrete data/);
  const stem=statistics.sections[4].modules[0],stemModel=stem.initial();
  assert.doesNotMatch(stem.render(stemModel,ui),/28 = 2 × 10 \+ 8/);
  assert.match(stem.render(stemModel,teacher('place-value')),/28 = 2 × 10 \+ 8/);
  assert.doesNotMatch(stem.render(stemModel,ui),/Key: 3/);
  assert.match(stem.render(stemModel,teacher('key')),/Key: 3/);
});

test('Statistics interactions accept and refuse final card positions',()=>{
  const [grouped]=statistics.sections[3].modules.slice(1);
  const s=grouped.initial();
  assert(grouped.dropAt('v0',[70,150],s));
  assert(!grouped.dropAt('v0',[180,150],s));
  assert(!grouped.dropAt('v0',[70,90],s));
  const picked=grouped.move(s,'v0',[70,150]);
  assert(picked.done[0]);
  assert.equal(grouped.move(picked,'v0',[180,150]).message,'retry');
  const changed=grouped.act(picked,'value',2.0);
  assert(!changed.done[0]);
  assert.equal(changed.data[0],20);
  const classifier=statistics.sections[2].modules[0];
  assert(classifier.dropAt('case0',[150,120],classifier.initial()));
  assert(!classifier.dropAt('case0',[320,120],classifier.initial()));
  const model=classifier.move(classifier.initial(),'case0',[150,120]);
  assert.equal(model.placed[0],'discrete');
  const stem=statistics.sections[4].modules[1];
  assert(stem.dropAt('a0',[320,130],stem.initial()));
  assert(stem.move(stem.initial(),'a0',[320,130]).done.a0);
  assert(!stem.dropAt('a0',[320,164],stem.initial()));
});

test('Percentage engine preserves reference denominators and handles zeros',()=>{
  const m=percentages.model;
  assert.deepEqual(m.rate(175,100),[7n,4n]);
  assert.deepEqual(m.rate(3,500),[3n,500n]);
  assert.equal(m.change(0,120).fraction,null);
  assert.deepEqual(m.change(120,90),{difference:-30,fraction:[-1n,4n]});
  assert.deepEqual(m.reverse(84,-30),[120n,1n]);
  assert.equal(m.reverse(0,-100),null);
  assert.deepEqual(m.combined([[10000,15000],[30000,24000]]),{difference:-1000,fraction:[-1n,40n]});
  assert.deepEqual(m.discount(20000,15000),{amount:5000,fraction:[1n,4n]});
  assert.deepEqual(m.change(12000,15000),{difference:3000,fraction:[1n,4n]});
  approximately(number(m.change(9000,15000).fraction)*100,66+2/3);
  const calculation={...ui,visible:key=>key==='calculation'};
  const c=percentages.sections[0].modules[0],small=c.act(c.initial(),'ticks',60);
  assert.doesNotMatch(c.render(small,ui),/0\.006/);
  assert.match(c.render(small,calculation),/0\.006/);
  assert.match(c.render(c.act(c.initial(),'ticks',15600),calculation),/1\.56/);
  const offer=percentages.sections[4].modules[0];
  const free=offer.act(offer.act(offer.initial(),'mode','marked'),'p',100);
  assert.match(offer.render(free,calculation),/requires a selling price of zero/);
  assert.match(offer.render(offer.act(free,'sale',0),calculation),/zero selling price does not determine/);
  const stems=statistics.sections[4].modules[0];
  const three=stems.act(stems.initial(),'digits',3);
  assert.equal(three.a[0],128);
  assert.equal(stems.act(three,'value',103).a[0],103);
  assert.match(stems.render(three,{...ui,visible:key=>key==='key'}),/10 \| 3 means 103/);
  const legal=offer.act(offer.initial(),'marked',103);
  assert.match(offer.render(legal,calculation),/approx|≈/);
  for(let trial=0;trial<160;trial++){
    const original=1+Math.floor(random()*100000), p=Math.floor(random()*244)-95;
    const result=m.apply(original,[BigInt(100+p),100n]);
    assert.equal(result[0]*100n, BigInt(original*(100+p))*result[1]);
    const current=original*(100+p);
    assert.equal(number(m.reverse(current,p)),original*100);
    assert.equal(m.change(original,original).difference,0);
  }
});

function expectedStats(section,q){
  const f=q.facts;
  switch(section){
    case 0:
      if(f.kind==='bar')return f.values[f.i];
      if(f.kind==='line')return Math.max(f.values[f.a],f.values[f.b])-Math.min(f.values[f.a],f.values[f.b]);
      return f.counts[f.j]*360/f.counts.reduce((sum,n)=>sum+n,0);
    case 1:
      if(f.kind==='count')return f.values[f.i];
      if(f.kind==='rate')return f.rates[f.i];
      return f.values[f.i]/100*f.rates[f.i];
    case 2:return (f.why?0:f.type==='discrete'?0:1)-f.offset;
    case 3:return f.d.map(n=>f.lo<=n&&n<=f.hi?1:0).reduce((a,b)=>a+b,0);
    case 4:
      if(f.kind==='decode')return +(''+f.stem+f.leaf);
      if(f.kind==='repeat')return f.a.reduce((n,v)=>n+(v===f.pick),0);
      return Math.abs(f.a.slice().sort((a,b)=>b-a)[0]-f.b.slice().sort((a,b)=>b-a)[0]);
  }
}
function expectedPercent(section,f){
  switch(section){
    case 0:
      if(f.kind==='decimal')return f.ticks/1e4;
      if(f.kind==='percent')return f.ticks/1e2;
      return (1-f.a/100)-f.b/100;
    case 1:
      if(f.kind==='rate')return f.portion/f.reference*100;
      if(f.kind==='part')return f.reference*f.p/100;
      return f.portion/f.p*100;
    case 2:
      if(f.kind==='rate')return (f.current/f.original-1)*100;
      if(f.kind==='new')return f.original+(f.p*f.original/100);
      return f.current/(1+f.p/100);
    case 3:
      if(f.kind==='rate')return (f.sale-f.cost)*100/f.cost;
      if(f.kind==='sale')return f.cost+f.p*f.cost/100;
      return ((f.sale+f.otherSale)/(f.cost+f.other)-1)*100;
    case 4:
      if(f.kind==='sale')return f.marked-f.marked*f.p/100;
      if(f.kind==='rate')return 100-f.sale/f.marked*100;
      return 100*f.sale/(100-f.p);
  }
}
test('Each Chapter 8–9 assessment level withstands 100 seeded independent checks',()=>{
  let count=0;
  for(const [chapter,subject] of [[8,statistics],[9,percentages]]){
    for(const [section,lab] of subject.sections.entries()){
      for(let level=0;level<3;level++)for(let trial=0;trial<100;trial++){
        const q=lab.generate(random,level);
        assert.equal(q.prompt.length,2);assert.equal(q.solution.length,2);
        assert(q.hint?.every(Boolean));
        if(q.options){
          assert.equal(new Set(q.options.map(option=>JSON.stringify(option))).size,q.options.length);
          const check=expectedStats(section,q), size=q.options.length;
          assert.equal(Number(q.answer),(check%size+size)%size);
          assert(q.options[Number(q.answer)][1].startsWith(q.facts.type==='discrete'?'Discrete':'Continuous'));
          q.options.forEach((option,index)=>assert.equal(q.grade(option),index===Number(q.answer)));
        }else{
          const expected=chapter===8?expectedStats(section,q):expectedPercent(section,q.facts);
          approximately(Number(q.answer),expected);
          assert(q.grade(q.answer),lab.path+' rejected '+q.answer);
          assert(!q.grade(String(Number(q.answer)+1)));
          assert(!q.grade(''));
          if(typeof q.figure==='function')assert(q.figure(ui).length>0);
        }
        count++;
      }
    }
  }
  assert.equal(count,3000);
});
