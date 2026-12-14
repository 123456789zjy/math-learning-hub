// 6.3 d–f. Keep the sources of every product even when its sum is zero.
// A cell is identified by the two source positions, never by its value.
(function(host){
  'use strict';
  const A=host.Algebra,M=host.PolynomialOperations,t=M.T;
  const examples={
    distribute:[
      [[t(-2,1)],[t(3,2),t(-2,1),t(3)]],
      [[t(4)],[t(2,1),t(-3,0,1)]],
      [[t(2,0,1),t(-5)],[t(-3,1)]],
      [[t(2,1)],[t(1,2),t(1,1),t(-4)]]
    ],
    grid:[
      [[t(2,1),t(-3)],[t(1,1),t(3),t(2,0,1)]],
      [[t(2,1),t(-3)],[t(1,1),t(3)]],
      [[t(2,1),t(-3)],[t(1,2),t(-1,1),t(2)]],
      [[t(1,1),t(-2)],[t(3),t(-1,2)]]
    ],
    square:[[t(2,1),t(3,0,1)],[t(1,1),t(-4)],[t(3,1),t(-1,0,1)]]
  };
  function initial(scene,index=0){
    const sample=index%examples[scene].length,square=scene==='square';
    const spec=examples[scene][sample];
    const [left,top]=square?[structuredClone(spec),structuredClone(spec)]:structuredClone(spec);
    return {sample,left,top,packs:[],open:!square,linked:square,swapped:false,extra:null,
      pick:null,last:null,error:null,view:{mask:false,gaps:false,order:false,check:false,edit:false}};
  }
  const cross=(s,side,i)=>s[side].map((_,j)=>i+':'+j);
  const keys=s=>s.left.flatMap((_,i)=>cross(s,'top',i));
  function sources(s,id){
    const [row,col]=id.split(':');
    return [s.left[row],s.top[col]];
  }
  function value(s,ids){
    const terms=ids.map(id=>M.multiply(...sources(s,id)));
    return terms.reduce((a,b)=>M.combine(a,b));
  }
  const group=(s,id)=>s.packs.findIndex(ids=>ids.includes(id));
  function fill(s,ids){
    for(const id of ids)if(group(s,id)<0){
      s.packs.push([id]);
      s.last=id;
    }
  }
  function merge(s,i,j){
    if(i===j||!M.like(value(s,s.packs[i]),value(s,s.packs[j])))return false;
    s.packs[j].push(...s.packs[i]);
    s.last=s.packs[j][0];
    s.packs.splice(i,1);
    return true;
  }
  function split(s,index){
    s.packs.splice(index,1,...s.packs[index].map(id=>[id]));
  }
  function changeTerm(s,side,i,field,n){
    for(const axis of s.linked?['left','top']:[side])s[axis][i][field]=n;
    let ungrouped=false;
    for(let k=s.packs.length-1;k>=0;k--){
      const pack=s.packs[k],first=value(s,[pack[0]]);
      if(!pack.every(id=>M.like(first,value(s,[id])))){split(s,k);ungrouped=true;}
    }
    return ungrouped;
  }
  function transpose(s){
    const rev=id=>id.split(':').reverse().join(':');
    [s.left,s.top]=[s.top,s.left];
    s.packs=s.packs.map(ids=>ids.map(rev));
    s.swapped=!s.swapped;
    if(s.last)s.last=rev(s.last);
  }
  const math=html=>'<span class="math">'+html+'</span>';
  const productTerm=r=>r.n<0?'('+A.display(r)+')':A.display(r);
  const factor=n=>n<0?'('+A.number(n)+')':A.number(n);
  const show=r=>r.n?A.display(r):'0';
  function trace(s,id){
    const [a,b]=sources(s,id),result=M.multiply(a,b);
    const suff=result.x||result.y?A.display(t(1,result.x,result.y)):'';
    return math(productTerm(a)+' × '+productTerm(b))+' '+
      (suff?math('= ['+factor(a.n)+' × '+factor(b.n)+']'+suff)+' ':'')+math('= '+A.display(result));
  }
  function render({root,s,scene,T,save,refresh,connect}){
    const v=s.view,grid=scene==='grid',square=scene==='square',dist=scene==='distribute';
    const all=keys(s),done=s.packs.flat(),missing=all.length-done.length;
    const ix=group(s,s.last),active=s.packs[ix]||[];
    const parts=s.packs.map(ids=>value(s,ids));
    const sourceNames=['left','top'];
    const title=(zh,en)=>' aria-label="'+T(zh,en)+'" title="'+T(zh,en)+'"';
    function button(key,html,attr='',on=null){
      return '<button type="button" data-action="'+key+'" '+attr+
        (on===null?'':' aria-pressed="'+on+'"')+'>'+html+'</button>';
    }
    const dropAttr=id=>' data-receiver="'+id+'"';
    const srcAttr=id=>' data-object="'+id+'"'+dropAttr(id);
    const q=css=>root.querySelector(css);
    const selector=key=>'[data-action="'+key+'"]';
    const at=key=>refresh(selector(key));
    const outlined=(flag)=>flag?' data-current':'';
    const selected=(id)=>s.pick===id;
    const sign=r=>math(A.display(r)+' → '+A.display(M.negate(r)));
    const heading=square?(s.linked?T('平方時，哪兩項會相乘兩次？','Which pair appears twice in a square?'):
      T('只改一邊的符號，哪兩格可能抵消？','With one sign changed, which cells might cancel?')):
      grid?T('怎樣檢查有沒有漏乘？','How can we check for a missing product?'):
        T('乘完其中一項，還有哪一項要乘？','After one pairing, which terms still need a partner?');
    const choice=grid?[['兩項 × 三項','2 by 3'],['兩項 × 兩項','2 by 2'],['按 x 降冪','Descending powers of x'],['缺項','Missing powers']]:
      dist?[['單項式 × 三項式','1 by 3'],['數 × 二項式','Number × binomial'],['二項式 × 單項式','2 by 1'],['檢查常數項','Check the constant']]:
      [['兩個字母','Two variables'],['含常數項','With a constant'],['含負項','With a negative term']];
    const picker='<select data-grid-sample'+title('示例','Example')+'>'+choice.map((p,i)=>
      '<option value="'+i+'" '+(i===s.sample?'selected':'')+'>'+T(...p)+'</option>').join('')+'</select>';
    const head='<div class="tools63 pg-heading"><h2>'+heading+'</h2>'+picker+'</div>';
    const err=s.error;
    const highlight=id=>active.some(k=>{
      const [i,j]=k.split(':');
      return id==='left:'+i||id==='top:'+j;
    });
    const pairMark=k=>' data-mistake="'+k+'"';
    const origin=(axis,i,formula=false)=>{
      const id=axis+':'+i;
      const name=(formula?'original:':'object:')+id;
      const content=A.display(s[axis][i],formula?i>0:true);
      const bad=err?.markers?.includes(id);
      return button(name,content,'class="pg-source term-card math '+(formula?'pg-source-inline':'axis')+'"'+
        srcAttr(id)+(bad?pairMark(1):outlined(highlight(id))),selected(id));
    };
    const bracket=axis=>{
      const one=s[axis].length===1;
      return '<span class="pg-bracket"'+dropAttr('whole:'+axis)+'><span>(</span>'+
        s[axis].map((_,i)=>origin(axis,i,true)).join('')+'<span>)</span>'+
        (one?'':button('receiver:whole:'+axis,'<span class="pg-grip"></span>','class="pg-whole"'+title('拖動整組或把另一邊的項放到這裏','Drag the group or drop a term from the other factor here')+srcAttr('whole:'+axis),selected('whole:'+axis)))+'</span>';
    };
    function equation(){
      if(!s.open){
        return '<div class="pg-closed"><span class="math">('+M.show(s.left)+')</span>'+
          button('pg-open','<sup>2</sup>','class="math pg-exp"'+srcAttr('exponent')+title('拉開平方','Open the square'))+
          button('receiver:copy',T('拉開平方','Open the square'),'class="pg-pull"'+dropAttr('copy'))+'</div>';
      }
      const link='<svg aria-hidden="true" class="pg-arc"><path/><path class="pg-hit" data-action="pg-trace"/><path class="pg-wire"/></svg>';
      return '<div class="pg-equation">'+link+bracket('left')+'<span class="pg-times math">×</span>'+bracket('top')+'</div>';
    }
    function table(){
      const row=s.top.map((_,i)=>origin('top',i)).join('');
      const cells=s.left.map((_,i)=>origin('left',i)+s.top.map((_,j)=>{
        const id=i+':'+j,key='cell:'+id,used=done.includes(id);
        const label=used?(v.mask?'✓':A.display(value(s,[id]))):v.gaps?'?':'';
        const info=T('第 '+(i+1)+' 行第 '+(j+1)+' 列','Row '+(i+1)+', column '+(j+1));
        return button('receiver:'+key,label||'<span aria-hidden="true">·</span>',
          'class="cell term-card math" '+dropAttr(key)+' title="'+info+'"'+(!label||v.mask?' aria-label="'+info+(used?' ✓':'')+'"':'')+
          (used?' data-taken':v.gaps?' data-missing':'')+outlined(active.includes(id))+
          (err?.markers?.includes(key)?pairMark(1):''));
      }).join('')).join('');
      return '<div class="pg-table product-grid" style="--cols:'+(s.top.length+1)+'"><span class="math">×</span>'+row+cells+'</div>';
    }
    const ordinal=id=>id.split(':').map(n=>1+Number(n)).join(', ');
    function cards(){
      return '<div class="pg-cards">'+s.packs.map((ids,i)=>{
        const term=parts[i],id='term:'+i;
        const txt=v.mask?ids.map(k=>'('+ordinal(k)+')').join(' '):term.n?A.display(term,true):'0';
        return button('object:'+id,txt,'class="term-card math"'+srcAttr(id)+outlined(ix===i)+
          (err?.markers?.includes(id)?pairMark(1):''),selected(id));
      }).join('')+'</div>';
    }
    function proof(){
      if(ix<0||v.mask)return '';
      const results=active.map(k=>value(s,[k]));
      const detail=active.length===1?trace(s,s.last):
        math(A.expression(results)+' = '+show(parts[ix]));
      return '<div class="pg-trace" data-grid-trace>'+detail+'</div>';
    }
    function full(){
      if(missing||v.mask)return '';
      const terms=parts.filter(t=>t.n),html=terms.length?A.expression(terms,undefined,x=>'<span>'+x+'</span>'):'0';
      return '<div class="pg-result math"><span class="lab-caption">'+T('原式','Original')+'</span>'+
        '<span data-grid-result>= '+html+'</span></div>';
    }
    function feedback(){
      if(!err)return '';
      const txt={
        side:T('這兩項在同一括號內。請找另一邊的項。','Both terms are in one factor. Pair with the other factor.'),
        row:T('這一行的行首是','This row starts with'),
        col:T('這一列的列首是','This column starts with'),
        select:T('先選一個行首或列首，再放入相應格。','Choose a row or column term first, then its cell.'),
        mixed:T('乘積要與另一個乘積合併。','Collect a product with another product.'),
        none:T('目前的乘積沒有同類項。','There are no like terms among these products.'),
        full:T('這些格已經填好，每一對只乘一次。','These cells are filled. Count each pair only once.'),
        unlike:T('不能合併，請比較這兩項的字母和指數。','Compare variables and indices before collecting.'),
        changed:T('字母部分已改變，原來的同類項已分開。','The variable parts no longer match. These terms have been separated.'),
        manual:T('逐項時，把一項拖到另一邊的一項。','In pair mode, drag to one term of the other factor.')
      };
      let extra=err.term?' '+math(A.display(err.term,true)):'';
      if(err.letter&&!v.mask){
        const [a,b]=err.counts,letter=math('<i>'+err.letter+'</i>');
        extra=' '+letter+' '+T('的因子個數','factor counts')+' '+math(a+' ≠ '+b);
      }
      return '<div class="wrong" role="alert">'+txt[err.kind]+extra+'</div>';
    }
    function bench(){
      const counts=missing?T('還欠 '+missing+' 格',missing+' left'):T('已填滿','All paired');
      const badge=done.length&&missing?T('已取部分','Partial products'):T('乘積','Products');
      const word=done.length?T('點格可追查來源。','Tap a filled cell to trace its sources.'):
        T('拖動一項到另一邊的項，或依次點選。','Drag to a term in the other factor, or tap both terms.');
      const arrange=parts.length>1?button('pg-order',T('移動次序','Reorder'),' ',v.order):'';
      const tools=(parts.length>1?arrange+button('pg-collect',T('合併同類項','Collect like terms'))+
        button('pg-sort',T('按 x 降冪','Sort by x ↓')):'')+
        (active.length>1?button('pg-split',T('拆開此組','Split group')):'');
      const note=parts.length>1?(v.order?T('拖至另一張卡前，或點兩張交換位置。','Drag before a card, or tap two to swap.'):
        T('拖疊兩張同類項卡，或依次點選。','Drag like terms together or tap both.')):'';
      return '<div class="pg-main"><div class="pg-model">'+table()+
        '<div class="tools63 pg-tools">'+button('receiver:distribute-zone',T('整行或整列','Whole row or column'),'class="pg-zone"'+dropAttr('distribute-zone'))+
        button('fill',T('填滿餘格','Fill remaining'),missing?'':'disabled')+'</div></div>'+
        '<div class="pg-evidence"><div class="pg-state"><strong>'+badge+'</strong><span data-grid-left>'+counts+'</span></div>'+
        feedback()+proof()+cards()+full()+'<div class="lab-caption">'+word+(note?' '+note:'')+'</div>'+
        '<div class="tools63 pg-tools">'+tools+'</div></div></div>';
    }
    function controls(){
      let local;
      if(square)local=button('pg-both',T('兩邊同時變號','Flip both second terms')+' '+sign(s.left[1]))+
        button('pg-one',T('只改右邊','Flip right only')+' '+sign(s.top[1]));
      if(dist){
        const a=s.left.length===1?s.left:s.top,b=s.left.length===1?s.top:s.left;
        local=button('pg-swap',T('對調因子','Swap factors'))+button('pg-sign',sign(a[0]))+
          button('pg-last',sign(b.at(-1)))+
          button('manual',v.manual?T('容許整組','Allow groups'):T('只限逐項','Pairs only'),'',!!v.manual);
      }
      if(grid)local=button('pg-swap',T('對調因子','Swap factors'))+
        (s.sample<2?button('pg-extra',s.sample?T('加入第三項','Add third term'):T('移去第三項','Remove third term')):'');
      return '<div class="tools63 pg-tools pg-control">'+
        button('hide',v.mask?T('顯示乘積','Show products'):T('隱藏乘積','Hide products'),'',v.mask)+
        button('pg-gaps',T('找漏格','Spot gaps'),'',v.gaps)+local+
        button('pg-edit',T('改寫項','Edit terms'),'',v.edit)+
        button('pg-test',T('代入檢查','Check values'),'',v.check)+'</div>';
    }
    function edit(){
      if(!v.edit)return '';
      const names=[T('係數','Coefficient'),T('x 的個數','Number of x factors'),T('y 的個數','Number of y factors')];
      return '<div class="pg-edit">'+(s.linked?['left']:sourceNames).map(axis=>
        '<div>'+s[axis].map((r,i)=>'<div class="tools63"><span class="math">'+A.display(r,true)+'</span>'+
          ['n','x','y'].map((key,j)=>{
            const candidates=key==='n'?Array.from({length:19},(_,k)=>k-9).filter(n=>n!==0):[0,1,2,3,4,5];
            return '<label>'+names[j]+'<select data-grid-term="'+axis+':'+i+':'+key+'">'+
              candidates.map(n=>'<option value="'+n+'" '+(r[key]===n?'selected':'')+'>'+A.number(n)+'</option>').join('')+
              '</select></label>';
          }).join('')+'</div>').join('')+'</div>').join('')+'</div>';
    }
    function check(){
      if(!v.check||v.mask)return '';
      const values=dist?{x:0,y:1}:{x:1,y:1},a=A.evaluate(s.left,values),b=A.evaluate(s.top,values);
      const compare=s.linked?T('只算兩個平方項','Only the two squares')+' '+
        math(s.left.reduce((n,r)=>n+A.evaluate([r],values)**2,0))+' · ':'';
      return '<div class="evidence63">'+math('<i>x</i> = '+values.x+', <i>y</i> = '+values.y)+'　'+compare+
        T('原式','Original')+' '+math(factor(a)+' × '+factor(b)+' = '+A.number(a*b))+'　'+
        T('一次代入只作檢查。','A single substitution is only a check.')+'</div>';
    }
    root.innerHTML='<div class="pg-board">'+head+equation()+(s.open?bench()+controls()+check()+edit():'')+'</div>';
    function draw(){
      const arc=q('.pg-arc'),box=q('.pg-equation');
      if(!arc||!box||!s.last)return;
      const rect=box.getBoundingClientRect();
      const [i,j]=s.last.split(':');
      const midpoint=id=>{
        const p=q(selector('original:'+id)).getBoundingClientRect();
        return {x:p.left+p.width/2-rect.left,y:p.top-rect.top-2};
      };
      const a=midpoint('left:'+i),b=midpoint('top:'+j);
      let d='M '+a.x+' '+a.y;
      if(Math.abs(b.y-a.y)<5)d+=' Q '+(a.x+b.x)/2+' -18 '+b.x+' '+b.y;
      else d+=' Q '+(a.x+b.x)/2+' '+(a.y-15)+' '+(rect.width-6)+' '+(a.y-7)+
        ' L '+(rect.width-6)+' '+(b.y-7)+' Q '+(b.x+rect.width)/2+' '+(b.y-26)+' '+b.x+' '+b.y;
      arc.querySelectorAll('path:not(.pg-wire)').forEach(node=>node.setAttribute('d',d));
    }
    function select(id){
      s.pick=id===s.pick?null:id;s.error=null;
      at(id.startsWith('whole:')?'receiver:'+id:'object:'+id);
    }
    function editState(fn,key,kind){
      save(kind);s.pick=null;s.error=null;
      fn();at(key);
    }
    function operation(from,to){
      if(from===to)return {noop:true};
      const [a,i]=from.split(':'),[b,j,k]=to.split(':');
      if(a==='exponent')return to==='copy'?{open:true}:{noop:true};
      if(a==='term'||b==='term'){
        if(a!==b)return {kind:'mixed'};
        if(!v.order&&!M.like(parts[i],parts[j])){
          const letter=parts[i].x===parts[j].x?'y':'x';
          return {kind:'unlike',letter,counts:[parts[i][letter],parts[j][letter]]};
        }
        return {join:[+i,+j]};
      }
      const axis=a==='whole'?b:a;
      const index=a==='whole'?j:i;
      if(a==='whole'||b==='whole'||b==='distribute-zone'){
        if(v.manual)return {kind:'manual'};
        if(a==='whole'&&b==='whole')return {ids:all};
        if(axis==='whole')return {ids:all};
        if(axis===(a==='whole'?i:j))return {kind:'side'};
        if(!sourceNames.includes(axis))return {kind:'select'};
        return {ids:all.filter(id=>id.split(':')[axis==='left'?0:1]===index)};
      }
      if(b==='cell'){
        if(a==='left'&&i!==j)return {kind:'row',term:s.left[j]};
        if(a==='top'&&i!==k)return {kind:'col',term:s.top[k]};
        return {ids:[j+':'+k]};
      }
      if(a===b)return {kind:'side'};
      return {ids:[a==='left'?i+':'+j:j+':'+i]};
    }
    function open(){
      editState(()=>{s.open=true;},'object:left:0');
    }
    function take(ids){
      const todo=ids.filter(id=>!done.includes(id));
      s.pick=null;s.error=null;
      if(!todo.length){
        s.last=ids[0];
        if(ids.length>1)s.error={kind:'full'};
        return at('receiver:cell:'+s.last);
      }
      editState(()=>fill(s,todo),'receiver:cell:'+todo.at(-1));
    }
    function drop(from,to,tap=false){
      const result=operation(from,to);
      if(result.noop)return;
      s.pick=null;
      if(result.kind){
        s.error={...result,markers:[from,to]};
        return at('object:'+from);
      }
      if(result.open)return open();
      if(result.join){
        const [i,j]=result.join;
        if(v.order&&!tap&&i===j-1)return at('object:'+from);
        return editState(()=>{
          if(v.order){
            if(tap)[s.packs[i],s.packs[j]]=[s.packs[j],s.packs[i]];
            else{
              const [item]=s.packs.splice(i,1);
              s.packs.splice(i<j?j-1:j,0,item);
            }
          }else merge(s,i,j);
        },'object:term:'+(v.order&&tap?j:i<j?j-1:j));
      }
      return take(result.ids);
    }
    connect({target:(a,b)=>{
      const op=operation(a,b);return !op.kind&&!op.noop;
    },drop});
    // A second, temporary line follows the teacher's hand. A cancelled
    // gesture never changes the stored pair or the undo stack.
    const wire=q('.pg-wire');
    function clearWire(){wire?.removeAttribute('d');}
    root.addEventListener('pointermove',e=>{
      const source=q('.pg-source-inline.drag-source');
      if(!source||!wire)return;
      const box=q('.pg-equation').getBoundingClientRect(),r=source.getBoundingClientRect();
      const x=r.left+r.width/2-box.left,y=r.top-box.top-2;
      const u=e.clientX-box.left,v=e.clientY-box.top;
      wire.setAttribute('d','M '+x+' '+y+' Q '+(u+x)/2+' -15 '+u+' '+v);
    });
    for(const event of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(event,clearWire);
    document.addEventListener('keydown',clearWire,true);
    root.onkeydown=e=>{
      if(e.key==='Escape'&&s.pick){
        const id=s.pick;
        e.preventDefault();s.pick=null;s.error=null;at('object:'+id);
      }
    };
    root.onchange=e=>{
      const el=e.target,key=el.dataset.gridTerm;
      if(el.hasAttribute('data-grid-sample')&&s.sample!==+el.value){
        save('scene');Object.assign(s,initial(scene,+el.value));
        refresh('[data-grid-sample]');
      }else if(key){
        const [axis,i,field]=key.split(':');
        if(s[axis][i][field]===+el.value)return;
        save();s.pick=null;
        s.error=changeTerm(s,axis,i,field,+el.value)?{kind:'changed'}:null;
        refresh('[data-grid-term="'+key+'"]');
      }
    };
    root.onclick=e=>{
      const el=e.target.closest('[data-action]');
      if(!el)return;
      const key=el.dataset.action,id=el.dataset.receiver;
      if(id&&s.open){
        if(s.pick&&s.pick!==id)return drop(s.pick,id,true);
        if(el.dataset.object)return select(id);
        if(id.startsWith('cell:')&&done.includes(id.slice(5))){
          s.last=id.slice(5);s.error=null;return at(key);
        }
        s.error={kind:'select'};return at(key);
      }
      if(key==='pg-open'||key==='receiver:copy')return open();
      if(key==='pg-trace'&&s.last)return take([s.last]);
      if(key==='fill')return take(all);
      const flags={hide:'mask','pg-gaps':'gaps','pg-order':'order','pg-edit':'edit','pg-test':'check',manual:'manual'};
      if(flags[key]){
        const flag=flags[key];
        v[flag]=!v[flag];s.error=null;s.pick=null;return at(key);
      }
      if(key==='pg-collect'){
        const alike=parts.some((p,i)=>parts.slice(i+1).some(other=>M.like(p,other)));
        if(!alike){s.error={kind:'none'};s.pick=null;return at(key);}
        return editState(()=>{
          for(let j=s.packs.length-1;j>0;j--){
            for(let i=0;i<j;i++)if(merge(s,j,i))break;
          }
        },key);
      }
      if(key==='pg-sort'){
        const order=s.packs.slice().sort((a,b)=>value(s,b).x-value(s,a).x||value(s,b).y-value(s,a).y);
        if(order.some((p,i)=>s.packs[i]!==p))editState(()=>{s.packs=order;},key);
        return;
      }
      if(key==='pg-split')return editState(()=>split(s,ix),'object:term:'+ix);
      if(key==='pg-swap')return editState(()=>transpose(s),key);
      if(key==='pg-sign'||key==='pg-last')return editState(()=>{
        const outer=s.left.length===1?s.left:s.top,inner=outer===s.left?s.top:s.left;
        const r=key==='pg-sign'?outer[0]:inner.at(-1);r.n*=-1;
      },key);
      if(key==='pg-one'||key==='pg-both')return editState(()=>{
        if(key==='pg-both')s.left[1].n*=-1;
        s.top[1].n*=-1;
        s.linked=s.left.every((a,i)=>M.like(a,s.top[i])&&a.n===s.top[i].n);
      },key);
      if(key==='pg-extra')return editState(()=>{
        const axis=s.swapped?'left':'top';
        if(!s.sample){
          s.extra=s[axis].pop();
          const valid=new Set(keys(s));
          s.packs=s.packs.map(ids=>ids.filter(id=>valid.has(id))).filter(ids=>ids.length);
          if(!valid.has(s.last))s.last=s.packs.at(-1)?.[0]||null;
        }else s[axis].push(s.extra||t(2,0,1));
        s.sample=1-s.sample;
      },key);
    };
    draw();
    const observer=new ResizeObserver(draw);
    observer.observe(root);
    if(q('.pg-equation'))observer.observe(q('.pg-equation'));
    document.fonts.ready.then(()=>{if(root.isConnected)draw();});
    return ()=>{observer.disconnect();document.removeEventListener('keydown',clearWire,true);};
  }
  host.ProductGrid={initial,keys,sources,fill,merge,value,split,changeTerm,transpose,trace,render};
})(globalThis);
