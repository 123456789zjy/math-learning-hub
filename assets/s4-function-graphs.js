(function(root){
  'use strict';
  const T=root.S4LineTools,{G,P,C,b,q,str,val,eq,mul,add,sub,field,form,rev,row,note,ev}=T;
  const names={zero:b('零函數','Zero function'),constant:b('常數函數','Constant function'),linear:b('一次函數','Linear function'),quadratic:b('二次函數','Quadratic function'),cubic:b('三次函數','Cubic function')};
  const keys=['cubic','quadratic','linear','constant'];
  const family=a=>keys[a.findIndex(c=>!eq(c,0))]||'zero';
  const value=(a,x)=>a.reduce((v,c)=>add(mul(v,x),c),0);
  const rule=a=>T.expression(a,['x³','x²','x','']);
  const graphView=s=>T.frame(Number(s.zoom)*.8);
  function path(v,fn,start,end,color,dashed=false){
    let data='';
    for(let i=0;i<=400;i++){const x=start+(end-start)*i/400,coords=v.point([x,fn(x)]);data+=(i?'L':'M')+coords.join(' ')+' ';}
    return '<path d="'+data+'" fill="none" stroke="'+color+'" stroke-width="2.6"'+(dashed?' stroke-dasharray="6 4"':'')+'/>';
  }
  const curve=(v,a,l,h,color,dash)=>{const [c3,c2,c1,c0]=a.map(val);return path(v,x=>((c3*x+c2)*x+c1)*x+c0,l,h,color,dash);};
  const makeGraph=()=>({a:['0','0','1','0'],x:'1/2',guess:'1',lo:'-2',hi:'2',zoom:'1',pinned:null,msg:''});
  const interval=(x,lo,hi)=>{const ge=sub(x,lo),le=sub(hi,x);return ge[0]>=0n&&le[0]>=0n;};
  function change(s,k,v){
    if(k==='pin')return {...s,pinned:s.pinned?null:{a:s.a.slice(),lo:s.lo,hi:s.hi}};
    if(k==='rule'){const examples={constant:[0,0,0,2],linear:[0,0,1,0],quadratic:[0,1,0,0],cubic:[1,0,0,0]};return {...s,a:examples[v].map(String)};}
    if(k==='zoom')return {...s,zoom:String(v)};
    if(k==='example')return {...makeGraph(),pinned:{a:['0','0','1','0'],lo:'-2',hi:'2'},a:['1','0','0','0']};
    if(!T.small(v)||Math.abs(val(v))>10)return {...s,msg:'range'};
    if(/^a[0-3]$/.test(k)){const a=s.a.slice();a[+k[1]]=str(v);return {...s,a,msg:''};}
    if(k==='lo'||k==='hi'){const lo=k==='lo'?str(v):s.lo,hi=k==='hi'?str(v):s.hi;if(sub(hi,lo)[0]<=0n)return {...s,msg:'interval'};
      return {...s,lo,hi,x:interval(s.x,lo,hi)?s.x:lo,msg:''};}
    if(k==='x'&&!interval(v,s.lo,s.hi))return {...s,msg:'interval'};
    if(k==='x'||k==='guess')return {...s,[k]:str(v),msg:''};return s;
  }
  const graph={title:b('由三點推測曲線','Predict the graph from three samples'),initial:makeGraph,act:change,
    move(s,k,p){const [x,y]=graphView(s).world(p);if(k==='guess')return change(s,'guess',String(G.clamp(Math.round(y*10)/10,-10,10)));
      if(k==='probe')return change(s,'x',String(G.clamp(Math.round(x*100)/100,val(s.lo),val(s.hi))));return s;},
    render(s,u){const v=graphView(s),mid=T.div(add(s.lo,s.hi),2),half=T.div(sub(s.hi,s.lo),4),xs=[sub(mid,half),mid,add(mid,half)],y=value(s.a,s.x);
      const marks=[{p:[s.x,0],drag:'probe',name:'x',color:C.orange},{p:[s.x,s.guess],drag:'guess',name:'P',color:C.teal}];
      if(u.visible('samples'))xs.forEach((x,i)=>marks.push({p:[x,value(s.a,x)],name:['A','B','C'][i],color:C.blue}));
      let extra=G.line(v,[val(s.x),v.bounds.ymin],[val(s.x),v.bounds.ymax],C.orange,1.2,'3 4');
      if(s.pinned)extra+=curve(v,s.pinned.a,val(s.pinned.lo),val(s.pinned.hi),C.purple,true);
      if(u.visible('curve'))extra+=curve(v,s.a,val(s.lo),val(s.hi),C.blue);
      if(u.visible('test'))marks.push({p:[s.x,y],name:'F',color:C.blue});
      let pic=T.draw(u,v,[],marks,b('有限區間內的函數圖像','Function on a closed interval'),extra)+u.math(T.fmt('f(x) = '+rule(s.a)+'　 '+s.lo+' ≤ x ≤ '+s.hi));
      pic+=u.math(T.fmt(xs.map(x=>str(x)+' → '+(u.visible('samples')?str(value(s.a,x)):'□')).join('　')));
      if(s.pinned)pic+=note(u,'紫色虛線：'+rule(s.pinned.a),'Pinned dashed curve: '+rule(s.pinned.a));
      if(u.visible('test')){pic+=form(u,'probe','x = '+s.x+'　 f(x) = '+str(y)+'　 Pᵧ = '+s.guess);
        if(s.pinned&&interval(s.x,s.pinned.lo,s.pinned.hi))pic+=form(u,'compare','g('+s.x+') = '+str(value(s.pinned.a,s.x)));}
      if(u.visible('family'))pic+=ev(u,'family',...names[family(s.a)]);
      let ctl=note(u,'拖 P 預測輸出，再沿橫軸移動探針。只看三個樣本，能否決定樣本之間的曲線？','Drag P to predict the output and move the probe along the axis. Do three samples determine the graph between them?')+
        row(...Object.entries(names).filter(([k])=>k!=='zero').map(([k,title])=>u.button('rule',title,k)))+
        field('x',u.t('探針 x','Probe x'),s.x)+field('guess',u.t('預測縱坐標','Predicted ordinate'),s.guess)+
        row(u.button('pin',s.pinned?b('清除固定圖像','Clear pin'):b('固定圖像作比較','Pin graph')),u.button('example',b('比較 x 與 x³','Compare x and x³')))+rev(u,'edit','設定係數及區間','Edit coefficients and interval');
      if(u.visible('edit'))ctl+=s.a.map((c,i)=>field('a'+i,['a (ax³)','b (bx²)','c (cx)','d'][i],c)).join('')+field('lo',u.t('左端','Left end'),s.lo)+field('hi',u.t('右端','Right end'),s.hi);
      if(s.msg)ctl+=note(u,'請使用 −10 至 10 內的有理數，並使左端小於右端、探針在區間內。','Use rationals between −10 and 10, ordered endpoints, and a probe within the interval.');
      ctl+=T.zoom(s,u)+row(rev(u,'samples','樣本值','Sample values'),rev(u,'curve','描出圖像','Trace graph'),rev(u,'test','核對預測','Check prediction'),rev(u,'family','判斷類型','Identify family'));return G.workspace(pic,ctl);}
  };
  function depths(L,target){
    if(target<=0||8*target>L*L)return [];
    const delta=Math.sqrt(L*L-8*target);return [...new Set([(L-delta)/4,(L+delta)/4])];
  }
  const fenceStart=()=>({L:12,x:1,y:10});
  const fenceView=s=>P.fit([[0,0],[s.L/2,s.L*s.L/8],[0,s.y]]);
  function fenceAct(s,k,v){if(k==='L'){const L=Number(v);return {...s,L,x:G.clamp(s.x,.25,L/2-.25)};}
    if(k==='x'||k==='y')return {...s,[k]:Number(v)};return s;}
  const fence={title:b('靠牆圍欄的可行圖像','The graph of a three-sided fence'),initial:fenceStart,act:fenceAct,
    move(s,k,p){if(k==='depth')return fenceAct(s,'x',G.clamp(Math.round((p[1]-26)/10*4)/4,.25,s.L/2-.25));
      const xy=fenceView(s).world(p);
      if(k==='probe')return fenceAct(s,'x',G.clamp(Math.round(xy[0]*4)/4,.25,s.L/2-.25));
      if(k==='target')return fenceAct(s,'y',G.clamp(Math.round(xy[1]*2)/2,0,50));return s;},
    render(s,u){const {L,x,y}=s,w=L-2*x,A=x*w,v=fenceView(s),xx=55+w*10,yy=26+x*10;
      const shape='<line x1="32" x2="368" y1="26" y2="26" stroke="#38465b" stroke-width="5"/><path d="M55 26V'+yy+'H'+xx+'V26" fill="#d2eee8" stroke="'+C.teal+'" stroke-width="3"/><text x="'+(xx+12)+'" y="'+(yy+14)+'">x</text><g tabindex="0" role="button" aria-label="'+u.t('改變深度','Change depth')+'" data-lab-point="depth" data-x="'+xx+'" data-y="'+yy+'" data-step="2.5" style="touch-action:none;cursor:grab"><circle cx="'+xx+'" cy="'+yy+'" r="15" fill="transparent"/><circle cx="'+xx+'" cy="'+yy+'" r="6" fill="'+C.orange+'"/></g>';
      let pic=u.svg(shape,b('靠牆長方形，三邊圍欄','Wall and three fenced sides'),400,150,'group');
      let extra=G.line(v,[0,y],[L/2,y],C.orange,1.5,'4 3');
      if(u.visible('curve')){extra+=path(v,t=>t*(L-2*t),0,L/2,C.teal);for(const t of [0,L/2]){const [cx,cy]=v.point([t,0]);extra+='<circle cx="'+cx+'" cy="'+cy+'" r="4" fill="white" stroke="'+C.teal+'" stroke-width="2"/>';}}
      const marks=[{p:[x,0],drag:'probe',name:'x',color:C.blue},{p:[0,y],drag:'target',name:'A',color:C.orange}];
      if(u.visible('current'))marks.push({p:[x,A],name:'P',color:C.teal});
      const solutions=depths(L,y);if(u.visible('target'))solutions.forEach((t,i)=>marks.push({p:[Number(t.toFixed(7)),y],name:'S'+(i+1),color:C.teal}));
      pic+=T.draw(u,v,[],marks,b('面積隨深度改變','Area against depth'),extra);
      if(u.visible('current'))pic+=form(u,'current','w = '+L+' − 2('+x+') = '+w+' m　 A = '+x+' × '+w+' = '+A+' m²');
      if(u.visible('target'))pic+=ev(u,'target',solutions.length?'可行深度（m）：'+solutions.map(t=>Number.isInteger(t)?t:'≈ '+Number(t.toPrecision(6))).join('、'):'沒有可行深度。','Admissible depth(s) in metres: '+(solutions.map(t=>Number.isInteger(t)?t:'≈ '+Number(t.toPrecision(6))).join(', ')||'none')+'.');
      const ctl=note(u,'靠牆一邊不用圍欄。固定三邊總長，拖角點改變深度，哪兩個深度可以圍出同一面積？','The wall needs no fence. Drag the corner at fixed total fence length. Which depths can enclose the same area?')+
        u.range('L',b('三邊總長（m）','Fence length (m)'),L,4,20,2)+u.range('x',b('深度（m）','Depth (m)'),x,.25,L/2-.25,.25)+u.range('y',b('指定面積（m²）','Target area (m²)'),y,0,50,.5)+
        row(rev(u,'current','顯示闊度與面積','Show width and area'),rev(u,'curve','顯示可行圖像','Trace feasible graph'),rev(u,'target','核對所有深度','Check every depth'));return G.workspace(pic,ctl);}
  };
  const banks=[['family','ordinate'],['table','interval'],['fence','separate']];
  function practice(r,l,f=T.pick(r,banks[l])){
    const k=T.rnd(r,1,4),n=T.pick(r,[-3,-2,-1,1,2,3]),c=T.rnd(r,-4,4);
    let prompt,fields,answer,check,solution,choices;
    if(f==='family'||f==='ordinate'){const degree=T.rnd(r,0,3),a=[0,0,0,c];a[3-degree]=k;const y=str(value(a,n));prompt=b('f(x) = '+rule(a)+'。選出最具體的函數類型並求 f('+n+')。','For f(x) = '+rule(a)+', select its most specific family and give f('+n+').');fields=[b('類型','Family'),'f('+n+')'];choices={0:Object.entries(names)};answer=[family(a),y];check=xs=>xs[0]===answer[0]&&eq(xs[1],y);solution=b('觀察最高非零項，然後代入整個輸入 ('+n+')，得 '+y+'。','Use the highest nonzero term; substitution of ('+n+') gives '+y+'.');
      if(f==='ordinate'){prompt=b('f(x) = '+rule(a)+'。求 f('+n+') 及 f('+(-n)+')。','For f(x) = '+rule(a)+', evaluate f('+n+') and f('+(-n)+').');fields=['f('+n+')','f('+(-n)+')'];choices=undefined;check=null;answer=[y,str(value(a,-n))];solution=b('分別代入 ('+n+') 和 ('+(-n)+') 得 '+answer.join('、')+'。','Substitute the two signed inputs to obtain '+answer.join(', ')+'.');}}
    else if(f==='table'||f==='interval'){const a=[0,k,n,c],t=T.rnd(r,-2,2),wrong=T.rnd(r,0,2),entries=[t-1,t,t+1].map((x,i)=>[x,val(value(a,x))+(i===wrong?1:0)]),x=entries[wrong][0];
      if(f==='table'){const data=entries.map(T.pair).join(', ');prompt=b('f(x) = '+rule(a)+'，表列 '+data+'。找出錯誤行的 x 並給正確輸出。','For f(x) = '+rule(a)+', the table gives '+data+'. Find the x of the incorrect row and its correct output.');fields=['x','f(x)'];answer=[x,str(value(a,x))];}
      else{const domain=t+' ≤ x ≤ '+(t+2);prompt=b('f(x) = '+rule(a)+'，'+domain+'。求左端點的縱坐標。x = '+(t-1)+' 是否屬於圖像的定義域（yes/no）？','For f(x) = '+rule(a)+' on '+domain+', give the ordinate at the left endpoint. Is '+(t-1)+' admitted (yes/no)?');fields=[b('縱坐標','Ordinate'),b('在定義域內？','In the domain?')];answer=[str(value(a,t)),'no'];check=xs=>eq(xs[0],answer[0])&&['no','否'].includes(String(xs[1]).toLowerCase().trim());}
      solution=b('核對區間及逐一代入後，答案為 '+answer.join('、')+'。','Checking the interval and substituting each value gives '+answer.join(', ')+'.');}
    else if(f==='fence'){const L=4*(k+1),x=T.rnd(r,0,L/4),area=x*(L-2*x),all=depths(L,area);
      prompt=b('靠牆圍成真正的長方形，三邊總長 '+L+' m。面積 '+area+' m² 時，列出所有正深度（m），無解填 none。','Three sides of a rectangle against a wall use '+L+' m of fence. For area '+area+' m² list all admissible depths in metres, or enter none.');fields=[b('所有深度','All depths')];answer=[all.join(',')||'none'];check=xs=>{const entries=String(xs[0]).split(/[,，]/);return all.length?entries.length===all.length&&all.every(v=>entries.some(t=>eq(t,v))):['none','無','沒有'].includes(entries[0].trim().toLowerCase())&&entries.length===1;};solution=b('用 x('+L+' − 2x) = '+area+'，且 0 < x < '+L/2+'，得 '+answer[0]+'。','Solve x('+L+' − 2x) = '+area+' subject to 0 < x < '+L/2+': '+answer[0]+'.');}
    else{const x=T.pick(r,['1/2','-1/2','2','-2']),second=[k,0,n-k,c],first=[0,0,n,c];
      prompt=b('f(x) = '+rule(first)+' 與 g(x) = '+rule(second)+' 在 −1、0、1 的輸出相同。分別求 x = '+x+' 時的兩個輸出。','f(x) = '+rule(first)+' and g(x) = '+rule(second)+' agree at −1, 0 and 1. Evaluate both at x = '+x+'.');fields=['f('+x+')','g('+x+')'];answer=[str(value(first,x)),str(value(second,x))];solution=b('同一輸入 '+x+' 得兩個不同輸出 '+answer.join('、')+'，三個樣本不足以斷定同一規則。','At '+x+' the outputs '+answer.join(', ')+' differ. Agreement at three samples is insufficient.');}
    return {family:f,prompt,fields,fieldChoices:choices,answer,solution,hint:b('先核對容許的輸入，再將整個數值代入規則。','Check the admitted inputs, then substitute the complete value.'),grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&(check?check(xs):answer.every((v,i)=>eq(xs[i],v)))};
  }
  (root.S4Functions||={})[3]=T.section(3,'3.3-special-graphs',b('特別函數的圖像','Graphs of special functions'),[graph,fence],banks,practice);
  if(typeof module!=='undefined')module.exports={graph,fence,family,value,depths,banks,practice};
})(globalThis);
