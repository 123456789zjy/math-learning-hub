(function(root){
 'use strict';
 const T=root.S4LineTools,{b,G,C}=T;
 const titles=[b('正弦公式','Sine rule'),b('餘弦公式','Cosine rule'),b('解三角形','Solving triangles'),b('海倫公式','Heron’s formula'),b('續三角方程','Trigonometric equations')];
 const paths=['12.2-sine-rule','12.3-cosine-rule','12.4-solving-triangles','12.5-heron','12.6-trig-equations'];
 const deg=x=>x*Math.PI/180,ang=x=>x*180/Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const fmt=x=>String(Number(x.toFixed(3))).replace('-','−'),fixed=x=>Math.round(x*100)/100;
 const act=(s,k,v)=>Number.isFinite(+v)?{...s,[k]:+v}:{...s,[k]:v};
 const line=(x,y,X,Y,c,w=2,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
 const txt=(x,y,t)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" font-size="14">'+t+'</text>';
 function grip(k,x,y,c,step=6){return '<g data-lab-point="'+k+'" data-x="'+x+'" data-y="'+y+'" data-step="'+step+'" tabindex="0" role="button" aria-label="'+k+'" style="touch-action:none;cursor:grab"><circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="5" fill="'+c+'" stroke="white"/></g>';}
 function sss(a,b,c){if(Math.min(a,b,c)<=0||a+b<=c||a+c<=b||b+c<=a)return null;
  const angle=(x,y,z)=>ang(Math.acos(clamp((y*y+z*z-x*x)/(2*y*z),-1,1)));
  const A=angle(a,b,c),B=angle(b,c,a);return {a,b,c,A,B,C:180-A-B};}
 function ssa(a,b,A){const h=b*Math.sin(deg(A)),d=a*a-h*h;if(d< -1e-9)return [];
  const reach=Math.sqrt(Math.abs(d)<1e-9?0:d),mid=b*Math.cos(deg(A));
  return [...new Set([mid-reach,mid+reach])].filter(v=>v>1e-8).map(c=>sss(a,b,c)).filter(Boolean);}
 function heron(a,b,c){if(Math.min(a,b,c)<=0||a+b<c||a+c<b||b+c<a)return null;const s=(a+b+c)/2;return Math.sqrt(Math.max(0,s*(s-a)*(s-b)*(s-c)));}
 const tri=(v,a,b0,c)=>'<polygon points="'+[a,b0,c].map(p=>v.point(p).join(',')).join(' ')+'" fill="'+C.teal+'" fill-opacity=".1" stroke="'+C.teal+'" stroke-width="2"/>';
 function image(u,pts,names,handles={}){
  const x=pts.map(p=>p[0]),y=pts.map(p=>p[1]),l=Math.min(0,...x),r=Math.max(1,...x),h=Math.max(1,...y),v=G.frame(45-l*Math.min(30,330/(r-l)),238,Math.min(30,330/(r-l),185/h));
  let svg=tri(v,...pts);
  pts.forEach((p,i)=>{const [X,Y]=v.point(p);svg+=txt(X+(i===0?-9:8),Y+(i===2?-10:19),names[i]);if(handles[i])svg+=grip(handles[i],X,Y,C.orange);});return {v,svg};
 }
 const sine={title:titles[0],initial:()=>({c:7,x:2,y:4,pair:'a'}),act,
 move(s,k,p){const v=G.frame(80,222,25);const [x,y]=v.world(p);return {...s,x:clamp(Math.round(x*4)/4,-2,11),y:clamp(Math.round(y*4)/4,.5,7)};},
 render(s,u){const v=G.frame(80,222,25),A=[0,0],B=[s.c,0],D=[s.x,s.y],pts=[A,B,D],geo=sss(Math.hypot(s.c-s.x,s.y),Math.hypot(s.x,s.y),s.c),idx='abc'.indexOf(s.pair),other=[(idx+1)%3,(idx+2)%3];
  let svg=tri(v,...pts)+G.line(v,pts[other[0]],pts[other[1]],C.purple,4);
  pts.forEach((p,i)=>svg+=G.label(v,p,'ABC'[i],i===idx?C.purple:C.ink,16,[0,i===2?-14:16]));
  const [X,Y]=v.point(D);svg+=grip('C',X,Y,C.orange);
  if(u.visible('alt'))svg+=G.line(v,D,[s.x,0],C.orange,2,'4 3')+G.line(v,[s.x,0],[Math.min(0,s.x),0],C.muted,1,'3 3');
  let pic=u.svg(svg,sine.title,430,251,'group');
  if(u.visible('rule'))pic+=T.form(u,'rule','a ÷ sin A = b ÷ sin B = c ÷ sin C ≈ '+fmt(geo.a/Math.sin(deg(geo.A))));
  return G.workspace(pic,T.note(u,'移動 C，再選一個角，找出正對它的邊。','Move C, select an angle and locate the side facing it.')+u.select('pair',b('角與對邊','Angle and opposite side'),s.pair,[['a','A ↔ a'],['b','B ↔ b'],['c','C ↔ c']])+u.range('c','AB',s.c,2,10,.5)+u.range('x','x(C)',s.x,-2,11,.25)+u.range('y','y(C)',s.y,.5,7,.25)+T.rev(u,'alt','垂直高度','Altitude')+T.rev(u,'rule','正弦關係','Sine relation'));
 }};
 const ambiguity={title:b('SSA 有多少個三角形？','How many SSA triangles?'),initial:()=>({a:6,b:8,A:30}),act,
 move(s,k,p){const v=G.frame(100,221,14),[x,y]=v.world(p),cx=s.b*Math.cos(deg(s.A)),cy=s.b*Math.sin(deg(s.A));return k==='A'?act(s,k,clamp(Math.round(ang(Math.atan2(y,x))),10,155)):act(s,'a',clamp(Math.round(Math.hypot(x-cx,y-cy)*4)/4,.5,10));},
 render(s,u){const v=G.frame(100,221,14),cx=s.b*Math.cos(deg(s.A)),cy=s.b*Math.sin(deg(s.A)),[X,Y]=v.point([cx,cy]),solutions=ssa(s.a,s.b,s.A);
  let svg=G.line(v,[0,0],[21,0],C.ink)+G.line(v,[0,0],[cx,cy],C.teal)+txt(94,243,'A')+txt(X,Y-10,'C')+
   '<circle cx="'+X+'" cy="'+Y+'" r="'+s.a*14+'" fill="none" stroke="'+C.purple+'" stroke-dasharray="5 3"/>'+grip('A',X,Y,C.teal)+grip('a',X+s.a*14,Y,C.orange);
  if(u.visible('ssa'))solutions.forEach((z,i)=>{svg+=G.line(v,[cx,cy],[z.c,0],C.orange,2)+G.point(v,[z.c,0],C.orange,4)+G.label(v,[z.c,0],'B'+(i+1),C.ink,13,[0,15]);});
  let pic=u.svg(svg,ambiguity.title,440,260,'group');if(u.visible('ssa'))pic+=T.ev(u,'ssa','合資格三角形：'+solutions.length,'Valid triangles: '+solutions.length);
  return G.workspace(pic,T.note(u,'B 必須在由 A 出發的射線上，而且到 C 的距離是 a。移動圓的半徑。','B must lie on the ray from A and be a units from C. Drag the radius of the circle.')+u.range('a','a',s.a,.5,10,.25)+u.range('b','b',s.b,2,9,.5)+u.range('A','A (°)',s.A,10,155)+T.rev(u,'ssa','有效交點','Valid intersections'));
 }};
 const hinge={title:titles[1],initial:()=>({a:3,b:4,C:75}),act,
 move(s,k,p){const [x,y]=G.frame(145,218,22).world(p);return act(s,'C',clamp(Math.round(ang(Math.atan2(y,x))),5,175));},
 render(s,u){const v=G.frame(145,218,22),o=[0,0],p=[s.b,0],q=[s.a*Math.cos(deg(s.C)),s.a*Math.sin(deg(s.C))],c=Math.hypot(q[0]-s.b,q[1]),[X,Y]=v.point(q);
  let svg=tri(v,o,p,q)+grip('C',X,Y,C.orange)+G.label(v,o,'C',C.ink,14,[-10,14])+G.label(v,p,'A',C.ink,14,[5,16])+G.label(v,q,'B',C.ink,14,[0,-12]);
  if(u.visible('projection'))svg+=G.line(v,q,[q[0],0],C.orange,2,'4 2')+G.line(v,o,[q[0],0],C.purple,3);
  let pic=u.svg(svg,hinge.title,425,250,'group');
  if(u.visible('projection'))pic+=T.form(u,'projection','a cos C ≈ '+fmt(q[0]));
  if(u.visible('rule'))pic+=T.form(u,'rule','c² = a² + b² − 2ab cos C,   c ≈ '+fmt(c));
  return G.workspace(pic,T.note(u,'拖動 B 開合兩桿。對邊何時長於直角情形？','Swing B around the hinge. When is the opposite side longer than in the right-angle case?')+u.range('a','a',s.a,1,7,.5)+u.range('b','b',s.b,1,9,.5)+u.range('C','C (°)',s.C,5,175)+T.rev(u,'projection','有向投影','Signed projection')+T.rev(u,'rule','餘弦公式','Cosine rule'));
 }};
 function solveKnown(s){
  const has=k=>s.given.includes(k), sides=['a','b','c'].filter(has),angles=['A','B','C'].filter(has);
  if(sides.some(k=>s[k]<=0)||angles.some(k=>s[k]<=0||s[k]>=180))return {kind:'impossible',values:[]};
  if(angles.length>=2&&((angles.length===2&&angles.reduce((v,k)=>v+s[k],0)>=180)||(angles.length===3&&Math.abs(s.A+s.B+s.C-180)>1e-7)))return {kind:'impossible',values:[]};
  const solutions=[];
  if(sides.length===3){const z=sss(s.a,s.b,s.c);if(z)solutions.push(z);}
  else if(angles.length>=2&&sides.length>=1){
   const z={};for(const k of angles)z[k]=s[k];if(angles.length===2)z[['A','B','C'].find(k=>!has(k))]=180-z[angles[0]]-z[angles[1]];
   const ref=sides[0];for(const k of 'abc')z[k]=s[ref]*Math.sin(deg(z[k.toUpperCase()]))/Math.sin(deg(z[ref.toUpperCase()]));solutions.push(z);
  }else if(angles.length===1&&sides.length===2){
   const K=angles[0],k=K.toLowerCase(),A=s[K];
   if(!has(k)){const [p,q]=sides,z={...s,[k]:Math.sqrt(s[p]**2+s[q]**2-2*s[p]*s[q]*Math.cos(deg(A)))};const triangle=sss(z.a,z.b,z.c);if(triangle)solutions.push(triangle);}
   else{const p=sides.find(t=>t!==k),q=[...'abc'].find(t=>t!==p&&t!==k);
    for(const sol of ssa(s[k],s[p],A)){const z={...s,[q]:sol.c};solutions.push(sss(z.a,z.b,z.c));}}
  }else return {kind:'insufficient',values:[]};
  const values=solutions.filter(z=>z&&s.given.every(k=>Math.abs(z[k]-s[k])<1e-6));
  return {kind:values.length?'solved':'impossible',values};
 }
 const solver={title:titles[2],initial:()=>({a:5,b:5,c:6,A:30,B:60,C:90,given:['a','b','c'],method:'cos'}),act(s,k,v){
  if(k==='given')return {...s,given:s.given.includes(v)?s.given.filter(x=>x!==v):[...s.given,v]};
  return act(s,k,v);},move(s,k,p){return act(s,k,clamp(Math.round((p[0]-40)/25*2)/2,1,12));},render(s,u){const result=solveKnown(s),unknown=[...'abcABC'].filter(k=>!s.given.includes(k));
  let pic=u.math(T.fmt(s.given.map(k=>k+' = '+fmt(s[k])+('ABC'.includes(k)?'°':'')).join('　')||'—'));
  const rods=s.given.filter(k=>'abc'.includes(k));
  if(rods.length){let drawing='';rods.forEach((k,i)=>{const y=22+31*i,x=40+25*s[k];drawing+=txt(16,y+4,k)+line(40,y,x,y,C.teal,4)+grip(k,x,y,C.orange,12.5);});pic+=u.svg(drawing,b('已知邊長','Given side lengths'),370,rods.length*31+15,'group');}
  if(u.visible('solve')){
   if(result.kind==='solved'){for(const z of result.values){const d=image(u,[[0,0],[z.c,0],[z.b*Math.cos(deg(z.A)),z.b*Math.sin(deg(z.A))]],['A','B','C']);pic+=u.svg(d.svg,solver.title,440,267)+T.form(u,'solve',unknown.map(k=>k+' ≈ '+fmt(z[k])+('ABC'.includes(k)?'°':'')).join(', ')||'✓');}}
   else pic+=T.ev(u,'solve',result.kind==='insufficient'?'資料不足以確定唯一形狀及大小。':'條件不相容，無有效三角形。',result.kind==='insufficient'?'Insufficient information to fix shape and size.':'The constraints admit no triangle.');
  }
  let ctl=T.note(u,'選取已知邊角，設定其數值，再選第一步的規則。','Select known sides and angles, set their values, and choose a rule for your first step.');
  ctl+=T.row(...[...'abcABC'].map(k=>u.button('given',k,k,s.given.includes(k))));
  for(const k of s.given)ctl+=u.range(k,k,s[k],1,'abc'.includes(k)?12:175,'abc'.includes(k)?.5:1);
  ctl+=u.select('method',b('建議第一步','Proposed first rule'),s.method,[['cos',titles[1]],['sin',titles[0]],['sum',b('角度和','Angle sum')]])+T.rev(u,'method','核對第一步','Check chosen rule');
  if(u.visible('method')){
   const sides=s.given.filter(k=>'abc'.includes(k)),angs=s.given.filter(k=>'ABC'.includes(k));
   const possible=s.method==='sum'?angs.length===2:s.method==='cos'?sides.length===3||sides.length===2&&angs.some(k=>!sides.includes(k.toLowerCase())):sides.length>=1&&angs.length>=1&&sides.some(k=>angs.includes(k.toUpperCase()))&&(sides.length>=2||angs.length>=2);
   ctl+=T.note(u,possible?'已知資料可套用此規則；還須檢查結果符合所有條件。':'此規則暫時缺少合適的已知量。',possible?'You have the inputs for this rule. Check every given against the result.':'This rule still needs another suitable given.');
  }
  return G.workspace(pic,ctl+T.rev(u,'solve','解及圖形','Solutions and figures'));
 }};
 const heronLab={title:titles[3],initial:()=>({a:5,b:5,c:6}),act,move(s,k,p){return act(s,k,clamp(Math.round((p[0]-42)/23*2)/2,1,12));},
 render(s,u){const lengths=[s.a,s.b,s.c],area=heron(...lengths),semi=lengths.reduce((p,n)=>p+n,0)/2;
  let svg='';['a','b','c'].forEach((k,i)=>{const y=25+28*i,X=42+23*s[k];svg+=txt(21,y+4,k)+line(42,y,X,y,[C.teal,C.purple,C.orange][i],3)+grip(k,X,y,C.ink,11.5);});
  let pic=u.svg(svg,heronLab.title,377,103,'group');
  if(area!==null){const x=(s.b*s.b+s.c*s.c-s.a*s.a)/(2*s.c),y=2*area/s.c;const d=image(u,[[0,0],[s.c,0],[x,y]],['A','B','C']);pic+=u.svg(d.svg+(u.visible('area')?G.line(d.v,[x,0],[x,y],C.orange,2,'3 2'):''),heronLab.title,440,263);}
  else pic+=T.note(u,'最長邊大於其餘兩邊之和，不能閉合。','The longest side exceeds the sum of the others; the rods cannot close.');
  if(u.visible('semi'))pic+=T.form(u,'semi','s = '+fmt(semi)+',   (s−a, s−b, s−c) = ('+lengths.map(x=>fmt(semi-x)).join(', ')+')');
  if(u.visible('area')&&area!==null)pic+=T.form(u,'area','A = √[s(s−a)(s−b)(s−c)] ≈ '+fmt(area))+(area===0?T.note(u,'三桿共線，面積為零。','The rods are collinear; the limiting area is zero.'):'');
  return G.workspace(pic,T.note(u,'拖動三桿長度。三角形何時退化？','Drag the three rod lengths. At what boundary does the triangle collapse?')+['a','b','c'].map(k=>u.range(k,k,s[k],1,12,.5)).join('')+T.rev(u,'semi','半周界及因數','Semiperimeter and factors')+T.rev(u,'area','面積及垂線','Area and altitude'));
 }};
 function anglesFor(fn,x){
  if(fn!=='tan'&&Math.abs(x)>1)return [];
  let out;
  if(fn==='sin'){const q=ang(Math.asin(x));out=[q,180-q];}
  else if(fn==='cos'){const q=ang(Math.acos(x));out=[q,-q];}
  else{const q=ang(Math.atan(x));out=[q,q+180];}
  const normal=out.map(v=>(v%360+360)%360);if(normal.some(x=>Math.abs(x)<1e-9))normal.push(360);
  return [...new Set(normal.map(v=>+v.toFixed(9)))].sort((a,b)=>a-b);
 }
 const inverse={title:b('由三邊反求角','Recover angles from three sides'),initial:()=>({a:3,b:4,c:5}),act,move:heronLab.move,
 render(s,u){const z=sss(s.a,s.b,s.c),xs=[s.a,s.b,s.c];let svg='';
  xs.forEach((v,i)=>{const k='abc'[i],y=19+29*i,x=42+23*v;svg+=txt(24,y+4,k)+line(42,y,x,y,[C.teal,C.purple,C.orange][i],3)+grip(k,x,y,C.ink,11.5);});
  let pic=u.svg(svg,inverse.title,368,98,'group');if(z){const d=image(u,[[0,0],[z.c,0],[z.b*Math.cos(deg(z.A)),z.b*Math.sin(deg(z.A))]],['A','B','C']);pic+=u.svg(d.svg,inverse.title,440,263);
   if(u.visible('recover'))pic+=T.form(u,'recover','cos C = (a² + b² − c²) ÷ (2ab),   C ≈ '+fmt(z.C)+'°');}
  else pic+=T.note(u,'無法圍成非退化三角形，三角形的內角不存在。','The rods do not form a nondegenerate triangle; there is no triangle angle to recover.');
  return G.workspace(pic,T.note(u,'固定 a、b，拖動 c，觀察 C 是否會越過直角。','Keep a and b fixed and drag c. How does the included angle C pass through a right angle?')+['a','b','c'].map(k=>u.range(k,k,s[k],1,12,.5)).join('')+T.rev(u,'recover','計算角 C','Recover angle C'));
 }};
 const trig={title:titles[4],initial:()=>({fn:'sin',u:0,v:.5,theta:35}),act,move(s,k,[x,y]){const t=(ang(Math.atan2(138-y,x-190))+360)%360;return act(s,'theta',Math.round(t));},
 render(s,u){const X=t=>190+90*Math.cos(deg(t)),Y=t=>138-90*Math.sin(deg(t)),t=s.theta,solutions=[...new Set([...anglesFor(s.fn,s.u),...anglesFor(s.fn,s.v)])].sort((a,b)=>a-b);
  let svg=line(65,138,317,138,C.muted)+line(190,12,190,262,C.muted)+'<circle cx="190" cy="138" r="90" stroke="'+C.teal+'" fill="none" stroke-width="2"/>'+line(190,138,X(t),Y(t),C.blue)+grip('theta',X(t),Y(t),C.orange);
  if(u.visible('all'))solutions.forEach(x=>{svg+='<circle cx="'+X(x)+'" cy="'+Y(x)+'" r="5" stroke="'+C.purple+'" fill="white"/>';});
  let pic=u.svg(svg,trig.title,380,270,'group')+u.math(T.fmt(T.expression([1,-(s.u+s.v),s.u*s.v],['u²','u',''])+' = 0,   u = '+s.fn+' θ'));
  if(u.visible('probe')){const undefinedAtPole=s.fn==='tan'&&Math.abs(Math.cos(deg(t)))<1e-9;
   if(undefinedAtPole)pic+=T.note(u,'此角的正切沒有定義。','Tangent is undefined at this angle.');
   else {const val=Math[s.fn](deg(t)),res=(val-s.u)*(val-s.v);pic+=T.form(u,'probe','u ≈ '+fmt(val)+',   (u − ('+fmt(s.u)+'))(u − ('+fmt(s.v)+')) ≈ '+fmt(res));}}
  if(u.visible('roots'))pic+=T.form(u,'roots','u ∈ {'+[...new Set([s.u,s.v])].map(fmt).join(', ')+'}');
  if(u.visible('all'))pic+=T.form(u,'all','θ ∈ {'+solutions.map(t=>fmt(t)+'°').join(', ')+'}');
  return G.workspace(pic,T.note(u,'先選代換，再拖動單位圓上的點。0° 和 360° 均屬本題的閉區間。','Choose a substitution and drag the point on the unit circle. Both endpoints of [0°,360°] are included.')+u.select('fn',b('代換函數','Substitution'),s.fn,['sin','cos','tan'].map(k=>[k,k]))+u.range('u',b('第一個因數的零點','First factor root'),s.u,-2,2,.5)+u.range('v',b('第二個因數的零點','Second factor root'),s.v,-2,2,.5)+u.range('theta','θ (°)',s.theta,0,360)+T.rev(u,'probe','驗證目前角度','Test current angle')+T.rev(u,'roots','代數根','Algebraic roots')+T.rev(u,'all','區間內全部解','All solutions'));
 }};
 function practice(sec,r,l){
  const R=(a,b)=>G.integer(r,a,b),pick=a=>T.pick(r,a);let p,fields,answer,hint,diagram;const degFields=b('角度（度）','Angle (degrees)'),length=b('邊長','Side length');
  if(sec===2){const A=R(25,60),B=R(28,70),a=R(3,14);
   if(l<2){const third=180-A-B;diagram={a,b:a*Math.sin(deg(B))/Math.sin(deg(A)),c:a*Math.sin(deg(third))/Math.sin(deg(A)),A};const target=l===0?B:third;p=b('已知 a='+a+'，A='+A+'°，B='+B+'°。求 '+(l?'c':'b')+'，取兩位小數。','Given a='+a+', A='+A+'°, B='+B+'°, find '+(l?'c':'b')+' to two decimal places.');answer=[fixed(a*Math.sin(deg(target))/Math.sin(deg(A)))];fields=[length];}
   else{const b0=2*R(3,9),d=pick([b0/2-1,b0/2,b0/2+.5,b0]);p=b('已知 A=30°，a='+d+'，b='+b0+'。共有多少個非退化三角形？','Given A=30°, a='+d+' and b='+b0+', how many nondegenerate triangles fit?');answer=[ssa(d,b0,30).length];fields=[b('個數','Count')];}
   hint=b('先對準角與對邊。SSA 中，每個射線上的有效交點代表一個解。','Pair each angle with its opposite side. For SSA count actual intersections on the positive ray.');
  }else if(sec===3){const a=R(2,11),bb=R(2,11),C0=pick([40,60,75,90,120]),c=Math.sqrt(a*a+bb*bb-2*a*bb*Math.cos(deg(C0)));
   if(l<2){diagram=sss(a,bb,c);p=b('a='+a+'，b='+bb+'，夾角 C='+C0+'°。求 '+(l?'c':'c²')+'，取兩位小數。','a='+a+', b='+bb+' and included angle C='+C0+'°. Find '+(l?'c':'c²')+' to two decimal places.');answer=[fixed(l?c:c*c)];fields=[l?'c':'c²'];}
   else{const side=R(Math.abs(a-bb)+1,a+bb-1);diagram=sss(a,bb,side);p=b('a='+a+'，b='+bb+'，c='+side+'。求 C，取兩位小數。','a='+a+', b='+bb+', c='+side+'. Find C to two decimal places.');answer=[fixed(sss(a,bb,side).C)];fields=[degFields];}
   hint=b('夾角 C 正對邊 c；求角時先解出 cos C。','C lies opposite c. Isolate cos C before taking the inverse cosine.');
  }else if(sec===4){const a=R(3,9),bb=R(3,9),c=R(Math.abs(a-bb)+1,a+bb-1),z=sss(a,bb,c);
   if(l===0){const A=R(25,75),B=R(25,75);p=b('A='+A+'°，B='+B+'°。求 C。','A='+A+'°, B='+B+'°. Find C.');answer=[180-A-B];fields=['C'];}
   else{diagram=z;p=b('三邊 a='+a+'、b='+bb+'、c='+c+'。求 '+(l===1?'B':'A 及 C')+'，取兩位小數。','Sides a='+a+', b='+bb+', c='+c+'. Find '+(l===1?'B':'A and C')+' to two decimal places.');answer=(l===1?[z.B]:[z.A,z.C]).map(fixed);fields=l===1?['B']:['A','C'];}
   hint=b('選用只需已知量的規則。三邊已知時可先用餘弦公式。','Choose a rule using available data. For SSS, the cosine rule supplies an angle.');
  }else if(sec===5){const a=R(3,10),bb=R(3,10),c=R(Math.abs(a-bb)+1,a+bb-1),s=(a+bb+c)/2,scale=R(2,4);
   diagram=sss(a,bb,c);p=b('三邊為 '+[a,bb,c].join(', ')+'。'+(l===0?'求半周界。':l===1?'求面積，取兩位小數。':'各邊均乘 '+scale+' 後求新面積，取兩位小數。'),'Sides are '+[a,bb,c].join(', ')+'. '+(l===0?'Find the semiperimeter.':l===1?'Find the area to two decimal places.':'Scale every side by '+scale+' and find the new area to two decimal places.'));
   answer=[l===0?s:fixed(heron(a,bb,c)*(l===2?scale*scale:1))];fields=[l===0?'s':'A'];hint=b('s 為周界的一半。相似圖形的面積比為長度比的平方。','s is half the perimeter. Similar areas scale by the squared length factor.');
  }else{const fn=pick(['sin','cos','tan']),a=pick([-.5,0,.5,1]),v=pick([-1,-.5,0,.5,1,2]),ends=[...new Set([...anglesFor(fn,a),...anglesFor(fn,v)])].sort((a,b)=>a-b);
   const eq=T.expression([1,-(a+v),a*v],['u²','u',''])+' = 0';
   p=b('u='+fn+' θ，'+eq+'，0° ≤ θ ≤ 360°。'+(l===0?'求不同代數根的個數。':l===1?'求角度解的個數。':'求最小和最大角度解，取兩位小數。'),'u='+fn+' θ, '+eq+', 0° ≤ θ ≤ 360°. '+(l===0?'Count the distinct algebraic roots.':l===1?'Count all angle solutions.':'Find the least and greatest solutions to two decimal places.'));
   answer=l===0?[new Set([a,v]).size]:l===1?[ends.length]:[fixed(ends[0]),fixed(ends.at(-1))];fields=l<2?[b('個數','Count')]:[b('最小','Least'),b('最大','Greatest')];hint=b('分別保留合法代數根，再逐一找出閉區間內全部角度；重根只計一次。','Check each admissible algebraic root and enumerate angles in the closed interval, deduplicating repeated roots.');
  }
  const figure=diagram?u=>{const z=diagram,d=image(u,[[0,0],[z.c,0],[z.b*Math.cos(deg(z.A)),z.b*Math.sin(deg(z.A))]],['A','B','C']);return u.svg(d.svg,b('題目三角形','Question triangle'),440,265);}:undefined;
  return {prompt:p,figure,answer,fields,hint,solution:b(hint[0]+' '+answer.map(fmt).join(', '),hint[1]+' '+answer.map(fmt).join(', ')),grade:v=>Array.isArray(v)&&v.length===answer.length&&answer.every((x,i)=>T.eq(v[i],x))};
 }
 const ch=root.FormLabs.s4[12];ch.review=true;const modules=[[sine,ambiguity],[hinge,inverse],[solver],[heronLab],[trig]];
 ch.sections.push(...titles.map((title,i)=>({number:i+2,title,path:paths[i],modules:modules[i],practiceText:T.fmt,generate:(r,l)=>practice(i+2,r,l)})));
 ch.chapterMock=(r=Math.random)=>ch.sections.flatMap((s,i)=>[1,2].map(l=>({source:'upper',info:{section:'12.'+(i+1),topic:s.title},q:s.generate(r,l)})));
 if(typeof module!=='undefined'&&module.exports)module.exports={solveKnown,ssa,sss,heron,anglesFor,practice};
})(globalThis);
