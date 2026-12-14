(function(root){
  'use strict';
  const N=root.SchoolNumbers, R=root.MathRenderer, {frac:F,calc:C}=N;
  const titles={
    formulas:{line:['交換已知和所求','Change the unknown'],temp:['雙溫標','Temperature'],
      base:['平行四邊形的底','Base of a parallelogram'],para:['組合底邊','A composite base'],
      triangle:['三角形的高','Height of a triangle'],rect:['長方形的長','Length of a rectangle'],
      circle:['圓的半徑','Radius of a circle'],profit:['利潤','Profit']},
    events:{half:['對半分與取走','Halve and remove'],add:['增加與倍數','Add and multiply'],
      take:['取走與倍數','Remove and multiply'],single:['一次改變','One change'],
      score:['答題得分','Test scores'],age:['年齡','Ages']}
  };
  const operation=(sign,value)=>({sign,value});
  const inverse={'+':'−','−':'+','×':'÷','÷':'×'};
  const apply=(x,step,back=false)=>C(back?inverse[step.sign]:step.sign,x,F(step.value));
  function walk(start,ops,back=false){
    const path=[start];
    for(const step of back?[...ops].reverse():ops)path.push(apply(path.at(-1),step,back));
    return path;
  }
  function initial(kind){
    const withFactor=kind==='add'||kind==='take';
    return {
      kind,placed:[],back:0,known:2,a:3,b:-4,seek:'y',heat:14,shear:3,
      base:15,h:6,side:12,w:5,radius:14,units:8,
      shift:kind==='age'?5:withFactor?2:3,mul:2,end:kind==='age'?23:withFactor?8:6,trial:18,
      inc:false,reverse:false,metres:false,p:4,wron:2,d:3,correct:9,slots:[]
    };
  }
  const isEvent=k=>Object.hasOwn(titles.events,k);
  // Each route starts with a single unknown and ends at the given total.
  // The equation, trial, inverse steps and check all consume this same path.
  function model(s){
    const {kind:k,a,b,known,seek,base,h,side,w,radius,heat,units,shift,mul,end,p,d,wron,correct}=s;
    const plus=n=>operation(n<0?'−':'+',Math.abs(n)),times=n=>operation('×',n),over=n=>operation('÷',n);
    const formula=(target,output,ops,cards,unit='',forward=false)=>({target,output,ops,cards,unit,forward});
    let z;
    switch(k){
      case 'line':
        z=formula(seek,F(known),[times(a),...(b?[plus(b)]:[])],[[seek==='x'?'y':'x',known,'']],'',seek==='y');break;
      case 'temp':z=formula('C',F(heat),[times(9),over(5),plus(32)],[['F',heat,'°F']],'°C');break;
      case 'para':case 'base':
        z=formula(k==='para'?'x':'b',F(base*h),k==='para'?[times(2),plus(1),times(h)]:[times(h)],[['A',base*h,'cm²'],['h',h,'cm']],'cm');break;
      case 'triangle':z=formula('h',F(side*h,2),[times(side),over(2)],[['A',F(side*h,2),'cm²'],['b',side,'cm']],'cm');break;
      case 'rect':z=formula('l',F(2*(side+w)),[plus(w),times(2)],[['P',2*(side+w),'cm'],['w',w,'cm']],'cm');break;
      case 'circle':z=formula('r',F(44*radius,7),[times(44),over(7)],[['P',F(44*radius,7),'cm']],'cm');break;
      case 'profit':z=formula('n',F(12*units-18),[times(12),plus(-18)],[['P',12*units-18,'$']]);break;
      default:{
        const pairs={half:[over(2),plus(-shift)],add:[times(mul),plus(shift)],take:[times(mul),plus(-shift)],
          single:[plus(s.inc?shift:-shift)],age:[times(mul),plus(shift)],score:[times(p),plus(-d*wron)]};
        const ops=pairs[k];
        if(s.reverse)ops.reverse();
        z=formula('x',F(k==='score'?correct*p-d*wron:end),ops,[]);
      }
    }
    const path=walk(z.output,z.ops,!z.forward);
    return {...z,path,answer:path.at(-1)};
  }
  function trial(s,initialValue=F(s.trial)){
    const path=walk(initialValue,model(s).ops);
    const count=!s.metres&&!['score','age'].includes(s.kind);
    const error=path.findIndex(([n,d])=>s.kind!=='score'&&(n<0n||count&&d!==1n));
    return {path,error};
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={initial,model,walk,trial};return;}
  const {T}=root.S1FoundationUI,v=R.variable,frac=R.fraction;
  const sign=n=>String(n).replace('-','−');
  const num=x=>Array.isArray(x)?R.number(...x.map(Number)):sign(x);
  const par=x=>(Array.isArray(x)?x[0]<0n||x[1]!==1n:x<0)?'('+num(x)+')':num(x);
  const math=x=>'<span class="math">'+x+'</span>';
  const row=x=>'<div class="rev42-row">'+x+'</div>';
  const label=x=>'<small>'+x+'</small>';
  const press=on=>'aria-pressed="'+!!on+'"';
  const btn=(key,text,props='')=>'<button type="button" data-rev="'+key+'" '+props+'>'+text+'</button>';
  const card=(key,text,cl='',target=key)=>btn(key,text,'class="rev42-card '+cl+'" data-object="'+key+'" data-receiver="'+target+'"');
  const arr=(lo,hi)=>Array.from({length:hi-lo+1},(_,i)=>lo+i);
  const option=(key,text,current)=>'<option value="'+key+'" '+(key===current?'selected':'')+'>'+text+'</option>';
  const opText=(step,back)=> (back?inverse[step.sign]:step.sign)+' '+par(step.value);
  function written(ops,start,numeric=false){
    return ops.reduce((part,step,i)=>{
      const {sign:op,value:a}=step;
      if(op==='÷')return frac(part,a);
      if(op==='×'){
        if(numeric)return (i?'('+part+')':part)+' × '+par(a);
        const coeff=a===1?'':a===-1?'−':num(a);
        return coeff+(i?'('+part+')':part);
      }
      return part+' '+op+' '+a;
    },start);
  }
  const newPanel=kind=>({s:initial(kind),past:[],future:[],view:{}});
  const states={formulas:newPanel('line'),events:newPanel('half')};
  let key,host,panel,s,view,drag,stopCards,problem,controller;
  function field(k,title,lo,hi,format=null,keep=()=>true){
    return '<label class="rev42-field">'+title+'<select data-rev-field="'+k+'">'+
      arr(lo,hi).filter(keep).map(n=>option(n,format?format(n):sign(n),s[k])).join('')+'</select></label>';
  }
  function range(k,title,lo,hi){
    return '<label class="rev42-range">'+title+'<input type="range" min="'+lo+'" max="'+hi+'" step="1" value="'+s[k]+
      '" data-rev-field="'+k+'" data-guide="'+k+'"><strong>'+num(s[k])+'</strong></label>';
  }
  const linked=z=>isEvent(s.kind)?s.slots.length===z.ops.length:s.placed.length===z.cards.length;
  const showing=z=>view.sub??linked(z);
  const toggle=(k,z,e)=>btn('toggle:'+k,T(z,e),press(k==='sub'?showing(model(s)):view[k]));
  function head(){
    const opts=Object.entries(titles[key]).map(([id,pair])=>option(id,T(...pair),s.kind)).join('');
    return '<div class="rev42-head" data-classroom-activity="reverse-'+s.kind+'"><select data-rev-field="kind" aria-label="'+T('例子','Example')+'">'+opts+'</select>'+
      row(btn('undo',T('復原','Undo'),panel.past.length?'':'disabled')+
          btn('redo',T('重做','Redo'),panel.future.length?'':'disabled')+btn('reset',T('重設','Reset')))+'</div>';
  }
  function opRoute(z,events=false){
    const steps=z.ops.map((op,i)=>card('op:'+i,opText(op,false),'math'+(done(i,z)?' rev42-done':''))).join(' → ');
    const id=z.forward?'next':'back';
    const tray=btn(id,(z.forward?T('順算','Forward'):T('逆推','Undo operation'))+' '+(s.back?math(num(z.path[s.back])):'□'),
      'data-receiver="back" class="rev42-target"');
    const eq=events?'':card('whole',math(substitute(z)),'rev42-whole');
    return (eq?row(eq):'')+row(steps+' '+tray)+label(z.forward?T('點運算卡或拖至順算框，先做哪一步？','Tap an operation or drag it into the forward box.'):
      T('點運算卡或拖至逆推框，先撤去哪一步？','Tap an operation or drag it to undo the outer step.'))+
      (s.back?trace(z,s.back):'');
  }
  function done(i,z){return z.forward?i<s.back:i>=z.ops.length-s.back;}
  function trace(z,n){
    const index=i=>z.forward?i:z.ops.length-1-i;
    return '<div class="rev42-calcs">'+arr(0,n-1).map(i=>{
      const last=i===z.ops.length-1,step=z.ops[index(i)];
      const subject=last?v(z.target):z.forward?'':written(z.ops.slice(0,index(i)),v(z.target));
      const relation=s.kind==='circle'?' ≈ ':' = ';
      return '<div>'+math((subject?subject+relation:'')+num(z.path[i])+' '+opText(step,!z.forward)+' = '+num(z.path[i+1]))+'</div>';
    }).join('')+'</div>';
  }
  function substitute(z){
    const lhs=z.forward?v(z.target):num(z.output);
    return lhs+(s.kind==='circle'?' ≈ ':' = ')+written(z.ops,z.forward?par(z.output):v(z.target),z.forward);
  }
  function answer(z){
    const k=s.kind,rel=k==='circle'?' ≈ ':' = ';
    let value=num(z.answer)+(z.unit?' '+z.unit:'');
    let extra='';
    if(isEvent(k)){
      value+=k==='age'?T(' 歲',' years'):k==='score'?T(' 題答對',' correct'):s.metres?' m':T(' 件',' items');
      if(k==='score')extra=T('共答 '+(s.correct+s.wron)+' 題','Attempted '+(s.correct+s.wron)+' questions');
      else if(k!=='age'){
        const check=trial(s,z.answer);
        if(check.path.some(([n])=>n<0n))return warning(math(v('x')+' = '+num(z.answer))+'　'+
          T('原量是負數，件數和長度都不可能。試減少增加量或提高最後的數量。','Neither a count nor a length can start below zero. Add less or increase the final amount.'));
        if(check.error!==-1)return warning(T('這個次序下無法用整件計算。改用長度，看看分數能否成立。','A whole number of items is needed at every step. Try lengths to allow fractions.'));
      }
    }
    if(k==='profit')value+=T(' 件',' items');
    const test=z.forward?z.output:z.answer;
    const check=k==='circle'?'2π × '+par(test)+' ≈ '+num(z.output)+' cm':
      written(z.ops,par(test),true)+' = '+num(z.forward?z.answer:z.output);
    return '<div class="rev42-answer" aria-live="polite">'+math(v(z.target)+rel+value)+
      (extra?'<div>'+extra+'</div>':'')+'<div>'+label(T('驗算','Check'))+'　'+math(check)+'</div></div>';
  }
  const warning=text=>'<div role="status" class="rev42-warning">'+text+'</div>';

  function shape(){
    const {kind:k,base,side,h,w,radius,shear}=s;
    if(k==='circle'){
      const r=3*radius;
      return '<svg class="rev42-shape" viewBox="0 0 380 210" aria-label="'+T('圓心到圓周','Centre to circumference')+'">'+
        '<circle cx="190" cy="105" r="'+r+'" class="rev42-outline"/>'+
        '<path d="M190 105h'+r+'" stroke="#805321" stroke-width="4"/><circle cx="190" cy="105" r="4" fill="#112938"/>'+
        '<text x="160" y="108" class="math-label">O</text><text x="190" y="91" class="math-label">r</text></svg>';
    }
    const slant=k==='para'||k==='base',b=slant?base:side,t=k==='rect'?w:h;
    // Fit the largest shear of this case, so moving the top never rescales a side.
    const scale=Math.min(328/(b+(slant?2*maxShift():0)),118/t);
    const x=190-b*scale/2,y=108+t*scale/2,x2=380-x,top=y-t*scale,off=slant?shear*scale:0;
    const mid=190+off,foot=k==='triangle'?190:mid;
    const outline=k==='triangle'?'L190 '+top:'L'+(x2+off)+' '+top+'H'+(x+off);
    const mark=Math.min(10,t*scale/2,b*scale*.22);
    const baseLabel=slant?(k==='para'?'(2x + 1) cm':'b'):(k==='rect'?'l':'b = '+side+' cm');
    const labelX=slant?mid+(mid>190?-93:93):190;
    return '<div class="rev42-figure"><svg viewBox="0 0 380 210" aria-label="'+T(...titles.formulas[k])+'">'+
      '<path class="rev42-outline" d="M'+x+' '+y+'H'+x2+outline+'Z"/>'+
      (k==='rect'?'':'<path d="M'+foot+' '+top+'V'+y+'h'+mark+'v-'+mark+'h-'+mark+'" stroke="#6742a6" stroke-width="2.5" fill="none"/>')+
      '<text x="190" y="'+(y+28)+'" class="math-label">'+baseLabel+'</text>'+
      '<text x="'+labelX+'" y="'+(top-10)+'" class="math-label">'+(slant?'h = '+h+' cm':k==='rect'?'w = '+w+' cm':'h')+'</text></svg>'+
      (slant?btn('slide','↔','class="rev42-grip" data-guide="shear" data-scale="'+scale+'" style="left:'+mid/3.8+'%;top:'+top/2.1+'%" aria-label="'+T('平移上底','Slide the top edge')+'"'):'')+'</div>';
  }
  const maxShift=()=>Math.floor(s.base*.4);
  function thermometer(){
    const x=f=>40+(f+40)*2;
    const show=view.steps||view.answer||s.back;
    const celsius=(s.heat-32)*5/9;
    const marker=view.answer&&Number.isInteger(celsius)?num(celsius):'?';
    const ticks=arr(-8,22).map(j=>'<path d="M'+x(j*5)+' 51v'+(j%4?8:15)+'"/>'+
      (j%4?'':'<text x="'+x(j*5)+'" y="86">'+num(j*5)+'</text>')).join('');
    return '<div class="rev42-temperature"><svg viewBox="0 0 380 140" aria-hidden="true">'+
      '<rect x="40" y="40" width="300" height="10" rx="5" fill="#cfdedb"/><rect x="40" y="40" width="'+(x(s.heat)-40)+'" height="10" rx="5" fill="#14786d"/>'+
      '<g class="math-label"><text x="20" y="50">°F</text>'+ticks+
      '<path d="M'+x(s.heat)+' 50V68"/><text x="'+x(s.heat)+'" y="128">'+marker+' °C</text>'+
      (show?'<path d="M'+x(32)+' 36V93" stroke-dasharray="4 3"/><text x="'+x(32)+'" y="108">0 °C</text>':'')+'</g></svg>'+
      btn('temp',num(s.heat)+' °F','data-guide="heat" class="rev42-grip" style="left:'+x(s.heat)/3.8+'%;top:19%" aria-label="'+T('拖動溫度','Drag temperature')+'"')+'</div>'+
      (show?math('Δ'+v('F')+' = '+num(s.heat)+' − 32 = '+num(s.heat-32)+' °F'):'');
  }
  function formulaFace(z){
    const slot=id=>btn('slot:'+id,v(id),'data-receiver="slot:'+id+'" class="rev42-slot '+
      (id===z.target?'rev42-seek':s.placed.includes(id)?'rev42-in':'')+'"');
    const first=slot(z.forward?'y':z.cards[0][0]);
    const right={
      line:()=>written(z.ops,slot('x')),temp:()=>frac('9'+slot('C'),5)+' + 32',
      para:()=>'(2'+slot('x')+' + 1)'+slot('h'),base:()=>slot('b')+slot('h'),
      triangle:()=>frac(slot('b')+slot('h'),2),rect:()=>'2('+slot('l')+' + '+slot('w')+')',
      circle:()=>'2π'+slot('r'),profit:()=>'12'+slot('n')+' − 18'
    };
    const cards=z.cards.map(([id,value,unit])=>card('put:'+id,v(id)+' = '+(unit==='$'?'$':'')+num(value)+(unit==='$'?'':' '+unit),
      'math'+(s.placed.includes(id)?' rev42-in':''))).join('');
    const marked=card('seek','? '+v(z.target),'rev42-unknown math');
    return '<div class="rev42-formula math">'+first+' = '+right[s.kind]()+'</div>'+
      row(cards+marked)+
      label(s.kind==='line'?T('拖問號換所求，點數值卡代入或取回。','Drag ? to change the unknown. Tap the value to place or remove it.'):
        T('把已知量拖到同名字母，或點值卡代入。','Match each card to its letter or tap to substitute.'));
  }
  function formulas(z){
    const {kind:k,base,h,side,w}=s;
    let title,inputs='',image='';
    const cm=n=>n+' cm',area=n=>n+' cm²';
    if(k==='line'){
      title=T('把同一個數給另一個字母，結果相同嗎？','Same number, different variable. Same result?');
      inputs=row(btn('target:y',T('求 y','Find y'),press(z.forward))+btn('target:x',T('求 x','Find x'),press(!z.forward)))+
        range('known',v(z.cards[0][0]),-30,30)+row(field('a',T('係數','Coefficient'),-9,9,null,n=>n!==0)+field('b',T('常數','Constant'),-12,12));
    }else if(k==='temp'){
      title=T('華氏刻度要先移走多少，才對準攝氏零度？','What offset lines up the two zeros?');
      image=thermometer();
      inputs=field('heat',T('華氏','Fahrenheit'),-40,110,n=>sign(n)+' °F');
    }else if(k==='profit'){
      title=T('先補回固定成本，還是先除以單價？','Restore the cost or divide by the unit price first?');
      inputs=field('units',T('利潤','Profit'),1,30,n=>'$'+sign(n*12-18))+label(T('每件售 12 元，總成本 18 元。','Each item sells for $12. Total cost is $18.'));
    }else{
      image=shape();
      if(k==='para'||k==='base'){
        title=T('平移上底，所求的量會變嗎？','Slide the top edge. Does the unknown change?');
        inputs=row(field('base','A',k==='para'?3:1,30,n=>area(n*h),n=>k==='base'||n%2===1)+field('h','h',1,30,cm))+
          label(T('拖動上底的箭嘴，保持底和高不變。','Move the arrow while keeping base and height fixed.'));
      }else if(k==='triangle'){
        title=T('已知三角形面積，怎樣還原底與高的積？','How can you recover base times height from the area?');
        inputs=row(field('h','A',1,30,n=>area(n*side/2))+field('side','b',1,30,cm));
      }else if(k==='rect'){
        title=T('周界的一半代表哪兩條邊？','Which two sides make half the perimeter?');
        inputs=row(field('side','P',w,30,n=>cm(2*(w+n)))+field('w','w',1,side,cm));
      }else{
        title=T('由圓周求半徑，應先除去哪個因數？','How can we isolate the radius?');
        inputs=field('radius','P',1,30,n=>(n%7?44*n+'/7':44*n/7)+' cm')+
          label(T('依題設使用近似值','Use the stated approximation')+'　'+math('π ≈ '+frac(22,7)));
      }
    }
    const board=image+formulaFace(z)+(showing(z)?opRoute(z):'');
    return [board,'<h2>'+title+'</h2>'+inputs+row(toggle('sub','代入已知','Substitute'))];
  }

  function eventName(op,say=T){
    const {value:n,sign:opSign}=op;
    if(s.kind==='score')return opSign==='×'?say('每對一題加 '+s.p+' 分','+'+s.p+' per correct'):
      say('每錯一題扣 '+s.d+' 分','−'+s.d+' per error');
    if(s.kind==='age')return opSign==='×'?say('現時的 '+n+' 倍',n+' times as old'):say(n+' 年後',n+' years later');
    if(opSign==='÷')return say('對半分','halve');
    if(opSign==='×')return say('變為 '+n+' 倍','multiply by '+n);
    return (opSign==='+'?say('增加 ','add '):say('取走 ','remove '))+n+(s.metres?' m':say(' 件',' items'));
  }
  function eventTrial(){
    const {path,error}=trial(s),age=s.kind==='age',score=s.kind==='score';
    const values=path.map(([n,d])=>Number(n)/Number(d));
    const stop=error===-1?values.length:error;
    const bound=Math.max(...values.slice(0,stop).map(Math.abs),1);
    const unit=i=>score?(i?T(' 分',' pts'):T(' 題答對',' correct')):age?T(' 歲',' yr'):s.metres?' m':T(' 件',' items');
    const bars=values.slice(0,stop).map((value,i)=>{
      const text=age?[T('甲現時','A now'),T('乙現時','B now'),T('乙將來','B later')]:
        score?[T('答對','Correct'),T('加分','Credit'),T('總分','Score')]:
        [T('原有','Start'),T('第一次後','After one'),T('最後','End')];
      const ops=model(s).ops,op=ops[i-1];
      const divisions=ops[i]?.sign==='÷'?2:op?.sign==='×'?op.value:1;
      const ruler='<span class="rev42-ruler"><b style="width:'+
        (Math.abs(value)*100/bound)+'%;--pieces:'+divisions+'" class="'+(value<0?'rev42-loss':'')+'"></b></span>'+
        math(sign(value)+unit(i));
      return '<div class="rev42-measure"><span>'+text[i]+'</span>'+
        (score&&!i?'<span></span>'+math(sign(value)+unit(i)):ruler)+'</div>';
    }).join('');
    const note=error!==-1?warning(values[error]<0?T('取走的比原有多，這步做不到。','There is not enough to take away.'):
      T(values[error-1]+' 件不能均分成兩組。換作長度試試。',values[error-1]+' items cannot split evenly. Try lengths.')):
      label(N.same(path.at(-1),model(s).output)?T('試值符合原題。','The trial fits the story.'):T('終點與題設不同。','The endpoint differs from the given value.'));
    return '<div class="rev42-trial">'+range('trial',T('試代','Try')+' x',1,60)+bars+note+'</div>';
  }
  function eventStory(z){
    const unit=s.metres?' m':T(' 件',' items'),k=s.kind;
    if(k==='score')return [
      T('每答對一題得 '+s.p+' 分，每錯一題扣 '+s.d+' 分。答錯 '+s.wron+' 題，得 '+num(z.output)+' 分。共答了多少題？',
        'Gain '+s.p+' for each correct answer and lose '+s.d+' per mistake. With '+s.wron+' wrong and '+num(z.output)+' points, how many were attempted?'),
      T('設答對的題數為 x，共答的題數為 x + '+s.wron+'。','Let x be the number correct. The number attempted is x + '+s.wron+'.'),
      num(z.output)+T(' 分',' pts')];
    if(k==='age')return [
      T('乙現時的年齡是甲的 '+s.mul+' 倍。'+s.shift+' 年後乙 '+s.end+' 歲。甲現時幾歲？',
        'B is '+s.mul+' times as old as A now. In '+s.shift+' years B will be '+s.end+'. How old is A now?'),
      T('設甲現時的年齡為 x 歲。','Let A be x years old now.'),s.end+T(' 歲',' yr')];
    const zh=z.ops.map(op=>eventName(op,(c,e)=>c)),en=z.ops.map(op=>eventName(op,(c,e)=>e));
    return [
      T((zh.length>1?'先':'')+zh.join('，再')+'，最後剩下 '+s.end+(s.metres?' m':' 件')+'。原有多少？',
        'First '+en.join(', then ')+'. '+s.end+(s.metres?' m':' items')+' remain. How much was there at first?'),
      s.metres?T('設原有繩長為 x 米。','Let the original length of rope be x m.'):T('設原有 x 件物品。','Let x be the initial number of items.'),s.end+unit];
  }
  function events(z){
    const k=s.kind,age=k==='age',score=k==='score',single=k==='single',fixed=age||score;
    const [story,definition,end]=eventStory(z);
    const complete=s.slots.length===z.ops.length;
    const actions=model({...s,reverse:false}).ops.map((op,i)=>card('event:'+i,eventName(op),'rev42-event')).join('');
    const dot=(id,html,cl='')=>btn('focus:'+id,html,press(view.focus===id)+' class="'+cl+'"');
    const route=z.ops.map((op,i)=>{
      const linked=s.slots.includes(i);
      return ' → '+(linked?card('link:'+i,eventName(op),'rev42-event rev42-in','place:'+i):
        btn('place:'+i,T('第 '+(i+1)+' 步','Step '+(i+1)),'class="rev42-empty" data-receiver="place:'+i+'"'));
    }).join('');
    const chain=row(dot('start',math(v('x')),'rev42-seek')+route+' → '+dot('end',math(end)));
    const eq=written(z.ops,v('x'))+' = '+num(z.output);
    const details=showing(z)?row(card('whole',math(eq),'rev42-whole'))+opRoute(z,true):'';
    const focus=view.focus==='start'?definition:view.focus==='end'?T('終點是題目給出的量。','The endpoint is given in the question.'):
      view.focus==='middle'?T('第一次之後的量','After the first change')+'　'+math(written(z.ops.slice(0,1),v('x'))):'';
    let board='<p class="rev42-story">'+story+'</p>'+(complete?'':row(actions)+
      label(single?T('拖或點選事件卡。','Drag or tap the event.'):T('拖到第一或第二步，也可依次點選。','Drag to either slot, or tap in order.')))+chain+
      (focus?'<p class="rev42-focus">'+focus+'</p>':'')+details+(view.trial?eventTrial():'');
    let inputs='',title;
    if(score){
      title=T('答對題數等於作答題數嗎？','Is every attempted answer correct?');
      inputs=row(field('p',T('每題得分','Credit'),1,6)+field('d',T('每題扣分','Penalty'),1,6)+field('wron',T('錯題數','Wrong'),0,5)+
        field('correct',T('總分','Score'),1,60,n=>sign(n*s.p-s.wron*s.d)));
    }else{
      title=age?T('過了這些年，誰的年齡才要加？','Whose age do we advance?'):
        single?T('原量比現在多還是少？','Was there more or less at first?'):
        T('調換兩步，原量相同嗎？','Swap the steps. Is the start the same?');
      const validEnd=n=>!age||n>s.shift&&(n-s.shift)%s.mul===0;
      inputs=(fixed?'':row(btn('items',T('計件','Items'),press(!s.metres))+btn('metres',T('長度','Length'),press(s.metres))+
        (single?btn('inc',s.inc?T('改為取走','Remove instead'):T('改為增加','Add instead')):
          btn('swap',T('調換兩步','Swap steps')))))+
        row(field('shift',age?T('年數','Years'):T('改變量','Change'),1,12)+
          (!single&&k!=='half'?field('mul',T('倍數','Factor'),2,5):'')+
          field('end',age?T('乙將來','B later'):T('最後','End'),1,age?100:60,null,validEnd));
    }
    inputs+=row(dot('start',T('設未知數','Define x'))+(!single?dot('middle',T('第一步後','After one')):'')+
      toggle('sub','列方程','Equation')+toggle('trial','試代','Try a value'));
    if(fixed){
      inputs+=row(score?toggle('wrong','只扣一次？','Deduct only once?'):toggle('wrong','先加年數？','Add years first?'));
      if(view.wrong){
        const wrong=score?math(written([operation('×',s.p),operation('−',s.d)],v('x'))):
          math(s.mul+'('+v('x')+' + '+s.shift+')');
        inputs+=score&&s.wron===1?'<div class="rev42-answer">'+wrong+'　'+T('只有一道錯題，剛好扣一次。','Exactly one mistake, so deduct once.')+'</div>':warning(wrong+'　'+(score?
          T('扣分要計 '+s.wron+' 次，共扣 '+s.d*s.wron+' 分。','Apply the penalty '+s.wron+' times. Deduct '+s.d*s.wron+' points in total.'):
          T('這樣把 '+s.shift+' 年算了 '+s.mul+' 次，乙只過了 '+s.shift+' 年。','This counts the '+s.shift+' years '+s.mul+' times. B ages only '+s.shift+' years.')));
      }
    }
    return [board,'<h2>'+title+'</h2>'+inputs];
  }


  function render(updateFocus=true){
    const z=model(s),[board,tools]=key==='events'?events(z):formulas(z);
    const focus=updateFocus&&host.contains(document.activeElement)&&document.activeElement.dataset;
    const selector=focus?.rev?'[data-rev="'+focus.rev+'"]':focus?.revField?'[data-rev-field="'+focus.revField+'"]':null;
    const evidence=row(toggle('steps',z.forward?'順算步驟':'逆推步驟',z.forward?'Calculation':'Working')+toggle('answer','答案與驗算','Answer & check'))+
      (view.steps&&(!showing(z)||s.back<z.ops.length)?trace(z,z.ops.length):'')+(view.answer?answer(z):'');
    host.innerHTML=head()+'<div class="rev42-grid"><div class="rev42-paper">'+board+
      (problem?warning(T(...problem)):'')+'</div><div class="rev42-tools">'+tools+evidence+'</div></div>';
    if(selector)host.querySelector(selector)?.focus({preventScroll:true});
  }
  function remember(previous){
    panel.past.push(previous);
    if(panel.past.length>80)panel.past.shift();
    panel.future=[];
  }
  function change(patch,clear=false){
    const previous=s;
    s=panel.s={...s,...patch};
    if(clear)view=panel.view={};
    if(patch.placed||patch.slots)delete view.sub;
    if(!drag)remember(previous);
    problem=null;
    render();
  }
  function error(zh,en){problem=[zh,en];render();}
  function edit(field,value){
    if(field==='kind'){
      s=panel.s=initial(value);view=panel.view={};panel.past=[];panel.future=[];problem=null;render();return;
    }
    if(s[field]===value)return;
    const patch={[field]:value};
    if(field==='base')patch.shear=Math.max(-Math.floor(.4*value),Math.min(Math.floor(.4*value),s.shear));
    if(s.kind==='age'&&['shift','mul'].includes(field)){
      const mul=patch.mul||s.mul,shift=patch.shift||s.shift;
      patch.end=Math.min((s.end-s.shift)/s.mul,Math.floor((100-shift)/mul))*mul+shift;
    }
    if(s.kind==='line'&&field==='b'&&(!value||!s.b))patch.back=0;
    change(patch);
  }
  function place(from,to){
    const actual=s.reverse?1-from:from;
    if(['age','score'].includes(s.kind)&&actual!==to){
      return error('先讀清楚所指的對象。請對照旁邊的錯式。','Check the subject of each change. Compare with the misconception alongside.');
    }
    const reverse=from!==to;
    const slots=reverse!==s.reverse?s.slots.map(i=>1-i):s.slots;
    change({reverse,slots:Array.from(new Set([...slots,to])),back:0});
  }
  function doStep(i){
    const z=model(s);
    const next=z.forward?s.back:z.ops.length-1-s.back;
    if(s.back===z.ops.length){change({back:0});return;}
    if(i!==undefined&&i!==next){
      return z.forward?error('先由已知量開始，從左至右順算。','Start with the given value and work forward.'):
        error('這一步仍在裏面。先撤去最外層的運算，整組保留。','This step is inside. Undo the outer operation and keep the group intact.');
    }
    if(!isEvent(s.kind)&&s.placed.length<z.cards.length)view.sub=true;
    if(isEvent(s.kind)&&s.slots.length<z.ops.length)view.sub=true;
    change({back:s.back+1});
  }
  function act(action){
    if(!action||drag)return;
    const [id,arg]=action.split(':'),z=model(s);
    problem=null;
    switch(id){
      case 'undo':case 'redo':{
        const [a,b]=id==='undo'?[panel.past,panel.future]:[panel.future,panel.past];
        if(!a.length)return;
        b.push(s);const prior=a.pop();
        if(prior.seek!==s.seek)view=panel.view={};
        s=panel.s=prior;break;
      }
      case 'reset':return edit('kind',s.kind);
      case 'toggle':view[arg]=arg==='sub'?!showing(z):!view[arg];break;
      case 'focus':view.focus=view.focus===arg?'':arg;break;
      case 'slot':
        if(arg===z.target)return act('seek');
        return act('put:'+arg);
      case 'put':{
        const put=s.placed.includes(arg)?s.placed.filter(i=>i!==arg):s.placed.concat(arg);
        return change({placed:put,back:0});
      }
      case 'seek':
        if(s.kind!=='line')return error('問號標示所求的量。把已知量放在其餘位置。','The question mark identifies the unknown. Place the given values in the other slots.');
        return act('target:'+(s.seek==='x'?'y':'x'));
      case 'target':
        if(arg!==s.seek)return change({seek:arg,placed:[],back:0},true);
        break;
      case 'op':return doStep(+arg);
      case 'link':return change({slots:s.slots.filter(i=>i!==+arg),back:0});
      case 'event':{
        const to=z.ops.findIndex((_,i)=>!s.slots.includes(i));
        if(to!==-1)return place(+arg,to);
        break;
      }
      case 'place':return place(s.reverse?1-(+arg):+arg,+arg);
      case 'whole':case 'next':case 'back':return doStep();
      case 'items':case 'metres':return edit('metres',id==='metres');
      case 'swap':return change({reverse:!s.reverse,slots:[0,1],back:0});
      case 'inc':return change({inc:!s.inc,back:0});
      case 'slide':return edit('shear',s.shear>=maxShift()?-maxShift():s.shear+1);
      case 'temp':return edit('heat',s.heat>=110?-40:s.heat+1);
    }
    render();
  }
  function accepts(from,to){
    if(to==='back')return /^(op:|link:|whole)/.test(from);
    if(to.startsWith('slot:'))return from==='seek'||from.startsWith('put:');
    return to.startsWith('place:')&&/^(event:|link:)/.test(from);
  }
  function drop(from,to){
    if(!accepts(from,to))return;
    const [id,arg]=from.split(':'),dest=to.split(':')[1];
    if(to==='back')return doStep(id==='whole'?undefined:+arg);
    if(id==='seek'){
      if(s.kind==='line')return act('target:'+dest);
      if(model(s).target!==dest)return error('這一格已有已知量，先找出所求字母。','This is a given value. Locate the unknown instead.');
      return;
    }
    if(id==='put'){
      if(arg!==dest){
        const unit=model(s).cards.find(([letter])=>letter===arg)[2];
        return error(arg+' '+unit+' 只可代入 '+arg+'，不可放進 '+dest+'。',arg+' '+unit+' replaces '+arg+', not '+dest+'.');
      }
      if(!s.placed.includes(arg))act(from);
      return;
    }
    if(id==='link'&&arg===dest)return;
    place(id==='link'&&s.reverse?1-(+arg):+arg,+dest);
  }
  const bounds=(value,min,max)=>Math.min(max,Math.max(min,Math.round(value)));
  function start(e){
    const node=e.target.closest('[data-guide]');
    if(!node||drag||!e.isPrimary||e.button!==0)return;
    const field=node.dataset.guide;
    const custom=field==='shear'||field==='heat';
    const box=(custom?node.parentElement:node).getBoundingClientRect();
    const lo=custom?field==='heat'?-40:-maxShift():Number(node.min);
    const hi=custom?field==='heat'?110:maxShift():Number(node.max);
    const rate=custom?380/box.width/(Number(node.dataset.scale)||2):(hi-lo)/(box.width-18);
    drag={id:e.pointerId,field,lo,hi,x:custom?e.clientX:box.left+9,rate,
      initial:custom?s[field]:lo,prior:s};
    host.setPointerCapture(e.pointerId);e.preventDefault();
    if(!custom)move(e);
  }
  function move(e){
    if(e.pointerId!==drag?.id)return;
    const {field,initial,x,lo,hi,rate}=drag;
    edit(field,bounds(initial+(e.clientX-x)*rate,lo,hi));
  }
  function finish(e,cancel=false){
    if(!drag||e&&drag.id!==e.pointerId)return;
    const {prior,field,id}=drag;drag=null;
    if(host.hasPointerCapture(id))host.releasePointerCapture(id);
    if(cancel)s=panel.s=prior;
    else if(prior[field]!==s[field])remember(prior);
    render(false);
  }
  function cancel(){stopCards?.();finish(null,true);}
  function unmount(){
    if(!host)return;
    cancel();controller.abort();host.remove();host=null;
  }
  function mount(container,selected){
    unmount();
    key=selected;panel=states[key];s=panel.s;view=panel.view;problem=null;
    host=document.createElement('section');host.className='rev42';container.append(host);
    controller=new AbortController();
    const on=(node,name,fn)=>node.addEventListener(name,fn,{signal:controller.signal});
    stopCards=root.AlgebraDrag.connect(host,{target:accepts,drop});
    on(host,'click',e=>act(e.target.closest('[data-rev]')?.dataset.rev));
    on(host,'change',e=>{
      const id=e.target.dataset.revField;
      if(id&&!drag)edit(id,id==='kind'?e.target.value:Number(e.target.value));
    });
    on(host,'input',e=>{if(e.target.type==='range'&&!drag)edit(e.target.dataset.revField,Number(e.target.value));});
    on(host,'pointerdown',start);on(host,'pointermove',move);
    on(host,'pointerup',e=>finish(e));
    for(const name of ['pointercancel','lostpointercapture'])on(host,name,e=>{if(e.target===host)finish(e,true);});
    on(document,'foundation-language',()=>{cancel();render();});
    on(document,'keydown',e=>{
      if(e.key==='Escape'&&(drag||host.querySelector('.drag-source'))){
        e.preventDefault();cancel();render();return;
      }
      if(!host.contains(e.target)||!e.target.dataset.guide||e.target.type==='range'||!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      const field=e.target.dataset.guide,step=e.key==='ArrowLeft'?-1:1;
      edit(field,field==='heat'?bounds(s.heat+step,-40,110):bounds(s.shear+step,-maxShift(),maxShift()));
    });
    render(false);
  }
  root.ReverseApplications={mount,unmount};
})(globalThis);
