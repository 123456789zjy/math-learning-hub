(function(root){
  'use strict';
  const T=root.S4LineTools,{b,G,C,row,rev,note}=T;
  const opt=(s,n)=>Array.from({length:n},(_,i)=>String.fromCharCode(65+i));
  const perm=(n,r)=>r<0||r>n?0:Array.from({length:r},(_,i)=>n-i).reduce((a,b)=>a*b,1);
  const choose=(n,r)=>r<0||r>n?0:perm(n,r)/perm(r,r);
  const frac=(n,d)=>d?T.str(T.div(n,d)):null;
  const unique=a=>[...new Set(a)].sort(),key=a=>a.slice().sort().join('')||'∅';
  function outcomes(n,r){const out=[];function next(seq){if(seq.length===r){out.push(seq);return;}for(let i=0;i<n;i++)if(!seq.includes(i))next([...seq,i]);}if(r<=n)next([]);return out;}
  const first={title:b('由可行分支數結果','Count the branches that survive'),initial:()=>({a:3,b:2,left:0,right:0,ban:[],alts:0}),
    act(s,k,v){if(k==='ban'){const id=s.left+','+s.right;return {...s,ban:s.ban.includes(id)?s.ban.filter(p=>p!==id):[...s.ban,id]};}const val=Number(v);if(k==='a'||k==='b')return {...s,[k]:val,left:0,right:0,ban:[]};return {...s,[k]:val};},
    render(s,u){const groups=Array.from({length:s.a},(_,i)=>Array.from({length:s.b},(_,j)=>[i,j]).filter(([i,j])=>!s.ban.includes(i+','+j)));
      const A=opt(s,s.a),B=opt(s,s.b).map((_,i)=>String.fromCharCode(64+s.a+i));let pic='';
      if(s.alts){pic+=u.math('A = {'+A.join(', ')+'}　 B = {'+B.join(', ')+'}');if(u.visible('count'))pic+=T.form(u,'count','|A ∪ B| = '+unique([...A,...B]).length);}
      else{
        pic+=groups.map((group,i)=>'<div>'+u.button('left',A[i],String(i),i===s.left)+'　'+(s.left===i?Array.from({length:s.b},(_,j)=>u.button('right',(s.ban.includes(i+','+j)?'× ':'')+A[i]+(j+1),String(j),s.right===j)).join(' '):'')+'</div>').join('');
        if(u.visible('count'))pic+=T.form(u,'count',groups.map(g=>g.length).join(' + ')+' = '+groups.flat().length);}
      return G.workspace(pic,u.select('alts',b('選擇方式','Choice structure'),s.alts,[['0',b('先選字母，再選數字','Choose a letter, then a number')],['1',b('只從兩組取一個字母','Choose one letter from either set')]])+u.range('a',b('第一組選項','First group size'),s.a,1,5)+u.range('b',b('第二組選項','Second group size'),s.b,1,5)+(s.alts?'':u.button('ban',b('禁止／恢復所選配對','Exclude or restore selected pair')))+rev(u,'count','數出不同結果','Count distinct outcomes'));
    }};
  function arrangements(team){return {title:team?b('將排列歸入相同隊伍','Group orders into teams'):b('把人放入不同職位','Place people in distinct roles'),initial:()=>({n:5,r:3,list:[],picked:'',office:0,rule:'none'}),
    act(s,k,v){
      if(k==='n'||k==='r'){const n=k==='n'?Number(v):s.n,r=Math.min(n,k==='r'?Number(v):s.r);return {...s,n,r,list:[],picked:''};}
      if(k==='office')return {...s,office:Number(v)};
      if(k==='rule')return {...s,rule:v,list:[]};if(k==='pick')return {...s,picked:v};
      if(k==='clear')return {...s,list:[]};if(k==='swap'){if(s.list.length<2)return s;const list=s.list.slice();[list[0],list[1]]=[list[1],list[0]];return {...s,list};}
      if(k==='place'||k==='drop'){const [id,slot]=k==='drop'?v.split('|'):[s.picked,v],i=+slot.slice(1);if(!/^[A-H]$/.test(id)||i>s.list.length||i>=s.r)return s;
        const list=s.list.slice(),prev=list.indexOf(id);if(prev>=0){if(i===list.length)return s;[list[prev],list[i]]=[list[i],list[prev]];}else list[i]=id;
        return {...s,list,picked:''};}return s;
    },render(s,u){const ordered=!team||s.office,letters=opt(s,s.n),feasible=a=>s.rule==='none'||(s.rule==='contains'?a.includes(0):a[0]!==0);
      const full=outcomes(s.n,s.r).filter(feasible),count=ordered?full.length:new Set(full.map(a=>key(a))).size;
      let pic=row(...letters.map(z=>u.button('pick',z,z).replace('<button','<button data-object="'+z+'"')))+row(...Array.from({length:s.r},(_,i)=>u.button('place',(ordered?i+1+'　':'')+(s.list[i]||'□'),'s'+i).replace('<button','<button data-receiver="s'+i+'"')));
      if(s.rule==='lead'&&s.list[0]==='A')pic+=T.ev(u,'invalidFirst','這個排列不符合限制：A 不可擔任首位。交換首兩位，或選另一位放在首位。','This order is excluded: A cannot take role 1. Swap roles or replace the first person.');
      if(s.rule==='contains'&&s.list.length===s.r&&!s.list.includes('A'))pic+=T.ev(u,'missingMember','這隊未包括必須在隊中的 A。把 A 放入一個位置再試。','This team excludes the required member A. Place A in one of the slots.');
      if(!s.r)pic+=note(u,'零個位置只有一個空排列。','Zero positions have one empty arrangement.');
      if(u.visible('group')){const ids=s.list.map(x=>letters.indexOf(x)),matches=full.filter(p=>key(p)===key(ids));
        pic+=T.ev(u,'group','成員組別 '+key(s.list)+'；該組完整排列 '+matches.length+' 個。','Membership '+key(s.list)+'; complete admissible orders for this group: '+matches.length+'.');
        pic+=u.math(matches.slice(0,8).map(p=>p.map(i=>letters[i]).join('')).join('　')+(matches.length>8?' …':''));}
      if(u.visible('count'))pic+=T.form(u,'count',(s.rule==='none'?(ordered?'P':'C')+'('+s.n+', '+s.r+') = ':'N = ')+count);
      return G.workspace(pic,note(u,'把字母拖入空位，再交換兩個位置。交換後還代表同一個結果嗎？','Drag letters into slots. After a swap, is this the same outcome?')+u.range('n',b('可選人數','People available'),s.n,1,7)+u.range('r',b('選取人數','People chosen'),s.r,0,s.n)+(team?u.select('office',b('職位','Roles'),s.office,[['0',b('只計成員','Members only')],['1',b('各有職位','Distinct offices')]]):'')+u.select('rule',b('限制','Restriction'),s.rule,[['none',b('自由選擇','Unrestricted')],team?['contains',b('必須包括 A','Must include A')]:['lead',b('首位不可為 A','First role cannot be A')]])+row(u.button('swap',b('交換首兩位','Swap first two')),u.button('clear',b('清空位置','Clear slots')),rev(u,'group','比較同組排列','Compare group orders'),rev(u,'count','揭示結果總數','Reveal total')));
    }};}
  const setBoards={title:b('移動集合中的元素','Move elements between regions'),initial:()=>({bins:[1,3,2,0,1,0],chosen:0,op:'union'}),
    act(s,k,v){if(k==='pick')return {...s,chosen:Number(v)};if(k==='op')return {...s,op:v};
      if(k==='drop'||k==='place'){const [a,b]=k==='drop'?v.split('|'):[String(s.chosen),v];return {...s,bins:s.bins.map((z,i)=>i===+a?+b:z)};}return s;},
    render(s,u){const names=[b('兩者皆非','Neither'),b('只屬 A','A only'),b('只屬 B','B only'),b('屬於兩者','Both')],hit=i=>s.op==='union'?i!==0:s.op==='intersection'?i===3:i===0||i===2;
      let fig='<div style="display:grid;grid-template-columns:1fr 1fr;gap:.4rem">'+names.map((txt,j)=>'<div style="padding:.4rem;border:1px solid currentColor;'+(u.visible('shade')&&hit(j)?'background:#ceece7':'')+'">'+u.button('place',txt,String(j)).replace('<button','<button data-receiver="'+j+'"')+row(...s.bins.flatMap((z,i)=>z===j?[u.button('pick',String(i+1),String(i)).replace('<button','<button data-object="'+i+'"')]:[]))+'</div>').join('')+'</div>';
      if(u.visible('roster'))fig+=T.form(u,'roster','S = {'+s.bins.flatMap((z,i)=>hit(z)?[i+1]:[]).join(', ')+'}');
      return G.workspace(fig,u.select('op',b('集合運算','Set operation'),s.op,[['union','A ∪ B'],['intersection','A ∩ B'],['complement','A′']])+note(u,'把元素拖到所需區域，或先選元素再點區域。','Drag an element into its region, or select an element then its destination.')+row(rev(u,'shade','標示所選範圍','Highlight selected regions'),rev(u,'roster','列出元素','List the elements')));
    }};
  const union={title:b('保持邊際數量，移動重疊','Change overlap at fixed margins'),initial:()=>({a:6,b:5,k:3}),
    act(s,k,v){const st={...s,[k]:Number(v)};st.k=G.clamp(st.k,Math.max(0,st.a+st.b-10),Math.min(st.a,st.b));return st;},
    move(s,k,p){return this.act(s,'k',Math.round((p[0]-35)/32));},
    render(s,u){const cells=[s.k,s.a-s.k,s.b-s.k,10-s.a-s.b+s.k],text=['A ∩ B','A ∖ B','B ∖ A','(A ∪ B)′'];let pos=0,fig='';
      for(const [j,amount] of cells.entries()){for(let i=0;i<amount;i++)fig+='<rect x="'+(22+pos++*35)+'" y="18" width="31" height="35" rx="3" fill="'+[C.purple,C.teal,C.blue,C.muted][j]+'"/>'; }
      const w=G.frame(35,86,32);fig+=G.line(w,[0,0],[10,0],C.muted,2)+G.mark(w,[s.k,0],'k',C.purple,'A ∩ B');
      let pic=u.svg(fig,b('十個等可能結果','Ten equally likely outcomes'),405,122,'group')+u.math(text.map((t,i)=>t+' : '+cells[i]).join('　　 '));
      if(u.visible('sum'))pic+=T.form(u,'sum','P(A ∪ B) = '+s.a+'/10 + '+s.b+'/10 − '+s.k+'/10 = '+frac(s.a+s.b-s.k,10));
      return G.workspace(pic,u.range('a',['|A|','|A|'],s.a,0,10)+u.range('b',['|B|','|B|'],s.b,0,10)+u.range('k',['|A ∩ B|','|A ∩ B|'],s.k,Math.max(0,s.a+s.b-10),Math.min(s.a,s.b))+rev(u,'sum','顯示只計一次的方法','Reveal how overlap is counted once'));
    }};
  function drawBranches(s){const N=s.red+s.blue;return ['R','B'].map(id=>{const count=id==='R'?s.red:s.blue,remainingR=s.red-(id==='R'&&!s.replace?1:0),remainingB=s.blue-(id==='B'&&!s.replace?1:0);
    return {id,count,p:N?count/N:0,second:count>0?[remainingR,remainingB]:[0,0],d:N-(s.replace?0:1)};});}
  const tree={title:b('從第一抽更新第二抽','Update the second draw'),initial:()=>({red:3,blue:2,replace:0,first:'R'}),act:(s,k,v)=>({...s,[k]:k==='first'?v:Number(v)}),
    render(s,u){const total=s.red+s.blue,branches=drawBranches(s);let fig='';
      for(const br of branches){const sel=br.id===s.first;fig+=row(u.button('first',br.id+' × '+br.count,br.id,sel),sel?u.math('→　R × '+br.second[0]+'　 B × '+br.second[1]):'');
        if(sel&&u.visible('cond'))fig+=T.ev(u,'cond',!br.count||br.d<=0?'沒有可用的條件樣本。':'下一抽為 R 的條件概率：'+frac(br.second[0],br.d),!br.count||br.d<=0?'No possible conditional sample.':'Conditional probability of red next: '+frac(br.second[0],br.d));
        if(sel&&u.visible('joint')&&br.d>0)fig+=T.form(u,'joint','P('+br.id+'R) = '+frac(br.count*br.second[0],total*br.d));}
      return G.workspace(fig,note(u,'R 代表紅色，B 代表藍色。先選第一抽，再觀察袋中可供第二抽的數量。','R is red, B is blue. Choose the first outcome and inspect the counts available for the second.')+u.range('red',b('紅球','Red counters'),s.red,0,6)+u.range('blue',b('藍球','Blue counters'),s.blue,0,6)+u.select('replace',b('放回','Replacement'),s.replace,[['0',b('不放回','Without')],['1',b('放回','With')]])+row(rev(u,'cond','條件概率','Conditional probability'),rev(u,'joint','聯合概率','Joint probability')));
    }};
  const counting={title:b('同一事件，兩種樣本空間','One event, two sample spaces'),initial:()=>({red:3,blue:2,r:2,k:1,order:0,idx:0}),
    act(s,key,v){const st={...s,[key]:Number(v),idx:key==='idx'?Number(v):0};st.r=Math.min(st.red+st.blue,st.r);st.k=Math.min(st.r,st.k);return st;},
    render(s,u){const n=s.red+s.blue,all=outcomes(n,s.r),valid=all.filter(seq=>seq.filter(i=>i<s.red).length===s.k),show=s.order?all:all.filter(a=>a.every((x,i)=>i===0||x>a[i-1])),fav=s.order?valid.length:new Set(valid.map(key)).size;
      const selected=show[s.idx%show.length]||[],id=i=>i<s.red?'R'+(i+1):'B'+(i-s.red+1),group=all.filter(p=>key(p)===key(selected));
      let pic=u.math((s.order?'(':'{')+selected.map(id).join(', ')+(s.order?')':'}'));
      if(u.visible('group'))pic+=u.math(group.slice(0,8).map(p=>'('+p.map(id).join(', ')+')').join('　')+(group.length>8?' …':''));
      if(u.visible('chance'))pic+=T.form(u,'chance','P = '+fav+'/'+show.length+' = '+frac(fav,show.length));
      return G.workspace(pic,note(u,'每個球有獨立編號。從同一袋不放回抽取，看次序如何改變計數。','Each counter has its own ID. Compare ordered and unordered samples without replacement.')+u.range('red',b('紅球','Red'),s.red,1,4)+u.range('blue',b('藍球','Blue'),s.blue,1,4)+u.range('r',b('抽取數','Draw count'),s.r,0,Math.min(4,n))+u.range('k',b('恰有紅球數','Exactly this many red'),s.k,0,s.r)+u.select('order',b('樣本單位','Sample unit'),s.order,[['0',b('無次序組合','Unordered set')],['1',b('有次序抽取','Ordered draw')]])+u.range('idx',b('逐一選取樣本','Inspect a sample'),s.idx,0,show.length-1)+row(rev(u,'group','列出同一組的次序','List orders of this group'),rev(u,'chance','比較有利及總數','Compare favourable and total')));
    }};
  const titles21=[b('計數原理','Counting principles'),b('排列','Permutations'),b('組合','Combinations')],titles22=[b('集合','Sets'),b('概率加法定律','Addition law'),b('概率乘法定律','Multiplication law'),b('以排列及組合求概率','Probability by counting')];
  function practice(id,r,l){
    const a=T.rnd(r,2,5),b0=T.rnd(r,2,5),m=T.rnd(r,2,4),n=a+b0,t=Math.min(m,n),x=T.rnd(r,1,Math.min(a,b0));let p,ans,why;
    if(id===1){const forbidden=l===1?x:0;
      p=l===2?b('兩路線列表各有 '+a+'、'+b0+' 個目的地，當中 '+x+' 個相同。可去多少個不同地方？','Two lists have '+a+' and '+b0+' destinations with '+x+' in common. How many distinct destinations?'):b('先從 '+a+' 款飲品選一款，再從 '+b0+' 款餐點選一款。'+forbidden+' 個配對不能供應。共有多少餐？','Choose one of '+a+' drinks and one of '+b0+' dishes. There are '+forbidden+' unavailable pairs. How many meals?');ans=l===2?a+b0-x:a*b0-forbidden;why=b('兩階段數完整配對；兩個名單的共同項目只計一次。','Count complete pairs for two stages. Count shared entries only once in combined lists.');}
    if(id===2){ans=l===0?perm(n,t):l===1?perm(n,t)-perm(n-1,t-1):t*perm(n-1,t-1);
      const limit=l===0?b('',''):l===1?b('A 不可擔任首位。','A cannot take the first role.'):b('必須包括 A。','A must be appointed.');
      p=b(n+' 人分配至 '+t+' 個不同職位，每人最多一職。'+limit[0]+'求方法數。','Fill '+t+' distinct roles from '+n+' people without repetition. '+limit[1]+' Count the arrangements.');why=b('先處理 A 可用的位置，再排其餘職位。','Account for the allowed positions of A and arrange the remaining people.');}
    if(id===3){ans=l===0?choose(n,t):l===1?choose(n-1,t-1):choose(n,t)-choose(b0,t);
      p=b(a+' 位甲組和 '+b0+' 位乙組同學選 '+t+' 人成隊，'+['不限成員','包括指定的甲組同學','至少一位甲組同學'][l]+'。求隊伍數。','Choose an unordered team of '+t+' from '+a+' in A and '+b0+' in B, '+['unrestricted','including a named member of A','including at least one from A'][l]+'. How many teams?');why=b('身份決定隊伍；「至少一位」可扣除全無甲組的隊伍。','Membership determines a team. For at least one, subtract teams containing none from A.');}
    if(id===4){const A=Array.from({length:a},(_,i)=>i+1),B=Array.from({length:b0},(_,i)=>a-x+1+i);
      ans=l===0?x:l===1?a+b0-x:n-(a+b0-x);
      p=b('全集 {1,…,'+n+'}，A={'+A+'}，B={'+B+'}。求 '+['|A ∩ B|','|A ∪ B|','|(A ∪ B)′|'][l]+'。','In U={1,…,'+n+'}, A={'+A+'}, B={'+B+'}. Find '+['|A ∩ B|','|A ∪ B|','|(A ∪ B)′|'][l]+'.');why=b('依元素身份辨認重疊區，再考慮全集。','Match element IDs in the overlap, then use the stated universe.');}
    if(id===5){const N=n+2,u=a+b0-x;
      p=l===0?b(N+' 個等可能結果。A 有 '+a+' 個，B 有 '+b0+' 個，兩者共有 '+x+' 個。求 P(A ∪ B)。','Among '+N+' equally likely outcomes, A contains '+a+', B contains '+b0+', and both contain '+x+'. Find P(A ∪ B).'):b(N+' 個等可能結果。|A|='+a+'，|B|='+b0+'，|A ∪ B|='+u+'。求'+(l===1?'同時屬兩者':'恰屬其中一個')+'的概率。','Among '+N+' equally likely outcomes, |A|='+a+', |B|='+b0+', |A ∪ B|='+u+'. Find the probability of '+(l===1?'both events':'exactly one event')+'.');
      ans=frac(l===0?u:l===1?x:a+b0-2*x,N);why=b('把交集和只屬一邊的結果分開計。','Separate the overlap from the outcomes unique to one event.');}
    if(id===6){p=b('袋內 '+a+' 紅、'+b0+' 藍，不放回抽兩球。'+['第一球紅，求第二球紅的條件概率。','求恰一紅的概率。','已知兩球同色，求兩球都是紅色的條件概率。'][l],
      'Draw twice without replacement from '+a+' red and '+b0+' blue. '+['Given the first is red, find the chance the second is red.','Find the chance of exactly one red.','Given both are the same colour, find the chance that both are red.'][l]);
      ans=l===0?frac(a-1,n-1):l===1?frac(2*a*b0,n*(n-1)):frac(choose(a,2),choose(a,2)+choose(b0,2));why=b('先縮小至條件指定的樣本，再計有利結果。','Restrict the sample space to the condition before counting favourable outcomes.');}
    if(id===7){p=b('袋內 '+a+' 紅、'+b0+' 藍，隨機不放回抽 '+t+' 球。求'+['全部為紅','恰一紅','至少一紅'][l]+'的概率。','Choose '+t+' counters uniformly without replacement from '+a+' red and '+b0+' blue. Find the probability of '+['all red','exactly one red','at least one red'][l]+'.');
      ans=frac(l===0?choose(a,t):l===1?a*choose(b0,t-1):choose(n,t)-choose(b0,t),choose(n,t));why=b('有利組合和所有組合使用同一種樣本單位。','Use the same sample convention in numerator and denominator.');}
    return {prompt:p,fields:[b('答案','Answer')],answer:[String(ans)],grade:v=>v.length===1&&T.eq(v[0],ans),hint:why,solution:b(why[0]+' 答案 '+ans,why[1]+' Answer '+ans)};
  }
  for(const [ch,titles,paths,boards,base] of [[21,titles21,['21.1-counting','21.2-permutations','21.3-combinations'],[first,arrangements(false),arrangements(true)],0],[22,titles22,['22.1-sets','22.2-addition','22.3-multiplication','22.4-counting-probability'],[setBoards,union,tree,counting],3]]){
    const sections=titles.map((title,i)=>({number:i+1,path:paths[i],title,modules:[boards[i]],practiceText:T.fmt,generate:(r,l)=>practice(base+i+1,r,l)}));
    (root.FormLabs||={}).s5||={};root.FormLabs.s5[ch]={sections,chapterMock:(r=Math.random)=>sections.flatMap((s,i)=>[0,2].map(l=>({source:'upper',info:{section:ch+'.'+(i+1),topic:s.title},q:s.generate(r,l)})))};
  }
  if(typeof module!=='undefined')module.exports={choose,perm,outcomes,drawBranches,practice};
})(globalThis);
