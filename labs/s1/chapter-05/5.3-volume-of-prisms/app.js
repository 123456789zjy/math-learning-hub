/* A classroom gesture changes either a measurement, the view, or a reveal.
   Store the whole gesture once so returning to a comparison takes one undo. */
(() => {
  'use strict';
  const G=VolumeGeometry,M=VolumeModel,C=ChapterFive;
  const $=selector=>document.querySelector(selector),lab=$('#lab');
  const names={a:['堆層','Layers'],b:['比較兩柱','Compare prisms'],c:['底形與兩種高','Bases & heights'],d:['轉移與倒模','Transfer & casting'],p:['練習','Practice']};
  const ids={a:['stack'],b:['reference','compare'],c:['triangle'],d:['source-tank','target-tank']};
  const sessions=new Map(),pointers=new Map();
  let key='a',lang=C.read(),session,unit,gesture,animation,edit,observer,refreshing=false;
  const copy=structuredClone;
  const T=(z,e)=>C.text(lang,z,e);
  const f=n=>String(+Number(n).toFixed(3));
  const measure=n=>(Math.abs(+f(n)-n)<1e-8?'= ':'≈ ')+f(n);
  const btn=(id,label,pressed)=>'<button data-action="'+id+'"'+(pressed==null?'':' aria-pressed="'+pressed+'"')+'>'+label+'</button>';
  const group=html=>'<div class="band53">'+html+'</div>';
  const svg=(id,label,small=false)=>'<svg class="solid'+(small?' pair53':'')+'" id="'+id+'" tabindex="0" role="img" aria-label="'+label+'"></svg>';
  const field=(name,label,min,max,step=1,unit='cm')=>{
    const param=key+'.'+name;
    const common=' aria-label="'+label+(unit?' ('+unit+')':'')+'" data-param="'+param+'" min="'+min+'" max="'+max+'" step="'+step+'"';
    return '<div class="field53"><label for="'+key+'-'+name+'-number">'+label+(unit&&unit!=='cm'?' ('+unit+')':'')+'</label>'+
      '<input type="range"'+common+'><input type="number" id="'+key+'-'+name+'-number"'+common+'></div>';
  };
  const context=()=>({...session.state,T,f,measure,btn,group,field,svg,G,M,$,play,paint,lang,
    running:animation?.name,refresh:()=>{refreshing=true;}});
  const cameras=()=>ids[key].map(G.camera);
  const frame=()=>copy({state:session.state,views:cameras()});
  const restore=({state,views})=>{
    session.state=state;
    cameras().forEach((cam,i)=>Object.assign(cam,views[i]));
  };
  function history(){
    for(const [action,list] of [['undo','past'],['redo','future']]){
      const control=$('#tools53 [data-action="'+action+'"]');
      if(control)control.disabled=!session[list].length;
    }
  }
  function save(before){
    if(!before||JSON.stringify(before)===JSON.stringify(frame()))return;
    session.past.push(before);
    if(session.past.length>60)session.past.shift();
    session.future.length=0;
    history();
  }
  function renderPage(){
    observer?.disconnect();
    const nav='<nav class="module-tabs" aria-label="'+T('活動','Activities')+'">'+
      Object.entries(names).map(([id,label])=>'<button data-panel="'+id+'" aria-pressed="'+(key===id)+'">'+T(...label)+'</button>').join('')+'</nav>';
    const section=key==='p'?'<section id="practice" class="lab-panel lab-practice"></section>':
      '<section id="panel-'+key+'" class="panel active lab-panel studio53"></section>';
    lab.innerHTML=C.render(2,lang,nav+section,'data-language');
    const tab=$('[data-panel="'+key+'"]');
    tab.parentElement.scrollLeft=Math.max(0,tab.offsetLeft-tab.parentElement.offsetLeft-24);
    if(key==='p'){
      if(window.VolumePractice)VolumePractice.mount($('#practice'),lang);
      else ChapterAssessmentUI.mount($('#practice'),3,lang);
      return;
    }
    unit=VolumePanels[key];
    if(!sessions.has(key))sessions.set(key,{state:unit.init(),past:[],future:[],expanded:{},pan:false});
    session=sessions.get(key);
    renderPanel();
    observer=new ResizeObserver(()=>paint());
    observer.observe($('.studio53'));
  }
  function renderPanel(){
    refreshing=false;
    const {ask,figure,tools,below=''}=unit.view(context());
    const cam=group(btn('iso',T('等軸測','Iso'))+btn('front',T('正面','Front'))+btn('top',T('頂面','Top'))+
      btn('pan',T('移圖','Pan'),session.pan)+btn('out','−')+btn('in','＋')+btn('home',T('重設視角','Reset view')));
    $('.studio53').innerHTML='<h2>'+ask+'</h2><div id="figure53"><div class="visual">'+figure+'</div><nav class="camera53">'+cam+'</nav></div>'+
      '<aside id="tools53">'+tools+'<output id="input-error" role="alert"></output><div class="history53">'+
      group(btn('undo',T('復原','Undo'))+btn('redo',T('重做','Redo'))+btn('reset-'+key,T('重設','Reset')))+
      '<small>'+T('長度以 cm 計','Lengths in cm')+'</small></div></aside><div class="below53">'+below+'</div>';
    $('.studio53').querySelectorAll('details').forEach((el,i)=>{
      const id=el.id||el.querySelector('summary')?.dataset.key||i;
      el.open=session.expanded[id]??el.open;
      el.ontoggle=()=>{if(el.isConnected)session.expanded[id]=el.open;};
    });
    history();paint();
  }
  function paint(){
    if(key==='p')return;
    const ctx=context();
    document.querySelectorAll('.field53 input').forEach(input=>{
      const n=ctx.m[input.dataset.param.split('.')[1]];
      if(input!==edit?.el&&n!=null&&(!input.value||+input.value!==n))input.value=input.type==='number'?f(n):n;
    });
    unit.paint(ctx);
  }
  function stop(){
    if(!animation)return;
    cancelAnimationFrame(animation.id);
    const before=animation.before;animation=null;save(before);
  }
  function play(name){
    if(!name)return stop();
    const anim=animation={name,id:0,start:null};
    function loop(time){
      if(animation!==anim)return;
      anim.start??=time;
      const done=unit.tick(context(),name,time-anim.start);
      if(done){stop();renderPanel();}
      else{paint();anim.id=requestAnimationFrame(loop);}
    }
    anim.id=requestAnimationFrame(loop);
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function cameraChange(fn){
    const [cam,...others]=cameras();
    fn(cam);
    cam.zoom=clamp(cam.zoom,.5,2.5);
    others.forEach(c=>Object.assign(c,cam));
  }
  function cameraAction(id){
    if(id==='home')ids[key].forEach(G.resetView);
    else if(id==='pan')session.pan=!session.pan;
    else if(['front','iso','top'].includes(id))cameraChange(cam=>Object.assign(cam,
      id==='iso'?GeometryRenderer.isometric:{yaw:0,pitch:id==='top'?-Math.PI/2:0,zoom:1},
      {panX:0,panY:0,roll:0}));
    else if(id==='out'||id==='in')cameraChange(cam=>cam.zoom*=id==='out'?1/1.15:1.15);
    else return false;
    return true;
  }
  function finishEdit(){
    if(!edit)return;
    const {before,el}=edit;
    edit=null;
    if(el.dataset.param)el.value=f(session.state.m[el.dataset.param.split('.')[1]]);
    save(before);
  }
  function input(e){
    const el=e.target;
    if(key==='p'||!el.matches('[data-param],[data-key]'))return;
    if(el!==edit?.el){stop();finishEdit();edit={el,before:frame()};}
    const numeric=!!el.dataset.param;
    if(numeric&&(!el.value||!el.validity.valid)){
      $('#input-error').textContent=T('請在範圍內輸入','Use the range')+' '+el.min+' – '+el.max+(el.step==='any'?'':' · '+T('步幅','Step')+' '+el.step);
      return;
    }
    $('#input-error').textContent='';
    const k=numeric?el.dataset.param.split('.')[1]:el.dataset.key;
    const value=numeric?+el.value:el.type==='checkbox'?el.checked:el.value;
    const tick=key==='b'&&k==='h'&&el.type==='range';
    unit.change(context(),k,tick?Math.max(.3,Math.round(value*2)/2):value);
    if(refreshing){finishEdit();renderPanel();}else paint();
  }
  lab.addEventListener('input',input);
  lab.addEventListener('change',e=>{
    if(key==='p'||!e.target.matches('[data-param],[data-key]'))return;
    if(e.target!==edit?.el)input(e);
    finishEdit();paint();
  });
  lab.addEventListener('focusout',e=>{if(edit?.el===e.target)finishEdit();});
  lab.addEventListener('click',e=>{
    const control=e.target.closest('[data-panel],[data-language],[data-action]');
    if(!control)return;
    finishEdit();
    const {panel,language,action}=control.dataset;
    if(panel||language){
      if(gesture)end(true);
      if(panel&&panel!==key){stop();key=panel;}
      if(language){lang=C.normalize(language);C.save(lang);}
      renderPage();return;
    }
    if(key==='p'||!action)return;
    const running=animation?.name;
    stop();
    const before=frame();
    if(action==='undo'||action==='redo'){
      const undo=action==='undo',stack=undo?session.past:session.future;
      if(stack.length){(undo?session.future:session.past).push(before);restore(stack.pop());}
    }else{
      if(action==='reset-'+key){
        session.state=unit.init();session.expanded={};session.pan=false;ids[key].forEach(G.resetView);
      }else if(!cameraAction(action))unit.action({...context(),running},action);
      if(animation)animation.before=before;else save(before);
    }
    renderPanel();
  });
  const point=e=>[e.clientX,e.clientY];
  const local=(e,rect)=>[e.clientX-rect.left,e.clientY-rect.top];
  function end(cancel){
    if(!gesture)return;
    const g=gesture;gesture=null;pointers.clear();
    document.querySelectorAll('.solid').forEach(svg=>delete svg.lockedScale);
    if(cancel)restore(g.before);else save(g.before);
    if(refreshing||cancel)renderPanel();else paint();
  }
  lab.addEventListener('pointerdown',e=>{
    if(key==='p'||e.button!==0)return;
    const svg=e.target.closest('svg'),handle=e.target.closest('[data-drag]');
    if(!svg||(!handle&&!svg.matches('.solid'))||e.target.closest('[data-action]'))return;
    if(gesture&&svg!==gesture.svg)return;
    finishEdit();stop();e.preventDefault();
    pointers.set(e.pointerId,point(e));
    svg.setPointerCapture(e.pointerId);
    if(gesture){
      if(gesture.move){restore(copy(gesture.before));gesture.move=null;paint();}
      gesture.pinch=distance();return;
    }
    const rect=svg.getBoundingClientRect();
    gesture={svg,before:frame(),rect};
    if(handle){
      document.querySelectorAll('.solid').forEach(v=>v.lockedScale=v.lastScale);
      const start=local(e,rect);
      gesture.move=unit.drag(context(),handle.dataset.drag,start,e)||(()=>{});
      gesture.move(start);paint();
    }
  });
  const distance=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));};
  lab.addEventListener('pointermove',e=>{
    if(!gesture||!pointers.has(e.pointerId))return;
    const [x,y]=pointers.get(e.pointerId);
    pointers.set(e.pointerId,point(e));
    if(pointers.size===2){
      const d=distance();
      cameraChange(cam=>cam.zoom*=d/gesture.pinch);gesture.pinch=d;
    }else if(gesture.move)gesture.move(local(e,gesture.rect));
    else cameraChange(cam=>{
      const dx=e.clientX-x,dy=e.clientY-y;
      if(session.pan||e.shiftKey){cam.panX+=dx;cam.panY+=dy;}
      else{cam.yaw+=dx*.011;cam.pitch+=dy*.011;}
    });
    paint();
  });
  lab.addEventListener('pointerup',e=>{if(pointers.delete(e.pointerId)&&!pointers.size)end(false);});
  lab.addEventListener('pointercancel',()=>end(true));
  lab.addEventListener('lostpointercapture',e=>{if(pointers.has(e.pointerId))end(true);});
  lab.addEventListener('wheel',e=>{
    if(key==='p'||!e.target.closest('.solid'))return;
    e.preventDefault();const before=frame();
    cameraAction(e.deltaY>0?'out':'in');save(before);paint();
  },{passive:false});
  lab.addEventListener('keydown',e=>{
    if(key==='p'||!e.target.matches('.solid')||!['Home','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-'].includes(e.key))return;
    e.preventDefault();
    const before=frame(),shortcut={Home:'home','+':'in','-':'out'}[e.key];
    if(shortcut)cameraAction(shortcut);
    else cameraChange(cam=>{
      const x=(e.key==='ArrowRight')-(e.key==='ArrowLeft'),y=(e.key==='ArrowDown')-(e.key==='ArrowUp');
      if(session.pan||e.shiftKey){cam.panX+=x*12;cam.panY+=y*12;}
      else{cam.yaw+=x*.12;cam.pitch+=y*.12;}
    });
    save(before);paint();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&animation){stop();renderPanel();}});
  window.addEventListener('pagehide',()=>{end(true);stop();});
  renderPage();
})();
