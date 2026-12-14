// The substitution table keeps the original sign, the bracketed inputs and
// the resulting sign in one column. A pinned row remembers inputs only.
(function(host){
  'use strict';
  const A=host.Algebra, M=host.MathRenderer, axes=['x','y'];
  const examples=[
    [[2,2],[-1,1,1],[3]],
    [[-1,2],[1,1,1],[-2]],
    [[-1,3],[1,1,1],[-2]],
    [[1,2,0,3],[-1,0,0,2]]
  ];
  function setup(example=0){
    return {terms:examples[example].map((args,id)=>({...A.term(...args),id})),
      values:{x:example===1?-3:-2,y:example===2?-1:1},example,selected:0,pinned:null,edit:false,
      reveal:{x:false,y:false,one:null,each:false,total:false}};
  }
  function signedNumber([num,den],i){
    return (i>0&&num>=0?'+ ':'')+A.number(num,den);
  }
  function notation(t,i,inputs,applied){
    const sign=t.n<0?'−':i?'+ ':'';
    const parts=[];
    if(!A.degree(t)||Math.abs(t.n)!==t.d)parts.push(A.number(Math.abs(t.n),t.d));
    for(const axis of axes){
      if(!t[axis])continue;
      const text=applied[axis]?'('+A.number(inputs[axis])+')':M.variable(axis);
      const factor=t[axis]===1?text:M.power(text,t[axis]);
      // Keep the letter and its power as one target.
      parts.push('<span data-letter="'+axis+'"'+(inputs?'':' data-receiver="'+axis+'"')+'>'+factor+'</span>');
    }
    return sign+parts.join(inputs?' × ':'');
  }
  function changeTerm(terms,index,key,value){
    const t={...terms[index]};
    if(key==='sign')t.n=Math.abs(t.n)*value;
    else if(key==='num')t.n=Math.sign(t.n)*value;
    else if(key==='den')t.d=value;
    else if(axes.includes(key))t[key]=value;
    else return null;
    if(!A.valid(t)||t.n===0||Math.abs(t.n)>9||t.d>6)return null;
    if(terms.some((other,i)=>i!==index&&A.signature(t)===A.signature(other)))return null;
    return t;
  }
  function render({root,s,T,save,refresh}){
    const q=selector=>root.querySelector(selector);
    const r=s.reveal, terms=s.terms, contains=k=>terms.some(t=>t[k]);
    const complete=()=>axes.every(k=>r[k]||!contains(k));
    const hint=contains('x')?T('只把 x 換成相反數，哪些項會變號？會否全部不變？','Which terms, if any, change sign when only x changes to its opposite?'):
      T('只把 y 換成相反數，哪些項會變號？會否全部不變？','Which terms, if any, change sign when only y changes to its opposite?');
    const action=(id,label,pressed,attrs='')=>'<button type="button" data-action="'+id+'" '+
      (pressed==null?'':'aria-pressed="'+pressed+'" ')+attrs+'>'+label+'</button>';
    const axisLabel=k=>M.variable(k)+' = <span data-value-read="'+k+'">'+A.number(s.values[k])+'</span>';
    const control=k=>'<div class="value-control" data-control="'+k+'">'+
      action('apply:'+k,axisLabel(k),r[k],'class="math" data-object="'+k+'" title="'+T('代入所有 '+k,'Substitute every '+k)+'"')+
      '<input type="range" data-value-axis="'+k+'" min="-3" max="3" step="1" value="'+s.values[k]+'" aria-label="'+
        T(k+' 的值','Value of '+k)+'">'+
      action('opposite:'+k,'±',null,'class="math" aria-label="'+T(k+' 變相反數','Take the opposite of '+k)+'" title="'+
        T('變相反數','Take the opposite')+'"')+'</div>';
    const counts=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
    const picker=(key,title,list,now)=>'<label>'+title+'<select data-field="eval-'+key+'">'+list.map(k=>
      '<option value="'+k+'"'+(now===k?' selected':'')+'>'+(key==='sign'?(k>0?'+':'−'):k||T('移除','Remove'))+
      '</option>').join('')+'</select></label>';
    function editor(){
      const t=terms[s.selected];
      const examplesList=examples.map((_,i)=>T(['平方與乘積','負號與平方','奇次方','分數係數'][i],
        ['Square and product','Minus and square','Odd power','Fractions'][i]));
      return '<details class="value-editor"'+(s.edit?' open':'')+'><summary>'+T('修改各項或換例','Edit terms or change example')+'</summary>'+
        '<div class="tools61">'+examplesList.map((label,i)=>action('value-example:'+i,label,i===s.example)).join('')+'</div>'+
        '<div class="tools61"><label>'+T('修改','Edit')+'<select data-value-edit>'+
        terms.map((_,i)=>'<option value="'+i+'"'+(i===s.selected?' selected':'')+'>'+T('第 '+(i+1)+' 項','Term '+(i+1))+'</option>').join('')+'</select></label>'+
        picker('sign',T('正負號','Sign'),[1,-1],Math.sign(t.n))+
        picker('num',T('分子大小','Numerator magnitude'),counts(1,9),Math.abs(t.n))+
        picker('den',T('分母','Denominator'),counts(1,6),t.d)+
        axes.map(k=>picker(k,T(k+' 的指數',k+' index'),counts(0,5),t[k])).join('')+'</div>'+
        '<div class="wrong" data-value-invalid role="alert"></div></details>';
    }
    function board(values){
      const pinnedLabel='<span class="small-pin">'+T('保留值','Pinned')+'</span>';
      const showEach=i=>r.each||r.one===i;
      const showInput=i=>r.x||r.y||showEach(i);
      const expand=terms.some((_,i)=>showInput(i));
      const row=(id,title,cell)=>'<div '+id+' class="value-row">'+
        (cell?'<span class="value-caption">'+title+'</span>'+terms.map((t,i)=>
          '<div class="value-cell" style="--term:'+i+'">'+cell(t,i)+'</div>').join(''):'')+'</div>';
      const expression=row('data-value-original',T('原式','Original'),(t,i)=>
        action('eval-term:'+i,notation(t,i,null,{}),r.one===i,'class="math" aria-label="'+
          T('單看第 '+(i+1)+' 項','Inspect term '+(i+1))+'"'));
      const inputs=row('data-substitution',T('代入','Substitute'),expand?(t,i)=>
        showInput(i)?'<span class="math">'+notation(t,i,values,showEach(i)?{x:true,y:true}:r)+'</span>':'':null);
      const current=row('data-term-values',T('各項的值','Term values'),r.each||r.one!=null?(t,i)=>{
        if(!showEach(i))return '';
        const value=A.rationalValue([t],values);
        const old=s.pinned&&A.rationalValue([t],s.pinned);
        let change='';
        if(old){
          const equal=value[0]===old[0]&&value[1]===old[1];
          change=equal?T('不變','Same'):value[0]===0?T('變為零','Now zero'):old[0]===0?T('由零改變','From zero'):
            old[0]*value[0]<0?T('變號','Sign flips'):T('同號','Same sign');
        }
        return '<span class="math">'+signedNumber(value,i)+'</span>'+(change?'<span class="value-change">'+change+'</span>':'');
      }:null);
      const pinned=s.pinned?row('data-value-pinned',T('保留值','Pinned')+'<br><span class="math">'+
        axes.map(k=>'<span data-signed>'+M.variable(k)+' = '+A.number(s.pinned[k])+'</span>').join(', ')+'</span>',(t,i)=>
        showEach(i)?pinnedLabel+'<span class="math">'+signedNumber(A.rationalValue([t],s.pinned),i)+'</span>':
          showInput(i)?pinnedLabel+'<span class="math">'+notation(t,i,s.pinned,r)+'</span>':''):'';
      return '<div class="value-table" style="--columns:'+terms.length+'">'+expression+inputs+pinned+current+'</div>';
    }
    function result(values){
      if(!r.total)return '';
      return T('多項式的值','Polynomial value')+' <span class="math">= '+A.number(...A.rationalValue(terms,values))+'</span>'+
        (s.pinned?' <span class="value-was">'+T('保留值','Pinned')+' <span class="math">= '+
          A.number(...A.rationalValue(terms,s.pinned))+'</span></span>':'');
    }
    const nextLabel=r.total?T('收起全部','Hide all'):complete()?T('揭示總值','Show total'):T('揭示代入','Show substitution');
    root.innerHTML='<h2>'+hint+'</h2><div class="value-controls">'+axes.map(control).join('')+
      action('pin-values',s.pinned?T('移除對照','Unpin'):T('保留 x、y','Pin x, y'),!!s.pinned)+'</div>'+
      '<div class="value-note">'+T('拖數值到同名字母，或點一項看它的值。','Drag a value to a matching letter, or tap one term to inspect it.')+'</div>'+
      '<div data-value-board>'+board(s.values)+'</div><div class="wrong" data-value-warning role="alert"></div>'+
      '<div class="tools61 value-actions">'+action('show-value',nextLabel,null,'class="primary"')+
      action('each-value',T('各項的值','Term values'),r.each)+
      action('sum-value',T('總值','Total'),r.total)+
      ((r.x||r.y||r.one!=null||r.each)&&!r.total?action('clear-values',T('收起全部','Hide all')):'')+'</div>';
    root.insertAdjacentHTML('beforeend','<div data-eval-result class="evidence61" aria-live="polite">'+result(s.values)+'</div>'+editor());
    const details=q('details');
    details.ontoggle=()=>{if(root.isConnected)s.edit=details.open;};
    function redraw(selector){
      s.edit=details.open;
      refresh(selector);
    }
    function warn(zh,en){
      q('[data-value-warning]').textContent=T(zh,en);
    }
    function apply(k,receiver){
      if(k!==receiver)return warn('把 '+k+' 放到式中相同的字母。','Place '+k+' on the same letter in the expression.');
      if(!contains(k))return warn('原式沒有 '+k+'。','The expression contains no '+k+'.');
      if(r[k])return;
      save(k);
      r[k]=true;
      redraw('[data-object="'+k+'"]');
    }
    let dragging=false,cancelClick=false;
    root.addEventListener('pointerdown',e=>{cancelClick=false;dragging=!!e.target.closest('[data-object]');});
    root.addEventListener('lostpointercapture',()=>{dragging=false;});
    const cancelDrag=AlgebraDrag.connect(root,{target:(from,to)=>from===to,drop:apply});
    root.onclick=e=>{
      if(cancelClick&&e.detail){cancelClick=false;return;}
      const el=e.target.closest('button[data-action]');
      if(!el)return;
      const key=el.dataset.action,[cmd,arg]=key.split(':');
      if(cmd==='apply'){
        if(!r[arg])return apply(arg,arg);
        save(arg);r[arg]=r.total=r.each=false;r.one=null;
      }else if(cmd==='opposite'){
        if(!s.values[arg])return warn('零的相反數仍是零。','Zero is its own opposite.');
        save();s.values[arg]=-s.values[arg];
      }else if(cmd==='eval-term'){
        s.selected=+arg;r.one=r.one===+arg?null:+arg;
      }else if(cmd==='pin-values'){
        s.pinned=s.pinned?null:{...s.values};
      }else if(cmd==='show-value'){
        if(r.total)Object.assign(r,setup().reveal);
        else if(complete())r.total=r.each=true;
        else r.x=r.y=true;
      }else if(cmd==='each-value'){
        r.each=!r.each;r.one=null;
      }else if(cmd==='sum-value')r.total=!r.total;
      else if(cmd==='clear-values')Object.assign(r,setup().reveal);
      else if(cmd==='value-example'){
        save('scene');Object.assign(s,setup(+arg));
      }else return;
      redraw('[data-action="'+key+'"]');
    };
    root.onchange=e=>{
      const el=e.target,key=el.dataset.field;
      if(el.hasAttribute('data-value-edit')){
        s.selected=Number(el.value);
        redraw('[data-value-edit]');
      }else if(key){
        const edited=changeTerm(terms,s.selected,key.slice(5),Number(el.value));
        if(!edited){
          const t=terms[s.selected];
          el.value=t[key.slice(5)];
          q('[data-value-invalid]').textContent=T('這組指數已用過。請換一個指數，使每項的變數部分不同。',
            'Another term already has these indices. Choose a different index so each variable part is distinct.');
          return;
        }
        s.edit=true;save();terms[s.selected]=edited;s.example=null;
        redraw('[data-field="'+key+'"]');
      }
    };
    // Preview a whole pointer/key gesture, then save only its initial state.
    let sliding=null;
    function live(values){
      q('[data-value-warning]').textContent='';
      for(const k of axes){
        q('[data-value-axis="'+k+'"]').value=values[k];
        q('[data-value-read="'+k+'"]').textContent=A.number(values[k]);
      }
      q('[data-value-board]').innerHTML=board(values);
      q('[data-eval-result]').innerHTML=result(values);
    }
    function begin(e){
      const k=e.target.dataset.valueAxis;
      if(k&&!sliding)sliding={k,id:e.pointerId,value:s.values[k]};
    }
    function finish(e){
      if(!sliding||sliding.id!==e.pointerId)return;
      const {k,value,cancelled}=sliding;
      sliding=null;
      if(!cancelled&&s.values[k]!==value){
        save();s.values[k]=value;
      }
      live(s.values);
    }
    function abort(){
      if(sliding){sliding.cancelled=true;live(s.values);}
    }
    root.onpointerdown=e=>{if(e.button===0&&e.isPrimary)begin(e);};
    root.oninput=e=>{
      const k=e.target.dataset.valueAxis;
      if(!k)return;
      const value=e.target.valueAsNumber;
      if(sliding){
        if(sliding.cancelled||k!==sliding.k)return live(s.values);
        sliding.value=value;live({...s.values,[k]:value});
      }else if(s.values[k]!==value){
        save();s.values[k]=value;live(s.values);
      }
    };
    const escapeDrag=e=>{
      if(e.key==='Escape'&&(sliding||dragging)){
        cancelClick=dragging;cancelDrag();abort();e.preventDefault();
      }
    };
    document.addEventListener('keydown',escapeDrag,true);
    root.onkeydown=e=>{
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','PageDown','PageUp','Home','End'].includes(e.key))begin(e);
    };
    root.onkeyup=finish;
    root.onfocusout=e=>{if(e.target.dataset.valueAxis&&sliding?.id===undefined)finish(e);};
    const cancel=e=>{if(e.pointerId===sliding?.id){abort();sliding=null;}};
    document.addEventListener('pointerup',finish);
    document.addEventListener('pointercancel',cancel);
    return ()=>{
      document.removeEventListener('keydown',escapeDrag,true);
      document.removeEventListener('pointerup',finish);
      document.removeEventListener('pointercancel',cancel);
      cancelDrag();
    };
  }
  host.ValueBench={initial:()=>setup(),setup,render,notation,changeTerm,signedNumber};
})(globalThis);
