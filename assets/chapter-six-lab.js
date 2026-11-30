(() => {
  const A=Algebra,M=PolynomialOperations,Q=ChapterSixQuestions,R=MathRenderer;
  const root=document.querySelector('#lab'),section=Number(root.dataset.section);
  const shell=LabShell,chapter=shell.chapterSix;
  const scenes={
    coefficient:['反求未知係數','Find an unknown coefficient'],
    group:['同類項分組','Group like terms'],
    combine:['合併與抵消','Combine and cancel'],
    addition:['展開加號括號','Open a plus bracket'],
    subtract:['移除括號','Remove brackets'],
    nested:['嵌套括號','Nested brackets'],
    monomial:['單項式乘法','Multiply monomials'],
    distribute:['分配律','Distribute'],
    grid:['乘法網格','Multiplication grid'],
    square:['二項式平方','Square a binomial'],
    area:['正長度面積模型','Positive area model']
  };
  const {T,L}= {T:M.T,L:M.leaf};
  let lang=shell.read();
  const tx=(z,e)=>shell.text(lang,z,e);
  const l=pair=>tx(...pair);
  const button=(id,text,attrs='')=>'<button type="button" data-action="'+id+'" '+attrs+'>'+text+'</button>';
  const active=on=>'aria-pressed="'+on+'"';
  const disabled=when=>when?'disabled':'';
  const stage=MathRenderer.equation;
  const row=html=>'<div class="row controls">'+html+'</div>';
  let mode=section?'explore':'practice',scene=section===2?'combine':'distribute',manual=false,hidden=false,areaStage=0,selected=null;
  let index=0,history=[],future=[],state=null;
  let q,type,response,finished=false,level=0;
  const byLevel=[['degree','like','combine','monomial'],['substitution','addition','subtraction','distribute','grid','square'],['nested','unknownAdd','mixed','unknownMultiply']];
  let area={split:4,width:9,height:3};
  let areaStart=null;
  const practiceTypes=()=>Object.entries(Q.types).filter(([key,spec])=>(!section||spec[0]===section)&&byLevel[level].includes(key)).map(([type])=>type);
  function newQuestion(key){
    type=key||practiceTypes()[0];
    q=Q.generate(type);
    response=q.mode==='choice'?null:'';
    finished=false;
  }
  newQuestion();
  function sceneState(){
    const v=index%4;
    const a=2+v,b=3+v;
    if(scene==='coefficient')return {coefficient:{power:v%2?3:2,known:v%2?6:-4,target:v%2?-2:5,
      subtract:!!(v%2),other:3,picked:[],guess:null,shown:false,mistake:false}};
    const samples={
      group:[T(a,1),T(-a,1),T(2,1),T(-2,1,1),T(b,1,1),T(5,0,1)],
      combine:[T(a,1),T(-a,1),T(b,2),T(2,2),T(-2,1,1),T(4,1,2)],
      addition:[T(a,2),T(b,1),T(-4)],
      subtract:[T(a,2),T(b,1),T(-4)],
      nested:[T(a,2),T(b,1),T(-4)]
    };
    const brackets=[[T(1,2),T(-3,1),T(2+v)]];
    if(scene==='nested')brackets.push([T(-2,1),T(-1)]);
    const factors={
      monomial:[[T(-a,2,1)],[T(b,1,2)]],
      distribute:[[T(-a,1)],[T(b,2),T(-2,1),T(3)]],
      grid:[[T(a,1),T(-b)],[T(1,1),T(b),T(2,0,1)]],
      square:[[T(a,1),T(b,0,1)],[T(a,1),T(b,0,1)]]
    };
    return {terms:samples[scene]||[], piles:[], pending:brackets.map((g,i)=>g.map((term,j)=>({term,key:i+':'+j,sign:i===0&&scene!=='addition'?-1:1}))),
      factors:factors[scene]||[],done:[],trace:null,error:false};
  }
  function reset(){
    history=[]; future=[]; selected=null;
    state=sceneState();
    area={split:4,width:9,height:3};
    areaStage=0;
  }
  reset();
  function change(edit){
    history.push(structuredClone(state));
    if(history.length>50)history.shift();
    future=[];
    edit(state);
    state.error=false;
    selected=null;
    render();
  }
  function timeTravel(back){
    const source=back?history:future, target=back?future:history;
    if(!source.length)return;
    if(scene==='area'){target.push(area);area=source.pop();}
    else{target.push(state);state=source.pop();state.error=false;}
    selected=null;render();
  }
  function object(id,html,css='',receiver=id){
    return button('object:'+id,html,'class="'+css+'" data-object="'+id+'" data-receiver="'+receiver+'" '+active(selected===id));
  }
  function receiver(id,html,css=''){
    return button('receiver:'+id,html,'class="'+css+'" data-receiver="'+id+'"');
  }
  const trace=()=>{
    if(hidden)return '';
    if(state.error)return '<p class="wrong" role="status">'+tx('變數及各自指數須相同。','The variables and their individual indices must match.')+'</p>';
    if(!state.trace)return '';
    const [kind,a,b,c]=state.trace;
    if(kind==='multiply'){
      const exponents=['x','y'].filter(k=>a[k]+b[k]>0).map(k=>R.power(R.variable(k),a[k]+' + '+b[k])).join('');
      return stage('('+A.display(a)+') × ('+A.display(b)+') = ('+A.number(a.n)+' × '+A.number(b.n)+')'+exponents+' = '+A.display(c));
    }
    const factors=A.display(T(1,a.x,a.y));
    return stage('('+A.number(a.n)+' '+(b.n<0?'− '+Math.abs(b.n):'+ '+b.n)+')'+(a.x||a.y?factors:'')+' = '+(c.n?A.display(c):'0'));
  };
  function tray(){
    const terms=state.terms;
    const piles=state.piles.map(p=>p.length===1?A.display(p[0],true):
      '('+A.expression(p)+') = '+M.show(M.simplify(p)));
    const items=scene==='group'?state.piles.map((_,i)=>object('pile:'+i,piles[i],'card term-card')).concat(
      terms.map((t,i)=>object('term:'+i,A.display(t,true),'card term-card'))):
      terms.map((t,i)=>object('term:'+i,A.display(t,true),'card term-card'));
    const shown=scene==='group'?terms.concat(state.piles.flat()):terms;
    return '<div class="algebra-tray"><div class="row">'+items.join('')+'</div>'+
      (scene==='group'?receiver('new-pile',tx('拖入一項建立新組','Drop a term to start a group')):'')+
      (!hidden&&history.length?'<p class="math algebra-result">'+M.show(shown)+'</p>':'')+'</div>'+trace();
  }
  function sourceBrackets(){
    const hasPending=state.pending.some(p=>p.length);
    const open=(i)=>i===0?(scene==='addition'?'+ (':'− ('):'− [− (';
    const items=state.pending.map((p,i)=>p.length?'<div class="algebra-signed">'+
      (manual?'<span class="math">'+open(i)+'</span>'+p.map(o=>object('bracket-term:'+o.key,A.display(o.term,true),'card term-card')).join('')+'<span class="math">'+(i===0?')':')]')+'</span>':
        object('bracket:'+i,open(i)+M.show(p.map(o=>o.term))+(i===0?')':')]'),'card term-card'))+'</div>':'').join('');
    return hasPending?row((scene==='nested'&&!manual?object('bracket:all','− [('+M.show(state.pending[0].map(o=>o.term))+') − ('+M.show(state.pending[1].map(o=>o.term))+')]','card term-card'):items)+receiver('bracket-zone',tx('拖到這裏移除括號','Drop here to remove brackets'))):'';
  }
  function coefficientScene(){
    const c=state.coefficient,variable=R.power(R.variable('x'),c.power);
    const names=[R.variable('p')+variable,A.display(T(c.other,1),true),'+ 2',A.display(T(c.known,c.power)) ,'+ '+R.variable('x')];
    const token=i=>object('source:'+i,names[i],'card term-card');
    const number=(field,label,v,min,max)=>'<label>'+label+' <input type="number" data-coefficient="'+field+'" min="'+min+'" max="'+max+'" value="'+(v??'')+'"></label>';
    const effective=c.subtract?-c.known:c.known;
    const relation=R.variable('p')+(effective<0?' − ':' + ')+Math.abs(effective);
    const ready=c.picked.length===2;
    return stage(tx('目標係數','Target coefficient')+'　'+variable+'　→　'+A.number(c.target))+
      '<p>'+tx('將影響目標係數的兩項拖入下方，或逐一點選項及放置區。','Move both contributing terms below, or select each term and then the tray.')+'</p>'+
      row('('+token(0)+token(1)+token(2)+') '+(c.subtract?'−':' + ')+' ('+token(3)+token(4)+')')+
      row(receiver('contributors',c.picked.length?c.picked.map(i=>names[i]).join('　'):tx('放置相關項','Place contributing terms'),'target'))+
      (c.mistake?'<p class="wrong" role="status">'+tx('比較字母及指數。這一項對目標次數沒有貢獻。','Compare the variable and its power. This term does not contribute to the requested coefficient.')+'</p>':'')+
      (ready?stage(relation+' = '+A.number(c.target))+row(number('guess',tx('試填 p','Try p'),c.guess,-30,30))+
        (c.guess===null?'':stage(A.number(c.guess)+(effective<0?' − ':' + ')+Math.abs(effective)+' = '+A.number(c.guess+effective)+'　'+
        (c.guess+effective===c.target?tx('符合目標','Matches target'):tx('再與目標比較','Compare with the target again')))):'')+
      (c.shown?stage(relation+' = '+A.number(c.target)+'　⇒　'+R.variable('p')+' = '+A.number(c.target-effective)):'')+
      row(button('coeff-sign',c.subtract?tx('括號運算：減','Bracket operation: subtract'):tx('括號運算：加','Bracket operation: add'))+
        number('known',tx('括號內指定次數的係數','Coefficient inside the second bracket'),c.known,-9,9)+
        number('target',tx('目標係數','Target coefficient'),c.target,-12,12)+
        number('other',tx('一次項係數','Linear coefficient in first bracket'),c.other,1,9));
  }
  function addScene(){
    const example=sceneState();
    const first=M.show(example.terms);
    const formula=['addition','subtract'].includes(scene)?first+(scene==='addition'?' + (':' − (')+M.show(example.pending[0].map(x=>x.term))+')':
      scene==='nested'?first+' − [('+M.show(example.pending[0].map(x=>x.term))+') − ('+M.show(example.pending[1].map(x=>x.term))+')]':first;
    return stage(formula,true)+
      '<p class="tag">'+(scene==='group'?tx('把同類項拖到同一組，係數總和會更新。','Drag like terms into the same group to update its coefficient sum.'):
        tx('把同類項互相拖疊即可合併。係數和為零時，兩項抵消。','Drop one like term onto another. A coefficient sum of zero cancels both terms.'))+'</p>'+
      (['addition','subtract','nested'].includes(scene)?sourceBrackets():'')+tray();
  }
  function axes(){
    const [left,right]=state.factors;
    const cells=[];
    for(let a=0;a<left.length;a++){
      cells.push(object('left:'+a,A.display(left[a],true),'axis card term-card'));
      for(let b=0;b<right.length;b++){
        const key=a+':'+b, done=state.done.includes(key);
        cells.push(receiver('cell:'+key,done?A.display(M.multiply(left[a],right[b])):'×','cell card term-card'));
      }
    }
    return '<div class="product-grid" style="--cols:'+(right.length+1)+'"><span></span>'+right.map((t,i)=>object('top:'+i,A.display(t,true),'axis card term-card')).join('')+
      cells.join('')+'</div>';
  }
  function multiplyScene(){
    const [a,b]=state.factors;
    const formula=scene==='square'?M.literal(M.square(L(...a))):M.literal(M.product(L(...a),L(...b)));
    return stage(formula,true)+
      '<p class="tag">'+tx('把左側項拖到上方項或對應格。完整分配可把左側項拖到右方工作區。','Drag a left term onto a top term or matching cell. In full mode, drop a left term in the distribution area.')+'</p>'+
      axes()+row(receiver('distribute-zone',tx('分配區','Distribution area'))+button('fill',tx('填滿乘積','Fill all products')))+
      tray();
  }
  function drawArea(){
    const {width,height,split}=area;
    const x=split, y=width-split, scale=23;
    const X=v=>30+v*scale;
    const y0=45, bottom=y0+height*scale;
    return '<svg class="algebra-figure" viewBox="0 0 365 225" role="group" aria-label="'+tx('可拖分割線的長方形','Rectangle with draggable divider')+'">'+
      '<rect x="30" y="'+y0+'" width="'+x*scale+'" height="'+height*scale+'" fill="#b9e2db"/>'+
      '<rect x="'+X(x)+'" y="'+y0+'" width="'+y*scale+'" height="'+height*scale+'" fill="#c5ddf2"/>'+
      '<rect x="30" y="'+y0+'" width="'+width*scale+'" height="'+height*scale+'" fill="none" stroke="#1a4357" stroke-width="2"/>'+
      '<line class="split" data-divider tabindex="0" role="slider" aria-label="'+tx('分割位置','Divider position')+'" aria-valuemin="1" aria-valuemax="'+(width-1)+'" aria-valuenow="'+split+
      '" x1="'+X(x)+'" x2="'+X(x)+'" y1="'+y0+'" y2="'+bottom+'" stroke="#096d62" stroke-width="12"/>'+
      '<g class="math-label" font-size="14" text-anchor="middle" fill="#172943" pointer-events="none"><text x="'+X(x/2)+'" y="32">'+x+' (<tspan class="math-variable">x</tspan>)</text>'+
      '<text x="'+X((width+x)/2)+'" y="32">'+y+' (<tspan class="math-variable">y</tspan>)</text><text x="16" y="'+(y0+height*scale/2)+'">'+height+'</text></g></svg>';
  }
  function areaResult(){
    const {split,width,height}=area;
    return areaStage?height+' × ('+split+' + '+(width-split)+') = '+height*split+' + '+height*(width-split)+' = '+height*width:'';
  }
  function areaScene(){
    const slider=(key,title,min,max)=>'<label class="range-row">'+title+'<input data-area="'+key+'" type="range" min="'+min+'" max="'+max+'" value="'+area[key]+'"><span data-read="'+key+'">'+area[key]+'</span></label>';
    return '<p>'+tx('拖動分割線。固定長和闊時，兩部分的面積如何改變？','Drag the divider. With fixed width and height, what happens to the two areas?')+'</p>'+
      '<div class="columns"><div>'+stage(areaStage>=2?'<i>k</i>(<i>x</i> + <i>y</i>) = <i>kx</i> + <i>ky</i>':'<i>k</i>(<i>x</i> + <i>y</i>)')+
      '<div data-area-svg>'+drawArea()+'</div></div><div><div class="math algebra-result" data-area-result>'+areaResult()+'</div>'+
      slider('width',tx('闊','Width'),3,13)+slider('height',tx('高','Height'),1,6)+
      slider('split',tx('分割位置','Divider position'),1,area.width-1)+'</div></div>';
  }
  function explore(){
    const choices=section===2?['group','combine','addition','subtract','nested','coefficient']:['monomial','distribute','grid','square','area'];
    const controls=button('example',tx('換示例','New example'))+button('reset',tx('重設','Reset'))+
      button('undo',tx('復原','Undo'),disabled(!history.length))+button('redo',tx('重做','Redo'),disabled(!future.length))+
      (scene==='coefficient'?button('coeff-show',state.coefficient.shown?tx('隱藏解','Hide solution'):tx('揭示解','Reveal solution')):scene==='area'?button('area-reveal',[
        tx('揭示兩部分的面積','Reveal component areas'),tx('揭示分配律','Reveal the distributive law'),tx('隱藏面積關係','Hide area relationship')][areaStage],active(areaStage>0)):
        button('hide',hidden?tx('顯示結果','Show result'):tx('隱藏結果','Hide result'),active(!hidden)))+
      (['addition','subtract','nested','distribute'].includes(scene)?button('manual',manual?tx('逐項模式','One term at a time'):tx('整組模式','Whole group'),active(manual)):'');
    return '<nav class="module-tabs" aria-label="'+tx('互動模組','Lab modules')+'">'+choices.map(s=>button('scene:'+s,l(scenes[s]),active(scene===s))).join('')+'</nav>'+row(controls)+
      (scene==='area'?areaScene():scene==='coefficient'?coefficientScene():section===2?addScene():multiplyScene());
  }
  function practice(filtersOpen){
    const types=practiceTypes();
    const label=tx('題型','Question type');
    const difficulty=shell.difficulty(lang,level,(key,name,on)=>button('level:'+key,name,active(on)));
    const typeSelect='<label>'+label+'<select data-type>'+types.map(k=>'<option value="'+k+'" '+(k===type?'selected':'')+'>'+kTitle(k)+'</option>').join('')+'</select></label>';
    const nextQuestion=button('next',tx('換一題','New question'));
    const filters=section?difficulty+row(typeSelect+nextQuestion):
      '<details class="review-generator-filters"'+(filtersOpen?' open':'')+'><summary>'+tx('練習篩選','Practice filters')+'</summary>'+difficulty+typeSelect+'</details>'+row(nextQuestion);
    return filters+
      '<h2>'+l(q.prompt)+'</h2>'+stage(Q.question(q))+
      (q.values?stage(R.variable('x')+' = '+A.number(q.values.x)+', '+R.variable('y')+' = '+A.number(q.values.y)):'')+
      (q.build?'<p>'+tx('x 的係數是 ','The coefficient of x is ')+A.number(q.target)+'.</p>':'')+
      (q.mode==='choice'?row(button('answer:yes',tx('是','Yes'),active(response===true))+button('answer:no',tx('否','No'),active(response===false))):
        '<label>'+tx('答案','Answer')+'<input class="algebra-answer math-input" data-answer autocomplete="off" spellcheck="false"></label>'+
        (q.mode==='expression'?'<p class="tag">'+tx('可用 x^2 或 x² 輸入次方。請先合併同類項。','Enter powers with x^2 or x². Collect like terms before submitting.')+'</p>':''))+
      row(button('submit',tx('提交','Submit'),'class="primary"'))+(finished?'<div id="feedback">'+feedback()+'</div>':'');
  }
  const titles={
    degree:['多項式次數','Degree'],substitution:['代入求值','Substitution'],like:['同類項','Like terms'],combine:['合併與抵消','Collect or cancel'],
    addition:['多項式加法','Addition'],subtraction:['多項式減法','Subtraction'],nested:['嵌套括號','Nested brackets'],
    unknownAdd:['加減中的未知係數','Unknown coefficient in subtraction'],monomial:['單項式乘積','Monomial product'],
    distribute:['分配律','Distribution'],grid:['二項式乘法','Binomial multiplication'],square:['二項式平方','Binomial square'],
    mixed:['混合運算','Mixed operations'],unknownMultiply:['乘法中的未知係數','Unknown coefficient in multiplication']
  };
  const kTitle=k=>l(titles[k]);
  function feedback(){
    const good=Q.grade(q,response);
    let explanation='';
    if(q.build) explanation=stage(A.number(q.intercept)+' '+(q.slope>0?'+ ':'− ')+Math.abs(q.slope)+'<i>k</i> = '+A.number(q.target)+' ⟹ <i>k</i> = '+A.number(q.answer));
    else if(q.mode==='expression'){
      const terms=M.raw(q.node);
      explanation='<p>'+ (q.section===2?tx('先移除括號，保留每項的正負號，再合併同類項。','Remove brackets, keeping each sign with its term, then collect like terms.'):
        tx('先列出每個乘積，再合併變數及指數相同的項。','List every product, then collect terms with identical variables and indices.'))+
        '</p>'+stage(M.show(terms)+' = '+M.show(q.answer));
      if(!good&&!M.parseExpanded(response))explanation='<p>'+tx('請輸入已展開、已合併的式子。','Enter an expanded expression with like terms collected.')+'</p>'+explanation;
    }
    else if(q.type==='degree')explanation=stage(q.terms.map(t=>t.x+' + '+t.y+' = '+A.degree(t)).join('　;　'))+stage(tx('最高次數','Highest degree')+' = '+q.answer);
    else if(q.type==='substitution')explanation=stage(A.expression(q.terms,q.values)+' = '+A.number(q.answer));
    else explanation='<p>'+tx('比較每個變數各自的指數。只改變變數次序，兩項仍然同類。','Compare the index of each variable. Reversing the variable order preserves like terms.')+'</p>';
    return '<output class="'+(good?'good':'wrong')+'" aria-live="polite">'+(good?tx('正確。','Correct.'):tx('再核對以下解法。','Check the steps below.'))+'</output>'+explanation;
  }
  function render(focus){
    const current=section?section-1:3;
    const modes=section?'<div class="module-tabs">'+button('mode:explore',tx('課堂探索','Classroom'),active(mode==='explore'))+
      button('mode:practice',tx('獨立練習','Practice'),active(mode==='practice'))+'</div>':'';
    const filtersOpen=root.querySelector('.review-generator-filters')?.open;
    const body=modes+shell.card(mode==='practice'?practice(filtersOpen):explore(),mode==='practice');
    root.innerHTML=shell.shell({chapter,index:current,lang,body,
      languageButton:(key,label,on)=>button('language:'+key,label,active(on))});
    if(!section)window.ChapterReview?.attach(root.querySelector('.lab-practice'),6,lang,chapter.paths.slice(0,-1).map((path,i)=>[path,chapter.titles[i]]));
    const input=root.querySelector('[data-answer]');
    if(input)input.value=response;
    if(focus)Array.from(root.querySelectorAll('[data-action]')).find(el=>el.dataset.action===focus)?.focus({preventScroll:true});
  }
  function group(from,to){
    const [a,i]=from.split(':'),[b,j]=to.split(':');
    if(a!=='term')return;
    const t=state.terms[i], target=b==='pile'?state.piles[j]?.[0]:state.terms[j];
    if(!t||from===to)return;
    if(to==='new-pile'){change(s=>s.piles.push(s.terms.splice(i,1)));return;}
    if(!target)return;
    if(!M.like(t,target)){state.error=true;selected=null;render();return;}
    change(s=>{
      s.terms.splice(i,1);
      if(b==='pile')s.piles[j].push(t);
      else{
        s.terms.splice(Number(j)-(Number(i)<Number(j)?1:0),1);
        s.piles.push([target,t]);
      }
      s.trace=['combine',target,t,M.combine(target,t)];
    });
  }
  function merge(from,to){
    const i=Number(from.split(':')[1]),j=Number(to.split(':')[1]);
    const a=state.terms[i],b=state.terms[j];
    if(i===j||!a||!b)return;
    const total=M.combine(b,a);
    if(!total){state.error=true;selected=null;render();return;}
    change(s=>{
      s.terms=s.terms.flatMap((t,k)=>k===i?[]:k===j?(total.n?[total]:[]):[t]);
      s.trace=['combine',b,a,total];
    });
  }
  function unbracket(from){
    const [,j,k]=from.split(':');
    const batch=j==='all'?state.pending.flat():state.pending[j]?.filter(item=>k===undefined||item.key===j+':'+k);
    if(!batch?.length)return;
    change(s=>{
      s.pending=s.pending.map(items=>items.filter(item=>!batch.includes(item)));
      s.terms.push(...batch.map(({term,sign})=>sign<0?M.negate(term):term));
      s.trace=null;
    });
  }
  function fill(keys){
    const [left,right]=state.factors;
    const missing=keys.filter(k=>!state.done.includes(k));
    if(!missing.length)return;
    change(s=>{
      for(const key of missing){
        const [i,j]=key.split(':');const a=left[i],b=right[j],t=M.multiply(a,b);
        s.done.push(key);s.terms.push(t);s.trace=['multiply',a,b,t];
      }
    });
  }
  function accepts(from,to){
    if(scene==='coefficient')return from.startsWith('source:')&&to==='contributors';
    if(from===to)return false;
    if(from.startsWith('term:')&&to.startsWith('term:')){
      return M.like(state.terms[Number(from.split(':')[1])],state.terms[Number(to.split(':')[1])]);
    }
    if(scene==='group'&&from.startsWith('term:')&&to.startsWith('pile:')){
      return M.like(state.terms[Number(from.split(':')[1])],state.piles[Number(to.split(':')[1])][0]);
    }
    if(scene==='group'&&from.startsWith('term:')&&to==='new-pile')return true;
    if(from.startsWith('bracket')&&to==='bracket-zone')return true;
    const [kind,i]=from.split(':'), [dest,j,k]=to.split(':');
    return kind==='left'&&(dest==='top'||dest==='cell'&&j===i||to==='distribute-zone'&&!manual)||
      kind==='top'&&(dest==='left'||dest==='cell'&&k===i);
  }
  function apply(from,to){
    if(from===to)return;
    if(from.startsWith('term:')&&/^(term:|pile:|new-pile)/.test(to)){
      if(scene==='group')group(from,to);
      else if(to.startsWith('term:'))merge(from,to);
      return;
    }
    if(!accepts(from,to))return;
    if(scene==='coefficient'){
      const i=Number(from.split(':')[1]);
      change(({coefficient:c})=>{
        c.mistake=i!==0&&i!==3;
        if(!c.mistake&&!c.picked.includes(i))c.picked.push(i);
      });
      return;
    }
    if(from.startsWith('bracket')){unbracket(from);return;}
    const [kind,i]=from.split(':'), [dest,j,k]=to.split(':');
    if(kind==='left'){
      if(dest==='top')fill([i+':'+j]);
      if(dest==='cell')fill([j+':'+k]);
      if(to==='distribute-zone')fill(state.factors[1].map((_,b)=>i+':'+b));
    }else if(kind==='top'){
      if(dest==='left')fill([j+':'+i]);
      if(dest==='cell')fill([j+':'+k]);
    }
  }
  AlgebraDrag.connect(root,{target:accepts,drop:apply});
  let areaPointer=null;
  function updateArea(){
    root.querySelector('[data-area-svg]').innerHTML=drawArea();
    root.querySelector('[data-area-result]').textContent=areaResult();
    for(const key of ['width','height','split'])root.querySelector('[data-read="'+key+'"]').textContent=area[key];
    const slider=root.querySelector('[data-area="split"]');
    slider.max=area.width-1;slider.value=area.split;
  }
  function pointArea(e){
    const rect=root.querySelector('.algebra-figure').getBoundingClientRect();
    area.split=Math.max(1,Math.min(area.width-1,Math.round(((e.clientX-rect.left)*365/rect.width-30)/23)));
    updateArea();
  }
  root.addEventListener('pointerdown',e=>{
    if(!e.target.closest('[data-divider]')||e.button!==0)return;
    e.preventDefault();
    areaPointer=e.pointerId;
    areaStart={...area};
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener('pointermove',e=>{if(e.pointerId===areaPointer)pointArea(e);});
  function saveArea(previous){
    if(previous&&Object.keys(area).some(k=>area[k]!==previous[k])){
      history.push(previous);future=[];
      root.querySelector('[data-action="undo"]').disabled=false;
      root.querySelector('[data-action="redo"]').disabled=true;
    }
  }
  root.addEventListener('pointerup',e=>{
    if(e.pointerId===areaPointer){areaPointer=null;pointArea(e);saveArea(areaStart);areaStart=null;}
  });
  root.addEventListener('pointercancel',()=>{
    if(areaPointer!==null&&areaStart){area=areaStart;updateArea();}
    areaPointer=null;areaStart=null;
  });
  root.addEventListener('keydown',e=>{
    if(e.target.hasAttribute('data-divider')&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();const before={...area};area.split=Math.max(1,Math.min(area.width-1,area.split+(e.key==='ArrowLeft'?-1:1)));updateArea();saveArea(before);
      root.querySelector('[data-divider]').focus();
    }
    if(e.key==='Enter'&&e.target.hasAttribute('data-answer'))root.querySelector('[data-action="submit"]').click();
  });
  root.addEventListener('input',e=>{
    if(e.target.hasAttribute('data-answer')){
      response=e.target.value;finished=false;root.querySelector('#feedback')?.remove();
    }
    if(e.target.dataset.area){
      if(!areaStart)areaStart={...area};
      area[e.target.dataset.area]=Number(e.target.value);
      area.split=Math.min(area.split,area.width-1);updateArea();
    }
  });
  root.addEventListener('change',e=>{
    if(e.target.dataset.coefficient){
      const el=e.target,field=el.dataset.coefficient;
      if(el.value===''&&field==='guess'){change(({coefficient:c})=>{c.guess=null;});return;}
      const value=el.valueAsNumber;
      if(!Number.isInteger(value)||!el.checkValidity()||field==='known'&&value===0){
        el.value=state.coefficient[field]??'';
        return;
      }
      change(({coefficient:c})=>{
        c[field]=value;
        if(field!=='guess'){c.shown=false;c.guess=null;}
      });
      return;
    }
    if(e.target.hasAttribute('data-type')){
      newQuestion(e.target.value);render();
      if(!section)root.querySelector('[data-type]').focus({preventScroll:true});
    }
    if(e.target.dataset.area){saveArea(areaStart);areaStart=null;}
  });
  root.addEventListener('click',e=>{
    const action=e.target.closest('[data-action]')?.dataset.action;
    if(!action)return;
    const [id,...args]=action.split(':'),key=args.join(':');
    if(id==='language'){lang=key;shell.save(key);}
    if(id==='mode'){mode=key;selected=null;}
    if(id==='scene'){scene=key;reset();}
    if(id==='coeff-show'){state.coefficient.shown=!state.coefficient.shown;}
    if(id==='coeff-sign'){change(({coefficient:c})=>{c.subtract=!c.subtract;c.shown=false;c.guess=null;});return;}
    if(id==='manual'){manual=!manual;selected=null;}
    if(id==='hide')hidden=!hidden;
    if(id==='area-reveal')areaStage=(areaStage+1)%3;
    if(id==='undo'||id==='redo'){timeTravel(id==='undo');return;}
    if(id==='reset')reset();
    if(id==='example'){index++;reset();}
    if(id==='fill'){fill(state.factors[0].flatMap((_,a)=>state.factors[1].map((__,b)=>a+':'+b)));return;}
    if(id==='object'||id==='receiver'){
      if(selected&&selected!==key){const from=selected;selected=null;apply(from,key);}
      else selected=id==='object'&&selected!==key?key:null;
    }
    if(id==='level'&&level!==Number(key)){level=Number(key);newQuestion();}
    if(id==='next')newQuestion(type);
    if(id==='answer'){response=key==='yes';finished=false;}
    if(id==='submit'&&(typeof response==='boolean'||typeof response==='string'&&response.trim()))finished=true;
    render(action);
  });
  render();
})();
