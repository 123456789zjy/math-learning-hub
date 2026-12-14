(function(root){
  'use strict';
  // Stable part IDs travel with the quantities, even when two values happen to coincide.
  const charged=id=>['fee','cash','pay'].includes(id);
  const ratio=id=>id==='ratio'||id==='ratio-test';
  const challenge=id=>id.endsWith('-test');
  const variable=id=>id==='cash'?'price':id==='pay'?'hours':'people';
  function fresh(id){
    return {id, a:id==='ratio-test'?4:ratio(id)||id==='cash'?3:2,
      b:id==='cash'?8:5,gap:id==='diff-test'?5:4,
      qty:id==='cash'?24:id==='ratio-test'?6:7,short:id==='diff-test'?13:10,
      role:null,tokens:[],slots:[null,null,null,null],reverse:false,answer:'',checked:false,
      trial:1,showTrial:false,perUnit:false,cashSign:null,level:0};
  }
  function amounts(s){
    const {id,a,b,gap,qty}=s;
    if(charged(id)){
      // -1 is the additional non-integral headcount example. Never round its solution.
      const total=b+(qty===-1?7*a+1:a*qty);
      return {short:b,long:total-b,total,wanted:(total-b)/a};
    }
    const short=ratio(id)?qty:s.short;
    const long=ratio(id)?a*short:short+gap;
    return {short,long,total:short+long,wanted:challenge(id)?short:long};
  }
  function trialCost({a,b,trial,perUnit}){
    return (a+(perUnit?b:0))*trial+(perUnit?0:b);
  }
  function relation(s){
    const key=s.tokens.join(' ');
    if(!s.role||!(charged(s.id)?s.role===variable(s.id):['short','long'].includes(s.role)))return false;
    if(!charged(s.id)&&!ratio(s.id)){
      return s.role==='short'?(key==='x plus gap'||key==='gap plus x'):key==='x minus gap';
    }
    return s.role==='long'?key==='x divide rate':(key==='rate times x'||key==='x times rate');
  }
  function structure([a,op,b,c]){
    const parts=(p,q)=>(p==='short'&&q==='long')||(p==='long'&&q==='short');
    return op==='plus'&&parts(a,b)&&c==='total'||op==='minus'&&a==='total'&&parts(b,c);
  }
  function valid(s){return structure(s.slots)&&relation(s);}
  const api={fresh,amounts,trialCost,relation,structure,valid};
  if(typeof module!=='undefined'&&module.exports){module.exports=api;return;}

  const {T}=S1FoundationUI, R=MathRenderer, X=R.variable('x');
  const math=text=>'<span class="math">'+text+'</span>';
  const press=on=>'aria-pressed="'+!!on+'"';
  const button=(key,content,attrs='')=>'<button type="button" data-model="'+key+'" '+attrs+'>'+content+'</button>';
  const label=name=>'aria-label="'+R.escape(name)+'"';
  const row=(html,cls='')=>'<div class="rc-row '+cls+'">'+html+'</div>';
  const money=n=>'$'+n;
  const choices=[['fee','定額與人數','Fixed fee'],['diff','相差','Difference'],['ratio','倍數','Multiples'],
    ['cash','購票找續','Ticket change'],['pay','底薪與時薪','Hourly pay'],['trees','樹高相差','Tree heights']];
  const memory=new Map(), recent={fees:'fee',ribbons:'diff'};
  let host, board, s, pick, cancelDrag, main, focusPart, sliding;
  const isCharge=()=>charged(s.id), isRatio=()=>ratio(s.id), isTest=()=>challenge(s.id);
  const each=()=>s.id==='pay'?T('每小時','Per hour'):T('每人','Per person');
  const single=()=>s.id==='cash'?T('找續','Change'):s.id==='pay'?T('底薪','Base pay'):T('固定費','Fixed fee');
  const partNames=()=>isCharge()?{
    short:single(),long:s.id==='cash'?T('票款','Ticket cost'):s.id==='pay'?T('按時酬金','Hourly earnings'):T('按人費','Group charge'),
    total:s.id==='cash'?T('付出','Paid'):s.id==='pay'?T('總薪酬','Total pay'):T('總費用','Total cost')
  }:{short:s.id==='trees'?T('甲樹','Tree A'):T('甲帶','Ribbon A'),
     long:s.id==='trees'?T('乙樹','Tree B'):T('乙帶','Ribbon B'),total:T('合共','Total')};
  const unit=()=>s.id==='trees'?'m':'cm';
  const question=()=>isCharge()?s.id==='cash'?T('每張票價（元）','Ticket price ($)'):
    s.id==='pay'?T('工作時數','Hours worked'):T('參加人數','Participants'):
    partNames()[isTest()?'short':'long']+' ('+unit()+')';
  const dimensions=()=>isCharge()?s.id==='cash'?T('元','dollars'):s.id==='pay'?T('小時','hours'):T('人','people'):unit();
  function statement(){
    const {total}=amounts(s), {a,b,id,gap}=s;
    if(id==='fee')return T('每人 $'+a+'，另收固定費 $'+b+'。合共 $'+total+'，有多少人參加？',
      'Each person pays $'+a+'. One fixed fee of $'+b+' brings the total to $'+total+'. How many people joined?');
    if(id==='cash')return T('付 $'+total+' 買 '+a+' 張同價門票，找回 $'+b+'。每張多少元？',
      'You pay $'+total+' for '+a+' identical tickets and get $'+b+' back. What does one ticket cost?');
    if(id==='pay')return T('底薪 $'+b+'，另加每小時 $'+a+'。共得 $'+total+'，工作了多少小時？',
      'Base pay is $'+b+' plus $'+a+' per hour. You earned $'+total+'. How many hours did you work?');
    const z=id==='trees'?'樹高':'帶長', en=id==='trees'?'trees':'ribbons';
    const zhRel=isRatio()?'乙是甲的 '+a+' 倍。':isTest()?'甲比乙短 '+gap+' cm。':'乙比甲'+(id==='trees'?'高':'長')+' '+gap+' '+unit()+'。';
    const enRel=isRatio()?'B is '+a+' times as long as A.':isTest()?'A is '+gap+' cm shorter than B.':
      'B is '+gap+' '+unit()+' '+(id==='trees'?'taller':'longer')+' than A.';
    return T((id==='trees'?'兩棵樹高':'兩條帶長')+'合共 '+total+' '+unit()+'。'+zhRel+'求'+(isTest()?'甲':'乙')+z+'。',
      'The two '+en+' measure '+total+' '+unit()+' in total. '+enRel+' Find the '+(id==='trees'?'height':'length')+' of '+(isTest()?'A':'B')+'.');
  }
  function prompt(){
    if(isTest())return T('先表示另一條帶，再列方程，最後核對所求。','Express the other length, build an equation and check the requested quantity.');
    if(s.id==='cash')return T('手上的錢是付出的、用去的，還是找回的？','Which amount was handed over, spent or returned?');
    if(s.id==='fee')return T('兩人一起參加，哪一筆要付兩次？','If two people join, which charge repeats?');
    if(s.id==='pay')return T('同樣的收費結構，現在未知數的單位是甚麼？','What unit does the unknown have now?');
    if(s.id==='trees')return T('換成樹高，先找出哪棵較高。','Which tree is taller?');
    if(isRatio())return T('若以乙作未知數，一份會怎樣表示？','If B is the unknown, how can we show one part?');
    return T('甲比乙短 '+s.gap+' cm，表示另一條時一定要減嗎？','A is '+s.gap+' cm shorter. Must we subtract to express the other length?');
  }
  const active=id=>pick===id?'rc-picked':'';
  function card(id,html,cls='',attrs=''){
    return button(id,html,'class="rc-grab '+cls+' '+active(id)+'" data-object="'+id+'" '+press(pick===id)+' '+attrs);
  }
  function zone(id,html,cls='',attrs=''){
    return button(id,html,'data-receiver="'+id+'" class="rc-landing '+cls+'" '+attrs);
  }
  function settings(){
    const {id,a,b}=s;
    const select=(key,text,items,value)=>'<label>'+text+'<select data-parameter="'+key+'">'+
      items.map(([k,v])=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
    const range=(key,text,lo,hi)=>'<label><span>'+text+' <b data-rc-num="'+key+'">'+s[key]+'</b></span>'+
      '<input type="range" data-parameter="'+key+'" min="'+lo+'" max="'+hi+'" value="'+s[key]+'"></label>';
    const list=choices.map(([key,z,en],i)=>[i,T(z,en)]).filter(([i])=>charged(choices[i][0])===isCharge());
    const mode=select('mode',T('情境','Context'),list,choices.findIndex(([k])=>k===id.replace('-test','')));
    const k=isCharge()||isRatio()?'qty':'short', bills=[];
    for(let i=1;i<=(id==='cash'?50:20);i++){
      const total=amounts({...s,[k]:i}).total;
      bills.push([i,isCharge()?money(total):total+' '+unit()]);
      if(id==='fee'&&i===7)bills.push([-1,money(b+7*a+1)]);
    }
    const adjust=isCharge()?range('a',id==='cash'?T('票數','Tickets'):each()+' ($)',2,id==='cash'?8:10)+
      range('b',single()+' ($)',id==='cash'?0:1,id==='cash'?20:12):
      isRatio()?range('a',T('乙是甲的幾倍','B as a multiple of A'),2,10):range('gap',T('相差','Difference')+' ('+unit()+')',1,12);
    const total=select(k,partNames().total,bills,s[k]);
    const transfer=!isCharge()&&id!=='trees'?button(isRatio()?'ratio-challenge':'transfer',isTest()?T('返回示範','Back to demo'):T('遷移挑戰','Transfer task'),press(isTest())):'';
    return '<div class="rc-settings">'+mode+(isTest()?'':adjust+total)+transfer+'</div>';
  }
  function history(){
    return row(button('undo',T('復原','Undo'),board.past.length?'':'disabled')+
      button('redo',T('重做','Redo'),board.future.length?'':'disabled')+
      button('reset',T('重設','Reset')),'rc-history');
  }
  const assigned=()=>s.role===null?(isCharge()?variable(s.id):'short'):s.role;
  const other=()=>isCharge()||s.role==='short'?'long':'short';
  function letX(){
    if(isCharge()){
      const x=math(X);
      if(s.id==='pay')return T('設工作時數為 '+x+' 小時。','Let '+x+' be the number of hours worked.');
      if(s.id==='cash')return T('設每張票價為 '+x+' 元。','Let '+x+' be the price of one ticket in dollars.');
      return T('設參加人數為 '+x+' 人。','Let '+x+' be the number of participants.');
    }
    const k=assigned()==='short';
    return T('設'+(k?'甲':'乙')+(s.id==='trees'?'樹高':'帶長')+' '+math(X)+' '+unit()+'。','Let '+(k?'A':'B')+' measure '+math(X)+' '+unit()+'.');
  }
  const tokenMap=()=>({x:X,gap:s.gap,rate:s.a,plus:'+',minus:'−',times:'×',divide:'÷',pooled:'('+s.b+' + '+s.a+')'});
  function term(){
    const tokens=tokenMap();
    if(relation(s)&&(isCharge()||isRatio()))return s.role==='long'?R.fraction(X,s.a):s.a+X;
    return s.tokens.map(k=>tokens[k]).join(' ');
  }
  function parts(){
    const {total}=amounts(s), names=partNames(), values={plus:'+',minus:'−',zero:'0',total:String(total),gap:String(s.gap)};
    for(const k of ['short','long']){
      if(k==='short'&&isCharge())values[k]=String(s.b);
      else if(s.role===k)values[k]=X;
      else if(s.role&&s.tokens.length)values[k]=!isCharge()&&!isRatio()?'('+term()+')':term();
      else values[k]=names[k];
    }
    return values;
  }
  function receipt(){
    const {id,b,a,perUnit,cashSign}=s, {total}=amounts(s), cash=id==='cash';
    const tag=card('fixed',math('$'+b),'rc-stamp',label(single()+' $'+b));
    const names=partNames(), entry='ribbon:'+variable(id);
    const target=zone(entry,question()+' &nbsp;'+math(s.role?X:'□'),'rc-unknown');
    const assign=card('setx',T('設','Assign')+' '+math(X),'rc-variable');
    const marked=!isTest()&&missingCharge()?' rc-mark':'';
    const slip='<div class="rc-slip bar-model">'+
      '<section data-receiver="once" class="rc-once'+marked+'"><strong>'+single()+'</strong>'+
      (perUnit?'<span>'+T('只計一次','Once only')+'</span>':tag)+'</section>'+
      '<section class="rc-ticket" data-receiver="each"><strong>'+(cash?T('門票','Tickets'):each())+'</strong>'+
      (cash?math(a)+' '+T('張','tickets'):math('$'+a))+(perUnit?tag:'')+'</section>'+
      '<section class="rc-bill" data-receiver="paid"><strong>'+names.total+'</strong>'+
      (cash?zone('paid',math('$'+total+(cashSign?' '+(cashSign==='minus'?'−':'+')+' $'+b:'')),'rc-paid'):math('$'+total))+'</section></div>';
    const ops=cash?row(button('cash-minus',T('扣回找續','Deduct change'),press(cashSign==='minus'))+
      button('cash-plus',T('加上找續','Add change'),press(cashSign==='plus')),'rc-center'):
      row(button(perUnit?'once':'each',perUnit?T('改為只收一次','Charge once'):T('試把定額貼到每份','Try charging each'))+
      button('trial',s.showTrial?T('收起試算','Close trial'):T('試算','Try a count'),press(s.showTrial)),'rc-center');
    let note='';
    if(cash&&cashSign)note=cashSign==='plus'?T('找續回到手上。為甚麼票款會高於付款？','You got money back. Could the tickets cost more than you handed over?'):
      T('從付款中取回 '+money(b)+'，餘下就是票款。','Take '+money(b)+' back from the amount paid. The rest is the ticket cost.');
    if(cash&&b===0&&cashSign)note=T('沒有找續，付款和票款相同。若找續多一元呢？','With zero change, paid and spent coincide. What if you received $1 back?');
    return slip+ops+(note?'<p>'+note+'</p>':'')+row(assign+target,'rc-center');
  }
  function trialPanel(){
    if(!s.showTrial||!isCharge()||s.id==='cash')return '';
    const {trial:n,a,b,perUnit}=s;
    const ticket=math('$'+a)+(perUnit?'<em>+ $'+b+'</em>':'');
    return '<div class="rc-trial"><label>'+T('另作試算','Trial only')+' · '+n+' '+dimensions()+
      '<input type="range" data-parameter="trial" min="1" max="20" value="'+n+'"></label>'+
      '<div class="rc-stack">'+Array.from({length:n},()=>'<span>'+ticket+'</span>').join('')+'</div>'+
      (perUnit?'':'<em>+ $'+b+'</em>')+math(' → $'+trialCost(s))+
      '<p>'+T('只計一次','Once only')+' '+math('$'+trialCost({...s,perUnit:false}))+'　'+T('每份都計','On each')+
      ' '+math('$'+trialCost({...s,perUnit:true}))+'</p></div>';
  }
  const full=()=>s.slots.every(Boolean);
  const graded=()=>!isTest()||s.checked;
  const missingCharge=()=>full()&&s.slots.includes('zero')&&!s.slots.includes('short');
  const repeated=()=>full()&&s.slots[0]===s.slots[2]&&['long','short'].includes(s.slots[0])&&s.slots[1]==='plus'&&s.slots[3]==='total';
  function ribbons(){
    const {short,long,total}=amounts(s), names=partNames();
    const first=isTest()?'long':'short', last=isTest()?'short':'long';
    const shortPct=short/long*100;
    const highlight=graded()&&(repeated()||full()&&s.slots.includes('gap'));
    const block=id=>{
      const message=s.role===id?X:s.role?term()||'□':'□';
      const whole=card('body:'+id,'<span style="width:'+(id==='short'?shortPct:100)+'%">'+
        (isRatio()&&id==='long'?'<i style="--segments:'+s.a+'"></i>':'')+'</span>',
        'rc-strip rc-'+id+(focusPart===id?' rc-outline':''),label(names[id])+' data-receiver="ribbon:'+id+'"');
      return '<div class="rc-band">'+zone('ribbon:'+id,names[id]+' '+math(message),'rc-bandname')+whole+'</div>';
    };
    const span=isRatio()?100:100-shortPct;
    const mark='<span class="rc-bracket" style="width:'+span+'%"></span>';
    const brace='<div class="rc-band"><span></span><div class="rc-delta">'+mark+card('span',
      isRatio()?T('分成 '+s.a+' 份','Split into '+s.a):s.gap+' '+unit(),
      'rc-stamp'+(highlight?' rc-mark':''))+'</div></div>';
    const pair='<div class="rc-pair"><div class="rc-lines">'+block(first)+brace+block(last)+'</div>'+
      '<div class="rc-brace"></div>'+card('body:total',names.total+'<br>'+math(total+' '+unit()),'rc-sum'+(focusPart==='total'?' rc-outline':''))+'</div>';
    return row(card('setx',T('設','Assign')+' '+math(X),'rc-variable')+
      '<span>'+(s.role?letX():T('拖到甲或乙，也可先選再放。','Drag to A or B, or select and place.'))+'</span>','rc-center')+
      pair+(s.role?'<small>'+(isRatio()?T('把分份標記拖到乙帶，或拖往甲帶。','Move the split marker onto B or A.'):
        T('把差段拖到甲帶接長，或拖到乙帶扣去。','Drop the difference on A to extend or B to trim.'))+'</small>':'');
  }
  function expression(){
    if(!s.role)return '';
    const keys=!isCharge()&&!isRatio()?['x','plus','minus','gap']:['x','times','divide','plus','minus','rate'];
    if(isCharge()&&s.id!=='cash')keys.push('pooled');
    const tokens=tokenMap(), tokenCards=keys.map(k=>card('ribtoken:'+k,math(tokens[k]),'rc-token')).join('');
    return '<div class="rc-expr">'+row(tokenCards,'rc-center')+
      row(zone('ribexpr',partNames()[other()]+' = '+math(term()||'□'),'rc-expression')+
        button('ribback',T('刪末項','Backspace'),s.tokens.length?'':'disabled')+
        (s.tokens.length===3?button('ribclear',T('清空','Clear')):''),'rc-center')+'</div>';
  }
  function equation(){
    const names=partNames(), vals=parts(), ids=['short','long','total','plus','minus'];
    if(isCharge()&&s.b!==0)ids.push('zero');
    else if(!isRatio()&&!isCharge())ids.push('gap');
    const slot=i=>zone('eqslot:'+i,math(vals[s.slots[i]]??'□'),'rc-box '+(i===1?'rc-op':''),
      label(T('第 '+(i+1)+' 格','Slot '+(i+1))+' '+(names[s.slots[i]]||s.slots[i]&&vals[s.slots[i]]||'□')));
    const eq=slot(0)+slot(1)+slot(2), sign=math('=');
    const blocks=ids.map(id=>{
      const desc=names[id]|| (id==='gap'?T('相差','Difference'):'');
      return card('ribterm:'+id,(desc&&vals[id]!==desc?'<small>'+desc+'</small>':'')+math(vals[id]),
        'rc-part rc-p-'+id);
    }).join('');
    return '<div class="rc-assembly">'+row('<strong>'+T('用三個量列式','Connect three quantities')+'</strong>'+
        button('swap-equation',T('左右對調','Swap sides')),'rc-between')+row(blocks,'rc-bank')+
      '<div class="rc-eq" data-model="equation-draft">'+(s.reverse?slot(3)+sign+eq:eq+sign+slot(3))+'</div>'+
      '<small>'+T('將卡拖到空格，點已填的格可移除。','Drag to a slot. Tap a filled slot to remove it.')+'</small></div>';
  }
  function trialBars(p,q){
    const max=Math.max(p,q);
    const bar=n=>'<div><i style="width:'+n/max*100+'%"></i><b>'+n+'</b></div>';
    return '<div class="rc-mini">'+bar(p)+bar(q)+'</div>';
  }
  function mismatch(){
    const [a,sign,b]=s.tokens;
    if(isCharge()){
      if(s.tokens.includes('pooled'))return s.id==='pay'?T('這樣每小時都會再加一次底薪。','This adds the base pay every hour.'):
        T('這樣每人都要多付一筆固定費。試用兩人核對。','This charges the fixed fee to every person. Try two people.');
      return s.id==='cash'?T('每張票價相同，幾份票款才是買票用去的錢？','How many equal ticket prices make up the cost?'):
        T('從一份到兩份，哪部分會變成兩倍？','From one to two, which charge doubles?');
    }
    const trialOnly='<small>'+T('試值只核對比較關係，未核對總量。','These trial values test only the comparison, not the total.')+'</small>';
    if(!isRatio()){
      if(a==='x'&&b==='gap'){
        const n=Math.max(8,s.gap+1), candidate=sign==='minus'?n-s.gap:n+s.gap;
        return T('試 '+math(X+' = '+n)+'，另一量是 '+candidate+'。它應該較'+(s.role==='short'?'大':'小')+'嗎？',
          'Try '+math(X+' = '+n)+'. The other length is '+candidate+'. Should it be '+(s.role==='short'?'larger':'smaller')+'?')+
          trialBars(n,candidate)+trialOnly;
      }
      return T('誰較長？檢查相差和運算的次序。','Which is longer? Check the difference and the order of operations.');
    }
    if(s.role==='long')return T('若乙長 '+(2*s.a)+' cm，分作 '+s.a+' 份，每份多長？','If B is '+(2*s.a)+' cm, how long is one of '+s.a+' equal parts?')+trialOnly;
    let examples='';
    if(sign==='plus'&&[a,b].includes('rate')&&[a,b].includes('x')){
      examples=math('2 + '+s.a+' = '+(2+s.a))+trialBars(2+s.a,2*s.a)+math('4 + '+s.a+' = '+(4+s.a))+trialBars(4+s.a,4*s.a);
    }
    return T('若甲長 2 或 4 cm，乙應長 '+(2*s.a)+' 或 '+(4*s.a)+' cm。','For A of 2 or 4 cm, B should measure '+(2*s.a)+' or '+(4*s.a)+' cm.')+examples+trialOnly;
  }
  function response(){
    if(!graded())return '';
    if(s.role&&s.tokens.length===3&&!relation(s))return mismatch();
    if(!full())return s.checked?T('補上兩部分、運算和總量。','Add both parts, the operation and the total.'):'';
    if(!structure(s.slots)){
      if(missingCharge()&&isCharge())return s.id==='fee'?T('已計按人費，漏了哪筆一次性費用？','Which one-time fee is missing?'):
        T('漏了哪筆款項？','Which amount is missing?');
      if(repeated()&&!isCharge())return s.slots[0]==='short'?T('兩次用甲，漏了乙多出來的部分。','Two short ribbons omit the extra segment.'):
        T('兩次用乙，多出來的部分計了兩次。','Two long ribbons count the extra segment twice.');
      if(s.slots.includes('gap'))return T('短括線只表示相差。哪條括線才是合共？','The small bracket marks the difference. Which one spans both lengths?');
      return T('相加時找兩部分，相減時從總量取走一部分。','Add the parts, or start with the total and take away one part.');
    }
    if(!s.role)return T('已連起三個量。把未知數放到圖上。','Three quantities connected. Assign the unknown on the diagram.');
    if(!relation(s))return T('請組合另一量的代數式。','Build the expression for the other quantity.');
    if(!s.checked)return T('方程表示了兩部分與總量的關係。','Your equation represents both parts and the total.');
    if(s.qty===-1)return T('人數必須是整數。這個總費用可行嗎？','A headcount must be a whole number. Is this total possible?');
    const input=SchoolNumbers.parse(s.answer);
    if(!input)return T('填上所求的數量及核對單位。','Enter the requested quantity and check its unit.');
    if(SchoolNumbers.same(input,SchoolNumbers.frac(amounts(s).wanted))){
      return T('所求數量正確。',s.id==='diff-test'?'The requested length is correct.':'The requested quantity is correct.')+' '+math(amounts(s).wanted)+' '+dimensions();
    }
    return isCharge()?T('把你的數量代回收據，總額相符嗎？','Substitute your value. Does the total match?'):
      T('所求是甲還是乙？請核對問題。',s.id==='trees'?'Check which tree is requested.':'Check which ribbon is requested.');
  }
  function controls(){
    const check=row('<label>'+question()+'<input maxlength="40" data-ribbon-answer value="'+R.escape(s.answer)+'"></label>'+
      button('ribanswer',T('核對','Check')),'rc-answer');
    return s.role||full()||isTest()?check:'';
  }
  function demo(){
    if(isTest()||!s.level)return '';
    const {a,b,gap,id}=s, {short,long,total,wanted}=amounts(s), byLong=s.role==='long';
    let eq,solve,answer;
    if(isCharge()){
      eq=math(b+' + '+a+X+' = '+total)+'　'+math(total+' − '+b+' = '+a+X);
      const rootValue=Number.isInteger(wanted)?wanted:R.fraction(total-b,a);
      solve=math(X+' = '+R.fraction(total+' − '+b,a)+' = '+rootValue);
      answer=Number.isInteger(wanted)?
        math(b+' + '+a+' × '+wanted+' = '+total)+'　<mark>'+wanted+' '+dimensions()+'</mark>':
        T('人數不可為分數，這筆總費用不可能。','A headcount cannot be fractional. This total is impossible.');
    }else{
      const second=isRatio()?(byLong?R.fraction(X,a):a+X):'('+X+(byLong?' − ':' + ')+gap+')';
      eq=math((byLong?second+' + '+X:X+' + '+second)+' = '+total)+'　'+math(total+' − '+X+' = '+second);
      const first=isRatio()?R.fraction(total,a+' + 1'):R.fraction(total+' − '+gap,2);
      solve=T('甲','A')+' '+math('= '+first+' = '+short+' '+unit())+'　'+T('乙','B')+' '+math('= '+(isRatio()?a+' × '+short:short+' + '+gap)+' = '+long+' '+unit())+
        '　'+math(X+' = '+(byLong?long:short));
      answer=math(short+' + '+long+' = '+total)+'　<mark>'+question().split(' (')[0]+' '+wanted+' '+unit()+'</mark>';
    }
    return '<div class="rc-demo"><strong>'+T('教師示範','Teacher example')+'</strong><ol><li>'+letX()+'</li><li>'+eq+'</li>'+
      (s.level===2?'<li>'+solve+'</li><li>'+answer+'</li>':'')+'</ol></div>';
  }
  function showTools(){
    if(isTest())return '';
    return row(button('reveal',s.level?T('解與驗算','Solve & check'):T('設元與方程','Model equation'),s.level===2?'disabled':'class="primary"')+
      (s.level?button('conceal',T('收起示範','Hide demo')):button('solve',T('直接看解法','Show solution'))),'rc-reveals');
  }
  function render(live=false){
    const before=host.contains(document.activeElement)?document.activeElement:null;
    const selector=before?.dataset.model?'[data-model="'+before.dataset.model+'"]':
      before?.dataset.parameter?'[data-parameter="'+before.dataset.parameter+'"]':before?.hasAttribute('data-ribbon-answer')?'[data-ribbon-answer]':null;
    host.dataset.classroomActivity=s.id;
    const oldRange=live&&before?.type==='range'?before:null;
    const oldSettings=live&&sliding?.node?sliding.node:oldRange;
    const left='<div class="rc-main"><div class="rc-paper"><div class="rc-task">'+statement()+'</div>'+
      (isCharge()?receipt():ribbons())+(s.role&&isCharge()?'<p>'+letX()+'</p>':'')+expression()+'</div>'+
      '<div class="rc-trial-wrap">'+trialPanel()+'</div><div class="rc-logic">'+equation()+controls()+'</div></div>';
    const right='<div class="rc-tools"><h2>'+prompt()+'</h2>'+settings()+showTools()+history()+
      '<div class="rc-hint" data-ribbon-feedback role="status">'+response()+'</div>'+demo()+'</div>';
    if(oldSettings&&host.contains(oldSettings)){
      const clone=document.createElement('div');
      clone.innerHTML=left+right;
      const k=oldSettings.dataset.parameter;
      // Keep the captured range in the DOM; replacing it mid-gesture interrupts touch input.
      const part=k==='trial'?'.rc-trial':'.rc-settings';
      const patch=(dest,src)=>{
        for(const [i,child] of [...dest.childNodes].entries()){
          const next=src.childNodes[i];
          if(child===oldSettings)continue;
          if(child.contains(oldSettings))patch(child,next);
          else child.replaceWith(next.cloneNode(true));
        }
      };
      patch(host.querySelector(part),clone.querySelector(part));
      for(const k of ['.rc-paper','.rc-trial-wrap','.rc-logic','.rc-tools h2','.rc-history','.rc-hint']){
        if(!host.querySelector(k)?.contains(oldSettings))host.querySelector(k).replaceWith(clone.querySelector(k).cloneNode(true));
      }
      if(k!=='trial'){
        host.querySelector('.rc-demo')?.remove();
        if(s.level)host.querySelector('.rc-tools').insertAdjacentHTML('beforeend',demo());
      }
    }else host.innerHTML=left+right;
    if(selector&&before!==document.activeElement)host.querySelector(selector)?.focus({preventScroll:true});
  }
  const copy=()=>structuredClone(s);
  function save(snapshot){
    board.past.push(snapshot);
    if(board.past.length>100)board.past.shift();
    board.future=[];
  }
  function clearCheck(){s.checked=false;s.answer='';}
  function clearDraft(){s.tokens=[];s.slots.fill(null);s.reverse=false;s.level=0;clearCheck();}
  function write(run){
    const snapshot=copy();
    run();pick=null;
    if(JSON.stringify(s)!==JSON.stringify(snapshot))save(snapshot);
    render();
  }
  function open(id){
    cancelDrag?.();sliding=null;pick=null;focusPart=null;
    if(!memory.has(id))memory.set(id,{state:fresh(id),past:[],future:[]});
    board=memory.get(id);
    s=board.state;
    recent[main]=id;
    render();
  }
  function canPlace(from,to){
    if(!from||!to)return false;
    const [kind]=from.split(':'), [target,where]=to.split(':');
    if(kind==='setx')return target==='ribbon'&&(isCharge()?where===variable(s.id):['short','long'].includes(where));
    if(kind==='fixed')return s.id==='cash'?to==='paid':['once','each'].includes(to);
    if(kind==='ribtoken')return to==='ribexpr'&&s.tokens.length<3;
    if(kind==='ribterm'||kind==='body')return target==='eqslot';
    if(kind==='span')return !!s.role&&(target==='ribbon'||to==='ribexpr');
    return false;
  }
  function place(from,to){
    if(!canPlace(from,to))return;
    const [kind,key]=from.split(':'), [,dest]=to.split(':');
    write(()=>{
      focusPart=null;
      if(kind==='setx'){
        if(s.role===dest)return;
        if(s.role)clearDraft();
        else {s.level=0;clearCheck();}
        s.role=dest;
      }else if(kind==='fixed'){
        if(s.id==='cash')s.cashSign='minus';
        else {s.perUnit=to==='each';s.showTrial=true;}
      }else if(kind==='span'){
        const given=dest||s.role;
        s.tokens=['x',isRatio()?(given==='short'?'times':'divide'):(given==='short'?'plus':'minus'),isRatio()?'rate':'gap'];
        clearCheck();
      }else if(kind==='ribtoken'){
        s.tokens.push(key);clearCheck();
      }else{
        s.slots[Number(dest)]=key;focusPart=key;clearCheck();
      }
    });
  }
  function click(e){
    const el=e.target.closest('button,[data-receiver]');
    if(!el||!host.contains(el))return;
    const {model:key,object,receiver}=el.dataset;
    if(pick&&canPlace(pick,receiver))return place(pick,receiver);
    if(object){
      pick=pick===object?null:object;
      render();return;
    }
    pick=null;
    if(!key)return;
    if(key==='paid')return write(()=>{s.cashSign='minus';});
    if(['transfer','ratio-challenge'].includes(key)){
      const kind=key==='transfer'?'diff':'ratio';
      return open(isTest()?kind:kind+'-test');
    }
    if(key==='undo'||key==='redo'){
      const [src,dst]=key==='undo'?[board.past,board.future]:[board.future,board.past];
      if(src.length){dst.push(copy());s=board.state=src.pop();focusPart=null;render();}
      return;
    }
    if(key==='reset')return write(()=>{focusPart=null;s=board.state=fresh(s.id);});
    if(key==='reveal'||key==='solve'||key==='conceal'){
      s.level=key==='solve'?2:key==='conceal'?0:Math.min(2,s.level+1);render();return;
    }
    write(()=>{
      if(key==='ribback'||key==='ribclear'){
        if(key==='ribback')s.tokens.pop();else s.tokens=[];
        clearCheck();
      }else if(key.startsWith('eqslot:')){
        const i=Number(key.split(':')[1]);if(s.slots[i]){s.slots[i]=null;focusPart=null;clearCheck();}
      }else if(key==='swap-equation')s.reverse=!s.reverse;
      else if(key==='ribanswer')s.checked=true;
      else if(key==='trial')s.showTrial=!s.showTrial;
      else if(key==='each'||key==='once'){s.perUnit=key==='each';s.showTrial=true;}
      else if(key==='cash-plus'||key==='cash-minus')s.cashSign=key.split('-')[1];
    });
  }
  function field(e){
    const node=e.target, key=node.dataset.parameter;
    if(node.hasAttribute('data-ribbon-answer')){
      if(node.value===s.answer)return;
      if(!board.typing){save(copy());board.typing=true;}
      s.checked=false;s.answer=node.value;
      host.querySelector('.rc-hint').innerHTML=response();
      host.querySelector('.rc-history').outerHTML=history();
      return;
    }
    if(!key||node.value==='')return;
    const v=Number(node.value);
    if(key==='mode'){
      if(choices[v]&&charged(choices[v][0])===isCharge())open(choices[v][0]);
      return;
    }
    if(v===s[key]||!Number.isInteger(v)||!node.validity.valid)return;
    if(node.type==='range'){
      if(sliding?.node!==node)sliding={node,before:copy(),saved:false};
      if(!sliding.saved){save(sliding.before);sliding.saved=true;}
      s[key]=v;
      if(key!=='trial'){
        clearCheck();
        if(key==='b'&&v===0)s.slots=s.slots.map(k=>k==='zero'?null:k);
      }
      pick=null;render(true);return;
    }
    write(()=>{s[key]=v;clearCheck();});
  }
  function endSlide(e){if(sliding?.node===e.target)sliding=null;}
  function escape(e){
    if(!host||e.key!=='Escape')return;
    if(!pick&&!host.querySelector('.drag-source')&&!sliding)return;
    e.preventDefault();e.stopPropagation();
    cancelDrag();pick=null;
    if(sliding?.saved){s=board.state=sliding.before;board.past.pop();}
    sliding=null;render();
  }
  function mount(container,key,transfer){
    main=key;
    host=document.createElement('div');host.className='rc-workbench';
    container.append(host);
    cancelDrag=AlgebraDrag.connect(host,{target:canPlace,drop:place});
    host.addEventListener('click',click);
    host.addEventListener('input',field);
    host.addEventListener('change',e=>{field(e);endSlide(e);});
    host.addEventListener('focusout',e=>{
      if(e.target.hasAttribute('data-ribbon-answer'))board.typing=false;
      endSlide(e);
    });
    host.addEventListener('pointercancel',e=>{
      if(sliding?.node!==e.target)return;
      if(sliding.saved){s=board.state=sliding.before;board.past.pop();}
      sliding=null;render();
    });
    document.addEventListener('keydown',escape,true);
    open(transfer?'diff-test':recent[main]);
  }
  function unmount(){
    if(!host)return;
    cancelDrag();sliding=null;pick=null;board.typing=false;
    document.removeEventListener('keydown',escape,true);
    host.remove();host=null;
  }
  function language(){
    if(!host)return;
    cancelDrag();sliding=null;render();
  }
  root.ReceiptStudio={mount,unmount,language};
})(globalThis);
