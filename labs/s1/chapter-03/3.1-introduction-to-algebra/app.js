(() => {
  'use strict';
  const {T,lesson}=S1FoundationUI, M=ExpressionStudio, R=MathRenderer;
  const stage=document.createElement('section');
  stage.className='foundation-model lab-panel lab-workspace expressions';
  lesson.append(stage);
  const init=()=>({k:3,d:5,mass:4,numeric:false,each:true,price:2,quantity:3,
    form:'product',a:8,b:3,x:2,y:6,rows:[[]],row:0});
  let s=init(), mode='mass', shown={}, past=[], future=[], selected, drag, notice;
  const press=on=>'aria-pressed="'+!!on+'"';
  const btn=(id,label,props='')=>'<button type="button" data-model="'+id+'" '+props+'>'+label+'</button>';
  const toggle=(key,z,e)=>btn(key,T(z,e),press(shown[key]));
  const sign=n=>String(n).replace('-','−');
  const v=R.variable;
  const value=(key,lo,hi,label)=>'<label class="ex-field">'+label+
    '<span><input type="range" data-parameter="'+key+'" '+(key==='k'?'id="count"':'')+
    ' value="'+s[key]+'" min="'+lo+'" max="'+hi+'"><strong>'+sign(s[key])+'</strong></span></label>';
  const controls=html=>'<div class="ex-actions">'+html+'</div>';
  const evidence=(html,id='')=>'<div '+id+' class="ex-evidence math" aria-live="polite">'+html+'</div>';
  const quantity=(key,lo,hi)=>'<div class="ex-quantity">'+
    btn('less','−','aria-label="'+T('減一','One fewer')+'" '+(s[key]===lo?'disabled':''))+
    value(key,lo,hi,T('拖動改變數量','Drag to change the count'))+
    btn('more','+','aria-label="'+T('加一','One more')+'" '+(s[key]===hi?'disabled':''))+'</div>';
  function summary(items){
    if(items.length<6)return items.join(' + ');
    return items[0]+' + '+items[1]+' + … + '+items.at(-1);
  }
  function mass(){
    const {k,each,d,mass:x,numeric}=s, m=M.mass(k,x,d,each);
    const base=numeric?x:v('x');
    const prompt=each?T('每把尺重 '+base+' g，再各加 '+d+' g。','Each ruler weighs '+base+' g. Add '+d+' g to each.'):
      T('每把尺重 '+base+' g，整束只加 '+d+' g。','Each ruler weighs '+base+' g. Add '+d+' g once to the bundle.');
    const extra=i=>btn('extra:'+i,'+ '+d+' g','class="ex-extra math" data-grab="extra" aria-label="'+
      T('移動額外的 '+d+' 克','Move the extra '+d+' g')+'"');
    const rulers=m.pieces.map((p,i)=>'<div class="ex-ruler"><div class="ex-body" aria-hidden="true"></div><div class="ex-strip">'+
      '<span class="math">'+base+' g</span>'+(p.extra?extra(i):'')+'</div></div>').join('');
    const unit=each?'('+v('x')+' + '+d+')':v('x');
    const symbolic=(k===1?'':k)+unit+(each?'':' + '+d);
    const num=each?'('+x+' + '+d+')':x;
    const expanded=summary(m.pieces.map(()=>each?'('+base+' + '+d+')':base))+(each?'':' + '+d);
    const algebra=each?symbolic:'('+symbolic+')';
    const formula=numeric?
      (k>1?expanded+'<br>= '+k+' × '+num+(each?'':' + '+d):num+(each?'':' + '+d))+' = '+m.total+' g':
      (k>1?expanded+'<br>= ':'')+algebra+' g';
    const caption=T('份數示意，長度不代表質量。','The strips show groups, not a mass scale.');
    const figure='<div class="ex-mass'+(shown.unit?' ex-frame':'')+'">'+
      '<div class="ex-task">'+prompt+'</div>'+
      '<div data-receiver="each" class="ex-set"><div class="ex-set-caption">'+T('每把','Each')+'</div>'+
      '<div id="groups" style="--cols:'+Math.min(k,5)+';--mobile:'+Math.min(k,2)+'" data-count="'+k+'">'+rulers+'</div></div>'+
      '<div class="ex-bundle" data-receiver="bundle">'+T('整束只加一次','Once per bundle')+(m.wrap?extra('all'):'<span class="ex-landing">'+T('拖到這裏','Drop here')+'</span>')+'</div>'+
      quantity('k',1,20)+'<small>'+caption+'</small></div>';
    const tools='<h2>'+T('多一把尺，哪部分會再加一次？','One more ruler. Which parts repeat?')+'</h2>'+
      '<p>'+T('拖動金色附塊，或點選它的新位置。','Drag the gold block or choose its new position.')+'</p>'+
      controls(btn('each',T('每把','Each'),press(each))+btn('bundle',T('整束','Bundle'),press(!each)))+
      value('d',2,9,T('額外質量（克）','Extra mass (g)'))+
      controls(toggle('unit','框出一份','Frame one group')+btn('numeric',numeric?T('換成字母','Use a letter'):T('試一個數值','Try a value'),press(numeric)))+
      (numeric?value('mass',1,12,v('x')+' (g)'):'')+
      controls(btn('reveal',shown.reveal?T('隱藏總量','Hide total'):T('揭示總量','Show total'),'id="show-ruler-total" class="primary" '+press(shown.reveal)))+
      evidence(shown.reveal?formula:'','id="total"');
    return [figure,tools];
  }
  function price(){
    const {price:a,quantity:q}=s;
    const label=T('每盒售 $'+a+'，買 '+v('x')+' 盒。','Each box costs $'+a+'. Buy '+v('x')+' boxes.');
    const boxes=Array.from({length:q},()=>'<span class="ex-box">$'+a+'</span>').join('');
    const figure='<div class="ex-task">'+label+'</div><div class="ex-boxes">'+(boxes||T('沒有盒子','No boxes'))+'</div>'+
      quantity('quantity',0,15)+'<div class="math ex-large">'+v('x')+' = '+q+'</div>';
    const tools='<h2>'+T('換了盒數，哪個數仍然不變？','Which number stays fixed as the count changes?')+'</h2>'+
      value('price',1,9,T('每盒售價（元）','Price per box ($)'))+
      controls(btn('reveal',shown.reveal?T('隱藏關係','Hide relation'):T('揭示數量關係','Show the relation'),'class="primary" '+press(shown.reveal)))+
      (shown.reveal?evidence(T('總價（元）','Total ($)')+'　'+a+' × '+v('x')+' = '+(a===1?'':a)+v('x')+
        '<br>'+T('當 ','When ')+v('x')+' = '+q+'<br>'+a+' × '+q+' = '+a*q)+
        '<p>'+T('總價以元計。變數 x 代表盒數。','The total is in dollars. The variable x is the number of boxes.')+'</p>':'')+
      controls(toggle('notation','字母的簡寫','Shorthand'))+
      (shown.notation?evidence('1 × '+v('x')+' = '+v('x')+'<br>(−1) × '+v('x')+' = −'+v('x')):'');
    return [figure,tools];
  }
  const scenarios={
    product:['先減再乘','Subtract, then multiply',8,3],
    average:['整個和作被除數','Divide a sum',8,2],
    reciprocal:['整個差作除數','Divide by a difference',12,2],
    powers:['含冪的商','A quotient of powers',8,3],
    letters:['用字母乘一個差','Multiply a difference by a variable',5,3],
    difference:['減法次序','Subtraction order',8,3],
    sum:['兩數之和','A sum',8,3],
    times:['兩數之積','A product',8,3],
    quotient:['除法次序','Division order',8,3],
    ratio:['兩個字母相除','Divide two variables',8,3]
  };
  function phrase(){
    const {a,b,form}=s;
    const x=v('x'),y=v('y');
    const mark=t=>shown.reveal?'<mark>'+t+'</mark>':t;
    const times=form==='letters'?y:b;
    const instructions={
      product:['從 '+a+' 減去 '+x+'，再把'+mark('所得的差')+'乘以 '+times+'。','Subtract '+x+' from '+a+', then multiply '+mark('the difference')+' by '+times+'.'],
      average:['把 '+mark(x+' 與 '+a+' 的和')+'除以 '+b+'。','Divide '+mark('the sum of '+x+' and '+a)+' by '+b+'.'],
      reciprocal:['把 '+a+' 除以 '+mark(x+' 與 '+b+' 的差')+'。','Divide '+a+' by '+mark('the difference between '+x+' and '+b)+'.'],
      powers:['把 '+y+' 的平方除以 '+mark(b+' 和 '+x+' 的立方的積')+'。','Divide the square of '+y+' by '+mark('the product of '+b+' and the cube of '+x)+'.'],
      difference:['從 '+mark(a)+' 減去 '+x+'。','Subtract '+x+' from '+mark(a)+'.'],
      sum:['把 '+x+' 加到 '+a+'。','Add '+x+' to '+a+'.'],
      times:['把 '+x+' 乘以 '+a+'。','Multiply '+x+' by '+a+'.'],
      quotient:['把 '+mark(x)+' 除以 '+b+'。','Divide '+mark(x)+' by '+b+'.'],
      ratio:['把 '+mark(x)+' 除以 '+y+'。','Divide '+mark(x)+' by '+y+'.']
    };
    return T(...instructions[form==='letters'?'product':form]);
  }
  const symbol=k=>['x','y'].includes(k)?v(k):['a','b'].includes(k)?s[k]:
    k==='²'||k==='³'?'<span class="ex-pow">□<sup>'+(k==='²'?2:3)+'</sup></span>':k;
  const result=t=>{
    const pair=M.evaluate(t,s);
    if(!pair)return T('分母為零，沒有定義。','Zero denominator. Undefined.');
    const [n,d]=pair;
    return (n<0n?'−':'')+(d===1n?String(n<0n?-n:n):R.fraction(n<0n?-n:n,d));
  };
  function trialLine(name,t){
    return '<div class="ex-trial"><small>'+name+'</small><span class="math">'+M.formula(t,s,true)+(M.evaluate(t,s)?' = ':'　')+result(t)+'</span></div>';
  }
  function draft(tokens,row){
    const box=(k,index)=>btn('slot:'+row+':'+index,symbol(k),((k==='('||k===')')?'data-bracket ':'')+'class="ex-token math'+(k==='□'?' ex-gap':'')+'" data-receiver="slot:'+row+':'+index+'" '+(k!=='□'?'data-grab="slot:'+row+':'+index+'"':'')+' '+press(selected===row+':'+index));
    return '<div class="ex-row'+(s.row===row?' current':'')+'" data-receiver="row:'+row+'">'+
      tokens.map(box).join('')+btn('append:'+row,'□','class="ex-gap" data-receiver="row:'+row+'" aria-label="'+T('點此添加下一張卡','Append a card')+'"')+'</div>';
  }
  function words(){
    const {form,rows}=s;
    const target=M.parse(M.goals[form]),t=M.proposal(rows);
    const same=t&&M.structure(target,s)===M.structure(t,s);
    const hasY=M.goals[form].includes('y')||rows.some(r=>r.includes('y'));
    const needs=key=>M.goals[form].includes(key)||rows.some(r=>r.includes(key));
    const title='<div id="sentence" class="ex-task">'+phrase()+'</div>';
    const bank='<div class="ex-bank">'+M.symbols.map((k,i)=>btn('symbol:'+i,symbol(k),
      'class="math" data-token="'+k+'" data-grab="symbol:'+i+'"')).join('')+'</div>';
    const editor='<div class="ex-draft'+(rows.length===2?' ex-frac':'')+'">'+rows.map(draft).join('')+'</div>';
    const complete=rows.some(r=>r.length);
    const first=rows[s.row].findIndex(k=>k==='(');
    const preview=t?'<div class="ex-preview math">'+M.formula(t,s)+'</div>':
      (complete?'<small role="status">'+T('檢查缺少的數、符號或括號。','Check for a missing value, operation or bracket.')+'</small>':'');
    const options=controls(btn('brackets',T('框起一組','Group'),' '+(!rows[s.row].length?'disabled':''))+
      btn('fraction',rows.length===1?T('放到分子','Use as top'):T('改用除號','Use ÷'))+
      btn('bottom',rows.length===1?T('放到分母','Use as bottom'):T('上下互換','Flip fraction'))+
      btn('reverse',T('左右互換','Swap sides'),M.parse(rows[s.row])?.op?'':'disabled')+
      btn('erase',T('刪末項','Delete last'),rows[s.row].length?'':'disabled')+
      btn('clear',T('清空','Clear'),complete?'':'disabled'));
    let note='';
    if(shown.reveal){
      note=evidence(M.formula(target,s,false,true),'data-reference')+
        (t?'<p class="ex-note">'+(same?T('運算對象和次序符合語句。','The operands and order match the phrase.'):
          target.op==='÷'?T('對照整個分子和分母，誰除以誰？','Compare the whole numerator and denominator. Which divides which?'):
          T('試比較運算次序，哪部分被當成一組？','Compare the operation order. What was grouped?'))+'</p>':'');
    }
    const trial=shown.trial?'<div class="ex-pair">'+value('x',-5,12,v('x'))+(hasY?value('y',-5,12,v('y')):'')+'</div>'+
      (t?trialLine(T('所砌算式','Proposal'),t):'')+trialLine(T('語句','Phrase'),target)+
      '<small>'+T('代入可找反例。一次相等不足以證明兩式總相等。','A different result disproves equivalence. One match cannot prove it.')+'</small>':'';
    const targetSelect='<select data-parameter="form" aria-label="'+T('語句','Phrase')+'">'+
      Object.entries(scenarios).map(([key,[z,e]])=>'<option value="'+key+'" '+(form===key?'selected':'')+'>'+T(z,e)+'</option>').join('')+'</select>';
    const tools=targetSelect+'<div class="ex-pair" data-classroom-activity="'+form+'">'+['a','b'].filter(needs).map(k=>value(k,2,12,T('改數字','Change')+' '+s[k])).join('')+'</div>'+
      controls(btn('reveal',shown.reveal?T('收起對照','Hide reference'):T('對照語句','Compare phrase'),'class="primary" '+press(shown.reveal))+
        toggle('trial','試一個值','Try values'))+note+trial;
    const how=first>=0?T('把括號拖到首尾兩張數卡上，改變範圍。','Drag brackets onto the first and last cards to change their scope.'):
      T('點牌加到末端。拖牌換位，或點選一格再換卡。','Tap to append. Drag to swap, or select a slot to replace it.');
    return [title+editor+preview+bank+options+'<small>'+how+'</small>',tools];
  }
  function render(){
    const focus=document.activeElement?.dataset.model;
    const content=({mass,price,words})[mode]();
    const tabs=[['mass','尺與質量','Ruler mass'],['price','單價與件數','Unit price'],['words','語句砌式','Build a phrase']];
    stage.dataset.view=mode;
    stage.innerHTML='<div class="ex-head">'+controls(tabs.map(([k,z,e])=>btn(k,T(z,e),'data-module="'+k+'" '+press(k===mode))).join(''))+
      controls(btn('example',T('換示例','Another case'))+btn('undo',T('復原','Undo'),past.length?'':'disabled')+
        btn('redo',T('重做','Redo'),future.length?'':'disabled')+btn('reset',T('重設','Reset')))+'</div>'+
      '<div class="ex-layout"><div class="ex-paper">'+content[0]+(notice?'<small role="status">'+T(...notice)+'</small>':'')+'</div>'+
      '<div class="ex-tools">'+content[1]+'</div></div>';
    if(focus)stage.querySelector('[data-model="'+focus+'"]')?.focus({preventScroll:true});
  }
  function save(before){
    past.push(before);if(past.length>70)past.shift();future=[];
  }
  function edit(patch){
    const next={...s,...patch};
    if(JSON.stringify(next)!==JSON.stringify(s)){save(s);s=next;}
    selected=notice=null;render();
  }
  function history(from,to){
    if(!from.length)return;
    to.push(s);s=from.pop();
    selected=notice=null;render();
  }
  function setForm(form){
    const [,,a,b]=scenarios[form];
    selected=notice=null;shown={};
    edit({form,a,b,rows:[[]],row:0,x:form==='average'?4:form==='reciprocal'?5:2,y:6});
  }
  function changeRows(rows,row=s.row){
    if(rows.some(r=>r.length>19)){
      notice=['每行最多放 19 張卡。','Use at most 19 cards per row.'];render();return;
    }
    edit({rows,row});
  }
  function insert(token,row,index){
    const rows=structuredClone(s.rows),items=rows[row];
    if(index!==undefined)items[index]=token;
    else if(!items.length&&M.binary(token))items.push('□',token);
    else items.push(token);
    changeRows(rows,row);
  }
  function exchange(from,to){
    if(from===to)return;
    const rows=structuredClone(s.rows);
    const [a,i]=from.split(':').map(Number),[b,j]=to.split(':').map(Number);
    const t=rows[a][i];
    if(a===b&&(t==='('||t===')')){
      const items=rows[a];
      items.splice(i,1);
      items.splice(j-(j>i?1:0)+(t===')'?1:0),0,t);
    }else [rows[a][i],rows[b][j]]=[rows[b][j],rows[a][i]];
    changeRows(rows,b);
  }
  function apply(key){
    const [kind,n,m]=key.split(':');
    if(['mass','price','words'].includes(kind)){
      if(mode!==kind){mode=kind;shown={};past=[];future=[];selected=notice=null;render();}
      return;
    }
    if(kind==='undo')return history(past,future);
    if(kind==='redo')return history(future,past);
    if(kind==='reset'){mode='mass';s=init();shown={};selected=notice=null;past=[];future=[];render();return;}
    if(kind==='example'){
      if(mode==='words'){
        const names=Object.keys(scenarios);
        return setForm(names[(names.indexOf(s.form)+1)%names.length]);
      }
      if(mode==='price')return edit({price:s.price%9+1,quantity:(s.quantity+3)%16});
      return edit({k:s.k%6+1,d:(s.d-1)%8+2,mass:(s.mass+1)%12+1});
    }
    if(['reveal','unit','notation','trial'].includes(kind)){shown[kind]=!shown[kind];render();return;}
    if(kind==='less'||kind==='more'){
      const field=mode==='price'?'quantity':'k';
      return edit({[field]:s[field]+(kind==='less'?-1:1)});
    }
    if(kind==='numeric')return edit({numeric:!s.numeric});
    if(['each','bundle','extra'].includes(kind))return edit({each:kind==='extra'?!s.each:kind==='each'});
    const rows=structuredClone(s.rows),items=rows[s.row];
    if(kind==='slot'){
      if(selected&&selected!==n+':'+m)return exchange(selected,n+':'+m);
      s={...s,row:+n};selected=selected?null:n+':'+m;render();return;
    }
    if(kind==='symbol'){
      const [row,i]=selected?selected.split(':').map(Number):[s.row];
      return insert(M.symbols[+n],row,i);
    }
    if(kind==='append'){s={...s,row:+n};selected=null;render();return;}
    if(kind==='brackets'){
      if(items[0]==='('&&items.at(-1)===')'&&M.parse(items.slice(1,-1)))rows[s.row]=items.slice(1,-1);
      else rows[s.row]=['(',...items,')'];
    }
    if(kind==='fraction'){
      if(rows.length===1)return changeRows([items,[]],items.length?1:0);
      return changeRows([['(',...rows[0],')','÷','(',...rows[1],')']],0);
    }
    if(kind==='bottom')return rows.length===1?changeRows([[],items],0):changeRows([rows[1],rows[0]],1-s.row);
    if(kind==='clear')return changeRows([[]],0);
    if(kind==='reverse'){
      const t=M.parse(items);
      if(!t?.op)return;
      rows[s.row]=M.reverse({...t,a:t.b,b:t.a});
    }
    if(kind==='erase')items.pop();
    changeRows(rows);
  }
  function drop(from,to){
    const [kind,n]=from.split(':'),[dest,row,index]=to.split(':');
    if(kind==='extra'&&['each','bundle'].includes(dest))return apply(dest);
    if(kind==='symbol'&&['row','slot'].includes(dest))return insert(M.symbols[n],+row,dest==='slot'?+index:undefined);
    if(kind==='slot'&&dest==='slot')return exchange(from.slice(5),to.slice(5));
  }
  const receiver=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-receiver]');
  function cancel(){
    if(!drag)return;
    const old=drag;drag=null;
    old.ghost?.remove();old.over?.classList.remove('ex-over');old.node.classList.remove('ex-source');
    if(stage.hasPointerCapture(old.id))stage.releasePointerCapture(old.id);
  }
  function scrub(e){
    const {field,left,width,min,max}=drag;
    const t=Math.max(0,Math.min(1,(e.clientX-left)/width));
    const n=Math.round(min+(max-min)*t);
    if(n!==s[field]){s={...s,[field]:n};render();}
  }
  function abort(){
    if(!drag)return;
    const {before}=drag;
    cancel();s=before;render();
  }
  stage.addEventListener('pointerdown',e=>{
    const node=e.target.closest('[data-grab],input[type=range]');
    if(!node||drag||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    const bounds=node.getBoundingClientRect();
    drag={node,before:s,id:e.pointerId,x:e.clientX,y:e.clientY,field:node.dataset.parameter,
      min:+node.min,max:+node.max,left:bounds.left+8,width:Math.max(1,bounds.width-16)};
    stage.setPointerCapture(e.pointerId);
    if(drag.field)scrub(e);
  });
  stage.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.field)return scrub(e);
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      drag.ghost=document.createElement('span');drag.ghost.className='drag-ghost math ex-ghost';
      drag.ghost.innerHTML=drag.node.innerHTML;document.body.append(drag.ghost);
      drag.node.classList.add('ex-source');
    }
    drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
    drag.over?.classList.remove('ex-over');drag.over=receiver(e);
    drag.over?.classList.add('ex-over');
  });
  stage.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id)return;
    const {node,ghost,field,before}=drag;
    const to=receiver(e),hit=document.elementFromPoint(e.clientX,e.clientY);
    if(field)scrub(e);
    cancel();
    if(field){
      if(s[field]!==before[field])save(before);
      render();stage.querySelector('[data-parameter="'+field+'"]').focus({preventScroll:true});return;
    }
    if(ghost){if(to&&stage.contains(to))drop(node.dataset.grab,to.dataset.receiver);return;}
    if(node.contains(hit))apply(node.dataset.model);
  });
  stage.addEventListener('pointercancel',e=>{if(e.pointerId===drag?.id)abort();});
  stage.addEventListener('lostpointercapture',e=>{if(e.target===stage&&e.pointerId===drag?.id)abort();});
  stage.addEventListener('click',e=>{
    const button=e.target.closest('button[data-model]');
    if(button&&(!button.dataset.grab||!e.detail))apply(button.dataset.model);
  });
  stage.addEventListener('input',e=>{
    const key=e.target.dataset.parameter;
    if(!key||drag)return;
    if(key==='form')setForm(e.target.value);else edit({[key]:+e.target.value});
    stage.querySelector('[data-parameter="'+key+'"]')?.focus({preventScroll:true});
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&(drag||selected)){e.preventDefault();selected=null;abort();render();}
  },true);
  document.addEventListener('foundation-language',()=>{abort();render();});
  render();
})();
