// P62c–e. An extracted card remembers its position in the original sum.
// Its sign is never stored twice. Altering an outer sign replays just the
// operations whose scope contains that term, even after collecting a column.
(function(host){
  'use strict';
  const A=host.Algebra, M=host.PolynomialOperations;
  const {T}=M;
  function initial(scene,index=0){
    const nested=scene==='nested', outer=scene==='addition'?1:-1;
    const samples=[
      [[T(2,2),T(3,1),T(-4)],[T(1,2),T(-3,1),T(2)],[T(-2,1),T(-1)]],
      [[T(3,2),T(-1,1,1),T(2,0,2)],[T(-1,2),T(2,1,1),T(-1,0,2)],[T(-1,1,1),T(3,0,2)]],
      [[T(3,3),T(-4,1),T(1)],[T(2),T(1,3),T(-2,2)],[T(2,1),T(-3,2)]],
      nested?[[T(4,1)],[T(1,1),T(-2)],[T(3,1),T(1)]]:
        [[T(2,1),T(-1,0,1)],[T(1,1),T(-4,0,1)]],
      [[T(3,2),T(-5,1),T(1)],[T(3,2),T(-5,1),T(1)],[T(2,1),T(3)]]
    ];
    const rows=samples[index%samples.length].slice(0,nested?3:2);
    const source=rows.flatMap((terms,row)=>terms.map((term,i)=>
      ({term,row,id:(row-1)+':'+i})));
    return {
      source, nested, outer, inner:-1, first:1, released:[], collected:[], last:null,
      opened:false, pick:null, error:null,
      view:{trace:true,answer:false,check:false,edit:false,axis:'x'}
    };
  }
  const sign=n=>n===1?'+':'−';
  const key=item=>A.signature(item.term);
  const steps=(s,item)=>[[s.first],[s.outer],[s.inner,s.outer]][item.row];
  const apply=(term,op)=>op<0?M.negate(term):term;
  const effective=(s,item)=>steps(s,item).reduce(apply,item.term);
  const byId=(s,id)=>s.source.find(t=>t.id===id);
  const pending=(s,row)=>s.source.filter(t=>t.row===row&&!s.released.includes(t.id));
  const released=s=>s.source.filter(t=>!t.row).concat(s.released.map(id=>byId(s,id)));
  const keys=s=>[...new Set(s.source.map(key))];
  const members=(s,k)=>released(s).filter(t=>key(t)===k);
  const sum=(s,items)=>M.simplify(items.map(t=>effective(s,t)))[0];
  const column=(s,k)=>{
    const items=members(s,k);
    return s.collected.includes(k)?[sum(s,items)].filter(Boolean):items.map(t=>effective(s,t));
  };
  // Keep the working sum in the order in which terms left the brackets.
  // A collected pile occupies the place of its first member, including when
  // its value is zero and the whole pile disappears.
  function working(s){
    const done=new Set(), terms=[];
    for(const item of released(s)){
      const k=key(item);
      if(done.has(k))continue;
      if(s.collected.includes(k)){
        terms.push(...column(s,k));done.add(k);
      }else terms.push(effective(s,item));
    }
    return terms;
  }
  function solution(s){
    const ts=M.simplify(s.source.map(t=>effective(s,t)));
    if(s.view.axis==='y')ts.sort((a,b)=>b.y-a.y||b.x-a.x);
    return ts;
  }
  function take(s,ids){
    const added=[...new Set(ids)].filter(id=>byId(s,id)?.row&&!s.released.includes(id));
    if(!added.length)return;
    s.released.push(...added);
    s.last=added.at(-1);
    for(const id of added){
      const k=key(byId(s,id));
      s.collected=s.collected.filter(c=>c!==k);
    }
  }
  const signed=html=>'<span class="br-signed">'+html+'</span>';
  const formula=terms=>A.expression(terms,null,signed)||'0';
  const math=html=>'<span class="math">'+html+'</span>';
  const termSlot=(k,T)=>{
    const [x,y]=k.split(',').map(Number);
    return x||y?math(A.display(M.T(1,x,y))):T('常數','Constant');
  };
  // Format the untouched sub-tree with every remaining source exactly once.
  function equality(s){
    const b=pending(s,1).map(i=>i.term), c=pending(s,2).map(i=>i.term);
    const prefix=formula(working(s));
    if(!b.length&&!c.length)return prefix;
    if(!s.nested)return prefix+' '+sign(s.outer)+' ('+formula(b)+')';
    let inside='';
    if(s.opened)inside=formula([...b,...c.map(t=>apply(t,s.inner))]);
    else{
      if(b.length)inside=formula(b);
      if(c.length)inside+=' '+signed((b.length||s.inner<0?sign(s.inner):'')+' ('+formula(c)+')');
    }
    return prefix+' '+sign(s.outer)+' ['+inside+']';
  }
  function render({root,s,scene,T,save,refresh,connect}){
    const v=s.view, rest=s.source.filter(t=>t.row&&!s.released.includes(t.id));
    const hasY=s.source.some(t=>t.term.y),last=byId(s,s.last);
    const act=(key,html,on=null,attrs='')=>'<button type="button" data-action="'+key+'" '+
      (on==null?'':'aria-pressed="'+on+'" ')+attrs+'>'+html+'</button>';
    const focus=id=>refresh('[data-action="'+id+'"]');
    const tool=(name,content)=>act('br-'+name,content,v[name]);
    const attr=text=>'aria-label="'+host.MathRenderer.escape(text)+'"';
    const operation=(field,label)=>act('br-'+field,sign(s[field]),null,
      'class="br-op math" '+attr(label+' '+sign(s[field]))+' title="'+label+'"');
    const chosen=s.pick==='all'?rest:rest.filter(t=>s.pick===t.id);
    const marked=chosen.length?chosen:(last&&v.trace?[last]:[]);
    const mark=item=>marked.includes(item)?' data-track':'';
    const src=item=>{
      const html=A.display(item.term,!item.id.endsWith(':0'));
      if(!item.row)return signed(html);
      const id='bracket-term:'+item.id;
      const used=s.released.includes(item.id);
      return act('object:'+id,html,chosen.includes(item),'class="term-card math br-source" '+
        (used?'data-used':'data-object="'+id+'"')+' data-id="'+item.id+'"'+mark(item)+
        (used?' title="'+T('查看符號','Trace signs')+'"':''));
    };
    const row=n=>s.source.filter(item=>item.row===n).map(src).join(' ');
    const wrapped=(n)=>'<span class="br-group">('+row(n)+')</span>';
    const original='<div class="br-original math" data-br-original>'+
      (s.first<0?'− '+wrapped(0):row(0))+' '+
      '<span class="br-cluster">'+operation('outer',T('改外號','Change outer sign'))+
      (s.nested?' [ '+row(1):wrapped(1))+'</span>'+
      (s.nested?'<span class="br-cluster">'+operation('inner',T('改內號','Change inner sign'))+
        wrapped(2)+' ]</span>':'')+'</div>';
    const compare=s.nested||s.outer===(scene==='addition'?1:-1)?'':
      '<span class="br-compare">'+(s.outer<0?T('對照減法','Subtracting now'):T('對照加法','Adding now'))+'</span> ';
    const question=s.nested?
      T('哪些項會經過兩個括號前的運算符號？','Which terms pass both bracket signs?'):
      T('改變括號前的符號，有沒有欄會抵消？','Which columns, if any, cancel when you switch the bracket sign?');
    const columnButton=k=>{
      const items=members(s,k),ready=items.length>1,collected=!v.mask&&s.collected.includes(k);
      const track=items.some(t=>marked.includes(t));
      const inputs=items.map(t=>'<span class="br-signed"'+mark(t)+'>'+A.display(effective(s,t),true)+'</span>').join(' ');
      const output=collected?'<span class="br-collected"> = '+formula(column(s,k))+'</span>':'';
      return '<div class="br-col" data-receiver="slot:'+k+'"'+(track?' data-track':'')+'>'+
        act('receiver:slot:'+k,termSlot(k,T),null,'class="br-destination" title="'+T('放到這一欄','Drop in this column')+'"')+
        (inputs?act('br-stack:'+k,inputs+output,null,'class="math br-stack"'+(ready?' data-joinable':'')+
          ' title="'+(ready?collected?T('分開','Separate'):T('合併','Collect'):T('放到這一欄','Drop in this column'))+'"'):
          act('br-stack:'+k,'↓',null,'class="br-empty" '+attr(T('放入空欄','Place in the empty column'))))+'</div>';
    };
    const rack=keys(s).sort((a,b)=>{
      const i=v.axis==='y'?1:0;
      return +b.split(',')[i]-a.split(',')[i]||+b.split(',')[1-i]-a.split(',')[1-i];
    });
    const cols='<div class="br-cols" style="--cols:'+rack.length+'">'+rack.map(columnButton).join('')+'</div>';
    const available=rack.filter(k=>members(s,k).length>1);
    const allCollected=!v.mask&&available.every(k=>s.collected.includes(k));
    const controls='<div class="tools62 br-transfer">'+
      (rest.length?
        act('manual',T('選整組','Select group'),s.pick==='all','data-object="bracket:all"')+
        act('receiver:bracket-zone',chosen.length?T('移出所選','Move selection'):T('拖到這裏','Drop here'),null,
          'data-receiver="bracket-zone" class="br-zone"')+
        act('br-open',T('全部移出','Open all')):'')+
      (pending(s,2).length?act('br-inner-open',T('先拆小括號','Open inner first'),s.opened):'')+
      (available.length?act('br-collect',allCollected?T('分開各欄','Separate'):T('合併各欄','Collect columns')):'')+
      '</div>';
    const equivalent=s.released.length||s.opened||s.first<0?
      '<div class="br-working math" data-br-step>= '+equality((v.mask||v.answer)?{...s,collected:[]}:s)+'</div>':'';
    const trace=()=>{
      if(!last||!v.trace||chosen.length)return '';
      let value=last.term;
      return '<div class="br-trace" data-br-path>'+math(signed(A.display(value)))+
        steps(s,last).map((op,i)=>{
          const slot=last.row===2&&i===0?T('內','Inner'):T('外','Outer');
          const step=sign(op)+'('+A.display(value)+')';
          value=apply(value,op);
          return '<span class="br-leg"><span class="br-label">'+slot+'</span>'+
            math(signed(step+' = '+A.display(value,true)))+'</span>';
        }).join('')+'</div>';
    };
    const issue=s.error;
    const warning=issue?'<div role="alert" class="wrong">'+(issue.kind==='slot'?
      math(A.display(byId(s,issue.id).term,true))+' '+T('應放入','belongs in')+' '+termSlot(issue.expected,T)+
        T(' 欄，這裏是 ',' column. You chose ')+termSlot(issue.actual,T):
      issue.kind==='whole'?T('整組請拖到長框。','Use the wide target for a whole group.'):
      T('先從括號中選項，再點放置區。','Select a term in the bracket, then tap a destination.'))+'</div>':'';
    const explain='<div class="tools62 br-tools">'+tool('trace',T('追蹤符號','Trace signs'))+
      tool('check',hasY?T('試代入','Substitute'):T('代入零','Check at zero'))+
      (hasY?act('br-axis',T('降冪','Descending')+' '+math('<i>'+v.axis+'</i>')):'')+
      act('hide',v.answer?T('收起答案','Hide answer'):T('揭示答案','Show answer'),v.answer)+
      tool('edit',T('改條件','Change terms'))+'</div>';
    const editor=()=>{
      if(!v.edit)return '';
      const value=item=>'<label>'+math(A.display(item.term))+
        '<select data-br-value="'+item.id+'">'+Array.from({length:19},(_,i)=>i-9).filter(Boolean)
          .map(n=>'<option value="'+n+'"'+(n===item.term.n?' selected':'')+'>'+A.number(n)+'</option>').join('')+'</select></label>';
      return '<div class="tools62 br-edit">'+act('br-first',T('首組取相反式','Negate first group'),s.first===-1)+
        [0,1,2].filter(n=>n<2||s.nested).map(n=>'<div class="tools62"><span>'+
          [T('首組','First'),T('第二組','Second'),T('內組','Inner')][n]+'</span>'+
          s.source.filter(item=>item.row===n).map(value).join('')+'</div>').join('')+'</div>';
    };
    const result=v.answer?'<div class="evidence62" data-br-answer>'+T('化簡後','Simplified')+
      ' '+math(formula(solution(s)))+'</div>':'';
    const check=()=>{
      if(!v.check)return '';
      const values=hasY?{x:1,y:-1}:{x:0,y:0};
      const group=n=>A.number(A.evaluate(s.source.filter(i=>i.row===n).map(i=>i.term),values));
      const plugged=(s.first===1?group(0):'−('+group(0)+')')+' '+sign(s.outer)+' '+
        (s.nested?'['+group(1)+' '+sign(s.inner)+' ('+group(2)+')]':'('+group(1)+')');
      return '<div class="br-trial" data-br-check>'+math(hasY?'<i>x</i> = 1, <i>y</i> = −1':'<i>x</i> = 0')+
        '<span class="br-trial-result">'+math(plugged+' = '+A.number(A.evaluate(solution(s),values)))+'</span> '+
        (hasY?T('只驗一組數值。','This checks one case only.'):T('只核對常數項。','This checks only the constant term.'))+'</div>';
    };
    root.innerHTML='<div class="br62"><h2>'+compare+question+'</h2><div class="br-sum">'+original+equivalent+'</div>'+
      warning+controls+cols+'<div role="status">'+trace()+'</div>'+explain+result+check()+
      '<div class="lab-caption">'+T('點運算符號改加減。把項拖到同類的欄，或先點項再點欄。點欄內算式合併或分開。',
        'Tap a bracket sign to switch it. Drag to a column, or tap the term then the column. Tap a sum to collect or separate.')+'</div>'+
      editor()+'</div>';
    function edit(change,target){
      save();s.pick=null;s.error=null;change();focus(target);
    }
    function drop(from,to){
      const group=from==='bracket:all';
      const item=group?null:byId(s,from.slice('bracket-term:'.length));
      if(!rest.length||(!group&&!rest.includes(item)))return;
      const target=to==='bracket-zone'?'receiver:slot:'+key(item||rest.at(-1)):'receiver:'+to;
      if(to!=='bracket-zone'){
        const k=to.slice('slot:'.length);
        if(group||key(item)!==k){
          s.error=group?{kind:'whole'}:{kind:'slot',id:item.id,expected:key(item),actual:k};
          s.pick=null;focus(target);return;
        }
      }
      edit(()=>take(s,group?rest.map(t=>t.id):[item.id]),target);
    }
    connect({target:(from,to)=>to==='bracket-zone'||(from.startsWith('bracket-term:')&&
      to==='slot:'+key(byId(s,from.slice('bracket-term:'.length)))),drop});
    root.onchange=e=>{
      const el=e.target,id=el.dataset.brValue,n=Number(el.value);
      if(id&&Number.isInteger(n)&&n&&Math.abs(n)<=9&&byId(s,id).term.n!==n){
        save();s.error=null;s.pick=null;byId(s,id).term.n=n;
        refresh('[data-br-value="'+id+'"]');
      }
    };
    root.onkeydown=e=>{
      if(e.key==='Escape'&&s.pick){
        const id=s.pick==='all'?'manual':'object:bracket-term:'+s.pick;
        e.preventDefault();s.pick=null;s.error=null;focus(id);
      }
    };
    root.onclick=e=>{
      const action=e.target.closest('[data-action]')?.dataset.action;
      if(!action)return;
      s.error=null;
      const source=action.slice('object:bracket-term:'.length);
      if(action.startsWith('object:bracket-term:')){
        if(s.released.includes(source)){
          s.last=source;v.trace=true;s.pick=null;
        }else s.pick=s.pick===source?null:source;
      }else if(action==='manual')s.pick=s.pick==='all'?null:'all';
      else if(action.startsWith('receiver:')||action.startsWith('br-stack:')){
        const slot=action.split(':').at(-1),zone=slot==='bracket-zone';
        if(s.pick)return drop(s.pick==='all'?'bracket:all':'bracket-term:'+s.pick,zone?'bracket-zone':'slot:'+slot);
        if(!zone&&members(s,slot).length>1){
          return edit(()=>{if(v.mask){v.mask=false;s.collected=[];}s.collected=s.collected.includes(slot)?s.collected.filter(k=>k!==slot):[...s.collected,slot];},action);
        }
        s.error={kind:'select'};
      }else if(action==='br-open')return edit(()=>take(s,rest.map(t=>t.id)),'receiver:slot:'+key(rest.at(-1)));
      else if(action==='br-collect')return edit(()=>{v.mask=false;s.collected=allCollected?[]:available;},action);
      else if(action==='br-inner-open')return edit(()=>{s.opened=!s.opened;},action);
      else if(['br-outer','br-first','br-inner'].includes(action)){
        return edit(()=>{s[action.slice(3)]*=-1;},action);
      }else if(action==='br-axis')v.axis=v.axis==='x'?'y':'x';
      else if(action==='hide'){v.answer=!v.answer;v.mask=!v.answer;}
      else if(['br-trace','br-check','br-edit'].includes(action))v[action.slice(3)]=!v[action.slice(3)];
      else return;
      focus(action);
    };
  }
  const api={initial,render,effective,working,keys,take,solution,equality,pending,column};
  host.SumBrackets=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
