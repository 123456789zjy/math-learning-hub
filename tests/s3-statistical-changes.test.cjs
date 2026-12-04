const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');require('../assets/s3-statistics-data');
const K=require('../assets/s3-statistical-changes'),[weight,inverse]=K.four.modules,[change,rules]=K.five.modules;
const ui={t:(z,e)=>e,svg:x=>'<svg>'+x+'</svg>',math:x=>x,button:()=>'',select:()=>'',range:()=>'',reveal:()=>'',visible:()=>false},all={...ui,visible:()=>true};
const n=q=>Number(q[0])/Number(q[1]),numbers=s=>(s.replace(/−/g,'-').match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function operate(m,s,entries){for(const [k,v] of entries)s=m.act(s,k,v);return s;}
function rows(item){
  return [...item.figure(ui).matchAll(/<tr>(.*?)<\/tr>/g)].slice(1).map(m=>[...m[1].matchAll(/<td>(.*?)<\/td>/g)].map(t=>t[1]));
}
const stats=xs=>{
  const sorted=xs.slice().sort((a,b)=>a-b),counts=[...new Set(sorted)].map(a=>[a,sorted.filter(x=>a===x).length]),high=Math.max(...counts.map(q=>q[1]));
  return {sum:xs.reduce((a,b)=>a+b,0),med:(sorted[Math.floor((xs.length-1)/2)]+sorted[Math.floor(xs.length/2)])/2,modes:counts.filter(([a,c])=>c===high&&high>1).map(([v])=>v)};
};
const ratio=(a,b=1)=>{const d=(x,y)=>y?d(y,x%y):Math.abs(x),nn=Math.round(a*10000),dd=Math.round(b*10000),g=d(nn,dd);return (dd<0?-nn:nn)/g+'/'+Math.abs(dd)/g;};
test('weights transfer, fractional weights, zero totals, doubled parts, raw independent changes',()=>{
  let s=weight.initial(),g=K.weighted(s.scores,s.weights);assert.equal(n(g.mean),67.5);assert.equal(n(g.total),270);assert.ok(!weight.render(s,ui).includes('data-measure-evidence'));
  s=weight.act(s,'drop','0-0|2');assert.deepEqual(s.weights,['0','2','2']);assert.equal(n(K.weighted(s.scores,s.weights).mean),80);
  s=weight.act(weight.initial(),'double');g=K.weighted(s.scores,s.weights);assert.equal(n(g.mean),67.5);assert.equal(n(g.weight),8);
  s=operate(weight,weight.initial(),[['mode','raw'],['weight','2']]);assert.equal(n(K.weighted(s.scores,s.weights).mean),62);
  assert.ok(weight.act(s,'weight','-1').error);s=weight.act(s,'weight','3/2');s=weight.act(s,'mode','fixed');s=weight.act(s,'drop','0-1|1');assert.deepEqual(s.weights,['1','5/2','1']);
  assert.match(weight.render(weight.act(s,'preset','zero'),all),/undefined/);
});
test('unknown-weight solver and learner claims distinguish zero, unique fractional, impossible and all',()=>{
  const fixtures=[[[54,72,90],[2,1],69,'unique',3],[[40,75,90],[1,2],70,'none',-2],[[40,75,90],[1,2],74,'unique',2],[[40,65,90],[1,1],65,'all'],[[40,70,90],[1,1],70,'none'],[[40,80,90],[1,1],65,'unique',0]];
  for(const [xs,ws,t,kind,w] of fixtures){const g=K.unknown(xs,ws,t);assert.equal(g.kind,kind);if(w!==undefined)assert.equal(n(g.w),w);}
  let s=operate(inverse,inverse.initial(),[['trial','3'],['check','trial']]);assert.match(inverse.render(s,all),/reaches the target/);
  s=operate(inverse,s,[['pose','any'],['claim','all'],['check','claim']]);assert.match(inverse.render(s,all),/claim is correct/);
});
test('common changes, rank reversal, collapse, single-image drag, tied/absent modes and zero division',()=>{
  let s=change.initial();assert.ok(!change.render(s,ui).includes('data-measure-evidence'));
  for(const [op,v,expected] of [['add','3',[7,6,4]],['scale','-2',[-8,-6,-2]],['scale','1.25',[5,3.75,1.25]],['percent','25',[5,3.75,1.25]],['single','10',[4.4,3,1]],['scale','0',[0,0,0]]]){
    const t=operate(change,s,[['op',op],[op==='single'?'one':'a',v]]),g=K.exactStats(K.transformed(t));assert.deepEqual([n(g.mean),n(g.median),...g.modes.map(n)],expected);
  }
  s=operate(change,s,[['sample','even'],['op','scale'],['a',-1]]);assert.equal(n(K.exactStats(K.transformed(s)).median),-2.5);
  s=operate(change,s,[['sample','ties'],['op','scale'],['a',-2]]);assert.deepEqual(K.exactStats(K.transformed(s)).modes.map(n),[-8,4]);
  s=operate(change,s,[['sample','distinct'],['op','scale'],['a',0]]);assert.equal(K.exactStats(s.xs).modes.length,0);assert.deepEqual(K.exactStats(K.transformed(s)).modes.map(n),[0]);
  s=operate(change,s,[['op','divide'],['a',0]]);assert.equal(K.transformed(s),null);assert.match(change.render(s,all),/Division by zero/);
  s=change.act(s,'sample','empty');assert.match(change.render(s,all),/sample is empty/);
  s=operate(change,change.initial(),[['op','scale'],['a',1]]);s=change.move(s,'image1',[K.axisFor(s,K.transformed(s)).x(-2),0]);assert.deepEqual(K.transformed(s).map(n),[-2,-2,-6,-14,-16]);
  const exact=K.exactStats(['10000000000000000003','10000000000000000002','10000000000000000003']);assert.equal(exact.modes[0][0],10000000000000000003n);
});
test('candidate change can fit mean but miss median; both rules appear as genuine targets',()=>{
  let s=operate(rules,rules.initial(),[['check','both']]);assert.match(rules.render(s,all),/mean matches but the median differs/);
  s=operate(rules,s,[['rule','percent'],['check','both']]);assert.match(rules.render(s,all),/Both centres match/);
  s=operate(rules,s,[['case','plus'],['rule','add'],['check','both']]);assert.match(rules.render(s,all),/Both centres match/);
});
for(const [banks,fn] of [[K.wBanks,K.weightQuestions],[K.tBanks,K.transformationQuestions]])for(const [l,fs] of banks.entries())for(const family of fs)test('1000 '+family+' answers reconstructed from public givens',()=>{
  const r=rng(6781+l),seen=new Set();
  for(let i=0;i<1000;i++){
    const p=fn(r,l,family,i===0),s=p.prompt[1].replace(/−/g,'-');let ans;
    if(p.figure){
      const t=rows(p),scores=t.map(x=>+x[1]),ws=t.map(x=>Number(x[2].replace('%',''))),sw=ws.reduce((a,b)=>a+b,0),dot=()=>ws.reduce((a,v,j)=>a+scores[j]*v,0);
      if(family==='basic')ans=[sw,ratio(dot(),sw)];
      if(family==='percent')ans=[ratio(ws[1]*scores[1],100),ratio(dot(),sw)];
      if(family==='doubling')ans=[ratio(dot(),sw),ratio(2*dot(),2*sw)];
      if(family==='transfer'){const original=dot();ws[0]--;ws[ws.length-1]++;ans=[ratio(original,sw),ratio(dot(),sw)];}
      if(family==='solve'||family==='feasible'){
        const token=s.match(/mean is ([-\d/]+)/)[1].split('/').map(Number),tn=token[0],td=token[1]||1,den=scores[1]*td-tn,subtotal=ws[0]*scores[0]+ws[2]*scores[2],numer=(ws[0]+ws[2])*tn-subtotal*td;
        ans=[subtotal,den===0?(numer===0?'all':'none'):numer/den<0?'none':ratio(numer,den)];
      }
      seen.add(s+JSON.stringify(t));
    }else{
      seen.add(s);
      if(['shift','negative','zero','single'].includes(family)){
        const xs=numbers(s.split('. ')[0]),f=s.split('. ')[1],g=numbers(f);
        let numer=xs,den=1;
        if(family==='shift')numer=xs.map(x=>x+g[0]);
        if(family==='single')numer=xs.slice(0,-1).concat(g[1]);
        if(family==='negative'){numer=xs.map(x=>-x);den=-g[0];}
        if(family==='zero')numer=xs.map(()=>0);
        const st=stats(numer);ans=[ratio(st.sum,den*xs.length),ratio(st.med,den),st.modes.length?st.modes.slice().reverse().map(v=>ratio(v,den)).join(','):'none'];
        if(family==='negative')ans.push('reverse');if(family==='zero')ans.push('collapse',stats(xs).modes.slice().reverse().join(',')||'none');
      }else if(family==='choose'){
        const [m,med,out,target,amt,pct]=numbers(s),byAdd=med+amt,byMult=med*(1+pct/100),addFits=Math.abs(target-byAdd)<1e-7&&Math.abs(out-m-amt)<1e-7;
        ans=[addFits?'add':'percent',ratio(addFits?byMult:byAdd)];
      }else{
        const xs=numbers(s.split('. ')[0]),delta=numbers(s.split('. ')[1])[0],z=xs.at(-1)+xs.length*delta;
        ans=[z,stats(xs.map(x=>x+delta)).med,stats(xs.slice(0,-1).concat(z)).med];
      }
    }
    assert.ok(p.grade(ans),JSON.stringify({s,ans}));assert.ok(!p.grade(['wrong',...ans.slice(1)]));
  }
  assert.ok(seen.size>15);
});
test('every nonnegative relative weight includes large finite trial values',()=>{
  const s=operate(inverse,inverse.initial(),[['pose','any'],['trial','1000001'],['check','trial']]);
  assert.match(inverse.render(s,all),/reaches the target/);
});
