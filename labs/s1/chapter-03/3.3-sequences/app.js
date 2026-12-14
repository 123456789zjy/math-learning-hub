(() => {
  'use strict';
  const {lesson,T}=S1FoundationUI, R=MathRenderer, M=SequencePattern, N=SchoolNumbers;
  const host=document.createElement('section');
  host.className='lab-panel lab-workspace foundation-model sq-lab';
  lesson.append(host);
  const initial=()=>({
    scene:'figure',position:4,kind:'triangle',a:2,b:3,added:[],
    x:6,y:0,turned:false,
    pattern:'open',rule:null,attempt:null,inc:2,mul:2,
    formula:'linear',p:3,q:2,index:1,other:2,operation:''
  });
  let s=initial(),level=0,adjacent=false,past=[],future=[],drag=null,pick=null,problem=null,editing=null;
  const clamp=(a,x,b)=>Math.min(b,Math.max(a,x));
  const pressed=y=>'aria-pressed="'+!!y+'"';
  const button=(id,label,extra='')=>'<button type="button" data-model="'+id+'" '+extra+'>'+label+'</button>';
  const math=v=>'<span class="math">'+v+'</span>';
  const fmt=x=>R.number(...x.map(Number));
  const num=x=>x%1?R.number(2*x,2):R.number(x);
  const signed=x=>x<0?'− '+(-x):'+ '+x;
  const n=R.variable('n'), term=k=>R.variable('a')+'<sub>'+k+'</sub>';
  const ordinal=k=>T('第 '+k+' 項','Term '+k);
  const menu=(k,label,options)=>'<label class="sq-menu">'+label+'<select data-parameter="'+k+'">'+
    options.map(([v,txt])=>'<option value="'+v+'" '+(s[k]===v?'selected':'')+'>'+txt+'</option>').join('')+'</select></label>';
  const control=(k,label,lo,hi)=>'<label>'+label+'<input data-parameter="'+k+'" type="number" step="1" min="'+lo+'" max="'+hi+'" value="'+s[k]+'"></label>';
  const box=html=>'<div class="sq-row">'+html+'</div>';
  const evidence=html=>'<div class="sq-evidence" aria-live="polite">'+html+'</div>';
  const tabs=(id,label,on)=>button(id,label,pressed(on));
  const kinds=()=>[
    ['triangle',T('三角形數','Triangular numbers')],['square',T('正方形數','Square numbers')],
    ['odd',T('奇數','Odd numbers')],['even',T('偶數','Even numbers')],['linear',T('固定增量','Constant steps')]
  ];
  function explain(first,second=T('揭示通項','Show general term')){
    return box((level<2?button('reveal',level?second:first,'class="primary" id="reveal"'):'')+
      (level?button('conceal',T('收起推論','Hide reasoning')):''));
  }
  function expression(kind,pos,a,b){
    const variable=pos===n, times=variable?'':' × ';
    if(kind==='fraction')return R.fraction(pos,pos+' + 1');
    if(kind==='triangle')return R.fraction(pos+times+'('+pos+' + 1)',2);
    if(kind==='square')return R.power(pos,2);
    if(kind==='even'||kind==='odd')return '2'+times+pos+(kind==='odd'?' − 1':'');
    if(!a)return num(b);
    return (Math.abs(a)===1?(a<0?'−':''):num(a)+times)+pos+(b?' '+signed(b):'');
  }
  function formula(kind,k,a,b){
    return '<div id="rule">'+math(term(n)+' = '+expression(kind,n,a,b))+
      '<div>'+T('項值','Term value')+'　'+math(term(k)+' = '+expression(kind,k,a,b)+' = '+fmt(M.term(kind,k,a,b)))+'</div></div>';
  }
  function formLabel(k){
    const few=T('減一項','Previous term'),more=T('加一項','Next term');
    return box(button('less','−','aria-label="'+few+'" '+(k===1?'disabled':''))+
      '<strong>'+ordinal(k)+'</strong>'+button('more','+','aria-label="'+more+'" '+(k===9?'disabled':''))+
      '<input type="range" data-parameter="position" aria-label="'+T('項次','Position')+'" min="1" max="9" value="'+k+'">');
  }
  function figure(){
    const {kind,position:k,a,b}=s;
    const rows=M.rows(kind,k,a,b),prev=M.rows(kind,k-1,a,b);
    const growing=s.scene==='build', doubled=s.scene==='copy',focus=k+Number(growing);
    const pair=adjacent&&k>1,cols=Math.max(...rows),width=kind==='odd'?2:cols;
    const panel=(counts,prior)=>'<div class="sq-pattern">'+
      (pair?'<small>'+ordinal(prior?k-1:k)+'</small>':'')+
      counts.map((w,r)=>'<div>'+Array.from({length:w},(_,c)=>{
        const fresh=!prior&&level&&k>1&&c>=(prev[r]||0);
        const missing=!prior&&level&&kind==='odd'&&r===0&&c===0;
        return '<i class="sq-dot'+(fresh?' fresh':'')+(level&&kind==='linear'&&r===0&&c>=a?' offset':'')+'"></i>'+
          (missing?'<i class="sq-dot missing" aria-hidden="true"></i>':'');
      }).join('')+'</div>').join('')+'</div>';
    const main='<div id="dots" style="--rows:'+k+';--cols:'+(pair?width*2+2:width)+'">'+
      (pair?panel(prev,true):'')+panel(rows,false)+'</div>';
    const delta=growing?M.board(s).need:rows.reduce((u,v)=>u+v,0)-prev.reduce((u,v)=>u+v,0);
    const prompt=doubled?T('兩份能拼成幾行幾列？','How many rows and columns can two copies make?'):
      growing?T('點數夠了，形狀也對嗎？','Enough dots. Does the shape fit?'):
      T('保留這些點，要在哪裏加點？','Where would you add dots to make the next figure?');
    const detail=kind==='square'&&focus>1?math((focus-1)+' + '+focus+' = '+delta):
      kind==='linear'?T('首項','First term')+' '+(a+b)+'　'+T('每次加','Step')+' '+a:
      kind==='odd'?T('與偶數圖相差一個點。','One dot short of the even pattern.'):'';
    const evidenceText=doubled?
      (M.pair(k,s.x,s.y,s.turned).complete?T('兩份合計','Both copies'):T('拼合後應有','Target rectangle'))+
        '　'+math(k+' × '+(k+1)+' = '+k*(k+1))+'<br>'+T('原圖佔一半。','The original is half.'):
      (focus===1?T('首項','First term'):ordinal(focus-1)+' → '+ordinal(focus)+'<br>'+
        (growing?T('目標新增','To add'):T('新增','New dots'))+'　'+delta)+'<br>'+detail;
    const selector=menu('kind',T('圖形','Pattern'),kinds())+formLabel(k)+
      (kind==='linear'?box(control('a',T('每行','Per row'),1,5)+control('b',T('首行額外','Extra in row 1'),0,7)):'');
    const extra=kind==='linear'&&level===2?'<div>'+math(term(focus)+' = '+(a+b)+' + '+a+' × ('+focus+' − 1)')+'</div>':'';
    const title=(growing||!doubled&&pair)?(growing?ordinal(k)+' → '+ordinal(k+1):T('相鄰兩項','Adjacent terms')):ordinal(k);
    return [title, growing?growth():doubled?copy():main,
      '<h2>'+prompt+'</h2>'+selector+
      box((s.scene==='figure'&&k>1?tabs('adjacent',T('對照上一項','Compare previous'),pair):'')+
        (s.scene!=='figure'?button('figure',T('原圖','Original')):'')+
        (!growing?button('build',T('砌下一項','Build next')):'')+
        (kind==='triangle'&&!doubled?button('copy',T('複製一份','Make a copy')):''))+
      explain(doubled?T('看兩份合計','Count both'):T('顯示新增','Show additions'))+
      (level?evidence(evidenceText+(level===2?formula(kind,focus,a,b)+extra:'')):'')];
  }

  function growth(){
    const g=M.board(s);
    let cells='';
    for(let r=0;r<g.height;r++)for(let c=0;c<g.width;c++){
      const id=r+','+c;
      const aria=T('第 '+(r+1)+' 行第 '+(c+1)+' 列','Row '+(r+1)+', column '+(c+1));
      cells+=g.fixed.has(id)?'<span data-cell="'+id+'"><i class="sq-dot"></i></span>':
        button('growth:'+id,'<i></i>','data-cell="'+id+'" aria-label="'+aria+'" '+pressed(g.added.has(id)));
    }
    const status=g.complete?T('已砌出下一項','Next figure complete'):g.need===g.added.size?
      T('點數相同，位置仍未吻合。','Right count. Check the shape.'):g.need<g.added.size?
      T('多放了點。試移走一個。','Too many dots. Try removing one.'):'';
    const tools=s.kind==='square'||s.kind==='triangle'?box(
      button('strip:row',T('整行','Row'),'data-strip="row" '+pressed(pick==='row'))+
      (s.kind==='square'?button('strip:col',T('整列','Column'),'data-strip="col" '+pressed(pick==='col')):'')):'';
    return '<div data-demo-details="growth">'+tools+
      '<div class="sq-scroll"><div class="sq-grid" style="--cols:'+g.width+'">'+cells+'</div></div>'+
      '<output>'+T('已加 '+g.added.size+' 點','Added '+g.added.size+' dots')+(status?' · '+status:'')+'</output>'+
      (g.complete&&s.position<9?button('advance',T('接續','Continue')):'')+
      '<small>'+T('點格增減，或沿行列掃過。整行從最左格起，整列從最上格起。','Tap or sweep across cells. Drop a strip on its first cell.')+'</small></div>';
  }
  function copy(){
    const {position:k,x,y,turned}=s;
    const m=M.pair(k,x,y,turned);
    const dots=(list,style)=>list.map(([r,c])=>'<circle class="'+style+'" cx="'+(c+.5)+'" cy="'+(r+.5)+'" r=".28"/>').join('');
    const rect=m.complete?'<rect x="0" y="0" width="'+(k+1)+'" height="'+k+'" rx=".09" fill="none" stroke="currentColor" stroke-width=".05"/>':'';
    const msg=m.complete?T(k+' 行，每行 '+(k+1)+' 點',k+' rows of '+(k+1)):
      m.overlap?T('有 '+m.overlap+' 個點重疊。','Overlapping positions: '+m.overlap):
      T('拖動空心點，再試轉半圈。','Drag the hollow dots. Try a half turn.');
    return '<svg class="sq-pair" viewBox="-.5 -1.5 '+(2*k+3)+' '+(k+3)+'" aria-label="'+T('兩個三角形點陣','Two triangular arrays')+'">'+
      rect+dots(m.original,'base')+'<g data-pair tabindex="0" role="button" aria-label="'+T('方向鍵移副本，空格鍵旋轉','Move with arrows, rotate with Space')+'">'+
      '<rect x="'+x+'" y="'+y+'" width="'+k+'" height="'+k+'" fill="transparent"/>'+dots(m.clone,'duplicate')+'</g></svg>'+
      '<div class="sq-pair-message">'+msg+'</div>'+box(button('turn',T('轉半圈','Half turn'))+
        button('fit',T('自動拼合','Fit together'))+button('apart',T('分開','Separate')));
  }
  function chain(){
    const {rule,pattern,inc,mul,attempt}=s;
    const givens={
      open:[2,4],six:[2,4,6],decreasing:[10,6,2],multiply:[.5,2,8,32],
      fibonacci:[1,1,2,3,5],fragment:[1,2,3,5,8]
    }[pattern];
    const steps={add:signed(inc),times:'× '+mul,sum:T('前兩項相加','Add previous two')};
    const mismatch=rule&&M.mismatch(givens,rule,inc,mul);
    const valid=rule&&mismatch===null;
    const value=valid?M.step(givens,rule,inc,mul):null;
    const items=[...givens,attempt];
    const card=(id,label)=>button(id,label,'data-object="'+id+'" class="math sq-card"');
    const display=items.map((v,i)=>{
      const added=level&&rule&&i>=(rule==='sum'?2:1)&&i<= (mismatch??givens.length);
      const link=added?(rule==='sum'?num(givens[i-2])+' + '+num(givens[i-1]):steps[rule]):'';
      return '<div class="sq-column'+(level&&i===mismatch?' mismatch':'')+'">'+
        '<b>'+term(i+1)+'</b>'+(i===givens.length?
           button('next-term',v===null?'□':num(v),'class="math" data-receiver="next-term" aria-label="'+T('試放下一項','Try the next term')+'"'):
           '<strong>'+num(v)+'</strong>')+'<small>'+link+'</small></div>';
    }).join('');
    const choices=[...new Set([M.step(givens,'add',inc,mul),M.step(givens,'times',inc,mul),M.step(givens,'sum',inc,mul),givens.at(-1)-1])].sort((a,b)=>a-b);
    const select=menu('pattern',T('已知項','Given terms'),[
      ['open','2, 4, …'],['six','2, 4, 6, …'],['decreasing','10, 6, 2, …'],['multiply','½, 2, 8, …'],
      ['fibonacci','1, 1, 2, 3, 5, …'],['fragment','1, 2, 3, 5, 8, …']
    ]);
    const ruleDrop=button('destination',rule?steps[rule]:T('把規律拖到這裏','Drop a rule here'),'class="sq-rule-drop" data-receiver="rule"');
    const reveal=!level||!rule?'':evidence(mismatch!==null?
      T('第 '+mismatch+' 步不合規律。','Step '+mismatch+' does not match.')+' '+
      math(num(M.step(givens.slice(0,mismatch),rule,inc,mul))+' ≠ '+num(givens[mismatch])):
      T('符合所有已知項。','Fits the known terms.')+(level===2?
        '<div>'+math(term(givens.length+1)+' = '+(rule==='sum'?num(givens.at(-2))+' + '+num(givens.at(-1)):num(givens.at(-1))+' '+steps[rule])+' = '+num(value))+'</div>'+
        (attempt===null?'':attempt===value?T('試放相符。','Your term fits.'):T('試放不符，從最後一項再試。','Check your term from the last given value.')):''));
    return [T('按規律延續','Continue a pattern'),
      '<div data-demo-details="continuation">'+box(Object.keys(steps).map(k=>card('rule:'+k,steps[k])).join(''))+ruleDrop+
      '<div class="sq-chain math">'+display+'</div>'+box(choices.map(v=>card('continue:'+v,num(v))).join(''))+
      '<small>'+T('拖一張數卡至空格試放，再點一下取回。','Drag a value into the last space. Tap it to take it back.')+'</small></div>',
      '<h2>'+T('還有另一個合理的規律嗎？','Could a different rule also fit?')+'</h2>'+select+
      box(menu('inc',T('每次加減','Change'),Array.from({length:19},(_,i)=>i-9).filter(Boolean).map(v=>[v,signed(v)]))+
         menu('mul',T('每次乘','Multiply by'),[2,3,4].map(v=>[v,v])))+
      (!rule?'<p>'+T('先試一張規律卡。','Try a rule card first.')+'</p>':
       explain(T('顯示關係','Show links'),T('驗證下一項','Check next term')))+reveal];
  }
  function terms(){
    const {formula:kind,index:k,other:j,operation:op,p,q}=s;
    const given=math(term(n)+' = '+expression(kind,n,p,q));
    const rail='<div class="sq-track">'+Array.from({length:10},(_,i)=>button('mark:'+(i+1),i+1,
      'data-index="'+(i+1)+'" '+pressed(k===i+1))).join('')+'</div>';
    const numbers=box(control('index',T('項次','Position'),1,100)+button('mark:36','36')+button('mark:100','100'));
    const params=kind==='linear'?box(control('p',T('係數','Coefficient'),-9,9)+control('q',T('常數','Constant'),-12,60)):'';
    const test=i=>M.term(kind,i,p,q);
    const line=i=>math(term(i)+' = '+expression(kind,i,p,q)+(level===2?' = '+fmt(test(i)):''));
    const result=level?
      '<div class="sq-result">'+line(k)+(op?'<br>'+line(j):'')+'</div>':'';
    const selector=menu('formula',T('通項','General term'),[
      ['linear',T('一次式或常數','Linear or constant')],['fraction',T('分式','Fraction')],...kinds().slice(0,4)]);
    const compare=menu('operation',T('比較兩項','Compare two terms'),[
      ['',T('單一項','One term')],['+',T('和','Sum')],['−',T('相減','Subtract')],['×',T('積','Product')]]);
    const arithmetic=op&&!problem?'<div data-compare>'+math(term(k)+' '+op+' '+term(j)+(level===2?' = '+fmt(N.calc(op,test(k),test(j))):''))+'</div>':'';
    const hint=level&&!problem&&kind==='linear'?evidence(T('從第 1 項起走了 '+(k-1)+' 步。','From term 1, take '+(k-1)+' steps.')+
      '<br>'+math(term(k)+' = '+num(p+q)+(p?' '+signed(p)+' × '+(k-1):''))):'';
    return [T('項次與項值','Position and value'),
      '<div class="sq-result">'+given+'</div>'+rail+
      '<div class="sq-chosen">'+(problem?'':(k>10?'⋯　':'')+math(n+' = '+k))+'</div>'+result+arithmetic+hint,
      '<h2>'+T('要把哪個數代入 n？','What goes in place of n?')+'</h2>'+selector+params+numbers+
      box(compare+(op?control('other',T('另一項次','Second position'),1,100):''))+
      explain(T('顯示代入','Show substitution'),T('求項值','Show term value'))];
  }

  function showProblem(){
    const {key,value,lo,hi}=problem;
    const input=host.querySelector('[data-parameter="'+key+'"]');
    if(!input){problem=null;return;}
    if(document.activeElement!==input)input.value=value;
    input.setAttribute('aria-invalid','true');
    const msg=T('請輸入範圍內的整數','Enter an integer in range')+' '+num(lo)+' – '+hi;
    host.querySelector('.sq-paper').innerHTML='<div class="sq-warning" role="status">'+msg+'</div>';
    host.querySelector('.sq-tools .sq-evidence')?.remove();
  }
  function render(keepInput=false){
    const focus=document.activeElement?.dataset,oldScroll=host.querySelector('.sq-scroll')?.scrollLeft||0;
    const [title,work,tools]=s.scene==='chain'?chain():s.scene==='terms'?terms():figure();
    const paper='<strong class="sq-title">'+title+'</strong>'+work;
    // Keep the native number input and its caret alive. Replacing the entire
    // form between keystrokes changed 36 to 63 or dropped the first digit.
    if(keepInput){
      host.querySelector('.sq-paper').innerHTML=paper;
      host.querySelector('[data-model="undo"]').disabled=!past.length;
      host.querySelector('[data-model="redo"]').disabled=!future.length;
      const controls=host.querySelector('.sq-tools');
      controls.querySelector('.sq-evidence')?.remove();
      if(s.scene!=='terms'&&level){
        const fragment=document.createElement('template');
        fragment.innerHTML=tools;
        controls.append(fragment.content.querySelector('.sq-evidence'));
      }
      return;
    }
    editing=null;
    host.innerHTML='<div class="sq-header" data-classroom-activity="'+s.scene+'">'+
      box(tabs('figure',T('點陣','Dot patterns'),!['chain','terms'].includes(s.scene))+
        tabs('chain',T('延續規律','Continue a pattern'),s.scene==='chain')+
        tabs('terms',T('通項代入','Use a general term'),s.scene==='terms'))+
      box(button('undo',T('復原','Undo'),past.length?'':'disabled')+button('redo',T('重做','Redo'),future.length?'':'disabled')+button('reset',T('重設','Reset')))+'</div>'+
      '<div class="sq-layout"><div class="sq-paper">'+paper+'</div>'+
      '<div class="sq-tools">'+tools+'</div></div>';
    if(problem)showProblem();
    const scroller=host.querySelector('.sq-scroll');
    if(scroller)scroller.scrollLeft=oldScroll;
    if(focus)for(const key of ['model','parameter','pair']){
      if(focus[key]===undefined)continue;
      host.querySelector('[data-'+key+'="'+focus[key]+'"]')?.focus({preventScroll:true});
      break;
    }
  }
  function save(old){
    past.push(old);if(past.length>60)past.shift();future=[];
  }
  function change(diff,clear=false){
    const next={...s,...diff};
    if(JSON.stringify(next)!==JSON.stringify(s))save(s);
    if(next.scene!==s.scene||clear)level=0;
    s=next;problem=null;pick=null;render();
  }
  function history(from,to){
    if(!from.length)return;
    const old=from.pop();to.push(s);
    if(s.scene!==old.scene||s.kind!==old.kind||s.formula!==old.formula)level=0;
    s=old;problem=null;pick=null;render();
  }
  function set(k,v,continuous=false){
    if(s[k]===v&&!problem)return;
    const diff={[k]:v};
    if(['position','kind','a','b'].includes(k)){
      diff.added=[];
      if(k==='kind'&&s.scene==='copy')diff.scene='figure';
      if(k==='position'){
        diff.x=s.x===s.position+2?v+2:Math.min(v+2,s.x);
      }
    }
    if(k==='kind')adjacent=false;
    if(k==='pattern'){
      const [inc,mul]=({decreasing:[-4,2],multiply:[2,4]})[v]||[2,2];
      Object.assign(diff,{inc,mul,rule:null,attempt:null});
    }
    if(k==='inc'||k==='mul')diff.attempt=null;
    if(continuous){s={...s,...diff};problem=null;render(continuous==='typing');return;}
    change(diff,['kind','pattern','formula'].includes(k));
  }
  function moveStrip(start,end,strip){
    const g=M.board(s),span=M.stroke(g,start,end,strip);
    if(!span.length){pick=null;render();return;}
    const added=new Set(s.added);
    if(!strip&&start===end&&added.has(start))added.delete(start);
    else span.forEach(k=>added.add(k));
    change({added:[...added]});
  }
  function act(code){
    const [k,v]=code.split(':');
    if(k==='adjacent'){adjacent=!adjacent;return render();}
    if(k==='reset'){adjacent=false;s=initial();past=[];future=[];level=0;pick=problem=null;return render();}
    if(k==='undo')return history(past,future);
    if(k==='redo')return history(future,past);
    if(k==='reveal'||k==='conceal'){level=k==='reveal'?Math.min(2,level+1):0;return render();}
    if(['figure','build','terms','chain'].includes(k))return change({scene:k});
    if(k==='copy')return change({scene:'copy',x:s.position+2,y:0,turned:false});
    if(k==='turn')return change({turned:!s.turned});
    if(k==='fit')return change({x:1,y:0,turned:true});
    if(k==='apart')return change({x:s.position+2,y:0});
    if(k==='advance')return set('position',s.position+1);
    if(k==='less'||k==='more')return set('position',s.position+(k==='less'?-1:1));
    if(k==='strip'){pick=pick===v?null:v;return render();}
    if(k==='growth')return moveStrip(v,v,pick);
    if(k==='rule')return change({rule:v});
    if(k==='continue')return change({attempt:+v});
    if(k==='destination')return change({rule:null},true);
    if(k==='next-term')return change({attempt:null});
    if(k==='mark')return set('index',+v);
  }
  host.addEventListener('click',e=>{
    const id=e.target.closest('[data-model]')?.dataset.model;
    if(id)act(id);
  });
  host.addEventListener('focusout',()=>{editing=null;});
  host.addEventListener('input',e=>{
    const el=e.target,k=el.dataset.parameter;
    if(!k)return;
    if(el.type==='number'){
      if(problem&&problem.key!==k){
        const old=host.querySelector('[data-parameter="'+problem.key+'"]');
        old.value=s[problem.key];old.removeAttribute('aria-invalid');
        problem=null;
      }
      if(!el.value||!el.validity.valid){
        problem={key:k,value:el.value,lo:+el.min,hi:+el.max};
        return showProblem();
      }
      el.removeAttribute('aria-invalid');
      if(editing!==el&&s[k]!==el.valueAsNumber){save(s);editing=el;}
      return set(k,el.valueAsNumber,'typing');
    }
    set(k,['kind','formula','pattern','operation'].includes(k)?el.value:+el.value);
  });
  host.addEventListener('keydown',e=>{
    if(!e.target.hasAttribute('data-pair'))return;
    if(['Enter',' '].includes(e.key)){e.preventDefault();return act('turn');}
    const xy={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(xy){e.preventDefault();change({x:clamp(0,s.x+xy[0],s.position+2),y:clamp(-1,s.y+xy[1],1)});}
  });
  // Use the live coordinates for feedback, then commit once, even on touch.
  function locate(e){
    const d=drag,{left,top,width,height}=d.rect;
    const inside=e.clientX>=left&&e.clientX<=left+width&&e.clientY>=top&&e.clientY<=top+height;
    if(d.kind==='position'||d.kind==='index'){
      if(!inside&&d.kind==='index')return false;
      const value=d.kind==='position'?
        clamp(1,1+Math.round(8*(e.clientX-left-8)/(width-16)),9):
        Number(document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-index]')?.dataset.index);
      if(!value)return false;
      set(d.kind,value,true);
      return true;
    }
    if(d.kind==='pair'){
      const x=clamp(0,d.before.x+Math.round((e.clientX-d.x)/d.unit),s.position+2);
      const y=clamp(-1,d.before.y+Math.round((e.clientY-d.y)/d.unit),1);
      if(s.x!==x||s.y!==y){s={...s,x,y};render();}
      return inside;
    }
    if(!d.moving&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return false;
    d.moving=true;
    const cell=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-cell]');
    const id=cell?.dataset.cell;
    host.querySelectorAll('.sq-preview').forEach(el=>el.classList.remove('sq-preview'));
    const strip=d.strip;
    d.end=id;
    let span=[];
    if(id)span=M.stroke(M.board(s),d.start||id,id,strip);
    for(const v of span)host.querySelector('[data-cell="'+v+'"]').classList.add('sq-preview');
    if(strip){
      d.ghost.style.left=e.clientX+'px';d.ghost.style.top=e.clientY+'px';
    }
    const count=host.querySelector('.sq-grid + output')||host.querySelector('[data-demo-details="growth"] output');
    if(count)count.textContent=T('將新增 '+span.length+' 點','Would add '+span.length);
    return !!cell;
  }
  function clearDrag(){
    const d=drag;
    if(!d)return;
    drag=null;d.ghost?.remove();
    if(host.hasPointerCapture(d.id))host.releasePointerCapture(d.id);
  }
  function cancel(){
    if(!drag)return;
    s=drag.before;clearDrag();render();
  }
  host.addEventListener('pointerdown',e=>{
    const el=e.target.closest('button[data-cell],[data-strip],[data-pair],[data-index],[data-parameter="position"]');
    if(!el||drag||!e.isPrimary||e.button!==0)return;
    const owner=el.closest('svg,.sq-track')||el;
    const kind=el.hasAttribute('data-pair')?'pair':el.dataset.index?'index':el.dataset.parameter||'growth';
    e.preventDefault();
    host.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,kind,before:s,x:e.clientX,y:e.clientY,rect:owner.getBoundingClientRect(),
      start:el.dataset.cell,strip:el.dataset.strip,el};
    if(kind==='pair')drag.unit=owner.getScreenCTM().a;
    if(drag.strip){
      const node=document.createElement('div');
      node.className='sq-strip-ghost '+drag.strip;
      node.innerHTML='<i class="sq-dot"></i>'.repeat(s.position+1);
      document.body.append(node);drag.ghost=node;
    }
    if(kind==='index'||kind==='position')locate(e);
  });
  host.addEventListener('pointermove',e=>{if(e.pointerId===drag?.id)locate(e);});
  host.addEventListener('pointerup',e=>{
    const d=drag;
    if(d?.id!==e.pointerId)return;
    const valid=locate(e);
    clearDrag();
    if(d.kind==='growth'){
      if(!d.moving)return act(d.el.dataset.model);
      if(!valid)return render();
      return moveStrip(d.start||d.end,d.end,d.strip);
    }
    if(!valid)s=d.before;
    else if(JSON.stringify(d.before)!==JSON.stringify(s))save(d.before);
    render();
  });
  host.addEventListener('pointercancel',e=>{if(e.pointerId===drag?.id)cancel();});
  host.addEventListener('lostpointercapture',e=>{if(e.target===host&&e.pointerId===drag?.id)cancel();});
  const stopCard=AlgebraDrag.connect(host,{
    target:(from,to)=>from.startsWith('rule:')?to==='rule':to==='next-term',
    drop:(from,to)=>{if(from.startsWith('rule:')?to==='rule':to==='next-term')act(from);}
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&(drag||host.querySelector('.drag-source'))){e.preventDefault();stopCard();cancel();}
  },true);
  document.addEventListener('foundation-language',()=>{stopCard();cancel();render();});
  render();
})();
