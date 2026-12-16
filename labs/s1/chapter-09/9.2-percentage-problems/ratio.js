(function(root){
  'use strict';
  const chapter=root.S1Labs?.[9]||require('../../../../assets/s1-chapter-09');
  const N=root.SchoolNumbers||require('../../../../assets/shared/number-engine');
  const M=root.MathRenderer||require('../../../../assets/shared/math-renderer');
  const section=chapter.sections.find(x=>x.path==='9.2-percentage-problems');
  const mul=(a,b)=>N.calc('×',a,b),div=(a,b)=>b[0]?N.calc('÷',a,b):null;
  const ratio=(a,b)=>div(N.parse(a),N.parse(b));
  const numeric=f=>Number(f[0])/Number(f[1]);
  const hundred=N.frac(100);
  // Exact fractions drive the equation, the unit partition and any change of unknown.
  const percent=f=>mul(f,hundred);
  function show(f){
    const [n,d]=f.map(Number);
    if(10000%d===0)return String(n/d);
    return (n>d?Math.floor(n/d)+' ':'')+M.fraction(n%d,d);
  }
  const coord=(v,max)=>60+480*v/max;
  const read=(x,max,step=1)=>Math.max(0,Math.min(max,Math.round((x-60)/480*max/step)*step));
  function field(s,k,v,min=0,max=200,step=1){
    const n=Number(v);
    return v!==''&&n>=min&&n<=max&&Math.abs(Math.round(n/step)-n/step)<1e-8&&n!==s[k]?{...s,[k]:n}:s;
  }
  const choose=(s,k,v,valid)=>valid.includes(v)&&s[k]!==v?{...s,[k]:v}:s;
  const options=(u,s,key,values)=>'<div class="p92-actions">'+values.map(([v,zh,en])=>u.button(key,[zh,en],v,s[key]===v)).join('')+'</div>';
  const reveal=(u,k,zh,en)=>u.reveal(k,[zh,en],['隱藏'+zh,'Hide '+en.toLowerCase()]);
  const calc=u=>reveal(u,'calculation','算式與答案','Calculation');
  const output=(html,k='calculation')=>'<div class="p92-output" data-lab-result data-evidence="'+k+'">'+html+'</div>';
  const maths=(html,k)=>output(M.equation(html),k);
  const blank=(u,none)=>output(none?u.t('0% 只會得到 0，這組條件沒有解。','Zero percent gives zero. These conditions have no solution.'):
    u.t('任何基準量的 0% 都是 0，不能確定唯一答案。','Zero percent of any reference is zero. There is no unique answer.'));
  const zero=u=>output(u.t('基準量為 0，不能以它作分母，百分率沒有定義。','The reference is zero. The percentage is undefined.'));
  const hint=(u,zh,en)=>'<div class="p92-caption">'+u.t(zh,en)+'</div>';
  const cap=(name,value='')=>'<div class="p92-cap"><strong>'+name+'</strong><span>'+value+'</span></div>';
  const panel=(title,diagram,controls,results='',work='')=>'<div class="p92"><div class="p92-stage"><p>'+title+
    '</p>'+diagram+results+'</div><aside>'+controls+work+'</aside></div>';
  const marks=(x1,x2,y=22)=>'<path class="p92-mark" d="M'+x1+' '+(y+7)+'v-7H'+x2+'v7"/>';
  function strip(x,end,color,y=32){
    return '<rect x="'+x+'" y="'+y+'" width="'+Math.max(0,end-x)+'" height="42" fill="'+color+'"/>';
  }
  const teal='#18857b',blue='#416faa',sand='#efc380',track='#e2eaf2';
  function grip(k,x,value,max,name,step,y=53,min=0,tappable=false){
    return '<g transform="translate('+x+' '+y+')"><circle r="17" stroke="#18384b" stroke-width="3" fill="white"/>'+
      '<path d="M-5 -5l-5 5 5 5M-10 0H10M5 -5l5 5-5 5" stroke="#18384b" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'+
      '<rect '+(tappable?'data-lab-tap ':'')+'data-lab-point="'+k+'" data-x="'+x+'" data-y="'+y+'" data-step="'+step+
      '" x="-53" y="-53" width="106" height="106" fill="transparent" tabindex="0" role="slider" aria-label="'+M.escape(name)+
      '" aria-valuenow="'+value+'" aria-valuemin="'+min+'" aria-valuemax="'+max+'"/></g>';
  }
  const svg=(u,body,name,h=106)=>u.svg(body,name,600,h,'group');
  function ruler(u,k,name,n,colour,ref=null,difference=false,title=name){
    const x=coord(n,200),end=ref===null?x:coord(ref,200);
    const guide=ref===null?'':'<path d="M'+end+' 10V94" class="p92-guide"/>'+
      (difference?marks(x,end):marks(60,x));
    const ticks=Array.from({length:21},(_,i)=>'M'+(60+24*i)+' 79v'+(i%5?6:12)).join('');
    const bar=strip(60,x,colour);
    const tap=k==='a'||k==='b'?'<g data-lab-action="pickReference" data-value="'+k+'">'+bar+'</g>':bar;
    return '<div class="p92-ruler">'+cap(title,n+' cm')+svg(u,
      strip(60,540,track)+tap+'<path d="'+ticks+'" class="p92-ticks"/>'+guide+
      grip(k,x,n,200,name,2.4,53,0,k==='a'||k==='b'),name)+'</div>';
  }
  // Partition the reference into the denominator of the reduced ratio. Never approximate a non-finite decimal.
  function units(u,f){
    if(!f)return '';
    const [n,d]=f.map(Number),width=480/Math.max(n,d);
    const line=(count,y,colour)=>strip(60,60+width*count,colour,y)+(Math.max(n,d)>24?'':Array.from({length:Math.max(0,count-1)},
      (_,i)=>'<path stroke="white" stroke-width="3" d="M'+(60+(i+1)*width)+' '+y+'v42"/>').join(''));
    return '<div class="p92-unit" data-lab-result data-evidence="basis">'+
      cap(u.t('基準','Reference')+' · 100%',u.t(d+' 份',d+(d===1?' unit':' units')))+
      svg(u,line(d,14,teal)+line(n,71,blue)+'<path class="p92-guide" d="M'+(60+d*width)+' 4V122"/>',u.t('等分比較','Equal units'),128)+
      cap(u.t('比較量','Compared quantity'),u.t(n+' 份',n+(n===1?' unit':' units')))+'</div>';
  }
  const shared={resultKeys:['basis','calculation'],dropAt:(key,[x,y])=>x>=0&&x<=600&&y>=0&&y<=106,
    clearRevealsOnChange:(s,n)=>s.mode!==n.mode||(s.pending||null)!==(n.pending||null)};
  function triple(s){
    const f=s.mode==='rate'?ratio(s.part,s.base):ratio(s.p,100);
    const base=s.mode==='whole'?div(N.parse(s.part),f):N.parse(s.base);
    const part=s.mode==='part'?mul(base,f):N.parse(s.part);
    return {f,base,part,p:f&&percent(f)};
  }
  const trio={...shared,title:['三種所求','Three unknowns'],
    initial:()=>({mode:'rate',base:120,part:45,p:37.5}),
    act(s,k,v){
      if(k==='cancel')return {...s,pending:null};
      if(k==='example')return {...trio.initial(),mode:s.pending||s.mode};
      if(k==='mode'&&v===s.mode&&!s.pending)return s;
      if(k==='mode'&&['rate','whole','part'].includes(v)){
        const {base,part,p}=triple(s);
        const canUse=f=>f&&10n%f[1]===0n&&numeric(f)<=200;
        if((v!=='whole'&&!canUse(base))||(v!=='part'&&!canUse(part))||(v!=='rate'&&!canUse(p)))return {...s,pending:v};
        return {mode:v,base:base?numeric(base):0,part:part?numeric(part):0,p:p?numeric(p):0};
      }
      if(!['base','part','p'].includes(k))return s;
      const next=field(s,k,v,0,200,.1);
      return next===s?s:{...next,pending:null};
    },
    move:(s,k,[x])=>trio.act(s,k,read(x,200)),
    render(s,u){
      const {t}=u,{base,part,p,f}=triple(s),rate=s.mode==='rate',whole=s.mode==='whole';
      const question=rate?t(s.part+' cm 是 '+s.base+' cm 的百分之幾？','What percentage of '+s.base+' cm is '+s.part+' cm?'):
        whole?t('A 的 '+s.p+'% 是 '+s.part+' cm。A = ? cm',s.p+'% of A is '+s.part+' cm. A = ? cm'):
        t('B 是 '+s.base+' cm 的 '+s.p+'%。B = ? cm','B is '+s.p+'% of '+s.base+' cm. B = ? cm');
      const a=u.visible('basis')?t('A · 基準長度','A · Reference'):'A',b=u.visible('basis')?t('B · 比較長度','B · Compared'):'B';
      const rowA=!whole?ruler(u,'base',a,s.base,teal):'';
      const rowB=s.mode!=='part'?ruler(u,'part',b,s.part,blue,u.visible('basis')&&rate&&s.base?s.base:null):'';
      const sliders=(!whole?u.range('base',['A 長（cm）','A (cm)'],s.base,0,200,.1):'')+
        (s.mode!=='part'?u.range('part',['B 長（cm）','B (cm)'],s.part,0,200,.1):'')+
        (!rate?u.range('p',['已知百分率（%）','Given percentage (%)'],s.p,0,200,.1):'');
      const buttons=options(u,s,'mode',[['rate','求百分率','Percentage'],['part','求量','Amount'],['whole','求基準量','Reference']]);
      const notice=s.pending?'<div class="p92-warning" role="status">'+t('本組數據無法精確轉入新題的輸入範圍。調整已知量，或改用另一例。','The new givens cannot be entered exactly within these limits. Adjust a value or use another example.')+
        u.button('example',['另用一例','Use another example'])+u.button('cancel',['取消','Cancel'])+'</div>':'';
      const basis=!u.visible('basis')?'':!f?(u.visible('calculation')?'':zero(u)):
        base&&!base[0]?output(t('基準長度為 0，每份長度都是 0。','A reference length of zero makes each unit zero.'),'basis'):units(u,f);
      const unitStep=whole&&base&&base[0]&&f&&f[0]&&f[0]<25n&&f[1]<25n?M.equation(s.part+' ÷ '+f[0]+' × '+f[1]+' = '+show(base)+' cm'):'';
      const work=!u.visible('calculation')?'':!f?zero(u):!base?blank(u,s.part>0):
        rate?maths(M.fraction(s.part,s.base)+' × 100% = '+show(p)+'%'):
        whole?output((u.visible('basis')?unitStep:'')+M.equation(s.part+' ÷ '+s.p+'% = '+show(base)+' cm')):maths(s.base+' × '+s.p+'% = '+show(part)+' cm');
      const guide=rate?t('哪一條代表 100%？試拖動其中一條。','Which length represents 100%? Drag either end.'):
        whole?t('能從比較量的份數找回全長嗎？','How can the given units rebuild the full length?'):
        t('先判斷所求比基準長還是短。','Will the length be longer or shorter than the reference?');
      return panel(question,rowA+rowB+'<div class="p92-caption">'+guide+'</div>',
        buttons+notice+sliders+'<div class="p92-actions">'+reveal(u,'basis','等分圖','Unit strips')+calc(u)+'</div>',basis,work);
    }
  };
  function comparison(s){
    const ref=s[s.ref],other=s[s.ref==='a'?'b':'a'],delta=Math.abs(other-ref);
    const f=ratio(s.kind==='of'?other:delta,ref);
    return {ref,other,delta,p:f&&percent(f)};
  }
  function given(s){
    const rate=100+(s.direction==='less'?-s.p:s.p);
    const f=ratio(rate,100);
    return {rate,f,answer:s.mode==='findB'?mul(N.parse(s.givenA),f):div(N.parse(s.givenB),f)};
  }
  const compare={...shared,title:['互換基準','Swap reference'],
    initial:()=>({mode:'compare',a:80,b:120,ref:'a',kind:'of',direction:'less',p:25,givenA:120,givenB:90}),
    act(s,k,v){
      if(k==='mode')return choose(s,k,v,['compare','findA','findB']);
      if(k==='ref'||k==='pickReference')return choose(s,'ref',v,['a','b']);
      if(k==='kind')return choose(s,k,v,['of','gap']);
      if(k==='direction')return choose(s,k,v,['more','less']);
      if(k==='p')return field(s,k,v,0,100);
      if(['a','b','givenA','givenB'].includes(k))return field(s,k,v);
      return s;
    },
    move:(s,k,[x])=>compare.act(s,k,read(x,200)),
    tap:(s,k,[x,y])=>x>=60&&x<=coord(s[k],200)&&y>=32&&y<=74?compare.act(s,'ref',k):s,
    render(s,u){
      const {t}=u, pick=options(u,s,'mode',[['compare','求百分率','Percentage'],['findB','求 B','Find B'],['findA','求 A','Find A']]);
      if(s.mode!=='compare'){
        const forward=s.mode==='findB',k=forward?'givenA':'givenB',symbol=forward?'A':'B',less=s.direction==='less';
        const {rate,f,answer}=given(s);
        const prompt=t((s.p?'B 比 A '+(less?'短':'長')+s.p+'%。':'B 和 A 等長。')+symbol+' 長 '+s[k]+' cm，求 '+(forward?'B':'A')+' 的長度。',
          (s.p?'B is '+s.p+'% '+(less?'shorter':'longer')+' than A. ':'B and A are equal in length. ')+symbol+' is '+s[k]+' cm. Find the length of '+(forward?'B':'A')+'.');
        const diagram=ruler(u,k,symbol,s[k],forward?teal:blue)+hint(u,'句子中哪一條代表 100%？','Which length in the sentence represents 100%?');
        const relation='B → 100% '+(less?'−':'+')+' '+s.p+'% = '+rate+'%';
        let work='';
        if(u.visible('calculation')){
          if(!answer)work=blank(u,s[k]>0);
          else if(!s[k]&&s.p)work=forward?zero(u):output(t(
            '沒有符合的正數基準量。若 A 也是 0，便不能以 A 作分母求相差百分率。',
            'No positive reference fits. If A were also zero, the percentage difference relative to A would be undefined.'));
          else work=output(M.equation(relation)+M.equation((forward?'B':'A')+' = '+s[k]+(forward?' × ':' ÷ ')+rate+'% = '+show(answer)+' cm'));
        }
        return panel(prompt,diagram,pick+options(u,s,'direction',[['less','B 較短','B shorter'],['more','B 較長','B longer']])+
          u.range(k,[symbol+' 長（cm）',symbol+' (cm)'],s[k],0,200)+u.range('p',['相差（%）','Difference (%)'],s.p,0,100)+
          '<div class="p92-actions">'+reveal(u,'basis','等分圖','Unit strips')+calc(u)+'</div>',
          (u.visible('basis')&&s[k]?units(u,f):''),work);
      }
      const {ref,other,delta,p}=comparison(s),a=s.ref==='a',R=a?'A':'B',C=a?'B':'A',gap=s.kind==='gap';
      const shorter=other<ref,equal=other===ref;
      const prompt=gap?t(C+' 和 '+R+' 的長度之差，佔 '+R+' 的百分之幾？','What percentage of '+R+' is the difference between '+C+' and '+R+'?'):
        t(C+' 是 '+R+' 的百分之幾？','What percentage of '+R+' is '+C+'?');
      const row=k=>{
        const selected=k===s.ref,letter=k.toUpperCase();
        const title=u.button('ref',selected?(ref?letter+' · 100%':t(letter+' · 基準',letter+' · Reference')):t('以 '+letter+' 為準','Use '+letter),k,selected);
        return ruler(u,k,letter,s[k],selected?teal:blue,u.visible('basis')&&!selected&&ref?ref:null,gap,title);
      };
      const diagram=row('a')+row('b')+hint(u,'點條名互換基準。拖動端點，觀察要量的是整段還是差段。','Tap a label to swap the reference. Drag either end. Do we measure the whole bar or the gap?');
      const label=equal?t('兩條等長，相差','Equal lengths. The gap is'):t(C+' 比 '+R+(shorter?' 短':' 長'),C+' is '+(shorter?'shorter':'longer')+' than '+R);
      const top=gap?(Math.max(ref,other)+' − '+Math.min(ref,other)):other;
      const work=!u.visible('calculation')?'':!p?zero(u):output((gap?cap(label,delta+' cm'):'')+M.equation(M.fraction(top,ref)+' × 100% = '+show(p)+'%'));
      return panel(prompt,diagram,pick+options(u,s,'kind',[['of','整段佔比','Whole bar'],['gap','相差百分率','Gap']])+
        u.range('a',['A 長（cm）','A (cm)'],s.a,0,200)+u.range('b',['B 長（cm）','B (cm)'],s.b,0,200)+
        '<div class="p92-actions">'+reveal(u,'basis','比較標記','Segment marks')+calc(u)+'</div>',
        (u.visible('basis')?output(t('基準是 '+R+'，量度'+(gap?'相差的一段':'整條 '+C)+'。',R+' is the reference. Measure '+(gap?'the gap':'all of '+C)+'.'),'basis'):''),work);
    }
  };

  // A team consists of whole students. Moving either endpoint snaps to a 5% step.
  function teams(s){
    const rows=['a','b'].map(k=>{
      const count=s[k],p=k==='a'?s.p:s.q,hats=count*p/100;
      return {k,count,p,hats,target:s.what==='hats'?hats:count-hats,selected:s.scope==='all'||s.scope===k};
    });
    const selected=rows.filter(row=>row.selected);
    const total=selected.reduce((n,row)=>n+row.count,0),target=selected.reduce((n,row)=>n+row.target,0);
    return {rows,selected,total,target,p:percent(ratio(target,total))};
  }
  const groups={...shared,title:['分組與合計','Groups'],
    initial:()=>({mode:'rate',scope:'a',what:'hats',a:40,b:60,p:75,q:25}),
    act(s,k,v){
      if(k==='mode')return choose(s,k,v,['rate','part']);
      if(k==='scope')return choose(s,k,v,['a','b','all']);
      if(k==='what')return choose(s,k,v,['hats','rest']);
      if(k==='pickSegment'){
        const [team,part]=v.split('-');
        const scope=s.scope==='all'?s:choose(s,'scope',team,['a','b']);
        return choose(scope,'what',part,['hats','rest']);
      }
      if(k==='a'||k==='b')return field(s,k,v,20,100,20);
      if(k==='p'||k==='q')return field(s,k,v,0,100,5);
      if(k==='hatA'||k==='hatB'){
        const a=k==='hatA',size=a?s.a:s.b;
        return field(s,a?'p':'q',Number(v)*100/size,0,100,5);
      }
      return s;
    },
    move(s,k,[x]){
      const size=k==='p'?s.a:s.b;
      const count=read(x,100,size/20);
      return groups.act(s,k,Math.min(100,100*count/size));
    },
    // The large drag grip can cover an entire short segment. On tap, use
    // the same coordinates as the underlying coloured strips, not the grip.
    tap(s,k,[x,y]){
      const team=k==='p'?'a':'b',size=s[team];
      if(y<32||y>74||x<60||x>coord(size,100))return s;
      const hats=s[k]===100||x<coord(size*s[k]/100,100);
      return groups.act(s,'pickSegment',team+(hats?'-hats':'-rest'));
    },
    render(s,u){
      const {t}=u,{rows,selected,total,target,p}=teams(s);
      const rate=s.mode==='rate',hats=s.what==='hats',all=s.scope==='all';
      const team=k=>k==='a'?t('甲隊','Team A'):k==='b'?t('乙隊','Team B'):t('兩隊合計','Both teams');
      const who=s.scope==='a'?['甲隊','team A']:s.scope==='b'?['乙隊','team B']:['兩隊合計','both teams together'];
      const prompt=t(who[0]+'，'+(hats?'戴帽':'沒戴帽')+'的'+(rate?'佔百分之幾？':'有多少人？'),
        (rate?'What percentage of students':'How many students')+' in '+who[1]+(hats?' wear hats?':' do not wear hats?'));
      const bars=rows.map(({k,count,p,hats:n,selected})=>{
        const x=coord(n,100),end=coord(count,100),marked=u.visible('basis')&&selected;
        const tab=u.button('scope',team(k),k,s.scope===k),desc=t(count+' 人，'+(rate?n+' 人':p+'%')+'戴帽',count+' students, '+(rate?n:p+'%')+' with hats');
        const segment=marked?marks(hats?60:x,hats?x:end):'';
        const title=team(k)+' · '+t('戴帽','With hats');
        const handle=grip(k==='a'?'p':'q',x,rate?n:p,rate?count:100,title,24*count/100,53,0,true);
        return '<div class="p92-ruler'+(marked?' marked':'')+'">'+cap(tab,desc)+svg(u,
          strip(60,540,track)+'<g data-lab-action="pickSegment" data-value="'+k+'-rest">'+strip(x,end,sand)+'</g>'+
          '<g data-lab-action="pickSegment" data-value="'+k+'-hats">'+strip(60,x,teal)+'</g>'+segment+handle,title)+'</div>';
      }).join('');
      const legend='<div class="p92-actions p92-legend">'+u.button('scope',team('all'),'all',all)+
        u.button('what',['戴帽','With hats'],'hats',hats)+u.button('what',['沒戴帽','No hats'],'rest',!hats)+'</div>';
      const controls=options(u,s,'mode',[['rate','求百分率','Percentage'],['part','求人數','Headcount']])+rows.map(({k,count,hats,p})=>
        '<div class="p92-fields">'+u.range(k,[k==='a'?'甲隊人數':'乙隊人數',(k==='a'?'A':'B')+' size'],count,20,100,20)+
        (rate?u.range(k==='a'?'hatA':'hatB',['戴帽人數','With hats'],hats,0,count,count/20):
          u.range(k==='a'?'p':'q',['戴帽（%）','With hats (%)'],p,0,100,5))+'</div>').join('')+
        '<div class="p92-actions">'+reveal(u,'basis','基準範圍','Group markers')+calc(u)+'</div>';
      const basis=u.visible('basis')?output(t(who[0]+'共有 '+total+' 人，這一組代表 100%。',
        '100% represents the '+total+' students in the selected group.'),'basis'):'';
      const numerator=selected.map(row=>hats?row.hats:(all?'(':'')+row.count+' − '+row.hats+(all?')':'')).join(' + ');
      const work=!u.visible('calculation')?'':rate?maths(M.fraction(numerator,selected.map(row=>row.count).join(' + '))+' × 100% = '+show(p)+'%'):
        output(selected.map(({k,count,p,target})=>M.equation(k.toUpperCase()+' → '+count+' × '+(hats?p+'%':'(100% − '+p+'%)')+' = '+target+(all?'':t(' 人',' students')))).join('')+
          (all?M.equation(selected.map(r=>r.target).join(' + ')+' = '+target+' '+t('人','students')):''));
      return panel(prompt,bars+legend+hint(u,'拖動分界改戴帽人數。只改一隊的總人數，兩隊的戴帽率會變嗎？',
        'Drag a divider. If only the team size changes, what happens to each team’s percentage?'),controls,basis,work);
    }
  };
  function fabric(s){
    const middle=s.last-s.first,rest=100-s.last;
    const total=div(N.parse(s.length),ratio(rest,100));
    return {middle,rest,total,piece:total&&mul(total,ratio(middle,100))};
  }
  const remainder={...shared,title:['由餘下求整體','Remainder'],
    resultKeys:[...shared.resultKeys,'piece'],
    initial:()=>({first:25,last:60,length:48}),
    act(s,k,v){
      if(k==='first')return field(s,k,v,0,s.last);
      if(k==='last')return field(s,k,v,s.first,100);
      if(k==='length')return field(s,k,v);
      return s;
    },
    move(s,k,[x]){
      const v=read(x,100);
      return remainder.act(s,k,k==='first'?Math.min(s.last,v):Math.max(s.first,v));
    },
    dropAt:(k,[x,y])=>x>=0&&x<=600&&y>=0&&y<=226,
    render(s,u){
      const {t}=u,{first,last,length}=s,{middle,rest,total,piece}=fabric(s),a=coord(first,100),b=coord(last,100);
      const labelA=['首段（%）','First (%)'],labelB=['首兩段合計（%）','First two combined (%)'];
      const prompt=t('一匹布分成三段。餘下 '+length+' cm，原來全長是多少？','A roll of fabric is cut into three pieces. With '+length+' cm left, what was the full length?');
      const key='<div class="p92-parts">'+[[t('首段','First'),first+'%'],[t('次段','Second'),middle+'%'],[t('餘下','Left'),length+' cm']]
        .map(([name,n])=>'<span>'+name+'<strong>'+n+'</strong></span>').join('')+'</div>';
      const diagram=key+svg(u,strip(60,a,teal,92)+strip(a,b,blue,92)+strip(b,540,sand,92)+
        '<path class="p92-ticks" d="M'+a+' 53V134M'+b+' 92V173"/>'+
        grip('first',a,first,last,t(...labelA),4.8)+grip('last',b,last,100,t(...labelB),4.8,173,first),
        t('三段布料','Three pieces of fabric'),226)+
        hint(u,'只拖上方分界，次段和全長會怎樣變？再拖下方分界試試。','Move the upper divider only. What changes for the second piece and the whole? Now try the lower divider.');
      const controls=u.range('first',labelA,first,0,last)+u.range('last',labelB,last,first,100)+
        u.range('length',['餘下長度（cm）','Remainder (cm)'],length,0,200)+'<div class="p92-actions">'+
        reveal(u,'basis','餘下佔比','Remainder %')+reveal(u,'calculation','全長','Full length')+reveal(u,'piece','次段長度','Second piece')+'</div>';
      const evidence=u.visible('basis')?maths('100% − '+first+'% − '+middle+'% = '+rest+'%','basis'):'';
      const full=u.visible('calculation'),second=u.visible('piece');
      const work=!total?(full||second?blank(u,!!length):''):
        (full?maths(length+' ÷ '+rest+'% = '+show(total)+' cm'):'')+
        (second?maths((full?show(total):'('+length+' ÷ '+rest+'%)')+' × '+middle+'% = '+show(piece)+' cm','piece'):'');
      return panel(prompt,diagram,controls,evidence,work);
    }
  };
  section.modules=[trio,compare,groups,remainder];
  if(typeof module!=='undefined'&&module.exports)module.exports={trio,compare,groups,remainder,triple,comparison,given,teams,fabric,show};
})(globalThis);
