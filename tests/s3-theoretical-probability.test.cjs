const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
const K=require('../assets/s3-theoretical-probability'),[tiles,chart,tickets]=K.three.modules,[stages,sim]=K.four.modules;
const ui={t:(z,e)=>e,svg:x=>'<svg>'+x+'</svg>',math:x=>x,button:()=>'',select:()=>'',range:()=>'',reveal:()=>'',visible:()=>false},all={...ui,visible:()=>true};
function act(m,s,seq){for(const [k,v] of seq)s=m.act(s,k,v);return s;}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
function choices(values){let words=[''];for(const set of values){const next=[];for(const word of words)for(const v of set)next.push(word+v);words=next;}return words;}
const fr=(a,d)=>a+'/'+d;
test('inclusive physical events, independent predicates, intersection tray and actual deduplication',()=>{
  let s=tiles.initial(),g=K.material(s);assert.equal(g.col.length,4);assert.equal(g.num.length,3);assert.deepEqual(g.both,['A4']);assert.equal(g.selected.length,6);assert.ok(!tiles.render(s,ui).includes('data-theory-evidence'));
  s=act(tiles,s,[['paint','suit'],['paint','number'],['check','selection']]);assert.equal(s.manual.length,6);assert.match(tiles.render(s,ui),/marked set is correct/);
  s=tiles.act(s,'drop','T2|overlap');assert.equal(s.check,'outside');s=tiles.act(s,'drop','A4|overlap');s=tiles.act(s,'drop','A4|overlap');assert.deepEqual(s.tray,['A4']);assert.equal(s.check,'again');
  for(const [p,message] of [['7/12','twice'],['5/12','Inclusive OR'],['1/2','correct']]){
    const t=act(tiles,s,[['count',p],['check','probability']]);assert.match(tiles.render(t,ui),new RegExp(message));
  }
  assert.deepEqual(K.material(tiles.act(s,'join','and')).selected,['A4']);
});
test('one pupil per record, variable denominator, integer feasibility and empty population',()=>{
  let s=chart.initial(),fav=t=>t.records.filter(x=>x>=2).length;assert.equal(fav(s),5);s=chart.act(s,'drop','p2|r3');assert.equal(fav(s),6);assert.equal(s.records.length,12);
  s=act(chart,s,[['guess','1/2'],['check']]);assert.match(chart.render(s,ui),/verified/);
  for(const [m,p,kind,n] of [[4,'2/5','unique',6],[4,'3/5','none'],[4,'1','unique',0],[4,'0','none'],[0,'0','positive'],[0,'1','none'],[3,'1.5','invalid']]){
    const u=K.inverseTickets(m,p);assert.equal(u.kind,kind);if(n!==undefined)assert.equal(u.n,n);}
  const t=act(tickets,tickets.initial(),[['marked',0],['plain',0],['target','0'],['check','trial']]);assert.match(tickets.render(t,all),/empty bag/);
});
test('incomplete tree, copy children, table/tree identity, swaps and nonrandom choices',()=>{
  let s=stages.initial();assert.equal(s.edges.length,3);assert.equal(s.focus,'');s=act(stages,s,[['edge','A'],['edge','B'],['edge','B']]);assert.equal(s.edges.length,5);assert.equal(s.check,'duplicate');
  s=stages.act(s,'copy');assert.equal(s.edges.filter(x=>x.length===2).length,6);s=stages.act(s,'cell','2B');s=stages.act(s,'axis');assert.equal(s.focus,'2B');
  s=act(stages,s,[['mode','paint'],['cell','1B'],['cell','3B'],['check','paint']]);assert.match(stages.render(s,all),/marked cells match/);
  s=stages.act(s,'kind','lights');s=stages.act(s,'cell','SSO');assert.ok(['S','SS','SSO'].every(p=>s.edges.includes(p)));assert.equal(s.edges.filter(x=>x.length===3).length,1);
  const ds=choices([['1','2','3','4','5','6'],['1','2','3','4','5','6']]);for(const [ev,count] of [['sum5',4],['greater',15],['abs2',8],['signed2',4]])assert.equal(ds.filter(x=>K.qualifies(x,ev)).length,count);
  s=stages.act(s,'kind','menu');assert.match(stages.render(s,all),/cannot be inferred/);
});
test('physical pairs cannot be reused; simultaneous and ordered rules enumerate distinct spaces',()=>{
  const allIDs=['A','B','C','D'];for(const [type,count,one,two,least] of [['sim',6,4,1,5],['ordered',12,8,2,10],['replace',16,8,4,12]]){
    const ps=K.pairs(allIDs,type);assert.equal(ps.length,count);for(const [r,n] of [['one',one],['two',two],['oneplus',least]])assert.equal(ps.filter(x=>K.favPair(x,r)).length,n);
  }
  let s=act(sim,sim.initial(),[['id','A'],['id','A'],['save']]);assert.equal(s.checked,'self');s=sim.act(s,'cell','AB');s=sim.act(s,'cell','BA');assert.deepEqual(s.record,['AB']);assert.equal(s.checked,'duplicate');
  s=sim.act(s,'kind','replace');assert.deepEqual(s.record,[]);s=sim.act(s,'cell','AA');assert.deepEqual(s.record,['AA']);
  s=act(sim,s,[['kind','sim'],['count',1],['check']]);assert.match(sim.render(s,all),/Fewer than two/);
});
for(const [banks,make] of [[K.banks3,K.singleQuestions],[K.banks4,K.multiQuestions]])for(const [level,fs] of banks.entries())for(const family of fs)test('1000 '+family+' tasks independently enumerated from visible givens',()=>{
  const r=rng(58913+level),seen=new Set();
  for(let i=0;i<1000;i++){
    const q=make(r,level,family,i===0),p=q.prompt[1],fig=q.figure?.(ui)||'',digits=(s)=>[...s.matchAll(/\d+/g)].map(x=>+x[0]);let a;
    if(family==='overlap'||family==='both-counts'){
      const cs=p.split('Categories ')[1].split(' each')[0].split(', '),number=+p.match(/through (\d+)/)[1],match=p.match(/category ([A-Z]) AND (odd|even)/),set=choices([cs,seq(number,i=>String(i+1))]),col=match[1],par=match[2]==='odd'?1:0;
      const both=set.filter(x=>x[0]===col&&+x[1]%2===par),either=set.filter(x=>x[0]===col||+x[1]%2===par);
      a=family==='overlap'?[fr(both.length,set.length),fr(either.length,set.length)]:[both.reverse().join(' and '),either.length];
    }else if(family==='positions'){
      const xs=p.split('symbols are ')[1].split('.')[0].split(' '),letter=p.match(/carrying ([SOT])/)[1],f=xs.flatMap((x,i)=>x===letter?[i+1]:[]);a=[f.reverse().join(','),fr(f.length,xs.length)];
    }else if(family==='chart'){
      const heights=[...fig.matchAll(/<text[^>]*>(\d+)<\/text>/g)].map(x=>+x[1]).filter((_,i)=>i%2===0),n=heights.reduce((a,b)=>a+b,0);
      const [,rule,cut]=p.match(/for (fewer than|at least|exactly) (\d+) clubs/),f=heights.reduce((a,c,i)=>a+((rule==='fewer than'?i<+cut:rule==='at least'?i>=+cut:i===+cut)?c:0),0);a=[f,fr(f,n)];
    }else if(family==='inverse-bag'){
      const [m,added]=digits(p),v=p.match(/probability (\d+)(?:\/(\d+))?/),num=+v[1],den=+(v[2]||1),n=m*den/num-m-added;a=['all',n,fr(m,n+m)];
    }else if(family==='feasible'){
      const m=+p.match(/Keep (\d+)/)[1],v=p.match(/target is (\d+)(?:\/(\d+))?/),num=+v[1],den=+(v[2]||1),n=m*den/num-m;a=[Number.isInteger(n)?n:'none',m*den];
    }else if(family==='spinner'){
      const zs=[...p.matchAll(/through (\d+)/g)].map(x=>+x[1]),all=choices(zs.map(n=>seq(n,i=>String(i+1)))),f=all.filter(t=>t[0]===t[1]);a=[f.reverse().map(x=>'('+x[0]+','+x[1]+')').join(','),all.length,fr(f.length,all.length)];
    }else if(family==='menu'){const [n,m]=digits(p);a=[n*m,'no'];}
    else if(family==='lights'){
      const n=+p.match(/^(\d+)/)[1],[,op,num,sym]=p.match(/event is (at most|exactly|at least) (\d+) ([SO])/),set=choices(seq(n,()=>['S','O'])),f=set.filter(x=>{const count=x.split(sym).length-1;return op==='at most'?count<=+num:op==='exactly'?count===+num:count>=+num;});a=[f.at(-1),f.length,fr(f.length,set.length)];
    }else if(family==='dice'){
      const rule=p.split('Event: ')[1].split('.')[0],k=digits(rule)[0],all=choices(seq(2,()=>seq(6,i=>String(i+1)))),f=all.filter(p=>{const [a,b]=[...p].map(Number);return rule.startsWith('sum')?a+b===k:rule.startsWith('absolute')?Math.abs(a-b)===k:rule.includes('minus')?a-b===k:a>b;});a=['('+f.at(-1)[0]+','+f.at(-1)[1]+')',f.length,fr(f.length,36)];
    }else{
      const entries=[...fig.matchAll(/<span class="chance-tile">([A-Z]) ([▧●])<\/span>/g)].map(m=>m.slice(1)),count=p.includes('two striped')?n=>n===2:p.includes('different patterns')?n=>n===1:n=>n>0;
      const un=[],rep=[],same=[];for(const [i,[id,icon]] of entries.entries())for(const [j,[sec,ico]] of entries.entries()){
        const fav=count((icon==='▧'?1:0)+(ico==='▧'?1:0));if(fav)rep.push(id+sec);if(i<j&&fav)un.push(id+sec);if(i<j&&icon===ico)same.push(sec+id);
      }
      const n=entries.length;a=family==='simultaneous'?[fr(un.length*2,n*(n-1)),entries.at(-1)[0].repeat(2),same.at(-1)]:[fr(un.length,n*(n-1)/2),fr(rep.length,n*n)];
    }
    assert.ok(q.grade(a),JSON.stringify({family,p,a}));assert.ok(!q.grade(['invalid',...a.slice(1)]));seen.add(p+fig);
  }
  assert.ok(seen.size>=12,family+' '+seen.size);
});
test('a reachable target can be constructed with more tickets than the visual stack',()=>{
  const t=act(tickets,tickets.initial(),[['target','1/1000000'],['plain-exact','3999996'],['check','trial']]);
  assert.match(tickets.render(t,ui),/reaches the target/);assert.ok(tickets.render(t,ui).length<12000);
  assert.equal(tickets.act(t,'plain-exact','1/2').check,'count-error');
});
