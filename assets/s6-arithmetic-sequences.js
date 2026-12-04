(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b}=T;
  const paths=['27.1-sequence','27.2-properties','27.3-sum','review'];
  const titles=[b('等差數列','Arithmetic sequences'),b('等差數列的性質','Properties of arithmetic sequences'),b('等差數列的和','Finite arithmetic sums')];
  const term=(s,i)=>s.a+(i-1)*s.d;
  const sum=(s,n)=>n*(s.a+term(s,n))/2;
  const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
  const fmt=n=>String(Number(n.toFixed(3))).replace('-','−');
  const initial=()=>({a:3,d:1,n:7,p:1,q:0,j:4,gap:1,align:0});
  function act(s,key,value){
    let n=Number(value);if(!Number.isFinite(n))return s;
    const out={...s,[key]:n};
    if(out.n>=3){out.gap=clamp(out.gap,1,Math.floor((out.n-1)/2));out.j=clamp(out.j,out.gap+1,out.n-out.gap);}
    return out;
  }
  function view(s,n){
    const ns=Array.from({length:s.n},(_,i)=>i+1);
    const vals=ns.flatMap(i=>n===2?[term(s,i),s.p*term(s,i)+s.q]:[term(s,i)]);
    // Bucketed scales prevent small drags from shifting every mark on every frame.
    const max=Math.max(4,...vals.map(Math.abs)),scale=[4,8,16,32,64,128,256].find(x=>x>=max)||512;
    const dx=404/(s.n-1),dy=(n===3?82:114)/scale;
    return {ns,scale,dy,dx,x:i=>36+(i-1)*dx,y:v=>144-v*dy};
  }
  function board(n){return {title:titles[n-1],initial,act,move(s,key,p){
    const v=view(s,n);
    if(key==='align')return act(s,key,clamp(Math.round((p[0]-32)/296*100),0,100));
    if(key==='j')return act(s,key,clamp(1+Math.round((p[0]-36)/v.dx),s.gap+1,s.n-s.gap));
    const val=Math.round((144-p[1])/v.dy*2)/2;
    if(key==='a')return act(s,key,clamp(val,-8,8));
    return act(s,'d',clamp(val-s.a,-4,4));
  },render(s,u){
    const v=view(s,n),line=(x1,y1,x2,y2,c,w=1,d='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
    const text=(x,y,label,color=C.ink)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="middle" font-size="13">'+label+'</text>';
    function handle(k,x,y,name,color){
      return '<g data-lab-point="'+k+'" data-x="'+x+'" data-y="'+y+'" data-step="'+(k==='align'?14:k==='j'?v.dx:Math.max(v.dy*.5,1))+'" tabindex="0" role="button" aria-label="'+name+'" style="touch-action:none;cursor:grab"><circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="'+color+'" stroke="white"/></g>';
    }
    let svg=line(24,144,458,144,C.ink)+line(24,15,24,267,C.ink);
    for(const y of [-v.scale,-v.scale/2,0,v.scale/2,v.scale])svg+=text(12,v.y(y)+4,fmt(y),C.muted);
    svg+=text(463,137,'n');
    for(const i of v.ns){
      const x=v.x(i),yi=v.y(term(s,i));
      svg+=text(x,273,String(i),C.muted);
      if(n===3)svg+=line(x-3,144,x-3,yi,C.teal,Math.min(13,v.dx/3));
      else svg+='<circle cx="'+x+'" cy="'+yi+'" r="4.5" fill="'+C.teal+'"/>';
      if(n===1&&u.visible('diff')&&i<s.n){svg+=line(x,yi,v.x(i+1),yi,C.muted,1,'3 3')+line(v.x(i+1),yi,v.x(i+1),v.y(term(s,i+1)),C.orange,2);}
      if(n===2&&u.visible('affine')){
        const ty=v.y(s.p*term(s,i)+s.q);svg+='<rect x="'+(x-3.5)+'" y="'+(ty-3.5)+'" width="7" height="7" fill="'+C.purple+'"/>';
      }
      if(n===2&&[s.j-s.gap,s.j,s.j+s.gap].includes(i))svg+='<circle cx="'+x+'" cy="'+yi+'" r="9" fill="none" stroke="'+C.orange+'" stroke-width="2"/>';
      if(n===3){
        const m=s.n+1-i, t=s.align/100, copyX=36+(i-1)*v.dx+(m-i)*v.dx*t, y=term(s,i);
        const baseline=235-91*t;
        svg+=line(copyX+4,baseline,copyX+4,baseline-y*v.dy,C.purple,Math.min(7,v.dx/4));
      }
    }
    if(n===1)svg+=handle('a',v.x(1),v.y(s.a),'a',C.blue)+handle('d',v.x(2),v.y(term(s,2)),'d',C.orange);
    if(n===2)svg+=handle('j',v.x(s.j),v.y(term(s,s.j)),'j',C.orange);
    if(n===3)svg+=line(32,298,328,298,C.muted,2)+handle('align',32+296*s.align/100,298,u.t('配對','Pair rows'),C.purple)+text(390,302,fmt(s.align)+'%');
    let pic=u.svg(svg,titles[n-1],480,n===3?320:284,'group');
    const controls=[T.note(u,...[
      b('拖動首項或第二項。相距三個位置的兩項相差多少？','Drag the first or second term. How much do terms three positions apart differ?'),
      b('移動橙色中點，再改變指標間距。比較兩旁的項。','Move the orange middle index, then change its index spacing. Compare the two neighbours.'),
      b('將紫色複本反向對齊，使首項配末項。兩行合共有幾組？','Drag the purple copy into reverse alignment. How many pairs do the two rows make?')
    ][n-1]),u.range('a',b('首項 a','First term a'),s.a,-8,8,.5),u.range('d',b('公差 d','Common difference d'),s.d,-4,4,.5),u.range('n',b('顯示項數','Terms displayed'),s.n,n===2?3:2,12)];
    if(n===1){
      controls.push(T.rev(u,'diff','公差階梯','Difference steps'),T.rev(u,'rule','通項','General term'));
      if(u.visible('rule'))pic+=T.form(u,'rule','Tₙ = a + (n − 1)d,   T'+String(s.n).replace(/\d/g,d=>'₀₁₂₃₄₅₆₇₈₉'[d])+' = '+fmt(term(s,s.n)));
    }
    if(n===2){
      controls.push(u.range('gap',b('等距指標的間距','Equal index spacing'),s.gap,1,Math.floor((s.n-1)/2)),u.range('p',b('倍率 p','Multiplier p'),s.p,-3,3),u.range('q',b('平移 q','Shift q'),s.q,-5,5),T.rev(u,'mean','中項關係','Middle-term relation'),T.rev(u,'affine','變換後的數列','Transformed sequence'));
      if(u.visible('mean'))pic+=T.form(u,'mean','2 × ('+fmt(term(s,s.j))+') = ('+fmt(term(s,s.j-s.gap))+') + ('+fmt(term(s,s.j+s.gap))+')');
      if(u.visible('affine'))pic+=T.form(u,'affine','Uₙ = pTₙ + q,   Uₙ₊₁ − Uₙ = '+fmt(s.p*s.d));
    }
    if(n===3){
      controls.push(u.range('align',b('反向對齊','Reverse alignment'),s.align,0,100),T.rev(u,'pair','配對和','Pair sum'),T.rev(u,'sum','總和','Sum'));
      if(u.visible('pair'))pic+=T.form(u,'pair','T₁ + Tₙ = '+fmt(s.a+term(s,s.n)));
      if(u.visible('sum'))pic+=T.form(u,'sum','2Sₙ = n(a + Tₙ),   Sₙ = '+fmt(sum(s,s.n)));
    }
    return G.workspace(pic,controls.join(''));
  }};}
  function practice(section,r,level){
    const R=(a,b)=>G.integer(r,a,b),s={a:R(-7,9),d:R(-6,6)/2},n=R(4,11),j=R(2,n-1),k=R(1,Math.min(j-1,n-j)),p=T.pick(r,[-3,-2,2,3]),q=R(-4,5);
    let prompt,fields,answer,hint;
    if(section===1){
      if(level===0){prompt=b('首兩項為 '+s.a+'、'+term(s,2)+'。求下一項。','The first two terms are '+s.a+' and '+term(s,2)+'. Find the next term.');fields=['T₃'];answer=[term(s,3)];}
      else if(level===1){prompt=b('第 '+j+' 項為 '+term(s,j)+'，第 '+n+' 項為 '+term(s,n)+'。求首項及公差。','Terms '+j+' and '+n+' are '+term(s,j)+' and '+term(s,n)+'. Find the first term and common difference.');fields=['a','d'];answer=[s.a,s.d];}
      else {const d=s.d||1,target=s.a+(n-1)*d;prompt=b('首項 '+s.a+'，公差 '+d+'。數值 '+target+' 是第幾項？','Starting at '+s.a+' with difference '+d+', which term has value '+target+'?');fields=['n'];answer=[n];}
      hint=b('從第 j 項到第 n 項要走 n−j 步。','From index j to n there are n−j steps.');
    }else if(section===2){
      if(level===0){prompt=b('等距的三項中，兩端為 '+term(s,j-k)+'、'+term(s,j+k)+'。求中項。','The outside values of three equally spaced terms are '+term(s,j-k)+' and '+term(s,j+k)+'. Find the middle.');fields=[b('中項','Middle')];answer=[term(s,j)];}
      else if(level===1){prompt=b('Tₙ 的公差是 '+s.d+'。Uₙ = ('+p+')Tₙ + ('+q+')，求新公差。','Tₙ has common difference '+s.d+'. For Uₙ = ('+p+')Tₙ + ('+q+'), find the new common difference.');fields=['d′'];answer=[p*s.d];}
      else{prompt=b('Uₙ = ('+p+')Tₙ + ('+q+')。U 的首項是 '+(p*s.a+q)+'，公差是 '+(p*s.d)+'。還原 T 的首項及公差。','Uₙ = ('+p+')Tₙ + ('+q+'). U starts at '+(p*s.a+q)+' and has step '+(p*s.d)+'. Recover the first term and step of T.');fields=['a','d'];answer=[s.a,s.d];}
      hint=b('比較相鄰差；常數平移不改變差。','Compare adjacent differences; a constant shift preserves them.');
    }else{
      if(level===0){prompt=b('首項 '+s.a+'，末項 '+term(s,n)+'，共有 '+n+' 項。求總和。','The first and last of '+n+' terms are '+s.a+' and '+term(s,n)+'. Find their sum.');fields=['S'];answer=[sum(s,n)];}
      else if(level===1){prompt=b('首項 '+s.a+'，公差 '+s.d+'。求第 '+j+' 至 '+n+' 項之和（包括兩端）。','First term '+s.a+', common difference '+s.d+'. Sum the terms from index '+j+' through '+n+' inclusive.');fields=['S'];answer=[sum(s,n)-sum(s,j-1)];}
      else{prompt=b('首 '+(n-1)+' 項和 '+sum(s,n-1)+'，首 '+n+' 項和 '+sum(s,n)+'，首項 '+s.a+'。求末項和公差。','The first '+(n-1)+' terms sum to '+sum(s,n-1)+' and the first '+n+' sum to '+sum(s,n)+'. The first term is '+s.a+'. Find the last term and difference.');fields=[b('末項','Last'), 'd'];answer=[term(s,n),s.d];}
      hint=b('分清單一項與累計和。首尾配對時，每對有相同的和。','Distinguish a term from its cumulative sum. Opposite-end pairs have equal sums.');
    }
    return {prompt,fields,answer,hint,solution:b(hint[0]+' '+answer.map(fmt).join(', '),hint[1]+' '+answer.map(fmt).join(', ')),grade:v=>Array.isArray(v)&&v.length===answer.length&&answer.every((a,i)=>T.eq(v[i],a))};
  }
  const sections=titles.map((title,i)=>({title,path:paths[i],modules:[board(i+1)],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s6||={};root.FormLabs.s6[27]={sections,chapterMock:(r=Math.random)=>sections.flatMap((s,i)=>[1,2].map(l=>({source:'upper',info:{section:'27.'+(i+1),topic:s.title},q:s.generate(r,l)})))};
  if(typeof module!=='undefined'&&module.exports)module.exports={initial,act,term,sum,practice};
})(globalThis);
