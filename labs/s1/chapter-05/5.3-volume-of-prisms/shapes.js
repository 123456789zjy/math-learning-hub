/* P53c–e. All marks, cut pieces and equations use the same x,z end face.
   Inverse work replaces only one measurement in the trial copy. */
(function(root){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  const M=node?require('./model.js'):root.VolumeModel;
  const kinds={
    triangle:['三角形','Triangle'],step:['階梯','Step'],corner:['削角','Clipped corner'],
    house:['屋形','House'],parallel:['平行四邊形','Parallelogram'],trapezium:['梯形','Trapezium']
  };
  const presets={
    triangle:[8,5,7],step:[6,5,4],corner:[6,5,4],house:[6,3,4],parallel:[6,3,4],trapezium:[8,3,4]
  };
  const dims=kind=>{
    const [base,altitude,height]=presets[kind];
    return {kind,base,altitude,height,top:4,cut:2,drop:3,wall:2,trial:3,spread:50};
  };
  const clean=()=>({t:false,h:false,area:false,result:false,mistake:false,method:'',unknown:'',back:false,check:false,error:''});
  const init=()=>({m:dims('triangle'),r:clean()});
  const compare=m=>m.kind==='step'||m.kind==='corner';
  function valid(m){
    if(['base','altitude','height','top','cut','drop','wall'].some(k=>!Number.isFinite(m[k])||m[k]<1||m[k]>12||!Number.isInteger(2*m[k])))return false;
    return !compare(m)||m.base>m.cut&&m.altitude>m.drop;
  }
  function shape(m,method=''){
    const {kind,base:b,altitude:t,height:h,cut:u,drop:v,wall:w,top:a}=m;
    if(!valid(m))throw new RangeError('Invalid prism dimensions');
    const l=b-u,d=t-v,s=b/4;
    const full=[[0,0],[b,0],[b,t],[0,t]];
    const outlines={
      triangle:[[0,0],[b,0],[b/2,t]],
      step:[[0,0],[b,0],[b,d],[l,d],[l,t],[0,t]],
      corner:[[0,0],[b,0],[b,d],[l,t],[0,t]],
      house:[[0,0],[b,0],[b,w],[b/2,w+t],[0,w]],
      parallel:[[0,0],[b,0],[b+s,t],[s,t]],
      trapezium:[[0,0],[b,0],[a,t],[0,t]]
    };
    const p=outlines[kind],B=M.area(p);
    let pieces=[],axis=[0,1],expression='',seam;
    switch(kind){
      case 'triangle':expression=b+' × '+t+' ÷ 2';break;
      case 'trapezium':expression='('+b+' + '+a+') × '+t+' ÷ 2';break;
      case 'parallel':expression=b+' × '+t;break;
      case 'house':
        expression=b+' × '+w+' + '+b+' × '+t+' ÷ 2';
        if(method==='roof'){
          pieces=[[[0,0],[b,0],[b,w],[0,w]],[[0,w],[b,w],[b/2,w+t]]];
          seam=[[0,w],[b,w]];
        }
        break;
      case 'step':
      case 'corner':
        expression=b+' × '+t+' − '+u+' × '+v+(kind==='corner'?' ÷ 2':'');
        if(method==='across'){
          pieces=[[[0,0],[b,0],[b,d],[0,d]],[[0,d],[l,d],[l,t],[0,t]]];
          seam=[[0,d],[l,d]];expression=b+' × '+d+' + '+l+' × '+v;
        }else if(method==='down'){
          pieces=[[[0,0],[l,0],[l,t],[0,t]],[[l,0],[b,0],[b,d],[l,d]]];
          seam=[[l,0],[l,d]];axis=[1,0];expression=l+' × '+t+' + '+u+' × '+d;
        }else if(method==='fill'){
          const gap=kind==='step'?[[l,d],[b,d],[b,t],[l,t]]:[[b,d],[b,t],[l,t]];
          pieces=[p,gap];seam=kind==='step'?[[b,d],[l,d],[l,t]]:[[b,d],[l,t]];
          axis=[.707,.707];
        }
    }
    const foot={triangle:[b/2,0],parallel:[s,0],trapezium:[0,0],house:[b/2,w]}[kind];
    return {p,B,V:M.volume(B,h),pieces,seam,axis,expression,foot,full};
  }
  const unknowns=m=>['height',...(m.kind==='trapezium'?['top','altitude']:m.kind==='parallel'?['base','altitude']:m.kind==='triangle'?['altitude']:[])];
  function trial(m,r){return r.unknown?{...m,[r.unknown]:m.trial}:m;}
  if(node){module.exports={dims,valid,shape,trial,unknowns};return;}
  const vars={base:'b',altitude:'t',height:'h',top:'a',cut:'u',drop:'v',wall:'w',trial:'x'};
  function label(T,k,m){
    return {
      base:T('底邊','Base edge'),height:T('柱高','Prism height'),altitude:m.kind==='house'?T('屋頂高','Roof rise'):
        compare(m)?T('全高','Overall rise'):T('底內高','Base altitude'),
      top:T('上底','Top edge'),cut:T('缺口闊','Cut width'),drop:T('缺口高','Cut depth'),
      wall:T('牆高','Wall height'),trial:T('試拉','Trial')
    }[k]+' '+vars[k];
  }
  const fields=m=>['base','altitude',...(compare(m)?['cut','drop']:m.kind==='house'?['wall']:m.kind==='trapezium'?['top']:[]),'height'];
  const tag=(key,values,current)=>'<select data-key="'+key+'">'+values.map(([v,n])=>'<option value="'+v+'"'+(v===current?' selected':'')+'>'+n+'</option>').join('')+'</select>';
  const strategies={
    step:[['across','橫切','Across'],['down','直切','Down'],['fill','填補','Complete']],
    corner:[['fill','填補','Complete']],house:[['roof','沿屋簷切','Cut at eaves']]
  };
  function view({m,r,T,btn,group,field,svg,running}){
    const inverse=!!r.unknown,tri=m.kind==='triangle',methods=strategies[m.kind];
    const question=inverse?T('用體積倒算，第一步得到長度還是面積？','Working backwards from volume, is the first result a length or an area?'):
      tri?T('哪個動作會改變三角形？哪個只拉開兩底？','Which move changes the triangle? Which only moves the ends apart?'):
      methods?T('從端面哪裏下刀？這一刀要走多遠？','Where would you cut the end face? How far does the cut go?'):
      T('怎樣量兩條平行邊的距離？它與柱高有何不同？','How do you measure the distance between parallel sides? Is it the prism height?');
    let tools=group('<label class="shape-select">'+T('底形 ','Base ')+tag('kind',Object.entries(kinds).map(([k,n])=>[k,T(...n)]),m.kind)+'</label>'+
      btn('inverse',T('反求','Find x'),inverse));
    if(inverse){
      tools+='<label class="shape-select">'+T('遮住 ','Hide ')+tag('unknown',unknowns(m).map(k=>[k,label(T,k,m)]),r.unknown)+'</label>'+
        '<div class="shape-given" id="shape-given"></div>'+field('trial',label(T,'trial',m),1,12,.5)+
        group(btn('retry',T('再試','Retry'))+btn('back',T('逆算','Work back'),r.back)+btn('check',T('代回','Check'),r.check));
    }else{
      if(methods){
        tools+=group(methods.map(([k,z,e])=>btn('cut-'+k,T(z,e),r.method===k)).join(''));
        if(r.method)tools+=field('spread',r.method==='fill'?T('移開','Move'):T('分開','Separate'),0,100,1,'%');
      }
      const values=fields(m).map(k=>field(k,label(T,k,m),1,12,.5));
      tools+=compare(m)||m.kind==='house'?values.slice(0,2).join('')+values.at(-1)+'<details id="extra-shape"><summary>'+
        T(compare(m)?'改缺口':'改牆高',compare(m)?'Edit cut':'Edit walls')+'</summary>'+values.slice(2,-1).join('')+'</details>':values.join('');
    }
    tools+=group((methods?'':btn('toggle-t',tri?T('三角形高','Triangle altitude'):T('底內高','Base altitude'),r.t))+
      btn('toggle-h',T('柱高','Prism height'),r.h)+(inverse?'':btn('area',T('底面積','Base area'),r.area)+btn('reveal',T('體積','Volume'),r.result)));
    if(tri&&!inverse)tools+=group(btn('equal-heights','t = h')+btn('mistake',T('比較錯式','Compare error'),r.mistake)+btn('double',T('拼副本','Pair copies'),r.method==='double'));
    tools+=group(btn('lay',T('轉 90°','Turn 90°'))+btn('spin',running==='spin'?T('暫停','Pause'):T('自轉','Spin'),running==='spin'));
    const plan=!tri||r.method==='double';
    const figure='<div class="shape-work'+(plan?' with-plan':'')+'">'+svg('triangle',T('拖點改形，拖背景轉動','Drag a handle to resize or turn the background'))+
      (plan?'<svg id="shape-plan" aria-label="'+T('底面正視圖','End view')+'"></svg>':'')+'</div>'+
      '<output id="shape-note"><span id="shape-alert"></span><span id="triangle-height-caption" hidden></span> <span id="prism-height-caption" hidden></span><div id="c-equation"></div><div id="mistake-result"></div></output>';
    return {ask:question,tools,figure};
  }
  const P=root.PrismMath;
  const coords=([x,y])=>x+','+y;
  const xy=([x,z],y)=>[x,y,z];
  const path=(p,attrs)=>'<polyline points="'+p.map(coords).join(' ')+'" fill="none" '+attrs+'/>';
  const polygon=(p,attrs)=>'<polygon points="'+p.map(coords).join(' ')+'" '+attrs+'/>';
  const text=([x,y],str,attr='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+attr+'>'+str+'</text>';
  const ink='#17354c',teal='#087a73',purple='#6851bc',orange='#a7520e';
  const role=(k,r)=>r.unknown===k?'x':vars[k];
  const points=(x,y,dx,dy)=>[x+dx,y+dy];
  // The inset and the 3D seams are projections of identical end-face coordinates.
  function plan(svg,m,r,g){
    const W=svg.clientWidth,H=svg.clientHeight;
    svg.setAttribute('viewBox','0 0 '+W+' '+H);
    const {base:b,altitude:t,kind,wall:w}=m;
    const pair=r.method==='double',maxX=pair?1.5*b:Math.max(...g.p.map(p=>p[0]));
    const maxZ=Math.max(...g.p.map(p=>p[1]));
    const scale=Math.min((W-(compare(m)?82:54))/maxX,(H-62)/maxZ);
    const pr=([x,z])=>[W/2-(compare(m)?22:0)+(x-maxX/2)*scale,H/2-(z-maxZ/2)*scale];
    const face=(p,i)=>polygon(p.map(pr),'stroke="'+(i?orange:teal)+'" fill="'+(i?'#f8d597':'#a5dcd3')+'" stroke-width="2"');
    let art=g.pieces.length?g.pieces.map(face).join(''):face(g.p,0);
    if(pair)art+=face([[b,0],[1.5*b,t],[b/2,t]],1);
    if(g.seam)art+=path(g.seam.map(pr),'stroke="'+orange+'" stroke-width="3" stroke-dasharray="6 3"');
    if(g.foot&&r.t){
      const foot=pr(g.foot),[x,y]=foot;
      const dir=kind==='parallel'||kind==='trapezium'?1:-1;
      const a=Math.min(10,t*.4*scale,b*.25*scale);
      art+=path([foot,[x,y-t*scale]],'stroke="'+purple+'" stroke-width="2.6" stroke-dasharray="5 3"')+
        path([[x,y-a],[x+dir*a,y-a],[x+dir*a,y]],'stroke="'+purple+'" stroke-width="2"')+
        text([x+dir*14,y-t*scale/2+5],role('altitude',r),'fill="'+purple+'"');
    }
    const edge=(p,key,dx,dy)=>{
      const [x,y]=points(...pr(p),dx,dy);
      return text([Math.max(36,Math.min(W-36,x)),y],role(key,r)+(r.unknown===key?'':' = '+m[key]));
    };
    art+=edge([b/2,0],'base',0,22);
    if(kind==='trapezium')art+=edge([m.top/2,t],'top',0,-10);
    if(kind==='house')art+=edge([0,w/2],'wall',0,4);
    if(compare(m))art+=edge([b-m.cut/2,t],'cut',-8,-11)+edge([b,t-m.drop/2],'drop',29,5);
    if(strategies[kind]){
      const at=pr(kind==='step'?[b-m.cut,t-m.drop]:kind==='house'?[0,w]:[b-m.cut/2,t-m.drop/2]);
      const k=kind==='step'&&r.method==='across'?'down':strategies[kind][0][0];
      art+='<g data-action="cut-'+k+'" cursor="pointer" transform="translate('+coords(at)+')"><circle r="22" fill="transparent"/><circle r="7" fill="'+orange+'" stroke="white" stroke-width="2"/></g>';
    }else if(!pair){
      const upper=kind==='parallel'?b*.25:0;
      for(const [a,c,z] of [[0,b,0],[upper,upper+(kind==='parallel'?b:m.top),t]]){
        const edge=[pr([a,z]),pr([c,z])];
        art+=path(edge,'stroke="'+teal+'" stroke-width="3"')+
          path(edge,'data-action="toggle-t" stroke="transparent" stroke-width="38" cursor="pointer"');
      }
    }
    svg.innerHTML=art;
  }
  function dimension(a,b,name,color,dx=0,dy=0){
    return '<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width="3" stroke-dasharray="7 4"/>'+
      text([(a[0]+b[0])/2+dx,(a[1]+b[1])/2+dy],name,'fill="'+color+'"');
  }
  let axes,activeDrag;
  function draw(ctx,m,g){
    const {r,G,$,T}=ctx,{kind,base:b,altitude:t,height:h}=m;
    const svg=$('#triangle'),W=svg.clientWidth,H=svg.clientHeight;
    if(W<1||H<1)return;
    svg.setAttribute('viewBox','0 0 '+W+' '+H);
    const cam=G.camera('triangle'),model=P.geometry(g.p,h);
    const gap=Math.max(b,t,h)*.22;
    const shift=([x,z],k)=>[x+g.axis[0]*gap*k,z+g.axis[1]*gap*k];
    const pieces=g.pieces.map((p,i)=>P.geometry(p.map(q=>shift(q,i*m.spread/100)),h));
    const guides=g.pieces.length?g.pieces[1].flatMap(q=>[0,h].map(y=>xy(shift(q,1),y))):[];
    if(!activeDrag?.svg.hasPointerCapture(activeDrag.id)||!('lockedScale' in svg))activeDrag=null;
    const scene=activeDrag?.scene||root.PrismScene.frame([model],cam,W,H,guides).view(model);
    const pr=scene.project;
    const art=[];
    const layer=(solid,i)=>{
      let body=scene.draw({model:solid,roles:true});
      if(i===1)body=body.replaceAll('#92d6ca','#f8d597').replaceAll('#086961','#99510e');
      return body;
    };
    if(!pieces.length)art.push(layer(model,0));
    else{
      const order=G.rotate([g.axis[0],0,g.axis[1]],cam)[2]<0?[0,1]:[1,0];
      for(const i of order){
        art.push(layer(pieces[i],i));
        // Show the cutting plane through the prism, including its hidden part.
        const edge=g.seam.map(p=>shift(p,i*m.spread/100));
        for(const y of [0,h])art.push(path(edge.map(q=>pr(xy(q,y))),'data-seam stroke="'+orange+'" stroke-width="2.5" stroke-dasharray="6 4"'));
        for(const q of edge)art.push(path([pr(xy(q,0)),pr(xy(q,h))],'stroke="'+orange+'" stroke-width="2" stroke-dasharray="6 4"'));
      }
    }
    const front=G.rotate([0,1,0],cam)[2]<=0?h:0;
    if(kind==='triangle'){
      const a=pr([0,front,0]),c=pr([b,front,0]);
      art.push(path([a,c],'stroke="'+teal+'" stroke-width="3"'),text([(a[0]+c[0])/2,(a[1]+c[1])/2+20],'b = '+b+' cm','fill="'+ink+'"'));
    }
    if(r.t&&g.foot){
      const a=xy(g.foot,front),c=xy([g.foot[0],g.foot[1]+t],front),side=[b,front,g.foot[1]];
      art.push(dimension(pr(a),pr(c),role('altitude',r),purple,-16,-4),scene.rightAngle(a,c,side,purple));
    }
    if(r.h){
      const a=[0,0,0],c=[0,h,0];
      art.push(dimension(pr(a),pr(c),role('height',r),orange,-12,-4),scene.rightAngle(a,c,[b,0,0],orange));
    }
    svg.innerHTML=art.join('');
    axes={scene};
    const add=(key,p,axis)=>{
      const a=pr(p),q=pr(p.map((x,i)=>x+axis[i]));
      const dx=q[0]-a[0],dy=q[1]-a[1],len=Math.hypot(dx,dy);
      if(len<2)return;
      const field=r.unknown?'trial':key;
      axes[field]=[dx,dy];
      G.grip(svg,a,field,dx,dy,r.unknown?orange:teal,label(T,field,m));
    };
    if(r.unknown==='top')add('top',[m.top,h,t],[1,0,0]);
    else if(r.unknown==='base')add('base',[b,h,0],[1,0,0]);
    else{
      if((!r.unknown&&g.foot&&!g.pieces.length)||r.unknown==='altitude'){
        const [x,z]=g.foot;
        const vertex=kind==='trapezium'?m.top:x;
        add('altitude',[vertex,front,z+t],[0,0,1]);
      }
      if(!r.unknown||r.unknown==='height')add('height',[kind==='trapezium'?b:0,h,0],[0,1,0]);
    }
    if(pieces.length){
      // The amber piece slides as a rigid prism. Use its projected travel
      // for 0–100%, independent of camera angle and model dimensions.
      const cap=pieces[1].rows[front?1:0];
      const point=cap.reduce((mid,p)=>mid.map((n,i)=>n+p[i]/cap.length),[0,0,0]);
      const [x,y]=pr(point),[u,v]=pr([point[0]+gap*g.axis[0],front,point[2]+gap*g.axis[1]]);
      const length=Math.hypot(u-x,v-y);
      if(length>=8){
        axes.spread=[(u-x)/100,(v-y)/100];
        G.grip(svg,[x,y],'spread',u-x,v-y,orange,T('拖開或拼回這塊','Slide this part out or back'));
      }
    }
    const inset=$('#shape-plan');
    if(inset)plan(inset,m,r,g);
  }
  const v=k=>root.MathRenderer.variable(k);
  const cm=(value,n)=>value+' cm'+(n?'<sup>'+n+'</sup>':'');
  const eq=x=>'<div class="shape-eq">'+x+'</div>';
  function inverseSteps(m,r,B,V){
    const {base:b,altitude:t,top:a,height:h,kind}=m;
    const k=r.unknown;
    const start=v('B')+' = '+V+' ÷ '+h+' = '+cm(B,2);
    if(k==='height')return eq(v('B')+' = '+shape(m).expression+' = '+cm(B,2))+eq(v('x')+' = '+V+' ÷ '+B+' = '+cm(h));
    const expr=k==='top'?B+' × 2 ÷ '+t+' − '+b:
      k==='base'?B+' ÷ '+t:
      kind==='trapezium'?B+' × 2 ÷ ('+b+' + '+a+')':
      kind==='triangle'?B+' × 2 ÷ '+b:B+' ÷ '+b;
    return eq(start)+eq(v('x')+' = '+expr+' = '+cm(m[k]));
  }
  function paint(ctx){
    const {T,$,m,r}=ctx,show=trial(m,r),g=shape(show,r.method),{B,V}=g;
    draw(ctx,show,g);
    const cap=(id,on,txt)=>{
      const el=$(id);el.hidden=!on;el.textContent=on?txt:'';
    };
    const collapsed=(r.unknown?!axes.trial:!axes.height||(g.foot&&!g.pieces.length&&!axes.altitude));
    cap('#shape-alert',r.error||collapsed,r.error?T('切口要比外框窄而且矮。保留上一次有效尺寸。','The cut must be narrower and shorter than the outline. Previous values retained.'):
      T('有一條量度線正對視線，轉動立體再拖。','A dimension is end-on. Turn the solid to drag it.'));
    cap('#triangle-height-caption',r.t,role('altitude',r)+' · '+T('底面內的垂直距離','Distance within the base'));
    cap('#prism-height-caption',r.h,role('height',r)+' · '+T('兩底間的垂直距離','Distance between bases'));
    let result='',wrong='';
    if(r.unknown){
      const goal=shape(m);
      $('#shape-given').innerHTML=T('目標','Target')+' '+v('V')+' = '+cm(goal.V,3)+'<br>'+
        fields(m).map(k=>v(vars[k])+' = '+(k===r.unknown?v('x'):m[k])).join(' · ');
      result=eq(T('試造','Trial')+' '+v('V')+' = '+cm(V,3)+' '+(V===goal.V?'=':V<goal.V?'&lt;':'&gt;')+' '+cm(goal.V,3));
      if(r.back)result+=inverseSteps(m,r,goal.B,goal.V);
      if(r.check)result+=eq(v('x')+' = '+cm(m[r.unknown])+' → ('+goal.expression+') × '+m.height+' = '+cm(goal.V,3));
    }else{
      if(r.area)result+=eq(v('B')+' = '+g.expression+' = '+cm(B,2));
      if(r.method==='double')result+=T('兩份拼成平行四邊形。哪一步才回到一份？','Both copies form a parallelogram. How do we get back to one copy?');
      if(r.result)result+=eq(v('V')+' = '+v('B')+' × '+v('h')+' = '+B+' × '+m.height+' = '+cm(V,3));
      if(r.mistake)wrong=eq(T('錯式','Incorrect')+' · '+v('B')+' × '+v('t')+' = '+cm(B*m.altitude,3))+
        (m.altitude===m.height?T('兩條高碰巧相等。試單改其中一條。','The heights coincide. Now change just one.'):
          T('底內高已用來求底面積。哪條線段連接兩底？','The base altitude was used to find the area. Which segment joins the bases?'));
    }
    $('#c-equation').innerHTML=result;$('#mistake-result').innerHTML=wrong;
  }
  function setUnknown(m,r,k){
    Object.assign(r,clean(),{unknown:k});
    m.trial=m[k]===3?4:3;
  }
  function change({m,r,refresh},key,x){
    if(key==='kind'){
      const inverse=!!r.unknown;
      Object.assign(m,dims(x));Object.assign(r,clean());
      if(inverse)setUnknown(m,r,'height');
      refresh();
    }else if(key==='unknown'){setUnknown(m,r,x);refresh();}
    else{
      r.error=!valid({...m,[key]:x});
      if(!r.error)m[key]=x;
    }
  }
  let initialYaw=0;
  function action({m,r,play,running,G},key){
    r.error=false;
    const toggle={'toggle-t':'t','toggle-h':'h',area:'area',reveal:'result',mistake:'mistake',back:'back',check:'check'}[key];
    if(toggle)r[toggle]=!r[toggle];
    else if(key==='equal-heights'){m.altitude=m.height;r.mistake=true;}
    else if(key==='double')r.method=r.method?'':'double';
    else if(key==='inverse')setUnknown(m,r,r.unknown?'':'height');
    else if(key==='retry')setUnknown(m,r,r.unknown);
    else if(key.startsWith('cut-')){
      const next=key.slice(4);
      r.method=r.method===next?'':next;
    }else if(key==='lay'){
      const cam=G.camera('triangle');
      cam.roll=(cam.roll+Math.PI/2)%(Math.PI*2);
    }else if(key==='spin'&&running!=='spin'){
      initialYaw=G.camera('triangle').yaw;play('spin');
    }
  }
  function tick({G},key,time){
    G.camera('triangle').yaw=initialYaw+time*.00052;
    return false;
  }
  function drag(ctx,key,start,e){
    if(!axes[key])return;
    activeDrag={svg:ctx.$('#triangle'),id:e.pointerId,scene:axes.scene};
    const [dx,dy]=axes[key],length2=dx*dx+dy*dy,orig=ctx.m[key];
    return point=>{
      const delta=((point[0]-start[0])*dx+(point[1]-start[1])*dy)/length2;
      if(key==='spread')ctx.m.spread=Math.max(0,Math.min(100,Math.round(orig+delta)));
      else change(ctx,key,Math.max(1,Math.min(12,Math.round((orig+delta)*2)/2)));
    };
  }
  root.VolumePanels??={};
  root.VolumePanels.c={init,view,paint,action,change,tick,drag};
})(globalThis);
