const test=require('node:test');
const assert=require('node:assert/strict');
const {section,inverseFacts}=require('../labs/s1/chapter-08/8.1-statistical-diagrams/charts');
const {build,levels}=require('../labs/s1/chapter-08/8.1-statistical-diagrams/practice');
const [bars,pie,months]=section.modules;
const sum=a=>a.reduce((n,v)=>n+v,0);
const ui=keys=>({
  text:pair=>Array.isArray(pair)?pair[1]:String(pair),t:(_,en)=>en,
  svg:body=>body,math:body=>body,visible:key=>keys.includes(key),
  button:()=>'',select:()=>'',reveal:()=>'',range:()=>''
});
let state=8107;
const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);

test('8.1 one new vote versus one reassigned vote',()=>{
  const first=bars.initial(),moved=bars.act(first,'drop','3|1');
  assert.deepEqual(moved.data,[12,32,24,35,18]);
  assert.deepEqual(bars.act(first,'value',32).data,[12,32,24,36,18]);
  const again=bars.act(bars.act(moved,'vote','3'),'vote','1');
  assert.deepEqual(again.data,[12,33,24,34,18]);
  assert.deepEqual(bars.act(again,'drop','3|1').data,[12,34,24,33,18]);
  assert.match(bars.render({...first,data:[0,0,0,0,0]},ui(['summary'])),/No votes/);
  const tie=bars.render({...first,data:[12,36,24,36,18]},ui(['summary']));
  assert.match(tie,/B · Basketball、D · Chess/);
  for(let i=0;i<1200;i++){
    const data=Array.from({length:5},()=>Math.floor(random()*41));
    const from=Math.floor(random()*5),to=Math.floor(random()*5);
    const result=bars.act({...first,data},'drop',from+'|'+to);
    assert.equal(sum(result.data),sum(data));
    assert.ok(result.data.every(v=>v>=0&&v<=40));
    if(from===to||!data[from]||data[to]===40)assert.deepEqual(result.data,data);
    else assert.equal(result.data[to],data[to]+1);
  }
});
test('8.1 change a denominator and preserve a locked sample',()=>{
  const first=pie.initial(),s=pie.act(first,'lock'),edit=pie.act(first,'value',20);
  assert.match(pie.render(edit,ui(['shares'])),/31.25% · 112.5°/);
  assert.equal(pie.act(s,'value',20),s);
  assert.deepEqual(pie.act(s,'boundary',29).data,[9,20,21,10]);
  assert.match(pie.render({...s,data:[0,0,0,0]},ui(['shares','rule'])),/undefined\./);
  assert.doesNotMatch(pie.render({...s,data:[0,0,0,0]},ui(['shares','rule'])),/data-lab-point|NaN|Infinity|360°/);
  assert.match(pie.render({...s,data:[0,10,0,0]},ui(['shares'])),/100% · 360°/);
  assert.doesNotMatch(pie.render(first,ui([])),/360°|data-pie-reading|data-pie-focus/);
  for(let i=0;i<1500;i++){
    const data=Array.from({length:4},()=>Math.floor(random()*61)),divider=i%3;
    const changed=pie.act({...s,data,divider},'boundary',Math.floor(random()*260));
    assert.equal(sum(data),sum(changed.data));
    assert.ok(changed.data.every(Number.isInteger));
    for(let j=0;j<4;j++){
      assert.ok(changed.data[j]>=0);
      if(j!==divider&&j!==divider+1)assert.equal(data[j],changed.data[j]);
    }
  }
  for(const percent of [true,false]){
    const base=percent?16:12;
    const before=inverseFacts(percent,base),after=inverseFacts(percent,base*2);
    assert.equal(before.total,percent?80:48);
    assert.equal(before.data[percent?3:1],percent?28:16);
    assert.deepEqual(before.shares,after.shares);
    assert.equal(after.total,before.total*2);
  }
});
test('8.1 interval totals include both endpoints but exclude the forecast',()=>{
  const s=months.initial();
  for(const [a,b,total] of [[0,2,67],[1,3,91],[4,2,78],[4,4,18]]){
    for(const future of [0,40]){
      const view=months.render({...s,a,b,future},ui(['total','forecast','summary']));
      assert.ok(view.includes(' = '+total));
      if(a===b)assert.ok(view.includes('cannot show a trend'));
    }
  }
  const changed=months.move(s,'line2',[279,86]);
  const view=months.render(changed,ui(['summary','total']));
  assert.match(view,/flat/);assert.match(view,/98/);
  assert.deepEqual(s.data,[12,31,24,36,18]);
});
for(const kind of levels.flat()){
  test('8.1 '+kind+' · 1,000 reproducible exact checks',()=>{
    for(let i=0;i<1000;i++){
      const q=build(random,kind),{data,counts,ref,target,shares,a,b}=q.facts;
      let answer;
      if(kind==='angle')answer=360*counts[ref]/sum(counts);
      else if(kind.startsWith('missing')){
        const whole=kind==='missingPercent'?100:360;
        const remaining=whole-sum(shares.filter((_,j)=>j!==target));
        answer=counts[ref]*remaining/shares[ref];
        assert.equal(answer,counts[target]);
        assert.ok(shares.every(Number.isInteger));
      }else if(kind==='interval')answer=sum(data.filter((_,j)=>j>=a&&j<=b));
      else if(kind==='difference')answer=Math.abs(data[b]-data[a]);
      else if(kind==='total')answer=sum(data);
      else answer=data[q.facts.i];
      assert.equal(Number(q.answer),answer);
      assert.equal(q.grade(String(answer)),true);
      assert.equal(q.grade(2*answer+'/2'),true);
      assert.equal(q.grade(String(answer+1)),false);
      assert.equal(q.grade(answer+'%'),false);
      assert.equal(q.grade('0/0'),false);
      if(kind==='angle')assert.match(q.diagnose('360°')[1],/denominator/);
      assert.doesNotMatch(q.figure(ui([])),/data-lab-(point|action)|NaN|Infinity|undefined/);
      assert.ok(q.solutionHtml(ui([])).includes(String(answer)));
    }
  });
}
