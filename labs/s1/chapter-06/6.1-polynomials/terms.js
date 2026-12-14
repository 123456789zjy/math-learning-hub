// P61c–d. A sign and all its factors have one identity through every move.
(function (host) {
  'use strict';
  const A=host.Algebra, M=host.MathRenderer;
  const preset=tuples=>tuples.map((a,id)=>({...A.term(...a),id}));
  const single=()=>preset([[3,2],[-1,4],[7],[-1,1]]);
  const mixed=()=>preset([[2,1,3],[-5,2],[1,0,4],[-1,1]]);
  const original=()=>preset([[-1,1],[8],[1,2,2],[6,0,1]]);
  const candidateList=[
    A.term(-1,0,4), A.term(1,2,3), A.term(-3,2), A.term(1,1,1),
    A.term(-1,0,2), A.term(2,3), A.term(1,0,3), A.term(4,1,2)
  ];
  function initial(tab,ctx={}){
    if(tab===2)return {terms:original(),next:4,selected:null,guess:null,pulled:[],removed:[],
      details:false,factors:false,highest:false,notice:''};
    const source=ctx.terms||original();
    const sample=ts=>({original:ts.slice(),order:ts.slice(),moved:false});
    return {examples:{own:sample(source),single:sample(single()),mixed:sample(mixed())},
      source:'own',axis:'x',dir:1,keys:false,reference:false,test:false,pick:null};
  }
  const available=(terms,t)=>!terms.some(u=>A.signature(u)===A.signature(t));
  const nextTerm=s=>candidateList.find(t=>available(s.terms,t));
  function move(items,from,to){
    if(!items[from]||!items[to]||from===to)return false;
    items.splice(to,0,items.splice(from,1)[0]);
    return true;
  }
  function insert(s,t,restoring=false){
    if(!t||s.terms.length>=7||!available(s.terms,t))return false;
    const term={...t,id:restoring?t.id:s.next++};
    if(restoring){
      const {position}=s.removed.pop();
      s.terms.splice(position,0,term);
    }else s.terms.push(term);
    s.selected=term.id;
    s.pulled.push(term.id);
    return true;
  }
  function remove(s,position){
    if(s.terms.length<2||!s.terms[position])return false;
    const [term]=s.terms.splice(position,1);
    s.removed.push({position,term});
    s.pulled=s.pulled.filter(id=>id!==term.id);
    if(s.selected===term.id)s.selected=null;
    return true;
  }
  function rank(terms,axis,dir){
    const compare=(a,b)=>dir*(a[axis]-b[axis]);
    const index=terms.findIndex((term,i)=>i>0&&compare(terms[i-1],term)>0);
    return {reference:terms.slice().sort(compare),index};
  }
  const math=body=>'<span class="math">'+body+'</span>';
  const expression=terms=>A.expression(terms,null,t=>'<span data-signed>'+t+'</span>');
  const selector=key=>'[data-action="'+key+'"]';
  function button(key,body,active,extra=''){
    return '<button type="button" data-action="'+key+'" '+
      (active==null?'':'aria-pressed="'+active+'" ')+extra+'>'+body+'</button>';
  }
  const tools=body=>'<div class="tools61 term-tools">'+body+'</div>';
  const dragAttrs=(key,receiver=key)=>'data-object="'+key+'" data-receiver="'+receiver+'"';
  const tag=content=>'<span class="tag">'+content+'</span>';
  function sumIndices(t){
    const n=[t.x,t.y].filter(Boolean);
    return (n.length===2?n.join(' + ')+' = ':'')+A.degree(t);
  }
  // Each block represents one factor, never the coefficient. The shared
  // row height makes equal degrees and ties line up across adjacent columns.
  function blocks(term,axis,height){
    const factors=axis?[axis]:['x','y'];
    return '<div class="factor-steps math" style="--units:'+height+'" aria-hidden="true">'+
      factors.map(k=>('<span data-block="'+k+'">'+M.variable(k)+'</span>').repeat(term[k])).join('')+'</div>';
  }
  const signed=t=>math(A.display(t,true));
  const toolsStatus=(label,code)=>'<div role="status" class="'+code+'">'+label+'</div>';
  function pieces({s,T,root,mono}){
    const ts=s.terms;
    const current=ts.findIndex(t=>t.id===s.selected), selected=ts[current];
    const degree=A.polynomialDegree(ts), highest=ts.filter(t=>A.degree(t)===degree);
    const showFactors=s.factors||s.highest;
    const pulled=t=>s.pulled.includes(t.id);
    const split=showFactors||s.pulled.length!==0;
    const depth=Math.max(1,degree);
    const column=(t,i)=>{
      const on=t.id===s.selected, detached=showFactors||pulled(t), best=s.highest&&A.degree(t)===degree;
      const top=button('inspect:'+i,A.display(t,i>0),on,'class="term-card inline-term" '+dragAttrs('inspect:'+i));
      let bottom='';
      if(split){
        bottom=detached?
          button('card:'+i,A.display(t,true),on,'class="term-card" '+dragAttrs('card:'+i,'inspect:'+i)):
          button('pull:'+i,'↓',null,'class="empty-term" data-receiver="pull" aria-label="'+T('取出第 '+(i+1)+' 項','Pull term '+(i+1))+'"');
      }
      const stack=showFactors?blocks(t,null,depth)+'<span class="math term-metric">'+sumIndices(t)+'</span>':'';
      return '<div class="term-column" data-item="'+t.id+'" data-receiver="inspect:'+i+'"'+(best?' data-max="true"':'')+'>'+
        top+(split?'<span class="term-link'+(detached?' drawn':'')+'"></span>'+bottom:'')+
        stack+(best?'<b class="term-best">'+T('最高','Max')+'</b>':'')+'</div>';
    };
    const focus=selected;
    let detail='';
    if(s.details&&selected){
      const factors=['x','y'].filter(k=>focus[k]);
      detail=signed(focus)+' &nbsp; '+(factors.length?
        T('係數','Coefficient')+' '+math(A.number(focus.n,focus.d))+' · '+
        T('指數','Indices')+' '+factors.map(k=>math(M.variable(k))+' ('+focus[k]+')').join(', '):
        T('常數項','Constant term'))+' · '+T('次數','Degree')+' '+math(sumIndices(focus))+
        ' · '+T('項數','Term count')+' '+ts.length;
    }
    if(s.details&&!selected)detail=T('項數','Term count')+' '+ts.length;
    let verdict='';
    if(s.highest){
      if(selected&&s.guess===selected.id){
        const n=A.degree(selected);
        verdict=signed(selected)+' '+(n===degree?T('選對了。','Correct.')+' ':
          T('次數為 '+n+'。哪一項有更多變數因子？','Degree '+n+'. Which term has more variable factors?')+' ');
      }
      verdict+=T('最高次項','Highest-degree terms')+' '+highest.map(signed).join(' , ')+' · '+
        T('多項式的次數','Polynomial degree')+' '+math('= '+degree);
    }
    const restore=s.removed.at(-1)?.term, sample=nextTerm(s), full=ts.length===7;
    const diagnostic=s.notice==='duplicate'?
      T('已有相同變數和指數的項。請先更換一個因子。','A term already has these powers. Change a factor first.'):
      s.notice==='pick'?T('先選一項，或把它拖到「移除」。','Select a term or drag it onto Remove.'):
      s.notice==='minimum'?T('至少保留一項。','Keep at least one term.'):'';
    const prompt=T('拿掉常數項，次數一定會下降嗎？','Will removing the constant term always lower the degree?');
    const challenge=T('只移走一項，可以令次數下降嗎？','Can removing just one term lower the degree?');
    const allOut=s.pulled.length===ts.length||showFactors;
    root.innerHTML='<h2>'+(ts.length>1&&ts.some(t=>!A.degree(t))?prompt:
      ts.length===1?T('加入哪一項會改變次數？','Which new term would change the degree?'):challenge)+'</h2>'+
      '<div class="term-board" data-receiver="pull"><div class="term-grid'+(split?' split':' joined')+'" style="--count:'+ts.length+'">'+
      ts.map(column).join('')+'</div>'+
      (!split?'<div class="pull-lane" data-receiver="pull">'+
        T('點一項或拖到這裏，連同正負號取出。','Tap a term or pull it here with its sign.')+'</div>':'')+'</div>'+
      tools(button('split',allOut?T('收回各項','Put back'):T('拆開各項','Separate terms'),allOut)+
        button('term-details',T('所選項資料','Term details'),s.details)+
        button('factor-steps',T('比較因子','Compare factors'),showFactors)+
        button('degree',T('核對最高次','Check highest degree'),s.highest))+
      toolsStatus([detail,verdict].filter(Boolean).join('<br>'),'evidence61 term-result')+
      tools(button('earlier','←',null,'aria-label="'+T('往左移','Move left')+'"'+(current<1?' disabled':''))+
        button('later','→',null,'aria-label="'+T('往右移','Move right')+'"'+(current<0||current===ts.length-1?' disabled':''))+
        button('remove',T('移除','Remove')+(selected?' '+signed(selected):''),null,
          'data-receiver="remove"'+(ts.length===1?' disabled':'')+(selected?'':' aria-disabled="true"'))+
        (restore?button('restore',T('添回','Restore')+' '+signed(restore),null,full?'disabled':''):'')+
        button('add',T('加入','Add')+' '+signed(sample),null,full?'disabled':'')+
        button('built',T('自建項','Built term')+' '+signed(mono),null,full?'disabled':'')+
        button('example',T('換示例','Change example')))+
      toolsStatus(diagnostic,'wrong')+
      tag(split?T('選一項預測最高次。拖動整項換位，或拖到「移除」。','Pick a highest-degree term. Drag a signed term to reorder or remove it.'):
        T('試拖動一項換位，看看哪裏改變。','Try dragging one term to another position.'));
  }
  function ordering({s,T,root}){
    const {source,axis,dir}=s;
    const {order,original:given,moved}=s.examples[source];
    const {reference,index}=rank(order,axis,dir);
    const max=Math.max(1,...order.map(t=>t[axis]));
    const variable=M.variable(axis), other=M.variable(axis==='x'?'y':'x');
    const annotated=t=>{
      // Render the signed coefficient once, then pick out the chosen factor as a whole.
      const sign=t.n<0?'−':'+';
      const number=(t.x||t.y)&&Math.abs(t.n)===t.d?'':A.number(Math.abs(t.n),t.d);
      return sign+number+['x','y'].filter(k=>t[k]).map(k=>{
        const form=t[k]>1?M.power(M.variable(k),t[k]):M.variable(k);
        return k===axis?'<span class="index-link">'+form+'</span>':form;
      }).join('');
    };
    const column=(t,i)=>{
      const picked=s.pick===i;
      const card=button('move:'+i,s.keys?annotated(t):A.display(t,true),picked,'class="term-card" '+dragAttrs('move:'+i));
      const row=s.keys?blocks(t,axis,max)+'<span class="term-metric">'+(t[axis]?math(t[axis]):
        T('無','No')+' '+math(variable)+' · '+math('0'))+'</span>':'';
      return '<div class="term-column" data-receiver="move:'+i+'" data-item="'+t.id+'"'+
        (moved&&index>0&&(index===i||index-1===i)?' data-inversion="true"':'')+'>'+row+card+'</div>';
    };
    const picker=(key,label,chosen,options)=>'<label>'+label+'<select data-field="'+key+'">'+
      options.map(([k,l])=>'<option value="'+k+'"'+(k===chosen?' selected':'')+'>'+l+'</option>').join('')+'</select></label>';
    const direction=dir===1?T('升冪','Ascending powers'):T('降冪','Descending powers');
    let check='';
    if(moved){
      const prev=order[index-1], curr=order[index];
      const inversion=index>0?T('先比較相鄰兩項','Compare these neighbours')+' '+signed(prev)+' '+signed(curr)+
        ' · '+math(prev[axis]+(dir===1?' &gt; ':' &lt; ')+curr[axis])+' · '+T('不符','Check')+' '+direction:
        T('排列正確。同冪的項可以互換。','In order. Terms tied on this power can trade places.');
      check=toolsStatus(inversion+'<br>'+T('指定指數','Selected indices')+' '+axis+' · '+order.map(t=>t[axis]).join(' → '),index>0?'wrong term-check':'good term-check');
    }
    let evidence='';
    if(s.reference)evidence=T('一種正確排列','One valid arrangement')+' '+math(expression(reference));
    if(s.test){
      const values={x:-2,y:1}, calculate=list=>A.number(...A.rationalValue(list,values));
      evidence+=(evidence?'<br>':'')+math('<i>x</i> = −2, <i>y</i> = 1')+
        ' · '+T('原式','Original')+' '+math(calculate(given))+' · '+T('試排','Your order')+' '+math(calculate(order))+
        '<br>'+T('一次代入只檢查一例。每次相加的帶號項完全相同，所以任何取值都相等。',
          'One substitution checks one case. Both sums contain the same signed terms, so they agree for every input.');
    }
    const prompt=order.some(t=>t[axis==='x'?'y':'x'])?
      T('只按 '+variable+' 排列，'+other+' 的指數會影響位置嗎？',
        'When ordering by '+variable+', does the index of '+other+' matter?'):
      T('按 '+variable+' 排列，哪一項應該放在最前？','Which term comes first when ordering by '+variable+'?');
    root.innerHTML='<h2>'+prompt+'</h2>'+
      tools(picker('example',T('原式','Source'),source,[['own',T('拆解的原式','From terms')],['single',T('一元式','One variable')],['mixed',T('兩個變數','Two variables')]])+
        picker('axis',T('指定變數','Variable'),axis,[['x','x'],['y','y']])+
        picker('dir',T('方向','Direction'),dir,[[1,T('升冪','Ascending powers')],[-1,T('降冪','Descending powers')]]))+
      '<div class="term-board arrange"><div class="math original61">'+expression(given)+'</div>'+
      '<div class="term-grid split" style="--count:'+order.length+'">'+order.map(column).join('')+'</div>'+
      '<div class="math trial61">'+(s.pick==null?'':'<span class="tag">'+T('點選新位置','Choose a destination')+'</span> ')+
      (moved?'= '+expression(order):'')+'</div></div>'+
      check+tools(button('indices',T('顯示格數','Show powers'),s.keys)+
        button('show-order',T('參考排法','Show one order'),s.reference)+
        button('test-order',T('代入檢查','Check values'),s.test)+
        button('restore-order',T('還原原式','Restore original'),null,moved?'':'disabled'))+
      toolsStatus(evidence,'evidence61 term-result')+
      tag(T('拖動帶號卡，或先點一張，再點要放的位置。','Drag a signed card, or tap it and then its destination.'));
  }
  function render(ctx){
    const {tab,s,root,mono,save,refresh}=ctx;
    const isOrder=tab===3, data=()=>s.examples[s.source];
    const list=()=>isOrder?data().order:s.terms;
    if(isOrder)ordering(ctx);else pieces(ctx);
    const focus=key=>refresh(selector(key));
    function reorder(i,j){
      if(i===j||!list()[i]||!list()[j])return;
      save();
      move(list(),i,j);
      if(isOrder){s.pick=null;data().moved=true;}else s.notice='';
      focus((isOrder?'move:':'inspect:')+j);
    }
    function pull(i){
      const t=s.terms[i];
      if(!t)return;
      s.notice='';
      if(!s.pulled.includes(t.id)){save();s.pulled.push(t.id);}
      if(s.highest&&(s.selected!==t.id||s.guess!==t.id)){s.highest=false;s.factors=true;}
      s.selected=t.id;
      focus('inspect:'+i);
    }
    function discard(i){
      if(s.terms.length===1)s.notice='minimum';
      else if(!s.terms[i])s.notice='pick';
      else{save();remove(s,i);s.notice='';}
      focus('inspect:'+Math.max(0,Math.min(i,s.terms.length-1)));
    }
    function add(key,t){
      if(s.terms.length>=7)return;
      if(!available(s.terms,t))s.notice='duplicate';
      else{save();insert(s,t,key==='restore');s.notice='';}
      focus(key);
    }
    const destination=(from,to)=>to.startsWith(isOrder?'move:':'inspect:')?
      from.split(':')[1]!==to.split(':')[1]:
      !isOrder&&(to==='pull'||to==='remove'&&s.terms.length>1);
    const clean=AlgebraDrag.connect(root,{target:destination,drop:(from,to)=>{
      const i=+from.split(':')[1];
      if(!isOrder&&to==='remove')discard(i);
      else if(destination(from,to)){
        if(to==='pull')pull(i);
        else reorder(i,+to.split(':')[1]);
      }
    }});
    // Pointer capture can still send a synthetic click after Escape.
    let suppress=false;
    function onEscape(e){
      if(e.key==='Escape'&&root.querySelector('.drag-source')){
        e.preventDefault();suppress=true;clean();
      }
    }
    root.addEventListener('pointerdown',()=>{suppress=false;});
    document.addEventListener('keydown',onEscape,true);
    root.onkeydown=e=>{
      if(e.key==='Escape'){
        if(isOrder&&s.pick!==null){
          e.preventDefault();
          const i=s.pick;s.pick=null;focus('move:'+i);
        }
      }
      const object=e.target.closest('[data-object]')?.dataset.object;
      if(!object)return;
      const i=+object.split(':')[1];
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();
        reorder(i,i+(e.key==='ArrowLeft'?-1:1));
      }
      if(!isOrder&&e.key==='Delete'){e.preventDefault();discard(i);}
    };
    root.onchange=e=>{
      const k=e.target.dataset.field;
      if(!isOrder||!['axis','dir','example'].includes(k))return;
      save(k==='example'?'scene':'model');s.pick=null;
      if(k==='example'){
        s.source=e.target.value;s.reference=false;s.test=false;
      }else s[k]=k==='dir'?+e.target.value:e.target.value;
      refresh('[data-field="'+k+'"]');
    };
    root.onclick=e=>{
      if(suppress&&e.detail){suppress=false;e.preventDefault();return;}
      const action=e.target.closest('[data-action]')?.dataset.action;
      if(!action)return;
      const [key,n]=action.split(':'), i=+n;
      if(isOrder){
        if(key==='move'){
          if(s.pick!=null&&s.pick!==i)return reorder(s.pick,i);
          s.pick=s.pick===i?null:i;
        }else if(key==='restore-order'){
          save();data().order=data().original.slice();data().moved=false;s.pick=null;
        }else if(key==='indices')s.keys=!s.keys;
        else if(key==='show-order')s.reference=!s.reference;
        else if(key==='test-order')s.test=!s.test;
        else return;
      }else{
        const current=s.terms.findIndex(t=>t.id===s.selected);
        s.notice='';
        if(['inspect','pull','card'].includes(key))return pull(i);
        if(key==='earlier'||key==='later')return reorder(current,current+(key==='earlier'?-1:1));
        if(key==='add')return add(key,nextTerm(s));
        if(key==='built')return add(key,mono);
        if(key==='remove')return discard(current);
        if(key==='restore')return add(key,s.removed.at(-1).term);
        if(key==='example'){
          save('scene');
          const k=s.example=((s.example||0)+1)%3;
          Object.assign(s,initial(2),{terms:[original,mixed,single][k]()});
        }
        if(key==='term-details'){
          s.details=!s.details;
          if(s.details&&current<0){s.selected=s.terms[0].id;s.pulled=[...new Set([...s.pulled,s.selected])];}
        }
        if(key==='split'){
          const hide=s.pulled.length===s.terms.length||s.factors||s.highest;
          s.pulled=hide?[]:s.terms.map(t=>t.id);
          if(hide){s.selected=null;s.details=false;s.factors=false;s.highest=false;}
        }
        if(key==='factor-steps'){
          s.factors=!(s.factors||s.highest);s.highest=false;
        }
        if(key==='degree'){s.highest=!s.highest;s.guess=s.selected;}
      }
      focus(action);
    };
    return ()=>{clean();document.removeEventListener('keydown',onEscape,true);};
  }
  const api={initial,render,move,remove,insert,rank,nextTerm,available};
  host.TermBench=api;
})(globalThis);
