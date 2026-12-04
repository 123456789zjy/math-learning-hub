(function(root){
  'use strict';
  const T=root.S4LineTools,{G,N,M,P,C,b,rev,note,ev,row,field}=T;
  const norm=a=>a%180<0?a%180+180:a%180;
  function directionAngle(dx,dy){
    if(dx===0)return dy===0?null:90;
    if(dy===0)return 0;
    return norm(Math.atan2(dx<0?-dy:dy,Math.abs(dx))*180/Math.PI);
  }
  function measuredAngle(angle){
    const rounded=Number(angle.toFixed(5));
    if([0,90,180].includes(rounded)&&rounded!==angle)return String(angle);
    return String(rounded);
  }
  const snaps={0:'0',30:'√3/3',45:'1',60:'√3',90:null,120:'−√3',135:'−1',150:'−√3/3'};
  const exactSlope=angle=>Object.hasOwn(snaps,angle)?snaps[angle]:undefined;
  const decimal=n=>G.number(G.round(n,5));
  function slopeDecimal(n){
    if(n!==0&&Math.abs(n)<.0001){
      const digits=Math.min(18,Math.max(6,4-Math.floor(Math.log10(Math.abs(n)))));
      return n.toFixed(digits).replace(/0+$/,'').replace('-','−');
    }
    return decimal(n);
  }
  const mathSlope=m=>m==='√3/3'||m==='−√3/3'?(m.startsWith('−')?'−':'')+M.fraction('√3','3'):T.fmt(m);
  function initial(){return {ax:-1,ay:1,dx:'4',dy:'-3',source:'direction',angle:0,reverse:false,editX:'3',editY:'-2'};}
  function shape(s){
    const raw=s.source==='direction'?directionAngle(T.val(s.dx),T.val(s.dy)):norm(s.angle);
    if(raw===null)return null;
    const rad=raw*Math.PI/180,vector=raw===90?[0,1]:raw===0?[1,0]:[Math.cos(rad),Math.sin(rad)];
    const dx=T.val(s.dx),dy=T.val(s.dy);
    const sign=s.source==='direction'?(dx*vector[0]+dy*vector[1]<0?-1:1):(s.reverse?-1:1);
    const u=G.mul(vector,sign),anchor=[s.ax,s.ay],handle=G.add(anchor,G.mul(u,2.7));
    const rational=s.source==='direction'&&dx!==0?T.div(s.dy,s.dx):null;
    const standard=exactSlope(raw);
    const symbolic=(s.source==='direction'?dx===0:raw===90)?null:rational?T.str(rational):standard!==undefined?standard:'≈ '+slopeDecimal(Math.tan(rad));
    return {angle:raw,anchor,vector,handle,directed:u,slope:symbolic,standard};
  }
  function angleState(s,a,reverse){return {...s,source:'angle',angle:norm(a),reverse};}
  function setDirection(s,dx,dy){return {...s,source:'direction',dx:T.str(dx),dy:T.str(dy)};}
  function act(s,k,v){
    if(k==='angle'){
      const n=Number(v);return v!==''&&Number.isFinite(n)&&Math.abs(n)<=360?angleState(s,n,(n%360+360)%360>=180):s;
    }
    if(k==='preset')return angleState(s,Number(v),false);
    if(k==='slope'){const n=T.small(v);return n?setDirection(s,'1',n):s;}
    if(k==='vertical')return setDirection(s,'0','1');
    if(k==='opposite')return s.source==='direction'?setDirection(s,T.neg(s.dx),T.neg(s.dy)):{...s,reverse:!s.reverse};
    if(k==='reflect')return s.source==='direction'?setDirection(s,s.dx,T.neg(s.dy)):angleState(s,-s.angle,s.angle===0?s.reverse:!s.reverse);
    if(k==='ax'||k==='ay'){const n=+v;return Number.isFinite(n)&&Math.abs(n)<=3?{...s,[k]:n}:s;}
    if(k==='editX'||k==='editY'){const n=T.small(v);return n?{...s,[k]:String(v)}:s;}
    if(k==='toPoint')return setDirection(s,T.sub(s.editX,s.ax),T.sub(s.editY,s.ay));
    return s;
  }
  function diagram(s,u,opt={}){
    const v=T.frame(.88),f=shape(s),a=[s.ax,s.ay],anchor={p:a,name:'P',drag:opt.fixed?undefined:'anchor',color:C.ink};
    let svg=P.grid(v)+G.arrow(v,a,G.add(a,[2.35,0]),C.muted,2);
    if(!f)return u.svg(svg+P.pointMarks(v,[anchor],u),b('重合兩點','Coincident defining points'),P.W,P.H,'group');
    const end=G.add(a,f.vector),clipped=T.U.clipLine(a,end,v.bounds);
    if(clipped)svg+=G.line(v,...clipped,C.teal,2.8);
    if(opt.arc&&f.angle>0)svg+=G.arc(v,a,0,f.angle,.98,C.orange,3);
    if(opt.ref&&f.angle>90)svg+=G.arc(v,a,f.angle,180-f.angle,1.45,C.purple,2).replace('<path ','<path stroke-dasharray="4 3" ');
    const direction=s.source==='direction'?[T.val(s.dx),T.val(s.dy)]:G.sub(f.handle,a);
    if(opt.triangle){
      const factor=Math.min(1,3.4/Math.max(1,...direction.map(Math.abs)));
      const [dx,dy]=G.mul(direction,factor),foot=G.add(a,[dx,0]),q=G.add(a,[dx,dy]);
      svg+=G.line(v,a,foot,C.blue,2.2,'5 3')+G.line(v,foot,q,C.purple,2.2,'4 2')+P.rightMark(v,foot,a,q);
    }
    const handles=[anchor,{p:f.handle,name:'H',drag:opt.fixed?undefined:'rotate',color:C.orange}];
    return u.svg(svg+P.pointMarks(v,handles,u),b('可轉動直線和向右的水平參考射線','Rotatable line and rightward horizontal reference ray'),P.W,P.H,'group');
  }
  const lab={title:b('轉過多少才是傾斜角？','Which turn gives the inclination?'),fragment:'inclination',initial,act,
    move(s,k,xy){
      const v=T.frame(.88),[x,y]=v.world(xy);
      if(k==='anchor')return {...s,ax:G.clamp(Math.round(x*2)/2,-3,3),ay:G.clamp(Math.round(y*2)/2,-3,3)};
      if(k!=='rotate'||Math.hypot(x-s.ax,y-s.ay)<.06)return s;
      const orientation=G.turn(G.bearing([x-s.ax,y-s.ay]));
      return angleState(s,Math.round(orientation*10)/10,orientation>=180);
    },
    render(s,u){
      const g=shape(s),anchor=[s.ax,s.ay],txtAngle=g?measuredAngle(g.angle):'';
      let pic=diagram(s,u,{arc:u.visible('arc'),ref:u.visible('reference'),triangle:u.visible('rise')});
      if(!g)pic+=note(u,'兩點重合，請移動第二點重新定義直線。','The two points coincide. Move the second point to define a line.');
      if(g&&u.visible('angle'))pic+=ev(u,'angle','傾斜角 θ '+((s.source==='direction'&&g.standard===undefined)||Number(txtAngle)!==g.angle?'≈ ':'= ')+txtAngle+'°','Inclination θ '+((s.source==='direction'&&g.standard===undefined)||Number(txtAngle)!==g.angle?'≈ ':'= ')+txtAngle+'°');
      if(g&&u.visible('reference'))pic+=g.angle>90?ev(u,'reference','參考銳角 ≈ '+decimal(180-g.angle)+'°。它與傾斜角合成平角。','Acute reference angle ≈ '+decimal(180-g.angle)+'°. It forms a straight angle with the inclination.'):ev(u,'reference','傾斜角現時不在第二象限。','The inclination is currently outside the second quadrant.');
      if(g&&u.visible('rise'))pic+=s.source==='direction'?ev(u,'rise','原給定位移：橫走 '+s.dx+'、上升 '+s.dy+'（有向） 。','Given signed displacement: run '+s.dx+', rise '+s.dy+'.'):ev(u,'rise','比較同一段位移的上升與橫走；圖中方向跟隨把手。','Compare the rise and run for one displacement in the handle direction.');
      if(g&&u.visible('slope'))pic+='<div data-lab-result data-line-evidence="slope">'+(g.slope===null?note(u,'水平位移為零，斜率無定義。','Run is zero; the slope is undefined.'):u.math('<i>m</i> = tan θ '+(g.slope.startsWith('≈')?'':'= ')+mathSlope(g.slope)))+'</div>';
      if(g&&u.visible('equation')){
        let eq;
        if(g.slope===null)eq='<i>x</i> = '+G.number(s.ax);
        else if(g.slope==='0')eq='<i>y</i> = '+G.number(s.ay);
        else{
          const off=(v,k)=>'<i>'+k+'</i>'+(v?(v>0?' − ':' + ')+G.number(Math.abs(v)):'');
          const approximate=g.slope.startsWith('≈');
          eq=off(s.ay,'y')+(approximate?' ≈ ':' = ')+mathSlope(approximate?g.slope.slice(2):g.slope)+'('+off(s.ax,'x')+')';
        }
        pic+='<div data-lab-result data-line-evidence="equation">'+u.math(eq)+'</div>';
      }
      let ctl=note(u,'由 P 向右的水平射線開始，逆時針轉到整條直線。把橙點拖到直線另一端，傾斜角會改變嗎？','Start at the rightward horizontal ray from P and turn anticlockwise to the line. Move the orange handle to the opposite end. Does the inclination change?')+
        row(u.button('opposite',b('反轉方向','Reverse direction')),u.button('reflect',b('反轉上升的符號','Reverse the sign of the rise')),rev(u,'input','設定已知條件','Specify given conditions'))+
        row(rev(u,'arc','標示傾斜角弧','Mark the inclination'),rev(u,'angle','量度傾斜角','Measure inclination'),rev(u,'reference','比較參考銳角','Compare acute reference angle'),rev(u,'rise','畫斜率三角形','Show slope triangle'),rev(u,'slope','求斜率','Read the slope'),rev(u,'equation','建立方程','Build the equation'));
      if(u.visible('input'))ctl+=row(...[0,30,45,60,90,120,135,150].map(a=>u.button('preset',[a+'°',a+'°'],a)))+
        field('angle',u.t('輸入有向角（°）','Enter a directed angle (°)'),s.source==='angle'?String(s.angle+(s.reverse?180:0)):'')+field('slope',u.t('輸入有理斜率','Enter a rational slope'),'')+
        u.range('ax',b('P 橫坐標','P horizontal coordinate'),s.ax,-3,3,.5)+u.range('ay',b('P 縱坐標','P vertical coordinate'),s.ay,-3,3,.5)+
        field('editX',u.t('另一點橫坐標','Other point x-coordinate'),s.editX)+field('editY',u.t('另一點縱坐標','Other point y-coordinate'),s.editY)+row(u.button('toPoint',b('用兩點定線','Use these two points')));
      return G.workspace(pic,ctl);
    }
  };
  function practice(rng,level,variant=G.integer(rng,0,1)){
    const r=(a,b)=>G.integer(rng,a,b),a=r(-2,2),y=r(-2,2),sign=r(0,1)?1:-1;
    let dx=sign*r(1,4),dy=(r(0,1)?1:-1)*r(1,4);
    let prompt,fields,fieldChoices,solution,hint,check,figure;
    const coords=(a,b)=>'('+a+', '+b+')';
    const modelFigure=(dx,dy)=>u=>{
      const v=P.fit([[a,y],[a+dx,y+dy]]),pa=[a,y],pb=[a+dx,y+dy],ends=T.U.clipLine(pa,pb,v.bounds);
      return u.svg(P.grid(v)+(ends?G.line(v,...ends,C.teal,2.4):'')+P.pointMarks(v,[{name:'P',p:pa},{name:'Q',p:pb}],u),b('通過 P、Q 的直線','Line through P and Q'),P.W,P.H);
    };
    if(!level){
      if(variant){if(r(0,1))dx=0;else dy=0;}
      const theta=directionAngle(dx,dy),code=theta===0?'H':theta<90?'A':theta===90?'R':'O';
      prompt=b('直線通過 P'+coords(a,y)+' 及 Q'+coords(a+dx,y+dy)+'。選傾斜角的種類，填斜率；若無定義請填 U。','The line passes through P'+coords(a,y)+' and Q'+coords(a+dx,y+dy)+'. Classify its inclination and give its slope. Enter U when the slope is undefined.');
      fields=[b('傾斜角','Inclination'),b('斜率','Slope')];
      fieldChoices=[[['H',b('零角','Zero')],['A',b('銳角','Acute')],['R',b('直角','Right')],['O',b('鈍角','Obtuse')]],null];
      check=xs=>xs[0]===code&&(dx?T.eq(xs[1],N.frac(dy,dx)):String(xs[1]).trim().toUpperCase()==='U');
      hint=b('以正水平射線為起始方向，用同一對點計算上升與橫走。','Start with the positive horizontal ray. Compute rise and run for the same ordered pair of points.');
      solution=b('橫走 '+dx+'，上升 '+dy+'。從正水平射線逆時針量得傾斜角約 '+decimal(theta)+'°。','Run '+dx+', rise '+dy+'. The anticlockwise inclination is about '+decimal(theta)+'°.');figure=modelFigure(dx,dy);
    }else if(level===1&&!variant){
      const theta=directionAngle(dx,dy),rounded=Math.round(theta*10)/10;
      prompt=b('P'+coords(a,y)+'、Q'+coords(a+dx,y+dy)+' 確定一條直線。求傾斜角至最接近 0.1°；再將 P、Q 的次序反轉，填新的傾斜角（同一準確度）。','P'+coords(a,y)+' and Q'+coords(a+dx,y+dy)+' determine a line. Give its inclination to the nearest 0.1°, then reverse the order of the two points and give the new inclination to the same precision.');
      fields=[b('原次序（°）','Original order (°)'),b('反轉後（°）','Reversed order (°)')];check=xs=>xs.every(x=>T.eq(String(x).replace(/°$/,''),rounded));
      hint=b('交換兩點後，上升與橫走都改變符號。','Swapping both endpoints changes the signs of rise and run together.');
      solution=b('兩個傾斜角都是 '+rounded.toFixed(1)+'°，因直線相同。','The same unoriented line has inclination '+rounded.toFixed(1)+'° in either order.');figure=modelFigure(dx,dy);
    }else if(level===1){
      const angles=[0,45,90,135],angle=angles[r(0,3)],dirs={0:[1,0],45:[1,1],90:[0,1],135:[1,-1]},[u,v]=dirs[angle],line=T.through([a,y],[a+u,y+v]);
      prompt=b('一直線過 P'+coords(a,y)+'，傾斜角為 '+angle+'°。輸入任何等價的直線方程。','A line passes through P'+coords(a,y)+' with inclination '+angle+'°. Enter any equivalent equation of the line.');
      fields=[b('直線方程','Line equation')];check=xs=>T.equationOK(xs[0],line);
      hint=b('先判斷是否垂直，再用點與方向定方程。','Check verticality first, then determine the line from its point and direction.');
      solution=b('一個等價的方程是 '+T.standard(line)+'。','An equivalent equation is '+T.standard(line)+'.');
      figure=ui=>ui.svg(P.grid(T.frame())+P.pointMarks(T.frame(),[{name:'P',p:[a,y]}],ui),b('已知的定點','Given pivot'),P.W,P.H);
    }else if(!variant){
      // Contrast the acute reference angle with the inclination and transfer the same direction to a new anchor.
      dx=Math.abs(dx);dy=-Math.abs(dy);
      const theta=Math.round(directionAngle(dx,dy)*10)/10,anchor=[r(-4,4),r(-4,4)],line=T.through(anchor,[anchor[0]+dx,anchor[1]+dy]);
      prompt=b('由 P'+coords(a,y)+' 至 Q'+coords(a+dx,y+dy)+' 的計算器反正切讀數是負數。求原直線的傾斜角至最接近 0.1°，再寫一條過 R'+coords(...anchor)+' 且方向相同的直線方程。','The inverse-tangent reading for the direction P'+coords(a,y)+' to Q'+coords(a+dx,y+dy)+' is negative. Give the line’s inclination to the nearest 0.1°, then an equation with the same direction through R'+coords(...anchor)+'.');
      fields=[b('傾斜角（°）','Inclination (°)'),b('過 R 的直線方程','Equation through R')];check=xs=>T.eq(String(xs[0]).replace(/°$/,''),theta)&&T.equationOK(xs[1],line);
      hint=b('反正切的負數並非傾斜角的取值範圍。移動支點能保留方向。','A negative inverse-tangent reading lies outside the inclination range. Moving the pivot can preserve direction.');
      solution=b('傾斜角 '+theta.toFixed(1)+'°，過 R 的直線可寫為 '+T.standard(line)+'。','Inclination '+theta.toFixed(1)+'°; an equation through R is '+T.standard(line)+'.');figure=modelFigure(dx,dy);
    }else{
      const angles=[30,60,120,150],theta=angles[r(0,3)],negative=theta>90,squared=(theta===60||theta===120)?N.frac(3):N.frac(1,3),opposite=180-theta;
      prompt=b('一直線從正向水平射線逆時針轉 '+theta+'°。求準確斜率（可用 sqrt），再把圖形對水平線反射，求新傾斜角。','A line turns '+theta+'° anticlockwise from the rightward horizontal ray. Give its exact slope (sqrt notation is accepted) and its inclination after reflection across a horizontal line.');
      fields=[b('準確斜率','Exact slope'),b('反射後的傾斜角（°）','Reflected inclination (°)')];check=xs=>{
        const s=String(xs[0]).trim().replace(/^−/,'-');return (s.startsWith('-')===negative)&&N.matchesPositiveRoot(s.replace(/^[+-]/,''),squared)&&T.eq(String(xs[1]).replace(/°$/,''),opposite);
      };
      hint=b('先找參考角及正切符號。反射改變上升的符號，保留橫走。','Check the reference angle and tangent sign. Reflection reverses the rise and preserves the run.');
      solution=b('斜率為 '+exactSlope(theta)+'，反射後傾斜角為 '+opposite+'°。','The slope is '+exactSlope(theta)+'; the reflected inclination is '+opposite+'°.');
      figure=u=>diagram(angleState({...initial(),ax:0,ay:0},theta,false),u,{arc:true,fixed:true});
    }
    return {prompt,fields,fieldChoices,figure,hint,solution,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&check(xs)};
  }
  const n=[0,0,0];(root.S4Lines||={})[3]={modules:[lab],generate:practice,practice:(r,l)=>practice(r,l,n[l]++%2),practiceText:T.fmt};
  if(typeof module!=='undefined'&&module.exports)module.exports={lab,shape,directionAngle,exactSlope,practice};
})(globalThis);
