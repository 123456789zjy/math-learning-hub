// Painting, opening and measuring are three views of one piece of paper.
(() => {
  'use strict';
  const C=ChapterFive, lab=document.getElementById('lab'), sessions=new Map();
  const tabs=[
    [0,'逐面上色','Paint faces'],[1,'剪開與摺合','Cut & fold'],[2,'側面帶','Side strip'],
    [6,'倒找尺寸','Find a length'],[3,'比較','Compare'],[4,'削料與費用','Cuts & cost'],
    [7,'找錯處','Test a claim'],[5,'練習','Practice']
  ];
  let lang=C.read(), tab=0, session, leave;
  const T=(zh,en)=>C.text(lang,zh,en);
  function history(){
    for(const [action,stack] of [['undo','past'],['redo','future']]){
      const button=lab.querySelector('[data-history="'+action+'"]');
      if(button)button.disabled=!session[stack].length;
    }
  }
  function show(){
    leave?.();leave=null;
    const nav='<nav class="module-tabs" aria-label="'+T('活動','Activities')+'">'+
      tabs.map(([k,z,e])=>'<button data-action="tab'+k+'" aria-pressed="'+(tab===k)+'">'+T(z,e)+'</button>').join('')+'</nav>';
    const practice=tab===5;
    const body=practice?'<section id="practice" class="lab-panel lab-practice"></section>':
      '<section class="lab-panel lab-workspace panel active studio54" data-tool="'+tab+'"></section>'+
      '<nav class="history54">'+[['undo','復原','Undo'],['redo','重做','Redo'],['reset','重設','Reset']].map(([k,z,e])=>
        '<button data-action="'+k+'" data-history="'+k+'">'+T(z,e)+'</button>').join('')+'</nav>';
    lab.innerHTML=C.render(3,lang,nav+body,'data-language');
    const active=lab.querySelector('.module-tabs [aria-pressed=true]');
    if(active.parentElement.scrollWidth>active.parentElement.clientWidth)
      active.parentElement.scrollLeft=active.offsetLeft-active.parentElement.offsetLeft-18;
    if(practice){
      const el=document.getElementById('practice');
      if(window.SurfacePractice)SurfacePractice.mount(el,lang);
      else ChapterAssessmentUI.mount(el,4,lang);
      return;
    }
    const root=lab.querySelector('.studio54');
    const key=tab<=2?0:tab;
    const unit=({0:window.SurfacePaper,3:window.SurfaceCompare,4:window.SurfaceCut,6:window.SurfaceInverse,7:window.SurfacePaper})[key];
    if(!unit)return;
    if(!sessions.has(key))sessions.set(key,{s:unit.initial(tab),past:[],future:[],unit});
    session=sessions.get(key);
    const local=session,activeNow=()=>root.isConnected;
    const save=()=>{
      if(!activeNow())return;
      local.past.push(structuredClone(local.s));
      if(local.past.length>72)local.past.shift();
      local.lastFuture=local.future;local.future=[];
      history();
    };
    function cancel(){
      if(!activeNow()||!local.past.length)return;
      local.s=local.past.pop();local.future=local.lastFuture||[];
      show();
    }
    const cleanup=unit.render({root,s:local.s,T,lang,tab,save,cancel,active:activeNow});
    if(typeof cleanup==='function')leave=cleanup;
    history();
  }
  lab.addEventListener('click',event=>{
    const key=event.target.closest('[data-history],.module-tabs button,[data-language]');
    if(!key)return;
    const {language,action,history:cmd}=key.dataset;
    if(language){lang=C.normalize(language);C.save(lang);}
    else if(cmd){
      if(cmd==='reset'){
        session.past.push(structuredClone(session.s));session.future=[];
        session.s=session.unit.initial(tab);
      }else{
        const undo=cmd==='undo',from=undo?session.past:session.future;
        if(!from.length)return;
        (undo?session.future:session.past).push(structuredClone(session.s));
        session.s=from.pop();
      }
    }else if(/^tab\d+$/.test(action))tab=+action.slice(3);
    else return;
    show();
    const selector=language?'[data-language="'+language+'"]':cmd?'[data-history="'+cmd+'"]':'.module-tabs [aria-pressed=true]';
    lab.querySelector(selector)?.focus({preventScroll:true});
  });
  show();
})();
