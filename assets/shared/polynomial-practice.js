// Section-owned questions and reasoning, common input, first-try score and feedback lifecycle.
(function(host){
  'use strict';
  const A=host.Algebra,M=host.PolynomialOperations,Q=host.ChapterSixQuestions;
  const math=html=>'<span class="math">'+html+'</span>';
  const malformed=kind=>kind==='number'||kind==='format';
  // An answer can be equivalent and still contain two uncollected like terms.
  function uncollected(text){
    const src=text.trim().replace(/−/g,'-');
    if(src.length>180)return false;
    const parts=src.match(/[+-]?[^+-]+/g);
    if(!parts||parts.join('')!==src)return false;
    const all=parts.map(piece=>M.parseExpanded(piece));
    if(all.some(part=>part?.length!==1))return false;
    return new Set(all.flat().map(A.signature)).size<all.length;
  }
  function diagnose(q,response){
    if(q.mode==='choice')return {kind:response===q.answer?'correct':'like'};
    if(q.mode==='number'){
      if(!/^[+−-]?\d{1,8}$/.test(response.trim()))return {kind:'number'};
      return {kind:Q.grade(q,response)?'correct':'target',actual:q.intercept+q.slope*Number(response.trim().replace('−','-'))};
    }
    const got=M.parseExpanded(response);
    if(!got)return {kind:uncollected(response)?'uncollected':'format'};
    if(Q.grade(q,response))return {kind:'correct'};
    const column=(terms,key)=>terms.find(t=>M.like(t,key))?.n||0;
    const first=q.answer.concat(got).find(key=>column(got,key)!==column(q.answer,key));
    return {kind:'coefficient',key:first,actual:column(got,first),expected:column(q.answer,first)};
  }
  function create({levels,names,generate,statement,hints,feedback,extras}){
    function fresh(type){
      const q=generate(type);
      return {q,response:q.mode==='choice'?null:'',report:null,hint:false,attempted:false};
    }
    function initial(){return {...fresh(levels[0][0]),score:0,total:0};}
    function render({s,root,refresh,T,lang,connect}){
      const {q,response,report}=s,kind=q.type,level=levels.findIndex(row=>row.includes(kind));
      const button=(key,title,on=null,css='')=>'<button class="'+css+'" type="button" data-action="'+key+'" '+
        (on===null?'':'aria-pressed="'+on+'"')+'>'+title+'</button>';
      const levelsUI=LabShell.difficulty(lang,level,(i,title,on)=>button('level:'+i,title,on));
      const select='<label>'+T('題型','Type')+'<select data-type>'+levels[level].map(k=>
        '<option value="'+k+'" '+(kind===k?'selected':'')+'>'+T(...names[k])+'</option>').join('')+'</select></label>';
      const answer=q.mode==='choice'?button('answer:yes',T('是','Yes'),response===true)+button('answer:no',T('否','No'),response===false):
        '<label>'+T('答案','Answer')+'<input type="text" class="math" data-answer autocomplete="off" spellcheck="false" maxlength="180"></label>'+
        (q.mode==='expression'?button('power:2','²',null,'math')+button('power:3','³',null,'math'):'');
      const guide=q.mode==='expression'?'<div class="lab-caption">'+T('輸入已合併的式子。次方可用 x² 或 x^2。','Collect like terms. Use x² or x^2 for powers.')+'</div>':'';
      root.innerHTML='<div class="tools62 quiz62">'+levelsUI+select+button('next',T('換一題','New question'))+'</div>'+
        '<h2>'+T(...q.prompt)+'</h2><div class="question62 math">'+statement(q)+'</div>'+
        (q.mode==='number'?'<p>'+math('<i>x</i>')+' '+T('的係數','coefficient')+' '+math('= '+A.number(q.target))+'</p>':'')+
        (extras?extras.board(s,T):'')+
        '<div class="tools62 reply62">'+answer+'</div>'+guide+
        '<div class="tools62 grade62">'+button('hint',T('提示','Hint'),s.hint)+button('submit',T('提交','Submit'),null,'primary')+
        '<span class="tag">'+T('首次答對','First try')+' '+s.score+' / '+s.total+'</span></div>'+
        (s.hint?'<p class="lab-caption">'+T(...hints[kind])+'</p>':'')+
        '<div role="alert"></div>'+(report?'<div role="status" id="feedback" class="evidence62" data-verdict="'+report.kind+'">'+
          feedback(q,response,report,T)+'</div>':'');
      extras?.bind({root,s,T,refresh,connect});
      const field=root.querySelector('[data-answer]');
      if(field)field.value=response;
      const change=type=>Object.assign(s,fresh(type));
      function edit(){
        if(s.response!==field.value){
          s.response=field.value;s.report=null;
          root.querySelector('#feedback')?.remove();
        }
        root.querySelector('[role=alert]').textContent='';
      }
      if(field){
        field.oninput=edit;
        field.onkeydown=e=>{
          if(e.key==='Enter'&&!e.isComposing)root.querySelector('[data-action=submit]').click();
        };
        for(const [i,word] of [[2,T('平方','Squared')],[3,T('立方','Cubed')]]){
          root.querySelector('[data-action="power:'+i+'"]')?.setAttribute('aria-label',word);
        }
      }
      root.querySelector('[data-type]').onchange=e=>{change(e.target.value);refresh('[data-type]');};
      root.onclick=e=>{
        const key=e.target.closest('[data-action]')?.dataset.action;
        if(!key)return;
        const [cmd,arg]=key.split(':');
        if(cmd==='next')change(kind);
        else if(cmd==='level'){if(level===+arg)return;change(levels[+arg][0]);}
        else if(cmd==='hint')s.hint=!s.hint;
        else if(cmd==='power'){
          if(field.value.length<180)field.setRangeText(arg==='2'?'²':'³',field.selectionStart,field.selectionEnd,'end');
          edit();field.focus();return;
        }else if(cmd==='answer'){
          const answer=arg==='yes';
          if(answer===s.response)return;
          s.response=answer;s.report=null;
        }else if(cmd==='submit'){
          if(s.response===null||field&&!field.value.trim()){
            root.querySelector('[role=alert]').textContent=T('先選擇或輸入答案。','Choose or enter an answer.');
            field?.focus();return;
          }
          const result=s.report=diagnose(q,s.response);
          if(!s.attempted&&!malformed(result.kind)){
            s.total++;s.attempted=true;
            if(result.kind==='correct')s.score++;
          }
        }
        refresh('[data-action="'+key+'"]');
      };
    }
    return {initial,render};
  }
  host.PolynomialPractice={diagnose,create};
  if(typeof module!=='undefined'&&module.exports)module.exports=host.PolynomialPractice;
})(globalThis);
