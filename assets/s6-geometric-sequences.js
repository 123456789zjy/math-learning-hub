(function(root){
 'use strict';
 const T=root.S4LineTools,{b,G,C}=T;
 const titles=[b('等比數列','Geometric sequences'),b('等比數列的性質','Properties of geometric sequences'),b('等比數列的和','Finite geometric sums'),b('無限等比數列的和','Infinite geometric series')];
 const paths=['28.1-ratio','28.2-properties','28.3-finite-sum','28.4-infinite-sum'];
 const ratios=[-2,-1.5,-1,-.75,-.5,-.25,.25,.5,.75,1,1.5,2];
 const starts=[-8,-6,-4,-3,-2,-1,1,2,3,4,6,8];
 const term=(s,n)=>s.a*s.r**(n-1);
 function sum(s,n){if(s.r===1)return s.a*n;return s.a*(1-s.r**n)/(1-s.r);}
 const limit=s=>Math.abs(s.r)<1?s.a/(1-s.r):null;
 const fmt=n=>Number.isInteger(n)?String(n).replace('-','−'):Number(n.toPrecision(6)).toString().replace('-','−');
 const nearest=(values,x)=>values.reduce((a,b)=>Math.abs(a-x)<=Math.abs(b-x)?a:b);
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const initial=()=>({a:4,r:.5,n:5,i:3,h:1,k:1,align:0,guess:0});
 function act(s,key,v){
  const n=Number(v);if(!Number.isFinite(n))return s;
  if(key==='r'&&!ratios.includes(n)||key==='a'&&!starts.includes(n))return s;
  const out={...s,[key]:n};out.i=clamp(out.i,1,out.n);return out;
 }
 function view(s,mode){
  const items=Array.from({length:s.n},(_,i)=>mode===4?sum(s,i+1):term(s,i+1));
  const largest=Math.max(1,Math.abs(s.a),...items.map(Math.abs),mode===2?Math.max(Math.abs(term(s,2)),Math.abs(s.guess)):0);
  const scale=2**Math.ceil(Math.log2(largest));
  return {items,scale,dy:95/scale,x:i=>34+(i-1)*390/Math.max(1,s.n-1),y:v=>132-v*95/scale};
 }
 function board(mode){return {title:titles[mode-1],initial:()=>({...initial(),n:mode===2?3:5}),act,move(s,key,p){
  const v=view(s,mode);
  if(key==='i')return act(s,'i',clamp(Math.round((p[0]-34)/390*(s.n-1))+1,1,s.n));
  if(key==='align')return act(s,'align',clamp(Math.round((p[0]-36)/300*100),0,100));
  if(key==='r')return act(s,'r',nearest(ratios,(132-p[1])/v.dy/s.a));
  if(key==='middle')return act(s,'guess',Math.round((132-p[1])/v.dy*4)/4);
  return act(s,'a',nearest(starts,(132-p[1])/v.dy));
 },render(s,u){
  const v=view(s,mode);
  const ln=(x,y,X,Y,c,w=1,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
  const tx=(x,y,t,c=C.ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="13" fill="'+c+'">'+t+'</text>';
  function handle(k,x,y,name,c,step=6){return '<g data-lab-point="'+k+'" data-x="'+x+'" data-y="'+y+'" data-step="'+step+'" role="button" tabindex="0" aria-label="'+name+'" style="touch-action:none;cursor:grab"><circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="5.5" fill="'+c+'" stroke="white"/></g>';}
  let svg=ln(28,132,447,132,C.ink)+ln(28,19,28,245,C.ink)+tx(455,130,'n');
  for(const t of [-v.scale,0,v.scale])svg+=tx(16,v.y(t)+4,fmt(t),C.muted);
  for(let i=1;i<=s.n;i++){
   const x=v.x(i),y=v.y(v.items[i-1]);svg+=tx(x,255,i);
   if(mode===2&&i===2&&!u.visible('middle'))continue;
   if(mode===4){svg+=i%2?'<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+C.teal+'"/>':'<rect x="'+(x-4)+'" y="'+(y-4)+'" width="8" height="8" fill="'+C.purple+'"/>';}
   else svg+=ln(x,132,x,y,C.teal,Math.min(13,100/s.n))+'<circle cx="'+x+'" cy="'+y+'" r="3" fill="'+C.teal+'"/>';
  }
  let pic='', ctl='';
  const choose=(key,label,val,list)=>u.select(key,label,val,list.map(n=>[n,fmt(n)]));
  ctl+=choose('a',b('首項 a','First term a'),s.a,starts)+choose('r',b('公比 R','Common ratio R'),s.r,ratios);
  if(mode!==2)ctl+=u.range('n',b('項數 n','Number of terms n'),s.n,3,mode===4?24:10);
  if(mode===1){
   svg+=handle('a',v.x(1),v.y(s.a),'a',C.blue,Math.max(6,v.dy))+handle('r',v.x(2),v.y(term(s,2)),'R',C.orange,Math.max(6,v.dy*Math.abs(s.a)*.5));
   ctl=T.note(u,'拖動首兩項，觀察各項的正負及大小。負公比一定令數值愈來愈小嗎？','Drag the first two terms. Does a negative ratio always make the magnitudes decrease?')+ctl+T.rev(u,'rule','項與倍率','Term and ratio');
   if(u.visible('rule'))pic+=T.form(u,'rule','Tₙ = aRⁿ⁻¹,   Tₙ = '+fmt(term(s,s.n)));
  }
  if(mode===2){
   const a=s.a,c=term(s,3),m=Math.abs(term(s,2)),valid=Math.abs(s.guess*s.guess-a*c)<1e-8;
   svg+=handle('middle',v.x(2),v.y(s.guess),'?',C.orange,Math.max(5,v.dy*.5));
   ctl=T.note(u,'只看第一項和第三項。拖動橙點填上中項，有幾種可能？','Look at the first and third terms. Drag the missing middle term. How many choices work?')+ctl+
     u.range('guess',b('中項預測','Predicted middle'),s.guess,-Math.max(16,m),Math.max(16,m),.25)+T.rev(u,'middle','驗證中項','Check middle')+
     choose('h',b('變換倍率 h','Multiplier h'),s.h,[-3,-2,-1,1,2,3])+choose('k',b('冪 k','Power k'),s.k,[0,1,2,3])+T.rev(u,'power','檢查新公比','Check transformed ratio');
   if(u.visible('middle'))pic+=T.ev(u,'middle',(valid?'成立。':'未符合。')+' 中項可為 ±'+fmt(m)+'；中項平方須等於兩端乘積。',(valid?'It works.':'Try again.')+' Both '+fmt(m)+' and '+fmt(-m)+' square to the product of the outside terms.');
   if(u.visible('power'))pic+=T.form(u,'power','U₁ = '+fmt(s.h*s.a**s.k)+',   U₂ = '+fmt(s.h*term(s,2)**s.k)+',   R′ = '+fmt(s.r**s.k));
  }
  if(mode===3){
   // Match like powers across the two row copies without changing any signed term.
   const dx=360/(s.n+1);
   const power=i=>i===0?'a':i===1?'aR':'aR'+String(i).replace(/\d/g,d=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
   svg=tx(20,72,'S')+tx(20,139,'RS');
   for(let i=0;i<s.n;i++){
    const x=53+i*dx,y=53+(i+s.align/100)*dx;
    svg+=tx(x,72,power(i),C.teal)+tx(y,139,power(i+1),C.purple);
    if(s.align===100&&i>0)svg+=ln(x,80,x,121,C.muted,1,'3 3');
   }
   svg+=ln(36,199,336,199,C.muted,2)+handle('align',36+3*s.align,199,u.t('對齊','Align'),C.purple,15)+tx(387,203,fmt(s.align)+'%');
   ctl=T.note(u,'紫行的每項是上行乘 R。拖動紫行，找出相減時可消去的項。','Each purple term is multiplied by R. Slide the row until matching powers cancel on subtraction.')+ctl+
    u.range('align',b('對齊等次項','Align equal powers'),s.align,0,100)+T.rev(u,'sum','總和','Sum');
   if(u.visible('sum'))pic+=T.form(u,'sum',s.r===1?'R = 1,   Sₙ = na = '+fmt(sum(s,s.n)):'(1 − R)Sₙ = a − aRⁿ,   Sₙ = '+fmt(sum(s,s.n)));
  }
  if(mode===4){
   svg+=handle('i',v.x(s.i),v.y(sum(s,s.i)),'S',C.orange,390/(s.n-1));
   ctl=T.note(u,'圓點和方點分別是奇數及偶數項的累計和。拖動探針，兩組會聚向同一個數嗎？','Circles and squares show odd and even partial sums. Move the probe. Do both approach the same number?')+ctl+u.range('i',b('累計至第幾項？','Partial-sum index'),s.i,1,s.n)+T.rev(u,'limit','極限及誤差','Limit and error');
   const L=limit(s);
   if(u.visible('limit')){
    if(L!==null){
     if(Math.abs(L)<=1.18*v.scale)svg+=ln(28,v.y(L),438,v.y(L),C.orange,1.6,'4 3');
     pic+=T.form(u,'limit','S∞ = '+fmt(L)+',   |S∞ − Sₙ| ≈ '+fmt(Math.abs(L-sum(s,s.i))).replace(/^$/,'0'))+T.note(u,'此處 n = '+s.i+'。','Here n = '+s.i+'.');
    }else pic+=T.ev(u,'limit','此公比的絕對值至少為 1，累計和沒有有限極限。','Here |R| ≥ 1; the partial sums have no finite limit.');
   }
  }
  return G.workspace(u.svg(svg,titles[mode-1],470,mode===3?235:270,'group')+pic,ctl);
 }};}
 function practice(section,r,level){
  const R=(a,b)=>G.integer(r,a,b),pick=a=>T.pick(r,a),s={a:pick([-8,-4,-2,2,4,8]),r:pick([-2,-1,-.5,.5,1,2])},n=R(3,6);
  let prompt,fields,answer,hint;
  if(section===1){
   const start=term(s,1),next=term(s,2),end=term(s,n);
   if(level===0){prompt=b('首兩項 '+start+'、'+next+'。求公比。','The first two terms are '+start+' and '+next+'. Find R.');fields=['R'];answer=[s.r];}
   else if(level===1){prompt=b('首項 '+start+'，公比 '+s.r+'，求第 '+n+' 項。','First term '+start+', ratio '+s.r+'. Find term '+n+'.');fields=['T'];answer=[end];}
   else{prompt=b('第 '+n+' 項是 '+end+'，第 '+(n+1)+' 項是 '+term(s,n+1)+'。還原首項及公比。','Terms '+n+' and '+(n+1)+' are '+end+' and '+term(s,n+1)+'. Recover the first term and ratio.');fields=['a','R'];answer=[s.a,s.r];}
   hint=b('相鄰後項除以前項為公比；第 n 項經過 n−1 次相乘。','Divide the later term by the previous one. Reaching index n takes n−1 multiplications.');
  }else if(section===2){
   if(level<2){const mid=Math.abs(term(s,2));prompt=b('首三項為 '+s.a+'、B、'+term(s,3)+'。'+(level?'求 B 的兩個可能值，由小至大。':'求 B 的正值。'),'The first three terms are '+s.a+', B, '+term(s,3)+'. '+(level?'Give both possible middle values, smaller first.':'Give the positive possible middle value.'));answer=level?[-mid,mid]:[mid];fields=level?['B₁','B₂']:['B'];}
   else{const k=pick([0,2,3]),h=pick([-2,2,3]);prompt=b('原公比 '+s.r+'，將每項取 '+k+' 次方後再乘 '+h+'。求新公比。','The original ratio is '+s.r+'. Raise each term to power '+k+' then multiply by '+h+'. Find the new ratio.');fields=['R′'];answer=[s.r**k];}
   hint=b('相鄰的倍率相等；留意平方根有兩種符號。','Compare consecutive ratios and consider both signs for a square root.');
  }else if(section===3){
   const from=level===2?2:1,to=level===0?3:n;prompt=b('首項 '+s.a+'、公比 '+s.r+'，求第 '+from+' 至第 '+to+' 項的和。','First term '+s.a+', ratio '+s.r+'. Sum terms '+from+' through '+to+' inclusive.');fields=['S'];answer=[sum(s,to)-sum(s,from-1)];
   hint=b('先確認求和的首末項。R = 1 時，每項相同。','Identify the first and last terms included. With R = 1 all terms coincide.');
  }else{
   if(level===0){prompt=b('首項 '+s.a+'、公比 '+s.r+'。若無限和存在填 1，否則填 0。','First term '+s.a+', ratio '+s.r+'. Enter 1 if a finite sum to infinity exists, otherwise 0.');fields=[b('收斂？','Convergent?')];answer=[+(Math.abs(s.r)<1)];}
   else{s.r=pick([-.5,.5]);s.a=pick([-12,-6,6,12]);const L=limit(s);
    if(level===1){prompt=b('首項 '+s.a+'、公比 '+s.r+'。求無限和。','First term '+s.a+', ratio '+s.r+'. Find the sum to infinity.');fields=['S∞'];answer=[L];}
    else{prompt=b('無限和 '+L+'，首項 '+s.a+'。求公比和首 '+n+' 項後餘下各項之和。','The sum to infinity is '+L+' and the first term is '+s.a+'. Find R and the signed sum remaining after '+n+' terms.');fields=['R',b('餘和','Remaining sum')];answer=[s.r,L-sum(s,n)];}
   }
   hint=b('有限無限和要求 |R| < 1。餘和由下一項開始，可為負數。','Convergence requires |R| < 1. The tail starts at the next term and can be negative.');
  }
  return {prompt,fields,answer,hint,solution:b(hint[0]+' '+answer.map(fmt).join(', '),hint[1]+' '+answer.map(fmt).join(', ')),grade:v=>Array.isArray(v)&&v.length===answer.length&&answer.every((a,i)=>T.eq(v[i],a))};
 }
 const sections=titles.map((title,i)=>({title,path:paths[i],modules:[board(i+1)],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
 (root.FormLabs||={}).s6||={};root.FormLabs.s6[28]={sections,chapterMock:(r=Math.random)=>sections.flatMap((s,i)=>[1,2].map(l=>({source:'upper',info:{section:'28.'+(i+1),topic:s.title},q:s.generate(r,l)})))};
 if(typeof module!=='undefined'&&module.exports)module.exports={initial,act,term,sum,limit,practice,ratios};
})(globalThis);
