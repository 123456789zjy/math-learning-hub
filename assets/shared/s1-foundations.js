(() => {
  const L=LabShell,Q=FoundationQuestions,R=MathRenderer;
  const chapters=[
    [['1.1-divisibility','1.2-prime-factorization','1.3-hcf-lcm','1.4-mixed-operations'],
      [['4、6、8 和 9 的整除性','Divisibility of 4, 6, 8 and 9'],['冪和質因數分解','Powers and Prime Factorization'],['最高公因數與最小公倍數','H.C.F. and L.C.M.'],['數的混合運算','Mixed Arithmetic Operations']]],
    [['2.1-directed-numbers','2.2-directed-add-subtract','2.3-directed-multiply-divide'],
      [['負數與有向數','Negative Numbers and Directed Numbers'],['有向數的加減','Addition and Subtraction of Directed Numbers'],['有向數的乘除','Multiplication and Division of Directed Numbers']]],
    [['3.1-introduction-to-algebra','3.2-formulas','3.3-sequences'],
      [['代數簡介','Introduction to Algebra'],['公式與代入','Formulas and Substitution'],['數列','Sequences']]],
    [['4.1-equations','4.2-applications'],
      [['解簡單一元一次方程','Solving Simple Linear Equations in One Unknown'],['簡單一元一次方程的應用','Applications of Simple Linear Equations']]]
  ];
  const [number,section]=document.body.dataset.foundation.split('.').map(Number);
  const [paths,titles]=chapters[number-1];
  const review=!section,index=review?paths.length:section-1;
  const chapter={chapter:number,paths:[...paths,'review'],titles:[...titles,['全章練習 · 第 '+number+' 章','Chapter '+number+' Review']]};
  const oldHeader=document.querySelector('header');
  const oldLanguage=oldHeader?.querySelector('select');
  const originals=[...document.querySelectorAll('body > section')];
  let pickedOrder=null;
  let lang=L.read(),mode=review?'practice':'explore',level=0,topic=section||1,question=Q.build(number+'.'+topic,0),response=initial(),checked=false;
  const T=(zh,en)=>L.text(lang,zh,en);
  function initial(){return question.kind==='digits'?[]:question.kind==='order'?question.options.map((_,i)=>i):['number','list','equation'].includes(question.kind)?'':null;}
  const copy=item=>Array.isArray(item)?T(...item):item;
  const btn=(key,label,active=false)=>'<button type="button" data-foundation="'+key+'" aria-pressed="'+active+'">'+label+'</button>';
  document.body.insertAdjacentHTML('afterbegin','<div id="foundation-shell"></div>');
  const shell=document.querySelector('#foundation-shell');
  function navModules(){return '<nav class="module-tabs" aria-label="'+T('模式','Mode')+'">'+
    btn('explore',T('課堂探索','Classroom'),mode==='explore')+btn('practice',T('獨立練習','Independent practice'),mode==='practice')+'</nav>';}
  function boot(){
    shell.innerHTML=L.shell({chapter,index,lang,
      body:(review?'':navModules())+'<div id="foundation-lessons"></div><div id="foundation-practice"></div>',
      languageButton:(k,label,on)=>btn('lang:'+k,label,on)});
    const lesson=shell.querySelector('#foundation-lessons');
    originals.forEach((panel,i)=>{
      panel.classList.add('lab-panel',i===originals.length-1?'legacy-practice':'lab-workspace');
      if(i===originals.length-1)panel.hidden=true;
      lesson.append(panel);
    });
    if(oldHeader)oldHeader.hidden=true;
    if(oldLanguage)oldLanguage.selectedIndex=['zh','en','bi'].indexOf(lang);
    paint();
  }
  function next(){question=Q.build(number+'.'+topic,level);response=initial();checked=false;pickedOrder=null;}
  function selectDigit(value){
    const digit=Number(value);
    response=response.includes(digit)?response.filter(v=>v!==digit):[...response,digit];
    checked=false;
    paint();
  }
  function choice(){
    const keys={yes:[[true,T('可整除','Divisible')],[false,T('不可整除','Not divisible')]],
      prime:[['prime',T('質數','Prime')],['composite',T('合成數','Composite')],['neither',T('兩者皆非','Neither')]],
      compare:[['lt','&lt;'],['eq','='],['gt','&gt;']],
      choice:(question.options||[]).map((label,i)=>[i,'<span class="math">'+label+'</span>'])};
    if(question.kind==='order')return '<p class="tag">'+T('拖動或先選一張卡，再選它的新位置。','Drag a card, or select it and then its destination.')+'</p>'+
      '<div class="cards">'+response.map((id,i)=>'<button class="term-card" type="button" data-foundation="order:'+i+'" data-object="order:'+i+
        '" data-receiver="order:'+i+'" aria-pressed="'+(i===pickedOrder)+'">'+question.options[id]+'</button>').join('')+'</div>';
    if(question.kind==='digits'){
      return '<p class="tag">'+T('拖放或點選所有合適數字；沒有答案時留空。','Drop or select every digit that works. Leave empty if none.')+'</p>'+
        '<div class="cards">'+Array.from({length:10},(_,i)=>'<button class="term-card" type="button" data-foundation="digit:'+i+'" data-object="digit:'+i+'" aria-pressed="'+response.includes(i)+'">'+i+'</button>').join('')+'</div>'+
        '<div class="target" data-receiver="digits">'+(response.length?response.join(', '):'□')+'</div>';
    }
    if(keys[question.kind])return '<div class="controls">'+keys[question.kind].map(([k,label])=>btn('pick:'+k,label,response===k)).join('')+'</div>';
    return '<label>'+T('答案','Answer')+'<input class="math-input" id="foundation-answer" autocomplete="off"></label>'+
      (question.kind==='list'?'<p class="tag">'+T('以逗號分隔質因數，亦可用 2^3 表示同一質因數重複三次。','Separate the prime factors with commas; 2^3 can represent three copies of 2.')+'</p>':
      question.kind==='equation'?'<p class="tag">'+T('用 x 與等號輸入方程。','Use x and an equals sign.')+'</p>':'');
  }
  function paint(){
    const lessons=shell.querySelector('#foundation-lessons'),practice=shell.querySelector('#foundation-practice');
    lessons.hidden=mode==='practice';practice.hidden=mode==='explore';
    const modeNav=shell.querySelector('.module-tabs');
    if(modeNav)modeNav.outerHTML=navModules();
    const difficulty=L.difficulty(lang,level,(key,label,on)=>btn('level:'+key,label,on));
    const filtersOpen=practice.querySelector('.review-generator-filters')?.open;
    const filters=review?'<details class="review-generator-filters"'+(filtersOpen?' open':'')+'><summary>'+T('練習篩選','Practice filters')+'</summary>'+
      difficulty+'<label>'+T('小節','Section')+'<select id="foundation-topic">'+titles.map(([zh,en],i)=>'<option value="'+(i+1)+'" '+(i+1===topic?'selected':'')+'>'+number+'.'+(i+1)+' · '+T(zh,en)+'</option>').join('')+'</select></label></details>':difficulty;
    practice.innerHTML=L.card(filters+(number===4&&section===2?btn('transfer',T('線段列式挑戰','Ribbon equation challenge')):'')+
      '<h2>'+copy(question.prompt)+'</h2>'+(question.markup?R.equation(copy(question.markup)):'')+choice()+
      '<div class="controls"><button class="primary" type="button" data-foundation="check">'+T('提交','Submit')+'</button>'+btn('next',T('下一題','Next question'))+'</div>'+
      '<output id="foundation-message" role="status"></output>'+
      (checked?'<div id="foundation-feedback"><output class="'+(Q.grade(question,response)?'good':'wrong')+'" aria-live="polite">'+
        (Q.grade(question,response)?T('正確。','Correct.'):T('再核對以下步驟。','Check the working below.'))+'</output>'+R.equation(copy(question.steps))+'</div>':''),true);
    const input=practice.querySelector('input');
    if(input)input.value=response;
    if(review)window.ChapterReview?.attach(practice,number,lang,paths.map((path,i)=>[path,titles[i]]));
  }
  function language(){
    document.documentElement.lang=lang==='en'?'en':'zh-Hant';
    if(oldLanguage){oldLanguage.selectedIndex=['zh','en','bi'].indexOf(lang);oldLanguage.dispatchEvent(new Event('change'));}
    shell.querySelector('.lab-title').textContent='S1 '+(review?'':number+'.'+section+' · ')+copy(chapter.titles[index]);
    shell.querySelector('.chapter-nav').outerHTML=L.chapterNav(chapter,index,lang);
    shell.querySelector('.chapter-steps').outerHTML=L.steps(chapter,index,lang);
    shell.querySelector('.languages').outerHTML=L.languageSwitch(lang,(k,label,on)=>btn('lang:'+k,label,on));
    document.dispatchEvent(new Event("foundation-language"));
  }
  boot();
  shell.addEventListener('click',e=>{
    const button=e.target.closest('button[data-foundation]');
    if(!button||!shell.contains(button))return;
    const action=button.dataset.foundation;
    const [key,value]=action.split(':');
    if(key==='lang'){lang=value;L.save(lang);language();}
    else if(key==='transfer'){mode='explore';document.dispatchEvent(new Event('foundation-transfer'));}
    else if(key==='explore'||key==='practice')mode=key;
    else if(key==='level'&&Number(value)!==level){level=Number(value);next();}
    else if(key==='next')next();
    else if(key==='check'){
      if(response===null||typeof response==='string'&&!response.trim()){
        shell.querySelector('#foundation-message').textContent=T('請先作答。','Enter or select an answer.');
        shell.querySelector('#foundation-answer')?.focus({preventScroll:true});
        return;
      }
      checked=true;
    }
    else if(key==='digit'){selectDigit(value);return;}
    else if(key==='order'){
      if(pickedOrder===null)pickedOrder=Number(value);
      else {reorder(pickedOrder,Number(value));return;}
    }
    else if(key==='pick'){response=question.kind==='choice'?Number(value):question.kind==='yes'?value==='true':value;checked=false;}
    paint();
    shell.querySelector('[data-foundation="'+action+'"]')?.focus({preventScroll:true});
  });
  shell.addEventListener('change',e=>{if(e.target.id==='foundation-topic'){topic=Number(e.target.value);next();paint();shell.querySelector('#foundation-topic').focus();}});
  shell.addEventListener('input',e=>{
    if(e.target.id==='foundation-answer'){
      response=e.target.value;checked=false;
      shell.querySelector('#foundation-feedback')?.remove();
      shell.querySelector('#foundation-message').textContent='';
    }
  });
  shell.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='foundation-answer')shell.querySelector('[data-foundation="check"]').click();});
  function reorder(from,to){
    response.splice(to,0,response.splice(from,1)[0]);pickedOrder=null;checked=false;paint();
    shell.querySelector('[data-foundation="order:'+to+'"]')?.focus({preventScroll:true});
  }
  AlgebraDrag.connect(shell.querySelector('#foundation-practice'),{target:(a,b)=>a.startsWith('digit:')&&b==='digits'||a.startsWith('order:')&&b.startsWith('order:')&&a!==b,
    drop:(a,b)=>{
      if(b==='digits'&&a.startsWith('digit:')&&!response.includes(Number(a.slice(6))))selectDigit(a.slice(6));
      if(a.startsWith('order:')&&b.startsWith('order:')&&a!==b)reorder(Number(a.slice(6)),Number(b.slice(6)));
    }});
  globalThis.S1FoundationUI={number,section,T,lesson:shell.querySelector('#foundation-lessons')};
})();
