(function(root){
  const G=root.S1Planar,P=root.PolygonMath,C=G.colors;
  const v=G.frame(320,177,29), alphabet='ABCDEFGHIJ';
  const num=x=>G.number(G.round(x,2)),deg=x=>num(x)+'°';
  const safe=(x,min,max)=>G.round(G.clamp(x,min,max),2);
  const note=message=>'<p>'+message+'</p>';
  const evidence=message=>'<p data-lab-result>'+message+'</p>';
  const show=(u,id,zh,en)=>u.reveal(id,['顯示'+zh,'Show '+en],['收起'+zh,'Hide '+en]);
  const sum=values=>values.reduce((a,b)=>a+b,0);
  function shape(p,view=v,labels=alphabet){
    const center=G.mul(p.reduce(G.add,[0,0]),1/p.length);
    return G.poly(view,p,C.teal,C.teal,.07)+p.map((point,i)=>{
      const d=G.sub(point,center),len=G.norm(d)||1;
      return G.label(view,point,labels[i],C.ink,19,[15*d[0]/len,-16*d[1]/len]);
    }).join('');
  }
  function inside(view,p,i,color,r=.55){
    const a=G.inner(p,i);return G.wedge(view,p[i],a.start,a.span,r,color,true);
  }
  function exterior(p,i,wrong=false){
    const point=p[i],incoming=G.sub(point,p[(i+p.length-1)%p.length]),out=G.sub(p[(i+1)%p.length],point);
    const ray=G.bearing(incoming)+(wrong?27:0),end=G.at(point,ray,1.65);
    const vector=G.direction(ray),start=G.bearing(G.cross(vector,out)>0?vector:out);
    return {ray,end,start,span:G.angle(vector,out)};
  }
  const exteriorPoints=s=>[[s.x,s.y],[-2.5,-1.5],[2.5,-1.5]];
  function anglePieces(s){
    const p=exteriorPoints(s),outside=exterior(p,s.i,s.wrong),available=[1,2];
    let boundary=outside.start;
    const pieces=available.map(slot=>{
      const j=(s.i+slot)%3,src=G.inner(p,j);
      return {slot,j,src,span:src.span,start:src.start,at:p[j],placed:false};
    });
    if(!s.wrong)for(const slot of s.order){
      const piece=pieces[slot-1];piece.start=boundary;piece.at=p[s.i];piece.placed=true;boundary+=piece.span;
    }
    if(s.loose&&!s.wrong){
      const piece=pieces[s.loose.slot-1];piece.at=s.loose.point;
    }
    return {pieces,p,outside};
  }
  function wedgeControls(s,u){
    const names=[1,2].map(slot=>alphabet[(s.i+slot)%3]);
    const controls=u.button('fitting',s.fit?['收起拼合','Close angle fitting']:['拼合內對角','Fit the remote angles'],undefined,s.fit);
    if(!s.fit)return controls;
    if(s.wrong)return controls+note(u.t('這條射線偏離邊的延長線。恢復延長線後，再把角片拼在外角內。','This ray is off the side extension. Restore the extension to fit the pieces.'));
    return controls+note(u.t('把一塊角片拖到外角頂點。餘下的角能否剛好補滿？','Drag one angle piece to the exterior vertex. Which remaining angle fills the gap?'))+
      G.actions(names.map((name,i)=>u.button('place',s.order.includes(i+1)?['取回 ∠'+name,'Return ∠'+name]:['放置 ∠'+name,'Place ∠'+name],i+1,s.order.includes(i+1))).join(''));
  }
  const triangle={
    title:['辨認及推導外角','Identify and derive an exterior angle'],
    initial:()=>({x:.3,y:2.8,i:2,wrong:false,fit:false,order:[],loose:null}),
    fromDragStart:true,
    act(s,key,raw){
      if(key==='i')return {...s,i:Number(raw),loose:null};
      if(key==='fitting')return {...s,fit:!s.fit,loose:null};
      if(key==='place'&&!s.wrong){const slot=Number(raw);return {...s,order:s.order.includes(slot)?s.order.filter(x=>x!==slot):[...s.order,slot],loose:null};}
      if(key==='ray')return {...s,wrong:!s.wrong,loose:null};
    },
    move(s,key,xy){
      if(key==='A'){const [x,y]=v.world(xy);return {...s,x:safe(x,-4.4,4.4),y:safe(y,-.75,3.4),loose:null};}
      if(key.startsWith('wedge')&&s.fit&&!s.wrong){
        const slot=Number(key.slice(5)),{p,pieces}=anglePieces(s),piece=pieces[slot-1];
        const loc=v.world(xy),offset=G.mul(G.direction(piece.start+piece.span/2),.8),center=G.sub(loc,offset);
        const order=s.order.filter(x=>x!==slot);
        if(G.norm(G.sub(center,p[s.i]))<.62||G.norm(G.sub(loc,p[s.i]))<.62)return {...s,order:s.order.includes(slot)?s.order:[...order,slot],loose:null};
        if(G.norm(G.sub(center,p[piece.j]))<.55)return {...s,order,loose:null};
        return {...s,order,loose:{slot,point:center}};
      }
    },
    render(s,u){
      const p=exteriorPoints(s),i=s.i;
      const remote=[(i+1)%3,(i+2)%3],e=exterior(p,i,s.wrong);
      let body=shape(p)+G.line(v,p[i],e.end,s.wrong?C.purple:C.ink,2,'6 4')+G.label(v,e.end,'D',C.ink,18,[10,-9]);
      if(u.visible('exterior'))body+=G.wedge(v,p[i],e.start,e.span,.75,s.wrong?C.purple:C.orange,true);
      if(u.visible('remote'))for(const j of remote)body+=inside(v,p,j,C.blue);
      body+=G.mark(v,p[0],'A',C.teal,u.t('移動頂點 A','Move vertex A'));
      if(s.fit&&!s.wrong){
        body+=G.arc(v,p[i],e.start,e.span,1.22,C.ink);
        for(const {slot,j,span,start,at,placed} of anglePieces(s).pieces){
          const ink=slot===1?C.blue:C.orange,handle=G.at(at,start+span/2,.8),name=alphabet[j];
          if(placed)body+=G.arc(v,p[j],G.inner(p,j).start,span,.65,ink);
          const key='wedge'+slot,[x,y]=v.point(handle);
          body+='<g data-lab-point="'+key+'" data-x="'+x+'" data-y="'+y+'" data-step="6" tabindex="0" role="button" aria-label="'+u.t('移動角片 ','Move angle piece ')+name+'" style="cursor:grab;touch-action:none">'+
            G.wedge(v,at,start,span,1.03,ink,true)+G.point(v,handle,ink,9)+G.label(v,handle,name,C.paper,11)+'</g>';
        }
      }
      const tools=note(u.t('改變 A 的位置。D 在哪一條邊的延長線上，圖中的角才是外角？','Move A. Which side must continue through the selected vertex to D to form an exterior angle?'))+
        u.select('i',['選擇頂點','Vertex'],i,[0,1,2].map(j=>[j,alphabet[j]]))+
        u.button('ray',s.wrong?['恢復延長線','Restore extension']:['改用偏離的射線','Try an off-line ray'],undefined,s.wrong)+
        G.actions(show(u,'exterior','所選角','selected angle')+show(u,'remote','兩個內對角','remote angles')+show(u,'reason','角度與推導','angles and proof'));
      let result='';
      if(u.visible('reason')){
        result=evidence(s.wrong?u.t('D 偏離同一直線。這個外部角不能用外角定理計算。','D is off the side extension. This outside angle does not satisfy the exterior angle theorem.'):
          '∠'+alphabet[(i+1)%3]+alphabet[i]+'D = 180° − ∠'+alphabet[i]+' = ∠'+alphabet[remote[0]]+' + ∠'+alphabet[remote[1]]+' ≈ '+deg(e.span)+
          '<br>'+u.t('三個內角合成 180°，而所選外角與相鄰內角也合成 180°。','The three interior angles total 180°. The exterior angle and its adjacent interior angle also total 180°.'));
      }
      return G.workspace(u.svg(body,this.title,640,360,'group'),tools+wedgeControls(s,u)+result);
    }
  };

  const isoPoints=s=>[[s.x,s.h-1.3],[-2.5,-1.3],[2.5,-1.3]].map(p=>G.rotate(p,s.turn));
  const iso={
    title:['等邊與等角的對應','Match equal sides and angles'],
    initial:()=>({x:0,h:2.5,turn:20,locked:true,converse:false}),
    act(s,key,raw){
      if(key==='lock')return {...s,locked:!s.locked,x:s.locked?.8:0};
      if(key==='converse')return {...s,converse:!s.converse,locked:true,x:0};
      if(key==='equilateral')return {...s,locked:true,x:0,h:2.5*Math.sqrt(3)};
      if(key==='turn')return {...s,turn:Number(raw)};
    },
    move(s,key,xy){
      if(key!=='A')return;
      const [x,y]=G.rotate(v.world(xy),-s.turn);
      return {...s,x:s.locked?0:safe(x,-2,2),h:safe(y+1.3,.6,5)};
    },
    render(s,u){
      const p=isoPoints(s),equal=Math.abs(s.x)<1e-8,eq=equal&&Math.abs(s.h-2.5*Math.sqrt(3))<1e-8;
      let body=shape(p);
      if(equal&&(!s.converse||u.visible('pair')))body+=G.tick(v,p[0],p[1])+G.tick(v,p[0],p[2])+(eq?G.tick(v,p[1],p[2]):'');
      if(s.converse||u.visible('pair'))body+=inside(v,p,1,C.blue)+inside(v,p,2,equal?C.blue:C.orange)+(eq?inside(v,p,0,C.blue):'');
      body+=G.mark(v,p[0],'A',C.teal,u.t('移動頂角','Move apex'));
      const tools=note(u.t('移動 A。兩條邊或兩個角相等時，它們對面的部分如何變化？','Move A. When two sides or two angles are equal, what changes opposite them?'))+
        u.button('converse',s.converse?['由等邊出發','Start with equal sides']:['由等角出發','Start with equal angles'])+
        u.button('lock',s.locked?['解除等腰約束','Release symmetry']:['恢復等腰','Restore symmetry'])+
        u.button('equilateral',['精確構成等邊三角形','Construct an equilateral triangle'])+
        u.range('turn',['旋轉（°）','Rotation (°)'],s.turn,-180,180,5)+
        G.actions(show(u,'pair',s.converse?'對應邊':'對應角',s.converse?'opposite sides':'opposite angles')+show(u,'reason','量度及關係','measurements and relationship'));
      const result=u.visible('reason')?evidence('AB ≈ '+num(G.norm(G.sub(p[0],p[1])))+' · AC ≈ '+num(G.norm(G.sub(p[0],p[2])))+
        '<br>∠B ≈ '+deg(G.inner(p,1).span)+' · ∠C ≈ '+deg(G.inner(p,2).span)+'<br>'+
        (eq?u.t('三邊相等，三角各為 60°。這也是等腰三角形。','All three sides agree and every angle is 60°. This is also isosceles.'):equal?
        u.t('AB = AC ⇔ ∠C = ∠B。','AB = AC ⇔ ∠C = ∠B.'):u.t('AB 與 AC 的長度已不同，兩個對角也不同。','AB and AC now differ. Their opposite angles differ too.'))):'';
      return G.workspace(u.svg(body,this.title,640,360,'group'),tools+result);
    }
  };

  function vertices(n,mode){
    if(mode==='concave')return [[-3,-2],[3,-2],[1,0],[2.5,2.5],[-2.5,2.5]];
    return Array.from({length:n},(_,i)=>{
      const a=G.direction(90+360*i/n);
      return G.mul(a,3.7).map((z,j)=>mode==='regular'?z:z*(j?.8:1.2));
    });
  }
  function polygonState(n,mode,origin=0){
    const p=vertices(n,mode);
    return {p,n:p.length,mode,origin:origin%p.length,count:0,walk:0};
  }
  const polygon={
    title:['三角剖分與繞行','Triangulate and turn'],
    initial:()=>polygonState(5,'convex'),
    act(s,key,raw){
      if(key==='n')return polygonState(Number(raw),s.mode==='concave'?'convex':s.mode,s.origin);
      if(key==='mode')return polygonState(s.n,raw,s.origin);
      if(key==='origin')return {...s,origin:Number(raw),count:0,walk:0};
      if(key==='fan')return {...s,count:raw==='all'?s.n-3:Math.min(s.n-3,s.count+1)};
      if(key==='clear')return {...s,count:0};
      if(key==='walk')return {...s,walk:(s.walk+1)%(s.n+1)};
    },
    move(s,key,xy){
      if(key!=='vertex'||s.mode!=='convex')return;
      const i=(s.origin+2)%s.n,[x,y]=v.world(xy);
      const p=s.p.map((q,j)=>j===i?[safe(x,-6,6),safe(y,-4.2,4.2)]:q);
      const c=P.classify(p);
      if(typeof c!=='object'||c.concave||Math.min(...c.lengths)<.65||Math.min(...c.angles)<8||Math.max(...c.angles)>174)return;
      return {...s,p};
    },
    render(s,u){
      const {p,n,mode,origin}=s,convex=mode!=='concave',c=P.classify(p);
      let body=shape(p);
      if(convex){
        for(let j=0;j<s.count;j++)body+=G.line(v,p[origin],p[(origin+2+j)%n],C.blue,2,'5 3');
        for(let j=0;j<s.walk;j++){
          const i=(origin+j)%n,e=exterior(p,i);
          body+=G.line(v,p[i],e.end,C.muted,1.8,'5 4')+G.wedge(v,p[i],e.start,e.span,.5,C.orange,true);
        }
        if(mode==='convex')body+=G.mark(v,p[(origin+2)%n],'vertex',C.teal,u.t('移動多邊形頂點','Move polygon vertex'));
      }else if(u.visible('reflex')){
        const i=c.angles.findIndex(a=>a>180);
        const start=G.bearing(G.sub(p[(i+1)%n],p[i]));
        body+=G.wedge(v,p[i],start,c.angles[i],.65,C.orange,true);
      }
      const tools=u.select('mode',['圖形','Figure'],mode,[['convex',['可拖動的凸多邊形','Movable convex polygon']],['regular',['正多邊形','Regular polygon']],['concave',['凹五邊形','Concave pentagon']]])+
        (convex?u.range('n',['邊數','Number of sides'],n,3,10)+u.select('origin',['起始頂點','Starting vertex'],origin,p.map((_,j)=>[j,alphabet[j]]))+
        G.actions(u.button('fan',['加一條對角線','Add one diagonal'],'one')+u.button('fan',['畫完整組對角線','Complete fan'],'all')+
        u.button('clear',['清除對角線','Clear diagonals'])+u.button('walk',s.walk===n?['重新繞行','Restart walk']:['轉過下一個頂點','Turn at next vertex']))+
        (s.count||u.visible('formula')?note(u.t('目前分成','Current partition:')+' '+(s.count+1)+' '+u.t('個區域','regions')):''):
        note(u.t('試找凹入的角。由某些頂點連出的對角線會走到圖形外。','Find the inward corner. Diagonals from some vertices can pass outside this polygon.'))+show(u,'reflex','優角','reflex angle'))+
        G.actions(show(u,'formula','內角和','interior sum')+(convex?show(u,'turnsum','轉角量度','turn measures'):''));
      let result='';
      if(u.visible('formula'))result+=evidence('('+n+' − 2) × 180° = '+(n-2)*180+'° · '+u.t('可分為','A triangulation has')+' '+(n-2)+' '+u.t('個三角形','triangles'));
      if(convex&&u.visible('turnsum')){
        const soFar=sum(Array.from({length:s.walk},(_,j)=>180-c.angles[(origin+j)%n]));
        result+=evidence(u.t('已轉過','Total turn so far')+' ≈ '+deg(soFar)+(s.walk===n?' · '+u.t('完整一周','one full turn'):'')+
          (mode==='regular'?'<br>'+u.t('每個外角','Each exterior angle')+' = 360° ÷ '+n+' ≈ '+deg(360/n)+' · '+u.t('每個內角','Each interior angle')+' ≈ '+deg(180-360/n):''));
      }
      return G.workspace(u.svg(body,this.title,640,360,'group'),tools+result);
    }
  };

  function triWithAngles(A,B){
    const C=180-A-B,base=5;
    // A is opposite the fixed base BC.
    const BA=base*Math.sin(G.radians(C))/Math.sin(G.radians(A));
    const p=[G.at([0,0],B,BA),[0,0],[base,0]],center=G.mul(p.reduce(G.add,[0,0]),1/3);
    return p.map(q=>G.sub(q,center));
  }
  function figureTriangle(p,marked,extended,ticks=false,wrong=false,motion=0){
    const points=p.map(q=>G.rotate(q,motion));
    return u=>{
      const m=Math.max(3,...points.map(G.norm));
      const view=G.frame(310,130,Math.min(28,82/m));
      let body=shape(points,view);
      if(ticks)body+=G.tick(view,points[0],points[1])+G.tick(view,points[0],points[2]);
      if(extended){
        const e=exterior(points,2,wrong);
        body+=G.line(view,points[2],e.end,C.ink,2,'5 4')+G.label(view,e.end,'D',C.ink,18,[9,-9])+G.wedge(view,points[2],e.start,e.span,.5,C.orange);
      }
      for(const [i,value] of Object.entries(marked)){
        const a=G.inner(points,Number(i));body+=inside(view,points,Number(i),C.purple,.45);
        const pt=G.at(a.p,a.start+a.span/2,.9);
        body+=G.label(view,pt,value,C.ink,14);
      }
      return u.svg(body,['題目圖形','Problem diagram'],640,260);
    };
  }
  function problem(section,random,level){
    const int=(a,b)=>G.integer(random,a,b);
    let prompt,answer,solution,hint,figure,options,data;
    if(section===1){
      const A=int(30,70),B=int(30,75),C=180-A-B;
      const identify=level===0&&random()<.5,wrong=identify&&random()<.5;
      const angle=identify?{}:level===2?{0:A+'°'}:{0:A+'°',1:B+'°'};
      figure=figureTriangle(triWithAngles(A,B),angle,true,false,wrong,int(-3,3)*12);
      if(identify){
        options=[['可以','Yes'],['不可以','No']];
        answer=wrong?'No':'Yes';
        prompt=wrong?['射線 CD 與 BC 的延長線相差 27°。∠ACD 是三角形在 C 的外角嗎？','CD deviates by 27° from the extension of BC. Is ∠ACD an exterior angle at C?']:
          ['BC 延長至 D。∠ACD 是三角形在 C 的外角嗎？','BC is extended to D. Is ∠ACD an exterior angle at C?'];
        solution=wrong?['外角的其中一邊必須是原來一邊的延長線。','One arm must continue a side of the triangle.']:['CB 與 CD 是反向射線。','CB and CD are opposite rays.'];
      }else{
        answer=level===2?B:A+B;
        prompt=level===2?['BC 延長至 D，∠ACD = '+(A+B)+'°，∠A = '+A+'°。求 ∠B（°）。','BC extends to D, ∠ACD = '+(A+B)+'° and ∠A = '+A+'°. Find ∠B (°).']:
          ['BC 延長至 D，∠A = '+A+'°，∠B = '+B+'°。求 ∠ACD（°）。','BC extends to D, ∠A = '+A+'°, ∠B = '+B+'°. Find ∠ACD (°).'];
        const working=(level===2?'∠B = ∠ACD − ∠A · ':'∠ACD = ∠A + ∠B · ')+(level===2?(A+B)+'° − '+A+'°':A+'° + '+B+'°')+' = '+answer+'°';
        solution=[working,working];
      }
      hint=['跟隨 BC 的方向，辨認相鄰內角和兩個內對角。','Follow BC and distinguish the adjacent angle from the two remote angles.'];
      data={A,B,C,identify,wrong};
    }else if(section===2){
      const B=int(24,75),A=180-2*B,converse=level===1&&B!==60&&random()<.5;
      figure=figureTriangle(triWithAngles(A,B),converse?{1:B+'°',2:B+'°'}:{0:A+'°'},level===2,!converse,false,int(-4,4)*13);
      if(converse){
        answer='AB = AC';options=['AB = AC','AB = BC','AC = BC'];
        prompt=['∠B 和 ∠C 都是 '+B+'°。哪一對邊必定相等？','Angles B and C both measure '+B+'°. Which sides must be equal?'];
        solution=['等角對等邊，∠B 對 AC，∠C 對 AB。','Equal angles face equal sides. B faces AC, and C faces AB.'];
      }else{
        answer=level===2?180-B:B;
        prompt=['AB = AC，∠A = '+A+'°。'+(level===2?'BC 延長至 D，求 ∠ACD（°）。':'求 ∠B（°）。'),
          'AB = AC and ∠A = '+A+'°. '+(level===2?'BC extends to D. Find ∠ACD (°).':'Find ∠B (°).')];
        const working='∠B = ∠C = (180° − '+A+'°) ÷ 2 = '+B+'°'+(level===2?' · ∠ACD = 180° − '+B+'° = '+answer+'°':'');
        solution=[working,working];
      }
      hint=['標出相等邊對面的角；留意所求在形內還是形外。','Mark the angles opposite the equal sides. Check whether the target is inside or outside.'];
      data={A,B,converse};
    }else{
      const n=int(3,10),kind=level===0?(random()<.5?'classify':'sum'):level===1?'regular':random()<.5?'reverse':'reflex';
      const concave=kind==='reflex'||kind==='classify'&&random()<.5;
      const p=vertices(n,concave?'concave':kind==='regular'?'regular':'convex');
      if(kind==='reflex'){
        const targetAngle=int(215,264);
        p[2]=[0,0];
        p[3]=G.at(p[2],G.bearing(p[1])+360-targetAngle,3);
      }else if(concave)p[2]=[int(-5,9)/10,int(-4,6)/10];
      const angles=P.classify(p).angles,reflex=angles.findIndex(x=>x>180);
      const otherTotal=sum(angles.filter((_,i)=>i!==reflex));
      const otherShown=Math.round(otherTotal);
      const whole=(p.length-2)*180;
      if(kind==='classify'){
        answer=concave?'Concave':'Convex';options=[['凸多邊形','Convex'],['凹多邊形','Concave']];
        prompt=['按圖中內角判斷圖形的種類。','Classify the polygon using its interior angles.'];
        solution=concave?['圖中有大於 180° 的內角。','An interior angle exceeds 180°.']:['每個內角都小於 180°。','Every interior angle is less than 180°.'];
      }else if(kind==='sum'){
        answer=whole;prompt=['求此 '+n+' 邊形的內角和（°）。','Find the interior angle sum of this '+n+'-gon (°).'];
        solution=['('+n+' − 2) × 180° = '+whole+'°','('+n+' − 2) × 180° = '+whole+'°'];
      }else if(kind==='regular'){
        answer=G.round(360/n,1);
        prompt=['此為正 '+n+' 邊形，求一個外角（°，取至一位小數）。','Find one exterior angle of this regular '+n+'-gon (degrees, nearest tenth).'];
        solution=['360° ÷ '+n+' ≈ '+answer+'°','360° ÷ '+n+' ≈ '+answer+'°'];
      }else if(kind==='reverse'){
        answer=n;prompt=['多邊形的內角和為 '+whole+'°。它有多少條邊？','The interior angles sum to '+whole+'°. How many sides has the polygon?'];
        solution=['n = '+whole+' ÷ 180 + 2 = '+n,'n = '+whole+' ÷ 180 + 2 = '+n];
      }else{
        answer=G.round(whole-otherShown,1);
        prompt=['其餘四角合計 '+G.number(otherShown)+'°。求 C 的優角（°）。','The other four angles sum to '+G.number(otherShown)+'°. Find the reflex angle at C in degrees.'];
        solution=['3 × 180° − '+G.number(otherShown)+'° = '+answer+'°','3 × 180° − '+G.number(otherShown)+'° = '+answer+'°'];
      }
      figure=u=>{
        const view=G.frame(320,124,22);
        return u.svg(shape(p,view),['多邊形','Polygon'],640,250);
      };
      hint=['區分一個角、全周轉角和全部內角。','Distinguish one angle, a full turn, and the interior angle sum.'];
      data={n:p.length,kind,concave,reflex:angles[reflex]};
    }
    return {prompt,answer,figure,hint,solution,options,data,grade:typeof answer==='number'?s=>G.gradeNumber(s,answer):undefined};
  }
  const sections=[
    ['2.1-exterior-angles',['三角形的外角','Exterior Angles of a Triangle'],triangle],
    ['2.2-isosceles-triangles',['等腰三角形與等邊三角形','Isosceles Triangles and Equilateral Triangles'],iso],
    ['2.3-polygon-angles',['多邊形的角','Angles of a Polygon'],polygon]
  ].map(([path,title,model],i)=>({path,title,modules:[model],generate:(random,level)=>problem(i+1,random,level)}));
  const chapter={sections,models:{anglePieces,exterior,isoPoints,vertices,triWithAngles}};
  root.FormLabs||={};root.FormLabs.s2||={};root.FormLabs.s2[2]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
