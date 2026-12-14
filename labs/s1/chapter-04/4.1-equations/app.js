(() => {
  'use strict';
  const {lesson,T}=S1FoundationUI, M=EquationStudio, N=SchoolNumbers, R=MathRenderer;
  const {frac:F,calc:C,same}=N, X=R.variable('x');
  const host=document.createElement('section');
  host.className='foundation-model lab-panel lab-workspace eq-lab';
  lesson.append(host);
  const paper=()=>({eq:null,history:[],order:[false,false],k:'2',trial:'0',flipped:false});
  const classify=()=>({equal:true,square:null,second:false,numbers:false,placed:false,boxed:false,guess:null});
  const pan=()=>({balance:M.scale(),take:1,parts:2});
  const init=()=>({mode:'solve',index:0,g:M.starter(),...paper(),...classify(),...pan()});
  let s=init(),past=[],future=[],show={},issue='',edit=null;
  const names=()=>[
    T('兩步方程','Two steps'),T('兩邊都有未知數','Both sides'),T('相同字母','Repeated letter'),
    T('負係數','Negative coefficient'),T('未知數在右','Unknown on right'),
    T('整組分子','Grouped numerator'),T('括號','Brackets'),T('分裝飲品','Sharing drinks')
  ];
  const signed=n=>String(n).replace('-','−');
  const fmt=f=>(f[0]<0n?'−':'')+(f[1]===1n?String(M.abs(f)[0]):R.fraction(M.abs(f)[0],f[1]));
  const wrap=f=>f[0]<0n||f[1]!==1n?'('+fmt(f)+')':fmt(f);
  const span=html=>'<span class="math">'+html+'</span>';
  const row=html=>'<div class="eq-row">'+html+'</div>';
  const note=html=>'<small>'+html+'</small>';
  const btn=(key,label,opts='')=>'<button type="button" data-model="'+key+'" '+opts+'>'+label+'</button>';
  const press=on=>'aria-pressed="'+!!on+'"';
  const tab=(key,label)=>btn('mode:'+key,label,press(s.mode===key));
  const toggle=(key,z,e)=>btn(key,T(z,e),press(show[key]));
  const obj=(id,html,cls='',to='')=>btn(id,html,'data-object="'+id+'" class="'+cls+'" '+(to?'data-receiver="'+to+'"':''));
  const dest=(id,html,cls='')=>btn(id,html,'data-receiver="'+id+'" class="'+cls+'"');
  const menu=(key,title,items,value)=>'<label>'+title+'<select data-parameter="'+key+'">'+items.map(([v,t])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+t+'</option>').join('')+'</select></label>';
  const seq=(lo,hi,render=String)=>Array.from({length:hi-lo+1},(_,i)=>[i+lo,render(i+lo)]);
  const question=()=>menu('index',T('情境','Example'),names().map((n,i)=>[i,n]),s.index);
  const reversed=()=>s.mode==='identify'&&s.flipped;
  const source=()=>reversed()?M.swap(M.original(s.g)):M.original(s.g);
  const eq=()=>s.eq||source();
  const solution=()=>N.solve(source());
  const term=(v,letter,first=true)=>{
    const mag=M.abs(v);
    const sign=v[0]<0n?(first?'−':' − '):(first?'':' + ');
    if(letter&&mag[0]===1n&&mag[1]!==1n)return sign+R.fraction(letter,mag[1]);
    return sign+(letter&&same(mag,F(1))?'':fmt(mag))+letter;
  };
  function side(e,i,letter=X,constantFirst=false,decorate=(_,txt)=>txt){
    const a=e[i],b=e[i+1];
    let text='';
    for(const k of constantFirst?[i+1,i]:[i,i+1]){
      if(!e[k][0]&&(k===i||a[0]))continue;
      text+=decorate(k,term(e[k],k===i?letter:'',!text));
    }
    return text||'0';
  }
  const simple=e=>side(e,0)+' = '+side(e,2);
  // Reproduce the original group at the numerator or in brackets for every check.
  function givenSide(i,value,letter=X){
    const g=s.g,first=i===0;
    if(M.group(g)&&first){
      const inside=(value?wrap(value):letter)+(g.b?term(F(g.b),'',false):'');
      return g.kind==='times'?g.k+(value?' × ':'')+'('+inside+')':R.fraction(inside,g.k);
    }
    const e=M.original(g);
    if(!value)return side(e,i,letter,g.kind==='split'&&first||g.kind==='fraction'&&!first);
    const a=e[i],b=e[i+1];
    if(!a[0])return fmt(b);
    const scaled=same(M.abs(a),F(1))?wrap(value):
      M.abs(a)[0]===1n?R.fraction(wrap(value),a[1]):fmt(M.abs(a))+' × '+wrap(value);
    const initial=g.kind==='split'&&first||g.kind==='fraction'&&!first;
    if(initial&&b[0])return fmt(b)+(a[0]<0n?' − ':' + ')+scaled;
    return (a[0]<0n?'−':'')+scaled+(b[0]?term(b,'',false):'');
  }
  const given=(value=null)=> (reversed()?[2,0]:[0,2]).map(i=>givenSide(i,value)).join(value?' ≟ ':' = ');
  function parameters(){
    const g=s.g;
    const input=(key,label,lo,hi)=>'<label>'+label+'<input type="number" data-parameter="g-'+key+'" value="'+g[key]+'" min="'+lo+'" max="'+hi+'" step="1"></label>';
    const limit=s.mode==='identify'?30:50;
    if(g.kind==='volume')return '';
    return '<details class="eq-edit" '+(show.edit?'open':'')+'><summary>'+T('改寫原題','Edit givens')+'</summary>'+row(
      (M.group(g)?input('k',T('外層數','Outer number'),2,9):input('a',T('左係數','Left coefficient'),-9,9))+
      input('b',T('左常數','Left constant'),-limit,limit)+
      (M.group(g)?'':input('c',T('右係數','Right coefficient'),-9,9))+
      (g.kind==='fraction'?input('k',T('分母','Denominator'),2,9):'')+
      input('d',T('右常數','Right constant'),-limit,limit))+
      note(T('改原題會清除解題步驟。','Editing the givens clears the steps.'))+'</details>';
  }
  function numeric(key,label){
    const value=M.input(s[key]),step=key==='k'?1:.5;
    return '<div class="eq-input"><label>'+label+'<input type="text" autocapitalize="off" autocomplete="off" maxlength="12" data-parameter="'+key+'" value="'+R.escape(s[key])+'"></label>'+
      '<input type="range" aria-label="'+T('調整數值','Adjust value')+'" data-range="'+key+'" min="-6" max="6" step="'+step+'" value="'+(value?Number(value[0])/Number(value[1]):0)+'">'+
      (!value?'<small class="wrong">'+T('請用 −100 至 100 的數，分母不可為零。','Use a value from −100 to 100 with a non-zero denominator.')+'</small>':'')+'</div>';
  }
  function verify(t,final=true){
    if(!t)return '';
    const [l,r]=M.values(source(),t),correct=same(l,r);
    const order=reversed()?[2,0]:[0,2];
    const line=n=>span(givenSide(order[n],t)+' = '+fmt([l,r][n]));
    return '<div class="eq-check">'+
      (show.left||final?'<div>'+T('左邊','Left')+'　'+line(0)+'</div>':'')+
      (show.right||final?'<div>'+T('右邊','Right')+'　'+line(1)+'</div>':'')+
      (final?'<div class="'+(correct?'good':'wrong')+'">'+span(fmt(l)+(correct?' = ':' ≠ ')+fmt(r))+'　'+
        (correct?T('根是 ','Root ')+span(fmt(t))+'　'+T('解為 ','Solution ')+span(X+' = '+fmt(t)):
          T('這個值不符合原式。再試另一個值。','This value does not fit. Try another value.'))+'</div>':'')+'</div>';
  }
  const solutionPanel=()=>show.reveal?'<div class="info">'+T('原式驗算','Original check')+verify(solution())+'</div>':'';
  const reveal=()=>btn('reveal',show.reveal?T('收起解','Hide solution'):T('揭示解與驗算','Solution and check'),'class="primary"');
  const opText=(op,f,x=false)=>op+' '+(x?term(f,X):wrap(f));
  function historyLine(step){
    const before=step.before,sub=step.variable;
    const decorated=i=>{
      if(step.swap)return side(before,i);
      const text=step.group?givenSide(i):side(before,i);
      const grouped=['×','÷'].includes(step.op);
      return (grouped?'('+text+')':text)+' <mark>'+opText(step.op,step.value,sub)+'</mark>';
    };
    return (step.swap?note(T('左右對調','Swap sides')):span(decorated(0)+' = '+decorated(2)))+
      '<div>'+span(simple(step.after))+'</div>';
  }
  function solve(){
    const e=eq(),group=!s.eq&&M.group(s.g);
    const renderSide=i=>{
      const slot=i/2;
      const card=(k,text)=>e[k][0]?obj('term:'+k,text,'eq-tile math '+(k%2?'eq-unit':'eq-unknown'),'side:'+slot):text;
      const html=group&&!i?obj('outer',givenSide(0),'eq-tile math eq-unknown','side:0'):
        side(e,i,X,s.order[slot]!==Boolean(!s.eq&&(s.index===2&&!i||s.index===4&&i)),card);
      return '<div class="eq-side math" data-receiver="side:'+slot+'">'+html+'</div>';
    };
    const last=s.history.at(-1);
    const factors=group?obj('unwrap',opText(s.g.kind==='times'?'÷':'×',F(s.g.k)),'eq-operator math'):
      [0,2].filter(i=>e[i][0]&&!same(e[i],F(1))).map(i=>obj('factor:'+i,opText('÷',e[i]),'eq-operator math')).join('');
    const k=M.input(s.k),t=M.input(s.trial);
    const whole='<div class="eq-main">'+renderSide(0)+dest('both','=','eq-equal math')+renderSide(2)+'</div>';
    const step=last&&show.why?'<div class="eq-proof">'+historyLine(last)+'</div>':'';
    const log=s.history.length>1?'<details class="eq-log" '+(show.log?'open':'')+'><summary>'+T('所有步驟','All steps')+' · '+s.history.length+'</summary>'+
      s.history.map(h=>'<div>'+historyLine(h)+'</div>').join('')+'</details>':'';
    const zero=issue==='erased'?'<div class="eq-proof">'+span('0 = 0')+'　'+T('乘零後任何值都成立。用原式試兩個值。','After multiplying by zero every value fits. Test two in the original.')+
      numeric('trial',span(X))+verify(t)+note(T('原來不成立的值也通過了，這一步不能還原。','A non-root now passes too. This step cannot be reversed.'))+'</div>':'';
    const board=(s.g.kind==='volume'?note(volumePrompt()):'')+(last?note(T('原式','Original'))+span(given()):'')+whole+
      '<div class="eq-drop">'+dest('side:0',T('移到左邊','Move left'))+dest('side:1',T('移到右邊','Move right'))+'</div>'+
      note(T('把帶符號的項拖到另一邊，或點一下移項。','Drag a signed term across or tap to move it.'))+
      (factors?row(note(T('兩邊同做','Both sides'))+factors):'')+
      '<div data-preview aria-live="polite"></div>'+step+log+zero;
    const tools=question()+'<h2>'+T('怎樣改寫，才能保留原來的解？','Which moves keep the same solution?')+'</h2>'+
      numeric('k',T('運算數','Value'))+
      row(['+','−','×','÷'].map(op=>obj('eq:'+op,op+' '+(k?wrap(k):'□'),'math eq-operator')).join(''))+
      note(T('把運算拖到等號，或點一下同時改兩邊。','Drag an operation to = or tap to apply to both sides.'))+
      row(btn('swap',T('左右對調','Swap sides'))+toggle('why','兩邊同做的步驟','Show both sides'))+
      row(reveal()+toggle('verify','驗根','Test a root'))+
      (show.verify&&issue!=='erased'?numeric('trial',span(X))+verify(t):'')+solutionPanel()+parameters();
    return [board,tools];
  }
  function identification(){
    const e=source(),indices=reversed()?[2,0]:[0,2];
    if(!s.equal)indices.pop();
    const letters=indices.filter(i=>M.original(s.g)[i][0]);
    const missing=s.g.kind==='volume'&&!s.boxed;
    const both=letters.length===2,multi=both&&s.second&&!s.numbers;
    const squared=letters.includes(s.square)&&!s.numbers;
    const type=!s.equal?0:s.numbers?3:multi||squared?2:1;
    return {e,indices,letters,missing,both,multi,squared,type};
  }
  const volumePrompt=()=>T('原有若干毫升飲品，加 18 mL，平分 3 份，每份 14 mL。用哪個符號代表原有容量？','Add 18 mL to a drink and share it equally into three 14 mL portions. Which symbol represents the initial amount?');
  function identify(){
    const {indices,letters,missing,both,multi,squared,type}=identification(),t=M.input(s.trial);
    const categories=[T('代數式','Expression'),T('一元一次方程','Linear in one unknown'),T('其他方程','Other equation'),T('沒有未知數','No unknown')];
    const visible=s.guess!==null||show.classification;
    const letter=i=>{
      const sym=s.second&&i===2?R.variable('y'):X;
      const base=missing?'□':s.square===i?R.power(sym,2):sym;
      return '<span class="eq-letter" data-receiver="letter:'+i+'">'+(visible&&(multi||squared)?'<mark>'+base+'</mark>':base)+'</span>';
    };
    const lhs=indices.map(i=>'<span>'+givenSide(i,s.numbers?F(2):null,letter(i))+'</span>');
    if(s.numbers&&s.square!==null){
      const at=indices.indexOf(s.square);
      if(at>=0)lhs[at]='<span>'+givenSide(s.square,null,'('+R.power(2,2)+')')+'</span>';
    }
    const sign=obj('equal',visible&&type===1?'<mark>=</mark>':'=','eq-equal math');
    const statement=lhs.join(sign);
    const why=[
      T('這裡沒有等號，不能判斷哪個值令兩邊相等。','There is no equality to test.'),
      T('有等號，只有一個未知數，最高次是 1。','An equality with one unknown of degree one.'),
      multi?T('有兩個不同的未知數，代入一個值並不足夠。','There are two unknowns. One value will not check both.'):
        T('未知數有平方，因此不是一次。','The square raises the degree above one.'),
      T('只剩數字，可判斷等號是否成立，沒有未知數要求。','Only numbers remain. Check the statement for truth.')
    ];
    const prompt=s.g.kind==='volume'?volumePrompt():
      T('右邊就是答案嗎？同一個字母出現兩次，算幾個未知數？','Is the right side the answer? If a letter appears twice, how many unknowns are there?');
    const board=note(prompt)+'<div class="eq-main">'+statement+'</div>'+
      (missing?row(obj('box',X,'eq-unknown math')+note(T('把 x 放到空格。','Place x in the box.'))):
        row(obj('classify',T('拖動整式','Drag the expression'))+
          (s.equal?dest('remove-sign',T('移走等號和右式','Remove = and RHS')):btn('equal',T('補回等號和右式','Restore equality')))+
          (!s.numbers&&letters.length?obj('square',R.power(X,2),'eq-unit math'):'')+
          (both&&!s.numbers?btn('second',s.second?T('改回 x','Restore x'):s.flipped?T('把左式的 x 換成 y','Change the left x to y'):T('把右式的 x 換成 y','Change the right x to y')):'')+
          (s.equal?btn('swap',T('左右對調','Swap sides'))+btn('numbers',s.numbers?T('恢復未知數','Restore unknown'):T('用 2 取代字母','Use 2 for the letters')):''))+
        note(T('把整式拖到分類，或直接點選分類。','Drag to a category or tap the category.'))+
        row(categories.map((title,i)=>dest('category:'+i,title,s.guess===i?i===type?'right-answer':'wrong-answer':'')).join(''))+
        (visible?'<div class="eq-proof">'+(s.guess===null?'':s.guess===type?'✓ ':T('再觀察。','Look again. '))+categories[type]+' · '+why[type]+'</div>':''))+
      (s.placed&&t&&type===1?'<div class="eq-proof">'+note(T('代入原式','Substitution'))+span(given(t))+verify(t,show.verdict)+'</div>':'');
    const tools=question()+(missing?'':row(toggle('classification','辨式依據','Show the clue')))+
      (type===1&&!missing?'<h2>'+T('哪個值能使等式成立？','Which value makes both sides equal?')+'</h2>'+
        numeric('trial',T('候選值','Candidate'))+
        row(obj('trial',span(X+' = '+(t?fmt(t):'□')),'eq-unknown')+
          note(T('拖到任一個 x 或點一下代入。','Drag to any x or tap to substitute.')))+
        (s.placed&&t?row(toggle('left','算左邊','Left value')+toggle('right','算右邊','Right value')+toggle('verdict','比較','Compare')):''):
        !missing?note(T('只為一元一次方程驗根。','Test roots for a linear equation in one unknown.')):'')+
      (s.g.kind!=='volume'?parameters():'');
    return [board,tools];
  }
  const mass=()=>{const [bags,units,total]=s.balance.initial;return (total-units)/bags;};
  const scaleSide=(a,b)=>side([F(a),F(b)],0);
  function balance(){
    const p=s.balance,[bags,units,total]=p.initial,[u,v]=p.trial;
    const tilt=Math.sign(v-u),last=p.history.at(-1);
    const contents=(count,extra,removed=0)=>{
      const bag='<span class="eq-bag">'+X+'</span>';
      const weight='<span class="eq-weight">1</span>';
      return bag.repeat(count)+weight.repeat(extra)+'<span class="empty">'+weight.repeat(Math.max(0,removed))+'</span>';
    };
    const shelf=(id,b,n,q)=>'<div class="eq-pan">'+obj('pan:'+id,contents(b,n-q,q),'eq-load math')+
      '<div class="eq-plate"></div></div>';
    const count=Math.max(p.bags+p.units+Math.max(0,-u),p.total+Math.max(0,-v));
    const beam='<div class="eq-scale '+(count>18?'eq-many':'')+'" data-tilt="'+tilt+'" data-receiver="divide-here">'+
      '<div class="eq-post"></div><div class="eq-beam">'+shelf(0,p.bags,p.units,u)+shelf(1,0,p.total,v)+'</div></div>';
    let comparison=span(scaleSide(p.bags,p.units-u)+(tilt<0?' &lt; ':tilt>0?' &gt; ':' = ')+(p.total-v));
    const current='<div class="eq-current">'+comparison+'</div>';
    const trial=tilt?row(note(tilt<0?T('左盤較輕。','Left side is lighter.'):T('右盤較輕。','Right side is lighter.'))+btn('cancel',T('取消試移','Cancel trial'))):'';
    const split=last?.op==='÷'&&!tilt?'<div class="eq-groups">'+Array.from({length:last.n},(_,i)=>'<div class="'+(i?'':'picked')+'">'+contents(p.bags,p.units)+' = '+p.total+'</div>').join('')+'</div>':'';
    const steps=show.why?p.history.map(({before:[a,b,d],op,n})=>{
      const side=scaleSide(a,b);
      return '<div>'+span((op==='÷'?'('+side+')':side)+' <mark>'+op+' '+n+'</mark> = '+d+' <mark>'+op+' '+n+'</mark>')+'</div>';
    }).join(''):'';
    const check=show.reveal?'<div class="info">'+span(X+' = '+mass())+'<div>'+span(bags+' × '+mass()+' + '+units+' = '+total)+'</div></div>':'';
    const board=note(T('密封袋同重，每枚砝碼重 1 單位。只從其中一盤取走砝碼，天平會怎樣？','Identical bags and unit weights. What happens if we remove weights from just one pan?'))+
      beam+current+trial+
      row(dest('remove',T('把一盤的砝碼拖到這裏','Drop weights here'))+dest('divide-here',T('兩盤分組','Group both pans')))+split+
      (steps?'<div class="eq-proof">'+steps+'</div>':'')+check;
    const tools='<h2>'+(tilt?T('怎樣令天平重新平衡？','How can we restore balance?'):
      T('怎樣改動才能保持平衡？','How can we keep the scales balanced?'))+'</h2>'+
      menu('take',T('每次移動的砝碼數','Weights per move'),seq(1,8),s.take)+
      note(T('拖走砝碼，或輕點一盤取走。','Drag weights away or tap a pan to remove them.'))+
      row(obj('remove-both',T('兩盤同取','Remove from both')+' −'+s.take,'eq-unit')+obj('restore',T('兩盤同加','Add to both')+' +'+s.take,'eq-unknown'))+
      row(menu('parts',T('份數','Groups'),seq(2,4),s.parts)+obj('divide',T('平分','Split')+' ÷ '+s.parts,'eq-operator'))+
      row(toggle('why','兩邊同做的步驟','Show steps')+btn('reveal',show.reveal?T('收起袋重','Hide weight'):T('揭示袋重與驗算','Weight and check'),'class="primary"'))+
      '<details class="eq-edit" '+(show.edit?'open':'')+'><summary>'+T('改變天平','Edit balance')+'</summary>'+row(
        menu('bags',T('袋數','Bags'),seq(1,4),bags)+menu('units',T('左砝碼','Left weights'),seq(0,8),units)+
        menu('total',T('右盤總重','Right total'),seq(1,6,n=>String(n*bags+units)),mass()))+
        btn('symbols',T('用符號板繼續','Use symbol board'))+'</details>';
    return [board,tools];
  }
  function warning(){
    const messages={
      division:T('除以零沒有定義。','Division by zero is undefined.'),
      unchanged:T('原式沒有改變。','Nothing changes.'),
      large:T('數字太大，請用較小的運算數。','Try a smaller operand.'),
      missing:T('盤上的砝碼不足。試取少一點。','Not enough weights. Take fewer.'),
      full:T('盤子放不下，請用較少砝碼。','Try fewer weights.'),
      pieces:T('這些整件不能這樣平分。同除仍然可行，試用符號板。','Whole pieces cannot split that way. You can still divide on the symbol board.'),
      unequal:T('先讓兩盤平衡，才可記下等價步驟。','Balance the pans before recording a step.'),
      invalid:T('請填有效數值。','Enter a valid number.'),
      parallel:T('兩邊的未知數係數要不同，才會恰好有一個解。','The coefficients must differ for exactly one solution.')
    };
    return '<div role="status" class="wrong">'+(messages[issue]||'')+'</div>';
  }
  function render(){
    const [board,tools]=({solve,identify,balance})[s.mode]();
    host.dataset.classroomActivity=s.mode;
    const action=(id,text,active)=>btn(id,text,active?'':'disabled');
    host.innerHTML='<div class="eq-header">'+
      row(tab('solve',T('移項與同做','Equation board'))+tab('identify',T('辨式與驗根','Identify and check'))+tab('balance',T('天平','Balance')))+
      row(action('undo',T('復原','Undo'),past.length)+action('redo',T('重做','Redo'),future.length)+btn('reset',T('重設','Reset')))+'</div>'+
      '<div class="eq-layout"><div class="eq-paper">'+board+'</div><div class="eq-tools">'+tools+warning()+'</div></div>';
  }
  function remember(before){
    past=past.slice(-59).concat(before);future=[];
  }
  function change(patch){
    remember(s);s={...s,...patch};issue='';render();
  }
  function warn(key){issue=key;render();}
  function alter(step){
    if(step.issue)return warn(step.issue);
    if(!s.eq&&M.group(s.g))step.group=true;
    change({eq:step.after,history:s.history.concat(step),order:[false,false]});
  }
  function replaceScale(next){
    if(next.issue)return warn(next.issue);
    const previous=host.querySelector('.eq-beam');
    const from=previous&&getComputedStyle(previous).transform;
    change({balance:next});
    const beam=host.querySelector('.eq-beam');
    if(beam&&beam.animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const to=getComputedStyle(beam).transform;
      const timing={duration:360,easing:'ease-out'};
      beam.animate([{transform:from},{transform:to}],timing);
      const inverse=matrix=>new DOMMatrix(matrix==='none'?undefined:matrix).inverse().toString();
      for(const load of beam.children)load.animate([{transform:inverse(from)},{transform:inverse(to)}],timing);
    }
  }
  function identifyEdit(patch){
    show.classification=show.verdict=show.left=show.right=false;
    change({guess:null,placed:false,...patch});
  }
  function act(key,to=''){
    const [cmd,arg]=key.split(':'),i=Number(arg),p=s.balance;
    if(cmd==='mode'){
      if(s.mode===arg)return;
      show={};change({mode:arg});return;
    }
    if(cmd==='reset'){
      past=[];future=[];show={};issue='';s={...init(),mode:s.mode};render();return;
    }
    if(cmd==='undo'||cmd==='redo'){
      const [a,b]=cmd==='undo'?[past,future]:[future,past];
      if(a.length){b.push(s);s=a.pop();issue='';render();}return;
    }
    if(cmd==='swap'){
      if(s.mode==='identify')return identifyEdit({flipped:!s.flipped});
      return alter({before:eq(),after:M.swap(eq()),swap:true});
    }
    if(cmd==='eq'){
      const k=M.input(s.k);
      if(!k)return warn('invalid');
      return alter(M.step(eq(),arg,k));
    }
    if(cmd==='factor')return alter(M.step(eq(),'÷',eq()[i]));
    if(cmd==='outer'||cmd==='unwrap')return alter(M.step(eq(),s.g.kind==='times'?'÷':'×',F(s.g.k)));
    if(cmd==='term'){
      const slot=Math.floor(i/2);
      if(to==='side:'+slot){
        if(eq()[slot*2][0]&&eq()[slot*2+1][0])change({order:s.order.map((a,j)=>slot===j?!a:a)});
        return;
      }
      return alter(M.move(eq(),i));
    }
    if(cmd==='pan')return replaceScale(M.weigh(p,i?0:s.take,i?s.take:0));
    if(cmd==='remove-both'||cmd==='restore'){
      if(p.trial.some(Boolean))return warn('unequal');
      const n=cmd==='restore'?-s.take:s.take;
      return replaceScale(M.weigh(p,n,n));
    }
    if(cmd==='cancel')return replaceScale({...p,trial:[0,0]});
    if(cmd==='divide')return replaceScale(M.divide(p,s.parts));
    if(cmd==='symbols'){
      show={};
      return change({...paper(),...classify(),mode:'solve',g:{...M.starter(),a:p.bags,b:p.units,d:p.total},index:0});
    }
    if(cmd==='trial'){
      if(!M.input(s.trial))return warn('invalid');
      return change({placed:true});
    }
    if(cmd==='box')return identifyEdit({boxed:true});
    if(cmd==='equal'||cmd==='remove-sign')return identifyEdit({equal:!s.equal});
    if(cmd==='second')return identifyEdit({second:!s.second});
    if(cmd==='numbers')return identifyEdit({numbers:!s.numbers});
    if(cmd==='square'){
      const j=to?Number(to.split(':')[1]):s.square??identification().letters[0];
      return identifyEdit({square:s.square===j?null:j});
    }
    if(cmd==='category')return change({guess:i});
    if(cmd==='classify')return act(to||'classification');
    if(cmd==='divide-here'||cmd==='remove'||cmd==='both'||cmd==='side')return;
    if(cmd==='classification'&&s.guess!==null){
      show.classification=false;return change({guess:null});
    }
    show[cmd]=!show[cmd];render();
  }
  function accepts(from,to){
    const op=from.split(':')[0];
    if(op==='term')return to.startsWith('side:');
    if(['eq','factor','outer','unwrap'].includes(op))return to==='both';
    if(op==='classify')return to.startsWith('category:');
    if(op==='equal')return to==='remove-sign';
    if(['square','trial','box'].includes(op))return to.startsWith('letter:');
    if(op==='pan')return to==='remove';
    if(op==='divide'||op==='restore'||op==='remove-both')return to==='divide-here'||to==='remove';
    return false;
  }
  const stop=AlgebraDrag.connect(host,{
    target:accepts,drop:(from,to)=>{if(accepts(from,to))act(from,to);}
  });
  host.addEventListener('pointermove',e=>{
    const preview=host.querySelector('[data-preview]');
    if(!preview)return;
    const from=host.querySelector('.drag-source')?.dataset.object;
    const to=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-receiver]')?.dataset.receiver;
    preview.innerHTML='';
    if(!from||!to||!accepts(from,to))return;
    const [op,i]=from.split(':');
    let line=host.querySelector('.drag-source').innerHTML;
    if(op==='term'){
      if(to==='side:'+Math.floor(i/2))return;
      const v=eq()[i];line=opText(v[0]<0n?'+':'−',M.abs(v),!(i%2));
    }
    if(op==='outer')line=opText(s.g.kind==='times'?'÷':'×',F(s.g.k));
    preview.innerHTML=T('兩邊同做','Both sides')+'　'+span(line);
  });
  host.addEventListener('click',e=>{
    const button=e.target.closest('[data-model]');
    if(!button||button.disabled||!host.contains(button))return;
    const key=button.dataset.model;
    act(key);
    if(!e.detail)host.querySelector('[data-model="'+key+'"]')?.focus({preventScroll:true});
  });
  host.addEventListener('toggle',e=>{
    if(e.target.classList.contains('eq-edit'))show.edit=e.target.open;
    if(e.target.classList.contains('eq-log'))show.log=e.target.open;
  },true);
  function parameter(key,value){
    const p=s.balance,[bags,units]=p.initial;
    if(key==='index'){
      show={};return change({...paper(),...classify(),g:M.starter(value),index:value});
    }
    if(['take','parts'].includes(key))return change({[key]:value});
    if(['bags','units','total'].includes(key)){
      show.reveal=false;
      return change({balance:M.scale(key==='bags'?value:bags,key==='units'?value:units,key==='total'?value:mass())});
    }
    if(key.startsWith('g-')){
      const g={...s.g,[key.slice(2)]:value},e=M.original(g);
      if(same(e[0],e[2]))return warn('parallel');
      show={edit:true};return change({...paper(),...classify(),g});
    }
  }
  host.addEventListener('change',e=>{
    const el=e.target,key=el.dataset.parameter;
    if(el.closest('.eq-edit'))show.edit=true;
    if(!key||['k','trial'].includes(key))return;
    if(!el.value||!el.checkValidity())return warn('invalid');
    parameter(key,Number(el.value));
  });
  let rangeDrag=null;
  host.addEventListener('focusin',e=>{
    if(e.target.type==='text'&&!edit)edit={before:s,el:e.target};
  });
  host.addEventListener('focusout',e=>{
    if(e.target===edit?.el)edit=null;
  });
  function draft(key,value){
    s={...s,[key]:value};
    if(issue!=='erased'||key!=='trial')issue='';
    render();
  }
  host.addEventListener('input',e=>{
    const el=e.target,key=el.dataset.parameter;
    if(el.dataset.range){remember(s);draft(el.dataset.range,el.value);host.querySelector('[data-range]').focus({preventScroll:true});return;}
    if(!['k','trial'].includes(key))return;
    const pos=el.selectionStart;
    if(!edit||edit.before===s)remember(s);
    const before=edit?.before||s;
    draft(key,el.value);
    const input=host.querySelector('[data-parameter="'+key+'"]');
    input.focus({preventScroll:true});input.setSelectionRange(pos,pos);
    edit={el:input,before};
  });
  function slide(e){
    const {key,box,step}=rangeDrag;
    const t=Math.min(1,Math.max(0,(e.clientX-box.left-8)/(box.width-16)));
    draft(key,String(Math.round((12*t-6)/step)*step));
  }
  host.addEventListener('pointerdown',e=>{
    if(!e.target.dataset.range||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    rangeDrag={id:e.pointerId,key:e.target.dataset.range,step:Number(e.target.step),box:e.target.getBoundingClientRect(),before:s};
    host.setPointerCapture(e.pointerId);
    slide(e);
  });
  host.addEventListener('pointermove',e=>{if(e.pointerId===rangeDrag?.id)slide(e);});
  host.addEventListener('pointerup',e=>{
    if(e.pointerId!==rangeDrag?.id)return;
    slide(e);const {key,before}=rangeDrag;rangeDrag=null;
    if(s[key]!==before[key])remember(before);
    render();
  });
  function cancelDrag(){
    stop();
    if(rangeDrag){s=rangeDrag.before;rangeDrag=null;}
    render();
  }
  for(const type of ['pointercancel','lostpointercapture','pointerup'])host.addEventListener(type,e=>{
    if(type!=='pointerup'&&rangeDrag?.id===e.pointerId)return cancelDrag();
    const preview=host.querySelector('[data-preview]');if(preview)preview.innerHTML='';
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&(rangeDrag||host.querySelector('.drag-source'))){e.preventDefault();cancelDrag();}
  },true);
  document.addEventListener('foundation-language',cancelDrag);
  render();
})();
