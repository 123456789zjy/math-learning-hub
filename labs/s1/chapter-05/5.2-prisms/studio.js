/* Teacher-operated prism investigations. History belongs to the current
   investigation. Practice, annotations and language have separate lifetimes. */
(() => {
  'use strict';
  const L=PrismLessons, I=PrismIllustrations, M=PrismMath;
  const lab=document.querySelector('#lab'), {clamp}=I, button=L.button;
  const lessons=new Map(), fingers=new Map();
  let lang=ChapterFive.read(), tab=0, session, data, views, picture;
  let gesture=null, ticking=null, formStart=null, resize;
  const T=(zh,en)=>ChapterFive.text(lang,zh,en);
  const clone=o=>JSON.parse(JSON.stringify(o));
  const context=()=>L.model(data,tab);
  const shellButton=(id,z,e)=>button(id,T(z,e));
  function save(before){
    if(!before||JSON.stringify(before)===JSON.stringify(data))return;
    session.past.push(before);
    if(session.past.length>60)session.past.shift();
    session.future.length=0;
  }
  function history(direction){
    const [from,to]=direction==='undo'?[session.past,session.future]:[session.future,session.past];
    if(!from.length)return;
    to.push(data);session.current=data=from.pop();refresh();
  }
  function stop(){
    if(!ticking)return;
    clearInterval(ticking.id);save(ticking.before);ticking=null;
  }
  function start(){
    const before=clone(data);
    if(data.shape.t>=100)data.shape.t=0;
    data.reveal.cut=true;
    ticking={before,id:setInterval(()=>{
      data.shape.t++;
      if(data.shape.t===100){stop();refresh();}else paint();
    },55)};
    refresh();
  }
  function board(){
    const svg=(id,z,e,hidden=false)=>'<svg id="'+id+'" tabindex="0" aria-label="'+T(z,e)+'" '+(hidden?'hidden':'')+'></svg>';
    return '<section class="lab-panel studio52" data-scene="'+tab+'">'+
      '<h2>'+T(...L.prompts[tab])+'</h2>'+
      '<div id="figure52"><div id="views" class="board52">'+
      svg('main-view','稜柱模型，方向鍵轉動','Prism model, arrow keys to turn')+
      svg('second-view','乙立體','Second solid',true)+
      svg('base-preview','正視底形或甲截面','Base plan or section A',true)+
      svg('second-preview','乙截面','Section B',true)+'</div>'+
      '<output id="read52" aria-live="polite"></output><div id="camera52" class="band52"></div></div>'+
      '<div id="tools52"><div id="core52"></div><div id="hint52"></div>'+
      '<details id="more52"><summary>'+T('尺寸設定 · cm','Dimensions · cm')+'</summary><div></div></details>'+
      '<div class="band52" id="history52"></div></div></section>';
  }
  function open(next){
    resize?.disconnect();
    if(gesture)end(true);
    completeInput();
    if(tab!==next)stop();
    tab=next;
    const nav='<nav class="module-tabs" aria-label="'+T('課堂活動','Activities')+'">'+[0,1,2,3,4,6,5].map(i=>button('tab'+i,T(...L.tabs[i]),tab===i)).join('')+'</nav>';
    lab.innerHTML=ChapterFive.render(1,lang,nav+(tab===5?
      '<section class="lab-panel lab-practice" id="answer-tools"></section>':board()),'data-action');
    const active=lab.querySelector('.module-tabs [aria-pressed=true]');
    const strip=active.parentElement;
    strip.scrollLeft=Math.max(0,active.offsetLeft-strip.offsetLeft-32);
    if(tab===5){
      views=null;
      ChapterAssessmentUI.mount(lab.querySelector('#answer-tools'),2,lang);
      return;
    }
    if(!lessons.has(tab)){
      const current=L.start(tab);
      if(tab===4){
        // Count the prism the teacher has just built. If there is only a
        // polygon in the builder, introduce faces with a cuboid.
        const built=lessons.get(0)?.current.shape;
        if(built?.stage){
          const {kind,w,d,h,s,p}=built;
          Object.assign(current.shape,{kind,w,d,h,s,p:clone(p)});
        }else current.shape.kind='rectangle';
      }
      lessons.set(tab,{past:[],future:[],current,initial:clone(current)});
    }
    session=lessons.get(tab);data=session.current;
    views=lab.querySelector('#views');
    views.addEventListener('touchstart',e=>{if(e.target.closest('svg'))e.preventDefault();},{passive:false});
    lab.querySelector('#more52').open=!!session.more;
    lab.querySelector('#more52').ontoggle=e=>{if(e.currentTarget.isConnected)session.more=e.currentTarget.open;};
    resize=new ResizeObserver(()=>{if(views?.isConnected)paint();});
    resize.observe(views);resize.observe(views.querySelector('#main-view'));
    refresh();
  }
  function refresh(){
    const focus=document.activeElement;
    const focusKey=focus?.dataset.action?'[data-action="'+focus.dataset.action+'"]':
      focus?.dataset.key?'[data-key="'+focus.dataset.key+'"]':null;
    const c=context(),{core,more,hint}=L.controls(c,T,!!ticking);
    lab.querySelector('#more52 summary').textContent=tab===6?T('換底形及尺寸 · cm','Base and dimensions · cm'):T('尺寸設定 · cm','Dimensions · cm');
    lab.querySelector('.studio52 h2').textContent=c.s.triCase?
      T('量三角形的高和量兩底之間的距離，尺的兩端分別放在哪裏？','Where would you put the ruler for the triangle’s altitude? And for the distance between the bases?'):c.axial?
      T('同一個三角柱，換個方向切，截面一定全等嗎？','Will cuts in two directions through the same triangular prism always match?'):
      T(...L.prompts[tab]);
    lab.querySelector('#core52').innerHTML=core;
    lab.querySelector('#more52 div').innerHTML=more;
    lab.querySelector('#hint52').textContent=hint;
    lab.querySelector('#history52').innerHTML=button('undo',T('復原','Undo'),null,!session.past.length)+
      button('redo',T('重做','Redo'),null,!session.future.length)+shellButton('reset','重設','Reset');
    lab.querySelector('#camera52').innerHTML=
      [['iso','等軸測','Iso'],['front','正面','Front'],['side','側面','Side'],['top','頂面','Top']].map(args=>shellButton(...args)).join('')+
      button('pan',T('移圖','Pan'),!!c.u.pan)+
      '<button data-action="out" aria-label="'+T('縮小','Zoom out')+'">−</button><button data-action="in" aria-label="'+T('放大','Zoom in')+'">＋</button>';
    views.classList.toggle('pan52',!!c.u.pan);
    paint();
    if(focusKey&&!focus.isConnected)lab.querySelector(focusKey)?.focus({preventScroll:true});
  }
  function paint(){
    if(!views)return;
    const c=context();
    picture=I.draw(c,T,gesture,views);
    const output=lab.querySelector('#read52');
    const warning=gesture?.bad?.length?T('這一步會令底面重疊或失效，已保留上個位置。','That would invalidate the base. Last valid position kept.'):picture.warning;
    const message=[L.feedback(c,T),warning].filter(Boolean).join(' · ');
    if(output.innerHTML!==message)output.innerHTML=message;
    for(const input of lab.querySelectorAll('.measure52 input, .stage52')){
      const value=c.s[input.dataset.key||input.dataset.bind];
      if(input!==formStart?.el&&+input.value!==value)input.value=value;
    }
  }
  function apply(fn){
    stop();completeInput();
    const before=clone(data);fn();save(before);refresh();
  }
  function changeBase(kind){
    const {shape:s,ui:u,reveal:r}=data, n=L.ring(s).length;
    s.kind=kind;s.p=null;s.triCase=false;u.triEdge=0;r.altitude=false;
    const count=L.ring(s).length;
    if(n!==count){u.marked={face:[],edge:[],vertex:[]};u.ids=L.assignIDs(count);}
    u.pair=u.facet=0;
    if(tab===2){u.selected=[];u.again=null;u.checked=false;r.height=false;}
  }
  function chooseSolid(kind){
    const s=data.shape;
    if(['axial','equalEnds'].includes(s.solid)&&s.saved){
      const saved=s.saved;delete s.saved;Object.assign(s,saved);
    }
    if(['axial','equalEnds'].includes(kind)){
      s.saved={kind:s.kind,w:s.w,d:s.d,s:s.s};
      if(kind==='axial'){changeBase('triangle');s.s=0;}
      else{changeBase('rectangle');s.w=6;s.d=2;}
    }
    s.solid=kind;
    data.reveal.path=false;
  }
  function stage(v){
    data.shape.stage=v;data.shape.pull=v?100:0;
    if(!v)data.reveal.correspondence=false;
  }
  function adjust(key,value){
    const s=data.shape;
    if(key==='stage'){stage(value);return;}
    s[key]=value;
    if(key==='t')data.reveal.cut=true;
    if(key==='pull'){
      s.stage=value===0?0:s.stage||3;
      if(!value)data.reveal.correspondence=false;
    }
  }
  function completeInput(){
    if(!formStart)return;
    const old=formStart;formStart=null;
    const input=old.el;
    if(input.value===''||!input.validity.valid)input.value=data.shape[input.dataset.key||input.dataset.bind];
    save(old.before);
  }
  lab.addEventListener('input',e=>{
    const el=e.target,key=el.dataset.key||el.dataset.bind;
    if(!key||tab===5)return;
    if(el.tagName==='SELECT'){
      apply(()=>{
        if(key==='kind'&&el.value!=='custom')changeBase(el.value);
        if(key==='feature')data.ui.feature=el.value;
        if(key==='solid')chooseSolid(el.value);
      });
      return;
    }
    stop();
    if(formStart?.el!==el){completeInput();formStart={el,before:clone(data)};}
    if(el.value!==''&&el.validity.valid){adjust(key,+el.value);paint();}
  });
  lab.addEventListener('change',e=>{
    if(e.target!==formStart?.el)return;
    const key=e.target.dataset.key||e.target.dataset.bind;
    completeInput();
    // A blur fires change before the user's next click. Keep its target alive.
    if(key==='stage'||key==='pull'&&e.target.type==='range')refresh();
    else{
      lab.querySelector('[data-action=undo]').disabled=!session.past.length;
      lab.querySelector('[data-action=redo]').disabled=!session.future.length;
      for(let n=0;n<4;n++)lab.querySelector('[data-action="stage-'+n+'"]')?.setAttribute('aria-pressed',n===data.shape.stage);
      paint();
    }
  });
  lab.addEventListener('focusout',e=>{if(e.target===formStart?.el)completeInput();});
  function toggle(items,i,limit=Infinity){
    const at=items.indexOf(i);
    if(at>=0)items.splice(at,1);
    else{if(items.length>=limit)items.shift();items.push(i);}
  }
  function pick(i){
    const {ui:u,reveal:r}=data;
    u.checked=false;r.height=false;toggle(u.selected,i,2);
  }
  function zoom(cam,factor){cam.zoom=clamp(cam.zoom*factor,.45,3.5);}
  function turn(){
    const c=data.ui.cam;
    c.yaw+=.65+Math.random()*.85;c.pitch=-.22-Math.random()*.84;
    c.roll+=Math.PI/2;c.panX=c.panY=0;
  }
  lab.addEventListener('click',e=>{
    const a=e.target.closest('button')?.dataset.action;
    if(!a)return;
    if(['zh','en','bi'].includes(a)){lang=a;ChapterFive.save(a);open(tab);return;}
    if(a.startsWith('tab')){open(+a.slice(3));return;}
    if(tab===5)return;
    if(a==='play'){if(ticking){stop();refresh();}else start();return;}
    if(a==='undo'||a==='redo'){stop();completeInput();history(a);return;}
    if(a.startsWith('display-')){
      const k=a.slice(8),r=data.reveal;
      if(k==='cut')stop();
      r[k]=!r[k];
      if(tab===3){
        if(k==='height')r.prismH=r.lateral=r.height;
        else r.height=!!(r.prismH&&r.lateral);
      }
      if(k==='correspondence'&&r[k]&&!data.shape.stage)stage(1);
      refresh();return;
    }
    apply(()=>{
      const {ui:u,shape:s,reveal:r}=data,cam=u.cam;
      if(a==='reset'){session.current=data=clone(session.initial);lab.querySelector('#more52').open=false;}
      if(a.startsWith('stage-'))stage(+a.slice(-1));
      if(a==='next-pair')u.pair=(u.pair+1)%L.ring(s).length;
      if(a.startsWith('tri-edge-'))u.triEdge=+a.slice(-1);
      if(a==='compare-alt'){
        if(s.triCase)session.current=data=session.savedShear?clone(session.savedShear):clone(session.initial);
        else{
          session.savedShear=clone(data);changeBase('triangle');
          Object.assign(s,{triCase:true,w:6,d:5,h:7,s:0});
          data.reveal={roles:true};u.cam=L.camera(-Math.PI/2);u.cam.pitch=.63;
        }
      }
      if(a==='next-side')u.facet=(u.facet+1)%L.ring(s).length;
      if(a==='straight')s.s=0;
      if(a==='restore-shape')changeBase(s.kind);
      if(a==='lay')cam.roll=Math.abs(cam.roll)>.01?0:-Math.PI/2;
      if(a==='bent')u.bent=!u.bent;
      if(a==='turn')turn();
      if(a==='challenge'){
        const list=['slot','house','hexagon','trapezium','fork','rectangle','triangle','irregular'];
        changeBase(list[(list.indexOf(s.kind)+1)%list.length]);
        u.ids=L.assignIDs(L.ring(s).length);s.h=[2,4,7][Math.floor(Math.random()*3)];s.s=0;turn();
      }
      if(a.startsWith('face-'))pick(+a.slice(5));
      if(a==='validate')u.checked=!u.checked;
      if(a==='blind'){u.again=u.selected;u.selected=[];u.checked=false;r.height=false;turn();}
      if(a==='clear-pick'){u.checked=false;u.again=null;u.selected=[];r.height=false;}
      if(a==='clear-marks')u.marked[u.feature]=[];
      if(a==='in'||a==='out')zoom(cam,a==='in'?1.18:1/1.18);
      if(a==='pan')u.pan=!u.pan;
      if(['iso','front','side','top'].includes(a)){
        u.cam=L.camera();u.pan=false;
        if(a!=='iso')Object.assign(u.cam,{yaw:a==='side'?Math.PI/2:0,pitch:a==='top'?-Math.PI/2:0});
      }
    });
  });
  function point(e,svg){
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return [p.x,p.y];
  }
  function distance(){return M.hypot(...fingers.values());}
  function startGesture(e,svg){
    if(e.button!==0&&e.button!==1)return;
    const item=picture.map?.get(svg);
    if(!item)return;
    svg.setPointerCapture(e.pointerId);
    const start=point(e,svg);
    fingers.set(e.pointerId,start);
    if(gesture){
      if(fingers.size===2){
        gesture.mode='pinch';gesture.pinch=distance();gesture.zoom=data.ui.cam.zoom;
        gesture.moved=true;gesture.lock=false;
      }
      return;
    }
    if(svg.id.endsWith('preview')&&tab===1){fingers.clear();return;}
    stop();completeInput();
    const handle=e.target.closest('[data-drag]')?.dataset;
    const mode=handle?.drag||(e.shiftKey||e.button===1||data.ui.pan?'pan':'turn');
    const mark=e.target.closest('[data-structure]')?.dataset.structure;
    const cell=e.target.closest('[data-face],[data-face-label]')?.dataset;
    const face=cell?.face??cell?.faceLabel;
    gesture={...item,triEdge:e.target.closest('[data-triangle-edge]')?.dataset.triangleEdge,before:clone(data),mode,svg,start,mark,face,moved:false,
      vertex:handle?.baseVertex==null?null:+handle.baseVertex,lock:!!handle};
    if(mode==='vertex'&&!item.plan){
      const pr=item.view.project,o=pr([0,0,0]),x=pr([1,0,0]),z=pr([0,0,1]);
      gesture.matrix=[x[0]-o[0],x[1]-o[1],z[0]-o[0],z[1]-o[1]];
    }
  }
  function moveVertex(g,dx,dy){
    let x,z;
    if(g.plan){x=dx/g.plan.scale;z=-dy/g.plan.scale;}
    else{
      const [a,b,c,d]=g.matrix,det=a*d-b*c;
      if(Math.abs(det)<.02*(a*a+b*b+c*c)){g.edgeOn=true;return;}
      x=(dx*d-dy*c)/det;z=(a*dy-b*dx)/det;
    }
    const p=clone(L.ring(g.before.shape));
    p[g.vertex]=p[g.vertex].map((v,j)=>clamp(Math.round((v+(j?z:x))*10)/10,-12,12));
    const check=M.validation(p);g.bad=check.edges;
    if(check.ok)data.shape.p=p;
  }
  function moveGesture(e){
    const g=gesture;if(!g||!fingers.has(e.pointerId))return;
    const p=point(e,g.svg);fingers.set(e.pointerId,p);
    const [dx,dy]=p.map((x,i)=>x-g.start[i]),c=data.ui.cam,c0=g.before.ui.cam;
    if(g.mode==='pinch'){
      if(fingers.size!==2||!g.pinch)return;
      c.zoom=clamp(g.zoom*distance()/g.pinch,.45,3.5);
    }else{
      if(!g.moved&&Math.hypot(dx,dy)<4)return;
      g.moved=true;
      if(g.mode==='turn'){c.yaw=c0.yaw+dx*.012;c.pitch=c0.pitch+dy*.012;}
      if(g.mode==='pan'){c.panX=c0.panX+dx;c.panY=c0.panY+dy;}
      if(g.mode==='vertex')moveVertex(g,dx,dy);
      if(g.axes?.[g.mode]){
        const [x,y]=g.axes[g.mode],k=g.mode,[min,max,step]=L.dimensions[k];
        const v=g.before.shape[k]+(dx*x+dy*y)/(x*x+y*y);
        adjust(k,clamp(Math.round(v/step)*step,min,max));
      }
    }
    paint();
  }
  function end(cancelled){
    const g=gesture;if(!g)return;
    fingers.clear();gesture=null;
    if(cancelled){session.current=data=g.before;refresh();return;}
    if(!g.moved){
      if(tab===2&&g.face!=null)pick(+g.face);
      if(tab===4&&g.mark!=null)toggle(data.ui.marked[data.ui.feature],+g.mark);
      if(tab===0&&g.vertex!=null){
        data.ui.pair=g.vertex;data.reveal.correspondence=true;
        if(!data.shape.stage)stage(1);
      }
      if(tab===3&&g.triEdge!=null){data.ui.triEdge=+g.triEdge;data.reveal.altitude=true;}
      if(tab===3&&+g.face>=2){data.ui.facet=+g.face-2;data.reveal.side=true;}
    }
    save(g.before);refresh();
  }
  lab.addEventListener('pointerdown',e=>{
    const svg=e.target.closest('#views svg');if(svg)startGesture(e,svg);
  });
  lab.addEventListener('pointermove',moveGesture);
  for(const event of ['pointercancel','pointerup','lostpointercapture']){
    lab.addEventListener(event,e=>{
      if(!fingers.delete(e.pointerId))return;
      if(!fingers.size||event!=='pointerup')end(event!=='pointerup');
    });
  }
  lab.addEventListener('keydown',e=>{
    if(!e.target.matches('#views svg'))return;
    const a=e.key;
    if(!['Home','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-'].includes(a))return;
    e.preventDefault();
    apply(()=>{
      const c=data.ui.cam;
      if(a==='Home')data.ui.cam=L.camera();
      if(a==='+'||a==='-')zoom(c,a==='+'?1.15:1/1.15);
      const d=(a==='ArrowLeft'||a==='ArrowUp'?-1:1);
      if(a.startsWith('Arrow')){
        const horizontal=['ArrowLeft','ArrowRight'].includes(a);
        if(data.ui.pan)c[horizontal?'panX':'panY']+=d*15;
        else c[horizontal?'yaw':'pitch']+=d*.13;
      }
    });
  });
  lab.addEventListener('wheel',e=>{
    if(!e.target.closest('#views svg'))return;
    e.preventDefault();apply(()=>zoom(data.ui.cam,e.deltaY>0?.92:1.08));
  },{passive:false});
  open(0);
})();
