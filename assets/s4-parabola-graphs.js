(function(root){
  'use strict';
  const T=root.S4LineTools,{G,P,C,b,q,eq,str,val,neg,mul,div,add,sub,fmt,note,field,row,rev,ev,form}=T;
  const label=(s,u)=>u.math(fmt(s));
  const exact=v=>q(v)&&Math.abs(val(v))<=100&&q(v)[1]<=10000n;
  const coefficient=(f)=>T.expression(f,['x²','x','']);
  const at=(f,x)=>add(mul(add(mul(f[0],x),f[1]),x),f[2]);
  function metrics(f,t=0){
    const [a,b,c]=f,ct=sub(c,t);
    if(eq(a,0))return {kind:eq(b,0)?'constant':'linear',all:eq(b,0)&&eq(ct,0),roots:eq(b,0)?[]:[val(div(neg(ct),b))]};
    const h=div(neg(b),mul(2,a)),k=at(f,h),D=sub(mul(b,b),mul(4,mul(a,ct)));
    const radius=D[0]>0n?Math.sqrt(val(D))/(2*Math.abs(val(a))):0;
    return {kind:'quadratic',h,k,D,roots:D[0]<0n?[]:D[0]===0n?[val(h)]:[val(h)-radius,val(h)+radius]};
  }
  function path(v,f,color=C.blue,dashed=false,interval=null){
    const l=interval?Math.max(v.bounds.xmin,interval[0]):v.bounds.xmin;
    const r=interval?Math.min(v.bounds.xmax,interval[1]):v.bounds.xmax;
    if(l>r)return '';
    const mid=(l+r)/2;
    const [a,b,c]=f.map(val),y=x=>(a*x+b)*x+c;
    // The quadratic Bézier control ordinate is the intersection of the endpoint tangents.
    const controlY=y(l)+(mid-l)*(2*a*l+b);
    const p=(x,y)=>v.point([x,y]).join(' ');
    return '<path d="M '+p(l,y(l))+' Q '+p(mid,controlY)+' '+p(r,y(r))+'" fill="none" stroke="'+color+'" stroke-width="2.8"'+(dashed?' stroke-dasharray="6 4"':'')+'/>';
  }
  const point=(name,xy,drag,color=C.teal)=>({name,p:xy,drag,color});
  const init=()=>({a:'2',b:'-8',c:'6',guess:'0',step:'1',pin:null,fitPoints:null,message:''});
  const model=s=>[s.a,s.b,s.c];
  const view=s=>s.fitPoints?P.fit(s.fitPoints):T.frame(.85);
  const snap=(v,p)=>v.world(p).map(n=>String(G.clamp(Math.round(n*10)/10,-100,100)));
  function fit(s,f,t=0){
    const m=metrics(f,t),points=[[0,0],[0,val(f[2])],...m.roots.map(x=>[x,val(t)])];
    if(m.h)points.push([val(m.h),val(m.k)]);
    if(points.flat().some(x=>Math.abs(x)>250))return {...s,message:'far'};
    return {...s,fitPoints:points,message:''};
  }
  
  function diagram(s,u,f,marks,extras='',title=b('二次函數圖像','Graph of the given function')){
    const v=view(s),inView=marks.filter(m=>T.inside(v,m.p)),out=marks.filter(m=>!T.inside(v,m.p)).map(m=>m.name);
    const scene=(s.pin?path(v,s.pin,C.purple,true):'')+(f?path(v,f,C.blue,false,s.restricted?[val(s.min),val(s.max)]:null):'')+extras;
    return u.svg(P.grid(v)+scene+P.pointMarks(v,inView,u),title,P.W,P.H,'group')+
      (out.length?note(u,'圖外標記：'+out.join(', '),'Outside this view: '+out.join(', ')):'');
  }
  const display=n=>G.number(G.round(n,5));
  function readRoots(u,m,t){
    if(m.all)return ev(u,'roots','所有 x 都令函數值等於 '+str(t)+'。','Every x gives output '+str(t)+'.');
    if(!m.roots.length)return ev(u,'roots','沒有實數交點。','There are no real intersections.');
    return ev(u,'roots',(m.roots.length===1?'一個交點':'兩個交點')+'，橫坐標（近似值） '+m.roots.map(display).join(', ')+'。',(m.roots.length===1?'One intersection':'Two intersections')+'; approximate x-coordinate(s): '+m.roots.map(display).join(', ')+'.');
  }
  const zoomButtons=(s,u)=>row(u.button('pin',s.pin?b('清除參照曲線','Clear reference'):b('固定曲線作比較','Pin curve')),u.button('fit',b('顯示所有特徵','Fit features')),u.button('normal',b('標準比例','Standard scale')));
  const error=(s,u)=>s.message==='far'?note(u,'特徵超出縮放範圍，仍可揭示數值。','Features exceed the display range; their values can still be revealed.'):s.message==='number'?note(u,'輸入絕對值不超過 100、分母不超過 10000 的有理數。','Enter a rational with magnitude at most 100 and denominator at most 10000.'):'';
  function controls(s,k,v,f,t=0){
    if(k==='pin')return {...s,pin:s.pin?null:f.map(str),message:''};
    if(k==='normal')return {...s,fitPoints:null,message:''};
    if(k==='fit')return fit(s,f,t);
    return exact(v)?{...s,[k]:str(v),message:''}:{...s,message:'number'};
  }
  const standard={title:b('比較一般式的圖像','Compare graphs in standard form'),initial:init,fromDragStart:true,
    act(s,k,v){if(k==='case')return {...s,a:v==='linear'?'0':'2',b:'-8',c:({two:'6',touch:'8',none:'10',linear:'6'})[v],message:''};return controls(s,k,v,model(s));},
    move(s,k,p){const [x,y]=snap(view(s),p);return this.act(s,k,k==='c'?y:x);},
    render(s,u){const f=model(s),m=metrics(f),v=view(s),quad=m.kind==='quadratic';
      const marks=[point('P',[val(s.guess),0],'guess',C.orange),point('C',[0,val(s.c)],'c')];
      let extra='',results='';
      if(u.visible('axis')&&quad){extra+=T.line(v,[1,0,neg(m.h)],C.purple,'5 3');results+=form(u,'axis','x = '+str(m.h));}
      if(u.visible('vertex')&&quad){marks.push(point('V',[val(m.h),val(m.k)]));results+=ev(u,'vertex',(val(s.a)>0?'最小值 ':'最大值 ')+str(m.k)+'，在 x = '+str(m.h)+' 時出現。',(val(s.a)>0?'Minimum ':'Maximum ')+str(m.k)+' at x = '+str(m.h)+'.');}
      if(u.visible('mirror')&&quad){const left=sub(m.h,s.step),right=add(m.h,s.step),y=at(f,left);marks.push(point('U',[val(left),val(y)]),point('W',[val(right),val(y)]));results+=form(u,'mirror','f('+str(left)+') = f('+str(right)+') = '+str(y));}
      if(u.visible('y'))results+=form(u,'y','f(0) = '+str(s.c));
      if(u.visible('d')&&quad)results+=form(u,'d','Δ = b² − 4ac = '+str(m.D));
      if(u.visible('roots')){m.roots.forEach((x,i)=>marks.push(point('R'+(i+1),[x,0],null,C.orange)));results+=readRoots(u,m,0);}
      const chart=label('f(x) = '+coefficient(f),u)+diagram(s,u,f,marks,extra)+results;
      let panel=note(u,'拖 C 只改變常數，並把 P 移到你預測的交點。曲線哪些特徵保持不變？','Drag C to change only the constant. Move P to a predicted crossing. What stays fixed?')+row(...['a','b','c'].map(k=>field(k,k,s[k])))+row(field('guess',u.t('預測橫坐標 P','Predicted x-coordinate P'),s.guess),field('step',u.t('對稱探針距離','Probe offset'),s.step))+
        row(...[['two','穿越','Cross'],['touch','相切','Touch'],['none','沒有相交','Miss'],['linear','a = 0','a = 0']].map(([k,z,e])=>u.button('case',b(z,e),k)));
      if(!quad)panel+=note(u,'a = 0，現在是'+(m.kind==='linear'?'一次':'常數')+'函數。','With a = 0 this is a '+m.kind+' function.');
      panel+=row(...[['axis','對稱軸','Axis'],['vertex','頂點及最值','Vertex and optimum'],['mirror','對稱探針','Mirror probes'],['y','縱截距','Y-intercept'],['roots','橫截距','X-intercepts'],['d','判別式','Discriminant']].filter(a=>quad||['roots','y'].includes(a[0])).map(a=>rev(u,...a)))+zoomButtons(s,u)+error(s,u);
      return G.workspace(chart,panel);
    }};
  const vi=()=>({h:'-1',k:'3',dx:'1',dy:'-2',pin:null,fitPoints:null,message:''});
  function vertexData(s){
    if(eq(s.dx,0))return {f:null,kind:eq(s.dy,0)?'underdetermined':'impossible'};
    const a=div(s.dy,mul(s.dx,s.dx)),h=s.h,k=s.k;
    return {kind:eq(a,0)?'constant':'quadratic',a,f:[a,mul(-2,mul(a,h)),add(mul(a,mul(h,h)),k)]};
  }
  const vertex={title:b('用兩點塑造拋物線','Shape a parabola with two handles'),initial:vi,fromDragStart:true,
    act(s,key,value){const {f}=vertexData(s);
      if(key==='unit'){const {a}=vertexData(s);return {...s,dx:'1',dy:a?str(a):s.dy,message:''};}
      if((key==='fit'||key==='pin')&&!f)return s;
      return controls(s,key,value,f);
    },
    move(s,id,p){const [x,y]=snap(view(s),p);
      if(id==='V')return {...s,h:x,k:y};
      if(id==='W')return {...s,dx:str(sub(x,s.h)),dy:str(sub(y,s.k))};
      return s;},
    render(s,u){const d=vertexData(s),v=view(s),w=[add(s.h,s.dx),add(s.k,s.dy)];
      const marks=[point('V',[val(s.h),val(s.k)],'V'),point('W',w.map(val),'W',C.orange)];
      let extra='',res='';const quad=d.kind==='quadratic';
      if(quad&&u.visible('axis')){extra=T.line(v,[1,0,neg(s.h)],C.purple,'4 4');res+=form(u,'axis','x = '+s.h);}
      if(quad&&u.visible('opt'))res+=ev(u,'opt',(val(d.a)>0?'最小值 ':'最大值 ')+s.k+'，橫坐標 '+s.h,(val(d.a)>0?'Minimum ':'Maximum ')+s.k+' at x = '+s.h);
      if(quad&&u.visible('mirror')){marks.push(point('W′',[val(sub(s.h,s.dx)),val(w[1])],null,C.purple));res+=form(u,'mirror','f('+str(w[0])+') = f('+str(sub(s.h,s.dx))+') = '+str(w[1]));}
      if(d.f&&u.visible('expanded'))res+=form(u,'expanded','a = '+str(d.a)+'　 f(x) = '+coefficient(d.f));
      if(d.f&&u.visible('roots')){const m=metrics(d.f);res+=readRoots(u,m,0);m.roots.forEach((x,i)=>marks.push(point('R'+(i+1),[x,0],null,C.orange)));}
      let ctl=note(u,'拖 V 平移圖像；把 W 移到另一側或改變其高度。哪些操作會改變開口？','Drag V to translate the graph. Move W across the axis or change its height. Which moves change the opening?')+
        row(field('h','h',s.h),field('k','k',s.k))+row(field('dx','W: Δx',s.dx),field('dy','W: Δy',s.dy))+u.button('unit',b('令 Δx = 1','Set Δx = 1'));
      if(!d.f)ctl+=ev(u,'singular',d.kind==='underdetermined'?'兩點重合，沒有唯一的 a。':'同一輸入有兩個輸出，沒有相符的拋物線。',d.kind==='underdetermined'?'Coincident constraints leave a undetermined.':'Two different outputs at one input are inconsistent.');
      if(d.kind==='constant')ctl+=ev(u,'constant','a = 0，圖像成為水平線。','For a = 0 the graph is a horizontal line.');
      ctl+=row(...[['axis','對稱軸','Axis'],['opt','最值','Optimum'],['mirror','對稱點','Mirror point'],['expanded','展開式','Standard form'],['roots','橫截距','X-intercepts']].filter(a=>quad||d.f&&['expanded','roots'].includes(a[0])).map(a=>rev(u,...a)))+zoomButtons(s,u)+error(s,u);
      return G.workspace(label('y = a(x − h)² + k',u)+diagram(s,u,d.f,marks,extra)+res,ctl);
    }};
  const reconstruct={title:b('由零點與最值重建','Reconstruct from zeros and an optimum'),fromDragStart:true,
    initial:()=>({r1:'-3',r2:'1',k:'8',guess:'1',given:false,pin:null,fitPoints:null,message:''}),
    act(s,key,v){if(key==='given')return {...s,given:!s.given};
      if(!exact(v))return {...s,message:'number'};
      return {...s,[key]:str(v),message:''};},
    move(s,key,p){const [x,y]=snap(view(s),p);if(key==='guessPoint'){
        const h=div(add(s.r1,s.r2),2),offset=sub(1,mul(sub(h,s.r1),sub(h,s.r1)));
        if(eq(offset,0))return s;
        const scale=div(y,offset);return exact(scale)?{...s,guess:str(scale)}:s;
      }return this.act(s,key,key==='k'?y:x);},
    render(s,u){const h=div(add(s.r1,s.r2),2),w=mul(sub(h,s.r1),sub(h,s.r2));
      const f=[s.guess,mul(neg(s.guess),add(s.r1,s.r2)),mul(s.guess,mul(s.r1,s.r2))];
      const probeX=add(h,1),probeY=at(f,probeX),v=view(s);
      const marks=[point('A',[val(s.r1),0],'r1'),point('B',[val(s.r2),0],'r2'),point('W',[val(probeX),val(probeY)],eq(add(w,1),0)?null:'guessPoint',C.orange)];
      if(s.given)marks.push(point('K',[val(h),val(s.k)],'k',C.purple));
      let res='';
      if(u.visible('axis'))res+=form(u,'axis','x = ('+s.r1+' + ('+s.r2+')) ÷ 2 = '+str(h));
      if(u.visible('check')){const matches=!eq(s.guess,0)&&(!s.given||eq(at(f,h),s.k));
        res+=ev(u,'check',matches?'目前曲線滿足已給的條件。':'目前曲線未滿足全部條件。',matches?'The current curve meets the given conditions.':'The current curve fails at least one condition.');}
      if(u.visible('scale')){
        if(!s.given)res+=ev(u,'scale','只給零點時，每個非零 a 都可建立相符的拋物線。','With only the zeros given, every nonzero scale produces an admissible parabola.');
        else if(eq(w,0))res+=ev(u,'scale',eq(s.k,0)?'兩個零點重合且最值為零；非零 a 仍未確定。':'重根的頂點高度必須為零，條件不相容。',eq(s.k,0)?'A repeated zero gives optimum zero at every nonzero scale.':'A repeated zero requires optimum zero, so the conditions conflict.');
        else if(eq(s.k,0))res+=ev(u,'scale','兩個不同零點之間的頂點不能也在 x 軸上。','With distinct zeros the vertex cannot also lie on the x-axis.');
        else res+=form(u,'scale','a = ('+s.k+') ÷ ('+str(w)+') = '+str(div(s.k,w)));
      }
      const chart=label('y = a(x − ('+s.r1+'))(x − ('+s.r2+'))',u)+diagram(s,u,f,marks,s.given?T.line(v,[0,1,neg(s.k)],C.purple,'5 3'):'')+res;
      const ctl=note(u,'固定兩個橫截距，改變 a。你需要多一項甚麼資料，才能確定唯一一條拋物線？','Keep the two intercepts fixed and vary a. What extra information would determine one parabola?')+
        row(field('r1','A: x',s.r1),field('r2','B: x',s.r2),field('guess',u.t('試作 a','Proposed a'),s.guess))+
        row(u.button('given',s.given?b('收起已知最值','Remove optimum condition'):b('加入已知最值','Supply optimum condition')),s.given?field('k',u.t('已知最值','Given optimum'),s.k):'')+
        row(rev(u,'axis','對稱軸','Axis'),rev(u,'check','檢驗試作','Test construction'),rev(u,'scale','確定 a','Determine scale'))+error(s,u);
      return G.workspace(chart,ctl);
    }};
  const ri=()=>({a:'1',h:'1',k:'-2',d:'-2',target:'0',left:'-2',right:'2',count:'',restricted:false,min:'0',max:'4',pin:null,fitPoints:null,message:''});
  const rule=s=>[s.a,mul(-2,mul(s.a,s.h)),add(s.k,mul(s.a,mul(s.h,s.h)))];
  const ruler={title:b('移動水平尺解方程','Solve with a movable level'),initial:ri,fromDragStart:true,
    act(s,key,value){
      if(key==='flip')return {...s,a:str(neg(s.a)),k:str(neg(s.k)),message:''};
      if(key==='restrict')return {...s,restricted:!s.restricted,message:''};
      if(key==='count')return {...s,count:value};
      if(['min','max'].includes(key)&&exact(value)&&
        (key==='min'?val(value)>val(s.max):val(value)<val(s.min)))return {...s,message:'interval'};
      return controls(s,key,value,rule(s),s.target);
    },
    move(s,id,p){const [x,y]=snap(view(s),p);return this.act(s,id,id==='target'?y:x);},
    render(s,u){const f=rule(s),v=view(s),m=metrics(f,s.target);
      if(s.restricted)m.roots=m.roots.filter(x=>x>=val(s.min)&&x<=val(s.max));
      const marks=[point('T',[v.bounds.xmin*.7,val(s.target)],'target',C.purple),point('P',[val(s.left),0],'left',C.orange),point('Q',[val(s.right),0],'right',C.orange)];
      if(s.restricted){
        const ends=eq(s.min,s.max)?[s.min]:[s.min,s.max];
        ends.forEach((x,i)=>marks.push(point(i?'B':'A',[val(x),val(at(f,x))],null,C.blue)));
      }
      let extra=T.line(v,[0,1,neg(s.target)],C.purple),res='';
      if(u.visible('height'))res+=form(u,'height','f(x) = '+str(neg(s.d))+'　 '+(eq(s.target,neg(s.d))?'✓':'≠ '+s.target));
      if(u.visible('hits'))m.roots.forEach((x,i)=>{marks.push(point('R'+(i+1),[x,val(s.target)],null,C.teal));extra+=G.line(v,[x,0],[x,val(s.target)],C.teal,1.8,'4 3');});
      if(u.visible('estimate')&&s.count!==''&&Number(s.count)!==m.roots.length)
        res+=ev(u,'count','預測的根數不符。沿允許的圖像範圍數交點。','The predicted count differs. Count crossings on the admitted part of the curve.');
      if(u.visible('estimate')){
        const expected=m.roots.map(n=>Math.round(n*10)/10),given=[s.left,s.right].map(val);
        const matched=expected.length===1?given.some(n=>n===expected[0]):expected.length===2&&expected.every(n=>given.includes(n));
        res+=ev(u,'estimate',!eq(s.target,neg(s.d))?'先檢查水平尺的高度。':expected.length===0?'此高度沒有交點，無須放置估計點。':matched?'估計點吻合至最接近 0.1。':'再看交點，沿垂直方向讀取橫坐標。',!eq(s.target,neg(s.d))?'First check the ruler height.':expected.length===0?'No crossing at this level; no markers are required.':matched?'Your estimates agree to the nearest tenth.':'Check each crossing and read vertically down to the x-axis.');
      }
      if(u.visible('values')){const values=m.roots.map(n=>G.number(Math.round(n*10)/10)).join(', ');res+=ev(u,'values','水平尺 y = '+s.target+' 的讀數（最接近 0.1）：'+(m.all?'所有實數':values||'無')+'。',
        'Readings for the ruler at y = '+s.target+' (nearest 0.1): '+(m.all?'all real numbers':values||'none')+'.');}
      const ctl=note(u,'先把 T 拖到所需高度，再把 P、Q 放在估計的橫坐標。比較水平尺的高度與方程的解。','Set T to the required height, then move P and Q to the estimated x-values. Compare the ruler height with the equation’s solutions.')+
        row(field('target',u.t('水平尺 y','Ruler y'),s.target),field('d','d',s.d))+row(field('left','P: x',s.left),field('right','Q: x',s.right))+
        u.select('count',b('預測根的數目','Predict the number of roots'),s.count,[['',b('未選擇','Choose')],['0','0'],['1','1'],['2','2']])+
        row(u.button('restrict',s.restricted?b('回到全實數','Use all real inputs'):b('限制定義域','Restrict domain')),s.restricted?field('min','x min',s.min)+field('max','x max',s.max):'')+
        (s.message==='interval'?note(u,'左端點須小於或等於右端點。','The left endpoint must not exceed the right endpoint.'):'')+
        row(u.button('flip',b('反轉函數值','Reflect outputs')),rev(u,'height','所需高度','Required height'),rev(u,'hits','交點與投影','Show crossings and projections'),rev(u,'estimate','檢驗 P、Q','Test P and Q'),rev(u,'values','讀數','Show readings'))+zoomButtons(s,u)+error(s,u);
      return G.workspace(label('f(x) = '+coefficient(f)+'　 f(x) '+(val(s.d)<0?'− ':'+ ')+str(val(s.d)<0?neg(s.d):s.d)+' = 0',u)+diagram(s,u,f,marks,extra)+res,ctl);
    }};
  function setOK(raw,values){
    const text=String(raw??'').normalize('NFKC').trim().replace(/^\{(.*)\}$/,'$1');
    if(!values.length)return ['none','無','沒有','∅','{}'].includes(text.toLowerCase());
    const xs=text.split(/[,、]/).map(q);
    return xs.every(Boolean)&&values.every(v=>xs.some(x=>eq(x,v)))&&xs.every(x=>values.some(v=>eq(x,v)));
  }
  const yn=(values,answers)=>Array.isArray(values)&&values.length===answers.length&&values.every((s,i)=>eq(s,answers[i]));
  const comma=b('所有橫坐標（用逗號分隔；沒有填 none）','All x-values (comma-separated; enter none if empty)');
  function practice(section,r,level,variant=T.rnd(r,0,1)){
    const random=(l,h)=>T.rnd(r,l,h),a=T.pick(r,[-3,-2,-1,1,2,3]),h=random(-4,4),k=random(-4,4),step=random(1,3);
    const f=[a,-2*a*h,k+a*h*h],fx=coefficient(f),vertexText=a+'(x − ('+h+'))² + ('+k+')',vertexPair='('+h+', '+k+')';
    const start={pin:null,fitPoints:[[h,k],[h+step,k+a*step*step],[h-step,k+a*step*step],[0,0]]};
    let prompt,fields,answers,solution,grade,figure,topic;
    const basicFig=(curve,marks,levelLine)=>u=>{const v=view(start),extra=levelLine===undefined?'':T.line(v,[0,1,-levelLine],C.orange,'5 3');return diagram(start,u,curve,marks,extra);};
    if(section===1&&level===0){
      topic=b('開口與截距','Opening and intercept');const x=variant?1:0;
      prompt=b('圖像為 f(x) = '+fx+'。填入開口方向（上/下）及 f('+x+')。','For f(x) = '+fx+', give the opening (up/down) and f('+x+').');
      fields=[b('開口','Opening'),['f('+x+')','f('+x+')']];figure=basicFig(f,[]);answers=[a>0?'up':'down',str(at(f,x))];
      grade=xs=>[answers[0],a>0?'上':'下',a>0?'向上':'向下'].includes(String(xs[0]).trim().toLowerCase())&&eq(xs[1],answers[1]);
      solution=b('a = '+a+' 決定開口；代入橫坐標得 '+answers[1]+'。','The leading coefficient '+a+' fixes the opening. Substitution gives '+answers[1]+'.');
    }else if(section===1&&level===1){
      const c=variant?k+a*(h*h):a*(h*h-step*step);
      const F=[a,-2*a*h,c],v=c-a*h*h;topic=b('頂點與對稱軸','Vertex and axis');
      prompt=b('y = '+coefficient(F)+'。求對稱軸的橫坐標，再求頂點的縱坐標。','For y = '+coefficient(F)+', give the x-value of the axis, then the y-value of the vertex.');
      fields=[['x','x'],['y','y']];answers=[h,v];figure=basicFig(F,[]);solution=b('對稱軸為 x = '+h+'，代入得 y = '+v+'。','The axis is x = '+h+'; direct substitution gives y = '+v+'.');
    }else if(section===1){
      const constant=step*step*(variant?4:1),lead=variant?1:4,mag=4*step;
      prompt=b('y = '+(lead===1?'':lead)+'x² + px + '+constant+' 與 x 軸相切。求所有 p，以逗號分隔。','The graph of y = '+(lead===1?'':lead)+'x² + px + '+constant+' is tangent to the x-axis. List all values of p separated by commas.');
      fields=[['p','p']];answers=[-mag+', '+mag];grade=xs=>setOK(xs[0],[-mag,mag]);topic=b('相切條件','Tangency condition');solution=b('相切要求 p² = '+mag*mag+'，故 p = ±'+mag+'。','Tangency requires p² = '+mag*mag+', so p = ±'+mag+'.');
    }else if(section===2&&level===0){
      topic=b('讀出頂點及軸','Read vertex and axis');prompt=b('y = '+vertexText+'。填入頂點的兩個坐標。','For y = '+vertexText+', give the two coordinates of its vertex.');
      fields=[['x','x'],['y','y']];answers=[h,k];figure=basicFig(f,[]);solution=b('當平方項為零，得到 V'+vertexPair+'。','The squared term vanishes at V'+vertexPair+'.');
    }else if(section===2&&level===1){
      topic=b('連結兩種形式','Link two forms');prompt=b('將 y = '+vertexText+' 寫成 ax² + bx + c，求 b 和 c。','Write y = '+vertexText+' in standard form ax² + bx + c. Find b and c.');
      fields=[['b','b'],['c','c']];answers=[f[1],f[2]];solution=b('展開後 y = '+fx+'。','Expansion gives y = '+fx+'.');
    }else if(section===2){
      const scale=T.pick(r,['1/2','-1/2','2','-3']),vertexK=neg(mul(scale,step*step)),knownY=add(vertexK,mul(scale,4));
      const given=variant?'V'+T.pair([h,vertexK])+', W'+T.pair([h+2,knownY]):'x₁ = '+(h-step)+', x₂ = '+(h+step)+', y(V) = '+str(vertexK);
      prompt=b('拋物線的資料為 '+given+'。以 y = a(x − h)² + k 表示，求 a、h、k。','A parabola has '+given+'. Find a, h and k in y = a(x − h)² + k.');
      fields=[['a','a'],['h','h'],['k','k']];answers=[scale,h,str(vertexK)];topic=b('重建拋物線','Reconstruct a parabola');
      solution=b('對稱軸為 x = '+h+'，最值為 '+str(vertexK)+'。代入另一已知點得 a = '+scale+'。','The axis is x = '+h+' and the optimum is '+str(vertexK)+'. Substitute another given point to obtain a = '+scale+'.');
    }else{
      const delta=level===0?T.pick(r,[-1,0,1])*a:level===1?a*T.pick(r,[2,3,5]):a*step*step;
      const t=k+delta,ratio=delta/a,roots=ratio<0?[]:ratio===0?[h]:[h-Math.sqrt(ratio),h+Math.sqrt(ratio)],rounded=roots.map(x=>Math.round(x*10)/10);
      const nextHeight=k-a;
      topic=b('水平線的交點','Horizontal-line intersections');figure=basicFig(f,[],level===1?t:undefined);
      const testEq='f(x) '+(t>0?'− '+t:'+ '+Math.abs(t))+' = 0';
      if(level===0){
        prompt=b('圖示 f(x) = '+fx+'。解 '+testEq+' 應放水平尺在甚麼高度？有多少個實根？','The graph shows f(x) = '+fx+'. To solve '+testEq+', at what height should the ruler be? How many real roots are there?');
        fields=[b('水平尺高度','Ruler height'),b('實根個數','Number of real roots')];answers=[t,roots.length];
      }else{
        prompt=b('圖示 f(x) = '+fx+'。解 '+testEq+'，讀數取至最接近 0.1。'+(level===2?'再求 f(x) = '+nextHeight+' 的實根數目。':''),
          'The graph represents f(x) = '+fx+'. Solve '+testEq+' to the nearest 0.1.'+(level===2?' Then count the real solutions of f(x) = '+nextHeight+'.':''));
        fields=[comma];answers=[rounded.join(', ')];if(level===2){fields.push(b('第二式實根個數','Real roots of second equation'));answers.push(0);}
        grade=xs=>setOK(xs[0],rounded)&&(level!==2||eq(xs[1],0));
      }
      solution=b('水平尺須放在 y = '+t+'。代入頂點式得 (x − ('+h+'))² = '+str(div(delta,a))+'，有 '+roots.length+' 個交點。'+(level?'橫坐標約為 '+rounded.join(', ')+'。':'')+(level===2?'第二條尺在頂點不可達的一側，沒有交點。':''),
        'Set the ruler at y = '+t+'. Vertex form gives (x − ('+h+'))² = '+str(div(delta,a))+', with '+roots.length+' crossing(s).'+(level?' Approximate x-values: '+rounded.join(', ')+'.':'')+(level===2?' The second level is beyond the optimum and has no crossing.':''));
    }
    return {topic,prompt,fields,figure,answer:answers,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&(grade?grade(xs):yn(xs,answers)),solution,
      hint:section===3?b('先令 f(x) 單獨在等號的一邊，再讀交點的橫坐標。','Isolate f(x), then read the x-coordinates at that level.'):b('先確定對稱軸及已知點，再將它們代回給定的式子。','Identify the axis and given points, then substitute them into the given form.')};
  }
  const sections=[
    [1,'4.1-parabola-features',b('二次函數的圖像','Graphs of quadratic functions'),standard],
    [2,'4.2-vertex-form',b('頂點式','Vertex form'),vertex],
    [3,'4.3-graphical-solutions',b('圖解二次方程','Solving quadratic equations graphically'),ruler]
  ].map(([number,path,title,module])=>({number,path,title,modules:number===2?[module,reconstruct]:[module],practiceText:fmt,generate:(rng,level)=>practice(number,rng,level)}));
  function mock(rng=Math.random){return [[1,0],[1,2],[2,1],[2,2],[3,1],[3,2]].map(([n,l])=>{const q=practice(n,rng,l);return {source:'upper',info:{section:'4.'+n,topic:q.topic},q};});}
  (root.FormLabs||={}).s4||={};root.FormLabs.s4[4]={sections,chapterMock:mock};
  if(typeof module!=='undefined'&&module.exports)module.exports={metrics,at,vertexData,standard,vertex,ruler,practice,mock,rule};
})(globalThis);
