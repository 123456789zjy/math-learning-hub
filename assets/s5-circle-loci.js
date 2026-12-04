(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,rev,row,note}=T,v=T.frame(.85);
  const num=n=>String(+n.toFixed(4)).replace('-','−'),pair=p=>'('+p.map(num).join(', ')+')';
  const add=(p,q)=>[p[0]+q[0],p[1]+q[1]],sub=(p,q)=>[p[0]-q[0],p[1]-q[1]],mul=(p,t)=>[p[0]*t,p[1]*t],dot=(p,q)=>p[0]*q[0]+p[1]*q[1],norm=p=>Math.hypot(...p),perp=p=>[-p[1],p[0]];
  const polar=a=>[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)];
  const defaults=()=>({O:[0,0],P:[4,2],A:[-2,0],B:[2,0],r:3,k:1,h:1,t:30,off:2,cond:'points',samples:[],sq:9,mode:'move'});
  function axisLine(n,c,color){if(!norm(n))return '';const d=perp(n),p=mul(n,c/dot(n,n)),ends=T.U.clipLine(p,add(p,d),v.bounds);return ends?G.line(v,ends[0],ends[1],color,2):'';}
  function ring(o,r,col=C.teal){if(r<0)return '';if(r===0)return G.point(v,o,col,4);const [x,y]=v.point(o);return '<circle cx="'+x+'" cy="'+y+'" r="'+r*v.scale+'" fill="none" stroke="'+col+'" stroke-width="2.3"/>';}
  function handle(k,p,col){return G.mark(v,p,k,col,k)+G.label(v,p,k,col,13,[9,-12]);}
  function ratio(A,B,k){
    const d=norm(sub(A,B));
    if(d===0)return {kind:k===1?'all-except-B':'empty'};
    if(k===1){const normal=sub(B,A);return {kind:'line',normal,c:dot(normal,mul(add(A,B),.5))};}
    return {kind:'circle',o:mul(sub(A,mul(B,k*k)),1/(1-k*k)),r:k*d/Math.abs(1-k*k)};
  }
  function crossings(O,r,n,c){
    const size=norm(n),unit=mul(n,1/size),d=c/size-dot(unit,O),foot=add(O,mul(unit,d)),disc=r*r-d*d;
    const eps=1e-10*Math.max(1,r*r);return {foot,disc,pts:disc< -eps?[]:Math.abs(disc)<=eps?[foot]:[add(foot,mul(perp(unit),Math.sqrt(disc))),sub(foot,mul(perp(unit),Math.sqrt(disc)))]};
  }
  function contacts(O,r,P){const w=sub(P,O),d=dot(w,w);if(d<r*r-1e-10)return [];if(Math.abs(d-r*r)<1e-10)return [P];const f=add(O,mul(w,r*r/d)),side=mul(perp(w),r*Math.sqrt(d-r*r)/d);return [add(f,side),sub(f,side)];}
  function model(mode,title){return {title,initial:defaults,
    act(s,k,z){if(k==='pin')return {...s,samples:[...s.samples.slice(-15),s.P.slice()]};
      if(k==='clear')return {...s,samples:[]};return {...s,[k]:k==='mode'||k==='cond'?z:Number(z),samples:k==='t'?s.samples:[]};},
    move(s,k,pos){const p=v.world(pos).map(z=>G.clamp(Math.round(z*4)/4,-7,7));
      if(k==='R')return {...s,r:G.clamp(Math.round(norm(sub(p,s.O))*4)/4,.25,7)};
      if(k==='T'){const d=sub(p,s.O);return {...s,t:Math.atan2(d[1],d[0])*180/Math.PI};}
      if(k==='L')return {...s,off:Math.round(dot(p,polar(s.t))*4)/4};
      return ['O','A','B','P'].includes(k)?{...s,[k]:p,samples:k==='P'?s.samples:[]}:s;},
    render(s,u){
      const {O,P,A,B,r,k,t,h}=s;let drawing=T.P.grid(v),info='',controls='';
      const tool=(key,z,e)=>rev(u,key,z,e),result=(key,z,e)=>{info+=T.ev(u,key,z,e);};
      const slider=(id,z,e,min,max,step=1)=>u.range(id,b(z,e),s[id],min,max,step);
      const direction=polar(t),T0=add(O,mul(direction,r));
      if(mode==='locus'||mode==='ratio'){
        const type=mode==='ratio'?'ratio':s.cond,rule=type==='ratio'||type==='points'?ratio(A,B,type==='ratio'?k:1):null;
        const PA=norm(sub(P,A)),PB=norm(sub(P,B));
        if(rule){drawing+=handle('A',A,C.blue)+handle('B',B,C.teal);if(u.visible('exact')){if(rule.kind==='circle')drawing+=ring(rule.o,rule.r,C.purple);if(rule.kind==='line')drawing+=axisLine(rule.normal,rule.c,C.purple);
          if(rule.kind==='all-except-B'||rule.kind==='empty')result('degenerate',type==='points'?'兩參考點重合，每一點均等距。':k===1?'除重合點外，所有點均符合。':'沒有符合的點。',type==='points'?'The reference points coincide; all points are equidistant.':k===1?'All points except the coincident reference point qualify.':'No point qualifies.');}
          if(u.visible('measure'))result('measure','PA ≈ '+num(PA)+'，PB ≈ '+num(PB)+'；'+(type==='ratio'&&PB===0?'分母為零。':'差值 ≈ '+num(PA-(type==='ratio'?k:1)*PB)),'PA ≈ '+num(PA)+', PB ≈ '+num(PB)+'; '+(type==='ratio'&&PB===0?'zero denominator.':'residual ≈ '+num(PA-(type==='ratio'?k:1)*PB)));
          if(mode==='ratio'&&u.visible('equation'))info+=T.form(u,'equation','(x − ('+A[0]+'))² + (y − ('+A[1]+'))² = '+k+'²[(x − ('+B[0]+'))² + (y − ('+B[1]+'))²]　 P ≠ B');
        }else if(type==='point'){drawing+=handle('O',O,C.blue);if(u.visible('exact'))drawing+=ring(O,r,C.purple);if(u.visible('measure'))info+=T.form(u,'measure','OP ≈ '+num(norm(sub(P,O))));}
        else if(type==='bisectors'){drawing+=axisLine([1,0],0,C.blue)+axisLine([0,1],h,C.teal);if(u.visible('exact'))drawing+=axisLine([-1,1],h,C.purple)+axisLine([1,1],h,C.purple);if(u.visible('measure'))info+=T.form(u,'measure','d₁ = '+num(Math.abs(P[0]))+'　 d₂ = '+num(Math.abs(P[1]-h)));}
        else{drawing+=axisLine([0,1],h,C.blue);if(u.visible('exact'))drawing+=axisLine([0,1],h+r,C.purple)+axisLine([0,1],h-r,C.purple);if(u.visible('measure'))drawing+=G.line(v,P,[P[0],h],C.orange,2,'4 3');}
        drawing+=s.samples.map(p=>G.point(v,p,C.muted,3)).join('')+handle('P',P,C.orange);
        controls+=(mode==='ratio'?slider('k','距離比 PA/PB','Distance ratio PA/PB',.5,3,.5):u.select('cond',b('軌跡條件','Locus condition'),type,[['points',b('到 A、B 等距','Equidistant from A and B')],['point',b('到 O 的距離為 r','Distance r from O')],['line',b('到 y = h 的距離為 r','Distance r from y = h')],['bisectors',b('到 x = 0 和 y = h 等距','Equidistant from x=0 and y=h')]])+(type==='point'||type==='line'?slider('r','距離 r','Distance r',.5,5,.5):'')+(type==='line'||type==='bisectors'?slider('h','直線高度 h','Line offset h',-3,3):''))+
          row(u.button('pin',b('留下此測試點','Pin trial point')),u.button('clear',b('清除記錄點','Clear samples')),tool('measure','量度距離','Measure distances'),tool('exact','揭示完整軌跡','Reveal complete locus'),mode==='ratio'?tool('equation','列軌跡方程','Reveal locus equation'):'');
      }else if(mode==='circle'){
        const q=s.mode==='general'?s.sq:r*r;drawing+=ring(O,q<0?-1:Math.sqrt(q))+handle('O',O,C.blue);
        if(s.mode!=='general')drawing+=handle('R',add(O,[r,0]),C.teal);
        const [x,y]=O,constant=x*x+y*y-q;
        if(u.visible('equation'))info+=T.form(u,'equation','(x − ('+x+'))² + (y − ('+y+'))² = '+num(q))+T.form(u,'expanded',T.expression([1,1,-2*x,-2*y,constant],['x²','y²','x','y',''])+' = 0');
        if(q<=0)result('type',q===0?'軌跡只有圓心一點。':'沒有實點滿足方程。',q===0?'The locus is the centre point.':'The equation has no real points.');
        controls=T.sel(u,'mode',b('輸入形式','Input form'),s.mode,[['move',b('拖動圓心及半徑','Move centre and radius')],['general',b('指定平方半徑的右方值','Set the squared-distance constant')]])+(s.mode==='general'?slider('sq','方程右方值','Squared-distance constant',-6,25):slider('r','半徑','Radius',.25,7,.25))+tool('equation','對照兩種方程','Compare both equations');
      }else if(mode==='mid'){
        const mid=mul(add(B,T0),.5),centre=mul(add(B,O),.5);drawing+=ring(O,r,C.blue)+handle('O',O,C.blue)+handle('B',B,C.teal)+handle('T',T0,C.orange)+G.line(v,B,T0,C.muted,1,'4 3')+G.point(v,mid,C.purple,5)+G.label(v,mid,'M',C.purple,13,[8,-10]);
        if(u.visible('locus'))drawing+=ring(centre,r/2,C.purple)+G.point(v,centre,C.purple,4);
        if(u.visible('bounds'))info+=T.form(u,'bounds','min BT = '+num(Math.abs(norm(sub(B,O))-r))+'　 max BT = '+num(norm(sub(B,O))+r));
        controls=slider('r','原圓半徑','Source circle radius',.5,6,.5)+slider('t','動點方向 °','Moving-point direction °',-180,180)+row(tool('locus','描出中點軌跡','Trace the midpoint locus'),tool('bounds','核對 BT 的範圍','Check the range of BT'));
      }else{
        drawing+=ring(O,r)+handle('O',O,C.blue);controls+=slider('r','半徑 r','Radius r',.5,6,.5);
        if(mode==='cross'||mode==='power'){
          if(mode==='power')drawing+=handle('P',P,C.orange);
          const c=mode==='power'?dot(direction,P):s.off,hits=crossings(O,r,direction,c);
          drawing+=axisLine(direction,c,C.blue);
          if(mode==='cross')drawing+=handle('L',mul(direction,c),C.orange);
          controls+=slider('t','法向角 °','Normal angle °',-180,180)+(mode==='cross'?slider('off','直線偏移','Line offset',-8,8,.25):'');
          if(u.visible('foot'))drawing+=G.line(v,O,hits.foot,C.orange,2,'3 3')+G.point(v,hits.foot,C.orange,4);
          if(u.visible('hits')){drawing+=hits.pts.map(p=>G.point(v,p,C.purple,5)).join('');result('hits','交點 '+hits.pts.length+' 個：'+hits.pts.map(pair).join(', '),'Intersections ('+hits.pts.length+'): '+hits.pts.map(pair).join(', '));}
          if(u.visible('rule'))info+=T.form(u,'rule',mode==='cross'?'r² − d² ≈ '+num(hits.disc):'OP² − r² ≈ '+num(dot(sub(P,O),sub(P,O))-r*r));
          controls+=row(tool('foot','畫圓心垂足','Construct perpendicular foot'),tool('hits','顯示交點','Show intersections'),tool('rule',mode==='power'?'揭示有向點冪':'比較 r² 與 d²',mode==='power'?'Reveal signed power':'Compare r² and d²'));
        }else{
          const points=s.mode==='at'?[T0]:contacts(O,r,P);drawing+=s.mode==='at'?handle('T',T0,C.orange):handle('P',P,C.orange);
          if(u.visible('radius'))for(const pt of points)drawing+=G.line(v,O,pt,C.orange,2,'4 3');
          if(u.visible('tangent'))for(const pt of points){const n=sub(pt,O);drawing+=axisLine(n,dot(n,pt),C.purple)+G.point(v,pt,C.purple,4);}
          if(u.visible('tangent'))for(const [i,pt] of points.entries()){
            const normal=sub(pt,O),rhs=dot(normal,pt);
            const integer=normal.every(n=>Math.abs(n-Math.round(n))<1e-9)&&Math.abs(rhs-Math.round(rhs))<1e-9;
            const clean=z=>Math.abs(z)<1e-10?'0':num(z);
            const equation=integer?T.expression(normal.map(Math.round),['x','y'])+' = '+Math.round(rhs):
              '('+clean(normal[0])+')x + ('+clean(normal[1])+')y ≈ '+clean(rhs);
            info+=T.form(u,'tangent'+i,equation);
          }
          if(u.visible('tangent'))result('count','可作 '+points.length+' 條切線。','Number of tangent lines: '+points.length+'.');
          controls+=T.sel(u,'mode',b('切線條件','Tangent condition'),s.mode,[['move',b('經指定點 P','Through a given P')],['at',b('在圓上 T','At T on the circle')]])+(s.mode==='at'?slider('t','半徑方向 °','Radius direction °',-180,180):'')+row(tool('radius','畫接觸半徑','Draw contact radii'),tool('tangent','作全部切線','Construct all tangents'));
        }
      }
      return G.workspace(u.svg(drawing,title,T.P.W,T.P.H,'group')+info,controls);
    }};}
  const n17=[b('軌跡的概念','Concept of loci'),b('軌跡方程','Equations of loci'),b('圓的方程','Equations of circles'),b('軌跡應用（增潤）','Locus applications (enrichment)')],n25=[b('直線與圓的交點','Line-circle intersections'),b('圓的切線方程','Tangent equations')];
  function practice(n,r,l){
    const H=T.rnd(r,-3,3),K=T.rnd(r,-3,3),m=T.rnd(r,1,4),R=T.rnd(r,2,6);let prompt,ans,fields,judge,questionLineX,circleRadius=R;
    const centre='('+H+', '+K+')';
    if(n===1){prompt=b('點 P 到 y = '+K+' 的距離為 '+R+'。'+(l===0?'求較高軌跡的 y。':'從小至大列出所有可能的 y。'),'P is distance '+R+' from y = '+K+'. '+(l===0?'Give the upper locus ordinate.':'Give every possible y in ascending order.'));ans=l===0?[K+R]:[K-R,K+R];}
    if(n===2){const A=H-m,B=H+m;if(l===0){prompt=b('點到 ('+A+', '+K+') 和 ('+B+', '+K+') 等距，求其 x。','A point is equidistant from ('+A+', '+K+') and ('+B+', '+K+'). Give x.');ans=[H];}
      else{const k=l===1?2:3;const obj=ratio([A,K],[B,K],k);prompt=b('PA/PB = '+k+'，A、B 分別是 ('+A+', '+K+')、('+B+', '+K+')。求軌跡圓心的橫坐標及半徑。','PA/PB = '+k+', A=('+A+', '+K+'), B=('+B+', '+K+'). Give the centre abscissa and locus radius.');ans=[obj.o[0],obj.r];fields=[b('圓心 x','Centre x'),b('半徑','Radius')];}}
    if(n===3){const c=H*H+K*K-R*R;prompt=b('圓 '+T.expression([1,1,-2*H,-2*K,c],['x²','y²','x','y',''])+' = 0。'+(l===0?'求圓心。':'求圓心及半徑。'),'Circle '+T.expression([1,1,-2*H,-2*K,c],['x²','y²','x','y',''])+' = 0. '+(l===0?'Find the centre.':'Find its centre and radius.'));ans=l===0?[H,K]:[H,K,R];fields=[['h','h'],['k','k'],...(l===0?[]:[['r','r']])];}
    if(n===4){const Bx=H+2*m,By=K-2;prompt=b('T 沿圓心 '+centre+'、半徑 '+R+' 的圓移動。M 為 T 與 ('+Bx+', '+By+') 的中點。求 M 軌跡的'+(l===0?'半徑。':'圓心及半徑。'),'T moves on a circle centred at '+centre+' with radius '+R+'. M is midway between T and ('+Bx+', '+By+'). Find the '+(l===0?'locus radius.':'locus centre and radius.'));ans=l===0?[R/2]:[H+m,K-1,R/2];fields=l===0?[['r','r']]:[['h','h'],['k','k'],['r','r']];}
    if(n===5){const r0=5*m,offset=l===0?T.pick(r,[0,r0,r0+1]):3*m;questionLineX=H+offset;circleRadius=r0;prompt=b('圓心 '+centre+'，半徑 '+r0+'，直線 x = '+(H+offset)+'。'+(l===0?'有多少個交點？':'由小至大列出交點的 y。'),'A circle centred at '+centre+' has radius '+r0+'. For x = '+(H+offset)+', '+(l===0?'how many intersections?':'give the intersection ordinates in ascending order.'));ans=l===0?[offset>r0?0:offset===r0?1:2]:[K-4*m,K+4*m];}
    if(n===6){if(l===0){prompt=b('圓心 '+centre+'，半徑 '+R+'。經 ('+(H+R+1)+', '+K+') 可作多少條切線？','For centre '+centre+' and radius '+R+', how many tangents pass through ('+(H+R+1)+', '+K+')?');ans=[2];}
      else{const pt=[H+3*m,K+4*m],d=3*pt[0]+4*pt[1];prompt=b('圓心 '+centre+'，半徑 '+(5*m)+'，求圓上 '+pair(pt)+' 處的切線方程。','Find the tangent at '+pair(pt)+' on the circle with centre '+centre+' and radius '+(5*m)+'.');ans=[T.standard([3,4,-d])];fields=[b('直線方程','Line equation')];judge=v=>T.equationOK(v[0],[3,4,-d]);}}
    const fraction=z=>{if(typeof z==='string')return z;for(let d=1;d<=32;d++)if(Math.abs(z*d-Math.round(z*d))<1e-8)return T.str(T.div(Math.round(z*d),d));return String(z);};
    const answers=ans.map(fraction);
    const figure=u=>{
      const frame={...G.frame(212,128,15),bounds:{xmin:-13,xmax:13,ymin:-7.6,ymax:7.6}};
      const circle=(o,r)=>{const [x,y]=frame.point(o);return '<circle cx="'+x+'" cy="'+y+'" r="'+r*frame.scale+'" stroke="'+C.teal+'" stroke-width="2" fill="none"/>';};
      const mark=(p,name)=>G.point(frame,p,C.orange,4)+G.label(frame,p,name,C.ink,12,[8,-9]);
      const ref=[H,K],rr=n===6&&l!==0?5*m:circleRadius;
      // Fit both axes with one scale, including the outermost marked point.
      if(n>=3){
        const extent=Math.max(rr+Math.abs(H),rr+Math.abs(K),Math.abs(H)+2*m,2);
        const w=G.frame(212,123,Math.min(17,100/extent));Object.assign(frame,w);
      }
      let body='';
      if(n===1){body=G.line(frame,[-12,K],[12,K],C.blue,2)+G.label(frame,[0,K],'y = '+K,C.blue,14,[0,-12]);}
      if(n===2){body=mark([H-m,K],'A')+mark([H+m,K],'B');}
      if(n===3||n===4||n===5||n===6){body=circle(ref,rr);
        if(n!==3)body+=mark(ref,'O');
        if(n===4){const t=[H,K+R],bb=[H+2*m,K-2];body+=G.line(frame,t,bb,C.muted,1.5)+mark(t,'T')+mark(bb,'B')+mark(mul(add(t,bb),.5),'M');}
        if(n===5){const lineX=questionLineX;if(Number.isFinite(lineX))body+=G.line(frame,[lineX,frame.world([0,232])[1]],[lineX,frame.world([0,8])[1]],C.blue,2);}
        if(n===6)body+=mark(l===0?[H+R+1,K]:[H+3*m,K+4*m],l===0?'P':'T');
      }
      return u.svg(body,b('題目所給的幾何條件','Geometry given in the question'),424,245,'img');
    };
    return {prompt,figure,fields:fields||ans.map((_,i)=>b('答案 '+(i+1),'Answer '+(i+1))),answer:answers,grade:judge||(v=>v.length===ans.length&&v.every((x,i)=>T.q(x)&&Math.abs(T.val(x)-ans[i])<1e-7)),hint:b('把幾何條件寫成距離或垂直關係，先檢查邊界。','Express the condition using distance or perpendicularity. Check limiting cases.'),solution:b('按距離及圓心條件核對：'+answers.join(', '),'Using the stated distance and centre gives '+answers.join(', ')+'.')};
  }
  const m17=['locus','ratio','circle','mid'],p17=['17.1-locus','17.2-equations','17.3-circles','17.4-midpoint-locus'],p25=['25.1-intersections','25.2-tangents'];
  for(const [ch,names,paths,base] of [[17,n17,p17,0],[25,n25,p25,4]]){
    const sections=names.map((title,i)=>({number:i+1,path:paths[i],title,modules:ch===17?[model(m17[i],title)]:i===0?[model('cross',title)]:[model('tangent',title),model('power',b('點冪（增潤）','Power of a point (enrichment)'))],practiceText:T.fmt,generate:(r,l)=>practice(base+i+1,r,l)}));
    (root.FormLabs||={}).s5||={};root.FormLabs.s5[ch]={sections,chapterMock:(r=Math.random)=>sections.flatMap((s,i)=>[0,2].map(l=>({source:'upper',info:{section:ch+'.'+(i+1),topic:s.title},q:s.generate(r,l)})))};
  }
  root.S5CircleAnalytic={contacts,crossings,ratio};
  if(typeof module!=='undefined')module.exports={contacts,crossings,ratio,practice};
})(globalThis);
