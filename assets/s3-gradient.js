(function(root){
  'use strict';
  const G=root.S1Planar, N=root.SchoolNumbers, M=root.MathRenderer, C=G.colors;
  const caption=(u,zh,en)=>'<p class="lab-caption">'+u.t(zh,en)+'</p>';
  const reveal=(u,id,zh,en)=>u.reveal(id,[zh,en],['收起'+zh,'Hide '+en]);
  const result=(key,content)=>'<div data-lab-result data-gradient="'+key+'">'+content+'</div>';
  const num=(n,p=3)=>G.number(G.round(n,p));
  const measure=(run,rise)=>({
    run,rise,length:Math.hypot(run,rise),
    gradient:run>0?rise/run:null,
    angle:run||rise?G.degrees(Math.atan2(rise,run)):null
  });
  const fraction=(a,b)=>M.fraction(num(a),num(b));
  const step=(n,lo,hi,precision=1)=>G.clamp(G.round(n,precision),lo,hi);
  const rampView=G.frame(35,220,14);
  function selectedSide(view,p,name,choice){
    const [a,b]=name,selected=choice.includes(name);
    return '<g role="button" tabindex="0" aria-label="'+name+'" data-lab-action="side" data-value="'+name+'">'+
      G.line(view,p[a],p[b],selected?C.orange:C.ink,selected?4:2.4)+G.line(view,p[a],p[b],'transparent',15)+'</g>';
  }
  function endpoint(s,key,value){
    const v=Number(value);
    if(!Number.isFinite(v))return s;
    if(s.lock==='ratio'){
      const ref=s.reference,idx=key==='run'?0:1,unit=ref[idx];
      if(!unit)return s;
      const k=G.clamp(v/unit,0,Math.min(ref[0]?24/ref[0]:Infinity,ref[1]?14/ref[1]:Infinity));
      return {...s,run:ref[0]*k,rise:ref[1]*k};
    }
    if(key===s.lock)return s;
    return {...s,[key]:step(v,0,key==='run'?24:14)};
  }
  function rampAct(s,key,v){
    if(key==='lock'&&['rise','run','ratio','free'].includes(v)){
      if(v==='ratio'&&!s.run&&!s.rise)return s;
      return {...s,lock:v,reference:[s.run,s.rise]};
    }
    if(key==='run'||key==='rise')return endpoint(s,key,v);
    if(key==='factor'&&s.lock==='ratio'&&Number.isFinite(+v)){
      const [x,y]=s.reference;
      return endpoint(s,x?'run':'rise',(x||y)*Number(v)/100);
    }
    if(key==='pin')return {...s,pin:s.pin?null:[s.run,s.rise]};
    if(key==='side'&&['OF','FT','OT'].includes(v))return {...s,sides:s.sides.length===1?[s.sides[0],v]:[v]};
    if(key==='angle'&&['O','F','T'].includes(v))return {...s,angle:v};
    return s;
  }
  const ramp={
    title:['斜坡的傾斜程度','Steepness of a ramp'],fragment:'ramp',
    initial:()=>({run:12,rise:3,lock:'rise',reference:[12,3],pin:null,sides:[],angle:''}),act:rampAct,
    move(s,key,screen){
      const [x,y]=rampView.world(screen);
      if(key==='F')return endpoint(s,'run',x);
      if(key!=='T')return s;
      if(s.lock==='rise')return endpoint(s,'run',x);
      if(s.lock==='run')return endpoint(s,'rise',y);
      if(s.lock==='ratio'){
        const ref=s.reference,k=G.dot([x,y],ref)/G.dot(ref,ref);
        return ref[0]?endpoint(s,'run',ref[0]*k):endpoint(s,'rise',ref[1]*k);
      }
      return endpoint(endpoint(s,'run',x),'rise',y);
    },
    render(s,u){
      const p={O:[0,0],F:[s.run,0],T:[s.run,s.rise]},v=rampView,q=measure(s.run,s.rise);
      let pic=G.line(v,[-.6,0],[25,0],C.thin,1.2);
      if(s.pin){pic+=G.line(v,p.O,s.pin,C.purple,2,'6 4')+G.point(v,s.pin,C.purple,4);}
      pic+=G.poly(v,Object.values(p),C.thin,C.teal,.05)+['OF','FT','OT'].map(k=>selectedSide(v,p,k,s.sides)).join('');
      if(s.run&&s.rise)pic+=G.right(v,p.F,90,Math.min(.65,s.run/4,s.rise/4));
      if((s.angle==='O'||u.visible('angle'))&&q.angle>0)pic+=G.arc(v,p.O,0,q.angle,1.25,C.orange);
      pic+=G.point(v,p.O,C.ink,4)+G.mark(v,p.F,'F',C.blue,u.t('沿水平地面移動 F','Slide F along the level ground'))+
        G.mark(v,p.T,'T',C.teal,u.t('拖動斜坡頂端 T','Move the ramp endpoint T'))+
        G.vertexLabels(v,p,420,265,{O:[-1,1],F:[1,1],T:[-1,-1]});
      let ctl=caption(u,'保持高度不變，把斜坡調得較平緩。依次點選用來計算坡度的分子邊和分母邊。',
        'Make the ramp gentler at the same height. Pick the numerator side and then the denominator side for gradient.')+
        u.select('lock',['保持不變','Keep fixed'],s.lock,[['rise',['高度','Rise']],['run',['水平距離','Run']],['ratio',['傾斜方向','Inclination']],['free',['自由調整','Free movement']]])+
        u.range('run',['水平距離 OF（m）','Horizontal run OF (m)'],num(s.run,4),0,24,.1)+
        u.range('rise',['垂直距離 FT（m）','Vertical rise FT (m)'],num(s.rise,4),0,14,.1);
      if(s.lock==='ratio'){
        const [x,y]=s.reference;
        const max=Math.floor(100*Math.min(x?24/x:Infinity,y?14/y:Infinity));
        ctl=ctl.replaceAll('data-lab-control="run"','disabled data-lab-control="run"').replaceAll('data-lab-control="rise"','disabled data-lab-control="rise"');
        ctl+=u.range('factor',['相對鎖定時的大小（%）','Size relative to the pinned direction (%)'],Math.round(100*(x?s.run/x:s.rise/y)),0,max,1);
      }else if(s.lock==='rise'||s.lock==='run'){
        ctl=ctl.replaceAll('data-lab-control="'+s.lock+'"','disabled data-lab-control="'+s.lock+'"');
      }
      ctl+=G.actions(u.button('pin',s.pin?['移除比較線','Remove comparison']:['保留這條斜坡','Pin this ramp'])+
        ['FT','OF','OT'].map(k=>u.button('side',[k,k],k,s.sides.includes(k))).join(''))+
        u.math(s.sides.length?M.fraction(s.sides[0],s.sides[1]||'…'):'…')+
        u.select('angle',['哪個頂點量度傾角？','Which vertex measures inclination?'],s.angle,[['',['選頂點','Choose a vertex']],...Object.keys(p).map(k=>[k,[k,k]])])+
        G.actions(reveal(u,'lengths','兩直角邊','Leg lengths')+reveal(u,'slope','檢查坡度','Check gradient')+reveal(u,'angle','傾角','Inclination')+reveal(u,'distance','路程','Path length'));
      if(u.visible('slope')){
        const sideReason=s.sides.length===2&&s.sides.join('')!=='FTOF'?caption(u,'檢查兩邊的方向：每向前走一個水平單位，上升了多少？','Check the directions: how far does the road rise per horizontal unit?'):'';
        ctl+=result('slope',sideReason+(q.gradient===null?u.t('水平距離為零，坡度未有定義。','A zero run gives an undefined gradient.'):
          u.math('g = '+fraction(s.rise,s.run)+' ≈ '+num(q.gradient,5)+(s.rise>0?'　(1 ∶ '+num(s.run/s.rise)+')':''))));
      }
      if(u.visible('angle'))ctl+=result('angle',(s.angle&&s.angle!=='O'?caption(u,'從水平地面轉向斜坡，旋轉的中心在 O。','Turn from the level ground to the ramp about O.'):'')+
        (q.angle===null?u.t('兩點重合，沒有傾斜方向。','The endpoints coincide; direction is undefined.'):
          u.math('θ ≈ '+num(q.angle)+'°'+(s.run?'　tan θ = '+fraction(s.rise,s.run):''))));
      if(u.visible('distance'))ctl+=result('distance',u.math('OT ≈ '+num(q.length)+' m'));
      const dimensions=u.visible('lengths')?result('lengths',u.math('OF = '+num(s.run)+' m　　 FT = '+num(s.rise)+' m')):'';
      return G.workspace(u.svg(pic,['斜坡側視圖','Side elevation of the ramp'],420,265,'group')+dimensions,ctl);
    }
  };
  const routeView=G.frame(35,189,20);
  const route={
    title:['兩段上坡路','A two-stage climb'],fragment:'two-stage-climb',initial:()=>({x:4,y:2}),
    act(s,k,val){
      if(!Number.isFinite(+val))return s;
      return k==='x'?{...s,x:step(+val,.5,15.5)}:k==='y'?{...s,y:step(+val,0,4)}:s;
    },
    move(s,key,pt){const [x,y]=routeView.world(pt);return key==='J'?this.act(this.act(s,'x',x),'y',y):s;},
    render(s,u){
      const p={O:[0,0],J:[s.x,s.y],T:[16,4]},v=routeView;
      let pic=G.line(v,[-.5,0],[17,0],C.thin)+G.line(v,p.O,p.J,C.teal,4)+G.line(v,p.J,p.T,C.blue,4)+
        G.mark(v,p.J,'J',C.orange,u.t('移動兩段路的交接點','Move the junction between the two climbs'))+G.vertexLabels(v,p,400,245);
      if(u.visible('total'))pic+=G.line(v,p.O,p.T,C.purple,2,'5 4');
      let ctl=caption(u,'搬動 J，保持兩個端點。哪一段變陡？整段路的平均坡度會變嗎？','Move J, keeping both endpoints fixed. Which section gets steeper? Does the overall gradient change?')+
        u.range('x',['首段水平距離（m）','First run (m)'],s.x,.5,15.5,.1)+u.range('y',['首段上升高度（m）','First rise (m)'],s.y,0,4,.1)+
        G.actions(reveal(u,'parts','兩段坡度','Section gradients')+reveal(u,'total','全程平均坡度','Average gradient'));
      if(u.visible('parts'))ctl+=result('parts',u.math('OJ　'+fraction(s.y,s.x)+'　　 JT　'+fraction(4-s.y,16-s.x)));
      if(u.visible('total'))ctl+=result('total',u.math('g = '+M.fraction(num(s.y)+' + '+num(4-s.y),num(s.x)+' + '+num(16-s.x))+' = '+fraction(1,4))+
        caption(u,'各段的水平距離決定它在平均坡度中所佔的比重。','Each horizontal run determines its section’s weight in the overall gradient.'));
      return G.workspace(u.svg(pic,['可移動交接點的兩段上坡路','A two-stage climb with movable junction'],400,245,'group'),ctl);
    }
  };
  const mapView=G.frame(93,124,54), levels=[90,120,150,180,210,240];
  const position=(level,y)=>[(level-120)*.04,y];
  function survey(s){
    const a=position(s.levelA,s.ya),b=position(s.levelB,s.yb),distance=G.norm(G.sub(a,b));
    return {a,b,mapDistance:distance,...measure(distance*s.scale/100, Math.abs(s.levelA-s.levelB))};
  }
  function mapAct(s,k,val){
    if(k==='pin')return {...s,pin:s.pin?null:[survey(s).a,survey(s).b]};
    if(k==='ruler')return {...s,ruler:!s.ruler};
    if(k==='assign')return {...s,leg:val};
    if(!Number.isFinite(+val))return s;
    if(k==='levelA'||k==='levelB')return levels.includes(+val)?{...s,[k]:+val}:s;
    if(k==='ya'||k==='yb')return {...s,[k]:step(+val,-1.5,1.8)};
    if(k==='scale'&&+val>=5000&&+val<=25000)return {...s,scale:+val};
    return s;
  }
  function rulerOffset(s){
    const q=survey(s);
    const nearPin=[q.a,q.b].some(p=>G.norm(G.sub(p,s.end))*mapView.scale<22);
    if(!nearPin)return [0,0];
    return [s.end[0]>3.8?-.48:.48,s.end[1]>.4?-.46:.46];
  }
  const terrain={
    title:['等高線上的兩點','Two pins on a contour map'],fragment:'contour-map',
    initial:()=>({levelA:120,levelB:180,ya:0,yb:0,scale:10000,pin:null,ruler:false,end:[1.4,.6],leg:''}),
    act:mapAct,fromDragStart:true,
    move(s,k,screen){
      const [x,y]=mapView.world(screen);
      if(k==='ruler-tip'){
        const [ox,oy]=rulerOffset(s);
        return {...s,end:[step(x-ox,-1.2,4.8),step(y-oy,-1.5,1.8)]};
      }
      return k==='A'||k==='B'?mapAct(s,k==='A'?'ya':'yb',y):s;
    },
    render(s,u){
      const v=mapView,q=survey(s);
      let map='';
      for(const level of levels){
        const x=position(level,0)[0];map+=G.line(v,[x,-1.65],[x,1.9],C.teal,1.8)+G.label(v,[x,1.9],level+' m',C.teal,13,[0,-10]);
      }
      if(s.pin)map+=G.line(v,s.pin[0],s.pin[1],C.purple,2,'6 4');
      map+=G.line(v,q.a,q.b,C.ink,2.3);
      if(s.ruler){
        const grip=G.add(s.end,rulerOffset(s));
        map+=G.line(v,q.a,s.end,C.orange,3,'4 4')+G.point(v,s.end,C.orange,3)+G.line(v,s.end,grip,C.orange,1.6)+
          G.mark(v,grip,'ruler-tip',C.orange,u.t('移動橙色尺端把手','Move the orange ruler handle'),5);
      }
      const bar=[-.9,-1.95];map+=G.line(v,bar,G.add(bar,[1,0]),C.ink,3)+G.label(v,G.add(bar,[.5,0]),num(s.scale/100)+' m',C.ink,13,[0,12]);
      map+=G.mark(v,q.a,'A',C.blue,'A')+G.mark(v,q.b,'B',C.orange,'B')+G.vertexLabels(v,{A:q.a,B:q.b},420,258,{A:[-1,s.ya>1?1:-1],B:[1,s.yb>1?1:-1]});
      let ctl=caption(u,'沿各自的等高線拖動 A、B。兩點高度差相同時，怎樣讓平均坡度減小？',
        'Slide A and B along their contours. With their height difference fixed, how can you reduce the average gradient?');
      for(const k of ['A','B']){
        ctl+=u.select('level'+k,[k+' 的等高線',k+' contour'],s['level'+k],levels.map(h=>[h,[h+' m',h+' m']]))+
          u.range(k==='A'?'ya':'yb',[k+' 沿線位置（圖上 cm）',k+' along contour (map cm)'],k==='A'?s.ya:s.yb,-1.5,1.8,.1);
      }
      ctl+=u.select('scale',['地圖比例','Map scale'],s.scale,[5000,10000,12500,15000,20000,25000].map(n=>[n,['1 ∶ '+n,'1 ∶ '+n]]))+
        G.actions(u.button('ruler',s.ruler?['收起量尺','Hide ruler']:['從 A 拉尺','Measure from A'])+
          u.button('pin',s.pin?['移除比較線','Remove comparison']:['保留這條路線','Pin this route']));
      if(s.ruler)ctl+=caption(u,'尺長 '+num(G.norm(G.sub(s.end,q.a)),2)+' 圖上 cm。把橙色尺端拖到 B。','Ruler: '+num(G.norm(G.sub(s.end,q.a)),2)+' map cm. Drag its orange tip onto B.');
      ctl+=G.actions(reveal(u,'profile','兩點側視圖','Endpoint profile')+reveal(u,'run','水平距離','Horizontal run')+
        reveal(u,'rise','高度差','Height difference')+reveal(u,'gradient','平均坡度及傾角','Average gradient and inclination'));
      let profile='';
      if(u.visible('profile')){
        const origin=[0,0],foot=[q.run,0],t=[q.run,s.levelB-s.levelA];
        profile=G.labelledFigure(u,['A 與 B 的直線側視圖','Straight profile between the endpoints'],{A:origin,F:foot,B:t},[],['AF','FB','AB'],[],
          v=>q.rise&&q.run?G.right(v,foot,s.levelB>s.levelA?90:180,Math.min(q.run/4,q.rise/4,7/v.scale)):'');
        ctl+=u.select('assign',['圖上 AB 對應側視圖哪段？','Which profile length comes from the plan distance?'],s.leg,
          [['',['選一段','Choose a segment']],['AF',['AF','AF']],['FB',['FB','FB']],['AB',['AB','AB']]])+
          caption(u,'側視圖以直線連接端點，表示兩點之間的平均坡度。','The straight profile joins the endpoints and represents their average gradient.');
        if(s.leg)ctl+=result('assignment',s.leg==='AF'?u.t('AF 是兩點的水平距離。','AF is the horizontal separation.'):
          u.t('地圖由上向下觀察。沿鉛垂線投影 B，找出水平的 AF。','In a plan view heights are projected away. Drop a vertical from B to find the horizontal AF.'));
      }
      if(u.visible('run'))ctl+=result('run',u.math(num(q.mapDistance)+' cm × '+s.scale+' ÷ 100 ≈ '+num(q.run)+' m'));
      if(u.visible('rise'))ctl+=result('rise',u.math('|'+s.levelB+' − '+s.levelA+'| = '+q.rise+' m'));
      if(u.visible('gradient'))ctl+=result('gradient',q.gradient===null?u.t('兩點重合，無法定出路線斜率。','The pins coincide, so a route gradient is undefined.'):
        u.math('g ≈ '+fraction(q.rise,q.run)+' ≈ '+num(q.gradient,5)+'　　 θ ≈ '+num(q.angle)+'°'));
      return G.workspace(u.svg(map,['等高線、兩個測量點及比例尺','Contours, survey pins and scale bar'],420,258,'group')+profile,ctl);
    }
  };
  const fchoice=(key,zh,en)=>[key,[zh,en]];
  const roleChoices=[fchoice('rise-run','垂直距離 ÷ 水平距離','rise ÷ horizontal run'),fchoice('rise-road','垂直距離 ÷ 路程','rise ÷ path length'),fchoice('run-rise','水平距離 ÷ 垂直距離','horizontal run ÷ rise')];
  const correctFraction=(value,n,d)=>N.same(N.parse(value),N.frac(n,d));
  const numeric=(value,n)=>G.gradeNumber(value,n);
  const threeSF=(value,n)=>N.matchesSignificantFigures(String(value).trim().replace(/°$/,''),n,3);
  function practice(rng,level,variant=G.integer(rng,0,1)){
    const draw=(a,b)=>G.integer(rng,a,b),k=draw(2,12);
    const triangleFigure=(x,y)=>u=>G.labelledFigure(u,['O、F、T 構成斜坡側視圖','Ramp profile OFT'],{O:[0,0],F:[x,0],T:[x,y]},['OFT'],[],[],v=>G.right(v,[x,0],90,7/v.scale));
    let prompt,figure,fields,fieldChoices,grade,hint,solution;
    if(level===0){
      const a=variant?draw(3,7):1,b=draw(a+1,a+9),x=b*k,y=a*k,unit=variant?'cm':'m';
      figure=triangleFigure(x,y);
      prompt=['斜坡 OF = '+x+' '+unit+'，FT = '+y+' '+unit+'。選擇計算坡度的兩個量，求坡度，並填寫 1 ∶ n 中的 n（可用分數）。',
        'In the ramp profile OF = '+x+' '+unit+' and FT = '+y+' '+unit+'. Choose the measurements for gradient, find it, then give n in 1 ∶ n (fractions accepted).'];
      fields=[['兩個量','Measurements'],['坡度','Gradient'],['n','n']];fieldChoices=[roleChoices];
      grade=r=>r[0]==='rise-run'&&correctFraction(r[1],a,b)&&correctFraction(r[2],b,a);
      hint=['保持同一幅度的上升，把路拉長。哪一條邊應放在分母？','Keep the same rise and lengthen the road. Which side belongs in the denominator?'];
      solution=['坡度 = '+y+' ÷ '+x+'；把比的第一項除至 1，得到 n = '+b+' ÷ '+a+'。',
        'Gradient = '+y+' ÷ '+x+'. Rescale the first term of the ratio to one to obtain n = '+b+' ÷ '+a+'.'];
    }else if(level===1&&!variant){
      const [rise,run,length]=[[3,4,5],[5,12,13],[8,15,17],[7,24,25]][draw(0,3)];
      figure=triangleFigure(run,rise);
      prompt=['OT 路程是 '+length*k+' m。坡度是 '+rise+' ∶ '+run+'。求水平距離 OF 及高度差 FT。','The road OT measures '+length*k+' m along the slope. Its gradient is '+rise+' ∶ '+run+'. Find horizontal OF and vertical FT.'];
      fields=[['OF（m）','OF (m)'],['FT（m）','FT (m)']];grade=r=>numeric(r[0],run*k)&&numeric(r[1],rise*k);
      hint=['把兩條直角邊按已知比例寫出，再和斜邊組成直角三角形。','Build a similar right triangle from the two legs of the given ratio, then compare its hypotenuse.'];
      solution=['原比例三角形的斜邊為 '+length+'。各邊乘 '+k+'，得 OF = '+run*k+' m，FT = '+rise*k+' m。','The ratio triangle has hypotenuse '+length+'. Scale every side by '+k+' to obtain OF = '+run*k+' m and FT = '+rise*k+' m.'];
    }else if(level===1){
      const segments=[[4*k,k],[2*k,k+1]];
      if(draw(0,1))segments.reverse();
      const [[run1,rise1],[run2,rise2]]=segments;
      const steeper=rise1*run2>rise2*run1?'OJ':'JT';
      const points={O:[0,0],J:[run1,rise1],T:[run1+run2,rise1+rise2]};
      figure=u=>G.labelledFigure(u,['兩段路的側視圖','Two-stage route'],points,[],['OJ','JT']);
      prompt=['OJ 上升 '+rise1+' m，水平前進 '+run1+' m。JT 再上升 '+rise2+' m，水平前進 '+run2+' m。求全程平均坡度，並選出較陡的一段。',
        'OJ rises '+rise1+' m over a horizontal run of '+run1+' m. JT climbs another '+rise2+' m over '+run2+' horizontal metres. Find the overall gradient and select the steeper section.'];
      fields=[['全程平均坡度','Overall gradient'],['較陡的一段','Steeper section']];fieldChoices=[null,[['OJ',['OJ','OJ']],['JT',['JT','JT']]]];
      grade=r=>correctFraction(r[0],rise1+rise2,run1+run2)&&r[1]===steeper;
      hint=['先求整段路的端點高度差及水平距離。','Work from the elevation difference and horizontal separation of the route endpoints.'];
      solution=['全程坡度 = '+(rise1+rise2)+' ÷ '+(run1+run2)+'。'+steeper+' 的上升較多，水平距離較短。','The overall gradient is '+(rise1+rise2)+' ÷ '+(run1+run2)+'. '+steeper+' has a greater rise over a shorter run.'];
    }else{
      const scale=[10000,12500,15000,20000][draw(0,3)],cm=draw(10,50)/10,run=cm*scale/100;
      const low=draw(2,12)*10,rise=draw(2,9)*10,alternate=variant?run*.8:run*1.25;
      figure=u=>{
        const v=G.frame(48,101,61),x=cm;
        return u.svg([0,x].map((t,i)=>G.line(v,[t,-.2],[t,.85],C.teal,2)+G.point(v,[t,0],C.ink,4)+G.label(v,[t,.85],(low+rise*i)+' m',C.ink,15,[0,-11])).join('')+
          G.line(v,[0,0],[x,0],C.ink,2)+G.label(v,[x/2,0],num(cm)+' cm',C.ink,16,[0,20]),['兩點與等高線','Survey pins and contours'],420,140);
      };
      prompt=['地圖比例 1 ∶ '+scale+'。A 路連接 '+low+' m 和 '+(low+rise)+' m 的兩條等高線，兩點圖距 '+cm+' cm。另一條 B 路連接相同高度，水平距離是 '+num(alternate)+' m。求 A 的實際水平距離、坡度和傾角（角度取三位有效數字），選出較平緩的路。',
        'The map scale is 1 ∶ '+scale+'. Route A joins contours at '+low+' m and '+(low+rise)+' m, separated by '+cm+' cm on the plan. Route B joins the same levels over '+num(alternate)+' horizontal metres. Find route A’s horizontal run, gradient and inclination (angle to 3 significant figures). Select the gentler route.'];
      fields=[['A 水平距離（m）','A: horizontal run (m)'],['A 坡度','A: gradient'],['A 傾角（°）','A: inclination (°)'],['較平緩的路','Gentler route']];
      fieldChoices=[null,null,null,[['A',['A','A']],['B',['B','B']]]];
      const angle=G.degrees(Math.atan2(rise,run));
      grade=r=>numeric(r[0],run)&&correctFraction(r[1],rise*100,Math.round(run*100))&&threeSF(r[2],angle)&&r[3]===(variant?'A':'B');
      hint=['先把圖距和實地距離換成同一單位。兩條路有相同的高度差，應比較哪個量？','Convert the map scale to matching units. With equal rises, which measurements decide the gentler route?'];
      solution=['A 的水平距離是 '+num(run)+' m，坡度是 '+rise+' ÷ '+num(run)+'，傾角約 '+angle.toPrecision(3)+'°。水平距離較長的 '+(variant?'A':'B')+' 路較平緩。',
        'Route A has run '+num(run)+' m, gradient '+rise+' ÷ '+num(run)+' and inclination '+angle.toPrecision(3)+'°. Route '+(variant?'A':'B')+' has the longer run and is gentler.'];
    }
    return {prompt,figure,fields,fieldChoices,grade:r=>Array.isArray(r)&&r.length===fields.length&&grade(r),hint,solution};
  }
  const visits=[0,0,0];root.S3Applications||={};
  root.S3Applications[1]={modules:[ramp,route,terrain],generate:practice,practice:(rng,l)=>practice(rng,l,visits[l]++%2)};
  if(typeof module!=='undefined'&&module.exports)module.exports={ramp,route,terrain,survey,measure,practice,rampView,mapView,routeView};
})(globalThis);
