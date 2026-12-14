(() => {
  'use strict';
  const {T,lesson}=S1FoundationUI, R=MathRenderer, N=SchoolNumbers, S=SignedScoreCards;
  const host=document.createElement('section');
  host.className='foundation-model lab-panel lab-workspace scores';
  lesson.append(host);
  const init=()=>({op:'×',a:-3,b:-2,moved:[],prediction:null,dividend:6,trialNumerator:1,trialDenominator:1,
    base:3,exp:2,inside:true,form:0,step:0});
  let s=init(), level=0, tested=false, pick=null, past=[],future=[],wrong=false,gesture=null;
  const signed=x=>x>0?'+'+x:String(x).replace('-','−');
  const plain=x=>String(x).replace('-','−');
  const fraction=(n,d)=>R.number(...N.frac(n,d).map(Number));
  const btn=(key,text,attr='')=>'<button type="button" data-model="'+key+'" '+attr+'>'+text+'</button>';
  const active=on=>'aria-pressed="'+on+'"';
  const pickOp=()=>'<select data-parameter="op" aria-label="'+T('活動','Activity')+'">'+[
    ['×','得分卡','Score cards'],['÷','用乘法驗商','Check a quotient'],['power','負號與冪','Signs and powers'],['mixed','混合運算','Mixed operations']
  ].map(([k,z,e])=>'<option value="'+k+'" '+(s.op===k?'selected':'')+'>'+T(z,e)+'</option>').join('')+'</select>';
  const field=(k,min,max,label,sign=false)=>'<label class="score-field">'+label+
    '<span><input type="range" data-parameter="'+k+'" min="'+min+'" max="'+max+'" value="'+s[k]+'">'+
    '<strong>'+ (sign?signed(s[k]):plain(s[k]))+'</strong></span></label>';
  const announce=html=>'<div class="info math" aria-live="polite">'+html+'</div>';
  const modes=()=>s.op==='×'?[[ '揭示改變量','Show change'],['比較跨零規律','Compare across zero']]:
    s.op==='÷'?[['揭示商','Show quotient']]:s.op==='power'?[['展開因子','Show factors'],['揭示結果','Show results']]:[['揭示結果','Show result']];
  function controls() {
    const stages=modes();
    return '<div class="score-actions">'+
      (level<stages.length?btn('reveal',T(...stages[level]),'class="primary"'):'')+
      (level?btn('conceal',T('收起推論','Hide reasoning')):'')+'</div>';
  }
  function bars(){
    const r=gesture?.chart ? gesture.max : Math.max(4,Math.abs(s.b));
    let cols='';
    for(let k=-r;k<=r;k++){
      const y=k*s.a;
      const amount=Math.abs(y)*33/(r*6);
      cols+=btn('bar:'+k,'<span class="metric">'+signed(y)+'</span><i style="height:'+amount+'%;'+
        (y>=0?'bottom:50%':'top:50%')+'"></i><strong>'+signed(k)+'</strong>',
        'class="bar '+(y<0?'below':'')+'" '+active(s.b===k)+' aria-label="('+signed(s.a)+') × ('+signed(k)+') = '+signed(y)+'"');
    }
    return '<div class="bar-panel"><p>'+T('拖過各欄。每增加一張，改變量相差多少？','Scrub across the bars. How does one more card affect the change?')+'</p>'+
      '<div class="chart-label">'+T('改變量','Score change')+'</div><div class="score-chart" data-product-pattern>'+cols+'</div>'+
      '<div class="chart-label">'+T('有向張數','Signed count')+'</div></div>';
  }
  function score(){
    const {a,b:k,moved,prediction}=s, m=S.handModel(a,k,moved);
    const removal=k<0, done=moved.length===Math.abs(k);
    const card=(id,live)=>live?btn('score:'+id,signed(a),'class="score-card math" data-object="score:'+id+'" '+active(pick===id)):
      '<span class="score-card math">'+signed(a)+'</span>';
    function tray(isHand){
      const ids=isHand?m.hand:m.reserve, receiving=isHand!==removal;
      return '<div class="score-tray'+(receiving?' receiver':'')+'" '+(receiving?'data-receiver="score-target"':'')+'>'+
        '<strong>'+T(isHand?'手牌':'牌堆',isHand?'Hand':'Stock')+'</strong><div class="score-cards">'+
        (isHand&&!removal?card(-1,false):'')+ids.map(id=>card(id,!receiving&&!done)).join('')+'</div>'+
        (receiving?btn('score-target',T(isHand?'放入手牌':'放回牌堆',isHand?'Add to hand':'Return to stock'),done?'disabled':''):'')+'</div>';
    }
    const predicted=[[-1,'下降','Falls'],[0,'不變','Unchanged'],[1,'上升','Rises']].map(([v,z,e])=>
      btn('predict-score:'+v,T(z,e),active(prediction===v))).join('');
    const explain=prediction!==null&&done?'<p data-score-prediction>'+T(prediction===Math.sign(m.change)?'與預測相符。':'比較開始及現在的分數。',
      prediction===Math.sign(m.change)?'This matches the prediction.':'Compare the starting and current scores.')+'</p>':'';
    const equation='('+signed(a)+') × ('+signed(k)+')';
    const evidence=level?announce(T('目前改變','Change so far')+'　'+plain(m.score)+' − ('+plain(m.initialScore)+') = '+signed(m.change)+
      '<br>'+T('完成時','After all moves')+'　'+equation+' = '+signed(a*k)):'';
    return ['<div class="score-challenge"><b>'+T((removal?'取走':'加入')+Math.abs(k)+'張得分卡',(removal?'Remove ':'Add ')+Math.abs(k)+(Math.abs(k)===1?' card':' cards'))+
      '</b><span class="math">'+equation+'</span></div><div class="score-trays">'+tray(true)+tray(false)+'</div>'+
      '<output data-score-tally>'+T('已移動','Moved')+' '+moved.length+' / '+Math.abs(k)+'　·　'+T('原來','Start')+' '+signed(m.initialScore)+'　·　'+T('現在','Now')+' '+signed(m.score)+'</output>'+
      S.cardLine(a,k,moved)+explain+(level===2?bars():''),
      '<h2>'+T('總分會怎樣變？','How will the score change?')+'</h2><div class="score-actions">'+predicted+'</div>'+
      field('a',-6,6,T('每張得分','Points per card'),true)+field('b',-6,6,T('有向張數','Signed card count'),true)+controls()+evidence];
  }
  function quotient(){
    const {a,trialNumerator:n,trialDenominator:b,dividend:d}=s;
    const q=S.trial(a,n,b,d),v=q.n/b;
    const lo=Math.min(0,v,d),hi=Math.max(0,v,d);
    const pos=x=>hi===lo?50:10+80*(x-lo)/(hi-lo);
    const exact=fraction(q.n,b),attempt=fraction(n,b);
    const zone=(type,where,label)=>'<div class="q-track '+type+'"><b>'+label+'</b><span class="q-ray" style="left:'+Math.min(pos(0),pos(where))+'%;width:'+Math.abs(pos(0)-pos(where))+'%"></span>'+
      '<i style="left:'+pos(where)+'%"></i></div>';
    const answer=q.unique?plain(d)+' ÷ ('+plain(a)+') = '+fraction(d,a)+'<br>('+plain(a)+') × ('+fraction(d,a)+') = '+plain(d):
      T(d===0?'任何數乘 0 都是 0，商不唯一，除法沒有定義。':'沒有數乘 0 可得這個目標，除法沒有定義。',
        d===0?'Every number times zero is zero. There is no unique quotient. Division is undefined.':'None produces this change. Division by zero is undefined.');
    return ['<div class="q-prompt math">'+plain(d)+' ÷ ('+plain(a)+') = □</div>'+
      '<div class="q-comparison"><span class="q-zero" style="left:'+pos(0)+'%">0</span>'+
      zone('goal',d,T('目標','Target')+'　'+signed(d))+zone('product',v,T('試算','Trial')+'　<span class="math">('+plain(a)+') × ('+attempt+') = '+exact+'</span>')+'</div>'+
      btn('test-quotient',T('用乘法核對','Check by multiplication'))+
      (tested?'<output class="math" data-score-check>('+plain(a)+') × ('+attempt+') = '+exact+(q.hit?' = ':' ≠ ')+plain(d)+'</output>':''),
      '<h2>'+T('哪個倍數能到達目標？','Which multiplier reaches the target?')+'</h2>'+
      field('a',-6,6,T('除數','Divisor'))+field('dividend',-36,36,T('目標改變量','Target change'))+
      field('trialNumerator',-36,36,T('試算分子','Trial numerator'))+field('trialDenominator',1,6,T('試算分母','Trial denominator'))+
      controls()+(level?announce(answer):'')];
  }
  function power(){
    const {base:a,exp:e,inside}=s;
    const mark=btn('sign','−','class="sign" data-object="sign" aria-label="'+T('移動負號','Move the minus')+'"');
    const place=side=>inside===side?mark:btn('place','','class="sign-drop" data-receiver="place" aria-label="'+T('把負號移到這裏','Move minus here')+'"');
    const formula=side=>R.power(side?'(−'+a+')':'−'+a,e);
    const expanded=side=>(side?'':'−(')+Array(e).fill(side?'(−'+a+')':a).join(' × ')+(side?'':')');
    const row=side=>'<div class="math">'+formula(side)+' = '+expanded(side)+(level>1?' = '+plain(S.negativePower(a,e,side)):'')+'</div>';
    return ['<p>'+T('把負號拖到另一個位置，或點按負號。','Drag the minus to the other position or tap it.')+'</p>'+
      '<div class="power-stage math">'+place(false)+'<span>(</span>'+place(true)+a+'<span>)</span><sup>'+e+'</sup></div>'+
      '<div class="q-prompt math">'+formula(inside)+'</div>'+(level?'<div class="factor-lines">'+row(inside)+row(!inside)+'</div>':''),
      '<h2>'+T('負號也會重複嗎？','Does the minus sign repeat?')+'</h2>'+
      field('base',1,6,T('底數大小','Magnitude'))+field('exp',1,5,T('指數','Index'))+controls()+
      (level===2?announce(e%2?T('括號內有奇數個負因子，配對後還餘一個。','An odd number of negative factors leaves one unpaired.'):
        T('括號內的負因子可兩兩配對。括號外的負號只出現一次。','The negative factors pair up. A minus outside appears only once.')):'')];
  }
  function mixed(){
    const {a,b,form,step}=s;
    const base=form?[a,3,3,b]:[a,b,3], signs=form?['×','÷','×']:['−','×'];
    const path=form?[0,0,0]:[1,0], rows=[];
    for(let i=0;i<=path.length;i++){
      const display=base.map((v,j)=>(j?(step===i?btn('calc:'+ (j-1),signs[j-1]):' '+signs[j-1]+' '):'')+
        (base.length===1?plain(v):'('+signed(v)+')')).join('');
      if(i<=step)rows.push('<div class="math">'+(i?'= ':'')+display+'</div>');
      if(i===path.length)break;
      const j=path[i],u=base[j],v=base[j+1];
      base.splice(j,2,signs[j]==='×'?u*v:signs[j]==='÷'?u/v:u-v);signs.splice(j,1);
    }
    return ['<div class="signed-steps">'+rows.join('')+'</div>'+(wrong?'<div role="status" class="wrong">'+
      (form?T('同級乘除從左至右。','Multiply and divide from left to right.'):T('先算乘積，才從第一個數減去這一組。','Find the product before subtracting this group.'))+'</div>':''),
      '<h2>'+T('哪個符號可以先算？','Which operation comes first?')+'</h2>'+
      '<div class="score-actions">'+btn('form:0',T('減去乘積','Subtract a product'),active(!form))+btn('form:1',T('同級乘除','Same rank'),active(form===1))+'</div>'+
      field('a',-6,6,T('第一個數','First number'))+field('b',-6,6,T(form?'最後的乘數':'第二個數',form?'Last multiplier':'Second number'))+
      controls()+(level?announce('= '+plain(base[0])):'')];
  }
  function render(){
    const focus=document.activeElement?.dataset?.model;
    const [art,tools]=({'×':score,'÷':quotient,power,mixed})[s.op]();
    host.innerHTML='<div class="score-header" data-classroom-activity="'+s.op+'">'+pickOp()+'<div class="score-actions">'+
      btn('undo',T('復原','Undo'),past.length?'':'disabled')+btn('redo',T('重做','Redo'),future.length?'':'disabled')+
      btn('reset',T('重設','Reset'))+'</div></div><div class="score-grid">'+
      '<div class="score-paper">'+art+'</div><div class="score-tools">'+tools+'</div></div>';
    if(focus)host.querySelector('[data-model="'+focus+'"]')?.focus({preventScroll:true});
  }
  function remember(before){
    past.push(before);if(past.length>60)past.shift();future=[];
  }
  function change(patch){
    remember(s);s={...s,...patch};pick=null;wrong=false;render();
  }
  function assign(key,value) {
    if(s[key]===value)return;
    const next={...s,[key]:value};
    if(key==='op'){
      if(value==='÷')next.dividend=s.a*s.b;
      level=0;tested=false;
    }
    if(['a','b'].includes(key)){
      next.moved=[];next.prediction=null;next.step=0;
    }
    if(s.op==='÷'&&['dividend','a'].includes(key))tested=false;
    if(key.startsWith('trial'))tested=false;
    if(!gesture)remember(s);
    s=next;pick=null;wrong=false;render();
  }
  function transfer(id){
    const m=S.handModel(s.a,s.b,s.moved);
    if(s.op==='×'&&s.moved.length<Math.abs(s.b)&&(s.b<0?m.hand:m.reserve).includes(id))change({moved:[...s.moved,id]});
  }
  const abortDrag=AlgebraDrag.connect(host,{
    target:(from,to)=>from==='sign'?to==='place':from.startsWith('score:')&&to==='score-target',
    drop:(from,to)=>{
      if(from==='sign'&&to==='place'){level=Math.max(level,1);change({inside:!s.inside});}
      if(from.startsWith('score:')&&to==='score-target')transfer(Number(from.slice(6)));
    }
  });
  host.addEventListener('click',e=>{
    const key=e.target.closest('[data-model]')?.dataset.model;
    if(!key)return;
    const [k,n]=key.split(':');
    if(k==='reset'){s=init();level=0;past=[];future=[];pick=null;tested=wrong=false;}
    if(k==='undo'||k==='redo'){
      const [from,to]=k==='undo'?[past,future]:[future,past];
      if(!from.length)return;
      to.push(s);const previous=from.pop();
      if(previous.op!==s.op)level=0;
      s=previous;tested=wrong=false;pick=null;
    }
    if(k==='predict-score')return change({prediction:+n});
    if(k==='score')pick=pick===+n?null:+n;
    if(k==='score-target'&&pick!==null)return transfer(pick);
    if(k==='test-quotient')tested=!tested;
    if(k==='reveal')level=Math.min(level+1,modes().length);
    if(k==='conceal')level=0;
    if(k==='bar')return assign('b',+n);
    if(k==='sign'||k==='place'){level=Math.max(level,1);return change({inside:!s.inside});}
    if(k==='form'){level=0;return change({form:+n,step:0});}
    if(k==='calc'){
      if(+n===(s.form?0:s.step===0?1:0))return change({step:s.step+1});
      wrong=true;
    }
    render();
  });
  host.addEventListener('input',e=>{
    const key=e.target.dataset.parameter;
    if(!key)return;
    assign(key,key==='op'?e.target.value:+e.target.value);
    host.querySelector('[data-parameter="'+key+'"]')?.focus({preventScroll:true});
  });
  function scrub(e){
    const {bounds,field,min,max}=gesture;
    const ratio=Math.max(0,Math.min(1,(e.clientX-bounds.left)/bounds.width));
    const v=Math.round(min+(max-min)*ratio);
    assign(field,v);
  }
  host.addEventListener('pointerdown',e=>{
    if(gesture||!e.isPrimary||e.button!==0)return;
    const el=e.target.closest('.score-chart,input[type=range]');
    if(!el)return;
    e.preventDefault();
    const bars=el.classList.contains('score-chart'),bounds=el.getBoundingClientRect();
    const lim=Math.max(4,Math.abs(s.b));
    const offset=bars?bounds.width/(2*(2*lim+1)):8;
    gesture={id:e.pointerId,s,level,tested,chart:bars,field:bars?'b':el.dataset.parameter,
      min:bars?-lim:+el.min,max:bars?lim:+el.max,bounds:{left:bounds.left+offset,width:bounds.width-offset*2}};
    host.setPointerCapture(e.pointerId);scrub(e);
  });
  host.addEventListener('pointermove',e=>{if(gesture?.id===e.pointerId)scrub(e);});
  host.addEventListener('pointerup',e=>{
    if(gesture?.id!==e.pointerId)return;
    const old=gesture.s;gesture=null;
    if(old!==s)remember(old);
    render();
  });
  function cancel(){
    abortDrag();
    if(!gesture)return;
    s=gesture.s;level=gesture.level;tested=gesture.tested;gesture=null;render();
  }
  host.addEventListener('pointercancel',cancel);
  host.addEventListener('lostpointercapture',e=>{if(e.target===host&&e.pointerId===gesture?.id)cancel();});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&(gesture||host.querySelector('.drag-source'))){e.preventDefault();cancel();}
  },true);
  document.addEventListener('foundation-language',()=>{cancel();render();});
  render();
})();
