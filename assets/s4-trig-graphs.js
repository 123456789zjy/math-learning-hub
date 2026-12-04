(function(root){
  'use strict';
  const T=root.S4LineTools,Q=root.S4TrigCircle,{b,G,C,row,sel,rev,form,note,field}=T;
  const rad=Math.PI/180, funcs=['sin','cos','tan'], options=a=>a.map(v=>[v,v]);
  const domains=[[0,360,true],[0,360,false],[-180,180,true],[0,720,true]];
  const domainText=([lo,hi,closed])=>lo+'° ≤ θ '+(closed?'≤':'<')+' '+hi+'°';
  const domainControl=(s,u)=>sel(u,'d',b('角度範圍','Interval'),s.d,domains.map((d,i)=>[i,domainText(d)]));
  const trim=n=>Math.round(n*1e8)/1e8;
  function solve(f,k,d){
    let bases,period=360;
    if(f==='tan'){bases=[Math.atan(k)/rad];period=180;}
    else{
      const amp=f==='sum'?Math.SQRT2:1,phase=f==='cos'?90:f==='sum'?45:0;
      if(Math.abs(k)>amp+1e-12)return [];
      const alpha=Math.asin(Math.max(-1,Math.min(1,k/amp)))/rad;
      bases=[alpha-phase,180-alpha-phase];
    }
    const [lo,hi,closed]=d,results=new Set();
    for(const a of bases)for(let j=Math.ceil((lo-a-1e-9)/period);j<=(hi-a+1e-9)/period;j++){
      const x=trim(a+j*period);if(x>=lo&&(closed?x<=hi:x<hi))results.add(x);
    }
    return [...results].sort((a,b)=>a-b);
  }
  const value=(f,x)=>f==='sum'?Q.unit(x).reduce((a,b)=>a+b):Q.trig(f,x);
  const name=f=>f==='sum'?'cos θ + sin θ':f+' θ';
  const setText=xs=>'{ '+xs.map(x=>Q.short(x)+'°').join(', ')+' }';
  function graph(u,d,fn,{scale=2,curve=true,span=d,poles=false,ruler=null,dots=[],guesses=[],cursor=null,other=null,interactive=true}={}){
    const [lo,hi]=d,x=a=>30+450*(a-lo)/(hi-lo),y=v=>119-96*v/scale,seg=(a,b,c,e,color,dash='')=>'<line x1="'+a+'" y1="'+b+'" x2="'+c+'" y2="'+e+'" stroke="'+color+'" stroke-width="1.8" stroke-dasharray="'+dash+'"/>',
      label=(a,b,t)=>'<text x="'+a+'" y="'+b+'" font-size="13" fill="'+C.ink+'">'+t+'</text>',
      mark=(a,b,k,word)=>G.mark({point:p=>p,scale:4},[a,b],k,C.orange,word,6);
    let svg=seg(30,119,490,119,C.muted)+seg(x(0),15,x(0),218,C.muted)+label(480,139,'θ°');
    for(let a=lo;a<=hi;a+=hi-lo>400?180:90)svg+=seg(x(a),116,x(a),123,C.muted)+label(x(a)-8,138,a);
    for(const v of [-scale,scale])svg+=label(3,y(v)+4,Q.short(v))+seg(30,y(v),480,y(v),C.grid,'4 4');
    if(poles)for(let a=90+180*Math.ceil((lo-90)/180);a<=hi;a+=180)svg+=seg(x(a),17,x(a),217,C.purple,'4 6');
    function path(from,to,color){
      if(to<=from)return '';let parts=[],previous=null;
      for(let i=0;i<=550;i++){
        const a=from+(to-from)*i/550,v=fn(a);
        if(v===null||!Number.isFinite(v)||Math.abs(v)>scale*1.03){previous=null;continue;}
        parts.push((previous===null?'M':'L')+x(a).toFixed(2)+' '+y(v).toFixed(2));previous=a;
      }
      return '<path fill="none" stroke="'+color+'" stroke-width="2.7" d="'+parts.join(' ')+'"/>';
    }
    if(curve)svg+=path(Math.max(lo,span[0]),Math.min(hi,span[1]),C.teal);
    if(other)svg+=path(Math.max(lo,other[0]),Math.min(hi,other[1]),C.purple);
    if(ruler!==null)svg+=seg(30,y(ruler),480,y(ruler),C.orange)+ (interactive?mark(460,y(ruler),'ruler',u.t('上下拖動水平尺','Drag the ruler vertically')):'');
    dots.forEach(a=>{const v=fn(a);svg+=seg(x(a),119,x(a),y(v),C.purple,'3 3')+'<circle cx="'+x(a)+'" cy="'+y(v)+'" r="4" fill="'+C.purple+'"/>';});
    guesses.forEach((a,i)=>{svg+=mark(x(a),190,'guess'+i,u.t('移動猜測角','Move a candidate angle'));});
    if(cursor!==null){
      const v=fn(cursor);if(v!==null&&Math.abs(v)<=scale)svg+=seg(x(cursor),119,x(cursor),y(v),C.orange)+'<circle cx="'+x(cursor)+'" cy="'+y(v)+'" r="4" fill="'+C.teal+'"/>';
      svg+=mark(x(cursor),210,'cursor',u.t('沿橫軸移動','Move along the angle axis'));
    }
    return u.svg(svg,b('角度與函數值','Angle against function value'),515,232,'group');
  }
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const xAngle=(x,d)=>clamp(Math.round(d[0]+(x-30)/450*(d[1]-d[0])),d[0],d[1]);
  const traceDomain=[-180,540,true];
  const trace={title:b('圓周與函數軌跡','Trace a function from the circle'),initial:()=>({a:0,fn:'sin',span:[0,0],pin:null}),
    act(s,k,v){if(k==='fn')return {...this.initial(),fn:v,a:s.a,span:[s.a,s.a]};if(k==='pin')return {...s,pin:s.pin?null:[...s.span]};
      const a=k==='a'?Q.readNumber(v):k==='jump'?s.a+Number(v):null;if(a===null)return s;
      const t=clamp(a,...traceDomain.slice(0,2));return {...s,a:t,span:[Math.min(s.span[0],t),Math.max(s.span[1],t)]};},
    move(s,k,p){return this.act(s,'a',k==='ray'?Q.rotMove(s,k,p).a:xAngle(p[0],traceDomain));},
    render(s,u){const full=u.visible('curve'),tan=s.fn==='tan';
      const fig=Q.circle(s,u,{})+graph(u,traceDomain,a=>value(s.fn,a),{span:full?traceDomain:s.span,poles:tan&&u.visible('domain'),cursor:s.a,other:s.pin})+
        (u.visible('period')?form(u,'period','T = '+(tan?'180':'360')+'°'):'')+(u.visible('value')?form(u,'value',name(s.fn)+'　'+Q.ratioText(s.fn,s.a,u)):'')+
        (u.visible('domain')?note(u,tan?'θ ≠ 90° + 180°k（k 為整數），值域為全體實數。':'任何角均有定義；值域 [−1, 1]。',tan?'θ ≠ 90° + 180°k for integer k. Every real output is possible.':'Defined at every angle. Range [−1, 1].'):'');
      return G.workspace(fig,sel(u,'fn',b('追蹤函數','Trace function'),s.fn,options(funcs))+Q.angleField(s,u)+row(u.button('jump','+180°',180),u.button('jump','+360°',360),u.button('pin',s.pin?b('移除參照','Remove pin'):b('保留軌跡','Pin trace')))+row(rev(u,'curve','完整曲線','Full curve'),rev(u,'value','此點讀數','Read point'),rev(u,'period','最小正周期','Least positive period'),rev(u,'domain','定義域與值域','Domain and range')));}
  };
  const kinds=['sin θ','cos θ','cos² θ','1/(a + cos θ)'];
  const extrem={title:b('變換與極值','Transformations and extrema'),initial:()=>({kind:0,a:2,b:-3,angle:0}),
    act(s,k,v){if(k==='kind')return {...s,kind:+v,a:+v===3?3:s.a};return {...s,[k]:Number(v)};},
    move(s,k,p){return {...s,angle:xAngle(p[0],domains[0])};},
    render(s,u){const base=a=>Q.trig(s.kind===0?'sin':'cos',a),f=a=>s.kind===3?1/(s.a+base(a)):s.a+s.b*(s.kind===2?base(a)**2:base(a));
      const limits=[0,90,180,270].map(f),min=Math.min(...limits),max=Math.max(...limits),scale=Math.max(1,Math.ceil(Math.max(Math.abs(min),Math.abs(max))));
      return G.workspace(graph(u,domains[0],f,{scale,cursor:s.angle})+(u.visible('ext')?form(u,'ext','min ≈ '+Q.short(min)+'　 max ≈ '+Q.short(max)):'')+
        (u.visible('per')?note(u,s.kind!==3&&s.b===0?'常數函數沒有最小正周期。':'最小正周期為 '+(s.kind===2?180:360)+'°。',s.kind!==3&&s.b===0?'A constant has no least positive period.':'Least positive period is '+(s.kind===2?180:360)+'°.'):''),
        sel(u,'kind',b('函數','Function'),s.kind,kinds.map((v,i)=>[i,i===3?v:'a + b '+v]))+u.range('a','a',s.a,s.kind===3?2:-4,6,1)+(s.kind!==3?u.range('b','b',s.b,-5,5,1):'')+row(rev(u,'ext','揭示極值','Reveal extrema'),rev(u,'per','揭示周期','Reveal period')));}
  };
  function feedback(s,u){
    const roots=solve(s.fn,s.required,domains[s.d]),remaining=roots.slice();let extra=0;
    for(const a of s.guesses){
      const at=remaining.findIndex(root=>Math.abs(root-a)<=1);
      if(at<0||(!domains[s.d][2]&&a===domains[s.d][1])||value(s.fn,a)===null)extra++;
      else remaining.splice(at,1);
    }
    return note(u,'按原方程核對（容許 ±1°）：命中 '+(roots.length-remaining.length)+'，漏掉 '+remaining.length+'，多出 '+extra+'。檢查區間端點、相切及無定義的位置。','Checking the original equation (within ±1°): '+(roots.length-remaining.length)+' matched, '+remaining.length+' missing, '+extra+' extra. Check interval endpoints, tangencies and undefined points.');
  }
  const ruler={title:b('水平尺與所有交點','Ruler and intersections'),initial:()=>({fn:'sin',required:.5,ruler:0,d:0,guesses:[]}),
    act(s,k,v){if(k==='d')return {...s,d:+v,guesses:[]};if(k==='add')return {...s,guesses:[...s.guesses,domains[s.d][0]+45]};
      if(k==='remove')return {...s,guesses:s.guesses.slice(0,-1)};return {...s,[k]:k==='fn'?v:Number(v)};},
    move(s,k,p){if(k==='ruler')return {...s,ruler:clamp(Math.round((119-p[1])/48*100)/100,-2,2)};const guesses=s.guesses.slice();guesses[+k.slice(5)]=xAngle(p[0],domains[s.d]);return {...s,guesses};},
    render(s,u){const d=domains[s.d],roots=solve(s.fn,s.ruler,d),fig=graph(u,d,a=>value(s.fn,a),{ruler:s.ruler,poles:s.fn==='tan',guesses:s.guesses,dots:u.visible('dots')?roots:[]});
      return G.workspace(fig+(u.visible('level')?form(u,'level','y = '+s.required):'')+(u.visible('read')?form(u,'read','y = '+s.ruler+'　 θ ≈ '+setText(roots)):''),
        form(u,'given',name(s.fn)+(s.required<0?' + '+(-s.required):' − '+s.required)+' = 0　 '+domainText(d))+sel(u,'fn',b('原曲線','Original curve'),s.fn,[...funcs,'sum'].map(v=>[v,name(v)]))+domainControl(s,u)+u.range('required',b('方程的目標值','Equation target'),s.required,-2,2,.1)+u.range('ruler',b('水平尺高度','Ruler height'),s.ruler,-2,2,.01)+row(u.button('add',b('加入猜測角','Add candidate')),u.button('remove',b('移除最後猜測','Remove last candidate')))+row(rev(u,'level','方程要求的水平尺','Required ruler level'),rev(u,'verify','核對猜測角','Check my estimates'),rev(u,'dots','目前交點','Current intersections'),rev(u,'read','讀出全部角度','Read all angles'))+(u.visible('verify')?feedback(s,u):''));}
  };
  function algebra(factor=false){return {title:factor?b('提取公因式會保留哪些解？','Which roots survive factoring?'):b('用參考角建立各解','Construct solutions from a reference angle'),initial:()=>({a:60,fn:'cos',target:-.5,d:0,quad:[],op:'factor',k:2}),
    act(s,key,v){if(key==='quad')return {...s,quad:s.quad.includes(+v)?s.quad.filter(n=>n!==+v):[...s.quad,+v]};if(key==='fn'||key==='op')return {...s,[key]:v};const n=Q.readNumber(v);return n===null?s:{...s,[key]:n};},
    move:Q.rotMove,render(s,u){const d=domains[s.d],basic=solve(factor?'cos':s.fn,factor?1/s.k:s.target,d),zero=solve('sin',0,d),roots=factor&&s.op==='factor'?[...new Set([...basic,...zero])].sort((a,b)=>a-b):basic,ref=Math.min(Q.mod(s.a,180),180-Q.mod(s.a,180)),marks=s.quad.map(i=>[ref,180-ref,180+ref,360-ref][i]);
      const eqn=factor?s.k+' sin θ cos θ = sin θ':name(s.fn)+' = '+s.target;
      const v=factor?s.k*Q.trig('sin',s.a)*Q.trig('cos',s.a)-Q.trig('sin',s.a):Q.trig(s.fn,s.a);
      return G.workspace(Q.circle(s,u,{marks:u.visible('roots')?roots:marks,projections:u.visible('reference')})+
        (u.visible('rule')?form(u,'rule',factor?(s.op==='factor'?'sin θ ('+s.k+' cos θ − 1) = 0':'cos θ = 1/'+s.k+'　 (sin θ ≠ 0)'):'θᵣ ≈ '+(basic.length?Q.short(Math.min(Q.mod(basic[0],180),180-Q.mod(basic[0],180))):'∅')+'°'):'')+
        (u.visible('roots')?form(u,'roots','θ ≈ '+setText(roots)):'')+(u.visible('check')?form(u,'check','θ = '+s.a+'°　 L − R '+(v===null?u.t('無定義','undefined'):'≈ '+Q.short(factor?v:v-s.target))):''),
        form(u,'eq',eqn+'　 '+domainText(d))+domainControl(s,u)+(factor?u.range('k','k',s.k,1,5,1)+sel(u,'op',b('方法','Operation'),s.op,[['factor',b('提取 sin θ','Factor sin θ')],['divide',b('兩邊除以 sin θ','Divide by sin θ')]]):
        sel(u,'fn',b('比值','Ratio'),s.fn,options(funcs))+u.range('target',b('目標值','Target'),s.target,-2,2,.1)+row(...['I','II','III','IV'].map((q,i)=>u.button('quad',(s.quad.includes(i)?'✓ ':'')+q,i))))+Q.angleField(s,u)+row(rev(u,'reference','顯示投影','Show projections'),rev(u,'rule',factor?'顯示等式':'求參考角',factor?'Show the equation':'Find reference angle'),rev(u,'roots','顯示解集','Show solutions'),rev(u,'check','代回原式','Check original equation')));}
  };}
  root.S4TrigGraphs={trace,extrem,ruler,algebra,graph,solve,value,domainText,domains,setText};
})(globalThis);
