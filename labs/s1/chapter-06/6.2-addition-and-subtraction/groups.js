// P62a–b. Membership keeps the source IDs, including any contributions
// that have cancelled. Only the integer examples can enter the collector.
(function(host){
  'use strict';
  const A=host.Algebra, M=host.MathRenderer, P=host.PolynomialOperations;
  const {variable:v, power, number, fraction}=M;
  const samples={
    group:[
      [[3,'xxy'],[-2,'yxx'],[4,'xyy'],[-5],[7],[1,'x']],
      [[-1,'xyy',3],[1,'yyx'],[1,'yy','x']],
      [[-1,'abc'],[2,'cab'],[2,'cabb']],
      [[2,'x'],[-2,'x'],[2,'x'],[-2,'xy'],[3,'yx'],[5,'y']]
    ],
    combine:[
      [[2,'x'],[-2,'x'],[3,'xx'],[2,'xx'],[-2,'xy'],[4,'xyy']],
      [[4,'xx'],[-6,'xx'],[2,'xx']],
      [[3,'xy'],[-5,'yx'],[null,'xy']],
      [[1,'x'],[-3,'xx'],[-2],[2,'x'],[5],[-1,'xx']]
    ]
  };
  const count=(letters,key)=>letters.split(key).length-1;
  const source=(n,letters='',d=1)=>({
    ...A.term(n,count(letters,'x'),count(letters,'y'),d),
    letters
  });
  const key=t=>[...t.letters].sort().join('');
  const eligible=t=>t.n!=null&&Number.isInteger(t.d);
  const alike=(a,b)=>eligible(a)&&eligible(b)&&P.like(a,b)&&key(a)===key(b);
  function initial(scene,index=0){
    const sample=index%samples[scene].length;
    const items=samples[scene][sample].map(args=>source(...args));
    return {sample,items,loose:items.map((_,i)=>[i]),groups:[],gone:[],last:null,
      pick:null,error:null,focus:null,view:{hidden:scene==='group'}};
  }
  const parts=(s,k)=>k==='new-pile'?null:(k.startsWith('term:')?s.loose:s.groups)[+k.split(':')[1]];
  function total(s,ids){
    const first=s.items[ids[0]];
    if(ids.some(id=>!alike(first,s.items[id])||s.items[id].d!==1))return null;
    return {...first,n:ids.reduce((n,id)=>n+s.items[id].n,0)};
  }
  function attempt(s,scene,from,to){
    const a=parts(s,from),b=parts(s,to);
    if(!a||a===b)return null;
    const first=s.items[a[0]];
    if(!eligible(first))return 'excluded';
    if(scene==='group'&&to==='new-pile')return s.loose.includes(a)?'start':null;
    if(!b)return null;
    const second=s.items[b[0]];
    if(!eligible(second))return 'excluded';
    return alike(first,second)?'join':'mismatch';
  }
  function join(s,scene,from,to){
    const kind=attempt(s,scene,from,to);
    if(!kind)return false;
    const a=parts(s,from),b=parts(s,to);
    s.error=null;s.pick=null;s.focus=null;
    if(kind==='mismatch'||kind==='excluded'){
      const ids=[a[0],...(b?[b[0]]:[])];
      s.error={kind,ids};return false;
    }
    s.last=kind==='start'?null:{a,b};
    const merged=b?b.concat(a):a;
    if(scene==='group'){
      s.loose=s.loose.filter(g=>g!==a&&g!==b);
      // Preserve an existing destination's position across moves.
      if(s.groups.includes(b))s.groups[s.groups.indexOf(b)]=merged;
      else s.groups.push(merged);
      if(b)s.groups=s.groups.filter(g=>g!==a);
    }else{
      const remains=total(s,merged).n;
      s.loose=s.loose.flatMap(g=>g===a?[]:g===b?(remains?[merged]:[]):[g]);
      if(!remains)s.gone.push(merged);
    }
    return true;
  }
  function revise(s,id,n,letters){
    const before=s.items[id];
    if(!before||!Number.isInteger(n)||!n||Math.abs(n)>9||n===before.n&&letters===before.letters)return false;
    const next=source(n,[...new Set(letters)].map(k=>k.repeat(count(letters,k))).join(''),before.d);
    s.items[id]=next;
    const group=s.groups.find(ids=>ids.includes(id));
    if(group&&!alike(before,next)){
      s.groups=s.groups.filter(g=>g!==group);
      if(group.length>1)s.groups.push(group.filter(i=>i!==id));
      s.loose.push([id]);
      s.pick='term:'+(s.loose.length-1);
      s.error={kind:'detached',ids:[id,...group.filter(i=>i!==id).slice(0,1)]};
      s.last=null;
    }else s.error=null;
    // A revised summand can restore a vanished term or zero an existing stack.
    const reappear=s.gone.find(g=>g.includes(id));
    if(reappear){
      s.gone=s.gone.filter(g=>g!==reappear);
      s.loose.push(reappear);
    }
    const changed=s.loose.find(g=>g.includes(id));
    if(changed&&total(s,changed)?.n===0){
      s.gone.push(changed);
      s.loose=s.loose.filter(g=>g!==changed);
      s.pick=null;
    }
    return true;
  }
  function factors(t){
    return [...new Set(t.letters)].map(letter=>{
      const n=count(t.letters,letter);
      return n>1?power(v(letter),n):v(letter);
    }).join('');
  }
  function display(t,signed=true){
    if(t.n===null)return (signed?'+':'')+'□'+factors(t);
    if(!t.n)return '0';
    const sign=t.n<0?'−':signed?'+':'';
    const part=factors(t), magnitude=Math.abs(t.n);
    const top=(part&&magnitude===1?'':magnitude)+part;
    return sign+(t.d===1?top:fraction(top,eligible(t)?t.d:v(t.d)));
  }
  const span=(value,css='')=>'<span class="math sg-part '+css+'">'+value+'</span>';
  const line=(s,ids,signed=false)=>ids.map((id,i)=>span(display(s.items[id],signed||i>0))).join(' ');
  const button=(act,html,more='',pressed=null)=>'<button type="button" data-action="'+act+'" '+more+
    (pressed===null?'':' aria-pressed="'+pressed+'"')+'>'+html+'</button>';
  const mathAction=(act,html,attrs='',on=null)=>button(act,html,'class="term-card math" '+attrs,on);
  const label=(value)=>'aria-label="'+M.escape(value)+'"';
  const attrs=id=>'data-object="'+id+'" data-receiver="'+id+'"';
  const selector=key=>'[data-action="'+key+'"]';
  const kinds=m=>m==='group'?
    [['變數與常數','Letters and constants'],['分式','Fractions'],['三個字母','Three letters'],['同組三項','Three like terms']]:
    [['合併與抵消','Collect and cancel'],['三個平方項','Three quadratic terms'],['補上一項','Missing term'],['相隔的同類項','Separated pairs']];
  function compare(s,ids,T){
    const items=ids.map(id=>s.items[id]);
    if(items.some(t=>!eligible(t))){
      const excluded=items.find(t=>!eligible(t));
      return excluded.n==null?T('先選一個帶號係數填入空格。','Choose a signed coefficient for the gap.'):
        span(display(excluded,false))+' '+T('分母有變數，不能作單項式分組。','A variable in this denominator rules it out as a monomial.');
    }
    const letters=[...new Set(items.flatMap(t=>[...t.letters]))].sort();
    if(!letters.length)return items.map(t=>span(display(t))).join(' ')+
      ' '+(items.length===1?T('常數項','Constant term'):T('兩項都沒有變數。','Neither term has any variables.'));
    const counts=letter=>items.map(t=>count(t.letters,letter));
    const differs=k=>new Set(counts(k)).size>1;
    const slots=order=>[...order].map(k=>'<span class="sg-unit">'+v(k)+'</span>').join('');
    const column=k=>'<div class="sg-stack'+(differs(k)?' sg-diff':'')+'">'+span(v(k))+
      items.map(t=>'<div>'+slots(k.repeat(count(t.letters,k)))+
        '<b>'+count(t.letters,k)+'</b></div>').join('')+'</div>';
    return '<div class="sg-compare"><div class="sg-stack"><strong>'+T('原項','Term')+'</strong>'+
      items.map(t=>span(display(t))).join('')+'</div><div class="sg-stack sg-order"><strong>'+
      T('原次序','Original order')+'</strong>'+items.map(t=>'<div>'+(slots(t.letters)||'—')+'</div>').join('')+'</div>'+
      letters.map(column).join('')+'</div>';
  }
  function balance(s,T){
    const {a,b}=s.last, left=total(s,b),right=total(s,a),both=total(s,b.concat(a));
    const opposite=Math.sign(left.n)!==Math.sign(right.n);
    const pairs=opposite?Math.min(Math.abs(left.n),Math.abs(right.n)):0;
    // Keep an opposite pair in one column even if a long row wraps.
    const chip=(t,i)=>{
      const tag=i<pairs?'del':'span';
      return '<'+tag+' class="sg-chip '+(t.n<0?'sg-neg':'')+'">'+display({...t,n:Math.sign(t.n)})+'</'+tag+'>';
    };
    const columns=opposite?Math.max(Math.abs(left.n),Math.abs(right.n)):Math.abs(both.n);
    const pieces=Array.from({length:columns},(_,i)=>{
      const first=i<Math.abs(left.n);
      return '<div>'+(first?chip(left,i):'')+
        ((opposite?i<Math.abs(right.n):!first)?chip(right,i):'')+'</div>';
    }).join('');
    return '<div class="evidence62 algebra-result" data-sg-trace aria-live="polite">'+
      '<div class="sg-trace"><div class="sg-pairs math" aria-hidden="true">'+
      pieces+'</div><div><div class="sg-equation">'+span(display(left,false))+span(right.n?display(right):'+0')+span('= '+display(both,false))+'</div>'+
      (pairs?T('一正一負，抵消 '+pairs+' 對。','Cancelled '+pairs+' opposite '+(pairs===1?'pair.':'pairs.')):
        T('每一份相同，只把份數相加。','Same unit. Add the signed counts.'))+
      '</div></div></div>';
  }
  const magnitudes=Array.from({length:18},(_,i)=>i<9?i-9:i-8);
  function choose(id,n,T,rational=false){
    return '<label>'+(rational?T('分子的係數','Numerator coefficient'):T('係數','Coefficient'))+' <select data-sg-edit="'+id+'">'+
      (n===null?'<option value="" selected disabled>□</option>':'')+
      magnitudes.map(value=>'<option value="'+value+'"'+(value===n?' selected':'')+'>'+
        (value>0?'+':'')+number(value)+'</option>').join('')+'</select></label>';
  }
  function editor(s,ids,T,group){
    const id=ids.includes(s.focus)?s.focus:ids[0],t=s.items[id];
    if(!eligible(t))return '';
    const adjust=group&&t.letters.length===3&&/^[xy]+$/.test(t.letters)?
      ['x','y'].filter(k=>t[k]).map(k=>button('swap:'+id+':'+k,span(v(k)+' → '+v(k==='x'?'y':'x')),
        label(T('把一個 '+k+' 改成 '+(k==='x'?'y':'x'),'Replace one '+k+' with '+(k==='x'?'y':'x'))))).join(''):'';
    const changes=s.sample===2&&group&&id!==0?
      button('letter:'+id,(t.letters.endsWith('bb')?T('移走','Remove'):T('加入','Add'))+' '+span(v('b'))):'';
    const editMembers=ids.length>1?ids.map(i=>mathAction('source:'+i,display(s.items[i]),'',id===i)).join(''):span(display(t));
    return '<div class="tools62 sg-edit">'+editMembers+choose(id,t.n,T,t.d!==1)+adjust+changes+
      (group&&t.d!==1?'<label>'+T('分母','Denominator')+'<select data-sg-den="'+id+'">'+
        [2,3,4,5,6].map(d=>'<option'+(d===t.d?' selected':'')+'>'+d+'</option>').join('')+'</select></label>':'')+
      button('release',T('取消選取','Deselect'))+'</div>';
  }
  function groupEvidence(s,T){
    const selection=s.pick&&parts(s,s.pick);
    const pair=s.error?.ids|| (selection?[selection[0]]:s.last?[s.last.b[0],s.last.a[0]]:[]);
    const focus=selection?.includes(s.focus)?s.focus:selection?.[0];
    const ids=selection&&selection.length>1?[focus,selection.find(i=>i!==focus)]:pair;
    const reason=s.error?.kind==='detached'?T('變數部分改變，這項已移出原組。','The variable part changed. The term is back on its own.'):
      ids.length===2&&eligible(s.items[ids[0]])&&eligible(s.items[ids[1]])?
        (alike(...ids.map(id=>s.items[id]))?T('同類項','Like terms'):T('不同類項','Unlike terms')):'';
    return (ids.length?'<div class="sg-reason '+(s.error?'wrong':'')+'" role="status">'+compare(s,ids,T)+
      (reason?'<strong>'+reason+'</strong>':'')+'</div>':'')+
      (s.view.hidden?'':s.groups.filter(g=>g.length>1).map(g=>{
        const sum=total(s,g);
        return sum?'<div class="sg-equation" data-sg-subtotal>'+line(s,g)+span('= '+display(sum,false))+'</div>':'';
      }).join(''));
  }
  function render({root,scene,s,T,save,refresh,connect}){
    const group=scene==='group',question=group?[
      T('哪兩項同類？總次數相同就足夠嗎？','Which terms go together? Is the same degree enough?'),
      T('分數線上下各有甚麼？哪兩項可以放在同一組？','What lies above and below the bar? Which two go together?'),
      T('三個字母出現的次序重要嗎？','Does the order of the three letters matter?'),
      T('同一組可以有多過兩項嗎？','Can more than two terms belong together?')
    ]:[
      T('哪兩項可以合併？合併後一定會剩下一項嗎？','Which terms can you collect? Will one term always remain?'),
      T('先合併哪兩項？換個次序，最後會有分別嗎？','Which two first? Will a different order change the result?'),
      T('補上多少份才會全消？','How many copies will make the sum zero?'),
      T('中間隔着別項，可以合併嗎？','Can you collect two terms with others in between?')
    ];
    const selection=s.pick?parts(s,s.pick):!group&&s.focus!=null?[s.focus]:null;
    const card=(g,i,name)=>{
      const id=name+':'+i;
      const item=group||g.length===1||s.view.hidden?line(s,g,true):span(display(total(s,g)));
      return mathAction('object:'+id,item,attrs(id)+' data-members="'+g.join(',')+'"',s.pick===id);
    };
    const objectRow=s.loose.map((g,i)=>card(g,i,'term')).join('');
    const recent=id=>s.last&&!s.view.hidden&&(s.last.a.includes(id)||s.last.b.includes(id));
    const first=group||!s.last?'':'<div class="sg-given">'+s.items.map((t,id)=>
      mathAction('origin:'+id,display(t,id>0),recent(id)?'data-recent':'',!s.pick&&s.focus===id)).join('')+'</div>';
    const buckets=group?'<div class="sg-board sg-piles">'+s.groups.map((g,i)=>card(g,i,'pile')).join('')+
      button('receiver:new-pile',T('另開一組','New group'),'class="sg-drop" data-receiver="new-pile"')+'</div>':'';
    const missing=!group&&s.sample===2&&s.items[2].n===null;
    const feedback=group?groupEvidence(s,T):s.error?
      '<div role="status" class="sg-reason wrong">'+compare(s,s.error.ids,T)+
      (s.error.kind==='mismatch'?'<strong>'+T('變數部分不同','Different variable parts')+'</strong>':'')+'</div>':
      s.last&&!s.view.hidden?balance(s,T):'';
    const notice=group?T('拖兩項到一起，或點選兩項。點組別可比較組內的項。','Drag one term onto another, or tap two. Select a group to see its members.'):
      T('拖動或點選兩項。點一項可改它的係數。','Drag one term onto another, or tap two. Select a term to edit its coefficient.');
    const cases=kinds(scene);
    const collection=group&&[1,2].includes(s.sample);
    const focus=key=>refresh(selector(key));
    const visibleSum=group?s.groups.some(g=>g.length>1):!!s.last;
    root.innerHTML='<div class="sg-lab"><h2>'+question[s.sample]+'</h2>'+
      '<div class="sg-stage">'+first+
      '<div class="sg-board" data-sg-active>'+objectRow+(!group&&!s.loose.length?span(s.view.hidden?'?':'0'):'')+'</div>'+
      buckets+'</div>'+
      (missing?'<div class="tools62 sg-edit">'+span('□'+v('x')+v('y'))+choose(2,null,T)+'</div>':'')+
      (selection?editor(s,selection,T,group):'')+feedback+
      '<div class="tools62 sg-controls">'+(collection||!visibleSum?'':button('hide',s.view.hidden?T('顯示合併結果','Show results'):T('隱藏結果','Hide results'),
        '',!s.view.hidden))+
      '<label>'+T('對照','Compare')+' <select data-sg-example>'+cases.map(([z,e],i)=>
        '<option value="'+i+'"'+(i===s.sample?' selected':'')+'>'+T(z,e)+'</option>').join('')+'</select></label>'+
      (!selection&&(s.error||group&&s.last)?button('release',T('收起比較','Hide comparison')):'')+
      '</div><div class="lab-caption">'+notice+'</div></div>';
    const transfer=(from,to)=>{
      const kind=attempt(s,scene,from,to);
      if(!kind)return;
      if(kind==='join'||kind==='start')save();
      join(s,scene,from,to);
      const next=group?'object:pile:'+Math.max(0,s.groups.length-1):'object:term:0';
      focus(kind==='join'||kind==='start'?next:'object:'+from);
    };
    connect({target:(a,b)=>['join','start'].includes(attempt(s,scene,a,b)),drop:transfer});
    root.onkeydown=e=>{
      if(e.key!=='Escape'||(!s.pick&&s.focus==null))return;
      e.preventDefault();
      const key=s.pick?'object:'+s.pick:'origin:'+s.focus;
      s.pick=null;s.focus=null;s.error=null;
      focus(key);
    };
    root.onclick=e=>{
      const act=e.target.closest('[data-action]')?.dataset.action;
      if(!act)return;
      const [cmd,name,position]=act.split(':'),i=Number(name);
      if(cmd==='object'){
        const k=name+':'+position;
        if(s.pick&&s.pick!==k)return transfer(s.pick,k);
        s.pick=s.pick===k?null:k;s.error=null;s.focus=null;
      }else if(cmd==='receiver'&&s.pick)return transfer(s.pick,name);
      else if(cmd==='release'){s.pick=null;s.focus=null;s.error=null;if(group)s.last=null;}
      else if(cmd==='hide'){s.view.hidden=!s.view.hidden;s.error=null;}
      else if(cmd==='source')s.focus=i;
      else if(cmd==='origin'){s.pick=null;s.error=null;s.focus=s.focus===i?null:i;}
      else if(cmd==='swap'||cmd==='letter'){
        const t=s.items[i];
        const letters=cmd==='swap'?t.letters.replace(position,position==='x'?'y':'x'):
          t.letters.endsWith('bb')?t.letters.slice(0,-1):t.letters+'b';
        save();revise(s,i,t.n,letters);
        return refresh('[data-sg-edit="'+i+'"]');
      }else return;
      focus(act);
    };
    root.onchange=e=>{
      const el=e.target;
      if(el.hasAttribute('data-sg-example')){
        const next=+el.value;
        if(next!==s.sample){save('scene');Object.assign(s,initial(scene,next));}
      }else if(el.hasAttribute('data-sg-edit')){
        const i=+el.dataset.sgEdit, t=s.items[i], n=+el.value;
        if(!magnitudes.includes(n)||n===t.n)return;
        save();revise(s,i,n,t.letters);
      }else if(el.hasAttribute('data-sg-den')){
        const t=s.items[+el.dataset.sgDen], d=+el.value;
        if(d===t.d||d<2||d>6||!Number.isInteger(d))return;
        save();t.d=d;
      }else return;
      refresh(el.hasAttribute('data-sg-example')?'[data-sg-example]':
        '[data-sg-edit="'+(el.dataset.sgEdit||el.dataset.sgDen)+'"]');
    };
  }
  const api={initial,render,attempt,join,total,revise,alike,display};
  host.SumGroups=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
