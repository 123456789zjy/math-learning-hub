// Variable tokens and symbolic notation share one term. Changing the signed
// rational coefficient never changes the collection of variable factors.
(function (host) {
  'use strict';
  const A=host.Algebra, M=host.MathRenderer;
  const axes=['x','y'], other=k=>k==='x'?'y':'x';
  const variable=M.variable;
  const count=n=>Array.from({length:n},(_,i)=>i+1);
  const hook=k=>'[data-action="'+k+'"]';
  const action=(k,html,pressed=null,attrs='')=>
    '<button type="button" data-action="'+k+'" '+(pressed==null?'':'aria-pressed="'+pressed+'" ')+attrs+'>'+html+'</button>';
  const aria=label=>'aria-label="'+M.escape(label)+'"';
  const degreeSum=t=>t.x&&t.y?t.x+' + '+t.y+' = '+A.degree(t):String(A.degree(t));
  const step=(t,from,to)=>{
    // One transaction. Refuse the entire swap if the destination is full.
    if((from&&!axes.includes(from))||(to&&!axes.includes(to))||from===to)return null;
    if((from&&!t[from])||(to&&t[to]>=5))return null;
    const next={...t};
    if(from)next[from]--;
    if(to)next[to]++;
    return next;
  };
  const firstClass=()=>({n:-8,d:2,piece:A.term(1,0,1),place:'off',join:'none'});
  const initial=tab=>tab===0?
    {mono:A.term(-4,2,3),focus:null,unpack:false,degree:false,before:null}:
    {form:firstClass(),guess:null,reveal:false};
  // A letter may never occur on both sides of the bar in this demonstration.
  const category=f=>f.place==='bottom'?'neither':f.join==='sum'?'many':'one';
  const different=f=>f.place!=='top'||f.piece.x!==1||f.piece.y!==0;
  function revise(f,k){
    if(['top','bottom','off'].includes(k)){
      const next={...f,place:k};
      if(next.join==='sum'&&(k==='bottom'||!different(next)))return null;
      if(k==='bottom'&&f.join==='product'&&f.piece.x)return null;
      return next;
    }
    if(k==='sum'&&(f.place==='bottom'||!different(f)))return null;
    if(k==='product'&&f.place==='bottom'&&f.piece.x)return null;
    return ['sum','product','none'].includes(k)?{...f,join:k}:null;
  }
  function nextExample(previous,random=Math.random){
    const q=host.PolynomialQuestions.generate('monomial',random);
    const t=q.terms[0],f=firstClass();
    f.n=t.n;f.d=t.d;
    if(q.kind===1||q.kind===2){f.piece={...t,n:1,d:1};f.place='top';}
    if(q.kind===3){f.n=q.terms[1].n;f.join='sum';}
    if(q.kind===4)f.place='bottom';
    if(f.n===previous.n&&f.d===previous.d&&f.place===previous.place&&
      f.join===previous.join&&A.signature(f.piece)===A.signature(previous.piece))f.n=-f.n;
    return f;
  }
  function select(key,label,value,list,T){
    return '<label>'+label+'<select data-field="'+key+'">'+list.map(v=>
      '<option value="'+v+'"'+(v===value?' selected':'')+'>'+
        (v===0?T('移除','Remove'):key.endsWith('-sign')?(v<0?'−':'+'):v)+'</option>').join('')+'</select></label>';
  }
  function numbers(T,prefix,n,d,withDen=true){
    return select(prefix+'-sign',T('符號','Sign'),Math.sign(n),[-1,1],T)+
      select(prefix+'-num',T('分子','Numerator'),Math.abs(n),count(9),T)+
      (withDen?select(prefix+'-den',T('分母','Denominator'),d,count(6),T):'');
  }
  function updateNumber(t,field,value){
    if(field==='sign')t.n=value*Math.abs(t.n);
    if(field==='num')t.n=Math.sign(t.n)*value;
    if(field==='den')t.d=value;
    if(axes.includes(field))t[field]=value;
  }
  function connect(root,options){
    const clean=host.AlgebraDrag.connect(root,options);
    // Escape releases the preview. Pointer capture may still synthesize a
    // click on the source when the button comes up, even far outside it.
    let cancelled=false;
    const stop=e=>{if(e.key==='Escape'&&root.querySelector('.drag-source')){e.preventDefault();cancelled=true;clean();}};
    root.addEventListener('pointerdown',()=>{cancelled=false;});
    root.addEventListener('click',e=>{
      if(cancelled&&e.detail){e.preventDefault();e.stopImmediatePropagation();}
    },true);
    document.addEventListener('keydown',stop,true);
    return ()=>{clean();document.removeEventListener('keydown',stop,true);};
  }
  function monomial({s,root,T,save,refresh}){
    const t=s.mono,before=s.before;
    const has=t.x+t.y>0;
    const coefficient=has&&Math.abs(t.n)===t.d?(t.n<0?'−':''):A.number(t.n,t.d);
    const showPart=(key,html,name)=>action('part:'+key,html,s.focus===key,
      'class="f61-part" '+aria(name)+(axes.includes(key)?' data-object="part:'+key+'"':''));
    const expression=(coefficient?showPart('coefficient',coefficient,T('係數','Coefficient')):'')+
      axes.filter(k=>t[k]).map(k=>showPart(k,t[k]===1?variable(k):M.power(variable(k),t[k]),T(k+' 的指數','Index of '+k))).join('');
    const formula='<div class="f61-line">'+
      (before?'<div class="f61-old"><span class="lab-caption">'+T('原式','Before')+'</span><div class="math expression61">'+A.display(before)+'</div></div>':'')+
      '<div class="f61-live" data-receiver="whole">'+(before?'<span class="lab-caption">'+T('現在','Now')+'</span>':'')+
      '<div class="math expression61" data-current-term>'+expression+'</div></div></div>';
    const toggles='<div class="tools61 f61-toggles">'+
      action('pin-mono',before?T('取消對照','Unpin'):T('保留比較','Keep a copy'),!!before)+
      action('unpack',s.unpack?T('收起因子','Fold factors'):T('拆開因子','Unpack factors'),s.unpack)+
      action('mono-degree',s.degree?T('隱藏次數','Hide degree'):T('揭示次數','Reveal degree'),s.degree)+
      (coefficient?'':action('part:coefficient',T('係數','Coefficient'),s.focus==='coefficient'))+'</div>';
    const inspect=s.focus==='coefficient'?
      T(has?'係數':'常數項',has?'Coefficient':'Constant term')+' = '+A.number(t.n,t.d)+
      (Math.abs(t.n)===t.d&&t.d>1?' = '+A.number(Math.sign(t.n)):''):
      s.focus?(t[s.focus]?T('指數','Index')+' '+variable(s.focus)+' = '+t[s.focus]:T('不含 ','No ')+variable(s.focus)):'';
    const chips=k=>count(t[k]).map(i=>action('take:'+k+':'+i,variable(k),null,
      'class="math f61-token" data-object="take:'+k+':'+i+'" '+aria(T('移走一個 '+k,'Remove one '+k)))).join('');
    const groups=axes.map(k=>{
      const opened=s.unpack||s.focus===k;
      const bank=action('give:'+k,'× '+variable(k),null,
        'class="math" data-object="give:'+k+'" '+aria(T('加入一個 '+k,'Add one '+k)));
      return '<div class="f61-group" data-axis="'+k+'" data-receiver="group:'+k+'">'+
        '<div class="f61-step">'+bank+
        action('take:'+k,T('移走','Remove')+' '+variable(k),null,aria(T('移走一個 '+k,'Remove one '+k))+(t[k]?'':' disabled'))+
        select('mono-'+k,T(k+' 的指數','Index of '+k),t[k],[0,...count(5)],T)+'</div>'+
        (opened?'<div class="f61-strip">'+(chips(k)||'<span>'+T('不含 ','No ')+variable(k)+'</span>')+'</div>'+
          action('exchange:'+k,variable(k)+' → '+variable(other(k)),null,'class="f61-pass math" '+aria(T('將一個 '+k+' 換成 '+other(k),'Replace one '+k+' with '+other(k)))+(t[k]?'':' disabled')):'')+
        '</div>';
    }).join('');
    function row(term,desc){
      return '<div class="f61-tally">'+(desc?'<span class="lab-caption">'+desc+'</span>':'')+
        '<span class="f61-ticks" aria-hidden="true">'+axes.map(k=>count(term[k]).map(()=>'<i data-axis="'+k+'">'+k+'</i>').join('')).join('')+'</span>'+
        '<span class="math" data-degree>'+T('次數','Degree')+' = '+degreeSum(term)+'</span></div>';
    }
    const reveal=s.degree?'<div class="evidence61 f61-proof" aria-live="polite">'+
      (before?row(before,T('原式','Before')):'')+row(t,before?T('現在','Now'):'')+
      (!has?T('沒有變數因子。','There are no variable factors.'):'')+'</div>':'';
    const dragHelp=s.unpack||axes.includes(s.focus);
    root.innerHTML='<h2>'+T('想改變式子而保留次數，你會動哪裏？','What can you change while keeping the degree?')+'</h2>'+
      '<div class="f61-bench">'+formula+toggles+'</div>'+
      '<div class="f61-rails"><div class="f61-numbers">'+
      '<div class="tools61">'+numbers(T,'mono',t.n,t.d)+'</div>'+
      (inspect?'<div class="math" data-inspection>'+inspect+'</div>':'')+
      '</div>'+groups+'</div>'+
      '<div class="f61-hint">'+(dragHelp?
        T('把一枚因子拖到另一組，或按它移走。','Drag a factor to the other group or tap it to remove it.'):
        T('按式中的一部分，或把字母拉到下方的組別。','Tap part of the expression or pull a letter down to its group.'))+
      (dragHelp?'<span class="f61-bin" data-receiver="bin">'+T('移走','Remove')+'</span>':'')+'</div>'+
      '<div role="status" class="f61-error"></div>'+reveal;
    const error=msg=>{root.querySelector('.f61-error').textContent=msg;};
    const change=(from,to,focus)=>{
      const next=step(t,from,to);
      if(!next){error(T('每種字母最多五枚。先移走一枚再試。','At most five of each letter. Remove one first.'));return;}
      save();s.mono=next;
      if(from&&to)s.unpack=true;
      refresh(focus);
    };
    root.onchange=e=>{
      const key=e.target.dataset.field;
      if(!key)return;
      const next={...t};updateNumber(next,key.slice(5),+e.target.value);
      if(!next.n||!A.valid(next)||next.d>6||Math.abs(next.n)>9)return;
      save();s.mono=next;refresh('[data-field="'+key+'"]');
    };
    root.onclick=e=>{
      const id=e.target.closest('[data-action]')?.dataset.action;
      if(!id)return;
      const [verb,k]=id.split(':');
      if(verb==='give')return change(null,k,hook(id));
      if(verb==='take')return change(k,null,hook('give:'+k));
      if(verb==='exchange')return change(k,other(k),hook('give:'+k));
      if(verb==='part')s.focus=s.focus===k?null:k;
      else if(verb==='mono-degree')s.degree=!s.degree;
      else if(verb==='pin-mono')s.before=before?null:{...t};
      else if(verb==='unpack'){s.unpack=!s.unpack;if(!s.unpack&&axes.includes(s.focus))s.focus=null;}
      else return;
      refresh(hook(id));
    };
    const valid=(from,to)=>{
      const [verb,k]=from.split(':');
      if(verb==='part')return to==='group:'+k;
      if(verb==='give')return (to==='whole'||to==='group:'+k)&&t[k]<5;
      return to==='bin'||(to==='group:'+other(k)&&t[other(k)]<5);
    };
    return connect(root,{target:valid,drop:(from,to)=>{
      const [verb,k]=from.split(':');
      if(verb==='part'&&valid(from,to)){s.focus=k;refresh(hook(from));return;}
      if(verb==='give'&&(to==='whole'||to==='group:'+k)){change(null,k);return;}
      if(verb==='take'&&to==='bin'){change(k,null);return;}
      if(verb==='take'&&to==='group:'+other(k)){change(k,other(k));return;}
      error(T('把字母拉進同名組，或把拆開的因子移到另一組。','Pull a letter into its own group, or move an unpacked factor to the other group.'));
    }});
  }

  function classifier({s,root,T,save,refresh}){
    const f=s.form,answer=category(f),show=s.reveal;
    const attached=f.place!=='off',busy=f.join!=='none';
    const piece=A.display(f.piece);
    const bin=(k,text)=>action('category:'+k,text,s.guess===k,'data-receiver="category:'+k+'"');
    const bins='<div class="f61-bins">'+(show?
      bin('one',T('單項式','Monomial')+'<small>'+T('一項的多項式','One-term polynomial')+'</small>')+
      bin('many',T('多項式','Polynomial')+'<small>'+T('多於一項','More than one term')+'</small>')+
      bin('neither',T('兩者都不是','Neither')):
      bin('one',T('能寫成一個單項式','One monomial'))+
      bin('many',T('需把多個單項式相加','Needs a sum of monomials'))+
      bin('neither',T('兩者皆非','Neither')))+'</div>';
    const mark=(inside,active)=>show&&active?'<span class="marked">'+inside+'</span>':inside;
    const token='<span data-object="attached" class="f61-piece">'+piece+'</span>';
    const slot=(part,html)=>'<span class="f61-slot" data-receiver="'+part+'"><span>'+html+'</span></span>';
    const top=f.place==='top'?(Math.abs(f.n)===1?'':Math.abs(f.n))+token:String(Math.abs(f.n));
    const bottom=f.place==='bottom'?token:String(f.d);
    const ratio=f.d===1&&f.place!=='bottom'?slot('top',top):
      M.fraction(slot('top',top),slot('bottom',mark(bottom,!busy||f.place==='bottom')));
    const tail=busy?' '+mark(f.join==='sum'?'+':'×',answer!=='neither')+' '+variable('x'):'';
    const formula='<div class="f61-test math expression61" data-object="class" data-current-class>'+
      (f.n<0?'−':'')+ratio+tail+'</div>';
    function reason(){
      if(f.place==='bottom')return T('分母含變數，這個式子既不是單項式，也不是多項式。','A variable in this denominator rules out both a monomial and a polynomial.');
      if(f.join==='sum')return T('加號兩邊各是一個單項式，合起來是有兩項的多項式。','The two monomials on either side of the plus sign form a two-term polynomial.');
      const letter=attached||busy;
      const total=A.rationalValue([A.term(f.n,0,0,f.d)],{});
      const why=letter?
        T('數與變數因子相乘，仍只有一項。','The product of the number and the variable factors is one term.')+
        ' <span class="math">'+T('係數','Coefficient')+' = '+A.number(...total)+'</span>':
        '<span class="math">'+A.number(f.n,f.d)+(f.d===total[1]?'':' = '+A.number(...total))+'</span> '+
          T('是常數。','is a constant.');
      return why+' '+T('單項式也是只有一項的多項式。','A monomial is also a polynomial with one term.');
    }
    const verdict=s.guess===answer;
    const feedback=show?'<div class="evidence61 f61-why" role="status">'+(s.guess?
      '<strong class="'+(verdict?'good':'wrong')+'">'+(verdict?T('吻合。','That fits.'):T('再看標記。','Look again.'))+' </strong>':'')+reason()+'</div>':'';
    const moveButton=(place,text)=>action('place:'+place,text,f.place===place,'data-receiver="'+place+'"');
    const joinButton=(op,symbol)=>action('join:'+op,symbol+' '+variable('x'),f.join===op,'class="math" '+aria(
      op==='product'?T('乘以 x','Multiply by x'):T('加上 x','Add x')));
    root.innerHTML='<h2>'+T('一個式子可以同時是單項式和多項式嗎？','Can an expression be both a monomial and a polynomial?')+'</h2>'+
      '<div class="f61-ratio">'+
      '<div class="f61-example">'+formula+'<div class="lab-caption">'+T('把整式拖到分類，或直接按分類。','Drag the expression or tap a category.')+'</div></div>'+
      '<div class="f61-changes">'+
      '<div class="tools61">'+action('cycle',piece,null,'class="f61-source math" data-object="piece" '+aria(T('移到下一位置','Move factor to next position')))+
      moveButton('top',T('放分子','Numerator'))+moveButton('bottom',T('換作分母','Replace denominator'))+
      moveButton('off',T('取出','Take out'))+'</div>'+
      '<div class="tools61">'+joinButton('product','×')+joinButton('sum','+')+
      (busy?action('join:none',T('移除末段','Remove last part')):'')+'</div>'+
      '</div></div>'+
      '<div role="status" class="f61-error"></div>'+bins+feedback+
      '<div class="tools61 f61-class-tools">'+
      action('criteria',show?T('隱藏判據','Hide reason'):T('揭示判據','Show reason'),show)+
      action('new-class',T('下一個算式','New expression'))+
      action('transfer',T('換一對分式','Compare fractions'))+
      (s.transfer?action('flip',T('分子分母對調','Swap numerator and denominator')):'')+
      '</div><details class="f61-details"'+(s.options?' open':'')+'><summary>'+T('調整數值','Edit numbers')+'</summary>'+
      '<div class="tools61">'+numbers(T,'class',f.n,f.d,f.place!=='bottom')+'</div></details>';
    const options=root.querySelector('details');
    options.ontoggle=()=>{if(options.isConnected)s.options=options.open;};
    function change(next,key,transfer=false,newCase=false){
      if(!next){
        root.querySelector('.f61-error').textContent=f.join==='sum'||key==='join:sum'?
          T('相加時分母須為數，兩項要有不同的變數部分。請先移除末段或改放因子。','For a sum here, use a number below the bar and two different variable parts. Remove the last part or move the factor.'):
          T('先移走另一個 x，避免同一字母在分數線兩邊出現。','Remove the other x first to keep it on only one side of the fraction bar.');
        return;
      }
      s.options=options.open;
      save(newCase?'scene':'model');s.form=next;s.guess=null;s.transfer=transfer;
      if(newCase)s.reveal=false;
      refresh(key?hook(key):null);
    }
    function act(key){
      const [verb,arg]=key.split(':');
      if(verb==='cycle'){
        const next={off:'top',top:'bottom',bottom:'off'}[f.place];
        change(revise(f,next),'cycle');return;
      }
      if(verb==='place'||verb==='join'){
        if(verb==='place'&&f.place===arg)return;
        const mode=verb==='join'&&f.join===arg?'none':arg;
        change(revise(f,mode),key);return;
      }
      if(verb==='new-class'){change(nextExample(f),key,false,true);return;}
      if(verb==='transfer'||verb==='flip'){
        const invert=verb==='flip'&&f.place==='top';
        change({piece:A.term(1,2,1),place:invert?'bottom':'top',n:invert?-3:-1,d:3,join:'none'},
          key,true,verb==='transfer');return;
      }
      if(verb==='category'){s.guess=arg;s.reveal=true;}
      else if(verb==='criteria'){s.reveal=!s.reveal;s.guess=null;}
      else return;
      s.options=options.open;
      refresh(hook(key));
    }
    root.onclick=e=>{const key=e.target.closest('[data-action]')?.dataset.action;if(key)act(key);};
    root.onchange=e=>{
      const key=e.target.dataset.field;
      if(!key)return;
      const next={...f};updateNumber(next,key.slice(6),+e.target.value);
      if(!next.n||Math.abs(next.n)>9||next.d<1||next.d>6)return;
      s.options=options.open;save();s.form=next;s.guess=null;s.transfer=false;refresh('[data-field="'+key+'"]');
    };
    return connect(root,{
      target:(from,to)=>to.startsWith('category:')?from!=='piece':from!=='class'&&!!revise(f,to),
      drop:(from,to)=>{
        if(from!=='piece'&&to.startsWith('category:'))act(to);
        else if(from!=='class'&&['top','bottom','off'].includes(to))act('place:'+to);
        else root.querySelector('.f61-error').textContent=T('移動字母請放到分子或分母，分類請拖動整式。','Move a factor to a fraction slot. Drag the whole expression to classify.');
      }
    });
  }
  function render(context){
    return context.tab===0?monomial(context):classifier(context);
  }
  const api={initial,render,category,step,revise,nextExample};
  host.FactorBench=api;
  if(typeof module==='object')module.exports=api;
})(globalThis);
