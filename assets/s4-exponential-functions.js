(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,note,rev,row}=T,n=x=>Number(x.toFixed(5)),limit=(x,a,b)=>Math.max(a,Math.min(b,x));
  function typeset(raw){
    const source=String(raw);let html='',offset=0;
    while(offset<source.length){const caret=source.indexOf('^',offset);if(caret<0){html+=T.fmt(source.slice(offset));break;}
      html+=T.fmt(source.slice(offset,caret));let end=caret+1,start=end;
      if(source[end]==='('){let level=1;start=++end;while(end<source.length&&level){if(source[end]==='(')level++;if(source[end]===')')level--;end++;}
        html+='<sup>'+typeset(source.slice(start,level?end:end-1))+'</sup>';}
      else {const atom=source.slice(end).match(/^(?:[+−-]?\d+(?:\.\d+)?|[a-zA-Zθ])/);if(!atom){html+=T.fmt('^');offset=end;continue;}
        end+=atom[0].length;html+='<sup>'+T.fmt(atom[0])+'</sup>';}
      offset=end;
    }
    return html;
  }
  const resultLine=(u,id,raw)=>'<div data-lab-result data-line-evidence="'+id+'">'+u.math(typeset(raw))+'</div>';
  const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
  function power(a,m,d){
    if(!Number.isInteger(m)||!Number.isInteger(d)||d===0)return {reason:'denominator'};
    const div=gcd(m,d),top=m/div*Math.sign(d),bottom=Math.abs(d/div),why=a===0&&top<=0?'zero':a<0&&bottom%2===0?'notReal':null;
    if(why)return {top,bottom,reason:why};const radical=Math.sign(a)*Math.abs(a)**(1/bottom),value=radical**top;return {top,bottom,radical,value};
  }
  const v=G.frame(212,145,20);
  const marks=(u,point,id,lo,hi)=>{let g=G.line(v,[lo,0],[hi,0],C.ink,1.5);for(let i=lo;i<=hi;i++)if(i%2===0)g+=G.label(v,[i,0],String(i),C.ink,12,[0,14]);return u.svg(g+G.mark(v,[point,0],id,C.orange,id),b('可移動數值','Movable value'),430,173,'group');};
  const law={title:b('先開方還是先取冪？','Roots, powers and real values'),initial:()=>({a:-8,m:2,d:3}),
    act:(s,k,v)=>({...s,[k]:Number(v)}),move:(s,k,p)=>({...s,a:limit(Math.round(v.world(p)[0]),-9,9)}),
    render(s,u){const result=power(s.a,s.m,s.d),show=u.visible('value')||u.visible('root');let fig=u.math(typeset('a = '+s.a+'　 m = '+s.m+'　 n = '+s.d))+marks(u,s.a,'a',-9,9);
      if(u.visible('reduce'))fig+=resultLine(u,'reduce','m/n = '+result.top+'/'+result.bottom);
      if(show&&result.reason)fig+=T.ev(u,'reason',result.reason==='zero'?'零的零次或負次冪在本實驗沒有定義。':'負底數沒有實數偶次方根。',result.reason==='zero'?'Zero to zero or a negative power is undefined here.':'A negative base has no real even root.');
      else if(show){if(u.visible('root'))fig+=resultLine(u,'root','r ≈ '+n(result.radical)+'　 r^'+result.bottom+' = '+s.a);if(u.visible('value'))fig+=resultLine(u,'value','r^('+result.top+') ≈ '+n(result.value));}
      return G.workspace(fig,note(u,'固定底數，改變分子、分母，再試負底數。甚麼時候仍有實數值？','Keep the base fixed, alter the numerator and denominator, then test a negative base. When is the value real?')+u.range('a',b('底數','Base'),s.a,-9,9,1)+u.range('m',b('分子','Numerator'),s.m,-6,6,1)+u.range('d',b('分母','Denominator'),s.d,1,8,1)+row(rev(u,'reduce','約簡指數','Reduce exponent'),rev(u,'root','中間方根','Intermediate root'),rev(u,'value','最後數值','Final value')));}};
  const laws={title:b('測試兩條指數猜想','Test two proposed index laws'),initial:()=>({a:2,p:2,q:1,op:'product'}),act:(s,k,v)=>({...s,[k]:k==='op'?v:Number(v)}),
    render(s,u){const ap=s.a**s.p,aq=s.a**s.q,sum=s.op==='sum',lhs=sum?ap+aq:ap*aq,rhs=s.a**(s.p+s.q);
      let fig=u.math(typeset('a^p '+(sum?'+':'×')+' a^q　 ?　 a^(p+q)'));
      if(u.visible('test'))fig+=resultLine(u,'test',n(lhs)+(Math.abs(lhs-rhs)<1e-8?' = ':' ≠ ')+n(rhs));
      if(u.visible('rule'))fig+=T.ev(u,'rule',sum?'加法可找出反例，單一例的相等不足以證明。':'同底數相乘，指數相加。',sum?'Addition admits counterexamples; agreement once proves no identity.':'Multiplication with the same positive base adds the exponents.');
      return G.workspace(fig,u.select('op',b('左方運算','Left operation'),s.op,[['product','×'],['sum','+']])+u.range('a',['a','a'],s.a,.5,4,.5)+u.range('p',['p','p'],s.p,-3,3,.5)+u.range('q',['q','q'],s.q,-3,3,.5)+row(rev(u,'test','比較兩側','Compare sides'),rev(u,'rule','解釋','Explain')));}};
  const equations={title:b('同底數與代入','Common base and substitution'),initial:()=>({kind:'common',a:2,m:3,n:2,d:1,r:2,t:-1,x:0}),
    act:(s,k,v)=>({...s,[k]:k==='kind'?v:Number(v)}),move:(s,k,p)=>({...s,x:limit(n(Math.round(v.world(p)[0]*10)/10),-8,8)}),
    render(s,u){const common=s.kind==='common',sub=s.kind==='sub',a=s.a,coeff=s.m-s.n,constant=s.n*s.d;
      const positive=[...new Set([s.r,s.t])].filter(z=>z>0),sol=positive.map(z=>Math.log(z)/Math.log(a)).sort((x,y)=>x-y);
      const degree=power(Math.max(0,s.x),s.m,s.n),target=a**s.d;
      let eq=common?'('+a+'^'+s.m+')^x = ('+a+'^'+s.n+')^(x + '+s.d+')':sub?T.expression([1,-(s.r+s.t),s.r*s.t],['u²','u',''])+' = 0　u = '+a+'^x':'x^('+s.m+'/'+s.n+') = '+n(target)+'　x > 0';
      let fig=u.math(typeset(eq))+marks(u,s.x,'x',-8,8);
      if(u.visible('rewrite'))fig+=resultLine(u,'rewrite',common?s.m+'x = '+s.n+'(x + '+s.d+')':sub?'(u − ('+s.r+'))(u − ('+s.t+')) = 0　u > 0':'x = ('+n(target)+')^('+s.n+'/'+s.m+')');
      if(u.visible('probe')){const left=common?a**(s.m*s.x):sub?(a**s.x-s.r)*(a**s.x-s.t):s.x>0?degree.value:null,right=common?a**(s.n*(s.x+s.d)):sub?0:target;
        fig+=left===null?T.ev(u,'probe','這個 x 不符合正數限制。','This x is outside the positive domain.'):resultLine(u,'probe','L ≈ '+n(left)+'　R ≈ '+n(right));}
      if(u.visible('roots')){const ans=common?(coeff?n(constant/coeff):constant?'∅':'ℝ'):sub?(sol.map(n).join(', ')||'∅'):n(target**(s.n/s.m));fig+=resultLine(u,'roots','x ≈ '+ans);}
      const choices=[['common',b('化成同底數','Rewrite with the same base')],['sub',b('以指數式作代入','Substitute an exponential')],['power',b('正數上的有理冪','Rational powers on positive x')]];
      return G.workspace(fig,note(u,'移動 x 測試原式。若代入 u，哪些候選值可還原成實數 x？','Test the original at x. After substituting u, which candidates return a real x?')+u.select('kind',b('方法','Method'),s.kind,choices)+u.select('a',b('底數','Base'),s.a,[.5,2,3].map(n=>[n,String(n)]))+
        (sub?u.range('r',['r','r'],s.r,-4,6,1)+u.range('t',['t','t'],s.t,-4,6,1):u.range('m',['m','m'],s.m,1,5,1)+u.range('n',['n','n'],s.n,1,5,1)+u.range('d',['d','d'],s.d,-3,3,1))+u.range('x',['x','x'],s.x,-8,8,.1)+row(rev(u,'rewrite','等價形式','Rewrite'),rev(u,'probe','代回原式','Substitute back'),rev(u,'roots','可行解','Feasible solutions')));}};
  const expView=G.frame(212,203,28);
  function plot(a,K){let path='',pen=false;for(let i=-280;i<=280;i++){const x=i/40,y=K*a**x;if(y>7||y<=0){pen=false;continue;}const xy=expView.point([x,y]);path+=(pen?'L':'M')+xy[0]+' '+xy[1];pen=true;}return path;}
  function expBoard(context){return {title:context?b('時間與固定變化率','Time and fixed growth factors'):b('固定相同步幅','Move by equal increments'),initial:()=>({a:2,K:1,x:0,step:1,pin:null}),act:(s,k,v)=>k==='pin'?{...s,pin:s.pin?null:[s.a,s.K]}:{...s,[k]:Number(v)},move:(s,k,pt)=>({...s,x:limit(Math.round(expView.world(pt)[0]*10)/10,context?0:-6,6)}),
    render(s,u){const y=s.K*s.a**s.x,y2=y*s.a**s.step;let svg=G.grid(expView,-7,7,0,7);
      if(s.pin)svg+='<path d="'+plot(...s.pin)+'" stroke="'+C.purple+'" stroke-width="2.5" stroke-dasharray="6 3" fill="none"/>';
      svg+='<path d="'+plot(s.a,s.K)+'" stroke="'+C.teal+'" stroke-width="3" fill="none"/>'+G.mark(expView,[s.x,0],'x',C.orange,'x');
      if(y<=7)svg+=G.line(expView,[s.x,0],[s.x,y],C.orange,1.5,'4 3')+G.point(expView,[s.x,y],C.orange,5);
      let fig=u.math(typeset((context?'N(t)':'f(x)')+' = '+(s.K===1?'':s.K+' × ')+s.a+'^'+(context?'t':'x')))+u.svg(svg,b('指數曲線與可移探針','Exponential curve and probe'),430,230,'group');
      if(u.visible('table'))fig+=resultLine(u,'table','('+s.x+', '+n(y)+')　 ('+n(s.x+s.step)+', '+n(y2)+')');
      if(u.visible('ratio'))fig+=resultLine(u,'ratio','f(x + Δx)/f(x) = '+s.a+'^('+s.step+') ≈ '+n(s.a**s.step));
      if(u.visible('shape'))fig+=T.ev(u,'shape',s.a===1?'常值，沒有增長或衰減。':s.a>1?'遞增；曲線保持在橫軸上方。':'遞減；曲線保持在橫軸上方。',s.a===1?'Constant: no growth or decay.':s.a>1?'Increasing and always positive.':'Decreasing and always positive.');
      return G.workspace(fig,note(u,context?'時間每增加一小時，觀察數量乘以甚麼。':'固定橫向步幅，比較兩個縱坐標的比。',context?'For each additional hour, what multiplies the quantity?':'Fix a horizontal step and compare the ratio of ordinates.')+
        u.select('a',context?b('每小時倍率','Hourly factor'):b('底數','Base'),s.a,[.25,.5,.75,1,1.25,1.5,2,3].map(v=>[v,String(v)]))+(context?u.range('K',b('初始數量','Initial quantity'),s.K,1,6,1):'')+u.range('x',context?b('小時','Hours'):['x','x'],s.x,context?0:-6,6,.1)+u.range('step',b('橫向步幅','Horizontal step'),s.step,0,3,.25)+row(u.button('pin',s.pin?b('清除對照','Remove reference'):b('保留此曲線','Pin this curve')),rev(u,'table','對應值','Read both points'),rev(u,'ratio','比值','Ratio'),rev(u,'shape','趨勢','Trend')));}};}
  const titles=[b('有理數指數定律','Laws of rational indices'),b('指數方程','Equations involving indices'),b('指數函數','Exponential functions')],paths=['10.1-rational-indices','10.2-index-equations','10.3-exponential-functions'];
  function practice(sec,r,l,variant=T.rnd(r,0,1)){const rand=(lo,hi)=>T.rnd(r,lo,hi),pick=xs=>T.pick(r,xs);let prompt,fields,answer,hint,work;
    if(sec===1){const k=rand(2,4),d=pick([2,3,4]),m=l===0?1:pick([-2,-1,1,2]),base=k**d;
      if(l===2&&variant){const even=pick([true,false]),den=even?2:3,c=-(k**den);
        prompt=b('('+c+') 的 1/'+den+' 次方是否有實數值？有填 1，沒有填 0。','Does ('+c+') to the power 1/'+den+' have a real value? Enter 1 or 0.');fields=[b('存在性','Existence')];answer=[even?0:1];}
      else{prompt=b('求 '+base+' 的 '+m+'/'+d+' 次方，可用分數作答。','Evaluate '+base+' to the power '+m+'/'+d+'. Fractions are accepted.');fields=[b('數值','Value')];answer=[k**m];}
      hint=b('先約簡指數，再考慮方根和倒數。','Reduce the exponent, then consider the root and reciprocal.');work=b('在實數上，負數只可取奇次方根；負指數表示倒數。','An odd root accepts a negative radicand; a negative exponent takes the reciprocal.');
    }else if(sec===2){const base=pick([2,3,4]),ex=rand(-2,4);
      if(l===2){const u=base**rand(1,3),other=-rand(1,5);prompt=b('令 u = '+base+'^x，且 '+T.expression([1,-(u+other),u*other],['u²','u',''])+' = 0。求唯一實數 x。','Let u = '+base+'^x with '+T.expression([1,-(u+other),u*other],['u²','u',''])+' = 0. Find the unique real x.');answer=[Math.round(Math.log(u)/Math.log(base))];}
      else{const m=l===0?1:rand(2,4),offset=rand(-3,3);prompt=b('解 ('+base+'^'+m+')^(x + ('+offset+')) = '+base+'^('+m*(ex+offset)+')。','Solve ('+base+'^'+m+')^(x + ('+offset+')) = '+base+'^('+m*(ex+offset)+').');answer=[ex];}
      fields=[['x','x']];hint=b('先改寫為同底數，或先排除不可能的 u。','Rewrite with the same base, or exclude impossible u first.');work=b('正底數的指數式始終大於零，同底數且底數不等於 1 時比較指數。','An exponential with positive base is positive. For equal bases different from 1, compare exponents.');
    }else {const K=rand(2,8),base=pick([.5,2,3]),t=rand(1,4);
      if(l===0){prompt=b('N(t) = '+K+' × '+base+'^t，求 N('+t+')。','For N(t) = '+K+' × '+base+'^t, find N('+t+').');fields=[['N','N']];answer=[K*base**t];}
      else if(l===1){prompt=b('指數模型 N(t)=K a^t 滿足 N('+t+')='+K*base**t+'、N('+(t+1)+')='+K*base**(t+1)+'。求每單位時間倍率 a。','An exponential has N('+t+')='+K*base**t+' and N('+(t+1)+')='+K*base**(t+1)+'. Find its per-unit growth factor.');fields=[['a','a']];answer=[base];}
      else{const step=variant?2:3;prompt=b('每小時倍率為 '+base+'，初始數量 '+K+'。經 '+step+' 小時後，數量乘以甚麼？再寫出該時數量。','The hourly factor is '+base+' and the initial quantity is '+K+'. Give the multiplier over '+step+' hours and then the final quantity.');fields=[b('倍率','Multiplier'),b('數量','Quantity')];answer=[base**step,K*base**step];}
      hint=b('相同時間步幅對應相同的倍率。','Equal time steps give equal multiplicative factors.');work=b('每一步乘以倍率，累積步數作指數。','Multiply by the factor at each step; the number of steps becomes the exponent.');}
    return {prompt,fields,answer:answer.map(String),hint,solution:b(work[0]+' 答案 '+answer.map(n).join(', ')+'。',work[1]+' Answer '+answer.map(n).join(', ')+'.'),grade:v=>v.length===answer.length&&v.every((x,i)=>T.q(x)&&Math.abs(T.val(x)-answer[i])<1e-8)};}
  const mods=[[law,laws],[equations],[expBoard(false),expBoard(true)]],sections=titles.map((title,i)=>({number:i+1,path:paths[i],title,modules:mods[i],practiceText:typeset,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s4||={};root.FormLabs.s4[10]={sections,chapterMock:(r=Math.random)=>[[1,0],[2,0],[3,1],[1,2],[2,2],[3,2]].map(([i,l])=>({source:'upper',info:{section:'10.'+i,topic:titles[i-1]},q:practice(i,r,l)}))};
  if(typeof module!=='undefined')module.exports={power,practice,plot};
})(globalThis);
