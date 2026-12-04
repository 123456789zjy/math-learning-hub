(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,rev,row,note}=T;
  const names=[b('對數的概念','Exponents and logarithms'),b('對數的性質','Properties of logarithms'),b('對數方程','Logarithmic equations'),b('對數函數的圖像','Log graphs and linearisation'),b('對數的應用','Applications of logarithms'),b('對數與對數表的發展（增潤）','Logarithmic tables (enrichment)')];
  const paths=['11.1-exponent-coordinate','11.2-log-laws','11.3-log-equations','11.4-log-graphs','11.5-log-applications','11.6-log-tables'];
  const F=n=>Number.isFinite(n)?String(+n.toFixed(5)).replace('-','−'):'—';
  const log=(a,x)=>a>0&&a!==1&&x>0?Math.log(x)/Math.log(a):NaN;
  const logHTML=(a,x)=>'log<sub>'+T.M.escape(a)+'</sub>('+T.M.escape(x)+')';
  const display=(u,k,s)=>'<div data-line-evidence="'+k+'">'+u.math(s)+'</div>';
  const v=G.frame(120,174,23),B=(x,y)=>v.point([x,y]).join(',');
  function curve(fn,from,to,col){
    let paths=[],points=[];for(let i=0;i<=450;i++){const x=from+(to-from)*i/450,y=fn(x);
      if(!Number.isFinite(y)||Math.abs(y)>40){if(points.length)paths.push(points);points=[];}else points.push(B(x,y));}
    if(points.length)paths.push(points);return paths.map(p=>'<polyline points="'+p.join(' ')+'" fill="none" stroke="'+col+'" stroke-width="2.5"/>').join('');
  }
  const baseSelect=(u,s)=>u.select('a',b('底數 a','Base a'),s.a,[.5,2,3,10].map(n=>[String(n),String(n)]));
  const range=(u,key,title,s,min,max,step=1)=>u.range(key,title,s[key],min,max,step);
  const numeric=(s,k,value)=>({...s,[k]:Number(value)});
  function inverse(reflect){return {title:reflect?b('把指數圖像反射','Reflect the exponential graph'):b('以指數量度輸出','Measure an output in exponents'),initial:()=>({a:2,t:1,target:4}),act:numeric,
    move(s,k,p){const [x,y]=v.world(p);return {...s,[k]:k==='target'?G.clamp(Math.round(y*4)/4,.25,6):G.clamp(Math.round(x*4)/4,-3,3)};},
    render(s,u){
      const y=s.a**s.t,ref=u.visible('reflection'),coord=u.visible('coordinates');
      let body=G.grid(v,-4,12,-3,7)+'<defs><clipPath id="log-axes"><rect x="24" y="12" width="380" height="231"/></clipPath></defs><g clip-path="url(#log-axes)">'+curve(x=>s.a**x,-4,12,C.blue);
      if(reflect&&ref)body+=G.line(v,[-4,-4],[12,12],C.muted,1,'4 4')+curve(x=>log(s.a,x),.001,12,C.teal)+G.point(v,[y,s.t],C.teal,5)+G.line(v,[s.t,y],[y,s.t],C.purple,1,'4 3');
      body+=G.mark(v,[s.t,0],'t',C.blue,'t',6)+G.point(v,[s.t,y],C.blue,5)+G.line(v,[s.t,0],[s.t,y],C.blue,1,'4 3');
      if(!reflect)body+=G.mark(v,[0,s.target],'target',C.orange,'y',5)+G.line(v,[-4,s.target],[12,s.target],C.orange,1,'4 4');body+='</g>';
      let pic=u.svg(body,b('指數坐標圖','Exponential coordinates'),430,256,'group');
      if(coord)pic+=display(u,'coordinates',s.a+'<sup>'+F(s.t)+'</sup> ≈ '+F(y)+'　 '+logHTML(s.a,F(y))+' ≈ '+F(s.t));
      if(!reflect&&u.visible('target'))pic+=display(u,'target',logHTML(s.a,s.target)+' ≈ '+F(log(s.a,s.target)));
      return G.workspace(pic,note(u,'拖動指數 t，預測輸出何時到達指定數值。換成小於 1 的底數再試。','Move exponent t and predict when the output reaches the target. Try a base below one.')+baseSelect(u,s)+range(u,'t',['t','t'],s,-3,3,.25)+(reflect?rev(u,'reflection','反射於 y = x','Reflect in y = x'):range(u,'target',b('目標輸出','Target output'),s,.25,6,.25)+rev(u,'target','讀出所需指數','Read the required exponent'))+rev(u,'coordinates','對照坐標','Compare coordinates'));
    }};}
  const laws={title:b('在指數尺上合併長度','Combine lengths on the exponent scale'),initial:()=>({a:2,t:1,z:2,op:'×',other:10}),act:(s,k,v)=>k==='op'?{...s,op:v}:numeric(s,k,v),
    move(s,k,p){return {...s,[k]:G.clamp(Math.round((p[0]-215)/26*2)/2,-3,3)};},
    render(s,u){const M=s.a**s.t,N=s.a**s.z,op=s.op,actual=op==='×'?M*N:op==='÷'?M/N:M+N;
      const w=G.frame(215,65,26),line=(y,k,c)=>G.line(w,[-7,y],[7,y],C.muted,1)+G.line(w,[0,y],[s[k],y],c,4)+G.mark(w,[s[k],y],k,c,k);
      let pic=u.svg(line(1,'t',C.blue)+line(-1,'z',C.teal),b('兩條指數尺','Two exponent rulers'),430,125,'group')+u.math('M ≈ '+F(M)+'　 N ≈ '+F(N));
      if(u.visible('compare'))pic+=display(u,'compare',logHTML(s.a,'M '+op+' N')+' ≈ '+F(log(s.a,actual))+'　　 t + u = '+F(s.t+s.z)+'　　 t − u = '+F(s.t-s.z));
      if(u.visible('base'))pic+=display(u,'base',logHTML(s.a,'M')+' = '+T.M.fraction(logHTML(s.other,'M'),logHTML(s.other,s.a))+' ≈ '+F(log(s.other,M)/log(s.other,s.a)));
      return G.workspace(pic,baseSelect(u,s)+range(u,'t',['t','t'],s,-3,3,.5)+range(u,'z',['u','u'],s,-3,3,.5)+u.select('op',b('原數運算','Operation on outputs'),op,['×','÷','+'].map(o=>[o,o]))+rev(u,'compare','核對指數如何改變','Compare exponents')+u.select('other',b('新底數','New base'),s.other,[.5,2,10].map(a=>[String(a),String(a)]))+rev(u,'base','比較兩把尺','Compare log scales'));
    }};
  const eqBoard={title:b('哪些候選解能代回原式？','Which candidates survive substitution?'),initial:()=>({mode:0,d:1,v:8,x:-3}),act:numeric,
    move(s,k,p){return {...s,x:G.clamp(Math.round((p[0]-205)/21*4)/4,-8,8)};},
    render(s,u){const d=s.d,Y=s.v,x=s.x,sol=Math.sqrt(d*d+Y),valid=s.mode?x>0:x>d;
      const left=s.mode?log(2,x)**2-log(2,x)-2:log(2,x-d)+log(2,x+d);
      let pic=u.math(s.mode?'('+logHTML(2,'x')+')² − '+logHTML(2,'x')+' − 2 = 0':logHTML(2,'x − '+d)+' + '+logHTML(2,'x + '+d)+' = '+logHTML(2,Y));
      const w=G.frame(205,52,21);pic+=u.svg(G.grid(w,-8,8,-1,1)+G.mark(w,[x,0],'x',C.orange,'x'),b('候選解探針','Candidate probe'),420,95,'group');
      if(u.visible('domain'))pic+=T.form(u,'domain',s.mode?'x > 0':'x > '+d);
      if(u.visible('candidates'))pic+=T.form(u,'candidates',s.mode?'u² − u − 2 = 0　 u = 2, −1':'x² = '+(d*d+Y)+'　 x ≈ ±'+F(sol));
      if(u.visible('orig'))pic+=T.ev(u,'orig',valid?'原式左方 ≈ '+F(left):'此 x 令對數真數非正。',valid?'Original left side ≈ '+F(left):'A log argument is not positive at this x.');
      if(u.visible('roots'))pic+=T.form(u,'roots',s.mode?'x = 4, ½':'x = √'+(d*d+Y)+' ≈ '+F(sol));
      return G.workspace(pic,u.select('mode',b('方程類型','Equation'),s.mode,[['0',b('對數和','Sum of logarithms')],['1',b('以 u 代換','Substitution in u')]])+(s.mode?'':range(u,'d',['d','d'],s,1,4)+range(u,'v',['Y','Y'],s,1,24))+range(u,'x',b('候選 x','Candidate x'),s,-8,8,.25)+row(rev(u,'domain','檢查定義域','Check domain'),rev(u,'candidates','列出代數候選','Algebraic candidates'),rev(u,'orig','代入原式','Test original'),rev(u,'roots','核對解集','Reveal solution set')));
    }};
  const dataBoard={title:b('選擇坐標軸使數據成直線','Choose axes that linearise the data'),initial:()=>({model:0,axes:0,k:3,a:2}),act:numeric,
    render(s,u){const xx=s.model?[1,2,3,4]:[0,1,2,3],data=xx.map(x=>[x,s.k*(s.model?x**s.a:s.a**x)]);
      const pts=data.map(([x,y])=>[s.axes===2?log(2,x):x,s.axes?log(2,y):y]).filter(p=>p.every(Number.isFinite));
      const maxy=Math.max(1,...pts.map(p=>p[1])),scaleY=135/maxy,spot=([x,y])=>[35+x*60,165-y*scaleY];
      let svg='<path d="M35 15V165H345" stroke="'+C.ink+'" fill="none"/>';
      pts.forEach((p,i)=>{const [x,y]=spot(p);svg+='<circle cx="'+x+'" cy="'+y+'" r="5" fill="'+C.blue+'"/><text x="'+(x+4)+'" y="'+(y-6)+'" font-size="12">'+F(p[0])+', '+F(p[1])+'</text>';});
      if(u.visible('line')&&pts.length>=2){const [x,y]=spot(pts[0]),[z,w]=spot(pts.at(-1));svg+='<path d="M'+x+' '+y+' L'+z+' '+w+'" stroke="'+C.teal+'" fill="none" stroke-dasharray="4 3"/>';}
      let pic=u.math(s.model?'y = '+s.k+'x<sup>'+s.a+'</sup>':'y = '+s.k+' × '+s.a+'<sup>x</sup>')+u.svg(svg,b('原始或對數坐標','Raw or logarithmic coordinates'),370,190,'img')+u.math(data.map(p=>'('+p.join(', ')+')').join('　'));
      if(pts.length<data.length)pic+=note(u,'橫坐標為 0 的點不能取對數。','The observation at x = 0 has no logarithmic x-coordinate.');
      if(u.visible('rule'))pic+=T.form(u,'rule',s.model?'log₂ y = '+s.a+' log₂ x + '+F(log(2,s.k)):'log₂ y = '+F(log(2,s.a))+'x + '+F(log(2,s.k)));
      return G.workspace(pic,u.select('model',b('數據模型','Data model'),s.model,[['0','y = kaˣ'],['1','y = kxᵃ']])+u.select('axes',b('坐標軸','Axes'),s.axes,[['0','x, y'],['1','x, log₂ y'],['2','log₂ x, log₂ y']])+range(u,'k',['k','k'],s,1,5)+range(u,'a',['a','a'],s,2,4)+row(rev(u,'line','連接首尾兩點比較','Join the end observations'),rev(u,'rule','揭示直線關係','Reveal linear relation')));
    }};
  function firstPeriod(P,i,target,strict){
    const good=n=>{const v=P*(1+i)**n,d=v-target,tol=1e-10*Math.max(1,target);return strict?d>tol:d>=-tol;};
    if(good(0))return 0;if(i<=0)return null;
    let n=Math.max(0,Math.floor(Math.log(target/P)/Math.log1p(i)));
    while(!good(n))n++;while(n>0&&good(n-1))n--;return n;
  }
  const timeline={title:b('何時首次達到目標？','When is the target first reached?'),initial:()=>({P:1000,r:10,m:1,target:1210,n:2,strict:0}),act:numeric,
    move(s,k,p){return {...s,n:G.clamp(Math.round((p[0]-28)/18),0,20)};},
    render(s,u){const i=s.r/(100*s.m),n=firstPeriod(s.P,i,s.target,s.strict),w=G.frame(28,48,18);
      let pic=u.svg(G.line(w,[0,0],[20,0],C.muted,2)+Array.from({length:21},(_,j)=>G.point(w,[j,0],C.blue,2)).join('')+G.mark(w,[s.n,0],'period',C.orange,'n'),b('完整結算期','Completed periods'),420,88,'group')+u.math('n = '+s.n+'　　 HK$ '+F(s.P*(1+i)**s.n));
      if(u.visible('n'))pic+=T.ev(u,'n',n===null?'此利率無法達標。':'首次達標在第 '+n+' 個完整結算期。',n===null?'This rate never reaches the target.':'First qualifying completed period: '+n+'.');
      if(u.visible('rule'))pic+=T.form(u,'rule','Bₙ = '+s.P+' × ('+F(1+i)+')ⁿ');
      return G.workspace(pic,range(u,'P',b('本金','Principal'),s,500,2000,50)+range(u,'r',b('名義年利率 %','Nominal annual rate %'),s,-5,20)+u.select('m',b('每年結算次數','Periods per year'),s.m,[1,2,4,12].map(v=>[String(v),String(v)]))+range(u,'target',b('目標金額','Target amount'),s,500,3000,10)+range(u,'n',b('已過期數','Periods elapsed'),s,0,20)+u.select('strict',b('達標條件','Threshold'),s.strict,[['0','≥'],['1','>']])+row(rev(u,'rule','揭示累積模型','Reveal balance model'),rev(u,'n','核對首次達標期','Check first qualifying period')));
    }};
  const table={title:b('利用對數表估算乘積','Multiply with a log table'),initial:()=>({m:1.25,z:2.4,e:1,f:1,places:4}),act:numeric,
    render(s,u){const round=n=>Number(n.toFixed(s.places));
      const lookup=m=>{const digits=Math.round(m*1000),lo=Math.floor(digits/10)/100,part=digits%10/10;return round((1-part)*round(Math.log10(lo))+part*round(Math.log10(lo+.01)));};
      const a=lookup(s.m),b0=lookup(s.z),sum=a+b0+s.e+s.f;
      let pic=u.math('('+F(s.m)+' × 10<sup>'+s.e+'</sup>) × ('+F(s.z)+' × 10<sup>'+s.f+'</sup>)');
      if(u.visible('table')){const start=Math.floor((s.m+1e-10)*10)/10;pic+='<table><thead><tr><th>m</th><th>log₁₀ m</th></tr></thead><tbody>'+Array.from({length:10},(_,i)=>{const t=start+i/100;return '<tr><td>'+F(t)+'</td><td>'+Math.log10(t).toFixed(s.places)+'</td></tr>';}).join('')+'</tbody></table>';}
      if(u.visible('table')){
        const digits=Math.round(s.m*1000),lo=Math.floor(digits/10)/100,fourth=digits%10;
        pic+=T.ev(u,'interpolate','第四位 '+fourth+'：在 '+lo.toFixed(2)+' 與 '+(lo+.01).toFixed(2)+' 兩項表值之間按比例估算，得 '+a.toFixed(s.places)+'。','Fourth digit '+fourth+': interpolate between the entries for '+lo.toFixed(2)+' and '+(lo+.01).toFixed(2)+' to obtain '+a.toFixed(s.places)+'.');
        pic+=note(u,'納皮爾與比爾吉各自發展對數計算法。這裏以常用對數產生可比較精度的表。','Napier and Bürgi independently developed logarithmic methods. Here the table uses common logarithms at the chosen precision.');
      }
      if(u.visible('sum'))pic+=T.form(u,'sum','log₁₀ P ≈ ('+s.e+' + '+a+') + ('+s.f+' + '+b0+') = '+F(sum));
      if(u.visible('product'))pic+=T.ev(u,'product','反查估計 '+F(10**sum)+'；直接相乘 '+F(s.m*s.z*10**(s.e+s.f))+'。','Inverse lookup gives about '+F(10**sum)+'; direct multiplication gives '+F(s.m*s.z*10**(s.e+s.f))+'.');
      return G.workspace(pic,note(u,'把兩個正數寫成科學記數法。選擇記錄的小數位，觀察查表誤差。','Write both positive numbers in scientific notation. Change the table precision and compare the resulting error.')+range(u,'m',b('首個有效數','First significand'),s,1,9.999,.001)+range(u,'e',b('首個指數','First exponent'),s,-2,2)+range(u,'z',b('次個有效數','Second significand'),s,1,9.99,.01)+range(u,'f',b('次個指數','Second exponent'),s,-2,2)+range(u,'places',b('查表小數位','Table decimal places'),s,2,5)+row(rev(u,'table','打開此行的十個表值','Open the ten column entries'),rev(u,'sum','相加對數','Add logarithms'),rev(u,'product','反查與比較','Invert and compare')));
    }};
  const groups=[[inverse(false)],[laws],[eqBoard],[inverse(true),dataBoard],[timeline],[table]];
  function practice(n,r,l){
    const a=T.pick(r,[2,3,4]),t=T.rnd(r,1,4),z=T.rnd(r,1,3);let prompt,ans,why;
    if(n===1){const e=l===0?t:l===1?-t:t+z,base=l===1?1/a:a,y=Math.round(base**e);
      prompt=b('求 '+(l===2?'底數 a：a 的 '+e+' 次方等於 '+y:'以 '+F(base)+' 為底 '+y+' 的對數')+'。','Find '+(l===2?'the valid base a given a to power '+e+' equals '+y:'the logarithm of '+y+' to base '+(l===1?'1/'+a:a))+'.');
      if(l===1)prompt[0]='求以 1/'+a+' 為底 '+Math.round(y)+' 的對數。';ans=l===2?a:e;why=b('把關係寫成指數等式，再核對底數。','Rewrite as an exponential equation and check the base.');}
    if(n===2){const m=a**t,M=a**z;ans=l===0?t+z:l===1?t-z:3*t-2*z;
      const expression=l===0?m+' × '+M:l===1?m+' ÷ '+M:m+'³ ÷ '+M+'²';
      prompt=b('以 '+a+' 為底，求括號內整個量的對數：('+expression+')。','Find the logarithm to base '+a+' of the entire quantity ('+expression+').');
      why=b('乘法加指數，除法減指數，冪把指數乘上同一倍數。','Products add exponents, quotients subtract them, powers scale them.');}
    if(n===3){const d=t,x=d+z,Y=x*x-d*d;
      if(l===0){ans=x;prompt=b('真數 x−'+d+' 的 '+a+' 底對數等於 '+z+'。求 x。','The log to base '+a+' of x−'+d+' equals '+z+'. Find x.');ans=d+a**z;}
      else if(l===1){ans=x;prompt=b('兩個真數 x−'+d+'、x+'+d+' 的對數和等於 '+Y+' 的對數（同底）。求 x。','The sum of the logs of x−'+d+' and x+'+d+' equals the log of '+Y+' (same base). Find x.');}
      else{ans=a**t+a**(-z);prompt=b('u 為 x 的 '+a+' 底對數，且 (u−'+t+')(u+'+z+')=0。求所有 x 解的和。','Let u be the log of x to base '+a+'. Given (u−'+t+')(u+'+z+')=0, find the sum of all x-solutions.');}
      why=b('轉回原來變數後逐一檢查真數必須大於零。','Return to the original variable and verify every argument is positive.');}
    if(n===4){ans=l===0?t:l===1?z:a**t;
      prompt=l===0?b('指數圖上一點 ('+t+', '+a**t+')。反函數的相應點，其縱坐標是多少？','An exponential graph contains ('+t+', '+a**t+'). What is the ordinate of the corresponding inverse point?'):l===1?b('若 y = '+t+'x 的 '+z+' 次冪模型（即 y = '+t+' × x^'+z+'），雙對數圖的斜率是多少？','For y = '+t+' × x^'+z+', find the slope on log-log axes.'):b('直線圖以 x 為橫軸，以 y 的 '+a+' 底對數為縱軸。縱截距為 '+t+'。求原模型在 x = 0 時的 y。','A straight-line plot of log base '+a+' of y against x has intercept '+t+'. Find y at x=0.');
      why=b('先寫出坐標軸實際代表的量。','Identify the quantities on the axes before reading the coordinates.');}
    if(n===5){const principal=100*(t+1),rate=10*z,period=t+1,threshold=+(principal*(1+rate/100)**period).toFixed(8),strict=l===2;
      const target=l===0?principal+1:threshold;ans=firstPeriod(principal,rate/100,target,strict);
      prompt=b('每期利率 '+rate+'%，本金 '+principal+'。期末結息，求首次'+(strict?'超過':'達到')+' '+target+' 的完整期數。','A principal of '+principal+' earns '+rate+'% per period at period end. Find the first completed period '+(strict?'strictly exceeding ':'reaching ')+target+'.');why=b('逐期核對該期及前一期的實際結餘。','Test the balance in the qualifying period and one period earlier.');}
    if(n===6){const e=l===0?t:-z,k=l===2?2:1;ans=k*e;
      prompt=b('查表分拆 log₁₀(('+a+' × 10^('+e+'))^'+k+')。十的冪單獨對總和貢獻多少？','In a table-based calculation of log₁₀(('+a+' × 10^('+e+'))^'+k+'), what contribution comes solely from the power of ten?');why=b('對數把十的冪次抽出，再乘外層指數。','Extract the exponent of ten and multiply by the outer exponent.');}
    return {prompt,fields:[b('答案','Answer')],answer:[String(ans)],grade:v=>v.length===1&&T.q(v[0])&&Math.abs(T.val(v[0])-ans)<1e-8,solution:b(why[0]+' 答案 '+F(ans),why[1]+' Answer '+F(ans)),hint:why};
  }
  const sections=names.map((title,i)=>({number:i+1,path:paths[i],title,modules:groups[i],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s4||={};root.FormLabs.s4[11]={sections,chapterMock:(r=Math.random)=>sections.slice(0,5).map((s,i)=>({source:'upper',info:{section:'11.'+(i+1),topic:s.title},q:practice(i+1,r,i%3)}))};
  if(typeof module!=='undefined')module.exports={firstPeriod,log,practice};
})(globalThis);
