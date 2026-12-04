(function(root){
 'use strict';
 const T=root.S4LineTools,{b,G,C}=T,{describe,weighted}=root.S3DataMeasures;
 const fmt=x=>Number(x.toFixed(4)).toString().replace('-','−'),clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
 const act=(s,k,v)=>({...s,[k]:v!==''&&Number.isFinite(+v)?+v:v});
 const ln=(x,y,X,Y,c,w=2,d='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke="'+c+'" stroke-width="'+w+'" stroke-dasharray="'+d+'"/>';
 const tx=(x,y,t,c=C.ink)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+c+'" font-size="13">'+t+'</text>';
 function grip(k,x,y,c,step=8){return '<g data-lab-point="'+k+'" data-x="'+x+'" data-y="'+y+'" data-step="'+step+'" tabindex="0" role="button" aria-label="'+k+'" style="touch-action:none;cursor:grab"><circle cx="'+x+'" cy="'+y+'" r="13" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="5.5" fill="'+c+'" stroke="white"/></g>';}
 function stats(xs){const m=describe(xs),n=xs.length,lower=describe(m.ordered.slice(0,Math.floor(n/2))).median,upper=describe(m.ordered.slice(Math.ceil(n/2))).median;
  const variance=xs.reduce((v,x)=>v+(x-m.mean)**2,0)/n;
  return {...m,summary:[m.ordered[0],lower,m.median,upper,m.ordered.at(-1)],range:m.ordered.at(-1)-m.ordered[0],iqr:upper-lower,variance,sd:Math.sqrt(variance)};}
 function dots(xs,base,X,col,prefix){const counts=new Map();return xs.map((v,i)=>{const n=counts.get(v)||0;counts.set(v,n+1);const x=X(v),y=base-n*10;
   return prefix?grip(prefix+i,x,y,col):'<circle cx="'+x+'" cy="'+y+'" r="4.5" fill="'+col+'"/>';}).join('');}
 function axis(X,lo,hi,step,y){let svg=ln(X(lo),y,X(hi),y,C.muted,1.3);for(let k=lo;k<=hi;k+=step)svg+=ln(X(k),y,X(k),y+4,C.muted,1)+tx(X(k),y+17,k);return svg;}
 const X=x=>40+18*x;
 const start=()=>({xs:[1,2,3,4,5,6,7,8,9],guess:[1,3,5,7,9],locked:1});
 function dataAct(s,k,v){
  if(k==='add'&&s.xs.length<12)return {...s,xs:[...s.xs,5]};
  if(k==='remove'&&s.xs.length>4)return {...s,xs:s.xs.slice(0,-1)};
  if(k.startsWith('p')){const j=Number(k.slice(1)),xs=[...s.xs];xs[j]=clamp(Math.round(+v),0,20);if(s.locked&&s.paired&&j<2)xs[1-j]=20-xs[j];return {...s,xs};}
  if(k.startsWith('g')){const guess=[...s.guess];guess[Number(k.slice(1))]=clamp(Math.round(+v*2)/2,0,20);return {...s,guess};}
  return act(s,k,v);
 }
 const qnames=['min','Q₁','Q₂','Q₃','max'];
 function box(v,y,c){const [lo,q1,mid,q3,hi]=v.map(X);return ln(lo,y,hi,y,c)+ln(lo,y-7,lo,y+7,c)+ln(hi,y-7,hi,y+7,c)+'<rect x="'+Math.min(q1,q3)+'" y="'+(y-10)+'" width="'+Math.abs(q3-q1)+'" height="20" fill="white" stroke="'+c+'" stroke-width="2"/>'+ln(mid,y-10,mid,y+10,c);}
 function dataBoard(n){const titles=[b('同一中心，不同離差','Same centre, different spread'),b('移動離群值','Move an outlying value'),b('建構框線圖','Construct a box plot'),b('從偏差到標準差','From deviations to standard deviation')];
  return {title:titles[n-1],initial:()=>n===1?{...start(),xs:[8,12,10,10],paired:true}:start(),act:dataAct,
  move:(s,k,p)=>dataAct(s,k,(p[0]-40)/18),render(s,u){const m=stats(s.xs);
   let svg=axis(X,0,20,2,206)+dots(s.xs,99,X,C.teal,'p'),pic='',ctl='';
   if(n===1){svg+=dots([10,10,10,10],167,X,C.purple);ctl+=T.note(u,'上下兩組均有四個觀測值。拖動第一對數據，哪一組較集中？','Both rows contain four observations. Drag the first pair. Which group is more consistent?')+u.select('locked',b('移動方式','Movement'),s.locked,[[1,b('首兩點對稱移動','Move first pair symmetrically')],[0,b('自由移動','Free movement')]])+T.rev(u,'centre','平均值及離差','Mean and spread');
    if(u.visible('centre'))pic+=T.ev(u,'centre','上組平均 '+fmt(m.mean)+'，標準差 '+fmt(m.sd)+'；下組平均 10，標準差 0。','Upper mean '+fmt(m.mean)+', SD '+fmt(m.sd)+'; lower mean 10, SD 0.');
   }else if(n===2){ctl+=T.note(u,'把最大點向右拖，再移動中間的一點。哪些指標對兩種變動敏感？','Move the largest observation to the right, then move an interior point. Which summaries change?')+T.rev(u,'range','最大最小值','Extremes')+T.rev(u,'quartiles','四分位數','Quartiles');
    if(u.visible('range')){svg+=ln(X(m.summary[0]),145,X(m.summary[4]),145,C.orange,3);pic+=T.form(u,'range','R = '+fmt(m.range));}
    if(u.visible('quartiles')){svg+=ln(X(m.summary[1]),169,X(m.summary[3]),169,C.purple,4);pic+=T.form(u,'quartiles','Q₁ = '+fmt(m.summary[1])+',   Q₃ = '+fmt(m.summary[3])+',   IQR = '+fmt(m.iqr));}
   }else if(n===3){svg+=box(s.guess,134,C.orange);s.guess.forEach((x,i)=>svg+=grip('g'+i,X(x),137+(i%2)*13,C.orange,9));
    ctl+=T.note(u,'拖動橙色五個記號，畫出你預測的框線圖。若有相同值，可用下方欄位個別調整。','Move the five orange marks to predict the box plot. Use the fields below when marks coincide.')+qnames.map((k,i)=>u.range('g'+i,k,s.guess[i],0,20,.5)).join('')+T.rev(u,'box','核對五數概括','Check five numbers');
    if(u.visible('box')){svg+=box(m.summary,179,C.purple);pic+=T.form(u,'box',m.summary.map(fmt).join('　'));}
   }else{const sumSq=m.variance*m.n;ctl+=T.note(u,'拖動一個數，留意其他數與新平均數的距離。','Drag one score and trace the distances of the other scores from the new mean.')+T.rev(u,'dev','有向偏差','Signed deviations')+T.rev(u,'var','平方偏差和與方差','Squared deviations and variance')+T.rev(u,'sd','標準差','Standard deviation');
    if(u.visible('dev')){s.xs.forEach((x,i)=>svg+=ln(X(m.mean),115+i*6,X(x),115+i*6,x<m.mean?C.orange:C.purple,2));pic+=T.form(u,'dev','μ = '+fmt(m.mean)+',   Σ(x−μ) = 0');}
    if(u.visible('var'))pic+=T.form(u,'var','Σ(x−μ)² = '+fmt(sumSq)+',   σ² = '+fmt(sumSq)+' ÷ '+m.n+' ≈ '+fmt(m.variance));
    if(u.visible('sd'))pic+=T.form(u,'sd','σ ≈ '+fmt(m.sd));
   }
   if(n!==1)ctl+=T.row(u.button('add',b('新增數據','Add value')),u.button('remove',b('移除末項','Remove last')));
   ctl+='<details><summary>'+u.t('精確修改數據','Edit exact values')+'</summary>'+s.xs.map((x,i)=>u.range('p'+i,String(i+1),x,0,20)).join('')+'</details>';
   return G.workspace(u.svg(svg,titles[n-1],440,240,'group')+pic,ctl);
  }};}
 const freq={title:b('分組數據與頻數','Grouped data and frequencies'),initial:()=>({fs:[2,4,3,1],grouped:1}),act(s,k,v){if(k[0]==='f'){const fs=[...s.fs];fs[+k.slice(1)]=clamp(+v,0,12);return {...s,fs};}return act(s,k,v);},move(s,k,p){return this.act(s,k,Math.round((196-p[1])/13));},
 render(s,u){const marks=[3,8,13,18],m=weighted(marks,s.fs);let svg=ln(30,196,423,196,C.muted);
  s.fs.forEach((f,i)=>{const x=70+i*93,y=196-13*f;svg+='<rect x="'+(x-26)+'" y="'+y+'" width="52" height="'+(196-y)+'" fill="'+C.teal+'" fill-opacity=".4"/>'+grip('f'+i,x,y,C.orange,13)+tx(x,220,s.grouped?(1+i*5)+'–'+(5+i*5):marks[i]);});
  let pic=u.svg(svg,freq.title,445,237,'group');
  if(u.visible('stats')){if(!m.weight)pic+=T.note(u,'所有頻數為零，平均及標準差沒有定義。','No observations; mean and standard deviation are undefined.');else{const variance=s.fs.reduce((a,f,i)=>a+f*(marks[i]-m.mean)**2,0)/m.weight,ids=s.fs.map((x,i)=>x?i:-1).filter(i=>i>=0),range=s.grouped?5*(ids.at(-1)-ids[0]+1):5*(ids.at(-1)-ids[0]);
   pic+=T.ev(u,'stats',(s.grouped?'以組中點估計':'精確數值')+' μ ≈ '+fmt(m.mean)+'，σ ≈ '+fmt(Math.sqrt(variance))+'。分佈域 '+range+'。',(s.grouped?'Class-mark estimates':'Exact value table')+' μ ≈ '+fmt(m.mean)+', σ ≈ '+fmt(Math.sqrt(variance))+'. Range '+range+'.');}}
  return G.workspace(pic,T.note(u,'拖動柱頂改變頻數。組別模式的分佈域採用首末非空組的組界。','Drag bar tops to change frequency. In grouped mode use the boundaries of the first and last occupied classes for the grouped range.')+u.select('grouped',b('分類方式','Grouping'),s.grouped,[[1,b('整數組距','Integer class intervals')],[0,b('個別數值','Exact values')]])+s.fs.map((f,i)=>u.range('f'+i,'f'+(i+1),f,0,12)).join('')+T.rev(u,'stats','核對統計量','Check measures'));
 }};
 const zlab={title:b('比較標準分','Compare standard scores'),initial:()=>({x:72,y:78,m:60,n:75,a:6,b:3}),act,move(s,k,p){return act(s,k,clamp(Math.round((p[0]-30)/3.7),0,100));},
 render(s,u){const X=x=>30+3.7*x;let svg=axis(X,0,100,20,200);for(const [j,k,m,sig] of [[76,'x',s.m,s.a],[145,'y',s.n,s.b]])svg+=ln(X(m-sig),j,X(m+sig),j,C.teal,3)+ln(X(m),j-12,X(m),j+12,C.muted)+grip(k,X(s[k]),j,C.orange,3.7)+tx(18,j+3,k==='x'?'A':'B');
  let pic=u.svg(svg,zlab.title,430,229,'group');
  if(u.visible('z'))for(const [id,v,m,sd] of [['A',s.x,s.m,s.a],['B',s.y,s.n,s.b]])pic+=sd?T.form(u,'z',id+'　z = ('+v+' − '+m+') ÷ '+sd+' ≈ '+fmt((v-m)/sd)):T.ev(u,'z',id+'：標準差為零，標準分沒有定義。',id+': standard deviation is zero; z is undefined.');
  return G.workspace(pic,T.note(u,'橫線從 μ−σ 至 μ+σ，中間直線是平均。移動兩人的原始分，比較相對位置。','Each strip spans μ−σ to μ+σ about its mean. Move the raw marks and compare relative standing.')+
   [['x','A x',100],['m','A μ',90],['a','A σ',10],['y','B x',100],['n','B μ',90],['b','B σ',10]].map(([k,label,max])=>u.range(k,label,s[k],k==='m'||k==='n'?10:0,max)).join('')+T.rev(u,'z','比較標準分','Compare z-scores'));
 }};
 const cdf=[.0015,.025,.16,.5,.84,.975,.9985];
 const normal={title:b('正態分佈','Normal distribution'),initial:()=>({m:50,s:8,l:-1,r:1}),act(s,k,v){const o=act(s,k,v);if(k==='l')o.l=Math.min(o.l,o.r);if(k==='r')o.r=Math.max(o.r,o.l);return o;},move(s,k,p){return this.act(s,k,clamp(Math.round(((p[0]-28)/3.85-s.m)/s.s),-3,3));},
 render(s,u){const X=x=>28+3.85*x,Y=x=>210-1350*Math.exp(-.5*((x-s.m)/s.s)**2)/(s.s*Math.sqrt(2*Math.PI));
  const curve=(lo,hi)=>Array.from({length:121},(_,i)=>{const x=lo+(hi-lo)*i/120;return (i?'L':'M')+X(x).toFixed(2)+' '+Y(x).toFixed(2);}).join(' ');
  const a=s.m+s.l*s.s,B=s.m+s.r*s.s;
  const svg=axis(X,0,100,20,210)+'<path d="'+curve(a,B)+' L'+X(B)+' 210 L'+X(a)+' 210Z" fill="'+C.teal+'" fill-opacity=".22"/><path d="'+curve(0,100)+'" stroke="'+C.teal+'" fill="none" stroke-width="2"/>'+grip('l',X(a),210,C.orange)+grip('r',X(B),210,C.purple);
  let pic=u.svg(svg,normal.title,445,242,'group');
  if(u.visible('coverage'))pic+=T.ev(u,'coverage','按 68–95–99.7 法則估算，陰影約佔 '+fmt(100*(cdf[s.r+3]-cdf[s.l+3]))+'%。','Using the 68–95–99.7 rule, the shaded interval contains approximately '+fmt(100*(cdf[s.r+3]-cdf[s.l+3]))+'%.');
  return G.workspace(pic,T.note(u,'固定標準差單位的界限，改變平均或標準差。曲線和陰影如何變化？','Keep the standardized limits fixed and vary the mean or spread. What changes about the curve and shaded area?')+u.range('m','μ',s.m,35,65)+u.range('s','σ',s.s,3,10)+u.range('l',b('左界（標準差單位）','Lower limit (SD units)'),s.l,-3,s.r)+u.range('r',b('右界（標準差單位）','Upper limit (SD units)'),s.r,s.l,3)+T.rev(u,'coverage','估算比例','Estimate coverage'));
 }};
 const transform={title:b('同時變換每個數據','Transform every observation'),initial:()=>({a:1,b:0,out:7}),act,move(s,k,p){return act(s,k,k==='out'?clamp(Math.round((p[0]-218)/10),0,9):clamp(Math.round((p[0]-218)/10),-5,5));},
 render(s,u){const raw=[1,2,3,5,s.out],values=raw.map(x=>s.a*x+s.b),lo=Math.min(-5,...values),hi=Math.max(10,...values),scale=360/(hi-lo),X=v=>36+(v-lo)*scale,m=stats(raw),dest=stats(values);
  // The two rows share one scale. Pointer movements use its current inverse.
  let svg=axis(X,lo,hi,Math.max(1,Math.ceil((hi-lo)/8)),213)+dots(raw,79,X,C.teal)+grip('out',X(s.out),79,C.orange)+dots(values,155,X,C.purple);
  raw.forEach((x,i)=>{svg+=ln(X(x),88,X(values[i]),145,C.muted,1,'2 3');});
  let pic=u.svg(svg,transform.title,430,243,'group');
  const keys=[['centre','mean','平均','Mean'],['spread','range','分佈域','Range'],['iqr','iqr','四分位數間距','IQR'],['sd','sd','標準差','SD'],['var','variance','方差','Variance']];
  for(const [k,prop,z,e] of keys)if(u.visible(k))pic+=T.ev(u,k,z+'：'+fmt(m[prop])+' → '+fmt(dest[prop]),e+': '+fmt(m[prop])+' → '+fmt(dest[prop]));
  return G.workspace(pic,T.note(u,'下排是 ax+b。逐一拖動一個原數據或改變全部數據的倍率。','The lower row is ax+b. Drag one original value, or change the multiplier for the entire row.')+u.range('a','a',s.a,-3,3,.5)+u.range('b','b',s.b,-5,5)+u.range('out',b('最後一個原數據','Last original value'),s.out,0,9)+keys.map(([k,p,z,e])=>T.rev(u,k,z,e)).join(''));
 }};
 transform.move=(s,k,p)=>{const vs=[1,2,3,5,s.out].map(x=>s.a*x+s.b),lo=Math.min(-5,...vs),hi=Math.max(10,...vs);return act(s,'out',clamp(Math.round((p[0]-36)*(hi-lo)/360+lo),0,9));};
 const population=Array.from({length:100},(_,i)=>({id:i,group:i<30?'A':'B',yes:i<30?i%5!==0:i%5===0}));
 function draw(size,method,frame,rand){
  const pool=population.filter(x=>frame==='all'||x.group===frame),n=Math.min(size,pool.length);
  function shuffle(xs){const a=[...xs];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  if(method==='system'){const gap=pool.length/n,start=rand()*gap;return Array.from({length:n},(_,i)=>pool[Math.floor(start+i*gap)]);}
  if(method==='strata'&&frame==='all'){const A=Math.round(n*.3);return [...shuffle(pool.slice(0,30)).slice(0,A),...shuffle(pool.slice(30)).slice(0,n-A)];}
  return shuffle(pool).slice(0,n);
 }
 const sample={title:b('抽樣框與樣本','Sampling frames and samples'),initial:()=>({n:10,method:'random',frame:'all',ids:[],last:null}),act(s,k,v){
  if(k==='draw'){const ids=draw(s.n,s.method,s.frame,Math.random).map(x=>x.id);return {...s,ids,last:s.ids.length?100*s.ids.filter(i=>population[i].yes).length/s.ids.length:null};}
  return {...act(s,k,v),ids:[],last:null};},render(s,u){let svg='';const ids=new Set(s.ids);
  for(const p of population){const x=20+(p.id%20)*18,y=34+Math.floor(p.id/20)*28,active=s.frame==='all'||s.frame===p.group;
   svg+='<rect x="'+x+'" y="'+y+'" width="13" height="16" rx="2" stroke="'+(ids.has(p.id)?C.orange:C.muted)+'" stroke-width="'+(ids.has(p.id)?3:1)+'" fill="'+(active?(p.group==='A'?C.teal:C.blue):C.paper)+'" fill-opacity="'+(active?.4:1)+'"/>';if(ids.has(p.id))svg+=tx(x+6,y+12,p.yes?'✓':'·');}
  let pic=u.svg(svg,sample.title,404,190,'group');
  if(s.ids.length)pic+=T.ev(u,'sample','本次樣本 '+s.ids.length+' 人，贊成率 '+fmt(s.ids.filter(i=>population[i].yes).length/s.ids.length*100)+'%'+(s.last!==null?'；上次 '+fmt(s.last)+'%。':'。'),'Sample size '+s.ids.length+', support '+fmt(s.ids.filter(i=>population[i].yes).length/s.ids.length*100)+'%'+(s.last!==null?'; previous draw '+fmt(s.last)+'%.':'.'));
  if(u.visible('population'))pic+=T.ev(u,'population','全校 100 人，其中 38 人贊成。','The whole school contains 100 people, of whom 38 support the proposal.');
  return G.workspace(pic,T.note(u,'用相同方法抽兩次，再改抽樣框。目標始終是全校 100 人。','Draw twice by the same rule, then change who can be sampled. The target is always the whole school of 100.')+
   u.select('method',b('抽樣方法','Sampling rule'),s.method,[['random',b('簡單隨機','Simple random')],['strata',b('按組別比例','Proportional strata')],['system',b('隨機起點系統抽樣','Systematic with random start')]])+u.select('frame',b('抽樣框','Sampling frame'),s.frame,[['all',b('全校','Whole school')],['A',b('只邀請 A 組','Only invite A')],['B',b('只邀請 B 組','Only invite B')]])+u.range('n',b('要求樣本數','Requested sample size'),s.n,5,100,5)+u.button('draw',b('抽取樣本','Draw sample'))+T.rev(u,'population','全校比率','Population rate'));
 }};
 const survey={title:b('修改問卷','Revise a questionnaire'),initial:()=>({word:'lead',bands:'overlap'}),act,render(s,u){
  const w=s.word==='lead',o=s.bands==='overlap',missing=s.bands==='gap';
  let pic=T.note(u,w?'你是否同意我們應該採用這個極好的新時間表？':'你是否支持採用新時間表？',w?'Do you agree we should adopt this excellent new timetable?':'Do you support adopting the new timetable?')+
   T.note(u,'上周用了多少整小時溫習？','How many whole hours did you spend studying last week?')+u.math(o?'0–2　2–4　5+':missing?'0–2　4–6　7+':'0–2　3–5　6+');
  if(u.visible('feedback'))pic+=T.ev(u,'feedback',(w?'「極好」暗示偏好的答案。':'措辭中立。')+(o?'2 小時屬於兩個組別。':missing?'沒有組別接納 3 小時。':'每個非負整數只屬於一組。'),(w?'“Excellent” suggests a preferred answer. ':'The wording is neutral. ')+(o?'Two hours falls in two classes.':missing?'No class covers three hours.':'Every nonnegative whole number has one class.'));
  return G.workspace(pic,u.select('word',b('第一題措辭','First item wording'),s.word,[['lead',b('版本 A','Version A')],['neutral',b('版本 B','Version B')]])+u.select('bands',b('第二題選項','Response groups'),s.bands,[['overlap','I'],['gap','II'],['valid','III']])+T.rev(u,'feedback','評估問卷','Evaluate questionnaire'));
 }};
 const bars={title:b('改動縱軸','Change the vertical scale'),initial:()=>({a:80,b:84,baseline:0}),act(s,k,v){const o=act(s,k,v);o.baseline=Math.min(o.baseline,o.a-1,o.b-1);return o;},
 move(s,k,p){return this.act(s,'baseline',clamp(Math.round((p[0]-38)/3.8),0,Math.min(s.a,s.b)-1));},
 render(s,u){const upper=Math.max(s.a,s.b)+4,base=s.baseline,Y=x=>196-(x-base)*146/(upper-base);
  let svg=ln(45,196,385,196,C.ink)+ln(45,196,45,29,C.ink)+tx(25,200,base)+tx(23,54,upper);
  for(const [i,x] of [s.a,s.b].entries()){const px=115+i*140;svg+='<rect x="'+px+'" y="'+Y(x)+'" width="55" height="'+(196-Y(x))+'" fill="'+(i?C.purple:C.teal)+'"/>'+tx(px+28,Y(x)-7,x)+tx(px+27,217,i?'B':'A');}
  if(base>0)svg+=ln(39,187,51,182,C.ink)+ln(39,193,51,188,C.ink);
  svg+=ln(38,246,420,246,C.muted)+grip('baseline',38+3.8*base,246,C.orange);
  let pic=u.svg(svg,bars.title,440,265,'group');if(u.visible('compare'))pic+=T.ev(u,'compare','實際百分變化 '+fmt(100*(s.b-s.a)/s.a)+'%；柱高比 '+fmt((s.b-base)/(s.a-base))+'。','Actual percentage change '+fmt(100*(s.b-s.a)/s.a)+'%; displayed height ratio '+fmt((s.b-base)/(s.a-base))+'.');
  return G.workspace(pic,T.note(u,'保留兩個數值，只移動縱軸起點。圖上的視覺差異是甚麼？','Leave both actual readings fixed and move the baseline. What changes in the visual comparison?')+u.range('a','A',s.a,10,100)+u.range('b','B',s.b,10,100)+u.range('baseline',b('縱軸起點','Axis baseline'),base,0,Math.min(s.a,s.b)-1)+T.rev(u,'compare','實際與顯示比率','Compare actual and displayed change'));
 }};
 const groups={title:b('百分率與分母','Percentages and denominators'),initial:()=>({n:10,m:50,a:80,b:40}),act,
 render(s,u){let pic=u.math('A　'+s.n+' × '+s.a+'%　　 B　'+s.m+' × '+s.b+'%');
  if(u.visible('overall'))pic+=T.form(u,'overall','('+fmt(s.n*s.a/100)+' + '+fmt(s.m*s.b/100)+') ÷ ('+s.n+' + '+s.m+') ≈ '+fmt((s.n*s.a+s.m*s.b)/(s.n+s.m))+'%');
  return G.workspace(pic,T.note(u,'保持各組百分率，改變人數，觀察整體比率。','Keep subgroup percentages fixed and change the group sizes to inspect the overall percentage.')+u.range('n',b('A 組人數','Group A size'),s.n,10,100,10)+u.range('m',b('B 組人數','Group B size'),s.m,10,100,10)+u.range('a','A (%)',s.a,0,100,10)+u.range('b','B (%)',s.b,0,100,10)+T.rev(u,'overall','合計人數及比率','Combined counts and rate'));
 }};
 function exercise(ch,sec,r,l){
  const R=(a,b)=>G.integer(r,a,b),pick=a=>T.pick(r,a),round=x=>Math.round(x*100)/100;
  const data=Array.from({length:R(5,9)},()=>R(1,14)),m=stats(data),source=data.join(', ');let p,answer,fields,hint,custom;
  if(ch===18&&sec===1){
   const centre=R(3,15),gap=R(1,3);
   if(l===2){p=b('以四個整數建構平均 '+centre+'、分佈域大於 '+gap+' 的數據。','Enter four integers with mean '+centre+' and range greater than '+gap+'.');fields=['x₁','x₂','x₃','x₄'];answer=[centre-gap,centre,centre,centre+gap];custom=v=>{if(!Array.isArray(v)||v.length!==4||v.some(x=>String(x).trim()===''||!Number.isSafeInteger(Number(x))))return false;const z=stats(v.map(Number));return z.mean===centre&&z.range>gap;};}
   else{p=b('四個分數 '+[centre-gap,centre,centre,centre+gap].join(', ')+'。'+(l?'把兩個極端值分別再減、加 2，求新平均及新分佈域。':'求平均及分佈域。'),'Scores '+[centre-gap,centre,centre,centre+gap].join(', ')+'. '+(l?'Subtract 2 from the minimum and add 2 to the maximum. Give the new mean and range.':'Give the mean and range.'));fields=['μ','R'];answer=[centre,2*gap+(l?4:0)];}
   hint=b('維持總和可保持平均，同時拉開分數。','Keep the total fixed while moving observations apart.');
  }else if(ch===18&&sec<=3){
   const changed=[...data,Math.max(...data)+R(1,6)],z=l===2?stats(changed):m,values=l===2?changed:data;
   p=b('數據 '+values.join(', ')+'。'+(sec===2?(l?'求 Q₁、Q₃ 及四分位數間距。':'求分佈域。'):(l?'求框線圖的五個標記，由小至大。':'求框線圖的中位數和兩端。')),
    'Data '+values.join(', ')+'. '+(sec===2?(l?'Find Q₁, Q₃ and IQR.':'Find the range.'):(l?'Give the five box-plot marks in order.':'Find the median, minimum and maximum.')));
   if(sec===2){answer=l?[z.summary[1],z.summary[3],z.iqr]:[z.range];fields=l?['Q₁','Q₃','IQR']:['R'];}
   else{answer=l?z.summary:[z.median,z.summary[0],z.summary[4]];fields=l?qnames:['Q₂','min','max'];}
   hint=b('先排序。項數為奇數時，把中位數取出，再分別求上下兩半的中位數。','Sort the data. For odd size exclude the central observation before taking the medians of the two halves.');
  }else if(ch===18){
   p=b('數據 '+source+'。'+(l===0?'求所有有向偏差之和。':l===1?'求總體方差，取兩位小數。':'每個值出現兩次，求總體標準差，取兩位小數。'),'Data '+source+'. '+(l===0?'Find the sum of signed deviations from the mean.':l===1?'Find the population variance to two decimal places.':'Repeat each observation twice. Find the population SD to two decimal places.'));
   answer=[l===0?0:round(l===1?m.variance:m.sd)];fields=[['Σ(x−μ)','σ²','σ'][l]];hint=b('標準差是平方偏差平均數的平方根；等比例複製數據不改變它。','Population SD is the square root of the mean squared deviation. Replicating every observation equally preserves it.');
  }else if(ch===19&&sec===1){
   const mu=R(45,72),sd=R(2,9),z=pick([-2,-1,.5,1,2]),x=mu+sd*z;
   if(l<2){p=b('平均 '+mu+'，標準差 '+sd+'。'+(l?'標準分 '+z+'，求原分。':'原分 '+x+'，求標準分。'),'Mean '+mu+', SD '+sd+'. '+(l?'Standard score '+z+': find the raw mark.':'Raw mark '+x+': find the standard score.'));fields=[l?'x':'z'];answer=[l?x:z];}
   else{const a=R(-3,1),b0=R(a+1,3);p=b('正態模型 μ='+mu+'、σ='+sd+'。按 68–95–99.7 法則，求 '+(mu+a*sd)+' 至 '+(mu+b0*sd)+' 的約數百分率。','For a normal model with μ='+mu+' and σ='+sd+', use the 68–95–99.7 rule to estimate the percentage from '+(mu+a*sd)+' to '+(mu+b0*sd)+'.');fields=['%'];answer=[round(100*(cdf[b0+3]-cdf[a+3]))];}
   hint=b('先把各界限表示成距平均數多少個標準差。','Write each value as a signed number of standard deviations from the mean.');
  }else if(ch===19){
   const a=pick([-3,-2,0,2,3]),k=R(-5,6),z=stats(data.map(x=>a*x+k));
   p=b('原數據 '+source+'，每項變為 ('+a+')x+('+k+')。求'+(l===0?'新分佈域。':l===1?'新四分位數間距。':'新方差及標準差，取兩位小數。'),
    'Transform each observation '+source+' by ('+a+')x+('+k+'). Find '+(l===0?'the new range.':l===1?'the new IQR.':'the new population variance and SD to two decimal places.'));
   answer=l===0?[z.range]:l===1?[z.iqr]:[round(z.variance),round(z.sd)];fields=l===0?['R']:l===1?['IQR']:['σ²','σ'];hint=b('位移不改變距離。比較原數據與變換後數據的距離倍率。','Translation preserves distances. Compare distances before and after scaling.');
  }else if(sec===1){const a=R(1,8)*10,n=pick([10,20,30]),mu=R(1,6);
   if(l===0){p=b('目標是全校 '+(a*10)+' 名學生。只邀請 '+a+' 名校隊學生。抽樣框缺少多少人？','Target population: all '+(a*10)+' pupils. Only '+a+' team members can be selected. How many pupils are missing from the frame?');fields=[b('人數','People')];answer=[9*a];}
   else if(l===1){p=b('A 組佔 '+a+'%，比例分層樣本有 '+n+' 人。A、B 各抽多少？','Stratum A represents '+a+'%. Allocate a proportional sample of '+n+' between A and B.');fields=['A','B'];answer=[n*a/100,n-n*a/100];}
   else{p=b('每隔 '+n+' 人選一次，首人編號 '+mu+'。求第 3 個入選編號，並判斷只從 A 組抽樣能否代表全校所有組別（能填 1，不能填 0）。','Select every '+n+'th person starting at ID '+mu+'. Give the third selected ID and whether a frame containing only A covers all school groups (1 yes, 0 no).');fields=['ID',b('涵蓋全校？','Covers all?')];answer=[mu+2*n,0];}
   hint=b('先確定目標、可被抽中的名單以及每組人數。','Distinguish the target, the sampling frame and the allocation.');
  }else{const a=R(3,8)*10,b0=a+R(1,6),base=a-R(1,5),n=R(1,3)*10,N=R(4,8)*10,pA=R(1,8)*10,pB=R(1,8)*10;
   if(l<2){p=b('兩柱數值 '+a+'、'+b0+'，縱軸由 '+base+' 起。'+(l?'求圖示柱高比（第二除第一），取兩位小數。':'求實際百分增幅，取兩位小數。'),'Bars show '+a+' and '+b0+' on an axis starting at '+base+'. '+(l?'Find displayed second-to-first height ratio to two decimal places.':'Find the actual percentage increase to two decimal places.'));fields=[l?b('柱高比','Height ratio'):'%'];answer=[round(l?(b0-base)/(a-base):100*(b0-a)/a)];}
   else{p=b('A 組 '+n+' 人，'+pA+'% 贊成；B 組 '+N+' 人，'+pB+'% 贊成。求整體百分比，取兩位小數。',
    'Group A: '+n+' people, '+pA+'% in favour. Group B: '+N+' people, '+pB+'% in favour. Find combined percentage to two decimal places.');fields=['%'];answer=[round((n*pA+N*pB)/(n+N))];}
   hint=b('實際比率由原數據及分母決定。作圖起點只改變顯示高度。','Use actual counts and denominators for rates. The axis origin affects displayed height.');
  }
  return {prompt:p,fields,answer,hint,solution:b(hint[0]+' '+answer.map(fmt).join(', '),hint[1]+' '+answer.map(fmt).join(', ')),grade:custom||((v)=>Array.isArray(v)&&v.length===answer.length&&answer.every((a,i)=>T.eq(v[i],a)))};
 }
 const lists={18:[
 ['18.1-dispersion',b('離差的概念','Meaning of dispersion'),[dataBoard(1)]],['18.2-range-iqr',b('分佈域與四分位數間距','Range and IQR'),[dataBoard(2),freq]],['18.3-box-plots',b('框線圖','Box-and-whisker diagrams'),[dataBoard(3)]],['18.4-deviation',b('標準差','Standard deviation'),[dataBoard(4),freq]]],
 19:[['19.1-standard-scores',b('標準差的應用','Applications of standard deviation'),[zlab,normal]],['19.2-transforming-data',b('變換數據','Transforming data'),[transform]]],
 20:[['20.1-sampling',b('統計的應用','Uses of statistics'),[sample,survey]],['20.2-misleading-statistics',b('統計的誤用','Abuses of statistics'),[bars,groups]]]};
 (root.FormLabs||={}).s5||={};
 for(const [n,items] of Object.entries(lists)){const ch=+n,sections=items.map(([path,title,modules],i)=>({path,title,modules,practiceText:T.fmt,generate:(r,l)=>exercise(ch,i+1,r,l)}));
  root.FormLabs.s5[n]={sections,chapterMock:(r=Math.random)=>sections.flatMap((s,i)=>[1,2].map(l=>({source:'upper',info:{section:n+'.'+(i+1),topic:s.title},q:s.generate(r,l)})))};
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={stats,draw,population,cdf,exercise};
})(globalThis);
