(function(root){
  'use strict';
  const T=root.S4LineTools,{b,G,M,C,sel,row,field,form,note,rev}=T;
  const round=v=>Number(v.toFixed(5)),display=v=>Number.isInteger(v)?String(v):String(round(v));
  const clip=(v,a,b)=>Math.max(a,Math.min(b,v)),snap=(n,step=.25)=>Math.round(n/step)*step;
  const powers=[[1,'x'],[2,'x²'],[3,'x³'],[.5,'√x']];
  function dataTable(labels,rows){
    return '<table class="lab-table"><thead><tr>'+labels.map(x=>'<th scope="col">'+M.escape(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+M.escape(typeof v==='number'?display(v):v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  }
  function graph(u,f,opts){
    const {input,xMax=8,yMax,guess=null,curve=true,reference=null,side='x'}=opts,frame={point:([x,y])=>[45+390*x/xMax,228-195*y/yMax],scale:4},
      line=(a,b,c,dash)=>G.line(frame,a,b,c,1.6,dash),label=(p,t,shift)=>G.label(frame,p,t,C.ink,15,shift);
    let svg=line([0,0],[xMax+.2,0],C.ink)+line([0,0],[0,yMax*1.05],C.ink)+label([xMax,0],side,[0,24])+label([0,yMax],display(yMax),[-20,0])+label([0,0],'0',[-10,7]);
    for(let a=2;a<xMax;a+=2)svg+=line([a,0],[a,yMax],C.grid,'4 4')+label([a,0],String(a),[0,17]);
    if(curve){let path='',prev=false;for(let i=0;i<=260;i++){const x=i*xMax/260,y=f(x);if(!Number.isFinite(y)||y<0||y>yMax){prev=false;continue;}path+=(prev?'L':'M')+frame.point([x,y]).join(' ');prev=true;}
      svg+='<path d="'+path+'" fill="none" stroke="'+C.teal+'" stroke-width="2.5"/>';}
    if(reference)svg+=G.point(frame,reference,C.purple,5);
    svg+=G.mark(frame,[input,f(input)],'input',C.teal,u.t('拖動輸入點','Drag input'),7);
    if(guess)svg+=G.mark(frame,guess,'guess',C.orange,u.t('拖動預測值','Drag the prediction'),7);
    return u.svg(svg,b('輸入與輸出的關係','Input-output graph'),470,262,'group');
  }
  function directValue(s,x){return s.k*x**s.p;}
  const direct={title:b('改變輸入，預測輸出','Change the input and predict the output'),initial:()=>({x:2,k:3,p:2,g:12}),
    act(s,k,v){if(k==='double')return {...s,x:Math.min(4,s.x*2)};return {...s,[k]:Number(v)};},
    move(s,k,[x,y]){const ym=directValue(s,8);return k==='input'?{...s,x:clip(snap((x-45)*8/390),0,4)}:{...s,g:clip(round((228-y)*ym/195),0,ym)};},
    render(s,u){const f=x=>directValue(s,x),m=f(8),symbol=powers.find(p=>p[0]===s.p)[1],target=2*s.x;
      const given=dataTable(['x','y'],[[s.x,f(s.x)],[target,u.visible('test')?f(target):'?']]);
      return G.workspace(graph(u,f,{input:s.x,yMax:m,curve:u.visible('curve'),guess:[target,Math.min(s.g,m)]})+given,
        note(u,'綠點控制 x。橙點預測 x 加倍時的輸出。','Drag the green point to choose x. Move the orange point to predict the output when x doubles.')+
        sel(u,'p',b('y 正比於','y varies directly as'),s.p,powers)+u.range('x','x',s.x,0,4,.25)+u.range('g',b('預測輸出','Predicted output'),Math.min(s.g,m),0,m,.01)+
        row(rev(u,'test','驗證預測','Test prediction'),rev(u,'curve','連起各觀察值','Trace the model'),rev(u,'constant','找比例常數','Find the constant'))+
        (u.visible('test')?form(u,'test','y('+display(target)+') ≈ '+display(f(target))+'　 Δ ≈ '+display(Math.min(s.g,m)-f(target))):'')+
        (u.visible('constant')?form(u,'constant',s.x===0?u.t('x = 0；需用非零輸入求 k。','At x = 0, use another observation to recover k.'):'k = y ÷ ('+symbol+') = '+s.k)+u.range('k','k',s.k,1,6,1):''));}
  };
  const inverse={title:b('固定面積的矩形','Stretch a fixed-area rectangle'),initial:()=>({x:3,k:24,p:1,mode:'rect',ref:3}),
    act(s,k,v){if(k==='mode')return {...s,mode:v,p:v==='rect'?1:s.p};if(k==='pin')return {...s,ref:s.x};return {...s,[k]:Number(v)};},
    move(s,k,[x]){const pixels=Math.max(0,x-55);
      const rectangleWidth=pixels<=180*s.k/64?Math.sqrt(pixels*s.k/180):pixels*8/180;
      const units=s.mode==='rect'?rectangleWidth:(x-45)*8/390;return {...s,x:clip(snap(units),1,8)};},
    render(s,u){const f=x=>s.k/x**s.p;
      let fig;
      if(s.mode==='rect'){
        const sc=180/Math.max(8,s.k/s.x),v=G.frame(55,225,sc),h=f(s.x),pts=[[0,0],[s.x,0],[s.x,h],[0,h]];
        fig=u.svg(G.poly(v,pts,C.teal,C.teal,.18)+G.mark(v,[s.x,h/2],'input',C.teal,u.t('拖動右邊','Drag right edge'))+
          G.label(v,[s.x/2,0],display(s.x)+' cm',C.ink,16,[0,20])+G.label(v,[s.x,h],display(h)+' cm',C.ink,16,[36,0]),b('同面積矩形','Rectangle with fixed area'),340,260,'group');}
      else fig=graph(u,f,{input:s.x,yMax:s.k,reference:[s.ref,f(s.ref)]});
      return G.workspace(fig+dataTable(['x','y'],[[s.ref,f(s.ref)],[s.x,f(s.x)]]),sel(u,'mode',b('模型','Model'),s.mode,[['rect',b('矩形','Rectangle')],['graph',b('反變圖像','Inverse power graph')]])+
        (s.mode==='graph'?sel(u,'p',b('y 反比於','y varies inversely as'),s.p,powers):'')+u.range('x',s.mode==='rect'?b('闊（cm）','Width (cm)'):'x',s.x,1,8,.25)+u.range('k',s.mode==='rect'?b('固定面積（cm²）','Fixed area (cm²)'):'k',s.k,8,40,1)+
        row(u.button('pin',b('記下此輸入','Pin this input')),rev(u,'inv','檢查不變量','Test invariant'),rev(u,'factor','比較倍率','Compare factors'))+
        (u.visible('inv')?form(u,'inv','y × '+powers.find(p=>p[0]===s.p)[1]+' = '+s.k+'　 (x > 0)'):'')+
        (u.visible('factor')?form(u,'factor','x₂ ÷ x₁ ≈ '+display(s.x/s.ref)+'　 y₂ ÷ y₁ ≈ '+display(f(s.x)/f(s.ref))):''));}
  };
  const modes=[['xy','xy'],['x2y','x²y'],['x2/y','x² ÷ y'],['x/y','x ÷ y']];
  const jointFactor=(mode,x,y)=>x**(mode.includes('2')?2:1)*y**(mode.includes('/')?-1:1);
  const joint={title:b('固定一個量，再同時改變兩個量','Hold one input, then vary both'),initial:()=>({x:2,y:2,k:2,mode:'x2/y',axis:'x',pair:[2,2]}),
    act(s,k,v){if(k==='pin')return {...s,pair:[s.x,s.y]};if(k==='both')return {...s,x:Math.min(s.x*2,8),y:Math.min(s.y*2,8)};if(k==='mode'||k==='axis')return {...s,[k]:v};return {...s,[k]:Number(v)};},
    move(s,k,[x]){return {...s,[s.axis]:clip(snap((x-45)*8/390),1,8)};},
    render(s,u){const f=(x,y)=>s.k*jointFactor(s.mode,x,y),vary=t=>s.axis==='x'?f(t,s.y):f(s.x,t),max=Math.max(vary(1),vary(8)),base=f(...s.pair),current=f(s.x,s.y);
      return G.workspace(graph(u,vary,{input:s[s.axis],yMax:max,side:s.axis})+dataTable(['x','y','z'],[[...s.pair,base],[s.x,s.y,current]]),
        sel(u,'mode',b('z 正比於','z varies directly as'),s.mode,modes)+sel(u,'axis',b('圖像切片','Graph slice'),s.axis,[['x',b('固定 y，拖動 x','Hold y; drag x')],['y',b('固定 x，拖動 y','Hold x; drag y')]])+
        u.range('x','x',s.x,1,8,.25)+u.range('y','y',s.y,1,8,.25)+row(u.button('pin',b('記下這組量','Pin this observation')),(s.x<=4&&s.y<=4)?u.button('both',b('兩量加倍','Double both inputs')):'')+
        row(rev(u,'k','找常數','Recover k'),rev(u,'mult','比較輸出倍率','Compare output factors'))+
        (u.visible('k')?form(u,'k','k = z ÷ ('+modes.find(m=>m[0]===s.mode)[1]+') = '+s.k)+u.range('k','k',s.k,1,6):'')+
        (u.visible('mult')?form(u,'mult','z₂ ÷ z₁ ≈ '+display(current/base)):''));
    }};
  function independent(a,b){return a[0]*b[1]!==a[1]*b[0];}
  const partial={title:b('拆開兩項貢獻','Separate the two contributions'),initial:()=>({x:1,y:2,a:2,b:3,mode:'two',pin:[1,2]}),
    act(s,k,v){if(k==='capture')return {...s,pin:[s.x,s.y]};if(k==='mode')return {...s,mode:v};return {...s,[k]:Number(v)};},
    move(s,k,[x]){return {...s,[k]:clip(snap((x-55)/42,.5),0,8)};},
    render(s,u){const fixed=s.mode==='fixed',first=(x)=>fixed?1:x,amount=(x,y)=>s.a*first(x)+s.b*y,old=s.pin,pts=[[first(old[0]),old[1]],[first(s.x),s.y]],unique=independent(...pts);
      const v=G.frame(55,180,42),rail=(key,y,val,color)=>G.line(v,[0,y],[8,y],C.grid,3)+G.line(v,[0,y],[val,y],color,5)+G.mark(v,[val,y],key,color,key)+G.label(v,[0,y],key,C.ink,18,[-20,5]);
      let diagram=(fixed?'':rail('x',3,s.x,C.teal))+rail('y',2,s.y,C.orange);
      if(u.visible('parts')){const scale=6.7/Math.max(1,8*(Math.abs(s.a)+Math.abs(s.b))),left=s.a*first(s.x)*scale,right=s.b*s.y*scale;
        diagram+=G.line(v,[0,1],[left,1],C.teal,7)+G.line(v,[left,.75],[left+right,.75],C.orange,7)+G.label(v,[1,.1],display(s.a*first(s.x))+' + ('+display(s.b*s.y)+') = '+display(amount(s.x,s.y)),C.ink,16,[82,0]);}
      const table=dataTable(fixed?['y','P']:['x','y','P'],[old,[s.x,s.y]].map(([x,y])=>[...(fixed?[]:[x]),y,amount(x,y)]));
      return G.workspace(u.svg(diagram,b('拖動兩項輸入','Drag the two inputs'),440,220,'group')+table,
        sel(u,'mode',b('P 的構成','Structure of P'),s.mode,[['two','P = ax + by'],['fixed','P = a + by']])+(!fixed?u.range('x','x',s.x,0,8,.5):'')+u.range('y','y',s.y,0,8,.5)+row(u.button('capture',b('記下第一組觀察','Pin first observation')),rev(u,'parts','分開兩項','Show contributions'),rev(u,'solve','由兩組觀察找常數','Recover constants'))+
        (u.visible('parts')?u.range('a','a',s.a,1,6)+u.range('b','b',s.b,1,6):'')+
        (u.visible('solve')?(unique?form(u,'solve','a = '+s.a+'　 b = '+s.b):note(u,'這兩組資料相依。移動一個輸入，取得另一條獨立方程。','These observations are dependent. Change one input to obtain an independent equation.')):''));}
  };
  root.S5VariationModel={direct,inverse,joint,partial,directValue,jointFactor,independent};
})(globalThis);
