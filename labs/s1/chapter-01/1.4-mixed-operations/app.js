(() => {
  'use strict';
  const {lesson,T}=S1FoundationUI, R=MathRenderer, M=OperationBench;
  const host=document.createElement('section');
  host.className='lab-panel lab-workspace foundation-model operations';
  lesson.append(host);

  const samples=[
    ['先加還是先乘？','Add or multiply first?'],
    ['改變括號的範圍','Move the brackets'],
    ['同級乘除','Division and multiplication'],
    ['含平方的算式','A square in the expression'],
    ['兩組括號','Two independent pairs'],
    ['除以一個積','Divide by a product'],
    ['除以一個差','Divide by a difference'],
    ['小數與分數','Decimals and fractions'],
    ['分數加減','Adding and subtracting fractions'],
    ['三層括號','Three nested pairs']
  ];
  const issues={
    group:['從左至右最少框起兩個數。','Enclose at least two numbers from left to right.'],
    input:['請輸入 0 至 99 的整數、最多兩位小數，或分子和分母各至多兩位的分數。','Use 0–99, up to two decimal places or a fraction with up to two digits per part.'],
    zero:['除數或分母不能是 0。保留原式。','A divisor or denominator cannot be zero. The expression is unchanged.'],
    negative:['這樣分組會出現負數，本節先用非負數。原式不變。','That would give a negative intermediate value. Keep all steps non-negative in this lesson.'],
    adjacent:['只可把相鄰的兩張數卡合併。','Combine two neighbouring number cards.'],
    convert:['先處理括號內的部分。','Work within the brackets first.']
  };
  const fresh=i=>({...M.start(i),compare:false});
  let s=fresh(0), undo=[],redo=[],reveal=false,why=false,edit=false,feedback=null,chosen=null,drag=null;
  const btn=(key,label,attrs='')=>'<button type="button" data-model="'+key+'" '+attrs+'>'+label+'</button>';
  const toggle=(key,label,on)=>btn(key,label,'aria-pressed="'+on+'"');
  const number=([n,d])=>d===1n?String(n):R.fraction(String(n),String(d));
  const literal=t=>t.raw.includes('/')?R.fraction(...t.raw.split('/')):t.raw;
  const rawPower=t=>t.raw.includes('/')?'('+literal(t)+')':literal(t);
  const fmtValue=pair=>{
    const [a,b]=pair, dec=M.decimal(pair);
    const mixed=a>b&&b!==1n?' = '+String(a/b)+R.fraction(String(a%b),String(b)):'';
    return number(pair)+mixed+(b>1n&&dec!==null?' = '+dec:'');
  };
  function fail(key){
    feedback={text:issues[key]||issues.input};
    draw();
  }
  function update(next){
    try{M.build(next);if(next.compare)M.build({...next,groups:[]});}
    catch(e){fail(e.message);return;}
    undo.push(s);if(undo.length>75)undo.shift();
    redo=[];s=next;feedback=null;chosen=null;draw();
  }
  function history(from,to){
    if(!from.length)return;
    to.push(s);s=from.pop();chosen=feedback=null;draw();
  }
  const original=()=>({...s,steps:[]});
  const source=()=>M.build(original());
  const noGroup=()=>M.build({...original(),groups:[]});
  function group(from,to){
    try{update(M.regroup(s,from,to));}
    catch(e){fail(e.message);}
  }
  function selectGroup(i){
    if(chosen?.kind!=='slot'){chosen={kind:'slot',i};feedback=null;draw();return;}
    const start=chosen.i;chosen=null;
    group(Math.min(start,i),Math.max(start,i));
  }
  function operate(path){
    const t=M.nodes(M.build(s)).find(x=>x.path===path);
    if(!t)return;
    if(M.ready(t)){update(M.reduce(s,path));return;}
    const wait=!t.a.leaf?t.a:t.b;
    const cause=M.nodes(wait).find(M.ready);
    const note=wait.group?issues.convert:wait.power?['先算平方，再用整個平方的值。','Work out the square before using its value.']:
      '×÷'.includes(wait.op)&&'+−'.includes(t.op)?['乘除先於加減。','Multiplication and division come before addition and subtraction.']:
      ['這兩個運算同級，按從左至右的次序計算。','These operations have equal priority. Work from left to right.'];
    feedback={path,help:cause.path,text:note,part:cause};
    chosen=null;draw();
  }
  const parens=[['(',')'],['[',']'],['{','}']];
  function formula(t,active=false,prefix='',suffix=''){
    // Brackets stay on the same line as the first and last number of their group.
    if(t.group&&!t.done){
      const depth=M.nodes(t).filter(n=>n.group).length-1;
      const [left,right]=parens[Math.min(depth,2)];
      prefix+='<span class="bracket">'+left+'</span>';
      suffix='<span class="bracket">'+right+'</span>'+suffix;
    }
    const role=t.path===feedback?.path?' miss':t.path===feedback?.help?' clue':'';
    const action=(text,name)=>active?btn('calculate:'+t.path,text,'class="operator'+role+'" aria-label="'+name+'"'):text;
    if(t.op&&!t.done){
      return formula(t.a,active,prefix)+action(t.op,T('計算','Calculate')+' '+t.op)+formula(t.b,active,'',suffix);
    }else{
      const v=t.done?number(t.value):t.power?rawPower(t):literal(t);
      const card=active&&!t.leaf?'<span class="base">'+v+'</span>':active&&!M.build(s).leaf?
        btn('card:'+t.lo,v,'class="operand'+(t.done?' combined':'')+'" data-span="'+t.lo+','+t.hi+'" aria-pressed="'+(chosen?.kind==='card'&&chosen.i===t.lo)+'"'):
        '<span>'+v+'</span>';
      const html=prefix+card+(t.power&&!t.done?'<sup>'+action('2',T('計算平方','Square'))+'</sup>':'')+suffix;
      return active?'<span class="op-unit">'+html+'</span>':html;
    }
  }
  function comparison(){
    const [l,h]=s.groups[0]||[];
    const grip=(i,side)=>btn('grip:'+side,side==='left'?'(' : ')',
      'class="grip '+side+'" data-anchor="'+i+'" aria-label="'+(side==='left'?T('移動左括號','Move opening bracket'):T('移動右括號','Move closing bracket'))+'"');
    return '<div class="bench-compare"><div class="bench-orig">'+T('原式','Original')+'<span class="math">'+formula(noGroup())+'</span></div>'+
      '<div class="rail math">'+s.values.map((v,i)=>{
        const slot=btn('slot:'+i,literal({raw:v}),'class="slot" aria-pressed="'+(chosen?.kind==='slot'&&chosen.i===i)+'"');
        return '<span class="station'+(l<=i&&i<=h?' grouped':'')+'" data-station="'+i+'">'+
          (i===l?grip(i,'left'):'')+slot+(i===h?grip(i,'right'):'')+'</span>'+
          (s.ops[i]?'<span class="between'+(l<=i&&i<h?' grouped':'')+'">'+s.ops[i]+'</span>':'');
      }).join('')+'</div><div class="bench-legend"><span>'+T('拖動括號，或選取首尾兩個數。','Drag either bracket or choose the first and last numbers.')+'</span>'+
      btn('clear',T('移除括號','Clear brackets'),s.groups.length?'':'disabled')+'</div></div>';
  }
  function trace(){
    const historyRows=s.steps.map((path,i)=>{
      const old=M.build({...s,steps:s.steps.slice(0,i)});
      const t=M.nodes(old).find(n=>n.path===path);
      return '<li class="math">'+formula(t)+' = '+number(t.value)+'</li>';
    });
    const label=s.compare?T('只改括號，結果一定會變嗎？','Do brackets always change the result?'):
      s.index===4?T('左右兩邊，哪一邊可以先算？','Can either side go first?'):
      [5,6,9].includes(s.index)?T('除號後面，哪些數要合成一組？','What makes up the whole divisor?'):
      s.index===3?T('平方只作用在哪個數上？','Which number is squared?'):
      s.index===2?T('先把後兩個數相乘，會改變除數嗎？','Would multiplying the last pair change the divisor?'):
      T('哪兩張數卡可以先合併？','Which two number cards can you combine first?');
    return '<aside class="reasoning"><h2>'+label+'</h2>'+
      (historyRows.length?'<ol>'+historyRows.join('')+'</ol>':'')+
      (feedback?'<div class="bench-warning" role="status">'+T(...feedback.text)+
        (feedback.part?'<div class="math">'+formula(feedback.part)+'</div>':'')+'</div>':'')+
      (why?'<div class="rule">'+T('先處理括號內的算式。每一層先算冪，然後乘除，最後加減。同級從左至右。互相獨立的兩組可分開計算。','Work inside brackets. At each level, evaluate powers, then products and quotients, then sums and differences. Work left to right within each rank. Separate groups can be evaluated independently.')+'</div>':'')+
      '<div class="op-controls">'+toggle('rule',T('運算規則','Order rules'),why)+
        btn(reveal?'conceal':'reveal',reveal?T('隱藏結果','Hide results'):T('揭示結果','Show results'),'class="primary"')+'</div>'+
      (reveal?'<div class="info math">'+(s.compare?'<div>'+formula(noGroup())+' = '+fmtValue(noGroup().value)+'</div>':'')+
        '<div>'+formula(source())+' = '+fmtValue(source().value)+'</div></div>':'')+'</aside>';
  }
  function draw(){
    const focus=document.activeElement?.dataset?.model;
    const tree=M.build(s);
    const history= s.steps.length && !tree.leaf?'<div class="prior math">'+formula(source())+'</div>':'';
    const editPanel=edit?'<div class="op-edit op-controls">'+s.values.map((n,i)=>
      '<input type="text" inputmode="text" autocomplete="off" maxlength="5" aria-label="'+T('數卡','Number')+' '+(i+1)+'" data-value="'+i+'" value="'+n+'">'+(s.ops[i]||'')).join('')+
      '<small>'+T('分數可輸入 3/4。','Enter a fraction as 3/4.')+'</small></div>':'';
    host.innerHTML='<div class="op-head" data-classroom-activity="'+s.index+'"><div class="op-controls"><select data-parameter="form" aria-label="'+T('算式','Expression')+'">'+
      samples.map((x,i)=>'<option value="'+i+'" '+(i===s.index?'selected':'')+'>'+T(...x)+'</option>').join('')+'</select>'+
      toggle('edit',T('改數字','Edit numbers'),edit)+
      ([0,1,2,7,8].includes(s.index)?toggle('compare',T('移動括號','Move brackets'),s.compare):'')+
      '</div><div class="op-controls">'+btn('undo',T('復原','Undo'),undo.length?'':'disabled')+btn('redo',T('重做','Redo'),redo.length?'':'disabled')+
      btn('reset',T('重設','Reset'))+'</div></div>'+editPanel+
      '<div class="op-layout"><div class="op-paper">'+(s.compare?comparison():'')+
      '<div class="op-main">'+history+'<div class="op-expression math" data-size="'+s.values.length+'">'+
      (tree.leaf?formula(source())+' = ':'')+formula(tree,true)+'</div>'+
      '<div class="op-instruction">'+(tree.leaf?T('復原一步，試試另一條路。','Undo a step to try another route.'):
        T('把一張數卡拖到相鄰數卡，或按運算符號。','Drag a number onto its neighbour or press an operator.'))+'</div></div></div>'+trace()+'</div>';
    if(focus)host.querySelector('[data-model="'+focus+'"]')?.focus({preventScroll:true});
  }
  function setValues(){
    const inputs=Array.from(host.querySelectorAll('[data-value]'));
    const values=inputs.map(x=>x.value.trim());
    if(!inputs.length||values.every((x,i)=>x===s.values[i]))return;
    const next={...s,values,steps:[]};
    update(next);
  }
  function moveCards(i,j){
    const cards=Array.from(host.querySelectorAll('[data-span]')).map(el=>el.dataset.span.split(',').map(Number));
    const a=cards.find(x=>x[0]===Math.min(i,j)),b=cards.find(x=>x[0]===Math.max(i,j));
    if(!a||!b||a[1]+1!==b[0])return fail('adjacent');
    const t=M.nodes(M.build(s)).find(t=>t.pos===a[1]);
    if(t)operate(t.path);
  }
  function act(code) {
    if(!code)return;
    const [key,arg]=code.split(':'), i=Number(arg);
    if(key==='undo')return history(undo,redo);
    if(key==='redo')return history(redo,undo);
    if(key==='calculate')return operate(arg);
    if(key==='slot')return selectGroup(i);
    if(key==='grip'){chosen=null;return;}
    if(key==='card'){
      const old=chosen?.kind==='card'?chosen.i:null;chosen=null;
      if(old===null){chosen={kind:'card',i};feedback=null;draw();return;}
      if(i!==old)return moveCards(i,old);
      return draw();
    }
    if(key==='clear')return update({...s,groups:[],steps:[]});
    if(key==='compare'){
      const groups=!s.compare?[s.index===1?[1,2]:[0,1]]:[];
      return update({...s,groups,compare:!s.compare,steps:[]});
    }
    if(key==='reset'){s=fresh(0);undo=[];redo=[];edit=why=reveal=false;}
    if(key==='edit')edit=!edit;
    if(key==='rule')why=!why;
    if(key==='reveal'||key==='conceal')reveal=key==='reveal';
    feedback=null;chosen=null;draw();
  }
  host.addEventListener('change',e=>{
    if(e.target.matches('[data-parameter=form]')){
      s=fresh(+e.target.value);undo=[];redo=[];feedback=null;chosen=null;
      reveal=why=edit=false;draw();host.querySelector('select').focus({preventScroll:true});
    }
  });
  host.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&!e.defaultPrevented){chosen=feedback=null;draw();return;}
    if(e.target.matches('[data-value]')&&e.key==='Enter'){e.preventDefault();setValues();return;}
    const which=e.target.dataset.model;
    if(!which?.startsWith('grip:')||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    const [l,h]=s.groups[0], diff=e.key==='ArrowLeft'?-1:1;
    if(which==='grip:left')group(l+diff,h);else group(l,h+diff);
  });
  // Update the stage while retaining the actual editing fields and pointer targets.
  host.addEventListener('input',e=>{
    if(!e.target.matches('[data-value]'))return;
    const values=Array.from(host.querySelectorAll('[data-value]'),n=>n.value.trim());
    const next={...s,values,steps:[]};
    try{M.build(next);if(s.compare)M.build({...next,groups:[]});}
    catch(err){
      host.querySelector('.op-layout').innerHTML='<div class="op-paper">'+T('上一次有效的算式','Last valid expression')+
        '<div class="math">'+formula(source())+'</div></div><div class="bench-warning" role="status">'+T(...issues[err.message])+'</div>';
      return;
    }
    if(values.some((x,i)=>x!==s.values[i])){undo.push(s);s=next;redo=[];}
    const fields=host.querySelector('.op-edit');
    const index=e.target.dataset.value, pos=e.target.selectionStart;
    feedback=chosen=null;draw();
    host.querySelector('.op-edit').replaceWith(fields);
    const input=fields.querySelector('[data-value="'+index+'"]');
    input.focus({preventScroll:true});input.setSelectionRange(pos,pos);
  });
  host.addEventListener('click',e=>{
    const key=e.target.closest('button')?.dataset.model;
    if(key==='card'||!key)return;
    act(key);
  });

  function cancel(){
    if(!drag)return;
    if(host.hasPointerCapture(drag.id))host.releasePointerCapture(drag.id);
    drag.ghost?.remove();drag=null;
    host.querySelectorAll('.landing,.lifted').forEach(el=>el.classList.remove('landing','lifted'));
  }
  const hit=(x,y,selector)=>document.elementFromPoint(x,y)?.closest(selector);
  host.addEventListener('pointerdown',e=>{
    const el=e.target.closest('.operand,.grip,.slot');
    if(!el||drag||!e.isPrimary||e.button!==0)return;
    drag={el,id:e.pointerId,x:e.clientX,y:e.clientY};
    host.setPointerCapture(e.pointerId);
  });
  host.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    const {el,x,y}=drag;
    if(!drag.ghost){
      if(Math.hypot(e.clientX-x,e.clientY-y)<6)return;
      const g=document.createElement('span');
      g.className='op-ghost math';g.innerHTML=el.innerHTML;
      document.body.append(g);drag.ghost=g;el.classList.add('lifted');
    }
    drag.ghost.style.transform='translate('+e.clientX+'px,'+e.clientY+'px) translate(-50%,-110%)';
    host.querySelector('.landing')?.classList.remove('landing');
    hit(e.clientX,e.clientY,el.matches('.operand')?'.operand':'.station')?.classList.add('landing');
  });
  host.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    const {el,ghost}=drag;
    const to=hit(e.clientX,e.clientY,el.matches('.operand')?'.operand':'.station');
    cancel();
    if(!ghost){if(el.contains(document.elementFromPoint(e.clientX,e.clientY)))act(el.dataset.model);return;}
    if(!to||!host.contains(to))return;
    const [key,arg]=el.dataset.model.split(':');
    chosen=null;
    if(key==='card'){if(el!==to)moveCards(+arg,+to.dataset.model.split(':')[1]);return;}
    const index=+to.dataset.station,[l,h]=s.groups[0]||[];
    if(key==='grip')group(arg==='left'?index:l,arg==='right'?index:h);
    else group(Math.min(+arg,index),Math.max(+arg,index));
  });
  host.addEventListener('pointercancel',cancel);
  host.addEventListener('lostpointercapture',e=>{if(e.target===host&&e.pointerId===drag?.id)cancel();});
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&drag){e.preventDefault();cancel();chosen=feedback=null;draw();}
  },true);
  document.addEventListener('foundation-language',()=>{cancel();draw();});
  draw();
})();
