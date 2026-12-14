// P62f–g. The signed term in a bracket and its contribution after the
// bracket is removed are distinct. Keep both tied to the same source.
(function(host){
  'use strict';
  const M=host.MathRenderer,A=host.Algebra;
  const samples=[
    [2,-4,5,false,false,false],
    [3,6,-2,true,false,false],
    [2,3,-4,true,true,false],
    [3,2,-5,false,true,true]
  ];
  function initial(scene,index=0){
    const [power,known,target,subtract,second,negative]=samples[index%samples.length];
    return {power,known,target,subtract,second,negative,other:3,guess:null,picked:[],
      pair:false,linear:false,linearB:-2,constantB:-4,cube:2,columns:[],trialP:null,trialQ:null,
      view:{one:false,p:false,q:false},pick:null,error:null};
  }
  // Slots are in source order even when the second card was picked first.
  function single(s){
    const sign=s.subtract?-1:1;
    const slope=(s.negative?-1:1)*(s.second?sign:1);
    const base=s.known*(s.second?1:sign);
    return {sign,slope,base,answer:(s.target-base)*slope||0,
      actual:s.guess==null?null:slope*s.guess+base};
  }
  function pair(s){
    const left=[1,3,-2,5],right=[s.constantB,s.linearB,1,'p'],qPower=s.linear?1:0;
    const result=left.map((n,i)=>i===3?s.cube:i===qPower?'q':n-right[i]);
    return {left,right,result,qPower,p:left[3]-s.cube,q:left[qPower]-right[qPower]};
  }
  const ranges={known:[-9,9],other:[1,9],target:[-12,12],guess:[-30,30],
    constantB:[-9,9],cube:[-9,9],trialP:[-30,30],trialQ:[-30,30]};
  function accepts(key,n){
    const [low,high]=ranges[key];
    return Number.isInteger(n)&&n>=low&&n<=high&&(!['known','cube','constantB'].includes(key)||n!==0);
  }
  const v=name=>M.variable(name);
  const num=n=>M.number(n);
  const arg=n=>n<0?'('+num(n)+')':num(n);
  const math=html=>'<span class="math">'+html+'</span>';
  const power=k=>k>1?M.power(v('x'),k):k===1?v('x'):'';
  const signed=n=>(n<0?'− ':'+ ')+Math.abs(n);
  const term=(n,k,plus=false)=>typeof n==='number'?A.display(A.term(n,k),plus):(plus?'+':'')+v(n)+power(k);
  const action=(name,html,on=null,attrs='')=>'<button type="button" data-action="'+name+'" '+
    (on==null?'':'aria-pressed="'+on+'" ')+attrs+'>'+html+'</button>';
  const selector=k=>'[data-action="'+k+'"]';
  const field=(key,label,value)=>{
    const [min,max]=ranges[key];
    return '<label>'+label+'<input type="number" step="1" min="'+min+'" max="'+max+
      '" data-coefficient="'+key+'" value="'+(value??'')+'"></label>';
  };
  const parenthesis=html=>'<span class="c62-group">('+html+')</span>';
  function render({s,root,T,save,refresh,connect}){
    const q=css=>root.querySelector(css);
    const target=power(s.power);
    const p=v('p'),symbolQ=v('q'),op=s.subtract?'−':'+';
    const ready=s.picked.length===2;
    const expressionP=(s.negative?'−':'')+p;
    const trial=(name,symbol,value)=>field(name,T('試填','Try')+' '+math(symbol),value);
    const alert='<div role="status" class="wrong" data-c-error></div>';
    let c=single(s),d=pair(s);
    function formula(){
      const values=[s.second?term(s.known,s.power):expressionP+target,
        term(s.other,1,true),term(2,0,true),s.second?expressionP+target:term(s.known,s.power),term(1,1,true)];
      const token=i=>{
        const key='source:'+i,marked=s.picked.includes(i);
        return action('object:'+key,values[i],s.pick===key,'class="term-card math" data-object="'+key+'"'+
          (marked?' data-picked="yes"':''));
      };
      const title=T('切換加減','Switch addition and subtraction');
      return parenthesis(token(0)+token(1)+token(2))+
        action('coeff-sign',op,null,'class="math c62-sign" title="'+title+'" aria-label="'+title+'"')+
        parenthesis(token(3)+token(4));
    }
    // Both slots share the hit area. A correct drop always lands under
    // its original bracket, irrespective of the order of collection.
    function contributions(){
      const a=s.second?num(s.known):expressionP;
      const b=s.second?expressionP:num(s.known);
      const effect=s.second?(c.slope<0?'− ':'+ ')+p:signed(c.base);
      const slot=(index,label,html)=>'<span class="c62-slot" data-slot="'+index+'">'+
        '<span class="lab-caption">'+label+'</span>'+math(s.picked.includes(index)?html:'□')+'</span>';
      const relation=ready?a+' '+effect:'';
      const operator=op+' ('+b+')';
      return slot(0,T('第一組','First group'),a)+
        slot(3,T('第二組','Second group'),operator+' = '+effect)+
        slotTarget(relation);
    }
    function slotTarget(relation){
      return '<span class="c62-goal"><span class="lab-caption">'+math(target)+' '+
        T('的目標係數','target coefficient')+'</span>'+math((relation?relation+' = ':'')+num(s.target))+'</span>';
    }
    function proof(){
      const solution=c.slope===1?num(s.target)+' − '+arg(c.base):num(c.base)+' − '+arg(s.target);
      return math(p+' = '+solution+' = '+num(c.answer));
    }
    function feedback(actual,expected){
      const correct=actual===expected;
      return '<b class="'+(correct?'good':'wrong')+'">'+(correct?T('符合目標','Matches target'):
        T('與目標不同','Target not reached'))+'</b>';
    }
    function check(){
      if(s.guess===null)return '';
      const a=s.second?num(s.known):num(s.guess*(s.negative?-1:1));
      const b=s.second?num(s.guess*(s.negative?-1:1)):num(s.known);
      return math(a+' '+op+' ('+b+') = '+num(c.actual))+' '+feedback(c.actual,s.target);
    }
    function one(){
      return '<div class="c62-expression" data-c-expression>'+formula()+'</div>'+
        '<div class="lab-caption c62-guide">'+T('把有關的項拖到下方，或點一項再點下方。按兩組之間的符號切換加減。',
          'Drag a term below or tap a term and the tray. Tap the sign between groups to switch it.')+'</div>'+
        action('receiver:contributors',contributions(),null,'class="c62-tray" data-receiver="contributors"')+
        alert+(ready?'<div class="tools62 c62-trial">'+trial('guess',p,s.guess)+
          '<span role="status" data-c-test>'+check()+'</span></div>':'')+
        '<div class="tools62 c62-controls">'+
        action('coeff-show',s.view.one?T('隱藏解法','Hide solution'):T('揭示解法','Show solution'),s.view.one)+
        action('coeff-swap',T('對調兩個指定項','Swap target terms'))+
        action('coeff-negative',math(s.negative?'−'+p+' → '+p:p+' → −'+p))+'</div>'+
        (s.view.one?'<div class="evidence62" data-c-proof>'+(!ready?math((s.second?num(s.known):expressionP)+' '+op+
          ' ('+(s.second?expressionP:num(s.known))+') = '+num(s.target))+'　':'')+proof()+'</div>':'')+
        '<div class="tools62 c62-fields">'+field('other',T('第一組一次項係數','First linear coefficient'),s.other)+
        field('known',T('已知係數','Known coefficient'),s.known)+field('target',T('目標係數','Target coefficient'),s.target)+'</div>';
    }

    function doubleFormula(){
      const terms=which=>parenthesis([3,2,1,0].map((k,i)=>{
        const key='part:'+which+':'+k;
        return action('object:'+key,term(d[which][k],k,i>0),s.pick===key,
          'class="term-card math" data-object="'+key+'"'+mark(k));
      }).join(''));
      const mark=k=>s.columns.includes(letter(k))?' data-picked="yes"':'';
      const result=d.result.map((n,k)=>action('pair-select:'+k,term(n,k,k>0),s.columns.includes(letter(k)),
        'class="term-card math" data-receiver="match:'+k+'"')).join('');
      return '<div class="c62-expression c62-pair">'+terms('left')+'<span class="math">−</span>'+terms('right')+
        '</div><div class="c62-expression c62-goals"><span class="math">=</span>'+result+'</div>';
    }
    function letter(k){return k===3?'p':k===d.qPower?'q':null;}
    function columnName(k){return k?math(power(k))+' '+T('係數','coefficient'):T('常數項','Constant');}
    function inspect(which){
      const k=which==='p'?3:d.qPower, left=d.left[k],right=d.right[k],result=d.result[k];
      const trace=which==='p'?num(left)+' − '+p+' = '+num(result):num(left)+' − '+arg(right)+' = '+symbolQ;
      const solution=which==='p'?p+' = '+num(left)+' − '+arg(result)+' = '+num(d.p):symbolQ+' = '+num(d.q);
      const key=which==='p'?'trialP':'trialQ',guess=s[key];
      const test=guess==null?'':(which==='p'?math(num(left)+' − '+arg(guess)+' = '+num(left-guess))+' ':
        (guess===d.q?'':T('留意第二組前的減號。','Check the outer minus sign.')+' '))+
        feedback(guess,d[which]);
      return '<div class="c62-column" data-column="'+which+'"><div class="tools62">'+
        '<span class="lab-caption">'+columnName(k)+'</span><span data-c-trace>'+math(trace)+'</span>'+trial(key,v(which),guess)+
        action('pair-show:'+which,(s.view[which]?T('隱藏','Hide'):T('揭示','Show'))+' '+math(v(which)),s.view[which])+
        (s.view[which]?'<span class="evidence62" data-c-solution>'+math(solution)+'</span>':'')+
        '</div><div role="status" data-c-test>'+test+'</div></div>';
    }
    function two(){
      return doubleFormula()+'<div class="lab-caption c62-guide">'+T('點選等號右邊一項，或把左邊的項拖到相應欄。',
        'Tap a term on the right or drag a term from the left to its matching column.')+'</div>'+
        alert+s.columns.map(inspect).join('')+
        '<div class="tools62 c62-fields">'+action('pair-switch',math(symbolQ)+' '+
          (s.linear?T('改作常數項','as constant'):T('改作一次項係數','as linear coefficient')))+
        action('pair-sign',math(term(s.linearB,1)+' → '+term(-s.linearB,1)))+
        field('constantB',T('第二組常數','Second constant'),s.constantB)+
        field('cube',math(power(3))+' '+T('目標係數','target coefficient'),s.cube)+'</div>';
    }

    const title=s.pair?
      T('先求 '+symbolQ+'，一定要知道 '+p+' 嗎？','Must we find '+p+' before '+symbolQ+'?'):
      T('只改第一組的一次項，'+p+' 會變嗎？','If only the first linear term changes, does '+p+' change?');
    root.innerHTML='<div class="tools62 c62-heading"><h2>'+title+'</h2>'+
      action('coeff-pair',s.pair?T('回到單一常數','One unknown'):T('延伸 · 兩個常數','Explore two unknowns'),s.pair)+
      '</div><div class="c62-studio">'+(s.pair?two():one())+'</div>';
    function warning(){
      if(!s.error)return '';
      const {kind,index}=s.error;
      if(kind==='field'){
        const [lo,hi]=ranges[index];
        return (accepts(index,0)?T('請輸入範圍內的整數','Enter an integer in range'):
          T('請輸入範圍內的非零整數','Enter a nonzero integer in range'))+' '+math(num(lo)+' … '+num(hi));
      }
      if(kind==='known'){
        return columnName(index)+'　'+math(num(d.left[index])+' − '+arg(d.right[index])+' = '+num(d.result[index]))+
          '　'+T('這一欄只核對已知量，不能決定 p 或 q。','This checks known values and cannot determine p or q.');
      }
      if(kind==='mismatch')return T('兩邊要選相同次方的項。','Match the same power on both sides.');
      if(kind==='duplicate')return T('這一項已取，不再重計。','That term is already included.');
      if(kind==='tray')return T('先點選式中的一項。','Select a term in the expression first.');
      return T('比較字母與指數。'+(index===2?'常數項':'一次項')+'不影響指定項的係數。',
        'Compare the variable and power. A '+(index===2?'constant':'linear term')+' cannot affect this coefficient.');
    }
    q('[data-c-error]').innerHTML=warning();

    function reject(kind,index){
      s.error={kind,index};
      q('[data-c-error]').innerHTML=warning();
    }
    function focus(key){refresh(selector(key));}
    function match(index,from){
      s.pick=null;
      const which=letter(index);
      if(from&&Number(from.split(':')[2])!==index)s.error={kind:'mismatch'};
      else if(!which)s.error={kind:'known',index};
      else{
        if(!s.columns.includes(which)){save();s.columns.push(which);}
        s.error=null;
      }
      focus('pair-select:'+index);
    }
    function drop(from,to){
      if(s.pair){
        if(to.startsWith('match:'))match(+to.split(':')[1],from);
        return;
      }
      if(to!=='contributors')return;
      const index=+from.split(':')[1];
      s.pick=null;
      if(![0,3].includes(index))s.error={kind:'power',index};
      else if(s.picked.includes(index))s.error={kind:'duplicate'};
      else{save();s.picked.push(index);s.error=null;}
      focus('receiver:contributors');
    }
    connect({target:(from,to)=>s.pair?to==='match:'+from.split(':')[2]:
      to==='contributors'&&['source:0','source:3'].includes(from),drop});
    root.onclick=e=>{
      const key=e.target.closest('[data-action]')?.dataset.action;
      if(!key)return;
      const [cmd,arg]=key.split(':');
      s.error=null;
      if(cmd==='object'){
        const next=key.slice('object:'.length);
        s.pick=next===s.pick?null:next;
      }else if(cmd==='receiver'){
        if(s.pick)drop(s.pick,arg);
        else reject('tray');
        return;
      }else if(cmd==='pair-select')return match(+arg,s.pick);
      else if(cmd==='coeff-show')s.view.one=!s.view.one;
      else if(cmd==='pair-show')s.view[arg]=!s.view[arg];
      else{
        save(cmd==='coeff-pair'?'scene':'model');s.pick=null;
        if(cmd==='coeff-pair')s.pair=!s.pair;
        if(cmd==='coeff-sign')s.subtract=!s.subtract;
        if(cmd==='coeff-swap')s.second=!s.second;
        if(cmd==='coeff-negative')s.negative=!s.negative;
        if(cmd==='pair-switch')s.linear=!s.linear;
        if(cmd==='pair-sign')s.linearB=-s.linearB;
      }
      focus(key);
    };
    root.onkeydown=e=>{
      if(e.key==='Escape'&&s.pick){
        const key='object:'+s.pick;
        e.preventDefault();s.pick=null;s.error=null;focus(key);
      }
      if(e.key==='Enter'&&e.target.dataset.coefficient)e.target.blur();
    };
    // Preview valid prefixes without changing the committed model or its
    // history. Typing 13 in a field capped at 12 must not commit 1.
    const committed=s;
    let pending;
    function input(e){
      const el=e.target,key=el.dataset.coefficient;
      if(!key)return;
      const preview=e.type==='input'&&el===document.activeElement;
      pending=preview?el:null;
      const trial=['guess','trialP','trialQ'].includes(key);
      const empty=el.value===''&&!el.validity.badInput;
      const value=trial&&empty?null:el.valueAsNumber;
      const valid=value===null||accepts(key,value);
      s=committed;
      if(preview){
        s={...committed,error:null};
        if(valid)s[key]=value;
      }else if(valid){
        if(value!==s[key]){save();s[key]=value;}
        s.error=null;
      }else{
        el.value=s[key]??'';
      }
      c=single(s);d=pair(s);
      const fresh=document.createElement('template');
      fresh.innerHTML=s.pair?two():one();
      for(const css of ['.c62-expression','.c62-tray','[data-c-test]','[data-c-error]','[data-c-proof]','[data-c-solution]','[data-c-trace]']){
        const nodes=root.querySelectorAll(css);
        fresh.content.querySelectorAll(css).forEach((node,i)=>{
          if(nodes[i].innerHTML!==node.innerHTML)nodes[i].replaceWith(node);
        });
      }
      if(!valid)reject('field',key);
    }
    root.oninput=input;
    root.onchange=input;
    root.onfocusout=e=>{if(pending===e.target)input(e);};
  }
  const api={initial,single,pair,accepts,render};
  host.SumCoefficient=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
