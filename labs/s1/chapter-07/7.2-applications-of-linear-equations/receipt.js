(function(root){
  'use strict';
  const {install,x,number,evidence,drag,drop}=root.S1Stories||require('./stories.js');
  const {fraction}=root.MathRenderer||require('../../../../assets/shared/math-renderer.js');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const times=(n,v=x)=>n===1?v:n+v;
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const div=(cls,content)=>'<div class="'+cls+'">'+content+'</div>';
  const plain=html=>'<span class="math">'+html+'</span>';
  const error=message=>div('s72-error',message);
  function toggle(u,key,zh,en){
    return u.reveal(key,['揭示'+zh,'Reveal '+en],['隱藏'+zh,'Hide '+en]);
  }
  function frame(u,top,ask,model,controls,reveals,results){
    return div('r72',div('s72-top',top)+div('s72-ask',ask)+
      div('s72-grid',div('r72-main',div('s72-model',model)+div('s72-reveal',reveals)+results)+
        div('s72-knobs r72-controls',controls)));
  }
  const range=(s,u,key,zh,en,min,max,step=1)=>u.range(key,[zh,en],s[key],min,max,step);
  const select=(s,u,options)=>u.select('scene',['情境','Context'],s.scene,options);
  function choice(s,u,a='A',b='B'){
    return u.select('anchor',['設 x 為','Let x be'],s.anchor,[['a',a],['b',b]]);
  }
  function edit(s,key,value){
    if(key==='anchor')return {...s,anchor:value,pick:''};
    if(typeof s[key]==='number'&&Number.isFinite(+value))return {...s,[key]:+value,pick:''};
    return s;
  }
  const receiptOptions=[
    ['receipt',['購物收據','Receipt']],['fruit',['水果重量','Fruit']],
    ['coins',['硬幣','Coins']],['notes',['紙幣','Banknotes']]
  ];
  function receiptStart(scene='receipt'){
    const shared={scene,anchor:'a',pick:'',placed:'',tried:false,free:false,exchange:false};
    if(scene==='coins'||scene==='notes'){
      return {...shared,groups:1,...(scene==='coins'?{costA:2,costB:5,multiple:3,target:102}:
        {costA:10,costB:50,multiple:2,target:440})};
    }
    return {...shared,...(scene==='fruit'?{costA:20,costB:45,target:300,total:10,a:5}:
      {costA:4,costB:7,target:47,total:8,a:4})};
  }
  // Solve in integer cents (or grams). Keep equal prices and non-integer counts distinct.
  function receipt(s){
    const scale=s.scene==='fruit'?1:100;
    const p=s.costA*scale,q=s.costB*scale;
    const totalFor=a=>(p*a+q*(s.total-a))/scale;
    const trial=totalFor(s.a), target=s.free?trial:s.target;
    const d=p-q,n=target*scale-q*s.total, a=d?n/d:null;
    const status=!d?(n?'none':'many'):n%d?'fraction':a<1||a>=s.total?'outside':'ok';
    return {a,b:d?s.total-a:null,target,trial,n,d,status,totalFor};
  }
  function receiptAct(s,key,value){
    if(key==='scene')return receiptStart(value);
    if(key==='lock')return {...s,free:false,tried:false,a:Math.floor(s.total/2),target:receipt(s).trial,pick:''};
    if(key==='free'){
      return {...s,free:true,tried:true,a:s.tried?s.a:Math.floor((s.total-1)/2),pick:''};
    }
    if(key==='exchange')return {...s,exchange:!s.exchange};
    if(key==='total')return {...s,total:+value,a:Math.min(s.a,+value),pick:''};
    if(key==='a')return {...s,a:clamp(+value,0,s.total),tried:true};
    if(key==='place'){
      if(s.pick==='bundle'&&value==='tray')return {...s,groups:Math.min(30,s.groups+1),pick:''};
      if(s.pick==='ratio'&&['count','value'].includes(value))return {...s,placed:value,pick:''};
      return s;
    }
    return edit(s,key,value);
  }
  function tray(s,u){
    const pitch=480/s.total,marker=54+pitch*(s.tried?s.a:Math.floor(s.total/2));
    const chips=repeat(s.total,i=>{
      const label=i<s.a?'A':'B';
      const left=54+pitch*i;
      return '<rect x="'+(left+2)+'" y="9" width="'+(pitch-4)+'" height="44" rx="6" fill="'+
        (!s.tried?'#e2e9f3':label==='A'?'#0b645c':'#395994')+'"/>'+
        (s.tried?'<text fill="white" font-size="20" x="'+(left+pitch/2)+'" y="38" text-anchor="middle">'+label+'</text>':'');
    });
    const markerLabel=u.t('拖動分界試排 A 的件數','Drag the divider to try a count for A');
    const handle='<line x1="54" x2="534" y1="82" y2="82" stroke="#98acbd" stroke-width="4"/>'+
      '<path d="M'+marker+' 6v76" stroke="#172238" stroke-width="3"/>'+
      '<circle cx="'+marker+'" cy="82" r="21" fill="#172238"/>'+
      '<path d="M'+marker+' 82h-12l6-6m-6 6 6 6m6-6h12l-6-6m6 6-6 6" stroke="white" stroke-width="3" fill="none"/>'+
      '<circle data-lab-point="a" data-step="'+pitch+'" tabindex="0" role="slider" aria-label="'+markerLabel+
      '" aria-valuemin="0" aria-valuemax="'+s.total+'" aria-valuenow="'+Math.round((marker-54)/pitch)+'" cx="'+marker+'" cy="82" r="48" fill="transparent"/>';
    return u.svg(chips+handle,['件數試排','Trial quantities'],588,132,'group');
  }
  function receiptResult(s,u,r){
    const {a,b,d,n,target,status,totalFor}=r;
    if(status==='many')return u.t('單價相同，任何合規分配都得到同一總額，件數不能確定。','Equal unit prices give this total for every valid split. Counts are undetermined.');
    if(status==='none')return u.t('單價相同，只可能得到 ','Equal unit prices force a total of ')+totalFor(0)+' ≠ '+target;
    if(status==='outside')return u.t('兩類都要有，這個總量不可能。','Both types must be present. This total is impossible.');
    if(status==='fraction'){
      const left=Math.floor(a);
      return plain('A = '+number(n,d))+' '+u.t('件數要是整數。','Counts must be whole numbers.')+
        (left>=0&&left<s.total?u.math('A: '+left+' → '+totalFor(left)+'　·　A: '+(left+1)+' → '+totalFor(left+1)):'');
    }
    return plain('A: '+a+'　B: '+b)+u.math(a+' + '+b+' = '+s.total+'　·　'+
      s.costA+' × '+a+' + '+s.costB+' × '+b+' → '+target+(s.scene==='fruit'?' g':''));
  }
  function receiptView(s,u){
    const t=u.t,r=receipt(s),fruit=s.scene==='fruit',byA=s.anchor==='a';
    const unit=fruit?'g':'$',measure=n=>fruit?n+' g':'$'+n;
    const p=byA?s.costA:s.costB, q=byA?s.costB:s.costA;
    const mark=byA?['A','B']:['B','A'];
    const form=s.exchange?(q*s.total)+(p===q?'':(p<q?' − ':' + ')+times(Math.abs(p-q))):
      times(p)+' + '+times(q,'('+s.total+' − '+x+')');
    const ask=t('A、B 兩類共 '+s.total+' 件，每件分別為 '+measure(s.costA)+'、'+measure(s.costB)+'。'+
      (s.free?'多一件 A，總量怎樣變？':'合共 '+measure(r.target)+'，各有多少件？'),
      s.total+' items of both types, A at '+measure(s.costA)+' and B at '+measure(s.costB)+' each. '+
      (s.free?'Swap one B for A. What changes?':'Total '+measure(r.target)+'. How many of each?'));
    const trial=s.tried?div('s72-trial',div('r72-line','A · '+s.a+' × '+measure(s.costA)+'　+　B · '+(s.total-s.a)+' × '+measure(s.costB)+
      '　→　<strong>'+measure(r.trial)+'</strong>')+(s.free?'':div('r72-line',t('試排','Trial')+' '+measure(r.trial)+
        (r.trial===s.target?' = ':r.trial<s.target?' &lt; ':' &gt; ')+measure(s.target)))+
      (s.a===0||s.a===s.total?error(t('原問要求兩類各至少一件。','Each type needs at least one item.')):'')):'';
    const model=div('r72-line',t('拖動分界試排','Drag the divider to try a split')+
        (s.free?'':'<strong>'+t('固定','Fixed')+' '+measure(r.target)+'</strong>'))+
      tray(s,u)+trial+(s.tried?range(s,u,'a','試排 A 的件數','Trial A count',0,s.total):'');
    const controls=(!s.free?range(s,u,'target',fruit?'總重量（g）':'收據總額（$）',fruit?'Total mass (g)':'Receipt total ($)',0,fruit?2000:640,fruit?1:.5):'')+
      range(s,u,'total','總件數','Total count',3,20)+
      range(s,u,'costA','A 每件（'+unit+'）','A per item ('+unit+')',1,fruit?100:32,fruit?1:.5)+
      range(s,u,'costB','B 每件（'+unit+'）','B per item ('+unit+')',1,fruit?100:32,fruit?1:.5);
    return frame(u,select(s,u,receiptOptions)+choice(s,u,['A 的件數','Count of A'],['B 的件數','Count of B'])+
      u.button(s.free?'lock':'free',s.free?['鎖定試排總量','Lock this total']:['自由分配','Free split'],undefined,s.free),
      ask,model,controls,toggle(u,'roles','設元','labels')+toggle(u,'model-equation','方程','equation')+toggle(u,'counts','件數','counts'),
      (u.visible('roles')?evidence(plain(mark[0]+' → '+x+'　·　'+mark[1]+' → '+s.total+' − '+x)):'')+
      (u.visible('model-equation')?evidence(u.math(form+' = '+r.target)+
        u.button('exchange',s.exchange?['分開計算','Separate totals']:['先全當 '+mark[1],'Start with all '+mark[1]],undefined,s.exchange)+
        (s.exchange?div('r72-note',t('每換一件，先扣去再補上。','For each swap, remove then add.')+
          '　−'+q+' + '+p+' = '+String(p-q).replace('-','−')):'')):'')+
      (u.visible('counts')?evidence(receiptResult(s,u,r)):''));
  }
  function cashView(s,u){
    const {costA:p,costB:q,groups:g,multiple:k,target}=s;
    const t=u.t,unit=p+k*q,low=s.anchor==='a',paid=unit*g,whole=Math.floor(target/unit);
    const bundle='<span class="r72-bundle '+(s.scene==='notes'?'r72-notes':'')+'"><span>$'+p+'</span>'+repeat(k,()=>'<span>$'+q+'</span>')+'</span>';
    const model=div('r72-line',drag('ratio','× '+k,s.pick==='ratio')+
      drop('count',t('件數','Counts'))+drop('value',t('金額','Values')))+
      (s.placed==='value'?error(t('每組高面額的金額是','Higher denomination per group')+' $'+q*k+' ≠ '+k+' × $'+p+' = $'+k*p):
        s.placed==='count'?plain('1 × '+k+' = '+k):'')+
      div('r72-line',drag('bundle',bundle,s.pick==='bundle')+(g===30?t('已達 30 組','30 groups reached'):drop('tray',t('多放一組','Add a group'))))+
      div('s72-trial',t('試排','Trial')+'　$'+p+' × '+g+'　+　$'+q+' × '+(g*k)+'　→　<strong>$'+paid+'</strong>')+
      range(s,u,'groups','試排組數','Trial groups',1,30);
    const answer=target%unit?error(t('無法分成整組。','Only whole groups count.')+'　$'+whole*unit+' &lt; $'+target+' &lt; $'+(whole+1)*unit):
      u.math('$'+p+' → '+whole+'　·　$'+q+' → '+k*whole);
    return frame(u,select(s,u,receiptOptions)+choice(s,u,['$'+p+' 件數','Count of $'+p],['$'+q+' 件數','Count of $'+q]),
      t('$'+q+' 的數目是 $'+p+' 的 '+k+' 倍，合共 $'+target+'。各有多少？把倍數放在哪一欄？',
        'There are '+k+' times as many $'+q+' as $'+p+'. Total $'+target+'. Find both counts. Where does the multiplier go?'),
      model,range(s,u,'multiple','件數倍數','Count multiplier',2,7)+range(s,u,'target','總額（$）','Total ($)',1,11000),
      toggle(u,'roles','每組','a group')+toggle(u,'model-equation','方程','equation')+toggle(u,'counts','件數','counts'),
      (u.visible('roles')?evidence(t('每組','Per group')+'　'+(1+k)+t(' 件，共 ',' pieces worth ')+'$'+unit):'')+
      (u.visible('model-equation')?evidence(u.math((low?p+x+' + '+q+'('+k+x+')':p+' × '+fraction(x,k)+' + '+q+x)+' = '+target)):'')+
      (u.visible('counts')?evidence(answer):''));
  }
  const cash=s=>['coins','notes'].includes(s.scene);
  install(1,{
    initial:()=>receiptStart(),act:receiptAct,resetPresentationOn:['scene','lock'],
    resultKeys:['roles','model-equation','counts'],
    dragPreview:(s,from)=>from==='bundle'?'$'+s.costA+' + '+s.multiple+' × $'+s.costB:'× '+s.multiple,
    canDrop:(s,from,to)=>from==='bundle'?to==='tray'&&s.groups<30:from==='ratio'&&['count','value'].includes(to),
    move:(s,key,[px])=>receiptAct(s,'a',Math.round((px-54)*s.total/480)),
    dropAt:(key,[px,py])=>px>=0&&px<=588&&py>=0&&py<=132,
    render:(s,u)=>cash(s)?cashView(s,u):receiptView(s,u)
  });

  const compareOptions=[
    ['sum',['兩帶總和','Sum']],['difference',['兩帶相差','Difference']],['free',['固定 A','Fixed A']],
    ['time',['時間','Time']],['shop',['簿和筆','Books and pens']],['mass',['同一重量','Same mass']]
  ];
  function compareStart(scene='sum'){
    const shared={scene,pick:'',anchor:'a',multiple:3,extra:4,trial:4,small:24,mode:'',join:false,subtract:false};
    const setups={
      difference:{small:14}, free:{trial:5},
      time:{small:80,trial:45},shop:{small:36,extra:3,trial:5,books:2,pens:3},mass:{extra:3,trial:.5}
    };
    return {...shared,...setups[scene]};
  }
  function compareAct(s,key,value){
    if(key==='scene')return compareStart(value);
    if(key==='place'){
      if(s.pick==='unit'&&value==='row')return {...s,mode:'repeat',pick:''};
      if(s.pick==='extra'&&['each','once'].includes(value))return {...s,mode:value,pick:''};
      return s;
    }
    if(key==='join'||key==='subtract')return {...s,[key]:!s[key]};
    return edit(s,key,value);
  }
  // Each comparison solves d × A = n. B is derived from the original
  // relationship, never from the learner's arrangement of the extra pieces.
  function comparison(s){
    const {scene,small:t,multiple:k,extra:e,books,pens,trial:a,mode}=s;
    const each=mode==='each',copies=mode==='repeat'?0:each?k:1;
    switch(scene){
      case 'shop':{
        const cents=Math.round(a*100);
        return {n:t-books*e,d:pens+books,m:1,c:e,b:(cents+100*e)/100,
          trial:(cents*(books+pens)+100*e*(mode==='once'?1:books))/100,target:t};
      }
      case 'mass':return {n:e,d:4,m:6,c:0,b:6*a,trial:6*a,target:2*a+e};
      case 'time':return {n:k*t,d:k+1,m:1,c:0,q:k,b:a/k,trial:a+a/k,target:t};
      default:{
        const diff=scene==='difference',b=k*a+copies*e;
        const target=scene==='free'?(k+1)*a+e:t;
        return {n:target-e,d:k+(diff?-1:1),m:k,c:e,b,trial:b+(diff?-a:a),target};
      }
    }
  }
  function compareFormula(s,r){
    const {scene,anchor,multiple:k,extra:e,books,pens}=s;
    const a=anchor==='a';
    if(scene==='mass')return a?'6'+x+' = 2'+x+' + '+e:x+' = 2 × '+fraction(x,6)+' + '+e;
    if(scene==='shop')return (a?times(books,'('+x+' + '+e+')')+' + '+times(pens):
      times(books)+' + '+times(pens,'('+x+' − '+e+')'))+' = '+r.target;
    if(scene==='time')return x+' + '+(a?fraction(x,k):times(k))+' = '+r.target;
    const inverse=e?x+' − '+e:x;
    const A=a?x:(k===1?'('+inverse+')':fraction(inverse,k));
    const B=a?'('+times(k)+(e?' + '+e:'')+')':x;
    if(scene==='difference')return B+' − '+A+' = '+r.target;
    return s.subtract?r.target+' − '+A+' = '+B:A+' + '+B+' = '+r.target;
  }
  function compareAnswer(s,r,u){
    const {n,d,c,m,q=1}=r;
    if(!d)return u.t(n?'倍數是 1，實際相差與題設矛盾。':'兩句都只給同一個差，不能確定兩個量。',
      n?'A single copy leaves a different gap.':'Both statements give the same gap. Many pairs work.');
    if(n<=0)return u.t('按題意兩個量須為正數。這組條件不成立。','Both amounts must be positive. These conditions are impossible.');
    const a=number(n,d),b=number(n*m+c*d,d*q);
    if(s.scene==='shop'){
      if((n*100)%d)return u.t('單價不能精確至整分，這張收據不成立。','A unit price is not a whole number of cents. This receipt is impossible.');
      const penCents=n*100/d;
      return u.t('每支筆','Per pen')+' '+plain('$'+(penCents/100).toFixed(2))+'　'+
        u.t('每本簿','Per book')+' '+plain('$'+((penCents+c*100)/100).toFixed(2));
    }
    if(s.scene==='free')return plain('A = '+a+' cm　·　B = '+b+' cm')+
      u.math(a+' + '+b+' = '+r.target+' cm');
    if(s.scene==='mass')return plain('B = '+a+' kg　·　A = '+b+' kg');
    const unit=s.scene==='time'?' min':' cm';
    return plain('A = '+a+unit+'　·　B = '+b+unit);
  }
  function rod(parts,width,name,visible,interaction=''){
    const length=parts.reduce((a,[v])=>a+v,0);
    const strips=visible?parts.filter(([size])=>size).map(([size,extra])=>
      '<span '+(extra==='a'?'class="r72-a"':extra?'class="r72-extra"':name==='A'?'class="r72-unit"':'data-comparison-unit')+' style="flex:'+size+'"></span>').join(''):'';
    return '<div class="r72-rod" '+interaction+'><b>'+name+'</b><div style="width:'+100*length/width+'%">'+strips+'</div></div>';
  }
  function bars(s,r,u,show){
    const {trial:a,extra:e,multiple:k,scene,mode}=s;
    const units=n=>Array.from({length:n},()=>[a]);
    const ext=[e,true];
    let A=[[a]],B=[],left='A',right='B';
    if(scene==='time'){
      A=Array.from({length:k},()=>[a/k]);B=[[a/k]];
    }else if(scene==='mass'){
      A=units(6);B=[...units(2),ext];left='A₁';right='A₂';
    }else if(scene==='shop'){
      A=units(s.pens);B=mode==='once'?[...units(s.books),ext]:units(s.books).flatMap(unit=>[unit,ext]);
      left=u.t('筆','Pens');right=u.t('簿','Books');
    }else B=mode==='each'?units(k).flatMap(unit=>[unit,ext]):mode==='repeat'?units(k):[...units(k),ext];
    const length=parts=>parts.reduce((v,[n])=>v+n,0);
    const width=s.join?length(A)+length(B):Math.max(length(A),length(B));
    const direct=['sum','difference','free'].includes(scene);
    return s.join?rod([...A.map(([n])=>[n,'a']),...B],width,left+' + '+right,true):
      rod(A,width,left,show,direct?'data-object="unit"':'')+
      rod(B,width,right,show,direct?'data-receiver="row"':'');
  }
  function compareView(s,u){
    const {scene,small:tgt,multiple:k,extra:e,trial:a,mode}=s;
    const r=comparison(s), t=u.t, mass=scene==='mass',time=scene==='time',shop=scene==='shop',free=scene==='free',diff=scene==='difference';
    const simple=!mass&&!time&&!shop;
    const prompts={
      time:t('B 所用時間是 A 的 '+fraction(1,k)+'，合共 '+tgt+' 分鐘。各用多久？',
        'B takes '+fraction(1,k)+' of A’s time. They take '+tgt+' minutes in total. Find both times.'),
      shop:t(s.books+' 本簿及 '+s.pens+' 支筆共 $'+tgt+'。簿比筆每件貴 $'+e+'，每本多少錢？',
        'Books ('+s.books+') and pens ('+s.pens+') cost $'+tgt+' in total. A book costs $'+e+' more than a pen. Find its price.'),
      mass:t('A 是 B 的 6 倍重，又比兩個 B 重 '+e+' kg。B 有多重？',
        'A weighs six times as much as B and '+e+' kg more than twice B. How heavy is B?')
    };
    const ask=prompts[scene]||t('B 長度為 A 的 '+k+' 倍再加 '+e+' cm。'+
        (free?'若 A 長 '+a+' cm，兩帶共多長？':(diff?'兩帶相差 ':'兩帶合共 ')+tgt+' cm，各長多少？'),
      'B measures '+k+' times A plus '+e+' cm. '+(free?'A measures '+a+' cm. Find the total.':
        'The '+(diff?'difference':'sum')+' is '+tgt+' cm. Find both lengths.'));
    const tried=!!mode||s.touched||s.join;
    const show=tried||u.visible('segments');
    const actions=(simple||shop)?div('r72-line',
      (shop?'':drag('unit','A',s.pick==='unit')+drop('row',t('放入 B','Copy to B')+' × '+k))+
      drag('extra','+ '+e,s.pick==='extra')+drop('once',t('合計加一次','Once'))+drop('each',t('每份加一次','Each'))):'';
    const lhs=r.trial,rhs=r.target;
    const calc=time?number(a*(k+1),k):lhs;
    const bad=mode==='repeat'&&e||mode==='each'&&simple&&k>1&&e||shop&&mode==='once'&&s.books>1;
    const readout=tried?div('s72-trial',t('試','Trial')+'　'+(simple?plain('A: '+a+'　B: '+r.b+'　'):'')+
      (mass?t('兩個說法','Two descriptions'):diff?t('差','Difference'):t('總和','Sum'))+'　'+plain(calc+
      (free?'':(lhs===rhs?' = ':lhs<rhs?' &lt; ':' &gt; ')+rhs))+
      (bad?error(mode==='repeat'?t('還欠額外一段。','The extra length is missing.'):
        shop?t('有幾本簿要多付這個差額？','How many books cost extra?'):t('是每份加，還是最後才加？','Extra for every copy, or once at the end?')):'')+
      (mass&&s.join?error(t('兩句都指 A，題目沒有給合計重量。','Both describe A. No combined mass was given.')):'')):'';
    const model=actions+bars(s,r,u,show)+readout+
      range(s,u,'trial',mass?'試 B（kg）':shop?'試每支筆（$）':time?'試 A（分鐘）':free?'A（cm）':'試 A（cm）',
        mass?'Try B (kg)':shop?'Try pen price ($)':time?'Try A (min)':free?'A (cm)':'Try A (cm)',
        mass ? .25 : shop ? .01 : 1, mass ? 5 : shop ? 150 : time ? 158 : 120, mass ? .25 : shop ? .01 : 1);
    const knobs=(mass||free?'':range(s,u,'small',time?'總時間（分鐘）':shop?'總額（$）':diff?'相差（cm）':'總和（cm）',
      time?'Total (min)':shop?'Bill ($)':diff?'Difference (cm)':'Total (cm)',diff?0:1,shop?300:180))+
      (simple||time?range(s,u,'multiple',time?'分母':'倍數',time?'Denominator':'Multiplier',time?2:1,7):'')+
      (time?'':range(s,u,'extra',mass?'多出的重量（kg）':shop?'每件差價（$）':'額外長度（cm）',
        mass?'Extra (kg)':shop?'Extra per book ($)':'Extra (cm)',simple?0:1,mass?10:20))+
      (shop?range(s,u,'books','簿數','Books',1,6)+range(s,u,'pens','筆數','Pens',1,6):'');
    const presets=scene==='sum'?u.select('small',['常用總長','Presets'],s.small,[...new Set([24,32,48,60,s.small])].map(v=>[v,String(v)])):'';
    return frame(u,select(s,u,compareOptions)+choice(s,u,shop?['筆價','Pen price']:mass?'B':'A',shop?['簿價','Book price']:mass?'A':'B')+presets,
      ask,model,knobs,toggle(u,'segments','分段','segments')+toggle(u,'model-equation','方程','equation')+toggle(u,'amounts','兩個量','both amounts')+
        (diff?'':u.button('join',s.join?['對齊起點','Align starts']:['首尾相接','Join bars'],undefined,s.join)),
      (u.visible('segments')?evidence(mass?t('對齊兩個末端時，兩個說法會給出同一重量。','Both descriptions agree when the ends align.'):
        shop?t('每本簿都比一支筆多付同一差額。','Each book costs one pen price plus the extra.'):
        time?t('把 A 的時間分成相等的份，B 只佔一份。','Split A’s time into equal parts. B takes one of them.'):
        t('拖 A 到 B，可試把額外一段接在最後。','Drag A to B, then try adding the extra at the end.')):'')+
      (u.visible('model-equation')?evidence(u.math(compareFormula(s,r))+
        (simple&&!diff?u.button('subtract',s.subtract?['合計兩帶','Add both']:['總長減 A','Total less A'],undefined,s.subtract):'')):'')+
      (u.visible('amounts')?evidence(compareAnswer(s,r,u)):''));
  }
  install(2,{
    initial:()=>compareStart(),resultKeys:['segments','model-equation','amounts'],
    act(s,key,value){
      const updated=compareAct(s,key,value);
      return key==='trial'?{...updated,touched:true}:updated;
    },
    canDrop:(s,from,to)=>from==='unit'?to==='row':from==='extra'&&['once','each'].includes(to),
    dragPreview:(s,from)=>from==='unit'?'A':' + '+s.extra,
    render:compareView
  });
  if(typeof module!=='undefined'&&module.exports)module.exports={receiptStart,receiptAct,receipt,compareStart,compareAct,comparison,compareFormula};
})(globalThis);
