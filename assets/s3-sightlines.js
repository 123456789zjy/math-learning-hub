(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,C=G.colors;
  const W=438,H=290,eps=1e-8;
  const near=(a,b)=>Math.abs(a-b)<eps,fmt=(x,n=2)=>G.number(G.round(x,n));
  const row=(...items)=>G.actions(items.join(''));
  const note=(u,z,e)=>'<p class="lab-caption">'+M.escape(u.t(z,e))+'</p>';
  const result=(u,k,z,e)=>'<div data-lab-result data-sight="'+k+'">'+M.escape(u.t(z,e))+'</div>';
  const opt=(u,...args)=>u.select(...args).replace('<label>','<label style="min-width:0;overflow:hidden;padding:2px">');
  const show=(u,k,z,e)=>u.reveal(k,[z,e],['收起'+z,'Hide '+e.toLowerCase()]);
  const mark=(v,q,id,u,z,e,color=C.teal)=>G.mark(v,q,id,color,u.t(z,e),6).replace(/data-step="[^"]+"/,'data-step="5"');
  const view=({xmin,xmax,ymax},scaleLimit=42)=>{
    const s=Math.min(scaleLimit,(W-96)/Math.max(xmax-xmin,1),(H-82)/Math.max(1,ymax));
    return G.frame(W/2-(xmin+xmax)*s/2,H-46,s);
  };
  const ratio=(a,b)=>{
    if(!b)return null;
    return N.calc('÷',N.parse(String(G.round(a,7))),N.parse(String(G.round(b,7))));
  };
  const ratioText=f=>f?String(f[0])+(f[1]===1n?'':'/'+f[1]):'—';
  const shown=f=>{let d=f[1];while(d%2n===0n)d/=2n;while(d%5n===0n)d/=5n;return d===1n?fmt(Number(f[0])/Number(f[1]),8):ratioText(f);};
  const fraction=f=>f[1]===1n?String(f[0]):M.fraction(String(f[0]),String(f[1]));
  const labelMap={up:['仰角','elevation'],down:['俯角','depression'],level:['水平視線','horizontal sight'],verticalUp:['垂直向上','vertically upward'],verticalDown:['垂直向下','vertically downward'],none:['視線方向未定','undefined sight direction']};
  function geometry(a,b){
    const dx=b[0]-a[0],rise=b[1]-a[1],run=Math.abs(dx),h=Math.abs(rise);
    const kind=near(run,0)?(near(h,0)?'none':rise>0?'verticalUp':'verticalDown'):near(h,0)?'level':rise>0?'up':'down';
    return {dx,rise,run,h,kind,angle:kind==='none'?null:G.degrees(Math.atan2(h,run)),tan:run?ratio(h,run):null,dir:Math.sign(dx)||1};
  }
  function labels(v,entries){
    const seen=[];
    for(const [name,p,delta] of entries){
      const item=seen.find(a=>G.norm(G.sub(p,a.p))<eps);
      if(item)item.name+=' = '+name;else seen.push({name,p,delta});
    }
    const points=seen.map(a=>v.point(a.p)),boxes=[];
    return seen.map(({name,p,delta},i)=>{
      const [x,y]=points[i],w=8*name.length+4;
      const options=[delta,[15,-14],[-15,-14],[0,20],[0,-23],[25,10],[-25,10],[0,-33],[23,-23],[-23,-23]];
      const chosen=options.map(([dx,dy])=>{
        const cx=G.clamp(x+dx,w/2+3,W-w/2-3),cy=G.clamp(y+dy,10,H-10),box=[cx-w/2,cy-9,cx+w/2,cy+9];
        const overlap=boxes.filter(([a,b,c,d])=>a<box[2]+3&&c>box[0]-3&&b<box[3]+3&&d>box[1]-3).length;
        const hit=points.filter(([a,b])=>a>box[0]-2&&a<box[2]+2&&b>box[1]-2&&b<box[3]+2).length;
        return {box,shift:[cx-x,cy-y],loss:overlap*10+hit};
      }).sort((a,b)=>a.loss-b.loss)[0];boxes.push(chosen.box);return G.label(v,p,name,C.ink,16,chosen.shift);
    }).join('');
  }
  function handles(v,items,u){
    const groups=[];
    items.forEach(item=>{
      const found=groups.find(list=>G.norm(G.sub(list[0][0],item[0]))<eps);
      if(found)found.push(item);else groups.push([item]);
    });
    return groups.map(list=>{
      if(list.length===1){const [p,id,z,e,color]=list[0];return mark(v,p,id,u,z,e,color);}
      const [x,y]=v.point(list[0][0]);
      return list.map(([,id,z,e,color],i)=>{
        const start=2*Math.PI*i/list.length-Math.PI/2,end=start+2*Math.PI/list.length;
        function wedge(r){return 'M '+x+' '+y+' L '+(x+r*Math.cos(start))+' '+(y+r*Math.sin(start))+' A '+r+' '+r+' 0 0 1 '+(x+r*Math.cos(end))+' '+(y+r*Math.sin(end))+' Z';}
        return '<g data-lab-point="'+id+'" data-x="'+x+'" data-y="'+y+'" data-step="5" style="cursor:grab;touch-action:none" tabindex="0" role="button" aria-label="'+M.escape(u.t(z,e))+'"><path d="'+wedge(20)+'" fill="transparent"/><path d="'+wedge(7)+'" fill="'+color+'" stroke="white" stroke-width="1"/></g>';
      }).join('');
    }).join('');
  }
  function clickable(u,id,value,zh,en,content){
    return '<g data-lab-action="'+id+'" data-value="'+value+'" tabindex="0" role="button" aria-label="'+M.escape(u.t(zh,en))+'" style="cursor:pointer">'+content+'</g>';
  }
  function arc(v,at,dir,sight,color=C.orange){
    if(!sight.angle)return '';
    const ref=dir>=0?0:180,ray=G.bearing([sight.dx,sight.rise]);
    return G.arc(v,at,(ray-ref+360)%360<=180?ref:ray,sight.angle,17/v.scale,color,2.6);
  }
  function singleInit(){
    return {xE:0,zE:1.5,xT:6,zT:6,observer:'E',tool:'idle',origin:'eye',aim:28,baseline:false,traced:false,msg:''};
  }
  function singleData(s){
    const E=[s.xE,s.zE],T=[s.xT,s.zT],first=s.observer==='E',a=first?E:T,b=first?T:E,g=geometry(a,b);
    return {E,T,a,b,g,other:first?'T':'E',foot:[b[0],a[1]]};
  }
  function soloView(s){
    return view({xmin:Math.min(-1,s.xE,s.xT),xmax:Math.max(7,s.xE,s.xT),ymax:Math.max(7,s.zE,s.zT)},29);
  }
  function soloMove(s,k,p){
    const [x,y]=soloView(s).world(p);
    if(k==='aim'){
      const {a}=singleData(s),origin=s.origin==='eye'?a:[a[0],0],v=G.sub([x,y],origin);
      if(G.norm(v)<.2)return s;
      let angle=G.bearing(v);if(Math.min(angle,360-angle)<4)angle=0;if(Math.abs(angle-180)<4)angle=180;
      return {...s,aim:G.round(angle,1),baseline:false,traced:false,msg:''};
    }
    if(k==='E'||k==='T')return {...s,['z'+k]:G.clamp(G.round(y,1),0,12),msg:''};
    if(k==='P'||k==='Q')return {...s,[k==='P'?'xE':'xT']:G.clamp(G.round(x,1),-5,14),msg:''};
    return s;
  }
  function soloAct(s,k,v){
    const {g,a}=singleData(s);
    if(['xE','xT','zE','zT'].includes(k))return {...s,[k]:+v,msg:''};
    if(k==='observer')return {...s,observer:v,msg:'',tool:s.baseline?'built':'idle'};
    if(k==='raise'){
      if(Math.max(s.zE,s.zT)+Number(v)>12)return {...s,msg:'height-limit'};
      return {...s,zE:G.round(s.zE+Number(v),1),zT:G.round(s.zT+Number(v),1),msg:''};
    }
    if(k==='try-ray')return {...s,tool:'aim',baseline:false,traced:false,msg:''};
    if(k==='aim')return {...s,aim:+v,baseline:false,traced:false,msg:''};
    if(k==='origin')return {...s,origin:v,baseline:false,traced:false,msg:''};
    if(k==='place-ray'){
      const validEye=s.origin==='eye'||near(a[1],0),angle=G.turn(s.aim),right=near(angle,0),left=near(angle,180);
      const isHorizontal=right||left,toward=(g.dx>0&&right)||(g.dx<0&&left)||near(g.run,0);
      if(!validEye||!isHorizontal||!toward)return {...s,msg:!validEye?'wrong-origin':!isHorizontal?'tilted':'away'};
      return {...s,baseline:true,traced:false,tool:'built',msg:'ready'};
    }
    if(k==='trace'){
      if(!s.baseline)return {...s,msg:'need-ray'};
      if(g.kind==='none')return {...s,traced:false,msg:'none'};
      const correct=v==='sight'||v==='ground'&&s.zE===0&&s.zT===0;
      return {...s,traced:correct,msg:correct?'traced':'wrong-line'};
    }
    return s;
  }
  const messages={
    'wrong-origin':['水平線應由當前觀察者的眼睛出發；請重新選擇起點。','Start the horizontal at the current observer’s eye. Choose its origin again.'],
    tilted:['這條射線仍然傾斜。把控制點移到與眼睛同高，或選水平向左／右。','This ray is still tilted. Move the handle to eye level, or choose horizontal left or right.'],
    away:['射線指離目標。保持同一水平線，將方向轉向目標。','The ray points away from the target. Reverse its direction on the same horizontal.'],
    ready:['基準已放好。現在在圖上選出視線。','The baseline is placed. Select the sight line on the diagram.'],
    'need-ray':['先從眼睛向目標放好水平基準。','First place the eye-level horizontal towards the target.'],
    'wrong-line':['要追蹤的線段應連接觀察者的眼睛與目標點。','Trace the segment joining the observer’s eye and the target.'],
    traced:['視角已構作。可選擇顯示角度、反向視線或理由。','The viewing angle is constructed. You can reveal its measure, reverse view or justification.'],
    'height-limit':['兩端均須在 12 m 操作上限內；共同升高後會超界。','Both endpoints must remain within the 12 m work area. The proposed shift exceeds that limit.'],
    none:['兩點重合，沒有唯一的視線或視角。','The points coincide, so there is no unique line of sight or viewing angle.']
  };
  function soloFigure(s,u){
    const {E,T,a,b,other,foot,g}=singleData(s),v=soloView(s),P=[E[0],0],Q=[T[0],0],extent=v.world([W-13,H-46])[0],west=v.world([13,H-46])[0];
    let out=G.line(v,[west,0],[extent,0],C.muted,2);
    out+=G.line(v,P,E,C.ink,3)+G.line(v,Q,T,C.ink,3);
    if(s.traced&&u.visible('triangle')&&g.run&&g.h)out+=G.poly(v,[a,foot,b],C.blue,C.blue,.12)+square(v,foot,a[0]-foot[0],b[1]-foot[1]);
    if(!near(g.run,0)||!near(g.h,0)){
      out+=clickable(u,'trace','sight','追蹤視線','Trace the sight line',G.line(v,E,T,'transparent',19)+G.line(v,E,T,s.traced?C.orange:C.blue,2.9));
    }
    function horizontal(point,d,col,dash=''){
      const span=Math.min(Math.max(g.run,.8)+.6,Math.abs(point[0]-(d>0?extent:west))-.05);
      const arrow=G.arrow(v,point,[point[0]+d*span,point[1]],col,2);
      return dash?arrow.replace('stroke-linecap=', 'stroke-dasharray="6 4" stroke-linecap='):arrow;
    }
    if(s.baseline||u.visible('primary'))out+=horizontal(a,g.dir,C.teal);
    if(s.traced&&u.visible('other'))out+=horizontal(b,-g.dir,C.purple,'6 4')+arc(v,b,-g.dir,geometry(b,a),C.purple);
    if(s.traced)out+=arc(v,a,g.dir,g);
    if(s.baseline&&u.visible('gap')&&g.h)out+=G.line(v,foot,b,C.purple,3.5)+G.point(v,foot,C.purple,3.5);
    if(s.tool==='aim'){
      const origin=s.origin==='eye'?a:[a[0],0],tip=G.at(origin,s.aim,2);
      out+=G.arrow(v,origin,tip,C.orange,2)+mark(v,tip,'aim',u,'移動射線端點','Move the ray endpoint',C.orange);
    }
    out+=handles(v,[[P,'P','水平移動 E 的站腳','Slide the foot of E horizontally',C.teal],[Q,'Q','水平移動 T 的站腳','Slide the foot of T horizontally',C.purple],
      [E,'E','垂直移動 E','Move E vertically',C.blue],[T,'T','垂直移動 T','Move T vertically',C.orange]],u);
    const labelsHere=[['P',P,[0,19]],['Q',Q,[0,19]],['E',E,[-12,-14]],['T',T,[12,-14]]];
    if(s.baseline&&u.visible('gap')&&!near(g.h,0)&&!near(g.run,0))labelsHere.push(['J',foot,[12,16]]);
    return u.svg(out+labels(v,labelsHere),['水平地面上兩站的視線','Sight line between stations on level ground'],W,H,'group');
  }
  const single={
    title:['在眼睛放置水平基準','Place the horizontal at eye level'],initial:singleInit,act:soloAct,move:soloMove,
    render(s,u){
      const {a,b,g,other}=singleData(s),E=s.observer;
      let controls=note(u,'哪一端在觀察？在眼睛放好量角的基準，然後追蹤視線。','Which end is observing? Place the angle baseline at its eye, then trace the sight line.')+
        opt(u,'observer',['觀察者','Observer'],E,[['E','E'],['T','T']])+row(u.button('try-ray',s.baseline?['重放基準','Place the baseline again']:['放置基準射線','Place baseline ray']));
      if(s.tool==='aim')controls+=opt(u,'origin',['基準起點','Ray origin'],s.origin,[['eye',['觀察者眼睛','Observer’s eye']],['ground',['觀察者的地面站腳','Observer’s ground foot']]])+
        u.range('aim',['射線方向（向右為 0°）','Ray direction (0° points right)'],s.aim,0,360,.1)+
        row(u.button('aim',['水平向左','Horizontal left'],180),u.button('aim',['水平向右','Horizontal right'],0),u.button('place-ray',['放好射線','Place ray']));
      if(s.baseline)controls+=row(u.button('trace',['追蹤 '+E+other,'Trace '+E+other],'sight'),u.button('trace',['選擇地面','Select ground'],'ground'));
      if(s.msg&&messages[s.msg])controls+=note(u,...messages[s.msg]);
      controls+=row(u.button('raise',['兩端一同升高 2 m','Raise both endpoints by 2 m'],2));
      let disclosures=row(show(u,'primary','觀察者水平線','Observer horizontal'),show(u,'other','另一端水平線','Other horizontal'),show(u,'gap','垂直差','Vertical difference'),show(u,'angle','所量角度','Measured angle'),
        show(u,'reason','反向觀察的理由','Reverse-view justification'),show(u,'triangle','直角三角形','Right triangle'),show(u,'equation','數學關係','Equation'),show(u,'solution','計算結果','Solution'));
      const needs=['angle','other','reason','triangle','equation','solution'].some(k=>u.visible(k));
      if(s.traced&&g.kind==='none')disclosures+=result(u,'angle',...messages.none);
      if(!s.traced&&needs)disclosures+=note(u,g.kind==='none'&&s.baseline?messages.none[0]:'先放好眼睛的水平基準，再追蹤視線。',g.kind==='none'&&s.baseline?messages.none[1]:'Place the observer’s horizontal and trace the sight line first.');
      if(s.baseline&&u.visible('gap'))disclosures+=result(u,'gap','垂直差 = |'+fmt(b[1])+' − '+fmt(a[1])+'| = '+fmt(g.h)+' m。','Vertical difference = |'+fmt(b[1])+' − '+fmt(a[1])+'| = '+fmt(g.h)+' m.');
      if(s.traced&&g.kind!=='none'){
        const title=labelMap[g.kind],ang=fmt(g.angle,3);
        if(u.visible('angle'))disclosures+=result(u,'angle',E+' 望向 '+other+'：'+title[0]+' '+ang+'°。',E+' looking at '+other+' · '+title[1]+', '+ang+'°.');
        if(u.visible('reason'))disclosures+=result(u,'reason',g.run&&g.h?'兩眼的水平線平行，視線作截線；內錯角相等，反向觀察時仰角變俯角，俯角變仰角。':g.h?'視線和任一水平線垂直。反向時由向上改為向下，或相反。':'視線本身水平，兩端都是 0°，既不是仰角也不是俯角。',
          g.run&&g.h?'The sight line cuts two parallel horizontals. The alternate angles are equal; reversing the view exchanges elevation and depression.':g.h?'The sight line is perpendicular to either horizontal. Reversing the view exchanges straight up and straight down.':'The sight line itself is horizontal. Both angles are 0°, with neither elevation nor depression.');
        if(u.visible('equation'))disclosures+=g.run?'<div data-sight="equation" data-lab-result>'+u.math('tan α = '+M.fraction(fmt(g.h),fmt(g.run))+' = '+fraction(g.tan))+'</div>':
          result(u,'equation','水平距離為零；90° 的正切未定義，不能用正切倒算。','The horizontal run is zero. Tangent is undefined at 90°, so tangent inversion is unavailable.');
        if(u.visible('solution'))disclosures+=result(u,'solution',g.run?'α = tan⁻¹('+ratioText(g.tan)+') ≈ '+ang+'°。':'α = 90°。',g.run?'α = tan⁻¹('+ratioText(g.tan)+') ≈ '+ang+'°.':'α = 90°.');
      }
      const setup=u.range('zE',['E 離地高度（m）','Height of E (m)'],s.zE,0,12,.1)+u.range('zT',['T 離地高度（m）','Height of T (m)'],s.zT,0,12,.1)+
        u.range('xE',['E 站的水平位置（m）','Horizontal position of E (m)'],s.xE,-5,14,.1)+u.range('xT',['T 站的水平位置（m）','Horizontal position of T (m)'],s.xT,-5,14,.1);
      return G.workspace(soloFigure(s,u),controls)+disclosures+setup;
    }
  };
  const dualInit=()=>({xA:-16,xB:-5,xF:0,eye:1.6,h:12,report:'scene',arrangement:'',unknown:'near',chosen:[],right:'',pick:'',slots:{height:'',runA:'',runB:''},checked:false});
  function shift(s,dx){
    const delta=G.clamp(dx,-34-Math.min(s.xA,s.xB),34-Math.max(s.xA,s.xB));
    return {...s,xA:G.round(s.xA+delta,1),xB:G.round(s.xB+delta,1),checked:false};
  }
  function dualData(s){
    const A=[s.xA,s.eye],B=[s.xB,s.eye],F=[s.xF,0],J=[s.xF,s.eye],T=[s.xF,s.eye+s.h];
    const da=Math.abs(s.xA-s.xF),db=Math.abs(s.xB-s.xF),span=Math.abs(s.xA-s.xB);
    const relation=near(da,0)||near(db,0)?'aligned':(s.xA-s.xF)*(s.xB-s.xF)<0?'between':'same';
    const far=da>=db?'A':'B',nearer=far==='A'?'B':'A',tanA=ratio(s.h,da),tanB=ratio(s.h,db);
    const a=s.report==='equal'?N.frac(3,4):tanA,b=s.report==='equal'?N.frac(3,4):tanB;
    const m=far==='A'?a:b,n=far==='A'?b:a;
    return {A,B,F,J,T,da,db,span,relation,far,nearer,tanA,tanB,m,n};
  }
  function inverse(span,m,n,relation){
    if(!m||!n||m[0]<=0n||n[0]<=0n||!(span>0)||relation==='aligned')return null;
    const den=N.calc(relation==='same'?'−':'+',n,m);if(den[0]<=0n)return null;
    const near=N.calc('÷',N.calc('×',N.parse(String(G.round(span,6))),m),den),height=N.calc('×',n,near);
    return {near,far:N.calc(relation==='same'?'+':'−',N.parse(String(G.round(span,6))),near),height};
  }
  function dualView(s){return view({xmin:Math.min(s.xA,s.xB,s.xF)-1,xmax:Math.max(s.xA,s.xB,s.xF)+1,ymax:s.eye+s.h},17.5);}
  function dualMove(s,k,p){
    const [x,y]=dualView(s).world(p);
    if(k==='A'||k==='B')return shift(s,G.round(x,1)-s['x'+k]);
    if(k==='F')return {...s,xF:G.clamp(G.round(x,1),-30,30),checked:false};
    if(k==='T')return {...s,h:G.clamp(G.round(y-s.eye,1),1,24),checked:false};
    return s;
  }
  const pieces={JT:['JT（眼睛水平至目標）','JT (eye level to target)'],AJ:['AJ（A 至塔身水平線段）','AJ (horizontal from A)'],BJ:['BJ（B 至塔身水平線段）','BJ (horizontal from B)'],AB:['AB（兩站間距）','AB (station separation)']};
  const destinations={height:['兩個三角形的共同垂直邊','Shared vertical leg'],runA:['A 的水平邊','Horizontal leg for A'],runB:['B 的水平邊','Horizontal leg for B']};
  function allocate(s,id,to){
    if(!pieces[id]||!destinations[to])return s;
    const slots={...s.slots};
    for(const key of Object.keys(slots))if(slots[key]===id)slots[key]='';
    slots[to]=id;return {...s,slots,pick:'',checked:false};
  }
  function dualAct(s,k,v){
    if(k==='layout')return {...dualInit(),xB:v==='between'?5:-5,eye:s.eye,h:s.h};
    if(k==='xA')return shift(s,+v-s.xA);
    if(k==='xF'||k==='h'||k==='eye')return {...s,[k]:+v,checked:false};
    if(k==='report'||k==='arrangement'||k==='unknown')return {...s,[k]:v,checked:false};
    if(k==='triangle')return {...s,chosen:s.chosen.includes(v)?s.chosen.filter(i=>i!==v):[...s.chosen,v],checked:false};
    if(k==='mark')return {...s,right:v,checked:false};
    if(k==='pick')return {...s,pick:v};
    if(k==='slot')return allocate(s,s.pick,v);
    if(k==='drop')return allocate(s,...v.split('|'));
    if(k==='check')return {...s,checked:true};
    return s;
  }
  function checkSetup(s,g){
    if(s.chosen.length<2)return ['選 A、B 兩個觀測三角形，再找出它們的共同高度。','Select the observation triangles from A and B, then identify their shared height.'];
    if(s.right!=='J')return ['三角形的水平邊在觀察者眼睛的高度。找水平線與塔身的交點 J。','The horizontal legs are at eye level. Locate J where that horizontal intersects the tower.'];
    if(s.slots.height!=='JT')return ['共同垂直邊由眼睛的高度起量，止於目標 T。','The shared vertical leg starts at eye level and ends at T.'];
    if(s.slots.runA!=='AJ'||s.slots.runB!=='BJ')return ['每個水平邊由該觀測站通往塔身。AB 是站距。','Each horizontal leg runs from its observer to the tower. AB is the station separation.'];
    if(s.arrangement!==g.relation)return ['按地面點的實際先後排列，判斷塔腳是否在兩站之間。','Use the actual order on the ground to decide whether the tower foot lies between the stations.'];
    return ['構作及站位均相符，可根據兩個直角三角形建立方程。','Construction and station order verified. Use the two right triangles to form the equation.'];
  }
  function square(v,q,dx,dy){
    if(!dx||!dy)return '';
    const t=9/v.scale,x=q[0]+Math.sign(dx)*t,y=q[1]+Math.sign(dy)*t;
    return G.line(v,[x,q[1]],[x,y],C.purple,2)+G.line(v,[x,y],[q[0],y],C.purple,2);
  }
  function dualFigure(s,g,u){
    const v=dualView(s),groundL=v.world([14,H-46])[0],groundR=v.world([W-14,H-46])[0];
    let out=G.line(v,[groundL,0],[groundR,0],C.muted,2)+G.line(v,g.F,g.T,C.ink,3);
    for(const [name,color] of [['A',C.blue],['B',C.orange]]){
      const eye=g[name],foot=[eye[0],0],highlight=s.chosen.includes(name)||u.visible('triangle'+name);
      if(highlight&&eye[0]!==g.J[0])out+=G.poly(v,[eye,g.J,g.T],color,color,.1);
      if((highlight||u.visible('ratios'))&&eye[0]!==g.J[0])out+=arc(v,eye,Math.sign(g.J[0]-eye[0]),geometry(eye,g.T),color);
      out+=G.line(v,foot,eye,C.ink,2)+clickable(u,'triangle',name,'選觀測三角形 '+name,'Select triangle '+name,G.line(v,eye,g.T,'transparent',18)+G.line(v,eye,g.T,color,highlight?3:1.8));
    }
    const [jx,jy]=v.point(g.J);
    out+=clickable(u,'mark','J','在 J 標示垂直','Mark the perpendicular at J','<circle cx="'+jx+'" cy="'+jy+'" r="13" fill="transparent"/>'+G.point(v,g.J,C.purple,3));
    if(s.right==='J')out+=square(v,g.J,g.A[0]-g.F[0]||g.B[0]-g.F[0],1);
    out+=mark(v,g.A,'A',u,'沿地面移動兩站，保持間距','Slide both stations at fixed separation',C.blue)+mark(v,g.B,'B',u,'沿地面移動兩站，保持間距','Slide both stations at fixed separation',C.orange)+
      mark(v,g.F,'F',u,'移動塔腳','Move the tower foot')+mark(v,g.T,'T',u,'移動塔頂標記','Move the target vertically');
    return u.svg(out+labels(v,[['A',g.A,[-9,17]],['B',g.B,[9,17]],['F',g.F,[0,22]],['J',g.J,[14,0]],['T',g.T,[0,-16]]]),['兩觀測站及塔身','Two observation stations and tower'],W,H,'group');
  }
  function symbolicEquation(s,g){
    const span=fmt(g.span),x=M.variable('x'),far=g.m?fraction(g.m):'—',near=g.n?fraction(g.n):'—';
    if(s.unknown==='near')return '('+(g.relation==='between'?span+' − '+x:x+' + '+span)+') · '+far+' = '+x+' · '+near;
    return x+' · '+far+' = ('+(g.relation==='between'?span+' − '+x:x+' − '+span)+') · '+near;
  }
  const dual={
    title:['兩個觀測站量同一高度','Measure one height from two stations'],initial:dualInit,act:dualAct,move:dualMove,
    canDrop:(s,id,to)=>Boolean(pieces[id]&&destinations[to]),
    render(s,u){
      const g=dualData(s),sorted=[['A',s.xA],['B',s.xB],['F',s.xF]].sort((a,b)=>a[1]-b[1]);
      let order=sorted[0][0];for(let j=1;j<sorted.length;j++)order+=(near(sorted[j][1],sorted[j-1][1])?' = ':' → ')+sorted[j][0];
      let controls=note(u,'哪一段高度同時屬於兩個觀測三角形？拖動 A 或 B 可保持兩站間距，再把塔腳移到兩站之間。','Which height is shared by both observation triangles? Drag A or B to keep their separation, then move the tower foot between them.')+
        row(u.button('layout',['兩站在塔的同側','Both stations on one side'],'same'),u.button('layout',['塔在兩站之間','Tower between stations'],'between'))+
        note(u,'由左至右：'+order+'。站距 AB = '+fmt(g.span)+' m。','Left to right: '+order+'. Station separation AB = '+fmt(g.span)+' m.')+
        row(...['A','B'].map(k=>u.button('triangle',['選擇 △'+k+'JT','Select △'+k+'JT'],k,s.chosen.includes(k))))+
        opt(u,'mark',['把直角放在哪一點？','Where is the right angle?'],s.right,[['',['選擇位置','Choose a point']],['F','F'],['J','J'],['T','T']])+
        opt(u,'arrangement',['我判斷的站位','My station arrangement'],s.arrangement,[['',['選擇站位','Choose the arrangement']],['same',['兩站在塔的同側','Both stations on one side']],['between',['塔在兩站之間','Tower between them']],['aligned',['塔腳與其中一站對齊','One station aligned with the tower']]])+
        row(...Object.entries(pieces).map(([id,title])=>'<button type="button" data-object="'+id+'" data-lab-action="pick" data-value="'+id+'" aria-pressed="'+(s.pick===id)+'" style="touch-action:none">'+M.escape(u.t(...title))+'</button>'))+
        row(...Object.entries(destinations).map(([id,title])=>'<button type="button" data-receiver="'+id+'" data-lab-action="slot" data-value="'+id+'">'+M.escape(u.t(...title))+' · '+(s.slots[id]||'□')+'</button>'),u.button('check',['檢查我的配置','Check my construction']));
      if(s.checked)controls+=result(u,'setup',...checkSetup(s,g));
      const setup=u.range('xA',['A 的水平位置（移動兩站，m）','Position of A (both stations move, m)'],s.xA,-34,34-(s.xB-s.xA),.1)+
        u.range('xF',['塔腳位置（m）','Tower foot position (m)'],s.xF,-30,30,.1)+u.range('h',['塔標記高於眼睛（m）','Marker above eye level (m)'],s.h,1,24,.1)+
        u.range('eye',['兩站眼睛離地高度（m）','Common eye height (m)'],s.eye,.5,3,.1);
      let reveal=row(show(u,'triangleA','A 的三角形','Triangle at A'),show(u,'triangleB','B 的三角形','Triangle at B'),show(u,'ratios','觀測正切值','Observed tangents'),
        show(u,'equation','距離與方程','Distances and equation'),show(u,'solution','測高結果','Height solution'));
      if(u.visible('ratios')||u.visible('equation')||u.visible('solution'))reveal+=opt(u,'report',['計算採用的觀測資料','Readings used for calculation'],s.report,[['scene',['圖中量測','Current geometry']],['equal',['另測試兩個相等的讀數 3/4','Test equal readings of 3/4']]]);
      if(u.visible('ratios')){
        reveal+='<div data-sight="ratios" data-lab-result>'+u.math('tan α<sub>A</sub> = '+(g.tanA?fraction(g.tanA):u.t('未定義','undefined'))+'，tan α<sub>B</sub> = '+(g.tanB?fraction(g.tanB):u.t('未定義','undefined')))+'</div>';
        if(s.report==='equal')reveal+=note(u,'上列是目前圖形的量測。另一次測量假設兩站讀數都是 3/4，用以下方程檢驗。','The values above measure the current figure. The separate inverse problem assumes both reported tangents are 3/4.');
      }
      if(u.visible('equation')||u.visible('solution')){
        if(s.arrangement!==g.relation)reveal+=result(u,'station-check','請先根據 A、B、F 的實際次序選擇站位。','First identify the arrangement from the actual order of A, B and F.');
        else if(g.relation==='aligned')reveal+=result(u,'station-check','一條視線垂直，不能為此站列正切方程。','One sight line is vertical, so no tangent equation is available for that station.');
        else{
          const sol=inverse(g.span,g.m,g.n,g.relation);
          if(u.visible('equation')){
            reveal+=opt(u,'unknown',['x 所代表的量','Meaning of x'],s.unknown,[['near',['較近站至塔的距離','Nearer station to tower']],['far',['較遠站至塔的距離','Farther station to tower']]])+
              result(u,'relation',g.relation==='same'?'站距 = 遠距 − 近距。':'站距 = 遠距 + 近距。',g.relation==='same'?'Station separation = farther run − nearer run.':'Station separation = farther run + nearer run.')+
              '<div data-sight="equation" data-lab-result>'+u.math(symbolicEquation(s,g))+'</div>';
          }
          if(u.visible('solution')){
            if(!sol)reveal+=result(u,'solution','兩個不同的同側站若有相等正切值，方程要求站距為零；沒有有限的測高解。','Equal positive tangents from distinct same-side stations would require zero separation. There is no finite solution.');
            else{
              const n=shown(sol.near),h=shown(sol.height),total=shown(N.calc('+',sol.height,N.parse(String(s.eye))));
              reveal+=result(u,'solution','近站距離 '+n+' m；眼睛以上高度 '+h+' m；離地高度 '+total+' m。','Nearer run '+n+' m; height above eye level '+h+' m; height above ground '+total+' m.');
              if(s.report==='equal')reveal+=note(u,'若這兩個相等讀數屬實，塔腳在兩站的中點。','With these equal readings, the inferred tower foot is the midpoint between the two stations.');
            }
          }
        }
      }
      return G.workspace(dualFigure(s,g,u),controls)+reveal+setup;
    }
  };
  const strip=x=>String(x??'').normalize('NFKC').trim().replace(/\s*m$/i,'');
  function angleOK(raw,angle){
    const value=String(raw??'').normalize('NFKC').trim().replace(/\s*°$/,'').trim();
    return N.same(N.parse(value),N.frac(angle));
  }
  const numberOK=(x,n)=>N.same(N.parse(strip(x)),N.parse(String(G.round(n,8))));
  const sfText=n=>n.toPrecision(3);
  const sfOK=(x,n)=>N.matchesSignificantFigures(strip(x),n,3);
  function problemFigure(nodes,lines,config={}){
    return u=>{
      const pts=Object.values(nodes),v=view({xmin:Math.min(...pts.map(q=>q[0])),xmax:Math.max(...pts.map(q=>q[0])),ymax:Math.max(...pts.map(q=>q[1]))},39);
      let body=G.line(v,[v.world([14,0])[0],0],[v.world([W-14,0])[0],0],C.muted,2);
      lines.forEach(([a,b,c,d])=>body+=G.line(v,nodes[a],nodes[b],c||C.ink,2.4,d||''));
      if(config.right){const [j,a,b]=config.right;body+=square(v,nodes[j],nodes[a][0]-nodes[j][0],nodes[b][1]-nodes[j][1]);}
      Object.values(nodes).forEach(q=>body+=G.point(v,q,C.ink,3.2));
      const items=Object.entries(nodes).map(([n,q])=>[n,q,Math.abs(q[1])<eps?[0,18]:[-9,-15]]);
      return u.svg(body+labels(v,items),['練習的垂直剖面圖：地面水平','Practice elevation on level ground'],W,H);
    };
  }
  const b=(zh,en)=>[zh,en],banks=[['angle-leg','reverse'],['camera','two-rays'],['same','between','equal']];
  const integer=(r,a,b)=>G.integer(r,a,b),choice=(r,arr)=>arr[integer(r,0,arr.length-1)];
  function shuffled(r,items){const list=items.slice();for(let i=list.length-1;i>0;i--){const j=integer(r,0,i);[list[i],list[j]]=[list[j],list[i]];}return list;}
  function generate(r,level,forced,first=false){
    const kind=forced||choice(r,banks[level]),direction=first?1:choice(r,[-1,1]);
    let q={family:kind};
    if(kind==='angle-leg'){
      const eye=first?2:integer(r,1,4),gap=first?3:integer(r,2,8),h=eye+gap,run=first?4:integer(r,4,15),x=direction*run;
      const points={E:[0,eye],T:[x,h],P:[0,0],Q:[x,0],J:[x,eye]};
      q.figure=problemFigure(points,[['P','E'],['Q','T'],['E','T',C.orange],['E','J',C.teal,'5 4']],{right:['J','E','T']});
      q.prompt=b('地面水平。觀察者 E 離地 '+eye+' m，目標 T 離地 '+h+' m，水平相距 '+run+' m。J 是眼睛水平線與目標杆的交點。選從 E 看到的仰角，並求它的對邊長度。',
        'On level ground E is '+eye+' m high, T is '+h+' m high, and their horizontal separation is '+run+' m. J is where the eye-level horizontal meets the target staff. Choose the elevation angle at E and give its opposite leg in metres.');
      q.fields=[b('仰角','Elevation angle'),b('對邊（m）','Opposite leg (m)')];
      q.fieldChoices={0:shuffled(r,['JET','ETJ','EJT'].map(s=>[s,['∠'+s,'∠'+s]]))};q.answer=['JET',gap];
      q.grade=x=>Array.isArray(x)&&['JET','TEJ'].includes(String(x[0]).replace('∠','').toUpperCase())&&numberOK(x[1],gap);
      q.hint=b('角名中間的字母是觀察者。垂直邊由 J 的高度量到 T。','The middle letter names the observer. The vertical leg runs from eye level at J to T.');
      q.diagnose=x=>Array.isArray(x)&&numberOK(x[1],h)?b('目標的離地高度包含眼睛以下的一段。先把兩端同時升高，觀察哪一段保持不變。','Ground height includes the part below eye level. Raise both ends together and identify the unchanged vertical leg.'):q.hint;
      q.solution=b('角為 ∠JET（或 ∠TEJ）；JT = '+h+' − '+eye+' = '+gap+' m。','The angle is ∠JET or ∠TEJ. JT = '+h+' − '+eye+' = '+gap+' m.');
    }else if(kind==='reverse'){
      const angle=integer(r,23,67),h=integer(r,5,13),run=h/Math.tan(G.radians(angle)),rise=first||r()<.5,lo=integer(r,1,3),x=direction*run;
      const points={E:[0,lo+(rise?0:h)],T:[x,lo+(rise?h:0)],J:[x,lo+(rise?0:h)],K:[0,lo+(rise?h:0)]};
      q.figure=problemFigure(points,[['E','T',C.orange],['E','J',C.teal,'4 4'],['T','K',C.purple,'4 4']]);
      const type=rise?'down':'up';
      q.prompt=b('從 E 望向 T 的'+(rise?'仰角':'俯角')+'是 '+angle+'°。換到 T 望向 E，方向和角度是甚麼？',
        'From E, T is seen at an angle of '+(rise?'elevation':'depression')+' of '+angle+'°. Reverse the observation: from T looking at E, give the direction and angle.');
      q.fields=[b('觀察方向','Viewing direction'),b('角度（°）','Angle (°)')];
      q.fieldChoices={0:shuffled(r,['up','down','level'].map(k=>[k,labelMap[k]]))};q.answer=[type,angle];
      q.grade=x=>Array.isArray(x)&&x[0]===type&&angleOK(x[1],angle);
      q.hint=b('過兩端各畫水平線。它們平行，視線是截線。','Draw a horizontal through each endpoint. They are parallel and the sight line is a transversal.');
      q.diagnose=x=>Array.isArray(x)&&angleOK(x[1],90-angle)&&angle!==45?b('觀測基準都是水平線。反向後是內錯角，並非由垂直方向量度的餘角。','Both baselines are horizontal. The reverse angle is an alternate angle; measuring from a vertical would give the complement.'):q.hint;
      q.solution=b('由 T 望向 E 是'+labelMap[type][0]+' '+angle+'°。兩水平線平行，所以角的大小相同。','The reverse view is '+labelMap[type][1]+' at '+angle+'°. Parallel horizontals give equal alternate angles.');
    }else if(kind==='camera'){
      const h=first?2.1:integer(r,12,88)/10,ang=first?30:choice(r,[30,60]),run=h/Math.tan(G.radians(ang)),x=direction*run;
      const points={E:[0,h],P:[0,0],T:[x,0],J:[x,h]};
      q.figure=problemFigure(points,[['P','E'],['E','T',C.orange],['E','J',C.teal,'4 4']]);
      const hq=N.parse(String(h)),squareH=N.calc('×',hq,hq),squared=N.calc(ang===30?'×':'÷',squareH,N.frac(3));
      const exact=String(h)+'√3'+(ang===60?'/3':'');
      q.prompt=b('相機 E 在水平地面上方 '+h+' m，以 '+ang+'° 俯角望向地面的 T。求水平距離 PT，先寫準確根式，再寫 3 位有效數字的米數。',
        'Camera E is '+h+' m above level ground and looks down at T at '+ang+'°. Find the horizontal distance PT in metres, first as an exact radical and then to 3 significant figures.');
      q.fields=[b('準確水平距離（m）','Exact horizontal distance (m)'),b('3 位有效數字（m）','3 significant figures (m)')];q.answer=[exact,sfText(run)];
      q.grade=x=>Array.isArray(x)&&N.matchesPositiveRoot(strip(x[0]),squared)&&sfOK(x[1],run);
      q.hint=b('畫出眼睛水平線與地面的兩個內錯角。正切的分母是所求的水平距離。','Draw the alternate angles on the eye-level horizontal and the ground. The unknown run is the denominator in tangent.');
      q.diagnose=x=>Array.isArray(x)&&N.matchesPositiveRoot(strip(x[0]),squared)?b('準確距離已正確。最後才四捨五入，並明確寫出三位有效數字。','Your exact distance is correct. Round at the end and show exactly three significant digits.'):q.hint;
      q.solution=b('PT = '+h+' ÷ tan '+ang+'° = '+exact+' m，約 '+sfText(run)+' m。','PT = '+h+' ÷ tan '+ang+'° = '+exact+' m, approximately '+sfText(run)+' m.');
    }else if(kind==='two-rays'){
      const h=integer(r,3,10),a=choice(r,[22,25,30,35]),t=choice(r,[46,50,55,60]),far=h/Math.tan(G.radians(a)),near=h/Math.tan(G.radians(t)),distance=far-near;
      q.figure=problemFigure({E:[0,h],P:[0,0],Q:[direction*far,0],R:[direction*near,0]},[['P','E'],['E','Q',C.blue],['E','R',C.orange]]);
      q.prompt=b('E 在地面上方 '+h+' m。相機先以 '+a+'° 俯角指向 Q，再向同一側向下轉，加大至 '+t+'° 俯角指向 R。選擇地面光點移動的方向，並求 QR（3 位有效數字，m）。',
        'E is '+h+' m above level ground. The camera initially points at Q at a depression of '+a+'°, then tilts farther down on the same side to R at '+t+'°. Give the direction of the ground spot and QR in metres to 3 significant figures.');
      q.fields=[b('光點相對站腳 P 的移動','Spot movement relative to foot P'),b('QR（m，3 位有效數字）','QR (m, 3 significant figures)')];
      q.fieldChoices={0:shuffled(r,[['toward',b('移向 P','Towards P')],['away',b('遠離 P','Away from P')]])};q.answer=['toward',sfText(distance)];
      q.grade=x=>Array.isArray(x)&&x[0]==='toward'&&sfOK(x[1],distance);
      q.hint=b('為兩條視線分別找水平距離，最後比較兩個落點。','Find a horizontal run for each ray, then compare the positions of the two ground points.');
      q.solution=b('較大的俯角對應較短水平距離。QR = '+h+'/tan '+a+'° − '+h+'/tan '+t+'° ≈ '+sfText(distance)+' m。','A greater depression gives a shorter run. QR = '+h+'/tan '+a+'° − '+h+'/tan '+t+'° ≈ '+sfText(distance)+' m.');
    }else if(kind==='same'||kind==='between'){
      const between=kind==='between',near=first&&!between?12:integer(r,4,16),far=first&&!between?18:near+integer(r,3,12);
      const height=first&&!between?9:integer(r,5,15),eye=first&&!between?1.4:integer(r,10,20)/10,sep=between?far+near:far-near;
      const fa=first?'A':choice(r,['A','B']),nb=fa==='A'?'B':'A',m=ratioText(ratio(height,far)),n=ratioText(ratio(height,near)),total=G.round(height+eye,1);
      const points={F:[0,0],T:[0,total],J:[0,eye],[fa]:[-direction*far,eye],[nb]:[direction*(between?near:-near),eye]};
      q.figure=problemFigure(points,[['F','T'],[fa,'T',C.blue],[nb,'T',C.orange],[fa,'J',C.teal,'4 4'],[nb,'J',C.teal,'4 4']]);
      const ordered=Object.entries(points).filter(([name])=>[fa,nb,'F'].includes(name)).sort((a,b)=>a[1][0]-b[1][0]).map(x=>x[0]).join(' → ');
      q.prompt=b('地面由左至右為 '+ordered+'。兩站眼睛同高 '+eye+' m，相距 '+sep+' m。較遠站 '+fa+'、較近站 '+nb+' 望塔頂的仰角正切分別為 '+m+'、'+n+'。選出符合站位及變數定義的方程，再求近站至塔距離、塔頂高於眼睛的量及總塔高。',
        'Ground order from left to right is '+ordered+'. The stations are '+sep+' m apart at the same eye height of '+eye+' m. Tangents of elevation at farther '+fa+' and nearer '+nb+' are '+m+' and '+n+', respectively. Select a valid equation with its variable definition, then find the nearer run, rise above the eyes and total tower height in metres.');
      const xNear=between?'('+sep+' − x)':'(x + '+sep+')',xFar=between?'('+sep+' − x)':'(x − '+sep+')';
      const options=[['near',b('x 為近距：'+xNear+' × '+m+' = x × '+n,'x = nearer run: '+xNear+' × '+m+' = x × '+n)],['far',b('x 為遠距：x × '+m+' = '+xFar+' × '+n,'x = farther run: x × '+m+' = '+xFar+' × '+n)],
        ['wrong-order',b('x 為近距：'+(between?'(x + '+sep+')':'('+sep+' − x)')+' × '+m+' = x × '+n,'x = nearer run: '+(between?'(x + '+sep+')':'('+sep+' − x)')+' × '+m+' = x × '+n)],
        ['slopes',b('x 為近距：'+xNear+' × '+n+' = x × '+m,'x = nearer run: '+xNear+' × '+n+' = x × '+m)]];
      q.fields=[b('模型方程','Equation and variable'),b('近距（m）','Nearer run (m)'),b('眼睛以上高度（m）','Rise above the eyes (m)'),b('總塔高（m）','Total tower height (m)')];
      q.fieldChoices={0:shuffled(r,options)};q.answer=['near',near,height,total];
      q.grade=x=>Array.isArray(x)&&['near','far'].includes(x[0])&&[near,height,total].every((v,i)=>numberOK(x[i+1],v));
      q.hint=b('先在地面找塔腳。兩站在同側時兩段距離相減；塔腳在中央時兩段相加。','Locate the tower foot first. Take the difference of runs for stations on one side, and their sum for a foot between them.');
      q.diagnose=x=>Array.isArray(x)&&x[0]==='wrong-order'?q.hint:Array.isArray(x)&&x[0]==='slopes'?b('較遠距離乘較小正切，與較近距離乘較大正切給出同一個垂直差。','The farther run uses the smaller tangent. Both products give the same vertical rise.'):
        Array.isArray(x)&&numberOK(x[3],height)?b('你算出的是眼睛以上的高度。地面至眼睛的高度也屬於塔的總高。','You obtained the rise above the eyes. Include eye height in the total above ground.'):q.hint;
      q.solution=b('設 x 為近距。'+xNear+' × '+m+' = x × '+n+'，得 x = '+near+' m。垂直差 '+height+' m，塔高 '+total+' m。',
        'With x the nearer run, '+xNear+' × '+m+' = x × '+n+' gives '+near+' m. The rise is '+height+' m and the total tower height is '+total+' m.');
    }else{
      const span=2*integer(r,4,12),m=choice(r,[.5,.75,1,1.5]),rise=G.round(span*m/2,4);
      const pts={A:[-span/2,1.5],B:[span/2,1.5],F:[0,0],J:[0,1.5],T:[0,1.5+rise]};
      q.figure=problemFigure(pts,[['F','T'],['A','T',C.blue],['B','T',C.orange],['A','B',C.teal,'4 4']]);
      q.prompt=b('兩個不同的觀測站相距 '+span+' m、眼睛同高，報稱望向同一高處的正切都是 '+m+'。若兩站都在塔的同側，有沒有有限的解？若塔腳反而在兩站之間，求塔腳到每一站的水平距離。圖示後一種可能。',
        'Two distinct stations are '+span+' m apart at equal eye level. Both report a tangent of '+m+' to the same elevated point. Is there a finite same-side solution? If the foot lies between them instead, find its horizontal distance from each station. The figure shows the latter arrangement.');
      q.fields=[b('同側有有限解？','Finite same-side solution?'),b('塔腳至每一站（m）','Distance to each station (m)')];q.fieldChoices={0:shuffled(r,[['yes',b('有','Yes')],['no',b('沒有','No')]])};
      q.answer=['no',span/2];q.grade=x=>Array.isArray(x)&&x[0]==='no'&&numberOK(x[1],span/2);
      q.hint=b('相同垂直差與相同正切，決定相同的水平距離。','Equal rises and equal tangents require equal horizontal runs.');
      q.solution=b('同側不同站的距離不同，故無有限解。塔腳在中央時是中點，每站相距 '+span/2+' m。','Distinct same-side stations have unequal runs, so no finite solution exists there. Between the stations the foot is their midpoint, '+span/2+' m from each.');
    }
    q.diagnose||=()=>q.hint;return q;
  }
  const seen=[0,0,0],section={number:2,path:'8.2-elevation-depression',title:['仰角與俯角','Angles of Elevation and Depression'],modules:[single,dual],generate:(r,l)=>generate(r,l),
    practice(r,l){const list=banks[l],n=seen[l]++;return generate(r,l,list[n%list.length],n<list.length);}};
  (root.S3Applications||={})[2]=section;
  if(typeof module!=='undefined'&&module.exports)module.exports={section,geometry,singleData,dualData,inverse,checkSetup,generate,banks,sfOK,soloView,dualView};
})(globalThis);
