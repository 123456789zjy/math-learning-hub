(function(root){
 'use strict';
 const T=root.S4LineTools,{G,C,b}=T;
 const titles=[b('配方法與頂點','Completing the square'),b('二次函數應用','Optimisation'),b('根與係數','Roots and coefficients'),b('含複根的方程','Quadratics with complex roots'),b('複數運算','Complex arithmetic')];
 const paths=['7.1-complete-square','7.2-optimisation','7.3-roots-coefficients','7.4-complex-roots','7.5-complex-arithmetic'];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),round=x=>Math.round(x*2)/2,fmt=x=>Number(x.toFixed(5)).toString().replace('-','−');
 const act=(s,k,v)=>Number.isFinite(+v)?{...s,[k]:+v}:s;
 const choice=(u,k,name,value,list)=>u.select(k,name,value,list.map(v=>[v,fmt(v)]));
 function line(x,y,X,Y,c,w=2,d=''){return '<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';}
 function txt(x,y,msg){return '<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="14">'+msg+'</text>';}
 function handle(k,x,y,c,step=7){return '<g data-lab-point="'+k+'" data-x="'+x+'" data-y="'+y+'" data-step="'+step+'" role="button" tabindex="0" aria-label="'+k+'" style="touch-action:none;cursor:grab"><circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="'+c+'" stroke="white"/></g>';}
 function squareData(s){const t=s.b/(2*s.a);return {t,h:-t,k:s.c-s.a*t*t};}
 const square={title:titles[0],initial:()=>({a:2,b:-6,c:1,split:25}),act,move:(s,k,p)=>act(s,k,clamp(Math.round((p[0]-40)/3),0,100)),
 render(s,u){const {t,h,k}=squareData(s),w=s.b/s.a,f=s.split/100;
  let svg=line(40,75,340,75,C.muted,10)+line(40,75,40+300*f,75,C.teal,10)+handle('split',40+300*f,75,C.orange,12)+txt(95,117,fmt(w*f)+'x')+txt(272,117,fmt(w*(1-f))+'x');
  if(u.visible('corner'))svg+=txt(190,160,u.t('缺角','Missing corner')+' = ('+fmt(w*f)+')('+fmt(w*(1-f))+') = '+fmt(w*w*f*(1-f)));
  let pic=u.math(T.fmt(T.expression([s.a,s.b,s.c],['x²','x',''])))+u.svg(svg,b('拆分一次項','Split the linear term'),380,184,'group');
  if(u.visible('square'))pic+=T.form(u,'square','y = ('+fmt(s.a)+')(x − ('+fmt(h)+'))² + ('+fmt(k)+')')+T.ev(u,'axis','對稱軸 x = '+fmt(h)+'，'+(s.a>0?'最小值':'最大值')+' '+fmt(k)+'。','Axis x = '+fmt(h)+', '+(s.a>0?'minimum':'maximum')+' '+fmt(k)+'.');
  const msg=f===.5||w===0?b('兩項相同，補角後可得完全平方式。','Equal parts give equal binomial factors after adding the corner.'):b('兩個一次項的係數仍相異。','The split linear coefficients still differ.');
  return G.workspace(pic,T.note(u,'拖動分界，令兩項相同。條長表示分配比例，標籤保留代數正負號。','Drag the split to make both parts equal. Strip lengths show proportions; labels carry the algebraic signs.')+choice(u,'a','a',s.a,[-4,-3,-2,-1,.5,1,2,3,4])+u.range('b','b',s.b,-10,10)+u.range('c','c',s.c,-10,10)+u.range('split',b('分配百分比','Split (%)'),s.split,0,100)+T.rev(u,'corner','補角及分配','Corner and split')+(u.visible('corner')?T.note(u,...msg):'')+T.rev(u,'square','頂點式及極值','Vertex form and extremum'));
 }};
 function optimum({L,cap,integer}){
  const hi=Math.min(cap,L/2),centre=Math.min(L/4,hi);
  let xs=integer?[...new Set([Math.floor(centre),Math.ceil(centre)])].filter(v=>v>0&&v<=cap&&v<L/2):[centre];
  const area=x=>x*(L-2*x),best=Math.max(...xs.map(area));return {best,xs:xs.filter(x=>area(x)===best)};
 }
 const fence={title:titles[1],initial:()=>({L:22,cap:10,integer:0,x:3}),act(s,k,v){let o=act(s,k,v);if(!o)return s;
  const hi=Math.min(o.cap,o.L/2-.25);return {...o,x:o.integer?clamp(Math.round(o.x),1,Math.floor(hi)):clamp(o.x,.25,hi)};},
 move(s,k,p){return this.act(s,'x',Math.round((225-p[1])/12*4)/4);},
 render(s,u){const width=s.L-2*s.x,left=36,y=225-s.x*12,right=left+width*12;
  const svg=line(25,225,445,225,C.muted,5)+line(left,225,left,y,C.teal,3)+line(left,y,right,y,C.teal,3)+line(right,y,right,225,C.teal,3)+txt((left+right)/2,y-10,fmt(width))+txt(right+24,(y+225)/2,fmt(s.x))+handle('x',right,y,C.orange,6);
  let pic=u.svg(svg,b('靠牆的圍欄','Three-sided enclosure against a wall'),470,255,'group')+u.math('A = '+fmt(width)+' × '+fmt(s.x)+' = '+fmt(width*s.x));
  const best=optimum(s);
  if(u.visible('max'))pic+=T.ev(u,'max','最大面積 '+fmt(best.best)+'，深度 '+best.xs.map(fmt).join('、')+'。','Maximum area '+fmt(best.best)+' at depth '+best.xs.map(fmt).join(', ')+'.');
  return G.workspace(pic,T.note(u,'牆形成第四邊。拖動橙點改變深度，再把可用深度收窄。','The wall supplies the fourth side. Drag the depth, then tighten its allowed upper limit.')+
   u.range('L',b('圍欄總長','Fence length'),s.L,8,34)+u.range('cap',b('深度上限','Depth cap'),s.cap,1,16)+u.select('integer',b('可用深度','Allowed depths'),s.integer,[[0,b('連續','Continuous')],[1,b('整數','Whole units')]])+u.range('x',b('深度 x','Depth x'),s.x,s.integer?1:.25,s.integer?Math.floor(Math.min(s.cap,s.L/2-.25)):Math.min(s.cap,s.L/2-.25),s.integer?1:.25)+T.rev(u,'max','核對最大值','Check maximum'));
 }};
 const vieta={title:titles[2],initial:()=>({a:2,r:-1,s:3,t:1,d:0,lock:0}),act(s,k,v){if(k==='r'&&s.lock){const total=s.r+s.s,r=clamp(+v,Math.max(-6,total-6),Math.min(6,total+6));return {...s,r,s:total-r};}if(k==='s'&&s.lock){const o=this.act({...s,r:s.s,s:s.r},'r',v);return {...s,r:o.s,s:o.r};}return act(s,k,v);},
 move(s,k,p){return this.act(s,k,clamp(round((p[0]-211)/26),-6,6));},
 render(s,u){const sum=s.r+s.s,product=s.r*s.s,newS=s.t*sum+2*s.d,newP=s.t**2*product+s.t*s.d*sum+s.d**2;
  let svg=line(32,91,394,91,C.muted)+handle('r',211+26*s.r,78,C.teal,13)+handle('s',211+26*s.s,104,C.orange,13);
  for(let i=-6;i<=6;i++)svg+=line(211+26*i,88,211+26*i,94,C.muted,1)+txt(211+26*i,135,i);
  let pic=u.svg(svg,b('根的位置','Positions of the roots'),430,153,'group')+u.math(T.fmt(T.expression([s.a,-s.a*sum,s.a*product],['x²','x',''])+' = 0'));
  if(u.visible('vieta'))pic+=T.form(u,'vieta','α + β = −b/a = '+fmt(sum)+',   αβ = c/a = '+fmt(product));
  if(u.visible('inverse'))pic+=product===0?T.note(u,'其中一根為零，倒數沒有定義。','One root is zero, so its reciprocal is undefined.'):T.form(u,'inverse',T.expression([product,-sum,1],['x²','x',''])+' = 0');
  if(u.visible('new'))pic+=T.form(u,'new',T.expression([1,-newS,newP],['x²','x',''])+' = 0');
  return G.workspace(pic,T.note(u,'移動兩個根，或固定根的和。再對兩根施以相同變換。','Move the roots, or lock their sum. Then transform both roots with the same rule.')+
   choice(u,'a','a',s.a,[-3,-2,-1,1,2,3])+u.range('r','α',s.r,-6,6,.5)+u.range('s','β',s.s,-6,6,.5)+u.select('lock',b('根的和','Sum of roots'),s.lock,[[0,b('自由','Free')],[1,b('固定','Locked')]])+T.rev(u,'vieta','根與係數','Root relations')+u.range('t',b('新根 tz+d 的 t','t in new root tz+d'),s.t,-3,3)+u.range('d','d',s.d,-4,4)+T.rev(u,'new','新方程','New equation')+T.rev(u,'inverse','兩根取倒數','Reciprocal roots'));
 }};
 function roots(s){const r=-s.k/s.a,d=Math.sqrt(Math.abs(r));return r<0?[[s.h,d],[s.h,-d]]:r===0?[[s.h,0]]:[[s.h-d,0],[s.h+d,0]];}
 const conj={title:titles[3],initial:()=>({h:2,k:3,a:1}),act,move(s,k,[x,y]){return {...s,h:clamp(round((x-110)/15),-4,4),k:clamp(round((130-y)/14),-9,9)};},
 render(s,u){let svg=line(10,130,214,130,C.muted)+line(110,17,110,244,C.muted)+line(241,130,448,130,C.muted)+line(345,17,345,244,C.muted)+txt(202,147,'x')+txt(126,25,'y')+txt(429,147,'Re')+txt(366,25,'Im');
  let path='';for(let i=-7;i<=7;i+=.05){const y=130-14*(s.a*(i-s.h)**2+s.k);path+=(path?'L':'M')+(110+i*15).toFixed(2)+' '+y.toFixed(2);}
  svg+='<defs><clipPath id="parabola-bounds"><rect x="10" y="15" width="205" height="230"/></clipPath></defs><path d="'+path+'" clip-path="url(#parabola-bounds)" stroke="'+C.teal+'" fill="none" stroke-width="2"/>'+handle('vertex',110+15*s.h,130-14*s.k,C.orange);
  const zs=roots(s);
  if(u.visible('roots'))for(const [a,b0] of zs){svg+='<circle cx="'+(345+14*a)+'" cy="'+(130-14*b0)+'" r="4.5" fill="'+C.purple+'"/>';if(b0===0)svg+='<circle cx="'+(110+15*a)+'" cy="130" r="4" fill="'+C.blue+'"/>';}
  let pic=u.svg(svg,b('拋物線和複平面','Parabola and complex plane'),458,260,'group')+u.math(T.fmt('y = ('+fmt(s.a)+')(x − ('+fmt(s.h)+'))² + ('+fmt(s.k)+')'));
  if(u.visible('roots')){const rat=T.div(-s.k,s.a),imag=T.val(rat)<0?'i':'',mag=T.str(rat).replace('-','');pic+=T.form(u,'roots','Δ = '+fmt(-4*s.a*s.k)+',   x = '+(s.k===0?fmt(s.h):fmt(s.h)+' ± √('+mag+')'+imag));}
  return G.workspace(pic,T.note(u,'拖動左圖頂點穿越 x 軸。在右邊的複平面，原有的兩個根會走到哪裏？','Drag the vertex across the x-axis. Where do the two roots move in the complex plane?')+choice(u,'a','a',s.a,[-2,-1,1,2])+u.range('h','h',s.h,-4,4,.5)+u.range('k','k',s.k,-9,9,.5)+T.rev(u,'roots','根及判別式','Roots and discriminant'));
 }};
 function calculate(z,w,op){const [a,b0]=z,[c,d]=w;
  if(op==='add')return [a+c,b0+d];if(op==='subtract')return [a-c,b0-d];if(op==='multiply')return [a*c-b0*d,a*d+b0*c];
  const den=c*c+d*d;return den?[(a*c+b0*d)/den,(b0*c-a*d)/den]:null;}
 const power=n=>[[1,0],[0,1],[-1,0],[0,-1]][n%4];
 const arith={title:titles[4],initial:()=>({a:2,b:1,c:1,d:-2,op:'divide',n:3}),act:(s,k,v)=>k==='op'?{...s,op:v}:act(s,k,v),
 move(s,k,[x,y]){const p=clamp(round((x-205)/22),-4,4),q=clamp(round((143-y)/22),-4,4);return k==='z'?{...s,a:p,b:q}:{...s,c:p,d:q};},
 render(s,u){let svg=line(28,143,392,143,C.muted)+line(205,12,205,267,C.muted)+txt(381,160,'Re')+txt(225,26,'Im');
  for(let i=-4;i<=4;i++)if(i)svg+=txt(205+22*i,160,i)+txt(189,147-22*i,i);
  const z=[s.a,s.b],w=[s.c,s.d],res=s.op==='power'?power(s.n):calculate(z,w,s.op),symbol={add:'+',subtract:'−',multiply:'×',divide:'÷'}[s.op];
  if(s.op!=='power')for(const [k,p,col] of [['z',z,C.teal],['w',w,C.orange]])svg+=line(205,143,205+22*p[0],143-22*p[1],col)+handle(k,205+p[0]*22,143-p[1]*22,col,11)+txt(215+p[0]*22,133-p[1]*22,k);
  else svg+='<circle cx="205" cy="143" r="22" fill="none" stroke="'+C.muted+'"/>'+txt(275,83,'iⁿ');
  if(u.visible('result')&&res&&Math.abs(res[0])<=8&&Math.abs(res[1])<=5.5)svg+=line(205,143,205+22*res[0],143-22*res[1],C.purple,3,'4 2')+'<circle cx="'+(205+22*res[0])+'" cy="'+(143-22*res[1])+'" r="4" fill="'+C.purple+'"/>';
  let pic=u.svg(svg,arith.title,420,275,'group');
  if(u.visible('working')){
   const rule={add:'(a+c) + (b+d)i',subtract:'(a−c) + (b−d)i',multiply:'ac + adi + bci + bdi²',divide:'(z × w̄) ÷ (w × w̄)',power:'i⁴ = 1,   n mod 4 = '+s.n%4}[s.op];pic+=T.form(u,'working',rule);
  }
  if(u.visible('result'))pic+=res?T.form(u,'result',(s.op==='power'?'iⁿ':'z '+symbol+' w')+' ≈ '+fmt(res[0])+' '+(res[1]<0?'−':'+')+' '+fmt(Math.abs(res[1]))+'i'):T.note(u,'除數是零，商沒有定義。','A zero divisor makes the quotient undefined.');
  return G.workspace(pic,T.note(u,'拖動 z 或 w，先預測結果所在象限，再揭示其實部與虛部。','Drag z or w, predict the result quadrant, then reveal the real and imaginary parts.')+
   u.select('op',b('運算','Operation'),s.op,[['add','+'],['subtract','−'],['multiply','×'],['divide','÷'],['power','iⁿ']])+
   (s.op==='power'?u.range('n','n',s.n,0,20):['a','b','c','d'].map((k,i)=>u.range(k,['Re(z)','Im(z)','Re(w)','Im(w)'][i],s[k],-4,4,.5)).join(''))+
   T.rev(u,'working','計算方法','Working')+T.rev(u,'result','結果','Result'));
 }};
 function practice(sec,r,l){
  const R=(a,b)=>G.integer(r,a,b),pick=a=>T.pick(r,a),a=pick([-3,-2,-1,1,2,3]),h=R(-4,4),k=R(-6,6),B=-2*a*h,c=a*h*h+k;
  let p,fields,answer,hint;
  if(sec===1){const eq=T.expression([a,B,c],['x²','x','']);
   if(l===0){p=b('函數 '+eq+' 的對稱軸是 x = 多少？','For '+eq+', locate the axis x = ?');fields=['x'];answer=[h];}
   else if(l===1){p=b('將 '+eq+' 寫成 a(x−h)²+k，求 h 及 k。','Write '+eq+' as a(x−h)²+k. Give h and k.');fields=['h','k'];answer=[h,k];}
   else {p=b('圖像過 (0,'+c+')，頂點 ('+h+','+k+')，並已知 a = '+a+'。求一般式的一次及常數項係數。','The vertex is ('+h+','+k+'), the graph passes through (0,'+c+'), and a='+a+'. Find the linear and constant coefficients.');fields=['b','c'];answer=[B,c];}
   hint=b('先提出二次項係數，再把括號內的一次項係數減半。','Extract the leading coefficient before halving the linear coefficient inside.');
  }else if(sec===2){const L=R(14,32),cap=l===2?R(2,5):L,integer=l===1,sol=optimum({L,cap,integer});
   p=b('靠牆的長方形圍欄有三邊共 '+L+' 米。'+(integer?'深度必須為整數。':l===2?'深度不超過 '+cap+' 米。':'深度可取小數。')+'求最佳深度（若有兩個取較小者）及最大面積。','A three-sided enclosure uses '+L+' m of fencing beside a wall. '+(integer?'Depth must be integral.':l===2?'Depth is at most '+cap+' m.':'Fractional depths are allowed.')+' Find the smaller optimal depth in case of a tie, and the maximum area.');fields=[b('深度','Depth'),b('面積','Area')];answer=[sol.xs[0],sol.best];hint=b('深度取 x 時，沿牆的長是 L−2x。檢查限制與鄰近整數。','At depth x, the width is L−2x. Check the constraint and neighbouring integers.');
  }else if(sec===3){
   const m=R(-5,4),n=R(-3,6),t=pick([-2,-1,1,2]),d=R(-3,4),S=m+n,P=m*n;
   const eq=T.expression([a,-a*S,a*P],['x²','x',''])+' = 0';
   if(l===0){p=b(eq+'。求兩根的和及積。',eq+'. Find the sum and product of the roots.');fields=['α+β','αβ'];answer=[S,P];}
   else if(l===1){p=b(eq+'。求兩根平方和。',eq+'. Find the sum of the squared roots.');fields=['α²+β²'];answer=[S*S-2*P];}
   else{p=b(eq+'。把每個根 z 改成 ('+t+')z+('+d+')，求新首一方程的一次、常數項係數。',eq+'. Map each root z to ('+t+')z+('+d+'). Give the new monic linear and constant coefficients.');fields=['b′','c′'];answer=[-(t*S+2*d),t*t*P+t*d*S+d*d];}
   hint=b('首一方程的一次項係數是根和的相反數，常數項是根積。','A monic quadratic has linear coefficient equal to minus the root sum and constant equal to the product.');
  }else if(sec===4){
   const d=R(1,5),eq=T.expression([a,-2*a*h,a*(h*h+d*d)],['x²','x',''])+' = 0';
   if(l===0){p=b('根為 '+h+'+'+d+'i。其共軛根的實部與虛部是多少？','One root is '+h+'+'+d+'i. Give the real and imaginary parts of its conjugate.');fields=['Re','Im'];answer=[h,-d];}
   else if(l===1){p=b(eq+'。求正虛部根的實部與虛部。',eq+'. Give the real and imaginary parts of the root with positive imaginary part.');fields=['Re','Im'];answer=[h,d];}
   else{p=b('實係數首一方程有根 '+h+'+'+d+'i。求一次及常數項係數。','A monic real quadratic has root '+h+'+'+d+'i. Find its linear and constant coefficients.');fields=['b','c'];answer=[-2*h,h*h+d*d];}
   hint=b('共軛複根的實部相同，虛部互為相反數。','Conjugate roots have the same real part and opposite imaginary parts.');
  }else{
   const w=[R(1,4),R(-4,4)],z=[R(-4,4),R(-4,4)],op=l===0?pick(['add','subtract']):l===1?'multiply':'divide',show=arr=>'('+arr[0]+(arr[1]<0?'−':'+')+Math.abs(arr[1])+'i)',left=op==='divide'?calculate(z,w,'multiply'):z;
   const eq=show(left)+' '+{add:'+',subtract:'−',multiply:'×',divide:'÷'}[op]+' '+show(w);
   p=b('求 '+eq+' 的實部及虛部。','Give the real and imaginary parts of '+eq+'.');fields=['Re','Im'];answer=calculate(left,w,op);hint=b('用 i²=−1 整理同類項；除法先將分子分母同乘共軛數。','Collect real and imaginary terms using i²=−1. For division multiply numerator and denominator by the conjugate.');
  }
  return {prompt:p,fields,answer,hint,solution:b(hint[0]+' '+answer.map(fmt).join(', '),hint[1]+' '+answer.map(fmt).join(', ')),grade:v=>Array.isArray(v)&&v.length===answer.length&&answer.every((a,i)=>T.eq(v[i],a))};
 }
 const cost={title:b('最低生產成本','Minimum production cost'),initial:()=>({n:3,h:6,base:20,cap:9}),act(s,k,v){const o=act(s,k,v);return {...o,n:Math.min(o.n,o.cap)};},move(s,k,[x]){return this.act(s,'n',clamp(Math.round((x-38)/30),0,s.cap));},
 render(s,u){const at=n=>s.base+(n-s.h)**2,Y=z=>220-1.55*z;
  let svg=line(28,220,414,220,C.muted)+line(38,220,38,9,C.muted);for(let i=0;i<=s.cap;i++){const x=38+30*i;svg+=txt(x,244,i)+'<circle cx="'+x+'" cy="'+Y(at(i))+'" r="4" fill="'+C.teal+'"/>';}svg+=handle('n',38+30*s.n,Y(at(s.n)),C.orange,30);
  let pic=u.svg(svg,cost.title,430,256,'group')+u.math('C(x) = (x − '+s.h+')² + '+s.base);
  const min=Math.min(s.h,s.cap);
  if(u.visible('min'))pic+=T.ev(u,'min','最低成本 '+fmt(at(min))+'，產量 '+min+'。','Minimum cost '+fmt(at(min))+' at output '+min+'.');
  return G.workspace(pic,T.note(u,'只可生產整批。移動產量，再把容量降至對稱軸左方。','Only whole batches are feasible. Move the production level, then lower capacity below the axis of symmetry.')+u.range('h',b('理想批數','Unrestricted optimal batches'),s.h,1,10)+u.range('base',b('基本成本','Base cost'),s.base,5,30)+u.range('cap',b('最大批數','Capacity'),s.cap,1,12)+u.range('n',b('產量','Output'),s.n,0,s.cap)+T.rev(u,'min','最低成本','Minimum cost'));
 }};
 const tiles={title:b('將乘積分為實部與虛部','Sort the product terms'),initial:()=>({a:2,b:1,c:-1,d:2,slots:[0,0,0,0]}),act(s,k,v){if(!k.startsWith('tile'))return act(s,k,v);const i=Number(k.slice(4)),slots=[...s.slots];slots[i]=clamp(+v,-1,1);return {...s,slots};},
 move(s,k,[x,y]){return this.act(s,k,y<85?0:x<220?-1:1);},
 render(s,u){const terms=['ac','adi','bci','bdi²'],vals=[s.a*s.c,s.a*s.d,s.b*s.c,-s.b*s.d];
 let svg='<rect x="12" y="94" width="195" height="123" fill="none" stroke="'+C.teal+'"/><rect x="225" y="94" width="195" height="123" fill="none" stroke="'+C.purple+'"/>'+txt(110,117,u.t('實部','Real part'))+txt(322,117,u.t('虛部','Imaginary part'));
 for(let i=0;i<4;i++){const slot=s.slots[i],x=slot===0?54+i*101:(slot===-1?60:270)+(i%2)*75,y=slot===0?58:150+Math.floor(i/2)*35;
 svg+=handle('tile'+i,x,y,C.orange,50)+txt(x,y-9,terms[i]);}
 let pic=u.svg(svg,tiles.title,435,230,'group');const correct=s.slots.filter((v,i)=>v===[-1,1,1,-1][i]).length;
 if(u.visible('check'))pic+=T.ev(u,'check','已放對 '+correct+' / 4 項。i² = −1。','Correctly placed '+correct+' / 4 terms. Remember i² = −1.')+T.form(u,'check','Re = '+fmt(vals[0]+vals[3])+',   Im = '+fmt(vals[1]+vals[2]));
 const slots=[[-1,b('實部','Real')],[0,b('待分','Unsorted')],[1,b('虛部','Imaginary')]];
 return G.workspace(pic,T.note(u,'把四項拖入兩欄。哪兩項含一個 i？哪項含兩個？','Drag the four products into the two columns. Which contain one i and which contains two?')+
 u.math(T.fmt('(a + bi)(c + di)'))+['a','b','c','d'].map(k=>u.range(k,k,s[k],-4,4)).join('')+terms.map((t,i)=>u.select('tile'+i,t,s.slots[i],slots)).join('')+T.rev(u,'check','核對分類','Check grouping'));
 }};

 const modules=[[square,root.FormLabs.s4[4].sections[1].modules[0]],[fence,cost],[vieta],[conj],[arith,tiles]];
 const sections=titles.map((title,i)=>({title,path:paths[i],modules:modules[i],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
 root.FormLabs.s4[7]={sections,chapterMock:(r=Math.random)=>sections.flatMap((s,i)=>[1,2].map(l=>({source:'upper',info:{section:'7.'+(i+1),topic:s.title},q:s.generate(r,l)})))};
 if(typeof module!=='undefined'&&module.exports)module.exports={squareData,optimum,roots,calculate,power,practice};
})(globalThis);
