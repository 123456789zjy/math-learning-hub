// Optional material only. a, b and c have separate exponents throughout.
// The cube is evaluated as two ordinary products, with one copy held aside.
(function(host){
  'use strict';
  const {variable:v,power,number}=host.MathRenderer;
  function initial(scene,index=0){
    const sample=index%4;
    return {sample,tri:!!(sample%2),factor:[-2,1,3,-1][sample],open:false,
      pair:[],phase:1,used:[],joined:[],pick:null,error:null,view:{mask:false,show:false}};
  }
  const key=t=>t.count.join(',');
  function collect(terms){
    const groups=new Map();
    for(const t of terms){
      const id=key(t);
      groups.set(id,{count:t.count,n:(groups.get(id)?.n||0)+t.n});
    }
    return [...groups.values()].filter(t=>t.n).sort((a,b)=>b.count[0]-a.count[0]||b.count[1]-a.count[1]);
  }
  function product(left,right){
    return left.flatMap((a,row)=>right.map((b,col)=>({a,b,row,col,
      n:a.n*b.n,count:a.count.map((k,i)=>k+b.count[i])})));
  }
  function model(s){
    const base=s.tri?[{n:1,count:[1,0,0]},{n:1,count:[0,1,0]},{n:s.factor,count:[0,0,1]}]:
      [{n:1,count:[1]},{n:s.factor,count:[0]}];
    const left=s.phase===2?collect(product(base,base)):base;
    const cells=product(left,base);
    return {base,left,cells,answer:collect(cells)};
  }
  function print(t,plus=false){
    const chars=t.count.length===1?'x':'abc';
    const tail=t.count.map((k,i)=>k>1?power(v(chars[i]),k):k?v(chars[i]):'').join('');
    return (t.n<0?'−':plus?'+':'')+(tail&&Math.abs(t.n)===1?'':number(Math.abs(t.n)))+tail;
  }
  const combine=terms=>terms.map((t,i)=>'<span>'+print(t,i>0)+'</span>').join(' ');
  const factor=t=>t.n<0?'('+print(t)+')':print(t);
  function render({s,root,T,connect,refresh,save}){
    const {base,left,cells,answer}=model(s);
    const expression='('+combine(base)+')',ready=s.tri||s.pair.length===2;
    const all=s.used.length===cells.length,final=s.tri||s.phase===2;
    const btn=(id,html,attr='')=>'<button type="button" data-ext="'+id+'" '+attr+'>'+html+'</button>';
    const card=(id,html,done=false,cls='')=>btn(id,html,'class="math '+cls+'" data-object="'+id+'" data-receiver="'+id+
      '" aria-pressed="'+(id===s.pick)+'"'+(done?' data-complete':''));
    const select=id=>'[data-ext="'+id+'"]';
    const copy=i=>card('copy:'+i,'<small>'+T('第 '+(i+1)+' 份','Copy '+(i+1))+'</small><span>'+expression+'</span>',s.pair.includes(i));
    const route=s.phase===2?'<span class="math">'+(s.view.mask?T('首兩份的積','First product'):'('+combine(left)+')')+' × </span>'+copy(3-s.pair[0]-s.pair[1]):
      Array.from({length:s.tri?2:3},(_,i)=>copy(i)).join(' <span class="math">×</span> ');
    const heading=s.tri?T('哪兩個格子來自同一對字母？','Which two cells use the same pair of letters?'):
      T('先乘哪兩份？餘下一份何時用？','Which two copies first? When will we need the other one?');
    const opening='<div class="ext-open">'+card('power',power(expression,s.tri?2:3))+
      btn('spread',T('拉開括號','Separate copies'),'data-receiver="spread"')+'</div>';
    const intro=s.tri?T('點行首或列首取一組，或逐格點取。','Tap a row or column heading, or choose one cell.'):
      ready?T('點格子取積。找一對同類項拖在一起。','Tap cells for products. Drag like terms together.'):
      T('拖一份到另一份，或依次點兩份。','Drag one copy to another, or tap any two.');
    const face=t=>s.view.mask&&s.phase===2?'□':print(t);
    function grid(){
      const rows=left.map((t,i)=>btn('row:'+i,face(t),'class="math ext-axis"')+
        base.map((b,j)=>{
          const idx=i*base.length+j,c=cells[idx],used=s.used.includes(idx),joined=s.joined.some(ab=>ab.includes(idx));
          const id='cell:'+idx;
          const title=T('第 '+(i+1)+' 行，第 '+(j+1)+' 列','Row '+(i+1)+', column '+(j+1));
          return used?card(id,s.view.mask?'✓':print(c),true,joined?'ext-joined':''):
            btn(id,'<span aria-hidden="true">⋅</span>','aria-label="'+title+'" data-receiver="'+id+'" class="ext-empty"');
        }).join('')).join('');
      return '<div class="ext-grid" style="--col:'+base.length+'"><span class="math">×</span>'+
        base.map((b,j)=>btn('col:'+j,print(b),'class="math ext-axis"')).join('')+rows+'</div>';
    }
    function proof(){
      const pair=s.joined.map(group=>{
        const terms=group.map(i=>cells[i]);
        return '<div class="math" data-ext-pair>'+combine(terms)+' = '+combine(collect(terms))+'</div>';
      });
      const c=cells[Number(s.pick?.split(':')[1])];
      const trace=c&&s.pick.startsWith('cell:')?'<div class="math" data-ext-trace>'+factor(c.a)+' × '+factor(c.b)+' = '+print(c)+'</div>':'';
      const count=all?T('已取齊這一組','All pairs taken'):T('還欠 '+(cells.length-s.used.length)+' 個乘積',(cells.length-s.used.length)+' products left');
      const complete=all&&s.view.show?'<div class="math" data-ext-answer>'+combine(answer)+'</div>':'';
      return '<div class="ext-evidence"><div class="lab-caption">'+count+'</div>'+
        (s.view.mask?'':trace+pair.join('')+complete)+
        '<div class="tools63">'+(!all?btn('fill',T('補齊這組','Fill remaining cells')):
          btn('collect',s.view.show&&!s.view.mask?T('收起合併','Hide sum'):T('合併這組','Collect terms')))+
        (s.used.length?btn('hide',s.view.mask?T('顯示乘積','Show products'):T('隱藏乘積','Hide products')):'')+
        (all&&!final?btn('continue',T('再乘餘下一份','Multiply by the last copy'),'data-receiver="continue"'):'')+'</div></div>';
    }
    const error=s.error==='unlike'?T('只合併每種字母個數都相同的項。','Match the count of each letter before collecting.'):
      s.error==='used'?T('這一格已經配對。','This cell is already paired.'):s.error==='need'?
        T('先取兩格的積，再試合併。','Take both products before collecting.'):'';
    root.innerHTML='<div class="tools63 ext-top"><h2>'+heading+'</h2>'+btn('switch',s.tri?T('二項式的立方','Cube of a binomial'):T('三項式的平方','Square of a trinomial'))+
      btn('sign','<span class="math">'+print(base.at(-1),true)+' → '+print({...base.at(-1),n:-s.factor},true)+'</span>')+'</div>'+
      (s.open?'<div class="ext-copies tools63">'+route+'</div><p class="lab-caption">'+intro+'</p>'+
        (ready?'<div class="ext-work">'+grid()+proof()+'</div>':''):opening)+'<div role="status" class="wrong">'+error+'</div>';
    function update(id,fn,whole=false){
      save(whole?'scene':undefined);s.pick=null;s.error=null;fn();refresh(select(id));
    }
    function place(from,to){
      if(from===to)return;
      const [kind,a]=from.split(':'),[dest,b]=to.split(':');
      if(kind==='power'&&dest==='spread')return update('copy:0',()=>s.open=true);
      if(kind==='copy'&&dest==='copy'&&!ready)return update(to,()=>s.pair=[+a,+b]);
      if(kind==='copy'&&dest==='continue'&&all&&!final&&!s.pair.includes(+a))return next();
      if(kind!=='cell'||dest!=='cell')return;
      if(!s.used.includes(+b))s.error='need';
      else if(key(cells[+a])!==key(cells[+b]))s.error='unlike';
      else if(s.joined.some(pair=>pair.includes(+a)||pair.includes(+b)))s.error='used';
      else return update(to,()=>s.joined.push([+a,+b]));
      s.pick=null;refresh(select(to));
    }
    function next(){
      update('row:0',()=>{s.phase=2;s.used=[];s.joined=[];s.view.show=false;});
    }
    function use(id,ids){
      const extra=ids.filter(i=>!s.used.includes(i));
      if(extra.length)update(id==='fill'?'collect':id,()=>s.used.push(...extra));
    }
    connect({target:(a,b)=>a!==b&&(a==='power'?b==='spread':a.startsWith('copy:')?
      (!ready&&b.startsWith('copy:'))||b==='continue':b.startsWith('cell:')),drop:place});
    root.onkeydown=e=>{
      if(e.key==='Escape'&&s.pick){e.preventDefault();const id=s.pick;s.pick=null;refresh(select(id));}
    };
    root.onclick=e=>{
      const id=e.target.closest('[data-ext]')?.dataset.ext;
      if(!id)return;
      const [kind,n]=id.split(':');
      s.error=null;
      if(kind==='switch')return update(id,()=>Object.assign(s,initial('more',s.tri?0:1)),true);
      if(kind==='sign')return update(id,()=>s.factor*=-1);
      if(kind==='spread'||kind==='power')return place('power','spread');
      if(kind==='continue')return next();
      if(['fill','row','col'].includes(kind))return use(id,cells.flatMap((t,i)=>kind==='fill'||t[kind]===+n?[i]:[]));
      if(kind==='cell'&&!s.used.includes(+n))return use(id,[+n]);
      if(kind==='hide')s.view.mask=!s.view.mask;
      else if(kind==='collect'){s.view.show=!s.view.show||s.view.mask;s.view.mask=false;}
      else if(kind==='copy'&&ready){
        if(!final&&all&&!s.pair.includes(+n))return next();
        return;
      }else if(kind==='cell'||kind==='copy'){
        if(s.pick&&s.pick!==id)return place(s.pick,id);
        s.pick=s.pick?null:id;
      }
      refresh(select(id));
    };
  }
  host.ProductExtension={initial,render,model,product,collect};
})(globalThis);
