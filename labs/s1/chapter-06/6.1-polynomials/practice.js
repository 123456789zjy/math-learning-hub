(() => {
  'use strict';
  const Q=PolynomialQuestions,A=Algebra;
  const labels={
    monomial:['單項式','Monomial'],polynomial:['多項式','Polynomial'],coefficient:['係數','Coefficient'],
    count:['項數','Term count'],monoDegree:['單項式次數','Term degree'],polyDegree:['多項式次數','Polynomial degree'],
    order:['升降冪','Ordering'],select:['最高次項','Highest terms'],substitute:['代入','Substitution'],
    construct:['按條件建構','Build'],mixedOrder:['指定變數','Order by variable'],
    mixedValue:['雙變數代入','Two variables'],diagnose:['找錯處','Find the error']
  };
  const ids=ts=>ts.map((_,i)=>i);
  const signed=txt=>'<span data-signed>'+txt+'</span>';
  const expression=(terms,values)=>A.expression(terms,values,signed);
  const math=txt=>'<div class="math">'+txt+'</div>';
  const exact=(ts,vs)=>A.number(...A.rationalValue(ts,vs));
  function ask(type){
    const q=Q.generate(type);
    const response=q.mode==='order'?ids(q.terms):q.mode==='select'?[]:null;
    return {q,response,draft:A.term(1,1,1),checked:false,hint:false,moving:null};
  }
  function initial(){return {...ask('monomial'),attempted:false,score:0,total:0};}
  function render({root,T,lang,s,refresh}){
    const {q,response,draft,checked,moving}=s;
    const types=Object.entries(Q.templates).filter(([,spec])=>spec[0]===q.level);
    const button=(action,text,active)=>'<button data-action="'+action+'"'+(active!=null?' aria-pressed="'+active+'"':'')+'>'+text+'</button>';
    const select=(key,label,value,options)=>'<label>'+label+'<select data-field="'+key+'">'+options.map(([k,l])=>
      '<option value="'+k+'"'+(String(k)===String(value)?' selected':'')+'>'+l+'</option>').join('')+'</select></label>';
    const tools=html=>'<div class="tools61">'+html+'</div>';
    const caption=t=>'<div class="tag">'+t+'</div>';
    const display=t=>'<div class="expression61 math">'+t+'</div>';
    const marked=(text,i)=>i===q.highlight?'<span class="marked" data-signed>'+text+'</span>':signed(text);
    const integerChoices=(n,none)=>Array.from({length:n+(none?1:0)},(_,i)=>none&&i===0?[0,T('移除','Remove')]:[none?i:i+1,none?i:i+1]);
    const order=q.mode==='order';
    function cards(){
      const list=order?response:ids(q.terms);
      return '<div class="move61">'+list.map((id,i)=>{
        const k=(order?'qmove:':'pick:')+i;
        return '<button class="term-card" data-action="'+k+'" aria-pressed="'+(order?moving===i:response.includes(i))+'" '+
          (order?'data-object="'+k+'" data-receiver="'+k+'"':'')+'>'+signed(A.display(q.terms[id],true))+
          (q.labels?'<span class="tag">'+T('次數','Degree')+' '+q.labels[id]+'</span>':'')+'</button>';
      }).join('')+'</div>';
    }
    function problem(){
      if(q.mode==='classify')return display(Q.classification(q,checked));
      if(q.mode==='select')return cards();
      if(q.mode==='construct')return T('兩個字母都要出現','Use both variables')+math(T('係數','Coefficient')+' '+A.number(q.coefficient)+' · '+T('次數','Degree')+' '+q.target)+display(A.display(draft));
      if(order)return display(expression(q.terms))+tools('<b>'+MathRenderer.variable(q.axis)+' · '+(q.dir===1?T('升冪','Ascending powers'):T('降冪','Descending powers'))+'</b>')+cards()+
        caption(T('拖動整項，或先選一項再選放置位置。','Drag a signed term or select it and then its destination.'))+
        display(expression(response.map(id=>q.terms[id])));
      return display(A.expression(q.terms,null,marked))+(q.values?math(['x','y'].filter(k=>k==='x'||q.type==='mixedValue')
        .map(k=>MathRenderer.variable(k)+' = '+A.number(q.values[k])).join('  ,  ')):'');
    }
    function controls(){
      if(q.mode==='number')return '<label>'+T('答案（整數或分數）','Answer (integer or fraction)')+'<input class="math-input" data-field="answer" autocomplete="off" maxlength="19"></label>';
      if(q.mode==='classify')return button('answer:true',T('是','Yes'),response===true)+button('answer:false',T('否','No'),response===false);
      if(q.mode==='construct')return select('draft-sign',T('正負號','Sign'),Math.sign(draft.n),[[1,'+'],[-1,'−']])+
        select('draft-num',T('分子大小','Magnitude of numerator'),Math.abs(draft.n),integerChoices(9))+
        select('draft-den',T('分母','Denominator'),draft.d,integerChoices(6))+
        ['x','y'].map(k=>select('draft-'+k,T(k+' 指數',k+' index'),draft[k],integerChoices(5,true))).join('');
      return '';
    }
    function grade(){
      const good=Q.grade(q,q.mode==='construct'?draft:response);
      let work='',why='';
      if(order){
        const i=response.findIndex((id,k)=>k&&q.dir*(q.terms[id][q.axis]-q.terms[response[k-1]][q.axis])<0);
        if(i!==-1){
          const pair=response.slice(i-1,i+1).map(id=>q.terms[id]);
          why=T('先比較這一對的 '+q.axis+' 指數。','Compare the '+q.axis+' indices in this pair first.')+
            math(pair.map(t=>signed(A.display(t,true)+' → '+t[q.axis])).join('　'));
        }
        work=caption(T('一種正確排列','One valid arrangement'))+math(expression(q.answer.map(i=>q.terms[i])));
      }
      if(q.mode==='number'){
        if(q.values){
          work=math(expression(q.terms,q.values))+math(q.terms.map(t=>signed('('+exact([t],q.values)+')')).join(' + ')+' = '+exact(q.terms,q.values));
        }else if(q.type==='coefficient'){
          const t=q.terms[q.highlight];
          work=math(A.display(t,true)+' → '+A.number(...A.rationalValue([t],{x:1,y:1})));
        }else if(q.type==='count'){
          work=math(q.terms.map(t=>signed(A.display(t,true))).join('　')+' → '+q.terms.length);
        }else{
          work=math(q.terms.map(t=>signed(A.display(t,true)+' → '+([t.x,t.y].filter(Boolean).join(' + ')||'0')+(t.x&&t.y?' = '+A.degree(t):''))).join('　'))+
            T('次數','Degree')+' = '+q.answer;
        }
      }
      if(q.mode==='select'){
        if(!good&&q.type==='select'){
          const miss=q.answer.find(i=>!response.includes(i)),id=miss??response.find(i=>!q.answer.includes(i));
          why=(miss!=null?T('還要檢查這一項。','Check this unselected term too.'):T('再數這項的因子。','Count these factors again.'))+math(A.display(q.terms[id],true));
        }
        work=math(q.answer.map(i=>signed(A.display(q.terms[i],true)+' → '+A.degree(q.terms[i]))).join('　'));
      }
      if(q.mode==='construct'){
        const missing=[];
        if(draft.n!==q.coefficient*draft.d)missing.push(T('係數','coefficient'));
        if(!draft.x)missing.push('x');
        if(!draft.y)missing.push('y');
        if(A.degree(draft)!==q.target)missing.push(T('次數','degree'));
        if(!good)why=T('尚需調整','Still to adjust')+' · '+missing.join('、')+'<br>';
        work=good?math(A.display(draft)+'　'+draft.x+' + '+draft.y+' = '+q.target):
          caption(T('其中一個可行答案','One possible answer'))+math(A.display(A.term(q.coefficient,1,q.target-1)));
      }
      return '<div id="answer-feedback" data-verdict="'+good+'" aria-live="polite"><output class="'+(good?'good':'wrong')+'">'+
        (good?T('正確。','Correct.'):T('再核對。','Check again.'))+' '+why+T(...q.explain)+'</output>'+work+'</div>';
    }
    const levels=LabShell.difficulty(lang,q.level,(k,title,on)=>button('level:'+k,title,on));
    const hint=q.mode==='classify'?T('看看分母，再數帶號的項。一項可以有幾種名稱？','Inspect the denominator, then count signed terms. Can a single term have two names?'):T(...q.explain);
    root.innerHTML='<div class="level61">'+levels+select('type',T('題型','Type'),q.type,types.map(([k])=>[k,T(...labels[k])]))+
      button('new-q',T('換一題','New question'))+'</div><h2 class="prompt61">'+T(...q.prompt)+'</h2><div class="question61">'+problem()+'</div>'+
      tools(controls()+button('hint',T('提示','Hint'),s.hint)+'<button class="primary" data-action="submit">'+T('提交','Submit')+'</button>'+
        '<span class="tag">'+T('首次答對','First try')+' '+s.score+' / '+s.total+'</span>')+
      (s.hint?caption(hint):'')+'<div role="alert" class="wrong"></div>'+(checked?grade():'');
    const input=root.querySelector('[data-field=answer]');
    if(input)input.value=response??'';
    function next(type){Object.assign(s,ask(type),{attempted:false});}
    function move(from,to){
      s.moving=null;if(from===to)return;
      response.splice(to,0,response.splice(from,1)[0]);s.checked=false;
    }
    root.oninput=e=>{
      if(e.target!==input)return;
      s.response=input.value;s.checked=false;
      root.querySelector('[role=alert]').textContent='';
      root.querySelector('#answer-feedback')?.remove();
    };
    root.onchange=e=>{
      const key=e.target.dataset.field;
      if(!key||key==='answer')return;
      if(key==='type')next(e.target.value);
      else{
        const k=key.split('-')[1],n=+e.target.value;
        if(k==='num')draft.n=n*Math.sign(draft.n);
        else if(k==='sign')draft.n=n*Math.abs(draft.n);
        else if(k==='den')draft.d=n;
        else draft[k]=n;
        s.checked=false;
      }
      refresh('[data-field="'+key+'"]');
    };
    let suppress=false;
    root.onkeydown=e=>{
      if(e.key==='Enter'&&e.target===input)root.querySelector('[data-action=submit]').click();
      if(e.key==='Escape'&&s.moving!=null){
        e.preventDefault();
        const index=s.moving;s.moving=null;refresh('[data-action="qmove:'+index+'"]');
      }
    };
    root.onclick=e=>{
      if(suppress&&e.detail){suppress=false;e.preventDefault();return;}
      const el=e.target.closest('[data-action]');
      if(!el)return;
      const [action,arg]=el.dataset.action.split(':'),i=+arg;
      if(action==='new-q')next(q.type);
      if(action==='level'&&q.level!==i)next(Object.keys(Q.templates).find(k=>Q.templates[k][0]===i));
      if(action==='answer'&&response!==(arg==='true')){s.response=arg==='true';s.checked=false;}
      if(action==='pick'){
        s.response=q.type==='diagnose'?[i]:response.includes(i)?response.filter(j=>j!==i):response.concat(i);
        if(String(s.response)!==String(response))s.checked=false;
      }
      if(action==='qmove'){if(moving==null)s.moving=i;else move(moving,i);}
      if(action==='hint')s.hint=!s.hint;
      if(action==='submit'){
        const badNumber=input&&!/^[-+−]?\d{1,8}(?:\/(?!0+$)\d{1,8})?$/.test(input.value.trim());
        if(badNumber||q.mode==='classify'&&s.response==null||q.mode==='select'&&!response.length){
          root.querySelector('[role=alert]').textContent=badNumber?T('請輸入整數或分數，分母不可為零。','Use an integer or fraction with nonzero denominator.'):T('請先選擇。','Select an answer first.');
          input?.focus();return;
        }
        s.checked=true;s.moving=null;
        if(!s.attempted){s.total++;s.attempted=true;if(Q.grade(q,q.mode==='construct'?draft:s.response))s.score++;}
      }
      refresh('[data-action="'+el.dataset.action+'"]');
    };
    if(!order)return;
    const cancel=AlgebraDrag.connect(root,{
      target:(a,b)=>a!==b,
      drop:(a,b)=>{if(a!==b){move(+a.split(':')[1],+b.split(':')[1]);refresh('[data-action="'+b+'"]');}}
    });
    function escape(e){
      if(e.key==='Escape'&&root.querySelector('.drag-source')){
        e.preventDefault();suppress=true;cancel();
      }
    }
    root.addEventListener('pointerdown',()=>{suppress=false;});
    document.addEventListener('keydown',escape,true);
    return ()=>{cancel();document.removeEventListener('keydown',escape,true);};
  }
  window.PolyPractice={initial,render};
})();
