// One local attempt per question. The submitted sheet is immutable. Corrections
// and later attempts have distinct identities, including across language changes.
(function(root){
  'use strict';
  const {scheme,awarded,isCountOnly,totals}=root.ReviewMarking;
  const esc=root.MathRenderer.escape;
  const math=value=>esc(value).replace(/(b²)\/(4a³)|(\d+)\/(\d+)/g,(_,a,b,c,d)=>
    '<span class="revision-fraction"><span>'+(a||c)+'</span><span>'+(b||d)+'</span></span>');
  const isScored=a=>Number.isInteger(a.score);
  function create({item,form,lang,progress,state,images,refresh,persist}){
    const T=(zh,en)=>root.LabShell.text(lang,zh,en);
    const value=x=>Array.isArray(x)?T(...x):x;
    const mc=item.questionType==='MC',note=item.sourceType==='notes';
    const countOnly=isCountOnly(item);
    const marking=scheme(item),max=marking.max;
    const verdict=attempt=>attempt.score===max?T('答對','Correct'):T('答錯','Incorrect');
    const key='mlh.practice.v1.'+form+'.'+item.sourceType+'.'+item.id;
    const cache=state.attempts;
    let error=false;
    if(!cache.has(key)){
      let saved;
      try{saved=JSON.parse(localStorage.getItem(key));}catch{error=true;}
      cache.set(key,Array.isArray(saved)&&saved.length?saved:[{response:progress.response||''}]);
    }
    const attempts=cache.get(key),latest=attempts.length-1;
    const index=state.previous.get(key)??latest;
    const current=attempts[index],archive=index!==latest;
    const frozen=current.submitted||archive;
    const teacher=state.teacher;
    const shown=teacher?state.teacherReveals.has(item.id):frozen;
    const button=(act,label,extra='')=>'<button type="button" data-practice="'+act+'" '+extra+'>'+esc(label)+'</button>';
    const schemeLabel=countOnly?T('原卷答案','Answer key'):note?T('參考解法及建議配分','Suggested solution and marks'):T('原卷評分準則','Marking scheme');
    let ink,host;
    function solution(){
      const copy=value(item.solution);
      const steps=marking.rows.map(r=>value(r.text)).join('\n');
      const includeCopy=copy&&copy!==steps;
      const label=note?T('練習用分數，非校方配分。','Practice marks, not an official allocation.'):'';
      return '<section class="revision-scheme review-solution'+(mc?' revision-key':'')+'"><h3>'+schemeLabel+'</h3>'+
        (mc?'<p>'+T('正確選項','Correct option')+' <strong>'+esc(item.answer)+'</strong></p>':'')+
        images(item.solutionImages,'solution')+
        (includeCopy?'<p class="revision-math">'+math(copy)+'</p>':'')+
        (label?'<small>'+label+'</small>':'')+
        (marking.rows.length?'<p class="revision-legend">'+T('M 方法　A 準確　B 獨立得分','M Method · A Accuracy · B Independent mark')+'</p>':'')+
        marking.rows.map((r,i)=>'<label class="revision-point">'+(!teacher?'<input type="checkbox" data-point="'+i+'" '+
          (current.manual===undefined&&current.ticks?.includes(i)?'checked ':'')+(archive?'disabled':'')+'>':'')+
          '<b>'+esc(r.code)+'</b><span class="revision-math">'+math(value(r.text))+'</span></label>').join('')+
        (item.misconception?'<details><summary>'+T('常見錯誤','Common mistake')+'</summary>'+math(value(item.misconception))+'</details>':'')+
        '</section>';
    }
    function score(){
      if(countOnly)return '<div class="revision-row"><strong class="revision-saved" role="status">'+verdict(current)+'</strong></div>';
      if(!max)return '';
      const field=current.manual??awarded(marking,current)??'';
      const record=current.dirty?'<strong class="revision-saved" role="status">'+T('尚未儲存分數','Score not saved')+'</strong>':
        isScored(current)?'<strong class="revision-saved" role="status">'+T('已記分','Saved')+' '+current.score+' / '+max+'</strong>':'';
      if(archive||mc)return '<div class="revision-row">'+record+'</div>';
      const points=marking.rows.length?'':'<p class="revision-legend">'+T('對照原卷，按每一步所得的分數選總分。','Check each step against the scheme and select your total.')+'</p>'+
        '<div class="revision-mark-buttons">'+Array.from({length:max+1},(_,n)=>
          button('points-'+n,n,'aria-pressed="'+(String(n)===String(field))+'"')).join('')+'</div>';
      return points+'<div class="revision-score">'+
        '<label>'+T('我的得分','My score')+'<input type="number" data-score min="0" max="'+max+'" step="1" inputmode="numeric" value="'+esc(field)+'"> / '+max+'</label>'+
        button('save',T('儲存分數','Save score'),'class="primary"')+record+'</div>';
    }
    function controls(){
      const history=latest?'<select data-attempt aria-label="'+T('作答紀錄','Attempts')+'">'+attempts.map((a,i)=>
        '<option value="'+i+'" '+(i===index?'selected':'')+'>'+T('第 '+(i+1)+' 次','Attempt '+(i+1))+
        (isScored(a)?' · '+(countOnly?verdict(a):a.score+'/'+max):'')+'</option>').join('')+'</select>':'';
      const answer=mc?'<div class="revision-choices" role="group" aria-label="'+T('答案','Answer')+'">'+
        ['A','B','C','D'].map(x=>button(x,x,'aria-pressed="'+(current.response===x)+'" '+(frozen?'disabled':'')+
          (shown&&x===item.answer?' class="correct"':''))).join('')+'</div>':
        '<label class="revision-response">'+(frozen?T('已交原稿','Submitted answer'):T('手寫或輸入答案','Write or type your answer'))+
        '<textarea data-written rows="2" maxlength="5000" '+(frozen?'readonly':'')+'>'+esc(current.response||'')+'</textarea></label>';
      const action=archive?button('latest',T('回到最新作答','Latest attempt')):frozen?
        ((isScored(current)&&!current.dirty)||!max?button('retry',T('再做一次','Retry')):''):
        button('finish',T('完成作答','Finish working'),'class="primary"');
      return '<div class="revision-row">'+history+(mc?answer:'')+action+'</div>'+(!mc?answer:'');
    }
    function render(header){
      const photos=images(item.images,'question');
      const transcript=item.question&&value(item.question)!==value(item.topic)?
        '<details class="revision-text"><summary>'+T('題目文字','Question text')+'</summary><p>'+esc(value(item.question))+'</p></details>':'';
      if(teacher)return header+photos+(shown?solution():'');
      return '<div class="revision-split'+(state.stacked?' stacked':'')+'"><div class="revision-left">'+header+photos+transcript+
        controls()+'<p role="alert" data-practice-warning></p>'+
        (shown?solution()+score():'')+'</div><div class="revision-sheet"><div data-ink-host></div>'+
        '<small>'+T('筆跡與作答紀錄只儲存在此瀏覽器。','Work and results stay in this browser.')+'</small></div></div>';
    }
    function warn(msg){
      if(error&&!msg)return;
      const el=host?.querySelector('[data-practice-warning]');
      if(el){el.textContent=msg;if(msg)el.scrollIntoView({block:'nearest'});}
    }
    function storageError(){
      error=true;
      warn(T('未能在本機儲存，請先保留畫面。','Local save failed. Keep a copy before leaving.'));
    }
    function save(){
      try{localStorage.setItem(key,JSON.stringify(attempts));return true;}catch{storageError();return false;}
    }
    function commit(){
      const {score,response}=current,graded=isScored(current);
      const status={...progress,response,submitted:true,done:graded||!max,score,max,
        result:graded?score===max:null,incorrect:Boolean(progress.incorrect||graded&&score<max)};
      if(countOnly)status.gradingUnit='correct-item';
      if(!save()||!persist(status)){storageError();return;}
      refresh();
    }
    function action(act){
      if(act==='latest'){state.previous.delete(key);refresh();return;}
      if(archive)return;
      if(act==='retry'&&frozen&&!current.dirty&&(isScored(current)||!max)){
        attempts.push({response:''});state.previous.delete(key);
        if(save()&&persist({saved:progress.saved,incorrect:progress.incorrect,done:false}))refresh();
        else storageError();
        return;
      }
      if(frozen&&act.startsWith('points-')){
        const field=host.querySelector('[data-score]');
        field.value=act.slice(7);
        field.dispatchEvent(new Event('input',{bubbles:true}));
        return;
      }
      if(!frozen&&/^[A-D]$/.test(act)){
        current.response=act;
        host.querySelectorAll('.revision-choices button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.practice===act)));
        warn('');save();return;
      }
      if(act==='finish'&&!frozen){
        if(!current.response?.trim()&&(mc||!ink?.hasInk())){
          warn(mc?T('請先選答案。','Choose an answer first.'):T('請先手寫或輸入答案。','Write or type an answer first.'));return;
        }
        if(mc){
          const correct=root.TopicalBank.grade(item,current.response);
          if(correct===null){warn(T('答案尚待核實。','Answer key unavailable.'));return;}
          current.score=correct?max:0;
        }
        current.submitted=true;
        commit();
      }else if(act==='save'&&frozen&&!mc){
        const points=awarded(marking,current);
        if(points===null){warn(T('請輸入 0 至 '+max+' 的整數。','Enter a whole number from 0 to '+max+'.'));return;}
        current.score=points;delete current.dirty;
        commit();
      }
    }
    function mount(node){
      if(teacher)return;
      host=node;
      ink=root.ReviewInk.mount(node.querySelector('[data-ink-host]'),{
        id:key+'.'+index,lang:lang==='bi'?'both':lang,mode:frozen?'marking':'work',onError:storageError,
        onChange:hasInk=>{if(hasInk&&!frozen&&!error)warn('');}
      });
      if(error)storageError();
      node.onclick=e=>{
        const target=e.target.closest('[data-practice]');
        if(target)action(target.dataset.practice);
      };
      node.onchange=e=>{
        if(e.target.matches('[data-attempt]')){
          state.previous.set(key,Number(e.target.value));refresh();
        }
      };
      node.oninput=e=>{
        const el=e.target;
        if(archive)return;
        if(el.matches('[data-written]')&&!frozen){current.response=el.value;warn('');save();return;}
        if(!frozen||mc)return;
        if(el.matches('[data-point]')){
          delete current.manual;
          current.ticks=Array.from(node.querySelectorAll('[data-point]:checked'),box=>Number(box.dataset.point));
          node.querySelector('[data-score]').value=awarded(marking,current);
        }else if(el.matches('[data-score]')){
          current.manual=el.value;
          node.querySelectorAll('[data-point]').forEach(box=>box.checked=false);
          node.querySelectorAll('.revision-mark-buttons button').forEach(b=>b.setAttribute('aria-pressed',String(b.textContent===el.value)));
        }else return;
        current.dirty=true;
        const retry=node.querySelector('[data-practice=retry]');
        if(retry)retry.hidden=true;
        const badge=node.querySelector('.revision-saved');
        if(badge)badge.textContent=T('尚未儲存分數','Score not saved');
        warn('');save();
      };
    }
    return {render,mount,destroy:()=>ink?.destroy()};
  }
  root.ReviewPractice={create,totals};
})(globalThis);
