(() => {
  'use strict';
  const {T,lesson}=S1FoundationUI, M=DirectedCounters;
  const host=document.createElement('section');
  host.className='foundation-model lab-workspace lab-panel directed-lab';
  lesson.append(host);
  const examples=[
    [2,4,'−',-6],[2,-2,'−',-6],[2,-10,'−',-6],[2,4,'+',-6],[2,0,'−',0],
    [2,-7,'+',4],[10,-15,'−',-8],[6,-3,'−',-4]
  ];
  let s=M.create(), undo=[], redo=[], reveal=0, selected=null, notice='', drag=null;
  let example=0, suppress=false;
  const button=(id,label,attrs='')=>'<button type="button" data-model="'+id+'" '+attrs+'>'+label+'</button>';
  const action=(id)=>host.querySelector('[data-model="'+id+'"]');
  const value=n=>String(n).replace('-','−');
  const num=(tick,sign=false,plain=false)=>{
    const prefix=sign&&tick>0?'+':'';
    if(s.q!==6)return prefix+value(tick/s.q);
    const [n,d]=SchoolNumbers.frac(tick,6).map(Number);
    return prefix+(plain?value(n)+(d===1?'':'/'+d):MathRenderer.number(n,d));
  };
  const token=v=>v>0?'+1':'−1';
  const markerSVG='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 22V3l14 4-14 5" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="2"/></svg>';
  const caption=t=>'<span class="dc-caption">'+t+'</span>';
  const labels={
    a:()=>T('起點','Start'), b:()=>T('改題','Edit end'), flag:()=>T('預測','Guess')
  };
  const gridLabel=q=>q===2?T('整數和半整數','Half steps'):q===6?T('分數','Fractions'):T('小數','Decimals');
  function message(){
    if(notice) return {
      sign:T('核對減號後面的數。要取走的是 '+token(s.b)+'。','Check the number after the subtraction sign. Remove a '+token(s.b)+' counter.'),
      opposite:T('只有一正一負才能抵消。','Cancel a positive with a negative.'),
      full:T('先抵消盤上的一對。','Cancel one pair first.'),
      complete:T('已完成指定步數。','All steps are complete.'),
      target:T('把棋子放到虛線框，或用相反的棋子抵消。','Drop on the tray or cancel with an opposite counter.'),
      select:T('先選取一枚棋子。','Select a counter first.'),
      add:T('加法要把指定的棋子放進盤內。','For addition, bring the specified counter in.')
    }[notice];
    if(!s.b)return T('第二個數是零，位置會改變嗎？','The second number is zero. Does the position change?');
    if(!s.whole)return reveal===2?T('從起點走到終點，移了多少小格？','How many small steps separate the start and the endpoint?'):
      T('每一小格代表多少？','What does each small step represent?');
    if(s.steps===Math.abs(s.b/s.q))return T('還能抵消嗎？剩下的棋子和終點怎樣對應？','Can you cancel a pair? How do the counters correspond to the endpoint?');
    if(s.op==='+')return T('逐枚加入棋子。數線上會向哪邊移？','Add one counter at a time. Which way will you move?');
    return !s.tokens.includes(Math.sign(s.b))?
      T('沒有 '+token(s.b)+' 棋，怎樣補棋而保持總值不變？','No '+token(s.b)+' left. What can you add without changing the total?'):
      T('取走一枚 '+token(s.b)+'，總值會怎樣改變？','Remove one '+token(s.b)+'. How will the total change?');
  }
  function operand(id){
    const n=s[id];
    const name=id==='a'?labels.a():T('第二個數','Second number');
    const choices=Array.from({length:s.q*12+1},(_,i)=>i-s.q*6);
    return '<label class="dc-number"><span>'+num(n,id==='b')+'</span>'+
      '<select aria-label="'+name+'" data-parameter="'+id+'">'+choices.map(k=>
        '<option value="'+(s.q===6?k:k/s.q)+'" '+(k===n?'selected':'')+'>'+num(k,id==='b',true)+'</option>').join('')+
      '</select></label>';
  }
  function equation(){
    const op='<select data-parameter="op" aria-label="'+T('運算','Operation')+'">'+
      ['+','−'].map(x=>'<option '+(x===s.op?'selected':'')+'>'+x+'</option>').join('')+'</select>';
    return '<div class="dc-equation math">'+operand('a')+op+'<span class="dc-term">('+operand('b')+')</span>'+
      (reveal===2?'<span data-answer>= '+num(M.end(s))+'</span>':'')+'</div>';
  }
  function reason(){
    if(!reveal)return '';
    const d=M.delta(s);
    const direction=!d?T('留在起點。','Stay at the start.'):d>0?T('向右移。','Move to the right.'):T('向左移。','Move to the left.');
    let rewrite=s.op==='−'?num(s.a)+' + ('+num(d,true)+')':num(s.a)+(d<0?' − ':' + ')+num(Math.abs(d));
    if(reveal===2 && s.q===6 && !s.whole){
      const sixths=n=>(n<0?'−':'')+MathRenderer.fraction(Math.abs(n),6);
      rewrite+=' = '+sixths(s.a)+(d<0?' − ':' + ')+sixths(Math.abs(d));
    }
    return '<div class="dc-reason"><b>'+(d>0?'→ ':d<0?'← ':'')+direction+'</b> <span class="math">'+rewrite+
      (reveal===2?' = '+num(M.end(s)):'')+'</span></div>';
  }

  // A stable ruler avoids a moving target during drags. The two slots for
  // handles above and below the ruler make a zero-length move accessible.
  const extent=()=>s.q===2?24:Math.max(2*s.q,Math.ceil((Math.abs(s.a)+Math.abs(s.b))/s.q)*s.q);
  function ruler(edge){
    const at=k=>50+50*k/edge+'%';
    const ticks=[];
    for(let k=-edge;k<=edge;k++){
      const major=k%s.q===0;
      const labelled=major && k%(s.q*Math.ceil(edge/s.q/6))===0;
      ticks.push('<i class="'+(!k?'origin':major?'major':'minor')+(k%2?' odd':'')+(k%(s.q*Math.ceil(edge/s.q/6)*2)?' spare':'')+'" style="left:'+at(k)+'">'+
        (labelled?'<span>'+num(k)+'</span>':'')+'</i>');
    }
    function handle(key,k){
      const label=labels[key]();
      const content=(key==='flag'?markerSVG:'')+'<span class="dc-name">'+label+'</span> <span class="math">'+num(k)+'</span>';
      const edgeClass=Math.abs(k)>.7*edge?' dc-edge':'';
      return button('line:'+key,content,'class="dc-handle'+edgeClass+'" data-line="'+key+'" style="left:'+at(k)+'" title="'+label+'" aria-label="'+label+' '+num(k,false,true)+'"');
    }
    let path='';
    if(reveal===2&&M.delta(s)){
      const end=M.end(s);
      path='<span class="dc-arrow '+(M.delta(s)<0?'back':'')+'" style="left:'+at(Math.min(end,s.a))+';width:'+Math.abs(end-s.a)*50/edge+'%"></span>';
    }
    const n=M.net(s);
    const live=s.steps?'<span class="dc-live" data-counter-position="'+n+'" style="left:'+at(n*s.q)+'"></span>':'';
    const flag=s.flag!==null?handle('flag',s.flag):'';
    const step=s.q===10?'0.1':MathRenderer.fraction(1,s.q);
    const dense=edge>=60;
    const coarse=s.q===10?'0.2':MathRenderer.fraction(1,3);
    const stepLabel=(n)=>T('每格','Step')+' <span class="math">'+n+'</span>';
    return '<div class="dc-ruler'+(dense?' dc-dense':'')+'"><div class="dc-legend">'+
      (s.flag===null?button('line:flag',markerSVG+labels.flag(),'data-line="flag" class="dc-flag"'):
        button('clear-flag',T('移除預測旗','Clear flag')))+
      caption(T('拖旗或點數線預測終點','Drag the flag or tap the line to predict'))+
      '<span class="dc-unit"><span class="dc-fine">'+stepLabel(step)+'</span>'+
      (dense?'<span class="dc-coarse">'+stepLabel(coarse)+' · '+T('可移半格','Half steps allowed')+'</span>':'')+'</span></div>'+
      '<div class="dc-scale" data-edge="'+edge+'"><div class="dc-axis">'+ticks.join('')+'</div>'+
      handle('a',s.a)+path+live+flag+(reveal===2?handle('b',M.end(s)):'')+'</div></div>';
  }
  function tile(v,i){
    return button('take:'+i,token(v),'class="dc-chip '+(v>0?'plus':'minus')+'" aria-pressed="'+(i===selected)+'" data-grab data-receiver="take:'+i+'"');
  }
  function board(){
    if(!s.whole)return '<p class="dc-note">'+T('每枚棋子只代表一個單位。半整數、分數和小數用數線量度。','Counters represent whole units. Use the line for half integers, fractions and decimals.')+'</p>';
    const plus=[],minus=[];
    s.tokens.forEach((v,i)=>(v>0?plus:minus).push(i));
    const count=Math.min(plus.length,minus.length), pairs=[];
    for(let i=0;i<count;i++)pairs.unshift('<div class="dc-pair">'+tile(1,plus.pop())+tile(-1,minus.pop())+'</div>');
    const remaining=plus.concat(minus).map(i=>tile(s.tokens[i],i)).join('');
    const net='<strong data-counter-net>'+T('盤中總值','Net value')+' = '+value(M.net(s))+'</strong>';
    const cancel=count?button('cancel-pair',T('抵消一對','Cancel pair')):'';
    const supply=button('zero-pair','<span class="dc-supply"><b>+1</b><b>−1</b></span>'+T('加入零對','Add zero pair'),'data-grab');
    const sub=s.op==='−';
    const dest=sub?button('remove-counter',T('取走','Remove')+
      '<span class="dc-taken">'+Array(s.steps).fill('<i>'+token(s.b)+'</i>').join('')+'</span>','data-receiver="remove-counter"'):
      button('add-operand',T('加入一枚','Add one')+'<br>'+(s.b?token(s.b):'–'),'data-grab '+(s.steps===Math.abs(s.b/s.q)?'disabled':''));
    return '<div class="dc-board"><div class="dc-rail">'+supply+'</div>'+
      '<div class="dc-tray" data-receiver="tray"><div class="dc-meta">'+net+caption(plus.length+count+' × (+1) + '+(minus.length+count)+' × (−1)')+cancel+'</div>'+
      '<div class="dc-chips">'+remaining+pairs.join('')+'</div></div>'+
      '<div class="dc-rail">'+dest+caption((sub?T('已取走','Removed'):T('已加入','Added'))+' '+s.steps+' / '+Math.abs(s.b/s.q))+'</div></div>';
  }
  function render(edge=extent()){
    const focus=document.activeElement;
    const selector=focus?.dataset.model?'[data-model="'+focus.dataset.model+'"]':focus?.dataset.parameter?'[data-parameter="'+focus.dataset.parameter+'"]':null;
    const top=[2,10,6].map(q=>button('grid:'+q,gridLabel(q),'data-module="grid'+q+'" aria-pressed="'+(s.q===q)+'"')).join('');
    const control=button('example',T('換示例','New example'))+button('reset',T('重設','Reset'))+
      button('undo',T('復原','Undo'),undo.length?'':'disabled')+button('redo',T('重做','Redo'),redo.length?'':'disabled');
    const disclose=(reveal<2?button('reveal',reveal?T('揭示終點','Show endpoint'):T('揭示方向','Show direction'),'class="primary"'):'')+
      (!reveal?button('endpoint',T('直接看終點','Show endpoint')):button('conceal',T('收起','Hide')));
    host.innerHTML='<div class="dc-row"><div class="dc-set">'+top+'</div><div class="dc-set">'+control+'</div></div>'+
      '<div class="dc-row dc-task">'+equation()+reason()+'<div class="dc-set">'+disclose+'</div></div>'+
      ruler(edge)+'<div role="status" class="dc-question '+(notice?'dc-error':'')+'">'+message()+'</div>'+board();
    if(selector)host.querySelector(selector)?.focus({preventScroll:true});
  }
  function update(next){
    selected=null;notice='';
    if(typeof next==='string')notice=next;
    else if(next!==s){
      undo.push(s);if(undo.length>80)undo.shift();
      s=next;redo=[];
    }
    render();
  }
  function destination(from,to){
    if(from==='zero-pair'||from==='add-operand'){
      if(to==='tray')update(M.move(s,from==='zero-pair'?'pair':'add'));
      return;
    }
    const i=Number(from.slice(5));
    if(to==='remove-counter')update(M.move(s,'take',i));
    else if(to?.startsWith('take:')&&to!==from)update(M.move(s,'cancel',i,Number(to.slice(5))));
  }
  host.addEventListener('click',e=>{
    if(suppress && e.detail){suppress=false;return;}
    const code=e.target.closest('[data-model]')?.dataset.model;
    if(!code)return;
    const [key,id]=code.split(':');
    notice='';
    if(key==='take'){
      if(selected!==null&&selected!==+id)return destination('take:'+selected,code);
      selected=selected===+id?null:+id;
      render();return;
    }
    if(key==='remove-counter')return selected===null?update('select'):destination('take:'+selected,code);
    if(key==='zero-pair'||key==='add-operand')return destination(key,'tray');
    if(key==='cancel-pair')return update(M.move(s,'cancel',s.tokens.indexOf(1),s.tokens.indexOf(-1)));
    if(key==='line'){
      if(id==='flag' && s.flag===null)return update({...s,flag:0});
      return;
    }
    if(key==='clear-flag')return update({...s,flag:null});
    if(key==='grid'){
      if(s.q===+id)return;
      return update(M.create(...examples[id==='2'?0:id==='6'?7:6]));
    }
    if(key==='example'){example=(example+1)%examples.length;return update(M.create(...examples[example]));}
    if(key==='undo'&&undo.length){redo.push(s);s=undo.pop();}
    if(key==='redo'&&redo.length){undo.push(s);s=redo.pop();}
    if(key==='reset'){s=M.create();undo=[];redo=[];example=0;reveal=0;}
    if(key==='reveal')reveal=Math.min(2,reveal+1);
    if(key==='endpoint')reveal=2;
    if(key==='conceal')reveal=0;
    selected=null;render();
    if(key==='reveal'||key==='endpoint')(action('reveal')||action('conceal')).focus({preventScroll:true});
  });
  host.addEventListener('input',e=>{
    const key=e.target.dataset.parameter;
    if(!key)return;
    const raw=e.target.value;
    const n=s.q===6?+raw:Math.round(Number(raw)*s.q);
    if(key==='op')update(M.create(s.q,s.a,raw,s.b));
    else update(M.create(s.q,key==='a'?n:s.a,s.op,key==='b'?n:s.b));
  });
  host.addEventListener('keydown',e=>{
    const key=e.target.dataset.line;
    if(!key||!['ArrowLeft','ArrowRight','Home'].includes(e.key))return;
    e.preventDefault();
    const old=key==='a'?s.a:key==='b'?M.end(s):s.flag??0;
    const n=e.key==='Home'?0:old+(e.key==='ArrowLeft'?-1:1);
    const limit=extent();
    update(M.relocate(s,key,Math.max(-limit,Math.min(limit,n))));
  });

  // Keep capture on the stable panel. Only a release over the intended
  // receiver commits a move. A pointer preview never enters undo history.
  function cleanDrag(){
    if(!drag)return;
    drag.ghost?.remove();
    drag.target?.classList.remove('dc-over');
    drag.source?.classList.remove('dc-dragging');
    drag=null;
  }
  function cancel(){
    if(!drag)return;
    s=drag.before;cleanDrag();render();
  }
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&drag){e.preventDefault();cancel();}
  },true);
  host.addEventListener('pointerdown',e=>{
    suppress=false;
    if(drag||!e.isPrimary||e.button!==0)return;
    const source=e.target.closest('[data-grab],[data-line]');
    const rail=host.querySelector('.dc-scale');
    if(!source&&!rail.contains(e.target))return;
    const line=source?source.dataset.line:'flag';
    drag={id:e.pointerId,source,line,x:e.clientX,y:e.clientY,before:s,edge:+rail.dataset.edge,
      bounds:rail.getBoundingClientRect(),from:source?.dataset.model};
  });
  function preview(e){
    const d=drag;
    if(!d.moving){
      d.moving=true;
      host.setPointerCapture(e.pointerId);
      if(!d.line){
        d.source.classList.add('dc-dragging');
        d.ghost=document.createElement('span');
        d.ghost.className='dc-ghost math';
        d.ghost.textContent=d.from==='zero-pair'?'+1　−1':d.from==='add-operand'?token(s.b):token(s.tokens[Number(d.from.slice(5))]);
        host.append(d.ghost);
      }
    }
    if(d.line){
      const {left,width,top,bottom}=d.bounds;
      const tick=Math.round(((e.clientX-left)*2/width-1)*d.edge);
      d.inside=e.clientX>=left-12&&e.clientX<=left+width+12&&e.clientY>=top-12&&e.clientY<=bottom+12;
      s=d.inside?M.relocate(d.before,d.line,Math.max(-d.edge,Math.min(d.edge,tick))):d.before;
      render(d.edge);return;
    }
    d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';
    d.target?.classList.remove('dc-over');
    const under=document.elementFromPoint(e.clientX,e.clientY);
    const supply=d.from==='zero-pair'||d.from==='add-operand';
    d.target=under?.closest(supply?'[data-receiver="tray"]':'[data-receiver]:not(.dc-tray)');
    if(d.target!==d.source)d.target?.classList.add('dc-over');
  }
  host.addEventListener('pointermove',e=>{
    if(e.pointerId!==drag?.id)return;
    if(drag.moving||Math.hypot(drag.x-e.clientX,drag.y-e.clientY)>6)preview(e);
  });
  host.addEventListener('pointerup',e=>{
    const d=drag;
    if(e.pointerId!==d?.id)return;
    if(!d.moving&&d.source){cleanDrag();return;}
    preview(e);
    const next=s;
    suppress=true;s=d.before;cleanDrag();
    if(d.line)return update(next);
    destination(d.from,d.target?.dataset.receiver);
  });
  for(const event of ['pointercancel','lostpointercapture'])host.addEventListener(event,e=>{
    // Touch capture transfers from the chip to its tray on the first move.
    if(event==='lostpointercapture'&&e.target!==host)return;
    if(e.pointerId===drag?.id)cancel();
  });
  document.addEventListener('foundation-language',()=>{if(drag)cancel();else render();});
  render();
})();
