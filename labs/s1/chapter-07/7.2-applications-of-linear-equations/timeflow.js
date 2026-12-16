(function(root) {
  'use strict';
  const {install, number, signed, offset, x, drag, drop, evidence} = root.S1Stories || require('./stories.js');
  const clamp = (n,min,max) => Math.min(max,Math.max(min,Math.round(n)));
  const math = value => '<span class="math">'+value+'</span>';
  const chips = items => '<div class="s72-reveal">'+items.join('')+'</div>';
  const knobs = items => '<div class="s72-knobs">'+items.join('')+'</div>';
  const trial = content => '<div class="s72-trial tf-trial">'+content+'</div>';
  const ask = text => '<p class="s72-ask">'+text+'</p>';
  const error = text => '<div class="s72-error" role="status">'+text+'</div>';
  const grid = (model,tools) => '<div class="s72-grid tf-grid"><div class="s72-model">'+model+'</div><div>'+tools+'</div></div>';
  const tv = (n,term) => n===1 ? term : n+'('+term+')';
  const y = n => n===1?'year':'years';
  const ageInit = () => ({scene:'pair',younger:12,older:30,time:0,past:3,future:7,factor:3,
    guess:6,anchor:'now',pick:'',inverse:false});
  const ageLimits = {time:[-8,12],younger:[9,22],older:[10,54],past:[1,8],future:[1,20],factor:[2,5],guess:[1,40]};
  function ageAct(s,key,v){
    if(key==='scene')return {...s,scene:v,pick:''};
    if(key==='inverse')return {...s,inverse:!s.inverse};

    if(key==='place'&&['past','now','future'].includes(v))return {...s,anchor:v,pick:''};
    if(!Object.hasOwn(ageLimits,key))return s;
    // Never silently alter the other person's given age.
    const value=clamp(+v,...(key==='younger'?[9,Math.min(22,s.older-1)]:key==='older'?[s.younger+1,54]:ageLimits[key]));
    return s[key]===value?s:{...s,[key]:value};
  }
  const shift = s => ({past:-s.past,now:0,future:s.future})[s.anchor];
  // There are p+f years between the two observations, or (k−1) past ages.
  function ageSolution(s){
    const interval=s.past+s.future,d=s.factor-1;
    const present=interval+s.past*d;
    return {interval,present,chosen:present+shift(s)*d,d};
  }
  function scale(s){
    const pair=s.scene==='pair';
    return {origin:pair?246:300,step:pair?22:12,limit:pair?12:20,min:pair?-8:-20};
  }
  function moveAge(s,key,[px]){
    const {origin,step}=scale(s);
    return ageAct(s,key,(px-origin)/step*(key==='past'?-1:1));
  }
  function ruler(s,u){
    const pair=s.scene==='pair', {origin,step,limit,min}=scale(s);
    const at=n=>origin+step*n;
    let line='<path d="M'+at(min)+' 72H'+at(limit)+'" stroke="#94a6be" stroke-width="3"/>';
    for(let i=min;i<=limit;i++){
      const size=i===0?15:i%5===0?10:5;
      line+='<path d="M'+at(i)+' '+(72-size)+'v'+(2*size)+'" stroke="#8595ac" stroke-width="2"/>';
    }
    line+='<text class="math-label" x="'+origin+'" y="105" text-anchor="middle" font-size="23">0</text>';
    function pin(key,n,cy,color,caption) {
      const cx=at(n),code=(n>0?'+':'')+signed(n);
      const left=key==='past';
      const label=left?cx-31:cx+31;
      return '<path d="M'+origin+' 72H'+cx+'V'+cy+'" fill="none" stroke="'+color+'" stroke-width="5"/>'+
        '<text class="math-label" x="'+label+'" y="'+(cy+8)+'" fill="'+color+'" font-size="25" text-anchor="'+(left?'end':'start')+'">'+code+'</text>'+
        '<g role="slider" tabindex="0" aria-label="'+u.escape(caption)+'" aria-valuenow="'+s[key]+'" aria-valuemin="'+ageLimits[key][0]+'" aria-valuemax="'+ageLimits[key][1]+'" data-lab-point="'+key+'" data-step="'+step+'" data-x="'+cx+'" data-y="'+cy+'">'+
        '<rect x="'+(cx-42)+'" y="'+(cy-42)+'" width="84" height="84" fill="transparent"/>'+
        '<circle cx="'+cx+'" cy="'+cy+'" r="22" fill="'+color+'" stroke="white" stroke-width="3"/>'+
        '<path d="M'+(cx-4)+' '+(cy-7)+'v14m8 -14v14" stroke="white" stroke-width="3" stroke-linecap="round"/></g>';
    }
    line+=pair?pin('time',s.time,44,'#0b645c',u.t('共同時間','Shared time')):
      pin('past',-s.past,43,'#0b645c',u.t('幾年前','Years ago'))+
      pin('future',s.future,127,'#3269a9',u.t('幾年後','Years ahead'));
    return '<div class="tf-ruler">'+u.svg(line,['拖動年份，0 是現在','Drag a year. Zero is now.'],600,pair?114:170,'group')+'</div>';
  }
  function bar(value,max,role=''){
    return '<span class="tf-track" aria-hidden="true"><span class="'+role+'" style="width:'+value/max*100+'%"></span></span>';
  }
  function pairView(s,u){
    const a=s.younger+s.time,b=s.older+s.time;
    const row=(id,v,role)=>'<div class="tf-age"><strong>'+id+'</strong>'+bar(v,s.older+12,role)+
      math(v)+(u.visible('age-expressions')?math(offset(v-s.younger)):'')+'</div>';
    const model=ruler(s,u)+row('A',a,'')+row('B',b,'tf-blue')+
      (u.visible('age-expressions')?evidence(math(x)+' = '+u.t('A 的現齡','present age of A')):'')+
      (u.visible('age-relationship')?evidence(math(b+' − '+a+' = '+(b-a))+'　'+math(b+' ÷ '+a+' = '+number(b,a))):'');
    return ask(u.t('沿時間線拖動。兩人的年齡差和倍數，哪個不變？','Drag the year. Which stays constant, the difference or the ratio of the two ages?'))+
      grid(model,knobs([u.range('time',['相距現在的年數','Years from now'],s.time,-8,12),
        u.range('younger',['A 現齡','Present age of A'],s.younger,9,Math.min(s.older-1,22)),
        u.range('older',['B 現齡','Present age of B'],s.older,s.younger+1,54)])+
        chips([u.reveal('age-expressions',['用 x 表示','Show in x'],['隱藏代數式','Hide expressions']),
          u.reveal('age-relationship',['年齡差和倍數','Difference and ratio'],['隱藏比較','Hide comparison'])]));
  }
  function soloView(s,u){
    const {past:p,future:f,factor:k,guess:g}=s;
    const ages=[-p,0,f], labels=[u.t(p+' 年前',p+' '+y(p)+' ago'),u.t('現在','Now'),u.t(f+' 年後','In '+f+' '+y(f))];
    const terms=ages.map(n=>offset(n-shift(s)));
    const question=s.inverse?
      u.t(p+' 年前的年齡是 '+f+' 年後的 '+k+' 分之一。求現齡。','My age '+p+' '+y(p)+' ago was one '+['','','half','third','quarter','fifth'][k]+' of my age in '+f+' '+y(f)+'. How old am I now?'):
      u.t(f+' 年後的年齡是 '+p+' 年前的 '+k+' 倍。求現齡。','In '+f+' '+y(f)+' I will be '+k+' times as old as I was '+p+' '+y(p)+' ago. How old am I now?');
    const assignment=['past','now','future'].map((key,i)=>{
      const value=s.anchor===key?x:u.visible('labels')?terms[i]:'?';
      return drop(key,'<span>'+labels[i]+'</span>'+math(value));
    }).join('');
    const compare=g<p ? error(u.t('那時尚未出生，請改試現齡。','Not yet born then. Try a different present age.')):
      math((g+f)+(g+f===k*(g-p)?' = ':' ≠ ')+k+' × '+(g-p)+(g+f===k*(g-p)?'':' = '+(k*(g-p))))+
      (u.visible('mistake')?error(u.t('漏乘年份','Missed multiplication')+'　'+math(k+' × '+g+' − '+p+' = '+(k*g-p))) :'');
    const trialPanel=u.visible('try')?trial(knobs([u.range('guess',['試現齡','Try a present age'],g,1,40)])+
      compare+chips([u.reveal('mistake',['試漏乘年份','Miss the brackets'],['收起錯式','Hide error'])])):'';
    const {interval,d,present,chosen}=ageSolution(s);
    const equation=terms[2]+' = '+(s.anchor==='past'?k+x:tv(k,terms[0]));
    const solution=evidence(u.t('相隔年數 ÷ 多出的份數','Years apart ÷ extra copies')+'　'+
      math(interval+' ÷ '+d+' = '+number(interval,d))+'　'+u.t('（過去）','(past)')+
      '<br>'+math(x+' = '+number(chosen,d))+'　'+u.t('現齡','Now')+'　'+math(number(present,d))+
      (present%d?u.t('（沒有整歲解）',' (no whole-year solution)'):''));
    const model=ruler(s,u)+'<div class="tf-targets">'+assignment+'</div>'+
      '<div class="s72-top">'+drag('unknown',math(x),s.pick==='unknown')+u.t('把 x 放在一個時點。','Place x at a point in time.')+'</div>'+
      trialPanel+(u.visible('equation')?evidence(math(equation)):'')+(u.visible('solution')?solution:'')+
      (u.visible('verify')?evidence(u.t('將來與過去','Future and past')+'　'+math(number(interval*k,d)+' = '+k+' × '+number(interval,d))):'');
    return ask(question)+grid(model,knobs([u.range('past',['幾年前','Years ago'],p,1,8),u.range('future',['幾年後','Years ahead'],f,1,20),
      u.range('factor',['倍數','Multiplier'],k,2,5)])+chips([u.reveal('labels',['年齡代數式','Expressions'],['隱藏代數式','Hide expressions']),
      u.reveal('try',['試現齡','Try an age'],['收起試算','Hide trial']),u.reveal('equation',['方程','Equation'],['隱藏方程','Hide equation']),
      u.reveal('solution',['求現齡','Solve'],['隱藏解答','Hide solution']),u.reveal('verify',['驗算','Check'],['隱藏驗算','Hide check'])]));
  }
  const age=install(3,{
    initial:ageInit,reset:ageInit,act:ageAct,move:moveAge,resetPresentationOn:['scene'],
    resultKeys:['age-expressions','age-relationship','labels','equation','solution','verify'],
    render(s,u){
      return '<div class="s72-top">'+u.select('scene',['時間線','Timeline'],s.scene,[['pair',['兩人同行','Two people']],['solo',['同一人','One person']]])+
        (s.scene==='solo'?u.button('inverse',['反過來說','Reverse the wording'],undefined,s.inverse):'')+'</div>'+
        (s.scene==='pair'?pairView(s,u):soloView(s,u));
    }
  });

  // Store the transfer as one operation, never as two independently editable balances.
  const transferInit=(scene='two')=>({scene,pack:12,ratio:scene==='three'?5:4,extra:6,after:2,
    trialB:6,pick:'',moved:false,wrong:'',backwards:false});
  const limits={pack:[1,80],ratio:[2,7],extra:[1,80],after:[1,3],trialB:[1,320]};
  function amounts(s,b=s.trialB) {
    const scale=s.scene==='money'?100:1;
    const unit=Math.round(b*scale), pack=s.pack*scale;
    // Forward trials fix the original ratio. Reverse trials fix equal final
    // amounts x and test the ratio instead. Use cents for every money operation.
    const before=[s.backwards?unit+2*pack:s.ratio*unit,unit];
    if(s.scene==='three')before.push(unit+s.extra);
    const enough=before[0]>=pack;
    const delta=s.moved&&enough?pack:0;
    const after=before.map((v,i)=>v+[-delta,delta,0][i]);
    return {before:before.map(v=>v/scale),after:after.map(v=>v/scale),enough};
  }
  function solveTransfer(s) {
    const three=s.scene==='three';
    const divisor=s.ratio-(three?s.after:1);
    const dividend=three?s.pack+s.after*s.extra:2*s.pack;
    const scale=s.scene==='money'?100:1;
    const possible=divisor>0&&dividend*scale%divisor===0;
    return {divisor,dividend,possible,b:possible?dividend/divisor:null};
  }
  function transferAct(s,key,v){
    if(key==='scene')return transferInit(v);
    if(key==='pick')return {...s,pick:v,wrong:''};
    if(key==='backwards'&&s.scene!=='three')return {...s,backwards:!s.backwards};
    if(key==='finalTrial'||key==='trialB'){
      const scale=s.scene==='money'?100:1;
      const b=+v-(key==='finalTrial'?s.pack:0);
      return {...s,trialB:clamp(b*scale,1,320*scale)/scale,wrong:''};
    }
    if(key==='place'||key==='simulate'){
      if(v==='B'||v==='A'&&s.moved)return {...s,moved:v==='B',pick:'',wrong:''};
      return {...s,pick:'',wrong:v};
    }
    if(Object.hasOwn(limits,key)){
      const next={...s,[key]:clamp(+v,...limits[key]),pick:'',wrong:''};
      return next;
    }
    return s;
  }
  const sum=values=>values.reduce((a,b)=>a+Math.round(100*b),0)/100;
  const gap=values=>Math.abs(Math.round(100*values[0])-Math.round(100*values[1]))/100;
  function transferView(s,u){
    const {ratio:r,pack:p,after:k,extra:e}=s;
    const three=s.scene==='three',money=s.scene==='money',testing=u.visible('trial');
    const amount=n=>money?'$'+(Math.round(n*100)/100):String(n);
    const unit=money?'$'+p:String(p);
    const prompt=u.t(
      'A 原有'+(money?'的款額':'的數量')+'是 B 的 '+r+' 倍。'+(three?'C 比 B 多 '+e+' 枚。':'')+
      'A 給 B '+(money?unit:p+' 枚')+'後，'+(three?'A 是 C 的 '+k+' 倍。':'兩者相等。')+'求 B 原有的'+(money?'款額。':'數量。'),
      'A starts with '+r+(money?' times as much money':' times as many counters')+' as B. '+(three?'C has '+e+' more than B. ':'')+
      'A gives B '+(money?unit:p+(p===1?' counter':' counters'))+'. '+(three?'A then has '+k+' times as many as C. ':'They now have equal amounts. ')+
      (money?'How much did B have at first?':'How many counters did B have at first?'));
    const {before,after,enough}=amounts(s);
    const applied=s.moved&&(!testing||enough);
    const bars=Math.max(...before,...after);
    const a0=s.backwards?offset(p):r+x,b0=s.backwards?offset(-p):x;
    const initial=[a0,b0,offset(e)],changed=s.backwards?[x,x]:[r+x+' − '+p,offset(p),offset(e)];
    const show=u.visible('parts');
    const row=before.map((n,i)=>{
      const id='ABC'[i];
      const content=(term,v)=> (show?math(term):'')+(testing?math(amount(v)):'')+(!testing&&!show?'?':'');
      const onBox=applied?1:0;
      const packet=i===onBox?drag('pack','<span>↔</span> '+unit,s.pick==='pack'):'';
      const change=applied?['−'+p,'+'+p,'+0'][i]:'';
      const target=drop(id,'<strong>'+id+'</strong> '+(change?math(change):'')+'<span>'+content((applied?changed:initial)[i],after[i])+'</span>');
      return '<strong>'+id+'</strong><div>'+content(initial[i],n)+'</div><div class="tf-balance">'+target+
        packet+'</div>';
    }).join('');
    const feedback=s.wrong==='C'?u.t('題中收取的是 B。再給 C 一包，總數會多 '+p+'。','B receives the packet. Giving C another one would add '+p+' to the total.'):
      s.wrong==='A'?u.t('A 是給出的一方。反向移交會使差增加。','A gives the packet. The reverse direction increases the gap.'):
      s.wrong==='only'?u.t('只扣不加會少掉 '+(money?unit:p+' 枚')+'。','Subtracting without adding loses the packet.'):
      testing&&!enough?u.t('A 試值只有 '+amount(before[0])+'，未夠移交。','A only has '+amount(before[0])+'. There is not enough to give away.'):'';
    const total=testing&&u.visible('totals')?evidence(before.map((n,i)=>'<div class="tf-bar-pair"><b>'+'ABC'[i]+'</b>'+bar(n,bars)+bar(after[i],bars,'tf-blue')+'</div>').join('')+u.t('總數（原有 → 後來）','Total (before → after)')+'　'+math(before.join(' + ')+' = '+sum(before))+'　→　'+math(after.join(' + ')+' = '+sum(after))+
      '<br>'+u.t('A 與 B 相差','Gap between A and B')+'　'+math(gap(before)+' → '+gap(after))):'';
    const table='<div class="tf-table"><span></span><strong>'+u.t('原有','Before')+'</strong><strong>'+u.t('後來','After')+'</strong>'+row+'</div>';
    const step=money?0.01:1;
    const trialControl=s.backwards?
      u.range('finalTrial',['試後來相等的量','Try equal final amounts'],sum([s.trialB,p]),p+step,p+320,step):
      u.range('trialB',['試 B 原有','Trial B before'],s.trialB,step,320,step);
    const trialLine=testing?trial(knobs([trialControl])+
      (s.backwards?u.t('核對原有倍數','Check the initial ratio')+'　'+
        math(amount(before[0])+(Math.round(100*before[0])===r*Math.round(100*before[1])?' = ':' ≠ ')+r+' × '+amount(before[1])):
        applied?math(amount(after[0])+(after[0]===(three?k*after[2]:after[1])?' = ':' ≠ ')+(three?k+' × '+amount(after[2]):amount(after[1]))):'')+
      chips([u.reveal('totals',['比較總數與差','Totals and gap'],['隱藏比較','Hide comparison'])])+total):'';
    const eq=s.backwards?a0+' = '+tv(r,b0):changed[0]+' = '+(three?tv(k,changed[2]):changed[1]);
    const definition=math(x)+' = '+(s.backwards?u.t('後來相等的量','equal amount after'):u.t('B 原有的量','original amount of B'));
    const {divisor,dividend,possible,b}=solveTransfer(s);
    const valid=possible?amounts({...s,moved:true},b):null;
    const explanation=divisor<=0?error(u.t('A 的倍數太小，移出後更少，沒有正數解。','The initial multiplier is too small. Giving away more leaves no positive solution.')):
      !possible?math('B = '+number(dividend,divisor))+error(money?u.t('不能以整仙支付。','This is not a whole number of cents.'):u.t('枚數必須是整數，不能四捨五入。','Counters must be whole. Do not round.')):
      math(x+' = '+(s.backwards?sum([b,p]):b))+'　'+u.t('B 原有','B initially')+'　'+math(amount(b));
    const check=valid?evidence(u.t('原有 → 後來','Before → after')+'　'+math(valid.before.join(', ')+' → '+valid.after.join(', '))+
      '<br>'+math('A = '+valid.after[0]+' = '+(three?k+' × '+valid.after[2]+' = '+(k===1?'':k)+'C':'B'))):evidence(explanation);
    const model='<div class="tf-tip">'+(applied?u.t('拖回 A 還原。','Drag back to A to undo.'):u.t('把整包拖到收取的一方。','Drag the packet to the recipient.'))+'</div>'+
      table+(feedback?error(feedback):'')+trialLine+
      (show||u.visible('equation')?evidence(definition+(u.visible('equation')?'<br>'+math(eq):'')):'')+
      (u.visible('solution')?evidence(explanation):'')+(u.visible('check')&&(!u.visible('solution')||valid)?check:'');
    const tools=knobs([u.range('pack',['移交量','Transfer'],p,...limits.pack),u.range('ratio',['A 原有倍數','Initial multiplier'],r,...limits.ratio),
      three?u.range('extra',['C 多出的量','Extra in C'],e,...limits.extra)+u.range('after',['後來倍數','Final multiplier'],k,...limits.after):''])+
      chips([u.reveal('parts',['標記','Labels'],['收標記','Hide labels']),u.reveal('trial',['試算','Trial'],['收試算','Hide trial']),
        u.reveal('equation',['方程','Equation'],['隱藏方程','Hide equation']),u.reveal('solution',['解答','Answer'],['隱藏解答','Hide answer']),
        u.reveal('check',['驗算','Check'],['隱藏驗算','Hide check'])]);
    return '<div class="s72-top">'+u.select('scene',['移交','Transfer'],s.scene,[['two',['兩箱','Two boxes']],['three',['三箱','Three boxes']],['money',['款額','Savings']]])+
      (three?'':u.button('backwards',['以後來的量為 x','Use final amount as x'],undefined,s.backwards))+
      u.button('simulate',['試只扣不加','Subtract only'],'only')+'</div>'+ask(prompt)+grid(model,tools);
  }
  const transfer=install(5,{title:['數量轉移','Transfers'],initial:()=>transferInit(),reset:()=>transferInit(),
    act:transferAct,render:transferView,resetPresentationOn:['scene'],resultKeys:['parts','equation','solution','check','totals']});
  if(typeof module!=='undefined'&&module.exports)module.exports={age,ageSolution,scale,transfer,amounts,solveTransfer};
})(globalThis);
