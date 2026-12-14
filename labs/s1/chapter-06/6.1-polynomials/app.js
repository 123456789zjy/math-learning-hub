// Each demonstration owns its model. The practice record is never part of a
// demonstration snapshot, even when the class starts from an exercise.
(() => {
  'use strict';
  const page=document.getElementById('lab'),shell=LabShell;
  const names=[['建構單項式','Build'],['分類','Classify'],['拆解各項','Terms'],['排列各項','Order'],['代入求值','Substitute'],['獨立練習','Practice']];
  const keys=['mono','class','terms','order','eval'];
  const units=[window.FactorBench,window.FactorBench,window.TermBench,window.TermBench,window.ValueBench,window.PolyPractice];
  const sessions=[];
  let tab=0,lang=shell.read(),dispose;
  const T=(z,e)=>shell.text(lang,z,e);
  const button=(action,label,on)=>'<button type="button" data-action="'+action+'" aria-pressed="'+on+'">'+label+'</button>';
  const history=(k,title,off=false)=>'<button data-history61="'+k+'" data-action="'+k+'-'+keys[tab]+'"'+(off?' disabled':'')+'>'+title+'</button>';
  function context(id){
    if(id!==2&&id!==3)return {};
    const mono=structuredClone(load(0).s.mono);
    return id===2?{mono}:{mono,terms:structuredClone(load(2).s.terms)};
  }
  function load(id){
    const ctx=context(id);
    // Permuting the same card IDs in Terms does not erase a trial order.
    const origin=id===3?JSON.stringify(ctx.terms.map(t=>[t.id,t.n,t.d,t.x,t.y]).sort()):'';
    if(!sessions[id]||sessions[id].origin!==origin){
      sessions[id]={origin,s:units[id].initial(id,ctx),undo:[],redo:[]};
    }
    return sessions[id];
  }
  // Undo a mathematical change without replaying an earlier answer. Reset and
  // switching to a fresh example deliberately restore the entire scene.
  const overlays=[
    ['focus','unpack','degree','before'], ['options','reveal'],
    ['details','factors','highest'], ['keys','reference','test'], ['edit','pinned']
  ];
  function restore(id,current,{snapshot,kind}){
    if(kind!=='scene'){
      for(const key of overlays[id])snapshot[key]=current[key];
      if(id===1)snapshot.guess=null;
      if(id===2){snapshot.guess=null;snapshot.notice='';}
      if(id===4){
        const flags={...current.reveal};
        if(kind==='x'||kind==='y')flags[kind]=snapshot.reveal[kind];
        snapshot.reveal=flags;
      }
    }
    if(id===3)snapshot.pick=null;
    return snapshot;
  }
  function show(focus){
    dispose?.();dispose=null;
    const view=load(tab),practice=tab===5,unit=units[tab];
    const tabs='<nav class="module-tabs" aria-label="'+T('活動','Activities')+'">'+
      names.map((n,i)=>button('tab:'+i,T(...n),tab===i)).join('')+'</nav>';
    const body=tabs+'<section class="lab-panel panel bench61 '+(practice?'lab-practice':'lab-workspace')+'" data-bench="'+tab+'"></section>'+
      (practice?'':'<nav class="history61" aria-label="'+T('本活動','This activity')+'">'+
        history('undo',T('復原','Undo'),!view.undo.length)+history('redo',T('重做','Redo'),!view.redo.length)+
        history('reset',T('重設','Reset'))+'</nav>');
    const old=page.querySelector('[data-bench="'+tab+'"]');
    if(old&&old.dataset.lang===lang){
      // Keep the pinned teacher copy and the scroll position of both nav bars.
      const next=document.createElement('section');
      next.className=old.className;next.dataset.bench=tab;old.replaceWith(next);
      page.querySelectorAll('[data-history61]').forEach(button=>{
        const stack=view[button.dataset.history61];
        if(stack)button.disabled=!stack.length;
      });
    }else page.innerHTML=shell.shell({chapter:shell.chapterSix,index:0,lang,body,
      languageButton:(k,title,on)=>button('language:'+k,title,on)});
    const root=page.querySelector('.bench61');root.dataset.lang=lang;
    const save=(kind='model')=>{
      if(!root.isConnected||practice)return;
      if(view.undo.length>=80)view.undo.shift();
      view.undo.push({kind,snapshot:structuredClone(view.s)});view.redo.length=0;
      page.querySelector('[data-history61=undo]').disabled=false;
      page.querySelector('[data-history61=redo]').disabled=true;
    };
    const refresh=selector=>{if(root.isConnected)show(selector);};
    const clean=unit.render({root,tab,s:view.s,lang,T,save,refresh,...context(tab)});
    if(typeof clean==='function')dispose=clean;
    const active=page.querySelector('.module-tabs [aria-pressed=true]'),nav=active.parentElement;
    if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=active.getBoundingClientRect().left-nav.getBoundingClientRect().left-12;
    if(focus)page.querySelector(focus)?.focus({preventScroll:true});
  }
  page.addEventListener('click',event=>{
    const button=event.target.closest('.languages [data-action],.module-tabs [data-action],[data-history61]');
    if(!button)return;
    const [key,value]=button.dataset.action.split(':');
    if(key==='language'){lang=shell.normalize(value);shell.save(lang);}
    else if(key==='tab')tab=+value;
    else{
      const record=load(tab),cmd=button.dataset.history61;
      if(cmd==='reset'){
        record.undo.push({kind:'scene',snapshot:structuredClone(record.s)});record.redo.length=0;
        record.s=units[tab].initial(tab,context(tab));
      }else{
        if(!record[cmd].length)return;
        const step=record[cmd].pop();
        record[cmd==='undo'?'redo':'undo'].push({kind:step.kind,snapshot:structuredClone(record.s)});
        record.s=restore(tab,record.s,step);
      }
    }
    show('[data-action="'+button.dataset.action+'"]');
  });
  show();
})();
