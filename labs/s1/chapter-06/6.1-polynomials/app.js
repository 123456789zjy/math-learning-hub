(() => {
  const A=Algebra,Q=PolynomialQuestions,root=document.querySelector('#lab');
  const shell=LabShell,chapter=shell.chapterSix;
  const modules=[['建構單項式','Build a monomial'],['分類','Classify'],['拆解多項式','Explore its terms'],['排列各項','Arrange terms'],['代入求值','Substitute'],['獨立練習','Practice']];
  let lang=shell.read();
  let tab=0, mono=A.term(-4,2,3), terms=[A.term(-1,1),A.term(8),A.term(1,2,2),A.term(6,0,1)];
  let classifier=Q.generate('monomial'), category=null, selected=0, degreeGuess=null;
  let axis='x',dir=1,arrangement=terms.slice(),showOrder=false,moveFrom=null;
  let values={x:-2,y:1}, evalTerms=[A.term(2,2),A.term(-1,1,1),A.term(3)], evalStage=0;
  let level=0,q=Q.generate('monomial'),response=null,draft=A.term(1,1,1), checked=false,hint=false;
  let monoFocus=null, monoDegreeShown=false, termDetailsShown=false;
  const undo=[], redo=[];
  const T=(z,e)=>shell.text(lang,z,e);
  const L=pair=>T(...pair);
  const button=(action,label,active=false)=>'<button type="button" data-action="'+action+'" aria-pressed="'+active+'">'+label+'</button>';
  const panel=(title,body)=>shell.card('<h2>'+L(title)+'</h2>'+body,tab===5);
  const exact=(terms,values)=>A.number(...A.rationalValue(terms,values));
  const stage=MathRenderer.equation;
  const row=html=>'<div class="controls">'+html+'</div>';
  const note=html=>'<p class="tag">'+html+'</p>';
  const out=(text,good)=>'<output class="'+(good?'good':'wrong')+'" aria-live="polite">'+text+'</output>';
  const picker=(key,label,v,items)=>'<label>'+label+'<select data-field="'+key+'">'+items.map(([n,name])=>'<option value="'+n+'"'+(n===v?' selected':'')+'>'+name+'</option>').join('')+'</select></label>';
  const range=(min,max)=>Array.from({length:max-min+1},(_,i)=>i+min);
  const choices=(...ns)=>ns.map(n=>[n,A.number(n)]);
  const variableLabel=k=>T(k+' 的指數',k+' index');
  function fields(key,t,indices=true){
    const sign=t.n<0?-1:1;
    return row(picker(key+'-sign',T('正負號','Sign'),sign,[[1,'+'],[-1,'−']])+
      picker(key+'-num',T('係數分子（大小）','Coefficient numerator (magnitude)'),Math.abs(t.n),choices(...range(1,9)))+
      picker(key+'-den',T('係數分母','Coefficient denominator'),t.d,choices(...range(1,6)))+
      (indices?['x','y'].map(k=>picker(key+'-'+k,variableLabel(k),t[k],[[0,T('移除','Remove')],...choices(...range(1,5))])).join(''):''));
  }
  function termDetails(t){
    const indices=['x','y'].filter(k=>t[k]).map(k=>t[k]);
    return '<div class="info"><b>'+T('係數','Coefficient')+'</b> '+A.number(t.n,t.d)+' · <b>'+T('變數與指數','Variables and indices')+'</b> '+
      (indices.length?['x','y'].filter(k=>t[k]).map(k=>k+' ('+t[k]+')').join(', '):T('無','None'))+
      ' · <b>'+T('次數','Degree')+'</b> '+(indices.length>1?indices.join(' + ')+' = ':'')+A.degree(t)+'</div>';
  }
  function cards(ts,key,ids,active=[],labels=[],drag=false){
    return '<div class="cards">'+ids.map((id,i)=>'<button type="button" class="card term-card '+(drag?'drag':'')+'" data-action="'+key+':'+i+'" '+(drag?'data-object="'+key+':'+i+'" data-receiver="'+key+':'+i+'"':'')+' aria-pressed="'+active.includes(i)+'">'+A.display(ts[id],true)+
      (labels.length?' <small class="tag"> · '+T('次數','Degree')+' '+labels[id]+'</small>':'')+'</button>').join('')+'</div>';
  }
  const ids=ts=>ts.map((_,i)=>i);
  function orderControls(source){
    const isPractice=source==='quiz';
    const list=isPractice?q.terms:terms;
    const current=isPractice?response:arrangement;
    const order=isPractice?current:current.map(t=>terms.indexOf(t));
    const key=isPractice?'qmove':'move';
    const moving=moveFrom?.key===key?moveFrom.index:null;
    return stage(A.expression(list))+note(T('拖動卡片，或點選要移動的卡片，再點目標位置。','Drag a card, or select a card and then its destination.'))+
      cards(list,key,order,moving===null?[]:[moving],[],true)+stage(A.expression(order.map(i=>list[i])));
  }
  function inspectMonomial(){
    const variables=['x','y'].filter(k=>mono[k]);
    const parts=button('part:coefficient',T('係數','Coefficient'),monoFocus==='coefficient')+
      variables.map(k=>button('part:'+k,MathRenderer.variable(k),monoFocus===k)).join('');
    const details=monoFocus==='coefficient'?stage(T('係數','Coefficient')+' = '+A.number(mono.n,mono.d)):
      variables.includes(monoFocus)?stage(T('指數','Index')+' '+MathRenderer.variable(monoFocus)+' = '+mono[monoFocus]):'';
    const indices=variables.map(k=>mono[k]);
    const degree=indices.length>1?indices.join(' + ')+' = '+A.degree(mono):A.degree(mono);
    return stage(A.display(mono),true)+row(parts)+details+
      row(button('mono-degree',monoDegreeShown?T('隱藏次數','Hide degree'):T('揭示次數','Reveal degree'),monoDegreeShown))+
      (monoDegreeShown?stage(T('次數','Degree')+' = '+degree):'');
  }
  function guided(){
    if(tab===0)return inspectMonomial()+fields('mono',mono)+row(button('reset-mono',T('重設','Reset')))+note(T('先只改係數：次數變了嗎？再只改一個指數。','Change only the coefficient first. Does the degree change? Then change just one index.'));
    if(tab===1)return stage('<span class="drag" data-object="class" tabindex="0">'+Q.classification(classifier,category!==null)+'</span>')+
      note(T('將算式拖到分類，或直接按分類按鈕。','Drag the expression to a category, or press a category button.'))+
      '<div class="row">'+[true,false].map((c,i)=>'<div class="target" data-receiver="category:'+c+'">'+button('category:'+c,i?T('非單項式','Not a monomial'):T('單項式','Monomial'),category===c)+'</div>').join('')+'</div>'+
      (category!==null?out(L(classifier.explain),category===classifier.answer):'')+
      row(button('new-class',T('下一個算式','New expression')));
    if(tab===2)return stage(A.expression(terms))+cards(terms,'inspect',ids(terms),[selected],[],true)+
      row(button('term-details',termDetailsShown?T('隱藏所選項資料','Hide selected term details'):T('揭示所選項資料','Reveal selected term details'),termDetailsShown))+
      (termDetailsShown?termDetails(terms[selected]):'')+
      row(button('add',T('增加一項','Add term'))+button('remove',T('移除所選項','Remove selected term'))+
      button('earlier',T('往左移','Move left'))+button('later',T('往右移','Move right')))+
      (termDetailsShown?note(T('項數','Term count')+' = '+terms.length):'')+
      '<h3>'+T('最高次項挑戰','Degree challenge')+'</h3>'+note(T('先點選你認為總次數最高的一項，再揭示。','Select a term you think has the highest total degree, then reveal.'))+
      row(button('degree',T('核對所選項','Check selected term')))+
      (degreeGuess===null?'':out(T('多項式的次數為 ','Polynomial degree is ')+A.polynomialDegree(terms),degreeGuess));
    if(tab===3){
      const orderOK=A.ordered(arrangement,axis,dir);
      return row(picker('axis',T('指定變數','Chosen variable'),axis,[['x','x'],['y','y']])+picker('dir',T('方向','Direction'),dir,[[1,T('升冪','Ascending powers')],[-1,T('降冪','Descending powers')]]))+
        orderControls('lesson')+row(button('show-order',showOrder?T('隱藏參考','Hide reference'):T('顯示參考','Show reference'))+
          button('undo-order',T('復原','Undo'))+button('redo-order',T('重做','Redo'))+button('reset-order',T('還原原式','Restore original')))+
        (undo.length?out((orderOK?T('排列正確。','Correct order.'):T('排列尚未符合方向。','The order does not yet match the direction.'))+' '+T('指定指數 ','Selected indices ')+arrangement.map(t=>t[axis]).join(', '),orderOK):'')+
        (showOrder?note(T('一種正確排列','One valid arrangement')+' <span class="math">'+A.expression(terms.slice().sort((a,b)=>dir*(a[axis]-b[axis])))+'</span><br>'+
          T('當 x = −2、y = 1，兩式的值均為 ','At x = −2, y = 1 both expressions give ')+A.number(A.evaluate(terms,{x:-2,y:1}))+'. '+
          T('這是一組數值的檢查。重排前後的帶符號項完全相同，因此對所有代入值都相等。','This checks one pair of values. The same signed terms are added in both orders, which gives equality for all inputs.')):'');
    }
    return '<div class="columns"><div>'+stage(A.expression(evalTerms))+
      '<div data-substitution>'+substitution()+'</div><div data-eval-result>'+evaluationResult()+'</div></div><div>'+
      row(['x','y'].map(k=>'<label class="range-row">'+MathRenderer.variable(k)+
      '<input type="range" min="-3" max="3" value="'+values[k]+'" data-value-axis="'+k+'"><span data-value-read="'+k+'">'+A.number(values[k])+'</span></label>').join(''))+
      row(button('show-value',[T('揭示代入','Reveal substitution'),T('揭示數值','Reveal value'),T('隱藏代入及結果','Hide substitution and result')][evalStage])+
        button('reset-eval',T('重設','Reset')))+
      cards(evalTerms,'eval-term',ids(evalTerms),[evalSelected])+fields('eval',evalTerms[evalSelected])+
      (evalStage<2?note(T('先預測所選項的值是正、負還是零。','Predict whether the selected term is positive, negative or zero.')):'')+'</div></div>';
  }
  function substitution(){return evalStage?stage(A.expression(evalTerms,values)):'';}
  function evaluationResult(){
    if(evalStage<2)return '';
    return stage(T('多項式的值','Polynomial value')+' = '+exact(evalTerms,values))+
      note(T('所選項','Selected term')+' <span class="math">'+A.display(evalTerms[evalSelected],false,values)+' = '+exact([evalTerms[evalSelected]],values)+'</span>');
  }
  let evalSelected=0;
  const questionTitles=Object.fromEntries(Object.entries(Q.templates).map(([key,spec])=>[key,spec[2]]));
  const direction=()=>MathRenderer.variable(q.axis)+' · '+(q.dir===1?T('升冪','Ascending powers'):T('降冪','Descending powers'));
  function quiz(){
    const typeList=Object.entries(Q.templates).filter(([,s])=>s[0]===level).map(([key])=>[key,L(questionTitles[key])]);
    let answerControl='';
    if(q.mode==='classify')answerControl=row([true,false].map((b,i)=>button('answer:'+b,i?T('否','No'):T('是','Yes'),response===b)).join(''));
    if(q.mode==='number')answerControl='<label>'+T('答案（整數或分數）','Answer (integer or fraction)')+'<input class="math-input" data-field="answer" autocomplete="off"></label>';
    if(q.mode==='select')answerControl=cards(q.terms,'pick',ids(q.terms),response||[],q.labels||[]);
    if(q.mode==='order')answerControl='<p>'+direction()+'</p>'+orderControls('quiz');
    if(q.mode==='construct')answerControl='<p>'+T('兩個變數都要出現','Include both variables')+' · '+T('係數','Coefficient')+' '+A.number(q.coefficient)+' · '+T('次數','Degree')+' '+q.target+'</p>'+stage(A.display(draft))+fields('draft',draft);
    const questionDisplay=q.mode==='classify'?stage(Q.classification(q,checked)):
      ['order','construct','select'].includes(q.mode)?'':
      stage(A.expression(q.terms,null,(term,i)=>i===q.highlight?'<span class="marked">'+term+'</span>':term));
    return shell.difficulty(lang,level,(key,label,on)=>button('level:'+key,label,on))+row(picker('type',T('題型','Question type'),q.type,typeList)+button('new-q',T('換一題','New question')))+
      '<h3>'+L(q.prompt)+'</h3>'+questionDisplay+
      (q.values?'<p class="math">'+MathRenderer.variable('x')+' = '+A.number(q.values.x)+(q.type==='mixedValue'?', '+MathRenderer.variable('y')+' = '+A.number(q.values.y):'')+'</p>':'')+
      answerControl+row(button('hint',T('提示','Hint'),hint)+button('submit',T('提交','Submit')))+
      (hint?note(q.mode==='classify'?(q.type==='polynomial'?T('問自己：這是一個單項式，還是幾個單項式的和？','Ask whether this is one monomial or a sum of monomials.'):T('看看整個式子是否只有一項，以及分母是否含變數。','Check whether the whole expression has one term and whether its denominator contains a variable.')):L(q.explain)):'')+(checked?'<div id="answer-feedback">'+feedback()+'</div>':'');
  }
  function feedback(){
    const good=Q.grade(q,q.mode==='construct'?draft:response);
    let work='';
    if(q.mode==='order')work=stage(A.expression(q.answer.map(i=>q.terms[i])))+note(T('指定指數 ','Selected indices ')+q.answer.map(i=>q.terms[i][q.axis]).join(', '));
    if(q.mode==='number'){
      work=stage((q.values?A.expression(q.terms,q.values)+' = ':'')+ (q.type==='coefficient'?A.number(q.terms[q.highlight].n,q.terms[q.highlight].d):A.number(q.answer)));
      if(!q.values&&q.type.endsWith('Degree'))work+=note(q.terms.map(t=>[t.x,t.y].filter(Boolean).join(' + ')||'0').join(' · '));
    }
    if(q.mode==='select')work=stage(q.answer.map(i=>A.display(q.terms[i],true)+' ('+A.degree(q.terms[i])+')').join(' · '));
    if(q.mode==='construct')work=stage(A.display(A.term(q.coefficient,1,q.target-1)))+note(T('其中一個答案','One possible answer'));
    return out((good?T('正確。','Correct.'):T('再核對。','Check your reasoning.'))+' '+L(q.explain),good)+work;
  }
  function render(focus){
    const modulesNav='<nav class="module-tabs" aria-label="'+T('互動模組','Lab modules')+'">'+
      modules.map((m,i)=>button('tab:'+i,L(m),i===tab)).join('')+'</nav>';
    root.innerHTML=shell.shell({chapter,index:0,lang,body:modulesNav+panel(modules[tab],tab===5?quiz():guided()),
      languageButton:(key,label,on)=>button('language:'+key,label,on)});
    const input=root.querySelector('[data-field="answer"]');
    if(input)input.value=response??'';
    if(focus)root.querySelector(focus)?.focus({preventScroll:true});
  }
  function newQuestion(type){
    const types=Object.keys(Q.templates).filter(key=>Q.templates[key][0]===level);
    q=Q.generate(type||types[Math.floor(Math.random()*types.length)]);
    response=q.mode==='order'?ids(q.terms):q.mode==='select'?[]:null;
    draft=A.term(1,1,1); checked=false; hint=false; moveFrom=null;
  }
  function shift(list,from,to){list.splice(to,0,list.splice(from,1)[0]);}
  function move(key,from,to){
    const list=key==='move'?arrangement:key==='qmove'?response:terms;
    if(key==='move'&&from!==to){undo.push(arrangement.slice());redo.length=0;}
    shift(list,from,to);
    if(key==='inspect'){selected=to; undo.length=redo.length=0; arrangement=terms.slice(); degreeGuess=null;showOrder=false;}
    checked=false;moveFrom=null;
  }
  AlgebraDrag.connect(root,{
    target:(from,to)=>from!==to&&(from==='class'?to.startsWith('category:'):from.split(':')[0]===to.split(':')[0]),
    drop:(from,to)=>{
      const [key,i]=from.split(':'),[destination,j]=to.split(':');
      if(key==='class'&&destination==='category'){category=j==='true';render();}
      if(key===destination&&i!==j){move(key,+i,+j);render();}
    }
  });
  root.addEventListener('input',e=>{
    const axis=e.target.dataset.valueAxis;
    if(axis){
      values[axis]=Number(e.target.value);
      root.querySelector('[data-value-read="'+axis+'"]').textContent=A.number(values[axis]);
      root.querySelector('[data-substitution]').innerHTML=substitution();
      root.querySelector('[data-eval-result]').innerHTML=evaluationResult();
    }
    if(e.target.dataset.field==='answer'){
      response=e.target.value;
      checked=false;
      root.querySelector('#answer-feedback')?.remove();
    }
  });
  root.addEventListener('change',e=>{
    const key=e.target.dataset.field;
    if(!key||key==='answer')return;
    const raw=e.target.value,v=+raw;
    const [group,param]=key.split('-');
    if(['mono','eval','draft'].includes(group)){
      const term=group==='mono'?mono:group==='eval'?evalTerms[evalSelected]:draft;
      if(param==='sign')term.n=Math.abs(term.n)*v;
      else if(param==='num')term.n=Math.sign(term.n)*v;
      else if(param==='den')term.d=v;
      else if(group!=='eval'||!evalTerms.some(t=>t!==term&&t[param]===v&&t[param==='x'?'y':'x']===term[param==='x'?'y':'x']))term[param]=v;
      checked=false;
    }
    else if(key==='axis'){axis=raw;showOrder=false;}
    else if(key==='dir'){dir=v;showOrder=false;}
    else if(key==='type')newQuestion(raw);
    render('[data-field="'+key+'"]');
  });
  root.addEventListener('click',e=>{
    const el=e.target.closest('button[data-action]');
    if(!el)return;
    const [action,arg]=el.dataset.action.split(':'),i=+arg;
    if(action==='tab'){tab=i;moveFrom=null;}
    if(action==='language'){lang=arg;shell.save(arg);}
    if(action==='category')category=arg==='true';
    if(action==='new-class'){classifier=Q.generate('monomial');category=null;}
    if(action==='inspect'){selected=i;degreeGuess=null;}
    if(action==='add'&&terms.length<7){
      const options=range(0,3).flatMap(x=>range(0,3).map(y=>A.term(x%2?-3:3,x,y)));
      const available=options.filter(t=>!terms.some(old=>A.signature(old)===A.signature(t)));
      terms.push(available[Math.floor(Math.random()*available.length)]);
      selected=terms.length-1; undo.length=redo.length=0; arrangement=terms.slice(); degreeGuess=null;showOrder=false;
    }
    if(action==='remove'&&terms.length>1){terms.splice(selected,1);selected=Math.min(selected,terms.length-1);undo.length=redo.length=0;arrangement=terms.slice();degreeGuess=null;showOrder=false;}
    if(action==='earlier'&&selected>0)move('inspect',selected,selected-1);
    if(action==='later'&&selected<terms.length-1)move('inspect',selected,selected+1);
    if(action==='degree')degreeGuess=A.degree(terms[selected])===A.polynomialDegree(terms);
    if(action==='move'||action==='qmove'){
      if(moveFrom?.key===action){move(action,moveFrom.index,i);}else moveFrom={key:action,index:i};
    }
    if(action==='show-order')showOrder=!showOrder;
    if(action==='undo-order'&&undo.length){redo.push(arrangement);arrangement=undo.pop();}
    if(action==='redo-order'&&redo.length){undo.push(arrangement);arrangement=redo.pop();}
    if(action==='reset-order'){arrangement=terms.slice();undo.length=redo.length=0;showOrder=false;moveFrom=null;}
    if(action==='eval-term')evalSelected=i;
    if(action==='show-value')evalStage=(evalStage+1)%3;
    if(action==='reset-eval'){values={x:-2,y:1};evalTerms=[A.term(2,2),A.term(-1,1,1),A.term(3)];evalSelected=0;evalStage=0;}
    if(action==='reset-mono'){mono=A.term(-4,2,3);monoFocus=null;monoDegreeShown=false;}
    if(action==='part')monoFocus=monoFocus===arg?null:arg;
    if(action==='mono-degree')monoDegreeShown=!monoDegreeShown;
    if(action==='term-details')termDetailsShown=!termDetailsShown;
    if(action==='answer'){response=arg==='true';checked=false;}
    if(action==='pick'){response=q.type==='diagnose'?[i]:response.includes(i)?response.filter(n=>n!==i):response.concat(i);checked=false;}
    if(action==='level'&&level!==i){level=i;newQuestion();}
    if(action==='new-q')newQuestion(q.type);
    if(action==='hint')hint=!hint;
    if(action==='submit'){
      if((response===null||response===''||q.mode==='select'&&!response.length)&&q.mode!=='construct'){
        const input=root.querySelector('[data-field="answer"]');
        if(input)input.focus();
        else el.insertAdjacentHTML('afterend',note(T('請先作答。','Choose an answer first.')));
        return;
      }
      checked=true;
    }
    render('[data-action="'+el.dataset.action+'"]');
  });
  render();
})();
