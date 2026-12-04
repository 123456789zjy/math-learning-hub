(function(root){
 'use strict';
 const T=root.S4LineTools,{G,C,b}=T;
 const fmt=v=>String(Number(v.toFixed(4))).replace('-','−');
 const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
 const ln=(x,y,X,Y,c,w=2,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
 const tx=(x,y,t,c=C.ink)=>'<text x="'+x+'" y="'+y+'" fill="'+c+'" text-anchor="middle" font-size="14">'+t+'</text>';
 function handle(k,x,y,c,step=5){return '<g data-lab-point="'+k+'" data-x="'+x+'" data-y="'+y+'" data-step="'+step+'" role="button" tabindex="0" aria-label="'+k+'" style="touch-action:none;cursor:grab"><circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="'+c+'" stroke="white"/></g>';}
 const act=(s,k,v)=>Number.isFinite(Number(v))?{...s,[k]:Number(v)}:s;
 const perimeter={title:b('固定周界與面積','Fixed perimeter and area'),initial:()=>({p:20,f:40,angle:65,shape:'rectangle'}),act:(s,k,v)=>k==='shape'?{...s,shape:v}:act(s,k,v),
  move(s,key,[x,y]){return s.shape==='rectangle'?act(s,'f',clamp(Math.round((x-45)/(6*s.p)*100),5,95)):act(s,'angle',clamp(Math.round(Math.atan2(214-y,x-160)*180/Math.PI),15,165));},
  render(s,u){const rect=s.shape==='rectangle',L=s.p/2*s.f/100,W=s.p/2-L,rad=s.angle*Math.PI/180,side=s.p/4,area=rect?L*W:side*side*Math.sin(rad);
   const j=rect?45:160,dx=rect?12*L:12*side,dy=rect?12*W:12*side*Math.sin(rad),skew=rect?0:12*side*Math.cos(rad);
   const baseY=rect?268:214;
   let svg='<polygon points="'+[[j,baseY],[j+dx,baseY],[j+dx+skew,baseY-dy],[j+skew,baseY-dy]].map(p=>p.join(',')).join(' ')+'" stroke="'+C.teal+'" fill="'+C.teal+'" fill-opacity=".16" stroke-width="2"/>'+handle('vertex',rect?j+dx:j+skew,baseY-dy,C.orange)+tx(j+dx/2,baseY+17,fmt(rect?L:side))+tx(j+skew/2-17,baseY-dy/2,fmt(rect?W:side));
   let pic=u.svg(svg,perimeter.title,450,295,'group');
   if(u.visible('area'))pic+=T.form(u,'area','A ≈ '+fmt(area)+',   Aₘₐₓ = '+fmt(s.p*s.p/16));
   return G.workspace(pic,T.note(u,'保持周界，拖動角點。甚麼時候面積最大？','Drag the corner while keeping the perimeter fixed. When is the area greatest?')+u.select('shape',b('圖形','Shape'),s.shape,[['rectangle',b('長方形','Rectangle')],['rhombus',b('菱形','Rhombus')]])+u.range('p',b('周界','Perimeter'),s.p,8,40,2)+(rect?u.range('f',b('長佔半周界的百分比','Length as % of semiperimeter'),s.f,5,95):u.range('angle',b('內角','Interior angle'),s.angle,15,165))+T.rev(u,'area','面積與最大值','Area and maximum'));
 }};
 function fit(points){
  const x=points.reduce((t,p)=>t+p[0],0)/points.length,y=points.reduce((t,p)=>t+p[1],0)/points.length;
  const xx=points.reduce((t,p)=>t+(x-p[0])**2,0);if(xx===0)return null;
  const m=points.reduce((t,p)=>t+(p[0]-x)*(p[1]-y),0)/xx;
  return [m,y-m*x];
 }
 const fitlab={title:b('數據與最佳擬合直線','Data and best-fit line'),initial:()=>({points:[[1,2],[2,3],[3,3],[4,5]],m:1,c:0}),act,
  move(s,key,[x,y]){const i=Number(key.slice(1)),p=[clamp(Math.round((x-48)/50*2)/2,0,6),clamp(Math.round((220-y)/25*2)/2,0,8)];return {...s,points:s.points.map((v,k)=>k===i?p:v)};},
  render(s,u){let svg=ln(48,222,395,222,C.ink)+ln(48,222,48,12,C.ink);
   for(let i=0;i<=6;i++)svg+=tx(48+i*50,241,i);
   for(let i=2;i<=8;i+=2)svg+=tx(34,224-25*i,i);
   const line=(m,c,col)=>ln(48,220-25*c,348,220-25*(m*6+c),col,2);
   svg+='<defs><clipPath id="fit-box"><rect x="47" y="8" width="344" height="215"/></clipPath></defs><g clip-path="url(#fit-box)">'+line(s.m,s.c,C.orange);
   const best=fit(s.points);if(u.visible('fit')&&best)svg+=line(...best,C.purple);
   s.points.forEach(([x,y],i)=>{const X=48+50*x,Y=220-25*y;if(u.visible('resid'))svg+=ln(X,Y,X,220-25*(s.m*x+s.c),C.muted,1,'3 2');svg+=handle('p'+i,X,Y,C.teal);});svg+='</g>';
   let pic=u.svg(svg,fitlab.title,415,254,'group');
   if(u.visible('fit'))pic+=best?T.form(u,'fit','y ≈ ('+fmt(best[0])+')x + ('+fmt(best[1])+')'):T.note(u,'全部 x 相同，斜率無法唯一確定。','Identical x-values do not determine a unique slope.');
   if(u.visible('resid'))pic+=T.form(u,'resid','Σ e² = '+fmt(s.points.reduce((a,[x,y])=>a+(y-s.m*x-s.c)**2,0)));
   return G.workspace(pic,T.note(u,'拖動數據點，再嘗試調整橙線以減少垂直誤差。','Drag the observations, then adjust the orange line to reduce squared vertical errors.')+u.range('m',b('斜率','Slope'),s.m,-3,3,.25)+u.range('c',b('截距','Intercept'),s.c,-4,8,.25)+T.rev(u,'resid','垂直誤差','Residuals')+T.rev(u,'fit','最佳擬合直線','Best-fit line'));
 }};
 function meeting(s){return s.m===s.b?(s.c===s.d?'same':'parallel'):(s.d-s.c)/(s.m-s.b);}
 const cross={title:b('兩直線的交點','Intersection of two lines'),initial:()=>({m:1,c:1,b:-1,d:3}),act,
  move(s,k,p){return act(s,k,clamp(Math.round((130-p[1])/16*2)/2,-6,6));},
  render(s,u){let svg=ln(15,130,415,130,C.ink)+ln(215,15,215,245,C.ink);
   for(const [m,c,col] of [[s.m,s.c,C.teal],[s.b,s.d,C.purple]])svg+=ln(15,130-16*(c-m*10),415,130-16*(c+m*10),col);
   svg+=handle('c',215,130-s.c*16,C.teal)+handle('d',215,130-s.d*16,C.purple);
   const x=meeting(s);if(u.visible('cross')&&typeof x==='number')svg+='<circle cx="'+(215+20*x)+'" cy="'+(130-16*(s.m*x+s.c))+'" r="5" fill="'+C.orange+'"/>';
   const pic=u.svg(svg,cross.title,430,260,'group')+(u.visible('cross')?(typeof x==='number'?T.form(u,'cross','('+[x,s.m*x+s.c].map(fmt).join(', ')+')'):T.note(u,x==='same'?'兩線重合。':'兩線平行且相異。',x==='same'?'Coincident lines.':'Distinct parallel lines.')):'');
   return G.workspace(pic,T.note(u,'拖動直線在縱軸的截距，再改變斜率。何時會沒有唯一解？','Drag either intercept and change the slopes. When does the pair lack a unique solution?')+['m','c','b','d'].map((k,i)=>u.range(k,[b('第一斜率','First slope'),b('第一截距','First intercept'),b('第二斜率','Second slope'),b('第二截距','Second intercept')][i],s[k],-6,6,.5)).join('')+T.rev(u,'cross','交點','Intersection'));
 }};
 const repayment=(p,i,n)=>i===0?p/n:p*i/(-Math.expm1(-n*Math.log1p(i)));
 function balances(p,i,n){const a=repayment(p,i,n),out=[p];for(let t=0;t<n;t++)out.push(out.at(-1)*(1+i)-a);return out;}
 const loan={title:b('分期還款','Loan repayments'),initial:()=>({p:1200,i:2,n:6,t:2}),act:(s,k,v)=>{const o=act(s,k,v);return {...o,t:Math.min(o.n,o.t)};},
  move(s,k,p){return act(s,'t',clamp(Math.round((p[0]-38)/342*s.n),1,s.n));},
  render(s,u){const i=s.i/100,vs=balances(s.p,i,s.n),A=repayment(s.p,i,s.n),X=t=>38+t/s.n*342,Y=z=>204-z/(s.p*(1+i))*155;
   let svg=ln(28,204,402,204,C.ink);for(let j=0;j<=s.n;j++){const x=X(j);svg+=tx(x,224,String(j));if(j){const before=vs[j-1]*(1+i);svg+=ln(X(j-1),Y(vs[j-1]),x,Y(before),C.teal)+ln(x,Y(before),x,Y(vs[j]),C.orange,2.5);}}
   svg+=handle('t',X(s.t),Y(vs[s.t]),C.purple,342/s.n);
   let pic=u.svg(svg,loan.title,430,245,'group');
   if(u.visible('pay'))pic+=T.form(u,'pay','A ≈ '+fmt(A)+',   B = '+fmt(vs[s.t])+'　 (t = '+s.t+')');
   return G.workspace(pic,T.note(u,'每期先計息，再償還等額款項。移動時間點比較還款前後的欠款。','Each period accrues interest before the equal repayment. Move the time probe to compare balances.')+u.range('p',b('本金','Principal'),s.p,100,5000,100)+u.range('i',b('每期利率 (%)','Periodic interest (%)'),s.i,0,10,.5)+u.range('n',b('期數','Periods'),s.n,1,12)+u.range('t',b('目前期數','Period probe'),s.t,1,s.n)+T.rev(u,'pay','還款額及餘額','Repayment and balance'));
 }};
 function dayAct(s,k,val){
  const n=Number(val);if(!Number.isFinite(n))return s;
  if(k==='low')return {...s,low:clamp(n,0,Math.min(s.open,s.close))};
  if(k==='high')return {...s,high:clamp(n,Math.max(s.open,s.close),30)};
  return {...s,[k]:clamp(n,s.low,s.high)};
 }
 const candle={title:b('解讀陰陽燭','Reading candlesticks'),initial:()=>({open:12,close:18,low:8,high:22}),act:dayAct,
  move(s,k,p){return dayAct(s,k,Math.round((260-p[1])/8));},
  render(s,u){
   const y=v=>260-8*v,up=s.close>s.open,colour=up?C.paper:C.ink;
   let svg=ln(200,y(s.low),200,y(s.high),C.ink)+
    '<rect x="172" y="'+y(Math.max(s.open,s.close))+'" width="56" height="'+Math.max(1,8*Math.abs(s.close-s.open))+'" fill="'+colour+'" stroke="'+C.ink+'" stroke-width="2"/>';
   for(let i=0;i<=30;i+=5)svg+=tx(60,y(i)+4,String(i),C.muted)+ln(76,y(i),100,y(i),C.grid,1);
   for(const [key,x] of [['low',200],['high',200],['open',153],['close',247]]){
    const Y=y(s[key]);if(key==='open'||key==='close')svg+=ln(x,Y,key==='open'?172:228,Y,C.muted,1,'2 2');
    svg+=handle(key,x,Y,key==='open'?C.blue:key==='close'?C.orange:C.teal,8);
   }
   if(u.visible('oh'))svg+=tx(110,y(s.open)-6,u.t('開','Open'))+tx(293,y(s.close)-6,u.t('收','Close'));
   let pic=u.svg(svg,candle.title,420,280,'group');
   if(u.visible('oh'))pic+=T.ev(u,'oh','開收變幅 '+fmt(s.close-s.open)+'，全日波幅 '+fmt(s.high-s.low)+'。','Close minus open: '+fmt(s.close-s.open)+'; high minus low: '+fmt(s.high-s.low)+'.');
   return G.workspace(pic,T.note(u,'拖動開市與收市點，保留最高和最低價。一天內的價格路徑能確定嗎？','Move the opening and closing points while preserving the high and low. Can you reconstruct the unique intraday path?')+['open','close','high','low'].map((k,i)=>u.range(k,[b('開市','Open'),b('收市','Close'),b('最高','High'),b('最低','Low')][i],s[k],k==='high'?Math.max(s.open,s.close):k==='low'?0:s.low,k==='high'?30:k==='low'?Math.min(s.open,s.close):s.high)).join('')+T.rev(u,'oh','開收及全日變幅','Open, close and range'));
 }};
 function practice(sec,r,l){
  const R=(a,b)=>G.integer(r,a,b);let prompt,fields,answer,hint;
  if(sec===2){
   if(l===0){const c=R(1,5),m=R(-3,3),x=R(2,7);prompt=b('一條直線經過 (0, '+c+') 和 ('+x+', '+(c+m*x)+')。求斜率及截距。','A line passes through (0, '+c+') and ('+x+', '+(c+m*x)+'). Find the slope and intercept.');fields=[b('斜率','Slope'),b('截距','Intercept')];answer=[m,c];hint=b('先比較縱向和橫向變化。','Compare the vertical and horizontal changes.');}
   else if(l===1){const x=R(-4,4),y=R(-4,4),a=R(1,3),b0=R(-3,-1);prompt=b('兩直線的方程為 y='+a+'x+('+(y-a*x)+') 及 y='+b0+'x+('+(y-b0*x)+')。求交點。','Find the intersection of y='+a+'x+('+(y-a*x)+') and y='+b0+'x+('+(y-b0*x)+').');fields=['x','y'];answer=[x,y];hint=b('交點的坐標必須同時滿足兩式。','A common point satisfies both equations.');}
   else{const n=R(2,12),P=100*R(5,30),i=R(1,8),A=repayment(P,i/100,n);prompt=b('本金 '+P+' 元，分 '+n+' 期在期末等額償還，每期利率 '+i+'%。求每期還款，四捨五入至仙。','Borrow '+P+' for '+n+' equal end-of-period payments at '+i+'% per period. Find the payment rounded to cents.');fields=['A'];answer=[Math.round(A*100)/100];hint=b('每期先乘利息因子，再扣除還款；最後餘額為零。','First multiply the balance by the interest factor, then subtract the payment; the final balance is zero.');}
  }else{
   const lo=R(5,12),hi=lo+R(4,12),o=R(lo,hi),c=R(lo,hi);
   if(l===0){prompt=b('最高 '+hi+'，最低 '+lo+'。全日波幅是多少？','High '+hi+' and low '+lo+'. Find the daily range.');fields=[b('波幅','Range')];answer=[hi-lo];}
   else if(l===1){prompt=b('開市 '+o+'，收市 '+c+'。求收市減開市及燭身長度。','Open '+o+', close '+c+'. Find close minus open, then the body length.');fields=[b('變化','Change'),b('燭身','Body')];answer=[c-o,Math.abs(c-o)];}
   else{const x=R(0,4),y=R(0,4);prompt=b('開市 '+o+'，收市 '+c+'，上影線長 '+x+'，下影線長 '+y+'。求最高和最低價。','Open '+o+' and close '+c+'. Upper wick '+x+', lower wick '+y+'. Recover the high and low.');fields=[b('最高','High'),b('最低','Low')];answer=[Math.max(o,c)+x,Math.min(o,c)-y];}
   hint=b('燭身端點是開市及收市價，影線末端才是全日極值。','The body ends at open and close; the wick tips give the extremes.');
  }
  return {prompt,fields,answer,hint,solution:b(hint[0]+' '+answer.map(fmt).join(', '),hint[1]+' '+answer.map(fmt).join(', ')),grade:v=>Array.isArray(v)&&v.length===answer.length&&answer.every((a,i)=>T.eq(v[i],a))};
 }
 const ch=root.FormLabs.s6[31];ch.review=true;
 ch.sections[0].title=b('度量、圖形與空間','Measures, shape and space');ch.sections[0].modules.push(perimeter);
 ch.sections.push(...[[2,'31.2-number-algebra',b('數與代數','Number and algebra'),[fitlab,cross,loan]],[3,'31.3-candlesticks',b('數據處理','Data handling'),[candle]]].map(([number,path,title,modules])=>({number,path,title,modules,practiceText:T.fmt,generate:(r,l)=>practice(number,r,l)})));
 ch.chapterMock=(r=Math.random)=>ch.sections.flatMap((s,i)=>[1,2].map(l=>({source:'upper',info:{section:'31.'+(i+1),topic:s.title},q:s.generate(r,l)})));
 if(typeof module!=='undefined'&&module.exports)module.exports={fit,meeting,repayment,balances,dayAct,practice};
})(globalThis);
