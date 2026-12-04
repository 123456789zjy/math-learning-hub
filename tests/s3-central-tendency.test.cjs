const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');require('../assets/shared/number-engine');require('../assets/s3-statistics-data');
const K=require('../assets/s3-central-tendency'),[raw,pool]=K.one.modules,[freq,grouped]=K.two.modules;
const ui={t:(z,e)=>e,svg:x=>'<svg>'+x+'</svg>',math:x=>x,button:(k,n,v)=>'<button>'+v+'</button>',select:()=>'',range:()=>'',reveal:()=>'',visible:()=>false};
const all={...ui,visible:()=>true};
function action(m,s,commands){for(const [k,v] of commands)s=m.act(s,k,v);return s;}
const val=([n,d])=>Number(n)/Number(d);
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function stats(xs){
  const a=xs.slice().sort((x,y)=>x-y),n=a.length,total=a.reduce((a,x)=>a+x,0),left=Math.ceil(n/2),right=Math.floor(n/2)+1;
  const counts=[...new Set(a)].map(v=>[v,a.filter(x=>v===x).length]),high=Math.max(0,...counts.map(p=>p[1]));
  return {n,total,sorted:a,median:n?(a[left-1]+a[right-1])/2:null,ranks:left===right?[left]:[left,right],
    modes:counts.filter(p=>p[1]===high&&high>1).map(p=>p[0]),high,mean:total+'/'+n};
}
const from=(v,c)=>v.flatMap((x,i)=>Array(c[i]).fill(x));
test('individual identities, exact balance and rank construction including unwarranted claims',()=>{
  let s=raw.initial(),g=K.summary(s.dots.map(d=>d.v));assert.deepEqual([g.total,val(g.mean),g.median,...g.modes],[25,5,4,4]);assert.ok(!raw.render(s,ui).includes('data-stat-evidence'));
  s=raw.act(s,'datum',14);g=K.summary(s.dots.map(d=>d.v));assert.deepEqual([val(g.mean),g.median,g.modes],[6,4,[4]]);
  s=action(raw,raw.initial(),[['pick',2],['datum',6],['task','mean'],['centre','27/5'],['check']]);assert.match(raw.render(s,all),/constructed centre is correct/);
  s=action(raw,s,[['task','median'],['rank',2],['rank',5],['pair']]);assert.equal(s.paired,0);assert.match(raw.render(s,all),/leftmost and rightmost/);
  s=action(raw,s,[['rank',2],['rank',1],['pair'],['rank',2],['rank',4],['pair'],['centre',6],['check']]);assert.equal(s.paired,2);assert.match(raw.render(s,all),/constructed centre is correct/);
  const before=s.dots.map(d=>d.id);s=raw.act(s,'reorder');assert.notDeepEqual(s.dots.map(d=>d.id),before);assert.equal(K.summary(s.dots.map(d=>d.v)).median,6);
  for(const [key,median,ms] of [['even',5,[]],['bimodal',4,[1,4]],['same',4,[4]],['empty',null,[]]]){
    const t=raw.act(s,'preset',key),m=K.summary(t.dots.map(d=>d.v));assert.equal(m.median,median);assert.deepEqual(m.modes,ms);
    if(!t.dots.length){assert.match(raw.render(t,all),/no observations/);assert.equal(m.mean,null);}
  }
});
test('stem values, individual negative/decimal leaves, concealment and pooled totals',()=>{
  const t=action(raw,raw.initial(),[['preset','stem'],['pick',4],['hide-leaf']]);const fig=raw.render(t,ui);
  assert.match(fig,/One leaf is covered/);assert.doesNotMatch(fig,/#4 = 23|Recorded order/);
  assert.match(raw.render(action(raw,t,[['digit','23'],['leaf-check']]),ui),/Enter one digit/);
  assert.match(raw.render(action(raw,t,[['digit','3'],['leaf-check']]),ui),/leaf digit is correct/);
  const stem=K.stemEncoding([{id:1,v:-.5},{id:2,v:-2.5},{id:3,v:2.4}]);assert.equal(stem.unit,.1);assert.equal(stem.groups.get('−0')[0].leaf,5);assert.equal(stem.groups.get('−2')[0].leaf,5);
  assert.match(pool.render(action(pool,pool.initial(),[['estimate','6'],['check']]),all),/Multiply each group/);
  assert.match(pool.render(action(pool,pool.initial(),[['estimate','34/5'],['check']]),all),/preserves the combined total/);
});
test('discrete counts, rank blocks, tied values, zero frequency and inverse endpoint pins',()=>{
  let s=freq.initial();assert.deepEqual(K.summary(K.expand(s.values,s.counts)).ranks,[3,4]);assert.deepEqual(K.summary(K.expand(s.values,s.counts)).modes,[1]);
  s=freq.act(s,'drop','token-1-1|row2');assert.deepEqual(s.counts,[2,2,2]);assert.equal(val(K.summary(K.expand(s.values,s.counts)).mean),4/3);
  s=action(freq,s,[['rank',3],['rank',4],['check','ranks']]);assert.match(freq.render(s,ui),/selection is correct/);
  for(const wrong of [-1,2.5,Infinity])assert.equal(freq.act(s,'count',wrong),s);
  for(let i=0;i<3;i++)s=action(freq,s,[['row',i],['count',0]]);assert.match(freq.render(s,all),/no observations/);
  s=freq.act(s,'case','inverse');
  for(let k=1;k<=15;k++){const t=freq.act(s,'count',k);assert.equal(K.summary(K.expand(t.values,t.counts)).median,k<=6?1:k===7?.5:0);}
  s=action(freq,s,[['pin','low'],['count',6],['pin','high'],['check','bounds']]);assert.match(freq.render(s,all),/1 ≤ k ≤ 6/);
});
test('grouping loses information; polygon inverse handles empty and flat portions',()=>{
  let s=grouped.initial(),g=K.groupedModel(0,10,K.gc(s));assert.deepEqual(g.edges,[-.5,9.5,19.5,29.5]);assert.deepEqual(g.cum,[0,2,8,10]);assert.deepEqual(g.range,[14.5,14.5]);assert.equal(val(g.mean),14.5);
  assert.ok(!grouped.render(s,ui).includes('data-lab-point="raw'));
  s=grouped.act(s,'source','raw');assert.equal(val(K.summary(s.raw).mean),10);s=grouped.act(s,'edge','upper');assert.equal(val(K.summary(s.raw).mean),19);assert.deepEqual(K.gc(s),[2,6,2]);
  s=grouped.act(s,'datum',29);assert.deepEqual(K.gc(s),[1,6,3]);
  const f=K.graphFrame(g);s=grouped.act(s,'source','table');s=grouped.move(s,'guideY',[0,f.y(5)]);s=grouped.move(s,'guideX',[f.x(14.5),0]);s=grouped.act(s,'down');assert.match(grouped.render(s,all),/graphical reading is correct/);
  for(const [cs,range] of [[[4,0,4],[9.5,19.5]],[[0,0,0],null],[[0,8,0],[14.5,14.5]]])assert.deepEqual(K.groupedModel(0,10,cs).range,range);
});
function rows(q){
  if(!q.figure)return [];
  return [...q.figure(ui).split('</table>')[0].matchAll(/<tr>([\s\S]*?)<\/tr>/g)].slice(1).map(m=>[...m[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(n=>n[1].replace(/−/g,'-')));
}
function numbers(part){return (part.match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);}
for(const [banks,generate] of [[K.rawBanks,K.practiceRaw],[K.freqBanks,K.practiceFrequency]])for(const [l,fs] of banks.entries())for(const family of fs)test('1000 visible '+family+' problems solved independently',()=>{
  const r=rng(3203+l),seen=new Set();
  for(let i=0;i<1000;i++){
    const q=generate(r,l,family,i===0),prompt=q.prompt[1].replace(/−/g,'-'),table=rows(q);let x;
    if(family==='ranks'||family==='modes'){
      const s=stats(numbers(table[0][0]));x=family==='ranks'?[s.sorted.join(','),s.ranks.join(','),s.median,s.modes.join(',')]:[s.modes.length?s.modes.slice().reverse().join(' and '):'none',s.high];
    }else if(family==='missing'){
      const [n,a,m,b]=numbers(prompt),t1=n*a,t2=m*b,removed=prompt.includes('Removing');
      x=removed?[t1-t2,t2,t1]:[t2-t1,t1,t2];
    }else if(family==='pooled'){const [a,ma,b,mb]=numbers(prompt),t=a*ma+b*mb;x=[t,t+'/'+(a+b)];}
    else if(family==='leaf'){
      const median=Number(prompt.match(/median is (\d+(?:\.\d+)?)/)[1]);const options=[];
      for(let digit=0;digit<10;digit++){
        const all=table.flatMap(([s,ls])=>ls.split(/\s+/).map(l=>10*Number(s)+Number(l==='x'?digit:l))),stat=stats(all);
        if(all.join(',')===stat.sorted.join(',')&&stat.median===median)options.push([digit,10*Number(table[1][0])+digit,stat.mean]);
      }
      assert.equal(options.length,1);x=options[0];
    }else if(family==='modal-unknown'){
      const known=numbers(prompt.split(' and the unknown')[0]),other=numbers(prompt.split('value x + ')[1]),[offset,target]=other;
      const possible=[...new Set([...known,target+30])].filter(v=>stats(known.concat(v)).modes.join(',')===String(target));assert.deepEqual(possible,[target]);x=[target,target-offset];
    }else if(family==='discrete'||family==='zero-row'){
      const s=stats(table.flatMap(([v,c])=>Array(+c).fill(+v)));x=[s.n,s.mean,s.median,s.modes[0]];
    }else if(family==='inverse'){
      const hits=Array.from({length:80},(_,i)=>i+1).filter(k=>stats(from([0,1,2],[k,+table[1][1],+table[2][1]])).median===1);const last=hits.at(-1);
      x=[hits[0],last,stats(from([0,1,2],[last+1,+table[1][1],+table[2][1]])).median];
    }else{
      const points=table.map(([cl,c])=>[...cl.split('–').map(Number),+c]),n=points.reduce((a,p)=>a+p[2],0),lo=points.reduce((a,[min,max,c])=>a+min*c,0),hi=points.reduce((a,[min,max,c])=>a+max*c,0);
      const mean=(lo+hi)+'/'+(2*n);
      if(family==='within')x=[lo+'/'+n,hi+'/'+n,mean];
      if(family==='plateau')x=[n/2,points[1][0]-.5,points[1][1]+.5];
      if(family==='grouped'){
        let taken=0,read;for(const [min,max,count] of points){if(taken+count>=n/2){read=min-.5+(n/2-taken)/count*(max-min+1);break;}taken+=count;}
        const row=points.reduce((a,b)=>a[2]>b[2]?a:b);x=[mean,row[0]+' to '+row[1],read.toFixed(2),'class'];assert.ok(!q.grade([mean,row[0]+'-'+row[1],(read+.2).toFixed(2),'class']));
      }
    }
    assert.ok(q.grade(x),JSON.stringify({prompt,table,x}));assert.ok(!q.grade(['unrelated',...x.slice(1)]));seen.add(prompt+JSON.stringify(table));
  }
  assert.ok(seen.size>=20,family+' '+seen.size);
});
test('class permutations expose three modal placements and exact cumulative half boundaries',()=>{
  const seen=new Set(),medianBins=new Set();let atBoundary=false;const r=rng(9217);
  for(let i=0;i<1500;i++){
    const q=K.practiceFrequency(r,1,'grouped'),t=rows(q),counts=t.map(p=>+p[1]),n=counts.reduce((a,b)=>a+b,0);
    seen.add(counts.indexOf(Math.max(...counts)));let total=0;
    for(let j=0;j<counts.length;j++){total+=counts[j];if(total===n/2)atBoundary=true;if(total>=n/2){medianBins.add(j);break;}}
  }
  assert.equal(seen.size,3);assert.equal(medianBins.size,3);assert.ok(atBoundary);
});
test('graph readings accept visually equivalent positions while preserving the required N/2 height',()=>{
  for(const [x,y,ok] of [[14.4,5,true],[14.7,5,true],[15,5,false],[14.5,4.5,false]]){
    const s=action(grouped,grouped.initial(),[['x',x],['y',y],['down']]);assert.equal(grouped.render(s,all).includes('graphical reading is correct'),ok);
  }
});
