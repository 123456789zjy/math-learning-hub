// P63a–c. What is being counted? Keep the source factors, never a cached answer.
(function(host){
  'use strict';
  const {variable:v,power,number,escape}=host.MathRenderer;
  const {term,display}=host.Algebra, P=host.PolynomialOperations;
  const powers=[[2,3,2,4],['a',2,'b',5],[3,1,3,24]];
  const products=[
    [[-2,2,1],[3,1,2]], [[2,2],[3,2]], [[-1,1,4],[-5,3]]
  ];
  const rectangles=[[9,3,4],[8,5,3],[12,4,6]];
  const bases=[2,3,4,5,6,'a','b'];
  const keys=['n','x','y'];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
  function initial(scene,index=0){
    const shared={pick:null,error:null};
    if(scene==='area'){
      const sample=index%rectangles.length,[width,height,split]=rectangles[sample];
      return {...shared,sample,width,height,split,was:null,apart:false,right:false,view:{stage:0}};
    }
    const sample=index%(products.length+powers.length);
    if(sample<products.length)return {...shared,sample,terms:products[sample].map(xs=>term(...xs)),
      paired:[],add:false,view:{open:false,edit:false,hidden:false}};
    const [a,m,b,n]=powers[sample-products.length];
    return {...shared,sample,bases:[a,b],counts:[m,n],add:false,joined:false,
      view:{open:[false,false],stage:0}};
  }
  const canJoin=s=>!s.add&&s.bases[0]===s.bases[1];
  const cuts=s=>{
    const total=s.counts[0]+s.counts[1];
    return {total,min:Math.max(1,total-6),max:Math.min(6,total-1)};
  };
  function dimensions(s,k,value){
    const {width,height,split}=s;
    if(!Number.isInteger(value))return null;
    const w=k==='width'?clamp(value,3,13):width;
    const h=k==='height'?clamp(value,1,6):height;
    const x=clamp(k==='split'?value:split,1,w-1);
    if(w===width&&h===height&&x===split)return null;
    return {width:w,height:h,split:x,was:w===width&&h===height?split:null};
  }
  const fields=s=>keys.filter(k=>s.terms.some(t=>t[k]));
  const result=s=>s.add?P.combine(...s.terms):P.multiply(...s.terms);
  // Both source cards and the separately draggable groups of repeated factors
  // use the same recognition rule. A sign always travels with its coefficient.
  function pair(s,from,to){
    if(!from||!to||from===to)return null;
    const [a,k]=from.split(':'),[b,l]=to.split(':');
    if(a===b)return 'side';
    if(k!==l)return 'mismatch';
    if(s.counts)return canJoin(s)?s.joined?null:'join':s.add?'addition':'bases';
    if(k==='0'&&s.add&&!result(s))return 'unlike';
    const unpaired=fields(s).filter(id=>!s.paired.includes(id));
    if(k==='0')return unpaired.length?'all':null;
    return unpaired.includes(k)?k:null;
  }
  const movable=kind=>kind==='all'||kind==='join'||keys.includes(kind);
  const label=text=>'aria-label="'+escape(text)+'"';
  const part=html=>'<span class="math pf-piece">'+html+'</span>';
  const button=(id,html,on=null,attrs='')=>'<button type="button" data-action="'+id+'" '+
    (on===null?'':'aria-pressed="'+on+'" ')+attrs+'>'+html+'</button>';
  const object=(s,id,html,extra='')=>button('object:'+id,html,s.pick===id,
    'class="math term-card" data-object="'+id+'" data-receiver="'+id+'" '+extra);
  const select=(name,choices,value,title)=>'<label>'+title+'<select data-pf="'+name+'">'+choices.map(k=>
    '<option value="'+k+'"'+(value===k?' selected':'')+'>'+(typeof k==='string'?k:number(k))+'</option>').join('')+'</select></label>';
  const act=id=>'[data-action="'+id+'"]';
  const base=a=>typeof a==='string'?v(a):a;
  const raised=(a,n)=>n===1?base(a):power(base(a),n);
  const signed=(n,html=number(n))=>n<0?'('+html+')':html;
  const op=s=>s.add?'+':'×';
  function given(s,T){
    const cards=[0,1].map(i=>object(s,i?'top:0':'left:0',s.counts?raised(s.bases[i],s.counts[i]):
      signed(s.terms[i].n,display(s.terms[i]))));
    return '<div class="pf-origin">'+cards[0]+button('operation',op(s),null,'class="math pf-op" '+
      label(s.add?T('改用乘法','Change to multiplication'):T('改用加法','Change to addition')))+cards[1]+'</div>';
  }
  function error(s,T){
    if(!s.error)return '';
    const words={
      side:T('兩個部分都來自同一項。再找另一項。','Both parts come from the same term. Choose across the two terms.'),
      mismatch:T('先分開數字與字母，再按同一字母配對。','Pair the numbers separately, then match copies of the same letter.'),
      bases:T('底數寫法不同，不能直接套用同底相乘的規律。','The bases are written differently. We cannot apply the same-base rule directly.'),
      addition:T('加號分開兩組，不能接成一串相乘的因子。','The plus sign separates two groups. You cannot join them as a product.'),
      unlike:T('字母的個數不同，不能合併成一項。','The variable parts differ. These terms cannot be collected.')
    };
    const unequal=s.error==='bases'&&s.bases.every(Number.isInteger)&&s.bases[0]!==s.bases[1];
    return '<div class="pf-note wrong" role="status">'+(unequal?part(base(s.bases[0])+' ≠ '+base(s.bases[1]))+' ':'')+words[s.error]+'</div>';
  }
  function tokens(a,n,side){
    return range(1,n).map(i=>'<span class="pf-dot pf-'+side+'">'+base(a)+'</span>').join('');
  }
  function chain(s,T){
    const {total,min,max}=cuts(s);
    const [m,n]=s.counts;
    const long=s.sample===5;
    if(long&&!s.joined)return '<div class="pf-long math">'+tokens(s.bases[0],1,0)+op(s)+range(0,Math.ceil(n/5)-1).map(i=>'<span>'+tokens(s.bases[1],Math.min(5,n-5*i),1)+'</span>').join('')+'</div>';
    if(long&&s.joined){
      const rows=range(0,Math.ceil(total/5)-1).map(i=>
        '<span>'+range(0,Math.min(4,total-5*i-1)).map(j=>{
          const side=5*i+j<m?0:1;
          return tokens(s.bases[side],1,side);
        }).join('')+'</span>');
      return '<div class="pf-long math">'+rows.join('')+'</div>';
    }
    const divide=s.joined&&canJoin(s)&&min<max;
    const strip=divide?'<input data-pf-cut type="range" min="'+min+'" max="'+max+'" value="'+m+'" '+
      label(T('移動分界，總數不變','Move the divider, keeping the total'))+
      ' style="left:calc('+100*min/total+'% - 22px);width:calc('+100*(max-min)/total+'% + 44px)">':'';
    return '<div class="pf-band" style="--pf-units:'+total+'"><div class="math pf-band-content">'+
      (s.joined?tokens(s.bases[0],m,0)+tokens(s.bases[1],n,1):[0,1].map(i=>{
        const html=s.view.open[i]?tokens(s.bases[i],s.counts[i],i):raised(s.bases[i],s.counts[i]);
        return '<span class="pf-string pf-'+i+'">'+html+'</span>';
      }).join('<span>'+op(s)+'</span>'))+'</div>'+strip+'</div>';
  }
  function proof(s,T){
    if(!s.view.stage)return '';
    const {total}=cuts(s),[m,n]=s.counts;
    if(!canJoin(s))return s.error?'':error({error:s.add?'addition':'bases',bases:s.bases},T);
    const law=s.view.stage===3?'<div>'+T('m、n 為正整數','For positive integers m and n')+' '+
      part(power(v('a'),v('m'))+' × '+power(v('a'),v('n'))+' = '+power(v('a'),v('m')+' + '+v('n')))+'</div>':'';
    return '<div class="evidence63 pf-proof" aria-live="polite"><div>'+
      T('因子個數','Factor count')+' '+part(m+' + '+n+' = '+total)+'</div>'+
      (s.view.stage>=2?'<div>'+part(raised(s.bases[0],m)+' × '+raised(s.bases[0],n)+' = '+raised(s.bases[0],total))+'</div>':'')+law+'</div>';
  }
  function powersBody(s,T){
    const long=s.sample===5,open=s.joined||s.view.open.some(Boolean);
    const question=long?T('第一個 3 有沒有計在內？','Did you count the first 3?'):
      s.add?T('只改為加號，還能接成一串嗎？','Can you still join the groups with a plus sign?'):
      s.bases[0]!==s.bases[1]?T('兩串可以合寫成同一個底數的冪嗎？','Can you write both groups as one power with the same base?'):
      T('把兩個冪拆開，同一個底數出現了多少次？','How many copies of the base do you have altogether?');
    const editor=[0,1].map(i=>'<div class="pf-edit-row">'+(long?'':select('base:'+i,bases,s.bases[i],i?T('右底數','Right base'):T('左底數','Left base')))+
      (long&&!i?'':select('index:'+i,long?[23,24]:range(1,6),s.counts[i],long?T('右指數','Right index'):T('指數','Index')))+'</div>').join('');
    const steps=[T('數因子','Count factors'),T('合寫成冪','Write as one power'),T('揭示規律','Show rule'),T('隱藏推理','Hide reasoning')];
    return '<h2>'+question+'</h2><div class="pf-model">'+given(s,T)+
      (open?chain(s,T):'')+'</div>'+error(s,T)+proof(s,T)+
      '<div class="tools63 pf-steps">'+button('open',open?T('收起因子','Close groups'):T('拆開兩個冪','Open both powers'),open)+
      (!s.joined?button('join',T('接合','Join')):'')+
      (canJoin(s)?button('reveal',steps[s.view.stage],s.view.stage>0):'')+
      (s.view.stage>0&&s.view.stage<3?button('hide',T('隱藏','Hide')):'')+'</div>'+
      '<div class="pf-edit">'+editor+'</div><div class="lab-caption">'+
      (s.joined&&cuts(s).min<cuts(s).max?T('每格一個因子。拖動分界，試試另一種分法。','One factor per tile. Slide the divider to regroup.'):
        T('點一個冪拆開，或把兩個拖在一起。點運算符號可作對照。','Tap a power to open it, or drag the powers together. Tap the operation to compare.'))+'</div>';
  }
  function rowEvidence(s,k,T){
    const [x,y]=s.terms.map(t=>t[k]),name=k==='n'?T('係數','Coefficient'):v(k);
    const row=k==='n'?part(signed(x)+' × '+signed(y)+' = '+number(x*y)):
      '<span class="math pf-copies">'+tokens(k,x,0)+tokens(k,y,1)+'</span>'+
      part((x&&y?power(v(k),x+' + '+y)+' = ':'')+raised(k,x+y));
    return '<div class="pf-contribution"><span class="math">'+name+'</span>'+(s.view.hidden?'✓':row)+'</div>';
  }
  function parts(s,T){
    if(s.add)return '';
    const done=s.paired.filter(k=>fields(s).includes(k));
    const matches=done.map(k=>rowEvidence(s,k,T)).join('');
    if(!s.view.open)return '';
    if(done.length===fields(s).length)return matches;
    const row=(t,i)=>'<div class="pf-chips">'+fields(s).filter(k=>!done.includes(k)).map(k=>!t[k]?
      button('alone:'+k,T('配對','Match'),null,label(T('只有一邊有 '+k,'Only one side contains '+k))):
      object(s,(i?'top:':'left:')+k,k==='n'?number(t.n):raised(k,t[k]))).join('')+'</div>';
    return '<div class="pf-columns">'+row(s.terms[0],0)+part('×')+row(s.terms[1],1)+'</div>'+matches;
  }
  function productBody(s,T){
    const available=fields(s);
    const complete=available.every(k=>s.paired.includes(k));
    const question=s.add?T('變成加法，哪些部分可以合併？','After changing to addition, what can be collected?'):
      T('係數怎樣算？每種字母各有多少個因子？','What happens to the coefficients? Count the factors of each letter.');
    const [a,b]=s.terms;
    const sum=s.add?part(signed(a.n)+' + '+signed(b.n)+' = '+number(a.n+b.n)):'';
    const proof=complete&&!s.view.hidden?'<div class="evidence63 pf-proof" aria-live="polite">'+sum+
      '<div class="pf-answer">'+part(signed(a.n,display(a))+' '+op(s)+' '+signed(b.n,display(b)))+
      part(' = '+(result(s).n?display(result(s)):'0'))+'</div></div>':'';
    const edit=s.view.edit?'<div class="pf-edit">'+s.terms.map((t,i)=>'<div class="pf-edit-row">'+part(display(t))+
      keys.map(k=>select('term:'+i+':'+k,k==='n'?range(-9,9).filter(n=>n!==0):range(0,6),t[k],k==='n'?T('係數','Coefficient'):
        part(v(k))+' '+T('個數','count'))).join('')+
      (t.y&&t.x<6?button('replace:'+i,part(v('y')+' → '+v('x')),null,label(T('把一個 y 換成 x','Replace one y with x'))):'')+
      '</div>').join('')+'</div>':'';
    return '<h2>'+question+'</h2><div class="pf-model">'+given(s,T)+parts(s,T)+'</div>'+error(s,T)+proof+
      '<div class="tools63 pf-steps">'+(!s.add?button('open',s.view.open?T('收起分組','Close groups'):T('拆開配對','Separate factors'),s.view.open):'')+
      (!complete?button('fill',s.add?T('合併','Collect'):T('整項相乘','Multiply terms')):'')+
      (s.paired.length?button('hide',s.view.hidden?T('顯示結果','Show result'):T('隱藏結果','Hide result'),!s.view.hidden):'')+
      button('editor',T('改變因子','Edit factors'),s.view.edit)+'</div>'+edit+
      '<div class="lab-caption">'+T('拖動或點選兩項。點運算符號可比較加法和乘法。','Drag or tap two terms. Tap the operation to compare addition and multiplication.')+'</div>';
  }
  function renderProduct({root,scene,s,T,save,refresh,connect}){
    const indexMode=!!s.counts;
    const cases=[T('兩種字母','Two variables'),T('兩個平方項','Two squared terms'),T('兩個負因子','Two negative factors'),
      T('數字底數','Number bases'),T('字母底數','Letter bases'),T('較大指數','Larger index')];
    const panel='<div class="tools63 pf-modes">'+button('case:0',T('單項式','Monomials'),!indexMode)+
      button('case:3',T('同底指數','Powers'),indexMode)+'<select data-pf="example" '+label(T('對照示例','Compare examples'))+'>'+
      cases.map((name,i)=>'<option value="'+i+'"'+(s.sample===i?' selected':'')+'>'+name+'</option>').join('')+'</select></div>';
    root.innerHTML='<div class="pf-lab">'+panel+(indexMode?powersBody(s,T):productBody(s,T))+'</div>';
    const clear=()=>{s.error=null;s.pick=null;};
    function changeCase(i){
      if(i===s.sample)return;
      save('scene');
      for(const key of Object.keys(s))delete s[key];
      Object.assign(s,initial(scene,i));
      refresh('[data-pf=example]');
    }
    function drop(a,b){
      const kind=pair(s,a,b);
      if(!kind)return;
      if(movable(kind)){
        save();
        if(kind==='join')s.joined=true;
        else if(kind==='all'){s.paired=fields(s);if(!s.add)s.view.open=true;}
        else s.paired.push(kind);
        clear();
      }else {clear();s.error=kind;}
      refresh(act('object:left:0'));
    }
    connect({target:(a,b)=>movable(pair(s,a,b)),drop});
    function resetPair(){
      if(indexMode)s.joined=false;
      else s.paired=[];
      clear();
    }
    root.onclick=e=>{
      const id=e.target.closest('[data-action]')?.dataset.action;
      if(!id)return;
      const [cmd,key,k]=id.split(':'),i=Number(key);
      if(cmd==='case')return changeCase(i);
      if(cmd==='object'){
        const name=key+':'+k;
        if(s.pick&&s.pick!==name)return drop(s.pick,name);
        s.pick=s.pick===name?null:name;s.error=null;
        if(indexMode)s.view.open[key==='left'?0:1]=true;
      }else if(cmd==='operation'){
        save();if(indexMode&&s.joined)s.view.open=[true,true];s.add=!s.add;resetPair();
      }else if(cmd==='open'){
        clear();
        if(indexMode){
          if(s.joined){save();s.joined=false;s.view.open=[false,false];}
          else s.view.open=Array(2).fill(!s.view.open.some(Boolean));
        }else s.view.open=!s.view.open;
      }else if(cmd==='join'||cmd==='fill')return drop('left:0','top:0');
      else if(cmd==='alone')return drop('left:'+key,'top:'+key);
      else if(cmd==='replace'){
        save();s.terms[i].x++;s.terms[i].y--;clear();
        s.paired=s.paired.filter(k=>fields(s).includes(k));
        if(s.add&&!result(s))s.paired=[];
      }else if(cmd==='reveal')s.view.stage=(s.view.stage+1)%4;
      else if(cmd==='editor')s.view.edit=!s.view.edit;
      else if(cmd==='hide'){
        if(indexMode)s.view.stage=0;
        else s.view.hidden=!s.view.hidden;
      }else return;
      refresh(act(id));
    };
    const cut=root.querySelector('[data-pf-cut]');
    if(cut){
      const limits=cuts(s);
      const preview=m=>{
        const current={...s,counts:[m,limits.total-m]};
        root.querySelector('.pf-origin').outerHTML=given(current,T);
        root.querySelector('.pf-band-content').innerHTML=tokens(s.bases[0],m,0)+tokens(s.bases[1],limits.total-m,1);
        root.querySelector('[data-pf="index:0"]').value=m;
        root.querySelector('[data-pf="index:1"]').value=limits.total-m;
        if(s.view.stage)root.querySelector('.pf-proof').outerHTML=proof(current,T);
      };
      cut.oninput=()=>preview(+cut.value);
      cut.onpointercancel=()=>{cut.value=s.counts[0];preview(+cut.value);};
    }
    root.onchange=e=>{
      const el=e.target,n=+el.value;
      if(el===cut){
        if(n===s.counts[0])return;
        const {total}=cuts(s);
        save();s.counts=[n,total-n];clear();return refresh('[data-pf-cut]');
      }
      if(!el.dataset.pf)return;
      const [cmd,id,k]=el.dataset.pf.split(':'),i=Number(id);
      if(cmd==='example')return changeCase(n);
      save();clear();
      if(cmd==='base'){
        s.bases[i]=n||el.value;
        if(!canJoin(s)){s.joined=false;s.view.open=[true,true];s.error=s.add?'addition':'bases';}
      }
      if(cmd==='index')s.counts[i]=n;
      if(cmd==='term'){
        s.terms[i][k]=n;
        s.paired=s.paired.filter(k=>fields(s).includes(k));
        if(s.add&&!result(s))s.paired=[];
      }
      refresh('[data-pf="'+el.dataset.pf+'"]');
    };
    root.onkeydown=e=>{
      if(e.key!=='Escape')return;
      if(e.target===cut||s.pick||s.error){
        e.preventDefault();e.stopPropagation();clear();refresh(act('object:left:0'));
      }
    };
  }

  // P63c. All positions, including the part that changes hands, use the
  // same 30 SVG units per square side. No rescaling after a cut.
  function rectangle(s){
    const {width:w,height:h,split:x,apart}=s;
    const y=w-x,gap=apart?30:0;
    const l=88+(13-w)*15-gap/2,t=57+(6-h)*15,r=l+w*30+gap,b=t+h*30,m=l+x*30;
    return {l,t,m,b,r,x,y,gap};
  }
  function figure(s,T){
    const {l,t,m,b,r,x,y,gap}=rectangle(s);
    const w=s.width,h=s.height,measured=s.view.stage>0;
    const text=(x,y,literal)=>'<text x="'+x+'" y="'+y+'" class="math-label" font-size="23" text-anchor="middle">'+literal+'</text>';
    const variable=a=>'<tspan class="math-variable">'+a+'</tspan>';
    const part=(a,c,fill)=>'<rect x="'+a+'" width="'+(c-a)+'" y="'+t+'" height="'+(b-t)+'" fill="'+fill+'" stroke="#214659" stroke-width="2"/>'+
      '<rect x="'+a+'" width="'+(c-a)+'" y="'+t+'" height="'+(b-t)+'" fill="url(#pf-square)"/>';
    const tick=(a,c,name,n)=>{
      const mid=(a+c)/2,tag=n<3?mid+(name==='x'?-22:22):mid;
      return text(tag,t-23,variable(name)+' = '+n)+
        '<path d="M'+tag+' '+(t-17)+' L'+mid+' '+(t-3)+'" stroke="#516780" stroke-width="1.5"/>'+
        (measured?text(mid,(t+b)/2+8,n*h):'');
    };
    const lo=s.was===null?null:l+Math.min(x,s.was)*30;
    const transfer=measured&&!s.apart&&lo!=null?'<rect x="'+lo+'" y="'+t+'" width="'+Math.abs(x-s.was)*30+
      '" height="'+(b-t)+'" fill="url(#pf-transfer)" stroke="#78430c" stroke-dasharray="4 4" stroke-width="2"/>':'';
    return '<defs><pattern id="pf-square" width="30" height="30" patternUnits="userSpaceOnUse" x="'+l+'" y="'+t+
      '"><path d="M30 0H0V30" fill="none" stroke="#2c4d64" opacity=".33" stroke-width="1.6"/></pattern>'+
      '<pattern id="pf-transfer" patternUnits="userSpaceOnUse" width="8" height="8"><path d="M0 8L8 0" stroke="#a7611d" opacity=".7" stroke-width="2"/></pattern></defs>'+
      part(l,m,'#afe3da')+part(m+gap,r,'#c5ddf2')+transfer+tick(l,m,'x',x)+tick(m+gap,r,'y',y)+
      text(l-36,(t+b)/2+8,variable('k')+' = '+h)+
      (gap?'<path d="M'+m+' '+t+'h'+gap+'v'+(b-t)+'h-'+gap+'" fill="none" stroke="#73859c" stroke-dasharray="4 3"/>':'')+
      '<path d="M'+m+' '+t+'V'+(b+14)+'" stroke="#08665f" stroke-width="4"/>'+
      '<rect x="'+(m-22)+'" y="'+(b+8)+'" width="44" height="28" rx="12" fill="#08665f"/>'+
      '<path d="M'+(m-14)+' '+(b+22)+'h28m-6 -6l6 6 -6 6m-16 0l-6 -6 6 -6" fill="none" stroke="white" stroke-width="2"/>'+
      '<rect data-divider tabindex="0" role="slider" '+label(T('分割位置','Divider'))+
      ' aria-valuemin="1" aria-valuemax="'+(w-1)+'" aria-valuenow="'+x+'" x="'+(m-22)+'" y="'+t+
      '" width="44" height="'+(b-t+39)+'" fill="transparent"/>';
  }
  function measure(s){
    const {width:w,height:k,split:x,right}=s,y=w-x;
    const lengths='('+x+' + '+y+')';
    return (right?lengths+' × '+k:k+' × '+lengths)+' = '+k*x+' + '+k*y+' = '+k*w;
  }
  function law(right){
    const x=v('x'),y=v('y'),k=v('k'),sum='('+x+' + '+y+')';
    return right?sum+k+' = '+x+k+' + '+y+k:k+sum+' = '+k+x+' + '+k+y;
  }
  function renderArea({root,s,T,save,refresh}){
    const title=k=>({width:T('闊','Width'),height:T('高','Height'),split:T('分割位置','Divider')})[k];
    const steps=[T('揭示兩部分的面積','Show areas'),T('揭示分配律','Show distribution'),T('隱藏面積關係','Hide relationship')];
    const slider=(k,lo,hi)=>'<label>'+title(k)+'<input data-area="'+k+'" type="range" min="'+lo+'" max="'+hi+
      '" value="'+s[k]+'"><span data-read="'+k+'">'+s[k]+'</span></label>';
    root.innerHTML='<div class="pf-area"><h2>'+T('分界移動時，兩邊的面積怎樣變？整塊呢？','Move the divider. How do the parts and the whole change?')+'</h2>'+
      '<div class="pf-area-grid"><div class="pf-model" data-area-svg><svg class="pf-figure" viewBox="0 0 520 284" role="group" '+
      label(T('分割長方形','Partition the rectangle'))+'></svg></div>'+
      '<div class="pf-dimensions">'+slider('width',3,13)+slider('height',1,6)+slider('split',1,s.width-1)+
      '<div class="tools63">'+button('apart',s.apart?T('拼回','Rejoin'):T('拉開兩塊','Separate'),s.apart)+
      button('right',part(s.right?v('k')+'('+v('x')+' + '+v('y')+')':'('+v('x')+' + '+v('y')+')'+v('k')),null,
        label(T('交換因子次序','Swap factors')))+button('area-reveal',steps[s.view.stage],s.view.stage>0)+'</div></div></div>'+
      '<div class="pf-proof evidence63" '+(s.view.stage?'':'hidden')+' aria-live="polite">'+
      '<span class="math" data-area-result></span><span data-transferred></span>'+
      (s.view.stage===2?part(law(s.right)):'')+'</div>'+
      '<div class="lab-caption">'+T('拖動分界，或調整外框。長度必須為正，負因子請用分配律。','Drag the divider or resize the rectangle. Lengths must be positive. Use Distribute for negative factors.')+'</div></div>';
    const svg=root.querySelector('svg.pf-figure');
    let drag=null;
    function paint(model){
      svg.innerHTML=figure(model,T);
      for(const k of ['width','height','split']){
        const control=root.querySelector('[data-area="'+k+'"]');
        if(k==='split')control.max=model.width-1;
        control.value=model[k];root.querySelector('[data-read="'+k+'"]').textContent=model[k];
      }
      root.querySelector('[data-area-result]').textContent=s.view.stage?measure(model):'';
      const moved=model.split-model.was;
      root.querySelector('[data-transferred]').textContent=!s.view.stage||model.apart||model.was==null?'':(
        (moved>0?T('由右移至左','Right to left'):T('由左移至右','Left to right'))+
        '　'+Math.abs(moved)+' × '+model.height+' = '+Math.abs(moved)*model.height);
    }
    function commit(next,focus){
      if(!next){paint(s);return;}
      save();Object.assign(s,next);refresh(focus);
    }
    function cancel(){
      drag=null;paint(s);
    }
    paint(s);
    root.onclick=e=>{
      const k=e.target.closest('[data-action]')?.dataset.action;
      if(k==='area-reveal')s.view.stage=(s.view.stage+1)%3;
      else if(k==='apart'||k==='right'){save();s[k]=!s[k];}
      else return;
      refresh(act(k));
    };
    root.oninput=e=>{
      const {area:k}=e.target.dataset;
      if(k)paint({...s,...dimensions(s,k,+e.target.value)});
    };
    root.onchange=e=>{
      const {area:k}=e.target.dataset;
      if(k)commit(dimensions(s,k,+e.target.value),'[data-area="'+k+'"]');
    };
    function point(e){
      const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;
      return p.matrixTransform(svg.getScreenCTM().inverse()).x;
    }
    svg.onpointerdown=e=>{
      if(!e.isPrimary||e.button!==0||drag)return;
      const x=point(e),{m}=rectangle(s);
      const cut=e.target.hasAttribute('data-divider')||Math.abs(x-m)<18;
      drag={id:e.pointerId,x,cut,side:x>m?1:-1};
      svg.setPointerCapture(e.pointerId);
      e.preventDefault();
    };
    function proposed(e){
      const delta=point(e)-drag.x;
      if(drag.cut)return dimensions(s,'split',s.split+Math.round(delta/30));
      const apart=drag.side*delta>15?true:drag.side*delta< -15?false:s.apart;
      return s.apart===apart?null:{apart};
    }
    svg.onpointermove=e=>{if(drag?.id===e.pointerId)paint({...s,...proposed(e)});};
    svg.onpointerup=e=>{
      if(drag?.id!==e.pointerId)return;
      const next=proposed(e);drag=null;commit(next,'[data-divider]');
    };
    root.onpointercancel=cancel;
    svg.onlostpointercapture=e=>{if(drag?.id===e.pointerId)cancel();};
    function stopDrag(e){
      if(e.key==='Escape'&&drag){e.preventDefault();e.stopPropagation();cancel();}
    }
    document.addEventListener('keydown',stopDrag,true);
    root.onkeydown=e=>{
      if(!e.target.hasAttribute('data-divider'))return;
      const x={ArrowLeft:s.split-1,ArrowRight:s.split+1,Home:1,End:s.width-1}[e.key];
      if(x!=null){
        e.preventDefault();
        const change=dimensions(s,'split',x);
        if(change)commit(change,'[data-divider]');
      }
    };
    return ()=>document.removeEventListener('keydown',stopDrag,true);
  }
  const render=ctx=>ctx.scene==='area'?renderArea(ctx):renderProduct(ctx);
  const api={initial,render,dimensions,rectangle,measure,law,pair,result,cuts,canJoin};
  host.ProductFactors=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
