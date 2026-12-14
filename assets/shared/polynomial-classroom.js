// Each board keeps its own experiment. Language and projection are views of it.
'use strict';
window.PolynomialClassroom=function({entry,units,titles}){
  const hub=document.getElementById('lab'), shell=LabShell;
  const section=Number(hub.dataset.section);
  const records=new Map();
  let scene=entry,lang=shell.read(),dispose;
  const T=(zh,en)=>shell.text(lang,zh,en);
  const action=id=>'[data-action="'+id+'"]';
  function get(){
    if(!records.has(scene))records.set(scene,{s:units[scene].initial(scene,0),index:0,undo:[],redo:[]});
    return records.get(scene);
  }
  function capture(record,whole){
    return {index:record.index,whole,s:structuredClone(record.s)};
  }
  function push(record,whole=false){
    if(record.undo.length>=80)record.undo.shift();
    record.undo.push(capture(record,whole));
    record.redo.length=0;
  }
  function tools(record){
    const button=(key,zh,en)=>'<button type="button" data-action="'+key+'" '+
      (record[key]?.length===0?'disabled':'')+'>'+T(zh,en)+'</button>';
    return '<nav class="tools6'+section+' history62" aria-label="'+T('示範工具','Demonstration tools')+'">'+
      button('undo','復原','Undo')+button('redo','重做','Redo')+
      button('reset','重設','Reset')+button('example','換示例','New example')+'</nav>';
  }
  function command(key){
    const r=get();
    if(key==='example'||key==='reset'){
      push(r,true);
      if(Number.isInteger(r.s.sample))r.index=r.s.sample;
      if(key==='example')r.index++;
      r.s=units[scene].initial(scene,r.index);
    }else{
      const step=r[key].pop();
      if(!step)return;
      r[key==='undo'?'redo':'undo'].push(capture(r,step.whole));
      if(!step.whole)step.s.view=r.s.view;
      r.index=step.index;r.s=step.s;r.s.pick=null;r.s.error=null;
    }
  }
  function connectDrag(root,hooks){
    const cancel=AlgebraDrag.connect(root,hooks);
    let suppress=false;
    // Escape belongs to the active gesture before the projection toolbar.
    function escape(e){
      if(e.key!=='Escape'||!root.querySelector('.drag-source'))return;
      suppress=true;cancel();e.preventDefault();e.stopPropagation();
    }
    document.addEventListener('keydown',escape,true);
    root.addEventListener('pointerdown',()=>{suppress=false;});
    root.addEventListener('click',e=>{
      if(suppress&&e.detail){suppress=false;e.preventDefault();e.stopImmediatePropagation();}
    },true);
    return ()=>{cancel();document.removeEventListener('keydown',escape,true);};
  }
  function render(focus){
    dispose?.();
    const r=get(),practice=scene==='practice';
    const old=hub.querySelector('.polynomial-board[data-scene="'+scene+'"]');
    const button=(key,title,on)=>'<button type="button" data-action="'+key+'" aria-pressed="'+on+'">'+title+'</button>';
    function history(){
      if(practice)return;
      for(const key of ['undo','redo'])hub.querySelector('.history62 '+action(key)).disabled=!r[key].length;
    }
    if(old&&old.dataset.lang===lang){
      old.replaceWith(old.cloneNode(false));history();
    }else{
      const tabs=Object.keys(titles).map(k=>button(k==='practice'?'mode:practice':'scene:'+k,T(...titles[k]),scene===k));
      const body='<nav class="module-tabs" aria-label="'+T('活動','Activities')+'">'+tabs.join('')+'</nav>'+
        '<section class="lab-panel panel bench6'+section+' polynomial-board '+(practice?'lab-practice':'lab-workspace')+
        '" data-lang="'+lang+'" data-scene="'+scene+'"></section>'+(practice?'':tools(r));
      hub.innerHTML=shell.shell({chapter:shell.chapterSix,index:section-1,lang,body,
        languageButton:(k,title,on)=>button('language:'+k,title,on)});
      const active=hub.querySelector('.module-tabs [aria-pressed=true]'),nav=active.parentElement;
      if(nav.scrollWidth>nav.clientWidth)nav.scrollLeft+=active.getBoundingClientRect().left-nav.getBoundingClientRect().left-10;
    }
    const root=hub.querySelector('.polynomial-board'),cleanup=[];
    const refresh=selector=>{if(root.isConnected)render(selector);};
    const save=(kind)=>{if(!practice&&root.isConnected){push(r,kind==='scene');history();}};
    const connect=hooks=>cleanup.push(connectDrag(root,hooks));
    const detach=units[scene].render({root,scene,s:r.s,T,lang,save,refresh,connect});
    if(typeof detach==='function')cleanup.push(detach);
    dispose=()=>cleanup.forEach(fn=>fn());
    if(focus)hub.querySelector(focus)?.focus({preventScroll:true});
  }
  hub.addEventListener('click',e=>{
    const button=e.target.closest(':is(.languages,.module-tabs,.history62) [data-action]');
    if(!button)return;
    const id=button.dataset.action,[cmd,k]=id.split(':');
    if(cmd==='language'){lang=shell.normalize(k);shell.save(lang);}
    else if(cmd==='scene')scene=k;
    else if(id==='mode:practice')scene='practice';
    else command(cmd);
    render(action(id));
  });
  render();
};
