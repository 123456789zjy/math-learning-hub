(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,note,ev,form,rev,row,field,sel}=T;
  const rad=a=>a*Math.PI/180,deg=a=>a*180/Math.PI;
  const mod=(a,n=360)=>{const r=a%n;return r<0?r+n:r||0;};
  const clean=n=>Object.is(n,-0)?0:n;
  const short=n=>String(clean(Number(n.toPrecision(7))));
  const readable=n=>Number.isInteger(n)?String(n):'≈ '+short(n);
  function unit(a){const w=mod(a);if(w%90===0)return [[1,0],[0,1],[-1,0],[0,-1]][w/90];
    return [Math.cos(rad(a%360)),Math.sin(rad(a%360))];}
  function trig(f,a){const [x,y]=unit(a);return f==='sin'?y:f==='cos'?x:x===0?null:y/x;}
  function zone(a){const w=mod(a);return w%90===0?['+x','+y','−x','−y'][w/90]:['I','II','III','IV'][Math.floor(w/90)];}
  const vals=['0','1/2','√2/2','√3/2','1','√3/3','√3'];
  const magnitudes=[0,.5,Math.SQRT1_2,Math.sqrt(3)/2,1,1/Math.sqrt(3),Math.sqrt(3)];
  function ratioText(f,a,u){const v=trig(f,a);if(v===null)return u.t('無定義','undefined');
    if(a%30===0||a%45===0){const i=magnitudes.findIndex(m=>Math.abs(m-Math.abs(v))<1e-12);if(i>=0)return (v<0?'−':'')+vals[i];}
    return '≈ '+short(v);}
  function readNumber(raw,limit=10000){const v=T.q(raw);return v&&Math.abs(T.val(v))<=limit&&v[1]<=1000000000n?T.val(v):null;}
  const circleView=G.frame(195,156,29);
  const circleXY=p=>circleView.world(p),worldAngle=([x,y])=>deg(Math.atan2(y,x));
  function rotateTo(old,xy){if(Math.hypot(...xy)<.12)return old;
    const target=Math.round(worldAngle(xy));return old+mod(target-mod(old)+180)-180;}
  function point(a,r){return unit(a).map(n=>n*r);}
  function circle(s,u,{radius=4,extra='',projections=false,pinned=null,counter=null,marks=[],free=true}={}){
    const v=circleView,p=point(s.a,radius);
    let body=G.arrow(v,[-5.5,0],[5.8,0],C.muted)+G.arrow(v,[0,-4.85],[0,4.9],C.muted)+G.label(v,[5.7,0],'x',C.ink,17,[0,16])+G.label(v,[0,4.8],'y',C.ink,17,[14,0]);
    body+='<circle cx="'+v.cx+'" cy="'+v.cy+'" r="'+radius*v.scale+'" fill="none" stroke="'+C.grid+'" stroke-width="1.6"/>';
    if(pinned!==null)body+=G.line(v,[0,0],point(pinned,radius),C.purple,3,'6 4');
    if(counter!==null)body+=G.arrow(v,[0,0],point(counter,radius),C.orange,3);
    if(projections){
      body+=G.line(v,[p[0],0],p,C.purple,2,'5 3')+G.line(v,[0,0],[p[0],0],C.orange,2);
      if(p[0]&&p[1]){const dx=-Math.sign(p[0])*Math.min(.32,Math.abs(p[0])/2),dy=Math.sign(p[1])*Math.min(.32,Math.abs(p[1])/2);
        body+=G.line(v,[p[0]+dx,0],[p[0]+dx,dy],C.purple)+G.line(v,[p[0]+dx,dy],[p[0],dy],C.purple);}
    }
    body+=extra+G.arrow(v,[0,0],p,C.teal,3)+G.point(v,[0,0],C.ink,3)+G.label(v,[0,0],'O',C.ink,15,[-10,13]);
    for(const a of marks)body+=G.point(v,point(a,radius),C.orange,4);
    if(free)body+=G.mark(v,p,'ray',C.teal,u.t('拖動終邊','Turn the terminal ray'),7).replace(/data-step="[^"]+"/,'data-step="5"');
    return u.svg(body,b('可操作的直角坐標圓','Circle in Cartesian coordinates'),390,312,'group');
  }
  function signArc(a){
    if(!a)return '';
    const direction=Math.sign(a),rem=Math.abs(a)%360,span=direction*(rem||360);
    const v=circleView,r=1.35,n=Math.ceil(Math.abs(span)/4),parts=[];
    for(let i=0;i<=n;i++)parts.push((i?'L':'M')+v.point(point(span*i/n,r)).join(' '));
    const full=Math.abs(a)>=360&&rem?G.arc(v,[0,0],0,360,r*.84,C.orange,1.3):'';
    return full+'<path d="'+parts.join(' ')+'" fill="none" stroke="'+C.orange+'" stroke-width="2"/>'+
      G.arrow(v,point(span-direction*Math.min(4,Math.abs(span)),r),point(span,r),C.orange,2);
  }
  const angleField=(s,u)=>field('a',u.t('設定有向角（°）','Set signed angle (°)'),s.a);
  const setAngle=(s,key,value)=>{if(key!=='a')return s;const a=readNumber(value,36000);return a===null?{...s,error:true}:{...s,a,error:false};};
  const rot={title:b('轉過幾多？停在哪裏？','How far did the ray turn?'),initial:()=>({a:32,pin:null}),
    move:(s,key,p)=>key==='ray'?{...s,a:rotateTo(s.a,circleXY(p))}:s,
    act(s,k,v){if(k==='turn')return {...s,a:s.a+Number(v)};if(k==='pin')return {...s,pin:s.pin===null?s.a:null};return setAngle(s,k,v);},
    render(s,u){let fig=circle(s,u,{extra:signArc(s.a),pinned:s.pin});
      if(u.visible('angle'))fig+=form(u,'angle','θ = '+short(s.a)+'°');
      if(u.visible('turns'))fig+=ev(u,'turns','有向整圈數 '+Math.trunc(s.a/360)+'，餘下 '+short(s.a%360)+'°。','Signed full turns: '+Math.trunc(s.a/360)+', then '+short(s.a%360)+'°.');
      if(u.visible('zone'))fig+=ev(u,'zone','終邊位置：'+zone(s.a),'Terminal location: '+zone(s.a));
      return G.workspace(fig,note(u,'沿圓周拖動終邊，再走一圈。哪些觀察相同？','Drag the ray around the circle, then make one more turn. What remains the same?')+
        angleField(s,u)+row(u.button('turn','−360°',-360),u.button('turn','+360°',360),u.button('pin',s.pin===null?b('固定此方向','Pin direction'):b('清除參照','Clear reference')))+
        row(rev(u,'angle','顯示有向角','Show signed angle'),rev(u,'turns','分拆圈數','Count turns'),rev(u,'zone','辨認位置','Identify location')));}
  };
  function coordinateRatio(f,x,y,u){
    const r=Math.hypot(x,y),v=f==='tan'?y/x:(f==='sin'?y:x)/r;
    if(f==='tan'&&x===0)return u.t('無定義','undefined');
    if(f==='tan'||Number.isInteger(r))return T.str(T.div(f==='cos'?x:y,f==='tan'?x:r));
    return readable(v);
  }
  const ratios={title:b('終點、投影及比值','Terminal point, projections and ratios'),initial:()=>({a:deg(Math.atan2(4,-3)),r:5,xy:[-3,4],lock:'none',error:false}),
    act(s,k,v){
      if(k==='lock')return {...s,lock:v};if(k==='mirror')return this.act(s,'point',[s.xy?s.xy[0]:point(s.a,s.r)[0],s.xy?s.xy[1]:point(s.a,s.r)[1]].map((z,i)=>short(i===Number(v)?-z:z)).join(','));
      if(k==='point'){const parsed=T.parsePair(v);if(!parsed)return {...s,error:true};const xy=parsed.map(T.val),r=Math.hypot(...xy);
        return r>0&&r<=12?{...s,a:worldAngle(xy),r,xy,error:false}:{...s,error:true};}
      if(k==='r')return {...s,r:Number(v),xy:null,error:false};if(k==='a')return {...setAngle(s,k,v),xy:null};return s;},
    move(s,key,p){if(key!=='ray')return s;const xy=circleXY(p),r=Math.hypot(...xy);if(r<.15)return s;
      const realR=r*2.8;return {...s,a:s.lock==='angle'?s.a:Math.round(worldAngle(xy)),r:s.lock==='radius'?s.r:G.clamp(Math.round(realR*4)/4,.25,12),xy:null,error:false};},
    render(s,u){
      const xy=s.xy||point(s.a,s.r),viewR=s.r/2.8,usePoint=s.xy!==null;
      let fig=circle(s,u,{radius:viewR,projections:u.visible('projection')});
      if(u.visible('position'))fig+=form(u,'position','P = ('+short(xy[0])+', '+short(xy[1])+')　 r '+(Number.isInteger(s.r)?'= ':'≈ ')+short(s.r));
      for(const f of ['sin','cos','tan'])if(u.visible(f))fig+=form(u,f,f+' θ = '+({sin:'y/r',cos:'x/r',tan:'y/x'})[f]+'　 '+(usePoint?coordinateRatio(f,...xy,u):ratioText(f,s.a,u)));
      let ctl=note(u,'把 P 沿同一射線向外移，再把 P 反射到另一象限。哪些比值保持？','Move P outward on the same ray, then reflect P into another quadrant. Which ratios are preserved?')+
        sel(u,'lock',b('拖動時保留','Drag constraint'),s.lock,[['none',b('自由移動','Free')],['angle',b('方向','Direction')],['radius',b('距離','Distance')]])+
        field('point',u.t('P 的精確坐標 (x,y)','Exact coordinates of P (x,y)'),xy.map(short).join(', '))+angleField(s,u)+u.range('r',b('距離 r','Distance r'),s.r,.25,12,.25)+row(u.button('mirror',b('反轉 x','Reverse x'),0),u.button('mirror',b('反轉 y','Reverse y'),1))+
        row(rev(u,'projection','顯示投影','Show projections'),rev(u,'position','讀取坐標與距離','Read coordinates and distance'),...['sin','cos','tan'].map(f=>rev(u,f,f+' θ',f+' θ')));
      if(s.error)ctl+=note(u,'請選取非原點且距離不超過 12 的坐標。','Choose a non-origin point within distance 12.');
      return G.workspace(fig,ctl);}
  };
  const ops=[[-1,0,'−θ'],[-1,180,'180° − θ'],[1,180,'180° + θ'],[-1,360,'360° − θ'],[1,360,'360° + θ'],[-1,90,'90° − θ'],[1,90,'90° + θ'],[-1,270,'270° − θ'],[1,270,'270° + θ']];
  function mapped(i){
    const [dir,offset]=ops[i], [c,s]=unit(offset);
    const term=(sg,word)=>sg<0?'−'+word:word;
    return [c?term(c,'cos θ'):term(-dir*s,'sin θ'),s?term(s,'cos θ'):term(dir*c,'sin θ')];
  }
  function reductions(compare=false){
    return {title:compare?b('一個讀數能否證明恆等式？','Can one reading prove an identity?'):b('移動對應的終邊','Transform a terminal ray'),initial:()=>({a:30,op:6,fn:'cos',rhs:'−sin θ'}),
      move:rot.move,act(s,k,v){if(k==='op')return {...s,op:+v};if(k==='fn'||k==='rhs')return {...s,[k]:v};return setAngle(s,k,v);},
      render(s,u){const [dir,offset,name]=ops[s.op],a=dir*s.a+offset,[x,y]=mapped(s.op),truth=s.fn==='cos'?x:s.fn==='sin'?y:'('+y+')/('+x+')',lhs=trig(s.fn,a);
        let fig=circle(s,u,{counter:a,projections:u.visible('coord')});
        if(u.visible('coord'))fig+=form(u,'coord','P = (cos θ, sin θ)　 P′ = ('+x+', '+y+')');
        if(u.visible('test')){
          const rhsParts=s.rhs.split(' '),rhs=trig(rhsParts[0].replace('−',''),s.a),v=rhs===null?null:rhs*(s.rhs[0]==='−'?-1:1);
          fig+=form(u,'test',s.fn+'('+name+')　'+ratioText(s.fn,a,u)+(compare?'　 '+s.rhs+'　'+(v===null?u.t('無定義','undefined'):readable(v)):''));
          if(compare)fig+=ev(u,'sample',lhs===null||v===null?'此例至少一方無定義。':Math.abs(lhs-v)<1e-10?'此角兩值相同。再換角測試。':'此角提供反例。',lhs===null||v===null?'At least one side is undefined here.':Math.abs(lhs-v)<1e-10?'These readings agree here. Change the angle to test again.':'This angle gives a counterexample.');}
        if(u.visible('rule'))fig+=form(u,'rule',s.fn+'('+name+') = '+truth+(s.fn==='tan'?'　 '+x+' ≠ 0':''));
        let ctl=note(u,'橙色射線跟隨綠色射線變換。先追蹤哪個坐標換位或變號。','The orange ray follows the green ray. Trace the coordinates that swap or change sign.')+
          sel(u,'op',b('角度變換','Transform'),s.op,ops.map((o,i)=>[i,o[2]]))+sel(u,'fn',b('觀察比值','Ratio'),s.fn,['sin','cos','tan'].map(f=>[f,f]))+angleField(s,u);
        if(compare)ctl+=sel(u,'rhs',b('猜測右方','Proposed right side'),s.rhs,['sin θ','−sin θ','cos θ','−cos θ','tan θ','−tan θ'].map(f=>[f,f]));
        ctl+=row(rev(u,'coord','坐標變換','Coordinate map'),rev(u,'test','測試這個角','Test here'),rev(u,'rule','由坐標推出關係','Derive from the coordinates'));return G.workspace(fig,ctl);}
    };
  }
  root.S4TrigCircle={rot,ratios,reductions,unit,mod,trig,ratioText,zone,short,readNumber,point,circle,rotMove:rot.move,angleField,ops,mapped,coord:coordinateRatio};
})(globalThis);
