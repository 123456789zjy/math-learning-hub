// P63g–i. Keep a product intact until the teacher chooses a transformation.
// For unknowns, distinguish the fixed target, a hypothetical value, and the
// signed terms responsible for each power of x.
(function(host){
  'use strict';
  const A=host.Algebra, M=host.PolynomialOperations;
  const t=A.term, num=A.number, variable=k=>'<i>'+k+'</i>', x=variable('x');
  const math=html=>'<span class="math">'+html+'</span>';
  const par=n=>n<0?'('+num(n)+')':num(n);
  const times=(terms,n)=>terms.map(a=>t(a.n*n,a.x));
  const product=(a,b)=>M.simplify(M.raw(M.product(M.leaf(...a),M.leaf(...b))));
  const bracket=ts=>'('+M.show(ts)+')';
  const op=n=>n<0?' − ':' + ';
  const btn=(id,label,css='',pressed=null,attr='')=>
    '<button type="button" data-path="'+id+'" class="'+css+'" '+
    (pressed===null?'':'aria-pressed="'+pressed+'" ')+attr+'>'+label+'</button>';
  const focus=id=>'[data-path="'+id+'"]';
  const item=(s,id,label,attr='',css='')=>btn(id,label,'math term-card '+css,s.pick===id,
    'data-object="'+id+'" data-receiver="'+id+'" '+attr);
  const error=()=>'<div class="wrong p63-warning" role="status" data-path-error></div>';
  const field=(name,label,n,min,max)=>'<label>'+label+
    '<input data-path-input="'+name+'" type="number" min="'+min+'" max="'+max+'" step="1" value="'+(n??'')+'"></label>';

  function initial(scene,index=0){
    if(scene==='mixed'){
      const sample=index%3;
      return {sample,sign:-1,d:sample===0?-4:-2,left:false,right:false,outer:false,spread:false,
        moved:null,view:{masked:false,final:false,trace:false},error:null,pick:null};
    }
    const sample=index%4;
    return {sample,dual:sample>=2,swap:sample%2===1,flip:sample%2===1?1:-1,target:sample%2===1?7:-14,
      constant:sample%2===1?-2:2,known:sample%2===1?2:3,
      trial:null,trialQ:null,chosen:[],active:null,view:{solved:[],masked:false},pick:null,error:null};
  }

  // Multiplication inside a difference, optionally with a common multiplier.
  function mixedModel(s){
    const nested=s.sample===1,third=s.sample===2,scale=nested?-3:1,mult=third?3:1;
    const left=nested?[t(4,2)]:third?[t(2)]:product([t(1,1)],[t(3,1),t(-1)]);
    const a=nested?[t(1,1)]:[t(1,1),t(2)],b=[t(1,1),t(s.d)];
    const right=times(product(a,b),mult);
    const result=M.simplify(times(left,scale).concat(times(right,scale*s.sign)));
    return {nested,third,scale,mult,left,a,b,right,result};
  }
  function mixedStep(s,m){
    const {nested,third,scale,mult,left,a,b,right}=m;
    const outside=nested&&!s.outer;
    const factor=outside?1:scale;
    const sign=factor*s.sign;
    const l=s.left||nested||third?M.show(times(left,factor)):'<i>x</i>(3<i>x</i> − 1)';
    let tail;
    if(s.spread||s.right&&s.moved){
      tail=times(right,sign).map(u=>' '+A.display(u,true)).join(' ');
    }else if(s.right){
      tail=op(sign)+'[ '+M.show(times(right,Math.abs(sign)))+' ]';
    }else{
      const moved=s.moved&&sign<0;
      const magnitude=mult*Math.abs(sign);
      const first=times(a,moved&&s.moved==='first'?-1:1),second=times(b,moved&&s.moved==='second'?-1:1);
      tail=op(moved?1:sign)+(magnitude===1?'':magnitude)+
        (first.length>1||first[0].n<0?bracket(first):M.show(first))+bracket(second);
    }
    const row=l+tail;
    return outside?num(scale)+'[ '+row+' ]':row;
  }
  function mixed({s,root,T,refresh,save,connect}){
    const m=mixedModel(s),v=s.view,{nested,third,mult,scale,left,a,b,right,result}=m;
    const question=nested?T('先乘入外面的數，還是先展開裏面的乘積？','Distribute the outer factor or expand inside first?'):
      third?T('兩個一次項會抵消嗎？常數項又怎樣？','Do the linear terms cancel? What happens to the constant?'):
      T('可以先算右邊嗎？中間的符號會跟着哪些項？','Can we start on the right? Which terms take the middle sign?');
    const changed=s.left||s.right||s.outer||s.moved;
    const sign=s.sign*(s.outer?scale:1);
    const lhs=nested||third?M.show(left):x+'(3'+x+' − 1)';
    const rhs=(mult===1?'':mult)+(a.length===1?M.show(a):bracket(a))+bracket(b);
    const line=(nested?item(s,'outer',num(scale))+'<span>[</span>':'')+
      (nested||third?'<span>'+lhs+'</span>':item(s,'left',lhs))+
      item(s,'sign',op(s.sign),'','p63-operation')+item(s,'right',rhs)+(nested?'<span>]</span>':'');
    const tray=btn('tray',!changed?T('把乘積拖到這裏展開','Drag a product here to expand'):
      v.masked?T('步驟已收起','Steps hidden'):math('= '+mixedStep(s,m)),'p63-tray',null,'data-receiver="tray"');
    const canMove=sign<0&&!s.right&&!s.moved;
    const choices=canMove?'<div class="tools63 p63-route">'+
      T('把負號移入','Move the minus into')+
      btn('first',math(bracket(a)),'',null,'data-receiver="first"')+
      btn('second',math(bracket(b)),'',null,'data-receiver="second"')+
      btn('both',T('兩個因子','Both factors'),'',null,'data-receiver="both"')+
      btn('part',T('只改一項','One term only'),'',null,'data-receiver="part"')+'</div>':'';
    // The original sign stays on the givens. The live line consumes it exactly once.
    const explain=s.moved?T('已把負號移入一個完整因子。','One whole factor has absorbed the minus.'):s.right&&!s.spread?
      T('方括號前的符號作用於整組。','The sign outside the square brackets applies to every term inside.'):'';
    const tool=(id,zh,en,on)=>btn(id,T(zh,en),'',on);
    const constant=scale*s.sign*mult*2*s.d;
    const trace=nested?num(scale)+' × ('+op(s.sign).trim()+x+') × '+par(s.d)+' = '+A.display(t(scale*s.sign*s.d,1)):
      op(s.sign).trim()+'['+(third?'3 × ':'')+'2 × '+par(s.d)+'] = '+num(constant);
    root.innerHTML='<h2>'+question+'</h2><div class="p63-origin math" data-mixed-original>'+line+'</div>'+
      '<div class="lab-caption">'+T('拖動乘積或點選後再點虛線區。可把負號拖到下方的因子。','Drag a product or select it and tap the dashed box. Try dragging a minus onto a factor below.')+'</div>'+
      tray+error()+choices+
      '<div class="tools63 p63-route">'+
      (!s.left&&!nested&&!third?tool('expand-left','展開左積','Expand left'):'')+
      (!s.right?tool('expand-right','展開右積','Expand right'):!s.spread&&!s.moved?tool('spread','分配整組符號','Apply sign to group'):'')+
      (nested&&!s.outer?tool('apply-outer','分配外因子','Distribute outside factor'):'')+
      tool('switch',s.sign===1?'改為相減':'改為相加',s.sign===1?'Subtract instead':'Add instead')+
      field('d',T('末項','Last term'),s.d,-9,9)+'</div>'+
      '<div class="tools63 p63-route">'+
      tool('trace',nested?'追蹤一次項':'追蹤常數乘積',nested?'Trace linear term':'Trace constant product',v.trace&&!v.masked)+
      tool('final',v.final&&!v.masked?'隱藏結果':'合併同類項',v.final&&!v.masked?'Hide result':'Collect like terms',v.final&&!v.masked)+
      (changed||v.final||v.trace||v.masked?tool('mask',v.masked?'還原步驟':'收起全部',v.masked?'Restore steps':'Conceal all',v.masked):'')+'</div>'+
      (!v.masked?'<div class="lab-caption">'+explain+'</div>'+
        (v.trace?'<div class="evidence63" data-mixed-trace>'+math(trace)+'</div>':'')+
        (v.final?'<div class="evidence63" data-mixed-final>'+math('= '+M.show(times(left,scale))+
          times(right,scale*s.sign).map(u=>' '+A.display(u,true)).join(' ')+' = '+M.show(result))+'</div>':''):'');
    const errors={
      both:['兩個因子都改號，負負相乘又變正，原來的負號去了哪裏？','Negating both factors gives a positive multiplier. Where did the minus go?'],
      part:['負號要作用於所選因子的每一項。','Negate every term in the chosen factor.'],
      across:['兩個乘積還未展開，不能跨過乘號合併項。','Terms in separate products cannot be collected before multiplication.'],
      sign:['要移入的是一個負號。先看當前算式的符號。','Check the sign of the current product before moving a minus.'],
      select:['先選一個乘積。','Select a product first.']
    };
    function change(id,object){
      save();Object.assign(s,object);s.pick=null;s.error=null;
      refresh(focus(id));
    }
    function reject(kind){
      s.error=kind;s.pick=null;refresh(focus('right'));
    }
    function act(from,to){
      if(from===to)return;
      if(to==='both'||to==='part')return reject(to);
      if(from==='sign'){
        if(to==='first'||to==='second'){
          if(!canMove)return reject('sign');
          return change('right',{moved:to});
        }
        if(s.right&&!s.spread&&!s.moved&&to==='tray')return change('tray',{spread:true});
        return reject('sign');
      }
      if(to!=='tray')return reject('across');
      if(!from)return reject('select');
      if(!s[from])change('tray',from==='outer'?{outer:true,moved:null}:{[from]:true});
      else {s.pick=null;refresh(focus(from));}
    }
    connect({target:(from,to)=>from==='sign'?canMove&&['first','second'].includes(to)||s.right&&!s.spread&&!s.moved&&to==='tray':to==='tray',drop:act});
    root.onclick=e=>{
      const id=e.target.closest('[data-path]')?.dataset.path;
      if(!id)return;
      if(['outer','left','right','sign'].includes(id)){
        if(s.pick&&s.pick!==id)return act(s.pick,id);
        s.pick=s.pick===id?null:id;s.error=null;
      }else if(id==='tray')return act(s.pick,id);
      else if(['first','second','part','both'].includes(id))return act('sign',id);
      else if(id==='expand-left')return act('left','tray');
      else if(id==='expand-right')return act('right','tray');
      else if(id==='apply-outer')return act('outer','tray');
      else if(id==='spread')return act('sign','tray');
      else if(id==='switch')return change('switch',{sign:-s.sign,moved:null});
      else if(id==='mask')v.masked=!v.masked;
      else if(id==='trace'||id==='final'){
        if(v.masked){v.trace=false;v.final=false;}
        v[id]=!v[id];v.masked=false;
      }
      refresh(focus(id));
    };
    if(s.error&&errors[s.error]){
      root.querySelector('[data-path-error]').textContent=T(...errors[s.error]);
      root.querySelector('[data-path=right]').classList.add('p63-alert');
    }
  }

  // Each cell either contributes a fixed integer or multiplies the one
  // unknown in the factors. The second unknown is on the result side only.
  const unknown=(name,n,power=0)=>({...t(n,power),name});
  const glyph=(a,plus=false)=>{
    if(!a.name&&a.n)return A.display(a,plus);
    const sign=a.n<0?'−':plus?'+':'';
    const magnitude=Math.abs(a.n);
    return sign+(magnitude===1?'':magnitude)+(a.name?variable(a.name):'')+
      (a.x?A.display(t(1,a.x)):'');
  };
  const grouped=terms=>'('+terms.map((a,i)=>glyph(a,i>0)).join(' ')+')';
  const wrap=a=>a.n<0?'('+glyph(a)+')':glyph(a);
  function model(s){
    const sym=s.dual?'p':'k',u=unknown(sym,s.flip,s.dual?1:0);
    const [left,right]=s.dual?
      s.swap?[[t(s.known,1),t(1)],[t(1,2),u,t(s.constant)]]:
        [[t(1,2),u,t(s.constant)],[t(s.known,1),t(4)]]:
      s.swap?[[t(2,1),u],[t(3,1),t(-1)]]:
        [[t(3,1),t(-2)],[t(1,1),u]];
    const cells=left.flatMap((a,i)=>right.map((b,j)=>({
      d:1,id:'cell-'+i+'-'+j,a,b,x:a.x+b.x,n:a.n*b.n,name:a.name||b.name
    })));
    const columns=[...new Set(cells.map(a=>a.x))].map(power=>{
      const members=cells.filter(a=>a.x===power);
      const slope=members.find(a=>a.name)?.n||0;
      const offset=members.reduce((n,a)=>n+(a.name?0:a.n),0);
      return {power,members,slope,offset,value:n=>slope*n+offset};
    }).sort((a,b)=>b.power-a.power);
    const linear=columns.find(c=>c.power===1);
    const solution=s.dual?s.swap?3:2:(s.target-linear.offset)/linear.slope||0;
    const qPower=s.swap?3:0;
    for(const c of columns){
      c.letter=c.slope?sym:s.dual&&c.power===qPower?'q':null;
      c.target=c.value(solution);
    }
    return {left,right,cells,columns,solution,sym};
  }
  const columnName=(k,T)=>k===0?T('常數項','Constant'):
    math(A.display(t(1,k)))+' '+T('的係數','coefficient');
  function equation(c){
    const terms=c.members.map((a,i)=>c.letter==='q'?glyph(a.a)+' × '+wrap(a.b):glyph({...a,x:0},i>0));
    if(c.letter==='q'&&c.power)return num(c.members[0].a.n)+' × '+par(c.members[0].b.n)+' = '+variable('q');
    return terms.join(' ')+' = '+(c.letter==='q'?variable('q'):num(c.target));
  }
  function trialLine(c,s,T){
    if(!c.letter)return '';
    const isQ=c.letter==='q',trial=isQ?s.trialQ:s.trial;
    if(trial===null)return '';
    const actual=c.value(trial);
    const fits=isQ?trial===actual:c.target===actual;
    const substituted=c.members.map((a,i)=>{
      if(!a.name)return (i?op(a.n):a.n<0?'−':'')+Math.abs(a.n);
      return (i?op(a.n):a.n<0?'−':'')+Math.abs(a.n)+' × '+par(trial);
    }).join('');
    const calculation=isQ?num(trial)+(fits?' = ':' ≠ ')+num(actual):
      substituted+' = '+num(actual)+(fits?'':' ≠ '+num(c.target));
    return '<span class="'+(fits?'good':'wrong')+'">'+math(calculation)+'　'+
      (fits?T('符合','Matches'):T('不符合','Does not match'))+'</span>';
  }
  function solveLine(c){
    if(c.letter==='q')return variable('q')+' = '+num(c.target);
    const difference=c.target-c.offset;
    return num(c.slope)+' × '+variable(c.letter)+' = '+num(difference)+'　⇒　'+
      variable(c.letter)+' = '+num(difference)+' ÷ '+par(c.slope)+' = '+num(difference/c.slope||0);
  }
  function coefficient({s,root,refresh,T,save,connect}){
    const {left,right,cells,columns,sym}=model(s),v=s.view;
    const find=k=>columns.find(c=>c.power===k);
    const selected=id=>s.chosen.includes(id);
    const pairText=cell=>glyph(cell.a)+' × '+wrap(cell.b);
    const goal=c=>{
      const label=s.dual?glyph(c.letter==='q'?unknown('q',1,c.power):t(c.target,c.power),c.power<3):
        columnName(1,T)+math(' = '+num(c.target));
      return btn('col-'+c.power,label,s.dual?'math term-card':'',s.active===c.power,'data-receiver="col-'+c.power+'"');
    };
    const question=s.dual?
      T('哪些欄可以求 '+variable('p')+'？還可以從哪一欄求 '+variable('q')+'？',
        'Which columns determine '+variable('p')+'? Which gives '+variable('q')+'?'):
      T('只求一次項的係數，哪兩格就夠？','Which two cells give the coefficient of '+x+'?');
    const board='<div class="p63-origin" data-path-given>'+math(grouped(left)+grouped(right))+
      (s.dual?math('=')+columns.map(goal).join(''):goal(find(1)))+'</div>';
    const cellsUI='<div class="p63-grid" style="--across:'+right.length+'">'+
      '<span class="math">×</span>'+right.map(a=>math(glyph(a))).join('')+
      left.map((a,i)=>math(glyph(a))+right.map((b,j)=>{
        const cell=cells[i*right.length+j];
        const used=selected(cell.id);
        return item(s,cell.id,pairText(cell),used?'data-paired':'',used?'p63-used':'');
      }).join('')).join('')+'</div>';
    function panel(c){
      const all=c.members.every(a=>selected(a.id)),shown=v.solved.includes(c.power);
      const trace=c.members.map(a=>{
        const have=selected(a.id);
        const equation=pairText(a)+(c.letter==='q'?'':' = '+glyph(a));
        return '<span class="p63-line math">'+(have?v.masked?'✓':equation:'□')+'</span>';
      }).join('');
      return '<section class="p63-panel" data-column="'+c.power+'">'+
        '<div class="tools63">'+columnName(c.power,T)+
        (s.dual?'':btn('take-all',T('找出兩格','Find both cells')))+
        (c.letter?btn('solve-'+c.power,(!v.masked&&shown?T('隱藏','Hide'):T('揭示','Show'))+' '+math(variable(c.letter)),'',shown&&!v.masked):'')+
        '</div><div class="p63-pairs" data-receiver="col-'+c.power+'">'+trace+'</div>'+
        (all&&!v.masked?'<div class="math" data-path-equation>'+equation(c)+'</div>'+
          (!c.letter?'<div class="lab-caption">'+T('這一欄只能核對已知數。','This only checks known values.')+'</div>':'')+
          (shown&&c.letter?'<div class="math evidence63" data-path-solution>'+solveLine(c)+'</div>':''):'')+
        (v.masked?'':'<div data-path-trial>'+trialLine(c,s,T)+'</div>')+'</section>';
    }
    // The single-unknown problem gives only the linear coefficient. Do not
    // manufacture other target values from its solution or compare against them.
    const inspect=columns.filter(c=>s.dual?
      c.power===s.active||c.members.some(a=>selected(a.id))||
      (c.letter==='p'&&s.trial!==null)||(c.letter==='q'&&s.trialQ!==null):c.power===1);
    inspect.sort((a,b)=>Number(b.power===s.active)-Number(a.power===s.active));
    const work=inspect.map(panel).join('');
    const prompt=s.dual?T('點選右式一項，或拖一格到對應項。','Tap a term on the right or drag a product to its term.'):
      T('點選乘法格或把它拖到一次項欄。','Tap a cell or drag it to the linear column.');
    const attempt=(key,symbol,max)=>field(key,T('試填','Try')+' '+math(variable(symbol)),s[key],-max,max);
    root.innerHTML='<div class="tools63 p63-heading"><h2>'+question+'</h2>'+
      btn('dual',s.dual?T('一個未知數','One unknown'):T('兩個未知數','Two unknowns'),'',s.dual)+'</div>'+
      board+'<div class="lab-caption">'+prompt+'</div>'+
      '<div class="p63-layout"><div>'+cellsUI+error()+
      '<div class="tools63 p63-route">'+attempt('trial',sym,s.dual?9:12)+
      (s.dual?attempt('trialQ','q',81)+field('constant',T('改常數','Change constant'),s.constant,-6,6)+
        field('known',T('已知一次項係數','Known linear coefficient'),s.known,-6,6):
        field('target',T('目標係數','Target'),s.target,-38,34)+
        btn('flip',math(glyph(unknown('k',s.flip),true)+' → '+glyph(unknown('k',-s.flip),true))))+
      btn('variant',T('對照另一式','Another product'))+
      btn('mask',v.masked?T('還原證據','Restore evidence'):T('收起證據','Conceal evidence'),'',v.masked)+'</div></div>'+
      '<div class="p63-evidence">'+(work||'<div class="p63-pending">'+T('先找哪一項？','Which term first?')+'</div>')+'</div></div>';
    function select(c,source){
      const ids=(source?[source]:c.members).map(a=>a.id).filter(id=>!selected(id));
      if(ids.length){save();s.chosen.push(...ids);}
      s.pick=null;s.active=c.power;s.error=null;
      refresh(focus(source?source.id:'col-'+c.power));
    }
    function target(from,to){
      const cell=cells.find(a=>a.id===from);
      return cell&&to==='col-'+cell.x&&(s.dual||cell.x===1);
    }
    function drop(from,to){
      const cell=cells.find(a=>a.id===from);
      if(!cell||from===to)return;
      if(!target(from,to)){
        s.error=cell.id;
        refresh(focus(cell.id));return;
      }
      select(find(cell.x),cell);
    }
    connect({target,drop});
    root.onclick=e=>{
      const id=e.target.closest('[data-path]')?.dataset.path;
      if(!id)return;
      const [cmd,arg]=id.split('-');
      s.error=null;
      if(cmd==='cell'){
        const a=cells.find(cell=>cell.id===id);
        return drop(id,'col-'+(s.dual?a.x:1));
      }
      if(cmd==='col'){
        if(s.dual)return select(find(+arg));
        s.active=s.active===1?null:1;
      }else if(id==='take-all')return select(find(1));
      else if(cmd==='solve'){
        const c=find(+arg);
        if(!v.masked&&v.solved.includes(c.power))v.solved=v.solved.filter(k=>k!==c.power);
        else{
          if(v.masked)v.solved=[];
          if(!v.solved.includes(c.power))v.solved.push(c.power);
          v.masked=false;return select(c);
        }
      }else if(id==='dual'||id==='variant'){
        save('scene');
        const next=id==='dual'?(s.sample+2)%4:s.sample^1;
        Object.assign(s,initial('coefficient',next));
      }else if(id==='flip'){save();s.flip*=-1;}
      else if(id==='mask')v.masked=!v.masked;
      refresh(focus(id));
    };
    if(s.error){
      const a=cells.find(item=>item.id===s.error);
      if(a)root.querySelector('[data-path-error]').innerHTML=math(pairText(a))+'　'+
        (a.x===0?T('字母常數不含 x。這一格只影響常數項。','The constant contains no x. This cell affects only the constant term.'):
          T('只可配對相同次方。這一格屬於','Match the same power. This cell contributes to')+' '+columnName(a.x,T));
    }
  }
  function accepts(key,n,s){
    if(!Number.isInteger(n))return false;
    if(key==='target'){
      const k=model({...s,target:n}).solution;
      return Number.isInteger(k)&&Math.abs(k)<=12;
    }
    if(key==='trial'||key==='trialQ')return Math.abs(n)<=(key==='trialQ'?81:s.dual?9:12);
    return n!==0&&Math.abs(n)<=(key==='d'?9:6);
  }
  function render(ctx){
    const {root,s,scene,T,save,refresh}=ctx;
    const paint=scene==='mixed'?mixed:coefficient;
    paint(ctx);
    root.onkeydown=e=>{
      if(e.key==='Escape'&&s.pick){
        const id=s.pick;e.preventDefault();s.pick=null;s.error=null;refresh(focus(id));
      }
      if(e.target.hasAttribute('data-path-input')&&e.key==='Enter')e.target.blur();
    };
    // Never replace an active number field. Repaint only the mathematical
    // evidence on input. Commit once on blur, never a prefix of a rejected edit.
    let pending;
    function edit(e){
      const el=e.target,key=el.dataset.pathInput;
      if(!key)return;
      const preview=e.type==='input'&&el===document.activeElement;
      pending=preview?el:null;
      const blank=key.startsWith('trial')&&!el.value&&!el.validity.badInput;
      const n=blank?null:el.valueAsNumber,valid=blank||accepts(key,n,s);
      if(!preview){
        if(valid&&s[key]!==n){save();s[key]=n;}
        else if(!valid)el.value=s[key]??'';
        s.error=null;
      }
      const copy=document.createElement('div');
      paint({...ctx,s:{...s,...(valid?{[key]:n}:{}),error:null},root:copy,connect:()=>{}});
      for(const selector of ['.p63-origin','.p63-grid','.p63-evidence','.p63-tray','[data-mixed-final]','[data-mixed-trace]']){
        const here=root.querySelector(selector),next=copy.querySelector(selector);
        if(here&&next&&here.outerHTML!==next.outerHTML)here.replaceWith(next);
      }
      const msg=root.querySelector('[data-path-error]');
      msg.textContent=valid?'':key==='target'?
        T('目標加 2 後須能被 3 整除，且解要在 −12 至 12 之間。','The target plus 2 must be divisible by 3 and the solution within −12 to 12.'):
        (key.startsWith('trial')?T('請輸入整數','Enter an integer'):T('請輸入非零整數','Enter a nonzero integer'))+' ('+el.min+' … '+el.max+').';
    }
    root.oninput=edit;
    root.onchange=edit;
    root.onfocusout=e=>{if(e.target===pending)edit(e);};
  }
  host.ProductPaths={initial,mixedModel,mixedStep,model,accepts,render};
})(globalThis);
