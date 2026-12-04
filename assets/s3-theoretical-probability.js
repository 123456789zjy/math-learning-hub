(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,C=G.colors,V=G.frame(0,0,1);
  const b=(z,e)=>[z,e],range=(n,start=0)=>Array.from({length:n},(_,i)=>start+i),toggle=(xs,k)=>xs.includes(k)?xs.filter(x=>x!==k):xs.concat(k);
  const fraction=(a,d)=>{const [n,k]=N.frac(a,d);return String(n)+(k===1n?'':'/'+k);};
  const equal=(v,n,d=1)=>N.same(N.parse(String(v??'').trim().replace(/−/g,'-')),N.frac(n,d));
  const sameSet=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&b.every(x=>a.includes(x));
  const fmt=s=>M.escape(s).replace(/(\d+)\/(\d+)/g,(_,a,d)=>M.fraction(a,d));
  const note=(u,z,e)=>'<p class="lab-caption">'+fmt(u.t(z,e))+'</p>';
  const evidence=(u,key,z,e)=>'<p data-lab-result data-theory-evidence="'+key+'">'+fmt(u.t(z,e))+'</p>';
  const reveal=(u,k,z,e)=>u.reveal(k,b(z,e),b('收起'+z,'Hide '+e.toLowerCase()));
  const actions=(...s)=>G.actions(s.join(''));
  const select=(u,...args)=>u.select(...args).replace('<label>','<label class="prob-select">');
  const field=(k,label,v)=>'<label>'+M.escape(label)+' <input type="text" size="9" data-lab-control="'+k+'" value="'+M.escape(v)+'"></label>';
  const fractionText=(u,k,n,d)=>d?evidence(u,k,'概率 '+n+'/'+d+' = '+fraction(n,d),'Probability '+n+'/'+d+' = '+fraction(n,d)):evidence(u,k,'樣本空間是空的，無法抽取。','The sample space is empty; the draw is undefined.');
  const names={A:b('琥珀 ▲','Amber ▲'),T:b('青綠 ●','Teal ●'),V:b('紫 ◆','Violet ◆')},symbols={A:'▲',T:'●',V:'◆'};
  const tileList=Object.keys(names).flatMap(suit=>range(4,1).map(n=>({id:suit+n,suit,n})));
  const tilesInit=()=>({suit:'A',n:'4',join:'or',manual:[],tray:[],pick:'',check:'',count:''});
  const suitIDs=s=>tileList.filter(t=>t.suit===s.suit).map(t=>t.id),numberIDs=s=>tileList.filter(t=>t.n===+s.n).map(t=>t.id);
  function material(s){
    const col=suitIDs(s),num=numberIDs(s),both=col.filter(x=>num.includes(x)),union=[...new Set([...col,...num])];
    return {col,num,both,union,selected:s.join==='and'?both:union};
  }
  function tileAct(s,k,v){
    if(['suit','n','join'].includes(k))return {...s,[k]:v,manual:[],tray:[],pick:'',check:''};
    if(k==='tile')return {...s,pick:v,manual:toggle(s.manual,v),check:''};
    if(k==='paint'){const g=material(s);return {...s,manual:[...new Set(s.manual.concat(v==='suit'?g.col:g.num))],check:''};}
    if(k==='clear')return {...s,manual:[],tray:[],check:''};
    if(k==='drop'||k==='place'){
      const id=k==='drop'?v.split('|')[0]:s.pick;
      if(!id)return {...s,check:'pick'};
      return material(s).both.includes(id)?{...s,tray:[...new Set(s.tray.concat(id))],check:s.tray.includes(id)?'again':'shared'}:{...s,check:'outside'};
    }
    if(k==='count')return {...s,count:v,check:''};
    if(k==='check')return {...s,check:v};return s;
  }
  const overlap={title:b('以實物計算重疊事件','Count overlapping events on physical tiles'),initial:tilesInit,act:tileAct,
    canDrop:(s,id,to)=>tileList.some(t=>t.id===id)&&to==='overlap',
    render(s,u){
      const g=material(s);let fig='<div class="chance-tiles">'+tileList.map(t=>'<button type="button" class="chance-tile" data-object="'+t.id+'" data-lab-action="tile" data-value="'+t.id+'" aria-pressed="'+s.manual.includes(t.id)+'" style="touch-action:none;border-top:4px solid '+({A:C.orange,T:C.teal,V:C.purple}[t.suit])+'"><span>'+symbols[t.suit]+' '+t.n+'</span><small>'+t.id+'</small></button>').join('')+'</div>'+
        '<fieldset class="chance-pouch" data-receiver="overlap"><legend>'+M.escape(u.t('同時合乎兩條件','Both conditions'))+'</legend>'+M.escape(s.tray.join(', ')||'□')+' '+u.button('place',b('放入所選實物','Place the selected tile'))+'</fieldset>';
      let ctl=note(u,'每塊實物等機會。先找琥珀色或數字 4。若把兩組的數目相加，哪一塊會被數兩次？','Each physical tile is equally likely. Start with amber or number 4. If you add both group counts, which tile gets counted twice?')+
        select(u,'suit',b('顏色／形狀條件','Colour and shape condition'),s.suit,Object.entries(names))+select(u,'n',b('數字條件','Number condition'),s.n,range(4,1).map(n=>[n,String(n)]))+
        select(u,'join',b('連接條件','Join the conditions'),s.join,[['or',b('或（包括同時符合）','Inclusive OR')],['and',b('及（同時符合）','AND')]])+
        actions(u.button('paint',b('標出顏色組','Paint colour group'),'suit'),u.button('paint',b('加上數字組','Paint number group'),'number'),u.button('clear',b('清除標記','Clear marks')))+
        note(u,'直接點各塊可切換標記，再把共通的一塊拖進重疊框。','Tap individual tiles to toggle marks. Drag their shared tile into the overlap tray.')+
        u.button('check',b('核對所標實物','Check marked tiles'),'selection')+field('count',u.t('你估計的概率','Your proposed probability'),s.count)+u.button('check',b('核對概率','Check probability'),'probability');
      if(s.check){const msg={pick:b('先選一塊實物。','Select a physical tile first.'),outside:b('這塊未同時符合兩個條件。','This tile does not satisfy both conditions.'),shared:b('共通實物只進入一次。','The shared physical tile is recorded once.'),again:b('這塊已有紀錄，重複放入不會增加實物數。','This tile is already recorded. Placing it again adds no physical outcome.'),
        selection:sameSet(s.manual,g.selected)?b('你標出的實物集合正確。','Your marked set is correct.'):b('逐塊檢查所選的「或」或「及」；共通的實物只計一次。','Check each physical tile against the selected OR or AND condition. Count the shared object once.'),
        probability:equal(s.count,g.selected.length,12)?b('概率正確。','Your probability is correct.'):s.join==='or'&&equal(s.count,7,12)?b('兩個集合相加重數了交疊的實物。','Adding both sets counts the shared tile twice.'):s.join==='or'&&equal(s.count,5,12)?b('這是恰好符合一項。包含性「或」也包括符合兩項的實物。','That counts exactly one condition. Inclusive OR also includes the shared tile.'):b('用有利的實物個數除以全部實物個數。','Divide the favourable physical count by the total physical count.')};ctl+=evidence(u,'check',...msg[s.check]);}
      let rev=actions(...[['ids','已選 ID','Marked IDs'],['shared','交集','Intersection'],['union','聯集','Union'],['n','有利數與總數','Favourable and total counts'],['p','概率','Probability']].map(([k,z,e])=>reveal(u,k,z,e)));
      for(const [k,ids,z,e] of [['ids',s.manual,'我的實物','My physical tiles'],['shared',g.both,'交集','Intersection'],['union',g.union,'聯集','Union']])if(u.visible(k))rev+=evidence(u,k,z+'：'+(ids.join(', ')||'∅'),e+': '+(ids.join(', ')||'∅'));
      if(u.visible('n'))rev+=evidence(u,'n','有利 '+g.selected.length+'；總數 12。','Favourable '+g.selected.length+'; total 12.');
      if(u.visible('p'))rev+=fractionText(u,'p',g.selected.length,12);return G.workspace(fig,ctl)+rev;
    }};
  const chartInit=()=>({records:[0,0,1,1,1,1,1,2,2,2,2,3],pick:2,op:'least',cut:2,guess:'',tested:false});
  const passes=(val,op,cut)=>op==='least'?val>=cut:op==='fewer'?val<cut:val===cut;
  function chartAct(s,k,v){
    if(k==='pick')return {...s,pick:+v};
    if(k==='move'||k==='drop'){const [i,to]=k==='move'?[s.pick,+v]:v.split('|').map(x=>+x.slice(1));return {...s,pick:i,records:s.records.map((r,j)=>j===i?to:r),tested:false};}
    if(k==='cut'||k==='op'||k==='guess')return {...s,[k]:k==='cut'?+v:v,tested:false};
    if(k==='check')return {...s,tested:true};return s;
  }
  function barTable(u,c,unit=''){
    return '<table class="stats-table" style="width:100%;text-align:center"><thead><tr><th>'+M.escape(u.t('類別','Category'))+'</th><th>'+M.escape(u.t('人數','People'))+'</th></tr></thead><tbody>'+c.map((n,i)=>'<tr><th scope="row">'+i+unit+'</th><td>'+n+'</td></tr>').join('')+'</tbody></table>';
  }
  function barGraph(u,c){
    const mx=Math.max(1,...c),dy=105/mx,X=i=>62+83*i,Y=n=>133-dy*n;
    let body=G.line(V,[36,-133],[380,-133],C.ink)+G.line(V,[36,-133],[36,-16],C.ink);
    for(let i=0;i<c.length;i++)body+='<rect x="'+(X(i)-17)+'" y="'+Y(c[i])+'" width="34" height="'+dy*c[i]+'" fill="'+C.teal+'"/>'+G.label(V,[X(i),-Y(c[i])+11],c[i],C.ink,15)+G.label(V,[X(i),-153],i,C.ink,15);
    return u.svg(body,b('橫軸為類別數值，縱軸為人數，各柱標出確實人數','Category value horizontally, people vertically; each bar shows its exact count'),407,170);
  }
  const chartLab={title:b('每位學生在柱圖佔一個位置','Count pupils represented by bars'),initial:chartInit,act:chartAct,
    canDrop:(s,id,to)=>/^p\d+$/.test(id)&&/^r[0-3]$/.test(to),
    render(s,u){
      const counts=range(4).map(i=>s.records.filter(x=>x===i).length),f=s.records.filter(x=>passes(x,s.op,s.cut)).length,n=s.records.length;
      const bars='<div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.25rem">'+counts.map((_,j)=>'<div data-receiver="r'+j+'" style="min-width:0;padding:.22rem;border-bottom:3px solid '+C.teal+';display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch;gap:.2rem">'+
        s.records.flatMap((v,i)=>v===j?['<button type="button" data-object="p'+i+'" data-lab-action="pick" data-value="'+i+'" aria-pressed="'+(s.pick===i)+'" style="touch-action:none;padding:.2em">P'+(i+1)+'</button>']:[]).join('')+'<b style="text-align:center">'+j+'</b></div>').join('')+'</div>';
      let ctl=note(u,'橫軸是每星期乘校車的日數，每個籌代表一位學生。等機會抽一位學生，怎樣算出符合條件的人數？','The horizontal axis is school-bus days per week. Each token is one pupil. If one pupil is chosen uniformly, how many satisfy the event?')+
        select(u,'pick',b('選取個別學生','Select individual pupil'),s.pick,s.records.map((v,i)=>[i,'P'+(i+1)+' · '+v]))+
        actions(...range(4).map(j=>u.button('move',b('移至 '+j+' 日','Move to '+j+' days'),String(j))))+
        select(u,'op',b('事件','Event'),s.op,[['least',b('至少','At least')],['fewer',b('少於','Fewer than')],['exact',b('恰好','Exactly')]])+
        u.range('cut',b('日數界線','Day threshold'),s.cut,0,3)+field('guess',u.t('概率預測','Probability prediction'),s.guess)+u.button('check',b('核對預測','Check prediction'));
      if(s.tested)ctl+=evidence(u,'check',equal(s.guess,f,n)?'預測正確。':'選取的是人，不是日數標籤；把合資格各柱的人數相加。',equal(s.guess,f,n)?'Prediction verified.':'The sampling unit is a pupil. Add the heights of the qualifying bars.');
      let rev=actions(reveal(u,'bars','柱高與人數','Bar counts'),reveal(u,'f','合資格人數','Favourable pupils'),reveal(u,'p','概率','Probability'));
      if(u.visible('bars'))rev+=barTable(u,counts);if(u.visible('f'))rev+=evidence(u,'f','合資格 '+f+' 人，共 '+n+' 人。','Favourable '+f+' pupils out of '+n+'.');if(u.visible('p'))rev+=fractionText(u,'p',f,n);
      return G.workspace(bars,ctl)+rev;
    }};
  const ticketInit=()=>({marked:4,plain:1,target:'2/5',answer:'unique',check:''});
  function inverseTickets(m,target){
    const r=N.parse(target);if(!r||r[0]<0n||r[0]>r[1])return {kind:'invalid'};
    if(!m)return r[0]===0n?{kind:'positive'}:{kind:'none'};
    if(!r[0])return {kind:'none'};
    const count=N.frac(BigInt(m)*(r[1]-r[0]),r[0]);return count[1]===1n?{kind:'unique',n:Number(count[0]),count}:{kind:'none',count};
  }
  const ticketLab={title:b('加票以達到指定概率','Add tickets to reach a target probability'),initial:ticketInit,
    act(s,k,v){if(k==='target'||k==='answer')return {...s,[k]:v,check:''};if(k==='marked'||k==='plain')return Number.isInteger(+v)&&+v>=0&&+v<=24?{...s,[k]:+v,check:''}:s;if(k==='plain-exact'||k==='add'){const t=k==='add'?N.frac(BigInt(s.plain)+1n):N.parse(v);return t&&t[0]>=0n&&t[1]===1n?{...s,plain:t[0]<=24n?Number(t[0]):String(t[0]),check:''}:{...s,check:'count-error'};}if(k==='check')return {...s,check:v};if(k==='pose')return {...ticketInit(),target:v};return s;},
    render(s,u){const plain=BigInt(s.plain),n=BigInt(s.marked)+plain,shown=Number(plain>24n?24n:plain),ans=inverseTickets(s.marked,s.target),target=N.parse(s.target);
      const fig='<div class="chance-pouch chance-tiles">'+range(s.marked).map(i=>'<span class="chance-tile">★<small>M'+(i+1)+'</small></span>').concat(range(shown).map(i=>'<span class="chance-tile">○<small>U'+(i+1)+'</small></span>')).join('')+(plain>24n?'<span>+ '+(plain-24n)+' '+M.escape(u.t('張普通票','plain tickets'))+'</span>':'')+'</div>';
      let ctl=note(u,'袋中每票等機會。固定有記號票數，試增加或減少普通票，使抽中有記號票的概率達到目標。','Each ticket is equally likely. Hold the marked count fixed and change the number of plain tickets to reach the requested probability.')+
        u.range('marked',b('固定的有記號票','Fixed marked tickets'),s.marked,0,24)+(plain<=24n?u.range('plain',b('試用的普通票數','Trial number of plain tickets'),s.plain,0,24):'')+field('plain-exact',u.t('輸入普通票整數（可大於 24）','Enter whole plain count (can exceed 24)'),s.plain)+u.button('add',b('加入一張普通票','Add one plain ticket'))+
        field('target',u.t('目標概率','Target probability'),s.target)+u.button('check',b('試驗袋內比例','Test this bag'),'trial')+
        select(u,'answer',b('可行的普通票數','Admissible plain counts'),s.answer,[['unique',b('唯一非負整數','One nonnegative integer')],['none',b('沒有','None')],['positive',b('所有正整數','Every positive integer')]])+u.button('check',b('核對可行性','Check feasibility'),'claim');
      if(s.check==='count-error')ctl+=evidence(u,'count','票數須為非負整數。','Enter a nonnegative whole-ticket count.');
      if(s.check==='trial'){const ok=!!n&&N.same(target,N.frac(s.marked,n));ctl+=evidence(u,'trial',!n?'空袋無法抽票。':ok?'袋內比例符合目標。':'目前是 '+s.marked+'/'+n+'。改變普通票數也會改變分母。',!n?'An empty bag cannot be sampled.':ok?'This bag reaches the target.':'The trial probability is '+s.marked+'/'+n+'. Changing the plain count changes the denominator.');}
      if(s.check==='claim')ctl+=evidence(u,'claim',s.answer===ans.kind?'可行性判斷正確。':'票數須為非負整數且袋不能是空的；目標介乎 0 與 1。',s.answer===ans.kind?'Feasibility verified.':'Counts are nonnegative integers, the bag must be nonempty, and the target must lie between zero and one.');
      let rev=actions(reveal(u,'equation','方程','Equation'),reveal(u,'solution','可行票數','Possible counts'),u.button('pose',b('目標 2/5','Target 2/5'),'2/5'),u.button('pose',b('目標 3/5','Target 3/5'),'3/5'));
      if(u.visible('equation'))rev+=evidence(u,'equation',s.marked+' = ('+s.target+') × ('+s.marked+' + n)，其中 '+s.marked+' + n > 0。',s.marked+' = ('+s.target+') × ('+s.marked+' + n), with '+s.marked+' + n > 0.');
      if(u.visible('solution')){const m=ans.kind==='unique'?b('普通票數 n = '+ans.count[0]+ '。','Plain tickets n = '+ans.count[0]+'.'):ans.kind==='positive'?b('每個正整數 n 都構成非空袋，概率為 0。','Every positive integer n gives a nonempty bag and probability zero.'):ans.count?b('方程給 n = '+ans.count.join('/')+'，不能用非整數票。','The equation gives n = '+ans.count.join('/')+', which is not a whole-ticket count.'):b('這些條件無法達成目標。','No admissible count meets these conditions.');rev+=evidence(u,'solution',...m);}
      return G.workspace(fig,ctl)+rev;
    }};
  const experimentNames={spinners:b('兩個公平獨立轉盤','Two independent fair spinners'),lights:b('三盞獨立公平燈','Three independent fair lights'),dice:b('兩粒有別的公平骰子','Two distinguishable independent fair dice'),menu:b('自選午餐，沒有抽樣機制','Menu choices, no random rule')};
  const stageValues=key=>({spinners:[['1','2','3'],['A','B']],lights:[['S','O'],['S','O'],['S','O']],dice:[range(6,1).map(String),range(6,1).map(String)],menu:[['R','N'],['F','T','V']]}[key]);
  function product(sets){return sets.reduce((a,vs)=>a.flatMap(p=>vs.map(v=>p+v)),['']);}
  const rules={spinners:[['oddB',b('第一個為奇數且第二個為 B','First odd and second B')],['secondA',b('第二個為 A','Second A')]],lights:[['two',b('恰好兩星','Exactly two stars')],['least',b('至少兩星','At least two stars')],['one',b('至少一星','At least one star')]],dice:[['sum5',b('點數和為 5','Sum is 5')],['greater',b('第一點數較大','First result greater than second')],['abs2',b('點數相差 2','Absolute difference 2')],['signed2',b('第一減第二等於 2','First minus second equals 2')]],menu:[['R',b('第一項為 R','First choice R')]]};
  function qualifies(path,k){
    const [a,b]=[+path[0],+path[1]],stars=[...path].filter(x=>x==='S').length;
    return ({oddB:()=>a%2===1&&path[1]==='B',secondA:()=>path[1]==='A',two:()=>stars===2,least:()=>stars>=2,one:()=>stars>=1,
      sum5:()=>a+b===5,greater:()=>a>b,abs2:()=>Math.abs(a-b)===2,signed2:()=>a-b===2,R:()=>path[0]==='R'})[k]();
  }
  function stageInit(kind='spinners'){
    const sets=stageValues(kind);return {kind,edges:sets[0].slice(),node:sets[0][0],focus:'',axis:false,mode:'build',painted:[],event:rules[kind][0][0],check:'',guess:''};
  }
  function stageAct(s,k,v){
    const sets=stageValues(s.kind),n=sets.length,paths=product(sets);
    if(k==='kind')return stageInit(v);
    if(k==='mode'||k==='node'||k==='guess')return {...s,[k]:v,check:''};
    if(k==='event')return {...s,event:v,painted:[],check:''};
    if(k==='axis')return {...s,axis:!s.axis};
    if(k==='edge'){
      const path=s.node+v;if(!sets[s.node.length]?.includes(v))return s;
      return {...s,edges:[...new Set(s.edges.concat(path))],focus:path.length===n?path:'',check:s.edges.includes(path)?'duplicate':''};
    }
    if(k==='copy'){
      const taken=s.edges.filter(x=>x.length===s.node.length+1&&x.startsWith(s.node)).map(x=>x.at(-1));
      if(!taken.length)return {...s,check:'branch'};
      const siblings=s.edges.filter(x=>x.length===s.node.length);
      return {...s,edges:[...new Set(s.edges.concat(siblings.flatMap(p=>taken.map(k=>p+k))))],check:''};
    }
    if(k==='cell'||k==='leaf'){
      if(!paths.includes(v))return s;
      if(s.mode==='paint')return {...s,painted:toggle(s.painted,v),focus:v,check:''};
      const prefixes=range(n,1).map(i=>v.slice(0,i));return {...s,edges:[...new Set([...s.edges,...prefixes])],focus:v,check:''};
    }
    if(k==='check')return {...s,check:v};return s;
  }
  const displayPath=p=>p?'('+[...p].join(', ')+')':'—';
  function outcomeTable(u,first,last,flipped,cell,heading){
    const rows=flipped?last:first,cols=flipped?first:last;
    return '<div style="max-width:100%;overflow:auto"><table style="table-layout:fixed;border-collapse:collapse;text-align:center;width:100%"><caption>'+M.escape(heading)+'</caption><thead><tr><td></td>'+cols.map(v=>'<th scope="col">'+M.escape(v)+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(a=>'<tr><th scope="row">'+M.escape(a)+'</th>'+cols.map(b=>'<td style="padding:1px">'+cell(flipped?b+a:a+b)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  function cellButton(u,key,id,display,on,title,extra=''){
    return '<button type="button" data-lab-action="'+key+'" data-value="'+id+'" aria-pressed="'+on+'" aria-label="'+M.escape(title)+'" style="min-width:0;min-height:2rem;width:100%;padding:.15rem;'+extra+'">'+M.escape(display)+'</button>';
  }
  function treeSVG(s,u,sets){
    const depth=sets.length,all=product(sets),H=Math.max(150,all.length*24+32),W=402,x=k=>22+(W-55)*k/depth;
    const ypos=prefix=>{const indices=all.flatMap((t,i)=>t.startsWith(prefix)?[i]:[]);return 18+(indices[0]+indices.at(-1))/2*(H-36)/Math.max(1,all.length-1);};
    let body=G.point(V,[x(0),-ypos('')],C.ink,4);
    for(const p of s.edges.slice().sort((a,b)=>a.length-b.length)){
      const level=p.length,y=ypos(p),parent=p.slice(0,-1),py=ypos(parent),terminal=level===depth,key=terminal?'leaf':'node';
      body+=G.line(V,[x(level-1),-py],[x(level)-10,-y],s.focus.startsWith(p)?C.orange:C.grid,s.focus.startsWith(p)?3:2)+
        '<g data-lab-action="'+key+'" data-value="'+p+'" role="button" tabindex="0" aria-label="'+M.escape(u.t('選擇路徑','Select path')+' '+displayPath(p))+'"><rect x="'+(x(level)-13)+'" y="'+(y-10)+'" width="29" height="20" rx="4" fill="'+(s.node===p||s.focus===p?'#e9dcca':'var(--lab-paper,#fff)')+'" stroke="'+C.blue+'"/>'+G.label(V,[x(level),-y],p.at(-1),C.ink,15)+'</g>';
    }
    return u.svg(body,b('逐枝建立的樹形圖，每個終點連到一格','Student-built tree diagram: each terminal maps to one table cell'),W,H,'group');
  }
  const stages={title:b('配對樹形圖和有序列表','Match a branching tree to an ordered table'),initial:stageInit,act:stageAct,
    render(s,u){const sets=stageValues(s.kind),n=sets.length,all=product(sets),complete=s.edges.filter(p=>p.length===n),fav=all.filter(p=>qualifies(p,s.event)),prefix=product(sets.slice(0,-1)),last=sets.at(-1);
      const axisLabel=s.axis?u.t('行：最終階段　列：較早階段','Rows: last stage · columns: earlier stage(s)'):u.t('行：較早階段　列：最終階段','Rows: earlier stage(s) · columns: last stage');
      const table=outcomeTable(u,prefix,last,s.axis,p=>cellButton(u,'cell',p,s.mode==='paint'?(s.painted.includes(p)?'●':'·'):complete.includes(p)?p:'□',s.mode==='paint'?s.painted.includes(p):s.focus===p,u.t('有序結果','Ordered outcome')+' '+displayPath(p),s.focus===p?'outline:2px solid var(--lab-accent);':''),axisLabel);
      let ctl=select(u,'kind',b('試驗或選擇機制','Experiment or choice mechanism'),s.kind,Object.entries(experimentNames))+
        note(u,s.kind==='spinners'?'第一轉盤數字 1–3，第二轉盤 A、B，各區等大，兩次獨立。每條第一層分支都接到哪些第二結果？':s.kind==='lights'?'依次讀三盞公平獨立的燈；S 是星，O 是圈。每條路徑須有三個符號。':s.kind==='dice'?'先記錄第一粒，再記錄第二粒。各粒點數 1 至 6，公平而獨立。':'先選飯 R 或麵 N，再選魚 F、豆腐 T 或菜 V。由用膳者自選，沒有隨機規則。',
          s.kind==='spinners'?'The first fair spinner gives 1–3, the second gives A or B independently. Which outcomes continue each first branch?':s.kind==='lights'?'Read three independent fair lights in order. S means star and O means circle. A complete path needs three symbols.':s.kind==='dice'?'Record the first die then the second. Each fair die shows 1–6 independently.':'Choose rice R or noodles N, then fish F, tofu T or vegetables V. The diner chooses; no random mechanism is specified.')+
        select(u,'mode',b('表格工作','Table action'),s.mode,[['build',b('建立或追蹤分支','Build or trace branches')],['paint',b('標記事件格','Mark event cells')]])+
        select(u,'node',b('要延伸的節點','Node to extend'),s.node,s.edges.filter(p=>p.length<n).map(p=>[p,displayPath(p)]))+
        actions(...sets[s.node.length].map(v=>u.button('edge',b('接 '+v,'Attach '+v),v)),u.button('copy',b('將這些子分支套用於同層','Copy these children to this level')))+
        select(u,'event',b('事件條件','Event predicate'),s.event,rules[s.kind])+u.button('axis',b('互換列表的行列','Swap table axes'))+
        actions(u.button('check',b('核對分支完整性','Check branch completion'),'tree'),u.button('check',b('核對所標事件','Check marked event'),'paint'));
      if(s.check){
        const msg=s.check==='duplicate'?b('這個分支已存在；重加不會產生新結果。','This edge already exists; adding it again creates no new outcome.'):s.check==='branch'?b('先親手接上至少一條子枝。','Attach at least one child to this node first.'):
        s.check==='tree'?(complete.length===all.length?b('全部有序路徑已建立。','All ordered paths have been constructed.'):b('仍有終點未接齊；未完成的路徑不能當作最終分母。','Some terminal paths are still missing. An incomplete tree is not the sample-space denominator.')):
          sameSet(s.painted,fav)?b('所標各格正好符合該事件。','The marked cells match the event.'):b('按實際階段次序，逐行檢查每個結果；先後位置不可互換。','Check each outcome row by row using the actual stage order.');
        ctl+=evidence(u,'check',...msg);
      }
      let body=(s.kind==='dice'?table:treeSVG(s,u,sets))+((s.kind==='dice')?'':table);
      let rev=actions(...[['missing','尚欠路徑','Missing paths'],['path','所選路徑','Selected path'],['total','全部終點數','Full terminal count'],['f','有利路徑','Favourable paths'],['p','概率','Probability']].map(([k,z,e])=>reveal(u,k,z,e)));
      if(u.visible('missing'))rev+=evidence(u,'missing','尚欠：'+(all.filter(x=>!complete.includes(x)).join(', ')||'∅'),'Missing: '+(all.filter(x=>!complete.includes(x)).join(', ')||'∅'));
      if(u.visible('path'))rev+=evidence(u,'path','按原階段次序 '+displayPath(s.focus),'In actual stage order '+displayPath(s.focus));
      if(u.visible('total'))rev+=evidence(u,'total','完整終點數 '+sets.map(v=>v.length).join(' × ')+' = '+all.length,'Complete terminal count '+sets.map(v=>v.length).join(' × ')+' = '+all.length);
      if(u.visible('f'))rev+=evidence(u,'f','有利：'+fav.join(', '),'Favourable: '+fav.join(', '));
      if(u.visible('p'))rev+=s.kind==='menu'?evidence(u,'p','已知的是可能選項；沒有各項被選機會，無法推算數值概率。','The choices are possible combinations. Without a random selection model, a numerical probability cannot be inferred.'):fractionText(u,'p',fav.length,all.length);
      return G.workspace(body,ctl)+rev;
    }};
  const tileIcons=['★','★','○','△','○'],letters=['A','B','C','D','E'];
  const pairModes={sim:b('同時抽取兩件','Two objects drawn simultaneously'),ordered:b('依序抽取，不放回','Two ordered draws without replacement'),replace:b('依序抽取，每次放回','Two ordered draws with replacement')};
  const pairInit=()=>({count:4,kind:'sim',event:'oneplus',tray:[],record:[],strike:false,fold:false,checked:''});
  function pairs(ids,kind){
    return ids.flatMap((a,i)=>ids.flatMap((b,j)=>(kind==='sim'?i<j:kind==='ordered'?i!==j:true)?[a+b]:[]));
  }
  const keyFor=(id,kind)=>kind==='sim'?[...id].sort().join(''):id;
  const favPair=(p,k,stars=['A','B'])=>{const n=[...p].filter(x=>stars.includes(x)).length;return k==='oneplus'?n>0:k==='one'?n===1:n===2;};
  function pairAct(s,k,v){
    if(k==='kind'||k==='count')return {...s,[k]:k==='count'?+v:v,tray:[],record:[],fold:false,strike:false,checked:''};
    if(k==='event')return {...s,event:v,checked:''};
    if(k==='strike')return {...s,strike:!s.strike,checked:''};
    if(k==='fold')return s.kind==='sim'?{...s,fold:!s.fold,checked:''}:{...s,checked:'order'};
    if(k==='clear')return {...s,tray:[],checked:''};
    if(k==='id'){const tray=s.tray.length===2?[v]:s.tray.concat(v);return {...s,tray,checked:''};}
    if(k==='cell')return pairAct({...s,tray:[...v]},'save');
    if(k==='save'){
      if(s.tray.length!==2)return {...s,checked:'incomplete'};
      const id=keyFor(s.tray.join(''),s.kind);
      if(s.kind!=='replace'&&id[0]===id[1])return {...s,checked:'self'};
      if(s.record.includes(id))return {...s,checked:'duplicate'};
      return {...s,record:s.record.concat(id),checked:'placed'};
    }
    if(k==='check')return {...s,checked:'full'};return s;
  }
  const simultaneous={title:b('建立實物配對，摺合鏡像','Build physical pairs and fold mirrored cells'),initial:pairInit,act:pairAct,
    render(s,u){const ids=letters.slice(0,s.count),outputs=pairs(ids,s.kind),fav=outputs.filter(p=>favPair(p,s.event)),frozen=s.kind!=='replace'&&s.count<2;
      const fig='<div class="chance-tiles">'+ids.map((id,i)=>u.button('id',id+' '+tileIcons[i],id,s.tray.includes(id))).join('')+'</div>'+
        note(u,'配對框：'+(s.tray.join(' · ')||'□　□'),'Pair tray: '+(s.tray.join(' · ')||'□　□'))+
        actions(u.button('save',b('記錄此結果','Record this outcome')),u.button('clear',b('清空配對框','Clear tray')))+
        outcomeTable(u,ids,ids,false,p=>{const self=p[0]===p[1]&&s.kind!=='replace',mirror=s.kind==='sim'&&s.fold&&p[0]>p[1],id=keyFor(p,s.kind),saved=s.record.includes(id);
          return cellButton(u,'cell',p,self&&s.strike?'×':mirror?'↗ '+id:saved?id:'·',saved,u.t('配對','Pair')+' '+p,self&&s.strike?'opacity:.55;':'');},u.t('行及列記錄實物身分','Rows and columns identify physical objects'));
      let ctl=select(u,'kind',b('抽取機制','Selection mechanism'),s.kind,Object.entries(pairModes))+note(u,s.kind==='sim'?'每一個由不同實物組成的配對等機會。AB 和 BA 在這次試驗代表幾個結果？':s.kind==='ordered'?'第一件取出後不放回；其餘每件等機會成為第二件。':'每次抽後放回；每個有序結果等機會，可再次抽中同一件。',
        s.kind==='sim'?'Every pair of distinct physical objects is equally likely. How many outcomes do AB and BA represent here?':s.kind==='ordered'?'Keep the first object out. Every remaining object is equally likely on the second draw.':'Replace the first object. Every ordered pair is equally likely, including drawing the same object twice.')+
        u.range('count',b('袋內有身分的物件數','Number of labelled objects'),s.count,1,5)+
        select(u,'event',b('配對事件','Pair event'),s.event,[['oneplus',b('至少一星','At least one star')],['one',b('恰好一星','Exactly one star')],['two',b('兩星','Two stars')]])+
        actions(s.kind!=='replace'?u.button('strike',b('劃去／顯示對角格','Strike or restore diagonal cells'),undefined,s.strike):'',s.kind==='sim'?u.button('fold',b('摺合／打開鏡像格','Fold or unfold mirrored cells'),undefined,s.fold):'')+
        note(u,'已記錄：'+(s.record.join(', ')||'∅'),'Recorded: '+(s.record.join(', ')||'∅'))+u.button('check',b('核對樣本空間','Check sample space'));
      if(s.checked){const msg={incomplete:b('配對框須有兩個身分。','Choose two physical IDs.'),self:b('沒有放回，不能同時選同一件兩次。','Without replacement the same physical ID cannot occupy both positions.'),duplicate:s.kind==='sim'?b('已記錄此實物配對，倒序也是同一對。','That physical pair is already recorded. Reversing it gives the same pair.'):b('這個有序結果已記錄。','That ordered result is already recorded.'),placed:b('已記下這個結果。','Outcome recorded.'),full:frozen?b('少於兩件，不能作不放回的兩件抽取。','Fewer than two objects cannot support a two-object draw without replacement.'):sameSet(s.record,outputs)?b('已完整列出。','The sample space is complete.'):b('仍有可行配對，按實物身分逐行檢查。','Some possible pairs are missing. Check each physical ID in turn.'),order:b('有序抽取區分先後。','Ordered draws distinguish the two orders.')};ctl+=evidence(u,'check',...msg[s.checked]);}
      let rev=actions(...[['pair','實物身分','Physical IDs'],['repeat','鏡像及對角','Mirror and diagonal evidence'],['f','有利配對','Favourable pairs'],['n','總結果數','Total outcomes'],['p','概率','Probability']].map(([k,z,e])=>reveal(u,k,z,e)));
      if(u.visible('pair'))rev+=evidence(u,'pair',ids.map((x,i)=>x+' '+tileIcons[i]).join('，'),ids.map((x,i)=>x+' '+tileIcons[i]).join(', '));
      if(u.visible('repeat'))rev+=evidence(u,'repeat',s.kind==='sim'?'每個無序配對對應兩個先後次序，對角格不可能。':s.kind==='replace'?'先後次序有別，對角格也可能。':'先後次序有別，對角格不可能。',s.kind==='sim'?'Every unordered pair corresponds to two orders. Diagonal cells are impossible.':s.kind==='replace'?'Orders differ and diagonal cells are possible.':'Orders differ and diagonal cells are impossible.');
      if(u.visible('f'))rev+=evidence(u,'f','有利：'+(fav.join(', ')||'∅'),'Favourable: '+(fav.join(', ')||'∅'));
      if(u.visible('n'))rev+=evidence(u,'n','結果數 '+outputs.length,'Total outcomes '+outputs.length);
      if(u.visible('p'))rev+=fractionText(u,'p',fav.length,outputs.length);
      return G.workspace(fig,ctl)+rev;
    }};
  const rnd=(r,a,b)=>G.integer(r,a,b),pick=(r,arr)=>arr[rnd(r,0,arr.length-1)];
  const banks3=[['overlap','positions'],['chart','both-counts'],['inverse-bag','feasible']],banks4=[['spinner','menu'],['lights','dice'],['simultaneous','compare-draws']];
  function tokens(raw){
    let text=String(raw??'').normalize('NFKC').trim().toUpperCase().replace(/[{}]/g,'').replace(/[（(]\s*([A-Z\d])\s*[,，]\s*([A-Z\d])\s*[)）]/g,'$1$2');
    if(!text)return [];return text.split(/\s*(?:[,，、;]|\bAND\b|和|及)\s*|\s+/).filter(Boolean);
  }
  const sameIDs=(v,ans)=>sameSet(tokens(v),ans);
  function practiceCellEvents(){
    const host=document.querySelector('[data-form-lab][data-section="11.4-multistage-outcomes"]');if(!host)return;
    function sync(){
      const panel=host.querySelector('#practice'),input=panel?.querySelector('input[data-field="0"]'),nodes=panel?.querySelectorAll('[data-theory-match]');
      if(!input||!nodes?.length)return;
      const selected=tokens(input.value);nodes.forEach(node=>{
        const on=selected.includes(node.dataset.theoryMatch);node.setAttribute('aria-pressed',String(on));node.disabled=input.readOnly||input.disabled;
        node.style.outline=on?'2px solid var(--lab-accent)':'';
      });
    }
    host.addEventListener('click',event=>{
      const node=event.target.closest('[data-theory-match]');if(!node)return;
      const input=node.closest('#practice')?.querySelector('input[data-field="0"]');if(!input||input.readOnly||input.disabled)return;
      input.value=toggle(tokens(input.value),node.dataset.theoryMatch).join(',');input.dispatchEvent(new Event('input',{bubbles:true}));
    });
    host.addEventListener('input',event=>{if(event.target.dataset.field==='0')sync();});
    new MutationObserver(records=>{if(records.some(r=>r.addedNodes.length))sync();}).observe(host,{childList:true,subtree:true});
  }
  if(typeof document!=='undefined')practiceCellEvents();
  const chipFigure=(u,values)=>'<div class="chance-tiles" aria-label="'+M.escape(u.t('題目實物','Objects in this question'))+'">'+values.map(x=>'<span class="chance-tile">'+M.escape(x)+'</span>').join('')+'</div>';
  function singleQuestions(r,l,family=pick(r,banks3[l]),first=false){
    const q={family};
    if(family==='overlap'||family==='both-counts'){
      const colors=first&&family==='overlap'?2:rnd(r,2,4),hi=first&&family==='overlap'?5:rnd(r,3,8),ids=['B','G','R','Y'].slice(0,colors);
      const target=first&&family==='overlap'?'B':pick(r,ids),parity=first&&family==='overlap'?0:rnd(r,0,1),nums=range(hi,1),pool=ids.flatMap(c=>nums.map(n=>c+n));
      const matches=v=>+v.slice(1)%2===parity,intersection=pool.filter(x=>x[0]===target&&matches(x)),either=pool.filter(x=>x[0]===target||matches(x));
      q.figure=u=>chipFigure(u,pool);
      const name=parity?'odd':'even',zh=parity?'奇數':'偶數';
      q.prompt=b('每塊實物等機會。字母標記類別 '+ids.join('、')+'，每組各有 1 至 '+hi+'。先找類別 '+target+' 及'+zh+'，再找類別 '+target+' 或'+zh+'（包括交集）。'+(family==='overlap'?'求兩個概率。':'列出交集實物 ID（逗號分隔）及聯集實物總數。'),
        'Choose one tile uniformly. Categories '+ids.join(', ')+' each contain numbers 1 through '+hi+'. First use category '+target+' AND '+name+', then category '+target+' OR '+name+' inclusively. '+(family==='overlap'?'Find both probabilities.':'List every intersection ID (separate by commas) and the total number of tiles in the union.'));
      q.fields=family==='overlap'?[b('及的概率','AND probability'),b('或的概率','OR probability')]:[b('交集 ID','Intersection IDs'),b('聯集個數','Union count')];
      q.answer=family==='overlap'?[fraction(intersection.length,pool.length),fraction(either.length,pool.length)]:[intersection.join(','),either.length];
      q.grade=a=>Array.isArray(a)&&(family==='overlap'?equal(a[0],intersection.length,pool.length)&&equal(a[1],either.length,pool.length):sameIDs(a[0],intersection)&&equal(a[1],either.length));
      q.hint=b('交集要兩項都符合，聯集包含符合其中一項或兩項的每塊實物。','The intersection satisfies both conditions. The inclusive union includes tiles meeting one or both.');
      q.diagnose=a=>family==='overlap'&&Array.isArray(a)&&equal(a[1],either.length+intersection.length,pool.length)?b('共通的實物被計算了兩次。找出交集的 ID。','The shared tiles were counted twice. Identify the intersection IDs.'):q.hint;
      q.solution=b('交集 '+intersection.join('、')+'；聯集有 '+either.length+'，全部有 '+pool.length+'。','Intersection: '+intersection.join(', ')+'. The union contains '+either.length+' of '+pool.length+' tiles.') ;
    }else if(family==='positions'){
      const n=rnd(r,5,10),symbols=range(n).map(()=>pick(r,['S','O','T'])),target=pick(r,symbols),fav=symbols.flatMap((v,i)=>v===target?[String(i+1)]:[]);
      q.figure=u=>chipFigure(u,symbols.map((v,i)=>(i+1)+' · '+v));
      q.prompt=b('等機會選取編號位置。符號依次為 '+symbols.join(' ')+'。列出標 '+target+' 的所有位置，再求其概率。','Choose a numbered position uniformly. In order the symbols are '+symbols.join(' ')+'. List every position carrying '+target+', then give its probability.');
      q.fields=[b('有利位置','Favourable positions'),b('概率','Probability')];q.answer=[fav.join(','),fraction(fav.length,n)];q.grade=a=>Array.isArray(a)&&sameIDs(a[0],fav)&&equal(a[1],fav.length,n);
      q.hint=b('即使符號相同，不同編號仍是不同位置。','Identical symbols at different numbered positions are distinct elementary outcomes.');
      q.solution=b('位置 '+fav.join('、')+' 符合，概率 '+fav.length+'/'+n+'。','Positions '+fav.join(', ')+' qualify, giving probability '+fav.length+'/'+n+'.');
    }else if(family==='chart'){
      const c=first?[3,6,5,2]:range(4).map(()=>rnd(r,1,8)),k=first?2:rnd(r,1,3),op=first?'fewer':pick(r,['fewer','least','exact']),n=c.reduce((a,b)=>a+b),f=c.reduce((a,v,i)=>a+(passes(i,op,k)?v:0),0);
      const terms={fewer:b('少於','fewer than'),least:b('至少','at least'),exact:b('恰好','exactly')};q.figure=u=>barGraph(u,c);
      q.prompt=b('橫軸是參加學會的數目，縱軸是學生人數。等機會選一位學生，求參加'+terms[op][0]+k+' 個學會的人數和抽中這類學生的概率。',
        'The horizontal axis gives the number of clubs joined and the vertical axis counts pupils. Choose one pupil uniformly. Give the qualifying count and probability for '+terms[op][1]+' '+k+' clubs.');
      q.fields=[b('合資格學生人數','Qualifying pupils'),b('概率','Probability')];q.answer=[f,fraction(f,n)];q.grade=a=>Array.isArray(a)&&equal(a[0],f)&&equal(a[1],f,n);
      q.hint=b('找出合資格的柱，把各柱高度相加。學會數目是橫軸標籤。','Add the heights of qualifying bars. The number of clubs is the horizontal label.');
      q.diagnose=a=>Array.isArray(a)&&equal(a[1],range(4).filter(i=>passes(i,op,k)).length,4)?b('這個分數把四個類別當等機會。抽取單位是學生。','That fraction assigns equal weight to each of the four categories. The draw selects a pupil.'):q.hint;
      q.solution=b('合資格 '+f+' 人，共 '+n+' 人，概率 '+fraction(f,n)+'。','There are '+f+' qualifying pupils out of '+n+', giving '+fraction(f,n)+'.');
    }else if(family==='inverse-bag'){
      const m=first?6:rnd(r,2,10),old=first?6:rnd(r,0,13),extra=first?2:rnd(r,1,5),p=fraction(m,m+old+extra);
      q.prompt=b('袋中原有 '+m+' 張紅票及 n 張白票。加入 '+extra+' 張白票後等機會抽一張，紅票概率為 '+p+'。選出新的總數式子，再求原來 n 及原紅票概率。',
        'A bag originally contains '+m+' red and n white tickets. After adding '+extra+' white tickets, a uniform draw has red probability '+p+'. Choose the new total expression, then find original n and the original red probability.');
      q.fields=[b('新增後的總票數','Total after adding'),b('原白票數 n','Original white count n'),b('原紅票概率','Original red probability')];
      q.fieldChoices={0:[['all',m+' + n + '+extra],['original',m+' + n'],['white','n + '+extra]]};q.answer=['all',old,fraction(m,m+old)];
      q.grade=a=>Array.isArray(a)&&a[0]==='all'&&equal(a[1],old)&&equal(a[2],m,m+old);
      q.hint=b('紅票數不變，但兩次實驗的總數不同。','The red count is fixed. The denominator changes after the addition.');
      q.diagnose=a=>Array.isArray(a)&&equal(a[1],old+extra)?b('這是加入後的白票數。扣除新加入的白票才能回到原來 n。','That is the new white count. Remove the newly added white tickets to recover original n.'):q.hint;
      q.solution=b('由 '+m+' = ('+p+') × ('+m+' + n + '+extra+')，得 n = '+old+'；原概率 '+m+'/'+(m+old)+'。','Solve '+m+' = ('+p+') × ('+m+' + n + '+extra+') to get n = '+old+'. Original probability '+m+'/'+(m+old)+'.');
    }else{
      const m=rnd(r,1,9),d=rnd(r,2,9),t=rnd(r,1,d),p=fraction(t,d),ans=inverseTickets(m,p);
      q.prompt=b('固定 '+m+' 張有記號的票，只可加入整張普通票（可為零）。目標概率 '+p+'。求普通票數；無可行整數時填「無」。再填目標分子乘總票數時方程中有記號票一側的值（'+m+' 乘最簡目標分母）。',
        'Keep '+m+' marked tickets, adding only whole plain tickets (zero allowed). The target is '+p+'. Find the plain count or enter none if impossible. Then give the marked side of the cross-multiplied equation: '+m+' times the denominator of the reduced target.');
      const den=N.parse(p)[1],left=Number(den)*m;q.fields=[b('可行的普通票數','Admissible plain count'),b('方程的有記號票一側','Marked side after cross multiplication')];q.answer=[ans.kind==='unique'?ans.n:'none',left];
      q.grade=a=>Array.isArray(a)&&(ans.kind==='unique'?equal(a[0],ans.n):/^(?:none|無|無解)$/i.test(String(a[0]).trim()))&&equal(a[1],left);
      q.hint=b('先解固定有記號票數除以總票數的方程，再檢查整數。','Solve marked tickets divided by total tickets equals the target; check for a whole-number count.');
      q.solution=b('普通票的代數解為 '+(ans.count?fraction(...ans.count):ans.n)+'；'+(ans.kind==='unique'?'是可行整數。':'它不是整數，無可行票數。'),'The algebraic plain count is '+(ans.count?fraction(...ans.count):ans.n)+'. '+(ans.kind==='unique'?'It is a possible whole count.':'A fractional ticket is impossible.'));
    }
    q.diagnose||=()=>q.hint;return q;
  }
  function multiQuestions(r,l,family=pick(r,banks4[l]),first=false){
    const q={family};
    if(family==='spinner'||family==='menu'){
      const n=first?3:rnd(r,2,5),m=first&&family==='spinner'?3:rnd(r,2,5),firstSet=range(n,1).map(String),secondSet=range(m,1).map(String),max=Math.min(n,m),match=range(max,1).map(i=>''+i+i);
      if(family==='spinner'){
        q.prompt=b('兩個公平而獨立的轉盤，第一個標 1 至 '+n+'，第二個標 1 至 '+m+'。列出數字相同的全部有序格（先寫第一數字再寫第二數字，用逗號分隔各格），再填全部格數及相同點數的概率。',
          'Two independent fair spinners are labelled 1 through '+n+' and 1 through '+m+'. List every matching ordered cell (first result followed by second; separate cells with commas), then give the total cells and the probability of a match.');
        q.figure=u=>outcomeTable(u,firstSet,secondSet,false,p=>'<button type="button" data-theory-match="'+p+'" aria-label="'+M.escape(u.t('標記或取消有序格','Toggle ordered cell')+' '+displayPath(p))+'" aria-pressed="false" style="min-width:0;width:100%;padding:.2rem">'+p+'</button>',u.t('行為第一轉盤，列為第二轉盤；可點格選取或在首欄輸入','Rows: first spinner · columns: second spinner. Select cells or enter them in the first field.'));q.fields=[b('相同點數格','Matching cells'),b('有序格總數','All ordered cells'),b('概率','Probability')];q.answer=[match.join(','),n*m,fraction(match.length,n*m)];
        q.grade=a=>Array.isArray(a)&&sameIDs(a[0],match)&&equal(a[1],n*m)&&equal(a[2],match.length,n*m);
        q.hint=b('一個第一結果對每個第二結果各有一格。','Each first result pairs with every second result once.');
        q.diagnose=a=>Array.isArray(a)&&equal(a[1],n+m)?b('每一個第一階段結果都可配上每個第二階段結果，檢查每一行的格數。','Every first-stage outcome can pair with every second-stage outcome. Check the cells in each row.'):q.hint;
        q.solution=b('相同格 '+match.join('、')+'；全部 '+n+' × '+m+' 格，概率 '+fraction(max,n*m)+'。','Matching cells '+match.join(', ')+'. There are '+n+' × '+m+' cells and the probability is '+fraction(max,n*m)+'.');
      }else{
        const pref=rnd(r,1,n);q.prompt=b('用膳者自行由 '+n+' 款主菜及 '+m+' 款飲品各選一款，沒有指定隨機規則。求可能組合數，及選第 '+pref+' 款主菜的數值概率是否可確定。',
          'A diner chooses one of '+n+' mains and one of '+m+' drinks, with no random selection rule. Give the number of possible combinations and decide whether a numerical probability for main '+pref+' is determined.');
        q.fields=[b('組合數','Combination count'),b('可否確定數值概率','Is a numerical probability determined?')];q.fieldChoices={1:[['yes',b('可以','Yes')],['no',b('資料不足','Insufficient information')]]};q.answer=[n*m,'no'];q.grade=a=>Array.isArray(a)&&equal(a[0],n*m)&&a[1]==='no';
        q.hint=b('可能組合可按選項列出；等機會需要抽樣機制支持。','Enumerate the choices. Equal likelihood needs a selection mechanism.');
        q.solution=b('有 '+n*m+' 種組合，沒有提供各項被選的機會。','There are '+n*m+' combinations. The selection probabilities are unspecified.');
      }
    }else if(family==='lights'){
      const n=first?3:rnd(r,3,4),limit=first?1:rnd(r,1,n-1),op=first?'most':pick(r,['most','exact','least']),letter=first?'O':pick(r,['S','O']),label={most:b('至多','at most'),least:b('至少','at least'),exact:b('恰好','exactly')}[op];
      const all=product(range(n).map(()=>['S','O'])),f=all.filter(p=>{const c=[...p].filter(x=>x===letter).length;return op==='most'?c<=limit:op==='least'?c>=limit:c===limit;});
      q.prompt=b(n+' 盞公平獨立的燈各顯示 S 或 O。事件為'+label[0]+limit+' 個 '+letter+'。寫一條有利的完整路徑、全部有利路徑數及概率。',
        n+' independent fair lights each show S or O. The event is '+label[1]+' '+limit+' '+letter+' outcomes. Give one complete favourable path, the number of favourable paths and the probability.');
      q.fields=[b('一條合資格路徑','One favourable path'),b('有利路徑數','Favourable paths'),b('概率','Probability')];q.answer=[f[0],f.length,fraction(f.length,all.length)];
      q.grade=a=>Array.isArray(a)&&f.includes(String(a[0]).toUpperCase().replace(/[\s,()]/g,''))&&equal(a[1],f.length)&&equal(a[2],f.length,all.length);
      q.hint=b('逐層選 S 或 O。至多包括較少的情況，至少包括較多的情況。','Choose S or O at each stage. At most includes smaller counts; at least includes larger counts.');
      const exactCount=all.filter(p=>[...p].filter(x=>x===letter).length===limit).length;
      q.diagnose=a=>Array.isArray(a)&&op!=='exact'&&equal(a[1],exactCount)?b('這數目只包括「恰好」。檢查其他符合所述上限或下限的路徑。','That count includes exactly the stated number. Include the other paths satisfying the bound as well.'):q.hint;
      q.solution=b('符合：'+f.join('、')+'。共有 '+all.length+' 條等機會路徑，概率 '+fraction(f.length,all.length)+'。','Favourable: '+f.join(', ')+'. There are '+all.length+' equally likely paths; probability '+fraction(f.length,all.length)+'.');
    }else if(family==='dice'){
      const rule=pick(r,['sum','signed','abs','greater']),k=rule==='sum'?rnd(r,3,10):rnd(r,1,4),labels={sum:b('點數和 = '+k,'sum = '+k),signed:b('第一減第二 = '+k,'first minus second = '+k),abs:b('點數絕對差 = '+k,'absolute difference = '+k),greater:b('第一點數大於第二','first value greater than second')};
      const all=product([range(6,1),range(6,1)].map(a=>a.map(String))),f=all.filter(p=>{const [a,b]=[...p].map(Number);return rule==='sum'?a+b===k:rule==='signed'?a-b===k:rule==='abs'?Math.abs(a-b)===k:a>b;});
      q.prompt=b('兩粒有別骰子各有 1 至 6 點，公平而獨立。事件：'+labels[rule][0]+'。寫一個有利有序結果（先寫第一點數再寫第二點數）、有利格數及概率。',
        'Two distinguishable independent fair dice each show 1 to 6. Event: '+labels[rule][1]+'. Give one favourable ordered cell (first result followed by second), the favourable count and its probability.');
      q.fields=[b('一個有利有序格','One favourable ordered cell'),b('有利格數','Favourable count'),b('概率','Probability')];q.answer=[f[0],f.length,fraction(f.length,36)];q.grade=a=>Array.isArray(a)&&tokens(a[0]).length===1&&f.includes(tokens(a[0])[0])&&equal(a[1],f.length)&&equal(a[2],f.length,36);
      q.hint=b('按第一粒的結果分六行，每行以實際有序對檢查條件。','Make six rows by first-die result, testing each ordered cell against the event.');
      q.diagnose=a=>Array.isArray(a)&&rule==='abs'&&equal(a[1],f.length/2)?b('絕對差容許兩個先後方向。把一個有利格的第一、第二點數互換再試。','Absolute difference allows both orders. Reverse a favourable pair and test it again.'):q.hint;
      q.solution=b('有利格 '+f.join('、')+'，概率 '+f.length+'/36 = '+fraction(f.length,36)+'。','Favourable cells '+f.join(', ')+'. Probability '+f.length+'/36 = '+fraction(f.length,36)+'.');
    }else{
      const stripes=first?3:rnd(r,2,4),dots=first?2:rnd(r,1,3),ids=range(stripes+dots).map(i=>String.fromCharCode(65+i)),stripeIDs=ids.slice(0,stripes),stars=p=>[...p].filter(x=>stripeIDs.includes(x)).length,condition=first?'different':pick(r,['different','two','least']);
      const target={different:b('兩種圖案不同','different patterns'),two:b('兩件均有條紋','two striped tiles'),least:b('至少一件有條紋','at least one stripe')}[condition],pred=p=>condition==='different'?stars(p)===1:condition==='two'?stars(p)===2:stars(p)>0;
      const all=pairs(ids,'sim'),withR=pairs(ids,'replace'),f=all.filter(pred),fr=withR.filter(pred);
      q.figure=u=>chipFigure(u,ids.map((id,i)=>id+' '+(i<stripes?'▧':'●')));
      if(family==='simultaneous'){
        q.prompt=b('圖中每件有獨立身分；▧ 是條紋，● 是點。均勻地同時抽兩件。求'+target[0]+'的概率；另寫一個不可能的同身分配對和一個可行的同圖案配對（每個配對用兩個字母表示）。',
          'Each labelled tile is distinct: ▧ is striped and ● is dotted. Draw two simultaneously, uniformly among pairs. Find the probability of '+target[1]+'. Also give one impossible self-pair and one possible same-pattern pair (write each pair as two ID letters).');
        q.fields=[b('事件概率','Event probability'),b('一個不可能的同身分對','One impossible self-pair'),b('一個可行的同圖案對','One possible same-pattern pair')];const same=all.filter(p=>stars(p)!==1);
        const clean=v=>String(v??'').trim().toUpperCase().replace(/^\(\s*([A-Z])\s*,\s*([A-Z])\s*\)$/,'$1$2');
        q.answer=[fraction(f.length,all.length),ids[0]+ids[0],same[0]];q.grade=a=>Array.isArray(a)&&equal(a[0],f.length,all.length)&&ids.some(x=>clean(a[1])===x+x)&&same.includes(keyFor(clean(a[2]),'sim'));
        q.diagnose=a=>Array.isArray(a)&&equal(a[0],f.length,2*all.length)?b('分子是無序配對數，分母卻是有序路徑數。兩者須採用一致的計數方式。','The numerator counts unordered pairs while the denominator counts ordered paths. Use one convention for both.'):q.hint;
        q.solution=b('有利無序對 '+f.length+'，全部 '+all.length+' 對。概率 '+fraction(f.length,all.length)+'。如 '+q.answer[1]+' 不可能，'+same[0]+' 是不同實物而同圖案。','There are '+f.length+' favourable unordered pairs among '+all.length+'. Probability '+fraction(f.length,all.length)+'. '+q.answer[1]+' is impossible, while '+same[0]+' uses distinct objects with the same pattern.');
      }else{
        q.prompt=b('▧ 是條紋、● 是點。求「'+target[0]+'」在兩個試驗的概率：(1) 均勻同時抽兩件；(2) 依序等機會抽兩次、第一件抽後放回。','▧ is striped and ● is dotted. Find the probability of '+target[1]+' in two experiments: (1) a uniform simultaneous pair, (2) ordered uniform draws with replacement after the first.');
        q.fields=[b('同時抽取','Simultaneous pair'),b('有放回兩次','With replacement')];q.answer=[fraction(f.length,all.length),fraction(fr.length,withR.length)];q.grade=a=>Array.isArray(a)&&equal(a[0],f.length,all.length)&&equal(a[1],fr.length,withR.length);
        q.solution=b('同時抽有 '+f.length+'/'+all.length+'；放回時對角格可出現，共 '+fr.length+'/'+withR.length+'。','Simultaneous draw: '+f.length+'/'+all.length+'. With replacement the diagonal entries return, giving '+fr.length+'/'+withR.length+'.');
      }
      q.hint=b('依實物身分列出配對。同時抽不可重用同一實物；同圖案可來自不同實物。','Enumerate by physical ID. A simultaneous draw cannot reuse an object, although two distinct objects can share a pattern.');
    }
    q.diagnose||=()=>q.hint;return q;
  }
  function section(number,path,title,modules,banks,gen){const seen=[0,0,0];return {number,path,title,modules,practiceText:fmt,generate:(r,l)=>gen(r,l),practice(r,l){const ix=seen[l]++,fs=banks[l];return gen(r,l,fs[ix%fs.length],ix<fs.length);}};}
  const three=section(3,'11.3-theoretical-probability',b('理論概率','Theoretical probability'),[overlap,chartLab,ticketLab],banks3,singleQuestions);
  const four=section(4,'11.4-multistage-outcomes',b('多階段試驗結果','Multi-stage outcomes'),[stages,simultaneous],banks4,multiQuestions);
  const all=root.S3Probability||={};all[3]=three;all[4]=four;
  if(typeof module!=='undefined'&&module.exports)module.exports={three,four,material,passes,inverseTickets,stageValues,product,qualifies,pairs,keyFor,favPair,banks3,banks4,singleQuestions,multiQuestions};
})(globalThis);
