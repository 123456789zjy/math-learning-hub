(() => {
  const U=S1FoundationUI,N=SchoolNumbers,R=MathRenderer,T=U.T,{frac:F,calc:C}=N;
  const key=U.number+'.'+U.section;
  const host=document.createElement('section');
  host.className='lab-panel lab-workspace foundation-model';
  U.lesson.prepend(host);
  const x=R.variable('x'),y=R.variable('y'),n=R.variable('n');
  const math=v=>String(v).replace(/-/g,'−');
  const fmt=val=>R.number(...val.map(Number));
  const statement=R.equation;
  const tip=(z,e)=>'<p class="tag">'+T(z,e)+'</p>';
  const button=(k,label)=>'<button type="button" data-model="'+k+'">'+label+'</button>';
  const card=(k,label,receiver=k)=>'<button type="button" class="term-card" data-model="'+k+'" data-object="'+k+'" data-receiver="'+receiver+'">'+label+'</button>';
  const zone=(k,label)=>'<button type="button" class="target" data-model="'+k+'" data-receiver="'+k+'">'+label+'</button>';
  const row=html=>'<div class="controls">'+html+'</div>';
  const range=(key,label,min,max,val,step=1)=>'<label>'+label+'<input data-parameter="'+key+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'"></label>';
  const menu=(key,label,values,active)=>'<label>'+label+' <select data-parameter="'+key+'">'+values.map(([k,v])=>'<option value="'+k+'" '+(String(k)===String(active)?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
  const revealLabels={
    '1.1':[['揭示整除規律','Reveal divisibility rule'],['揭示判定','Reveal verdict']],
    '1.2':[['揭示數的性質','Reveal number properties'],['揭示結果','Reveal results']],
    '1.3':[['揭示質因數或交點','Reveal factors or coincidence'],['揭示答案','Reveal answer']],
    '1.4':[['揭示整個算式的值','Reveal full expression value']],
    '2.1':[['揭示數線規律','Reveal the number-line rule'],['揭示關係','Reveal the relationship']],
    '2.2':[['揭示移動方向','Reveal direction'],['揭示終點','Reveal endpoint']],
    '2.3':[['揭示所選乘除結果','Reveal the selected result'],['揭示跨越零的規律','Reveal the pattern across zero']],
    '3.1':[['揭示數量關係','Reveal the quantity relationship']],
    '3.2':[['揭示代入結果','Reveal substitution result']],
    '3.3':[['揭示新增點','Reveal added dots'],['揭示通項','Reveal general term']],
    '4.1':[['揭示方程的解','Reveal equation solution']],
    '4.2':[['揭示方程','Reveal equation'],['揭示解法及驗算','Reveal solution and check']]
  }[key];
  const revealMax=revealLabels.length;
  const result=(html,step=1)=>reveal>=step?'<div class="info math">'+html+'</div>':'';
  let seed=0,undo=[],redo=[],selected=null,notice='',reveal=0;
  const initial=()=>{
    const a=2+seed%4,b=5+seed%4;
    const options={
      '1.1':{digits:[2,a,4,8],div:8,missing:-1},
      '1.2':{base:a,power:4,number:36+seed%4*6,leaves:null,branches:{},active:0},
      '1.3':{a:12+seed%5,b:18+seed%5,c:24+seed%5,mode:'lcm',used:[],matched:[],view:'division',count:3,candidate:1,kept:null,witness:[],showCommon:false,showOptimal:false},
      '1.4':{a,b,c:3,form:0,tree:null},
      '2.1':{a:-4+seed%6,b:2,mode:'compare'},
      '2.2':{a:-2+seed%5,b:-3,op:'−',counters:Array(Math.abs(-2+seed%5)).fill(Math.sign(-2+seed%5)),removed:0},
      '2.3':{a:-(3+seed%4),b:-2,op:'×',form:0,tree:null,moved:[],prediction:null,dividend:6,trialNumerator:1,trialDenominator:1,tested:false},
      '3.1':{a,b,form:0,parts:[],quantity:3},
      '3.2':{a:-a,b,placed:false},
      '3.3':{position:4,a,b,kind:'triangle',pattern:'fibonacci',nextPlaced:null},
      '4.1':{category:0,decision:null,eq:[F(a),F(b),F(0),F(b-a*3+seed%4*a)],trial:0,k:2,ledger:[]},
      '4.2':{a,b,qty:7+seed%5,mode:0,short:10+seed%5,gap:4+seed%4,transfer:false,draft:{role:null,tokens:[],equation:[null,null,null,null],reverse:false,answer:null,answerInput:''}}
    };
    return options[key];
  };
  let s=initial();
  const undoKey=()=>{if(undo.length){redo.push(s);s=undo.pop();selected=null;notice='';render();}};
  const redoKey=()=>{if(redo.length){undo.push(s);s=redo.pop();selected=null;notice='';render();}};
  function save(prev){undo.push(prev);if(undo.length>50)undo.shift();redo=[];}
  function edit(fn){save(structuredClone(s));fn();selected=null;notice='';render();}
  const digits=Array.from({length:10},(_,i)=>card('digit:'+i,i)).join('');
  const terms=ns=>ns.map(math).join(', ');
  const smallPrimes=[2,3,5,7,11,13,17,19,23,29,31];
  const legal=(pred,z,e)=>{if(!pred){notice=[z,e];render();}return pred;};
  function numberBuilder(){
    const position=s.missing, divisor=s.div;
    const places=s.digits.map((digit,i)=>i===position?(s.trial??'□'):digit);
    const number=Number(places.join(''));
    const candidates=Array.from({length:10},(_,i)=>i).filter(digit=>
      (position!==0||digit!==0)&&Number(s.digits.map((v,i)=>i===position?digit:v).join(''))%divisor===0);
    const sum=places.reduce((total,v)=>total+Number(v),0);
    const tail={2:1,5:1,10:1,4:2,8:3}[divisor];
    let evidence;
    if(tail){
      const label=[null,T('個位','Ones'),T('末兩位','Last two digits'),T('末三位','Last three digits')][tail];
      evidence=label+' = '+places.slice(-tail).join('')+'　·　'+10**tail+' = '+divisor+' × '+10**tail/divisor;
    }else{
      evidence=T('數位和','Digit sum')+' = '+places.join(' + ')+' = '+sum;
      if(divisor===6)evidence+='　·　'+T('個位','Ones')+' = '+places.at(-1)+
        '<br>'+T('同時檢查個位是否為偶數，以及數位和是否為 3 的倍數。','Check both the parity of the ones digit and whether the digit sum is a multiple of 3.');
      else evidence+='<br>'+number+' = '+sum+' + '+(number-sum)+'　·　'+(number-sum)+' = '+divisor+' × '+((number-sum)/divisor);
    }
    const slots=places.map((v,i)=>zone('slot:'+i,v)).join('');
    return tip('拖動數字到數位。要窮舉缺位，可先選一格遮住，再逐一試放數字。','Drop digits into places. To investigate a missing place, cover it and try different digits.')+
      row(digits)+row(slots)+row(menu('length',T('位數','Number of places'),[2,3,4,5,6].map(i=>[i,i]),s.digits.length)+menu('div',T('除數','Divisor'),[2,3,4,5,6,8,9,10].map(d=>[d,d]),divisor)+
      menu('missing',T('遮住數位','Cover a place'),[['none',T('全部顯示','Show all')],...places.map((_,i)=>[i,T('左起第 '+(i+1)+' 位','Place '+(i+1)+' from left')])],position<0?'none':position))+
      statement(places.join('')+' ÷ '+divisor)+(Number.isFinite(number)?result(evidence)+result(number%divisor===0?T('可整除','Divisible'):T('不可整除','Not divisible'),2):'')+
      (position>=0?result(T('所有可填數字','All possible digits')+'　'+(candidates.join(', ')||T('無','None')),2):'');
  }
  function factorLab(){
    const fs=N.factors(s.number);
    const width=fs[s.active%fs.length],height=s.number/width;
    const dot='<span class="pattern-dot"></span>';
    const leaves=s.leaves||[[s.number,'']];
    function branch(path,treeLeaves=leaves,treeBranches=s.branches,frozen=false){
      const leaf=treeLeaves.findIndex(([,location])=>location===path);
      if(leaf!==-1)return '<div class="tree-node">'+(frozen?'<span class="metric math">'+treeLeaves[leaf][0]+'</span>':card('leaf:'+leaf,treeLeaves[leaf][0]))+'</div>';
      return '<div class="tree-node"><span class="metric math">'+treeBranches[path]+'</span><div class="tree-branches">'+branch(path+'L',treeLeaves,treeBranches,frozen)+branch(path+'R',treeLeaves,treeBranches,frozen)+'</div></div>';
    }
    const choices=branch('');
    const factors=leaves.map(([v])=>v);
    const complete=factors.every(v=>v>1&&N.primes(v).length===1);
    const notation=[...new Set(factors)].sort((a,b)=>a-b).map(v=>R.power(v,factors.filter(f=>f===v).length)).join(' × ');
    const leafIndex=selected?.startsWith('leaf:')?Number(selected.split(':')[1]):-1;
    const chosen=leaves[leafIndex]?.[0];
    const pairs=chosen?N.factors(chosen).filter(v=>v>1&&v<chosen&&v*v<=chosen)
      .map(a=>card('split:'+a,a+' × '+chosen/a,'none')).join(''):'';
    const primeLeaf=chosen>1&&N.primes(chosen).length===1;
    let comparison='';
    if(s.pinned){
      const prior=s.pinned.leaves.map(([v])=>v),known=factors.filter(v=>v>1&&N.primes(v).length===1);
      const primes=[...new Set(prior)].sort((a,b)=>a-b);
      comparison='<details data-demo-details="pinned-tree"><summary>'+T('查看已保留的分解樹','View the saved factor tree')+'</summary><div class="tree-branches">'+
        branch('',s.pinned.leaves,s.pinned.branches,true)+'</div></details>'+row(button('compare-trees',s.treeCompare?T('收起質數配對','Hide prime pairs'):T('按質數配對兩棵樹的末端','Match the prime leaves')))+
        (s.treeCompare?'<div data-prime-comparison>'+primes.map(pr=>'<p>'+pr+' · '+T('已保留','Saved')+' × '+prior.filter(v=>v===pr).length+' · '+T('目前已拆出','Found so far')+' × '+known.filter(v=>v===pr).length+'</p>').join('')+
          (complete?tip('兩種拆法得到各質數的數量相同。','Both trees end with the same number of copies of each prime.'):
          tip('目前只計算已拆出的質數。仍可再分：','Only established prime leaves are counted. Still to split: ')+factors.filter(v=>N.primes(v).length>1).join(', '))+'</div>':'');
    }
    return row(range('base',T('底數','Base'),2,8,s.base)+range('power',T('指數','Index'),1,5,s.power)+range('number',T('點數','Array size'),1,54,s.number))+
      statement(Array(s.power).fill(s.base).join(' × ')+(reveal?' = '+R.power(s.base,s.power):'')+(reveal>=2?' = '+s.base**s.power:''))+
      statement(T('比較：','Compare: ')+s.base+' × '+s.power+(reveal>=2?' = '+s.base*s.power:''))+
      '<div class="pattern" style="--columns:'+width+'">'+dot.repeat(s.number)+'</div>'+
      row(button('array',T('下一個因數排列','Next factor arrangement')))+
      result(width+' × '+height+' = '+s.number+' · '+(s.number===1?T('既非質數亦非合成數','Neither prime nor composite'):fs.length===2?T('質數','Prime'):T('合成數','Composite')))+
      '<h3>'+T('質因數分解','Prime factor split')+'</h3>'+tip('選一個末端，再選或拖入一對因數。','Select a leaf, then select or drag a factor pair onto it.')+
      '<div class="tree-branches">'+choices+'</div>'+(pairs?row(pairs):primeLeaf?tip('這個末端是質數。','This leaf is prime.'):'')+result(complete?notation:s.number===1?T('1 只有一個正因數。','1 has only one positive factor.'):
        T('仍可分拆的末端','Leaves still to split')+' · '+factors.filter(v=>v>1&&N.primes(v).length!==1).join(', '),2)+
      (complete&&N.factors(s.number).filter(v=>v>1&&v*v<=s.number).length>1&&!s.pinned?button('pin-tree',T('保留這棵樹，比較另一種拆法','Save tree and try another split')):'')+comparison;
  }
  const divisionInputs=()=>[s.a,s.b,s.c].slice(0,s.count);
  const candidateMax=1000000;
  function candidatePanel(ns,primes,limits,answer){
    const hcf=s.mode==='hcf',c=s.candidate;
    const valid=Number.isInteger(c)&&c>0&&c<=candidateMax;
    const quotients=valid?ns.map(v=>hcf?[v,c]:[c,v]):[];
    const common=valid&&quotients.every(([top,bottom])=>top%bottom===0);
    const changes=valid?row(primes.filter(p=>p*c<=candidateMax).map(p=>button('factor-in:'+p,'× '+p)).join('')+
      [...new Set(N.primes(c))].map(p=>button('factor-out:'+p,'÷ '+p)).join('')):'';
    const checks=valid?ns.map((v,i)=>{
      const [top,bottom]=quotients[i];
      return '<div>'+button('witness:'+i, T('檢查','Test')+' '+v)+
        (s.witness.includes(i)?' <output>'+top+' ÷ '+bottom+' = '+Math.floor(top/bottom)+' '+T('餘','remainder')+' '+top%bottom+'</output>':'')+'</div>';
    }).join(''):'';
    const powers=(p,v)=>N.primes(v).filter(f=>f===p).length;
    const evidence=s.showOptimal?'<div data-optimal-result>'+limits.map(([p,k])=>'<p>'+p+' · '+T('指數','Exponents')+' ('+ns.map(v=>powers(p,v)).join(', ')+') → '+
      (hcf?T('取最小','minimum'):T('取最大','maximum'))+' '+k+'</p>').join('')+'<b>'+(hcf?'H.C.F.':'L.C.M.')+' = '+answer+'</b></div>':'';
    return '<h3>'+T('檢驗候選數','Test a candidate')+'</h3>'+tip(hcf?'哪些候選數能整除每一個輸入數？':'哪些候選數可被每一個輸入數整除？',hcf?'Which candidates divide every input?':'Which candidates are divisible by every input?')+
      '<label>'+T('候選正整數','Candidate positive integer')+' <input type="text" inputmode="numeric" pattern="[0-9]*" data-candidate value="'+(Number.isFinite(c)?c:'')+'"></label>'+
      (valid?changes+checks+row(button('check-common',T('檢查所有輸入數','Check all inputs'))+
        (s.showCommon&&common?button('keep-candidate',T('保留此候選數','Keep candidate')):''))+
        (s.showCommon?'<output data-common-result>'+T(common?'每一數均通過。':'至少一數未能整除。',common?'Every input passes.':'At least one division leaves a remainder.')+'</output>':''):
        tip('請輸入 1 至 1 000 000 的整數。','Enter a whole number from 1 to 1,000,000.'))+
      (s.kept!==null?'<p>'+T('已保留的共同候選數','Saved common candidate')+' · '+s.kept+'</p>':'')+
      row(button('optimal',s.showOptimal?T('收起最優性的理由','Hide optimality'):T('揭示最優性的理由','Reveal optimality')))+evidence;
  }
  function divisionLab(){
    const ns=divisionInputs();
    let values=ns.slice();
    const lines=s.used.map(d=>{
      const line=d+' │ '+terms(values);
      values=values.map(v=>v%d===0?v/d:v);return line;
    });
    const answer=s.mode==='hcf'?N.hcf(ns):N.lcm(ns);
    const primes=[...new Set(ns.flatMap(N.primes))].sort((a,b)=>a-b);
    const matches=primes.map(p=>[p,ns.map(v=>N.primes(v).filter(f=>f===p).length)]);
    const limits=matches.map(([p,counts])=>[p,s.mode==='hcf'?Math.min(...counts):Math.max(...counts)]);
    const views=[['division',T('短除','Short division')],['matching',T('配對質因數','Match prime factors')]];
    if(s.mode==='lcm')views.push(['cycle',T('同時相遇','Synchronise cycles')]);
    const pickers=row(menu('view',T('工作區','Workspace'),views,s.view)+
      menu('mode',T('目標','Goal'),[['hcf','H.C.F.'],['lcm','L.C.M.']],s.mode)+menu('count',T('參與數目','Number of inputs'),[[2,2],[3,3]],s.count));
    const sliders=row(['a','b','c'].slice(0,s.count).map(k=>range(k,k+' = '+s[k],1,32,s[k])).join(''));
    if(s.view==='matching'){
      const displayed=matches.map(([p,counts])=>'<div class="controls"><b>'+p+'</b>'+counts.map((k,i)=>'<span class="metric">'+ns[i]+': '+R.power(p,k)+'</span>').join('')+'</div>').join('');
      return pickers+sliders+candidatePanel(ns,primes,limits,answer)+(reveal?displayed:'')+
        tip('拖入一份質因數。最高公因數不能超過任何一列；最小公倍數須覆蓋各列。','Drag one copy of a prime at a time. For H.C.F. use the common copies; for L.C.M. cover every column.')+
        row(smallPrimes.map(p=>card('match:'+p,p)).join('')+zone('factor-match',s.matched.join(' × ')||'□'))+
        result((limits.map(([p,k])=>k?R.power(p,k):null).filter(Boolean).join(' × ')||'1')+' = '+answer,2);
    }
    if(s.view==='cycle'){
      const common=N.lcm(ns),end=Math.ceil(common*1.4/10)*10;
      const scale=value=>45+value*660/end, tick=end/5;
      const svg='<svg viewBox="0 0 750 175">'+ns.map((v,i)=>{
        const yy=35+i*40,total=Math.floor(end/v);
        const step=Math.max(1,Math.ceil(total/100));
        return '<line x1="45" x2="705" y1="'+yy+'" y2="'+yy+'" stroke="currentColor"/><text x="5" y="'+(yy+5)+'">'+v+'</text>'+
          Array.from({length:Math.floor(total/step)+1},(_,j)=>'<circle cx="'+scale(j*step*v)+'" cy="'+yy+'" r="2.2" fill="var(--lab-accent)"/>').join('')+
          (reveal?'<circle data-cycle-coincidence cx="'+scale(common)+'" cy="'+yy+'" r="5" fill="var(--lab-focus)"/>':'');
      }).join('')+Array.from({length:6},(_,i)=>'<text x="'+scale(i*tick)+'" y="155" text-anchor="middle">'+i*tick+'</text>').join('')+
        (reveal>=2?'<text x="'+scale(common)+'" y="171" text-anchor="middle">'+common+'</text>':'')+'</svg>';
      return pickers+sliders+tip('從零點出發，找出所有活動首次再次同時發生的位置。','Start at zero and find the first positive coincidence.')+svg+
        (end/Math.min(...ns)>100?tip('週期太密時，圖上只標出部分事件。','Dense event marks are sampled.'):'')+result('L.C.M. = '+common,2);
    }
    return pickers+sliders+
      tip('將除數拖至短除行。求最小公倍數時，未能整除的數照抄。','Drop a divisor onto the row. For L.C.M. carry down entries not divisible by it.')+
      row(smallPrimes.map(p=>card('divide:'+p,p)).join(''))+
      (lines.length?statement(lines.join('<br>')):'')+row(zone('divide-row',terms(values)))+
      result(ns.map(v=>v===1?T('1 沒有質因數','1 has no prime factors'):v+' = '+N.primes(v).join(' × ')).join('　·　'))+
      result((s.mode==='hcf'?'H.C.F.':'L.C.M.')+' = '+answer+
        '<br>'+T('已選除數連乘','Product of selected divisors')+' = '+s.used.reduce((a,b)=>a*b,1)+
        (s.mode==='lcm'?'<br>'+T('當末行各數兩兩互質，把末行各數一併相乘。','Once the final entries have no common factor in any pair, multiply them in as well.'):'')+
        '<br>'+T('共同因數：','Common factors: ')+N.factors(N.hcf(ns)).join(', ')+
        '　·　'+T('首三個正公倍數：','First three positive common multiples: ')+[1,2,3].map(k=>k*N.lcm(ns)).join(', '),2);
  }
  function tree(){
    const a=F(s.a),b=F(s.b),c=F(s.c??3),op=N.node;
    if(key==='2.3')return s.form===0?op('−',a,op('×',b,c)):op('×',op('÷',op('×',a,c),c),b);
    return s.form===0?op('+',a,op('×',b,c)):s.form===1?op('×',op('+',a,b),c):
      s.form===2?op('×',op('÷',a,b),c):op('+',F(s.a,10),op('×',F(s.b,s.c),F(2,5)));
  }
  function expressionLab(){
    const active=s.tree||tree();
    function show(t,path='r'){
      if(Array.isArray(t))return key==='1.4'&&s.form===3&&path==='rl'?(s.a/10).toFixed(1):fmt(t);
      const label=show(t.left,path+'l')+' '+t.op+' '+show(t.right,path+'r');
      return '('+(Array.isArray(t.left)&&Array.isArray(t.right)?button('calculate:'+path,label):label)+')';
    }
    return (key==='2.3'?'':row(range('a','a',2,9,s.a)+range('b','b',2,9,s.b)+range('c','c',2,9,s.c)+
      menu('form',T('結構','Structure'),[[0,'a + b × c'],[1,'(a + b) × c'],[2,'a ÷ b × c'],[3,T('分數與小數','Fractions and decimals')]],s.form)))+
      tip('點選已能計算的括號或同級子運算。','Select an evaluable bracket or equal-priority operation.')+
      statement(show(active),true)+result(fmt(N.value(active)));
  }
  const counterNet=()=>s.counters.reduce((sum,token)=>sum+token,0);
  const boardActive=()=>Number.isInteger(s.a)&&Number.isInteger(s.b);
  function resetCounters(){
    s.counters=Number.isInteger(s.a)?Array(Math.abs(s.a)).fill(Math.sign(s.a)):[];
    s.removed=0;
  }
  function counterBoard(){
    if(!boardActive())return tip('半整數請用上方數線；整數可用每枚值一的棋子操作。','Use the number line for half integers. Each counter on the integer board is worth one unit.');
    const subtract=s.op==='−';
    return '<h3>'+(subtract?T('用棋子演示減法','Subtract with counters'):T('用棋子演示加法','Add with counters'))+'</h3>'+
      (subtract?tip('需要時加入零對，再把要減去的棋子移至「取走」。','Add zero pairs as needed, then move the counters being subtracted to Remove.'):
        tip('逐枚加入第二個數的棋子，再觀察數線。','Add the second number one counter at a time, and observe the number line.'))+
      row(button('zero-pair',T('加入一個零對','Add a zero pair'))+
        (subtract?'':button('add-operand',T('加入一枚','Add one')+' '+(s.b<0?'−1':'+1')))+
        s.counters.map((v,i)=>card('take:'+i,v>0?'+1':'−1')).join('')+
        (subtract?zone('remove-counter',T('取走','Remove')):'')+
        (s.counters.includes(1)&&s.counters.includes(-1)?button('cancel-pair',T('抵消一對','Cancel one pair')):''))+
      '<output data-counter-net>'+T('棋子總值','Net counter value')+' = '+math(counterNet())+'</output> · '+
      (subtract?T('已取走 '+s.removed+'／'+Math.abs(s.b)+' 枚','Removed '+s.removed+' of '+Math.abs(s.b)):
        T('已加入 '+s.removed+'／'+Math.abs(s.b)+' 枚','Added '+s.removed+' of '+Math.abs(s.b)))+
      (s.removed===Math.abs(s.b)?tip('已完成指定運算。','The requested operation is complete.'):'');
  }
  function numberLine(){
    const P=v=>380+v*30, ticks=Array.from({length:21},(_,i)=>i-10);
    const isSum=key==='2.2', opposite=s.mode==='opposite';
    const target=isSum?s.a+(s.op==='+'?s.b:-s.b):opposite?-s.a:s.b;
    const point=(value,y,color,k)=>'<circle class="line-target" data-line="'+k+'" cx="'+P(value)+'" cy="'+y+'" r="11" fill="'+color+'"/>';
    let svg='<svg viewBox="0 0 760 140" role="img" aria-label="'+T('有向數數線','Directed number line')+'"><line x1="65" y1="88" x2="695" y2="88" stroke="currentColor" stroke-width="2"/>';
    svg+=ticks.map(k=>'<path d="M'+P(k)+' 81v14" stroke="currentColor"/><text x="'+P(k)+'" y="115" text-anchor="middle">'+math(k)+'</text>').join('');
    if(isSum&&reveal&&target!==s.a){
      const direction=Math.sign(target-s.a),end=reveal>=2?P(target):P(s.a)+direction*20;
      svg+='<path d="M'+P(s.a)+' 58 H'+end+' m'+(-direction*7)+' -5 l'+(direction*7)+' 5 l'+(-direction*7)+' 5" fill="none" stroke="var(--lab-accent)" stroke-width="3"/>';
    }
    if(isSum&&boardActive()&&s.removed){
      const end=P(counterNet());
      svg+='<path d="M'+P(s.a)+' 65 H'+end+'" stroke="var(--lab-focus)" stroke-width="3"/><circle data-counter-position="'+counterNet()+'" cx="'+end+'" cy="65" r="6" fill="var(--lab-focus)"/>';
    }
    const showTarget=isSum||opposite?reveal>=2:true;
    svg+=point(s.a,71,'var(--lab-accent)','a')+(showTarget?point(target,51,'var(--lab-focus)',opposite?'opposite':'b'):'')+'</svg>';
    const label=isSum?math(s.a)+' '+s.op+' ('+math(s.b)+') = '+math(target):math(s.a)+(s.a<target?' &lt; ':s.a>target?' &gt; ':' = ')+math(target);
    return tip('拖動數線上的點，或使用滑桿。','Drag a point on the line or use the sliders.')+svg+
      row(range('a','A',-5,5,s.a,.5)+(opposite?'':range('b',isSum?T('第二個數','Second number'):'B',-5,5,s.b,.5))+
        (isSum?menu('op',T('運算','Operation'),[['+','+'],['−','−']],s.op):menu('mode',T('模型','Model'),[['compare',T('比較','Compare')],['opposite',T('相反數','Opposites')]],s.mode)))+
      (isSum?statement(math(s.a)+' '+s.op+' ('+math(s.b)+')'):'')+
      result(isSum?(target===s.a?T('留在起點。','Stay at the start.'):target>s.a?T('向右移。','Move to the right.'):T('向左移。','Move to the left.'))+
        (s.op==='−'?'　'+math(s.a)+' + ('+math(-s.b)+')':''):opposite?T('相反數到零點的距離相同。非零的相反數位於零點兩側。','Opposites lie equally far from zero. Nonzero opposites lie on opposite sides of zero.'):
        T('沿數線向右，數值愈大。','Values increase to the right of the number line.'))+
      result((opposite?'B = '+math(target):label)+(isSum?'':'<br>'+T('到零的距離：','Distances from zero: ')+Math.abs(s.a)+', '+Math.abs(target)),2)+
      (isSum?counterBoard():'');
  }
  function multiplyLab(){
    return SignedScoreCards.render(s,{T,button,card,zone,row,menu,range,tip,statement,result,math,fmt,F},reveal)+
      '<details data-demo-details="mixed"><summary>'+T('混合運算','Mixed operations')+'</summary>'+
      menu('form',T('結構','Structure'),[[0,T('減去一個乘積','Subtract a product')],[1,T('同級乘除','Equal-priority products and quotients')]],s.form)+expressionLab()+'</details>';
  }
  function algebraLab(){
    const targets=[[s.a,'−','x'],['x','÷',s.b],['(','x','+',s.a,')','÷',s.b]];
    const prompts=[[T('從 '+s.a+' 減去 x','Subtract x from '+s.a)],[T('用 '+s.b+' 除 x','Divide x by '+s.b)],[T('x 與 '+s.a+' 的和除以 '+s.b,'Divide the sum of x and '+s.a+' by '+s.b)]];
    const htmlToken=t=>t==='x'?x:t;
    const target=targets[s.form];
    const completed=String(target)===String(s.parts);
    const current=completed&&s.form?R.fraction(s.form===1?x:x+' + '+s.a,s.b):s.parts.map(htmlToken).join(' ');
    const catalogue=[...new Set([s.a,s.b,'x','+','−','÷','×','(',')'])];
    return row(range('quantity',T('代入物品數量','Set the quantity'),0,15,s.quantity))+statement(T('每件','Per item')+' '+s.a+' × '+s.quantity+(reveal?' = '+(s.a*s.quantity)+'　⇒　'+s.a+x:''))+
      row(menu('form',T('語句','Phrase'),prompts.map(([v],i)=>[i,v]),s.form)+range('a','a',2,9,s.a)+range('b','b',2,9,s.b))+
      '<p>'+prompts[s.form][0]+'</p>'+row(catalogue.map((v,i)=>card('symbol:'+i,htmlToken(v))).join(''))+
      row(zone('expression-zone',current||'□')+button('erase',T('刪除末項','Remove last token')))+
      (completed?tip('這個式子符合語句。','The expression matches the phrase.'):'');
  }
  function substituteLab(){
    const original=y+' = 2'+R.power(x,2)+' + 3'+x+' + '+s.b;
    const fv='('+math(s.a)+')';
    return row(range('a',x,-5,5,s.a,.5)+range('b','b',0,10,s.b))+
      statement(original,true)+row(card('substitute:'+s.a,math(s.a))+zone('formula-zone',T('代入 x 的所有位置','Substitute at every x')))+
      (s.placed?statement(y+' = 2 × '+R.power(fv,2)+' + 3 × '+fv+' + '+s.b)+result(''+math(2*s.a*s.a+3*s.a+s.b)):'');
  }
  function growthBoard(rows){
    const original=rows.map((count,i)=>Array.from({length:count},(_,j)=>(i+1)+','+(j+1))).flat();
    const fixed=new Set(original), added=new Set(s.added||[]), size=s.position;
    const square=s.kind==='square', nextWidth=square||s.kind==='triangle'?size+1:s.kind==='linear'?s.a:2;
    const full=new Set([...fixed,...added]);
    const targets=square?[[0,0],[0,1],[1,0],[1,1]].map(([r,c])=>
      new Set(Array.from({length:(size+1)**2},(_,i)=>(r+Math.floor(i/(size+1)))+','+(c+i%(size+1))))):
      [new Set([...fixed,...Array.from({length:nextWidth},(_,j)=>(size+1)+','+(j+1))])];
    const complete=targets.some(target=>target.size===full.size&&[...full].every(p=>target.has(p)));
    const cols=Math.max(...rows,nextWidth)+2, cells=[];
    for(let r=0;r<=size+1;r++)for(let c=0;c<cols;c++){
      const p=r+','+c;
      cells.push(fixed.has(p)?'<span class="growth-fixed">●</span>':
        '<button type="button" data-model="growth:'+p+'" aria-label="'+T('行 '+(r+1)+' 列 '+(c+1),'Row '+(r+1)+' column '+(c+1))+'" aria-pressed="'+added.has(p)+'">'+(added.has(p)?'●':'·')+'</button>');
    }
    return '<details data-demo-details="growth"><summary>'+T('親手砌出下一項','Build the next figure')+'</summary>'+
      tip('保留原有的點，點空格加入新點；再點一下可移除。','Keep the original dots. Select a space to add a dot, or select it again to remove it.')+
      '<div class="growth-board" style="--growth-cols:'+cols+'">'+cells.join('')+'</div><output>'+
      T('已加 '+added.size+' 點','Added '+added.size+' dots')+(complete?' · '+T('已砌出下一項','Next figure complete'):'')+'</output></details>';
  }
  function sequenceLab(){
    const index=s.position,kind=s.kind;
    const val=N.dotCount(kind,index,s.a,s.b),before=index===1?0:N.dotCount(kind,index-1,s.a,s.b);
    const figures=kind==='square'?Array(index).fill(index):kind==='triangle'?Array.from({length:index},(_,i)=>i+1):Array.from({length:index},(_,i)=>kind==='even'?2:kind==='odd'?(i?2:1):(i?s.a:s.a+s.b));
    const formula={odd:'2'+n+' − 1',even:'2'+n,square:R.power(n,2),triangle:R.fraction(n+'('+n+' + 1)',2),linear:s.a+n+' + '+s.b}[kind];
    return row(menu('kind',T('圖形','Pattern'),[['triangle',T('三角形','Triangular')],['square',T('正方形','Square')],['odd',T('奇數','Odd')],['even',T('偶數','Even')],['linear',T('固定增量','Constant increment')]],kind)+
      range('position',n,1,9,index)+(kind==='linear'?range('a','a',1,5,s.a)+range('b','b',0,7,s.b):''))+
      figures.map((count,i)=>'<div class="pattern-row">'+Array.from({length:count},(_,j)=>'<span class="pattern-dot '+(reveal&&(i===index-1||kind==='square'&&j===index-1)?'fresh':'')+'"></span>').join('')+'</div>').join('')+
      growthBoard(figures)+statement(n+' = '+index,true)+result(T('新增的點','New dots')+' = '+(val-before))+
      result(formula+'　·　'+T('項值','Term value')+' = '+val,2)+continuePattern();
  }
  function continuePattern(){
    const reference={
      fibonacci:[[1,2,3,5,8],13,T('後一項是前兩項的和。','Add the preceding two terms.')],
      decreasing:[[s.b+4*s.a,s.b+3*s.a,s.b+2*s.a,s.b+s.a],s.b,T('每項減 '+s.a+'。','Subtract '+s.a+' at each step.')],
      multiply:[[s.b,2*s.b,4*s.b,8*s.b],16*s.b,T('每項乘 2。','Multiply by 2 at each step.')]
    };
    const [values,answer,rule]=reference[s.pattern];
    return '<details data-demo-details="continuation"><summary>'+T('依指定規律延續數列','Continue a stated pattern')+'</summary>'+
      row(menu('pattern',T('規律','Rule'),[['fibonacci','Fibonacci'],['decreasing',T('遞減','Decreasing')],['multiply',T('逐項相乘','Multiplicative')]],s.pattern))+
      '<p class="tag">'+rule+'</p>'+statement(values.join(', ')+' , …')+row([answer-1,answer,answer+2].map(v=>card('continue:'+v,v)).join('')+
      zone('next-term',s.nextPlaced??'□'))+
      (s.nextPlaced===null?'':tip(s.nextPlaced===answer?'符合所給規律。':'從最後一項再依規律計算。',s.nextPlaced===answer?'Matches the stated rule.':'Apply the rule to the last term again.'))+'</details>';
  }
  const signedTerm=(a,b)=> (a[0]?(N.same(a,F(1))?'':N.same(a,F(-1))?'−':fmt(a))+x:'')+
    (b[0]||!a[0]?(a[0]?(b[0]<0n?' − ':' + ')+fmt(F(b[0]<0n?-b[0]:b[0],b[1])):fmt(b)):'');
  const equation=eq=>signedTerm(eq[0],eq[1])+' = '+signedTerm(eq[2],eq[3]);
  function balanceLab(){
    const eq=s.eq,trial=F(BigInt(s.trial*2),2n);
    const side=(a,b)=>C('+',C('×',a,trial),b);
    const left=side(eq[0],eq[1]),right=side(eq[2],eq[3]);
    const expressions=[x+' + 3',x+' + 2 = 5',R.power(x,2)+' = 9',x+' + '+y+' = 5'];
    const correct=s.category===1?'linear':s.category===0?'expression':'other';
    return statement(equation(eq),true)+
      row(card('transpose',T('移左邊常數','Move left constant'))+zone('right-side',T('等號右邊','Right side')))+
      row(range('k',T('兩邊操作的數','Apply to both sides'),-6,6,s.k)+['+','−','×','÷'].map(op=>button('eq:'+op,op+' '+math(s.k))).join(''))+
      (s.ledger.length?'<details data-demo-details="ledger"><summary>'+T('等式變換紀錄','Transformation steps')+'</summary>'+
        s.ledger.map(line=>statement(typeof line==='string'?line:T('兩邊同減 ','Subtract from both sides: ')+line.shift+'　⇒　'+line.equation)).join('')+'</details>':'')+
      '<details data-demo-details="verify"><summary>'+T('代入驗根','Substitute to check')+'</summary>'+
      row(range('trial',x,-9,9,s.trial,.5))+
      statement(x+' = '+math(s.trial)+'　⇒　'+fmt(left)+(N.same(left,right)?' = ':' ≠ ')+fmt(right))+'</details>'+
      result(x+' = '+fmt(N.solve(eq)))+
      '<details data-demo-details="classification"><summary>'+T('代數式還是方程？','Expression or equation?')+'</summary>'+
      row(menu('category',T('例子','Example'),expressions.map((e,i)=>[i,e.replace(/<[^>]+>/g,'')]),s.category))+
      row(card('classify',expressions[s.category])+zone('class:expression',T('沒有等號','No equality sign'))+
        zone('class:linear',T('一元一次方程','Linear equation in one unknown'))+zone('class:other',T('其他方程','Other equation')))+
      (s.decision?tip(s.decision===correct?'分類正確。':'核對等號、未知數個數及最高次數。',s.decision===correct?'Correct classification.':'Check the equality sign, the number of unknowns and highest power.'):'')+'</details>';
  }
  const emptyDraft=()=>({role:null,tokens:[],equation:[null,null,null,null],reverse:false,answer:null,answerInput:''});
  let teachingRibbon=null, practiceRibbon=null;
  function switchRibbon(toPractice){
    if(toPractice&&s.transfer)return;
    if(toPractice){
      teachingRibbon=structuredClone(s);
      s=practiceRibbon?structuredClone(practiceRibbon):{...s,mode:1,transfer:true,short:13,gap:5,draft:emptyDraft()};
    }else{
      practiceRibbon=structuredClone(s);
      s=teachingRibbon??{...initial(),mode:1};
    }
    undo=[];redo=[];reveal=0;notice='';selected=null;render();
  }
  document.addEventListener('foundation-transfer',()=>{if(key==='4.2')switchRibbon(true);});
  function differenceLab(){
    const {short,gap,transfer,draft}=s, long=short+gap,total=short+long;
    const names={short:T('甲帶','Ribbon A'),long:T('乙帶','Ribbon B')};
    const other=draft.role==='short'?'long':'short';
    const tokenLabel=t=>({x:x,gap,plus:'+',minus:'−'})[t];
    const expression=draft.tokens.map(tokenLabel).join(' ');
    const expected=draft.role==='short'?1:-1;
    const [first,sign,last]=draft.tokens;
    const valid=draft.tokens.length===3 && ((first==='x'&&last==='gap'&&sign===(expected===1?'plus':'minus'))||
      (expected===1&&first==='gap'&&sign==='plus'&&last==='x'));
    const termLabels={short:names.short,long:names.long,total:String(total),gap:String(gap),plus:'+',minus:'−'};
    if(draft.role){termLabels[draft.role]=x;termLabels[other]=expression?'('+expression+')':'□';}
    const [a,op,b,c]=draft.equation;
    const correct=valid&&[a,b].includes('short')&&[a,b].includes('long')&&op==='plus'&&c==='total';
    const box=(idx)=>zone('eqslot:'+idx,termLabels[draft.equation[idx]]??'□');
    const sumBoxes=box(0)+box(1)+box(2);
    const bar=k=>{
      const len=k==='short'?short:long;
      return '<div class="ribbon-row"><span>'+names[k]+'</span>'+zone('ribbon:'+k,draft.role===k?x:(draft.role&&valid?expression:'□'))+
        '<div class="ribbon-scale" aria-hidden="true"><i style="width:'+len/long*100+'%"></i>'+
        (k==='short'?'<b style="width:'+gap/long*100+'%">'+gap+'</b>':'')+'</div></div>';
    };
    const note=()=>{
      if(!draft.role||draft.tokens.length!==3||valid)return '';
      if(first==='x'&&last==='gap'&&(sign==='plus'||sign==='minus')){
        const trial=Math.max(8,gap+1),candidate=trial+(sign==='minus'?-gap:gap);
        return tip('試 x＝'+trial+'：另一條長 '+candidate+'。它應比 x '+(expected===1?'長':'短')+'。','Try x = '+trial+': the other length is '+candidate+'. Should it be longer or shorter than x?');
      }
      return tip('檢查兩個量及它們的差。','Check the two lengths and the difference between them.');
    };
    const choices=Array.from({length:20},(_,i)=>[i+1,2*(i+1)+gap]);
    const controls=row(menu('mode',T('情境','Context'),[[0,T('活動費','Activity cost')],[1,T('長度相差','Difference of lengths')],[2,T('長度倍數','Multiple of a length')]],1)+
      range('gap',T('相差（cm）','Difference (cm)'),1,12,gap)+menu('short',T('合共（cm）','Total (cm)'),choices,short)+button('transfer',transfer?T('課堂示例','Teaching example'):T('遷移挑戰','Transfer challenge')));
    const bands='<div class="ribbon-pair">'+(transfer?bar('long')+bar('short'):bar('short')+bar('long'))+'<strong>｝ '+total+' cm</strong></div>';
    let model=controls+'<p>'+T('甲、乙合共 '+total+' cm。'+(transfer?'甲比乙短 ':'乙比甲長 ')+gap+' cm。求'+(transfer?'甲':'乙')+'帶長。',
      'A and B total '+total+' cm. '+(transfer?'A is shorter than B':'B is longer than A')+' by '+gap+' cm. Find '+(transfer?'A':'B')+'.')+'</p>'+
      row(card('setx',T('設未知數','Assign')+' '+x))+bands;
    if(draft.role)model+=row(['x','plus','minus','gap'].map(t=>card('ribtoken:'+t,tokenLabel(t))).join('')+zone('ribexpr',names[other]+' = '+(expression||'□'))+
      button('ribback',T('刪除末項','Remove last token')))+note();
    if(valid){
      model+=row(Object.keys(termLabels).map(t=>card('ribterm:'+t,termLabels[t])).join(''))+
        row((draft.reverse?box(3)+' = '+sumBoxes:sumBoxes+' = '+box(3))+button('swap-equation',T('交換等號兩側','Swap sides')));
      if(draft.equation.every(Boolean)){
        if(correct){
          model+=tip('兩條帶的總長符合題設。','Your equation represents both ribbons and their total.');
          model+=row('<label>'+T('所求帶長（cm）','Requested length (cm)')+' <input type="number" data-ribbon-answer value="'+(draft.answerInput??'')+'"></label>'+button('ribanswer',T('核對','Check')));
          if(draft.answer!==null)model+='<div data-ribbon-feedback>'+(draft.answer===(transfer?short:long)?tip('所求長度正確。','The requested length is correct.'):tip('核對所求的是甲還是乙，再代回。','Check which ribbon is requested, then substitute.'))+'</div>';
        }else if(a===b&&a===draft.role){
          model+=a==='short'?tip('兩條短帶少算了差段。','Two short ribbons omit the extra segment.'):tip('兩條長帶多算了一個差段。','Two long ribbons count the extra segment twice.');
        }else model+=tip('追蹤兩條完整帶、運算及總長各放在哪裏。','Trace the two whole ribbons, the operation and the total.');
      }
    }
    const ref=draft.role==='long'?'('+x+' − '+gap+') + '+x:x+' + ('+x+' + '+gap+')';
    return model+result(T('教師示範','Teacher example')+' · '+(draft.role==='long'?names.long:names.short)+' = '+x+'　'+ref+' = '+total)+
      result(names.short+' = '+short+' cm · '+names.long+' = '+long+' cm · '+short+' + '+long+' = '+total,2);
  }
  function applicationLab(){
    if(s.mode===1)return differenceLab();
    const fee=s.mode===0, multiplier=s.a, fixed=s.b, short=s.qty, long=multiplier*short;
    const total=fee?fixed+long:short+long;
    const draft=s.draft, byLong=!fee&&draft.role==='long';
    const variableName=fee?T('人數','Participants'):byLong?T('乙帶','Ribbon B'):T('甲帶','Ribbon A');
    const transfer=!fee&&s.ratioTransfer;
    const controls=row(menu('mode',T('情境','Context'),[[0,T('活動費','Activity cost')],[1,T('長度相差','Difference of lengths')],[2,T('長度倍數','Multiple of a length')]],s.mode)+
      range('a',fee?T('每人費用','Fee per person'):T('乙是甲的幾倍','Ratio of B to A'),2,10,multiplier)+
      (fee?range('b',T('一次性固定費','One-time fee'),1,12,fixed):'')+
      menu('qty',fee?T('總費用','Total cost'):T('總長（cm）','Total (cm)'),Array.from({length:20},(_,i)=>[i+1,fee?'$'+(fixed+multiplier*(i+1)):(multiplier+1)*(i+1)]),short)+
      (fee?'':button('ratio-challenge',transfer?T('課堂示例','Teaching example'):T('遷移挑戰','Transfer challenge'))));
    const variable=card('setx',T('指定','Assign')+' '+x);
    const givens=fee?T('實付 $'+total+'，固定費 $'+fixed+'，另每人 $'+multiplier+'。共有多少人？',
      'The total is $'+total+' including a fixed $'+fixed+' charge plus $'+multiplier+' per person. How many people attended?'):
      T('兩帶合共 '+total+' cm。乙是甲的 '+multiplier+' 倍。求'+(transfer?'甲':'乙')+'帶長。',
        'The ribbons total '+total+' cm. B is '+multiplier+' times as long as A. Find '+(transfer?'A':'B')+'.');
    let model=controls+'<p>'+givens+'</p>'+row(variable);
    const multiplicativeValue=byLong?R.fraction(x,multiplier):multiplier+x;
    const tokens={x,rate:String(multiplier),times:'×',divide:'÷',plus:'+',minus:'−'};
    if(fee)tokens.pooled='('+fixed+' + '+multiplier+')';
    const [first,operator,second]=draft.tokens;
    const valid=byLong?first==='x'&&operator==='divide'&&second==='rate':
      operator==='times'&&((first==='x'&&second==='rate')||(first==='rate'&&second==='x'));
    const raw=draft.tokens.map(id=>tokens[id]??'□').join(' ');
    if(fee){
      model+=row(zone('ribbon:people',T('參加人數','Participants')+' '+(draft.role?x:'□')))+
        '<div class="bar-model"><div>'+T('只收一次','Charged once')+'　$'+fixed+'</div><div>'+T('每人收費','Per-person charges')+'　$'+multiplier+'　⋯</div></div>';
    }else{
      const line=(id,name)=>{
        const current=draft.role===id?x:(draft.role&&valid?multiplicativeValue:'□');
        return '<div class="ribbon-row"><span>'+name+'</span>'+zone('ribbon:'+id,current)+
          '<div class="ribbon-scale" aria-hidden="true"><i style="width:'+(id==='short'?100/multiplier:100)+'%"></i></div></div>';
      };
      model+='<div class="ribbon-pair">'+line('short',T('甲帶','Ribbon A'))+line('long',T('乙帶','Ribbon B'))+'<strong>｝ '+total+' cm</strong></div>';
    }
    const other=fee?T('全體按人數收費（元）','Variable cost ($)'):byLong?T('甲帶','Ribbon A'):T('乙帶','Ribbon B');
    if(draft.role){
      model+=row(Object.entries(tokens).map(([k,v])=>card('ribtoken:'+k,v)).join('')+zone('ribexpr',other+' = '+(valid?multiplicativeValue:(raw||'□')))+
        button('ribback',T('刪除末項','Remove last token')));
      if(draft.tokens.length===3&&!valid){
        if(fee&&draft.tokens.includes('pooled'))model+=tip('這會把固定費向每一個人重收。哪部分只應算一次？','This charges the fixed fee to every person. Which part is paid just once?');
        else if(fee)model+=tip('從一人到兩人，按人收費的部分會如何改變？','Compare one person with two. How does the variable cost change?');
        else if(byLong)model+=tip('甲應比乙短。你的算式在 x = '+(2*multiplier)+' 時得到較短量嗎？','A must be shorter. Test your expression at x = '+(2*multiplier)+'.');
        else model+=tip('若甲長 2 或 4 cm，乙應長 '+(2*multiplier)+' 或 '+(4*multiplier)+' cm。試把兩個數代入。','If A is 2 or 4 cm, B should be '+(2*multiplier)+' or '+(4*multiplier)+' cm. Try both values.');
      }
    }
    if(valid){
      const labels={short:fee?String(fixed):(byLong?multiplicativeValue:x),long:byLong?x:multiplicativeValue,total:String(total),plus:'+',minus:'−',zero:'0'};
      const [a,op,b,c]=draft.equation;
      const box=idx=>zone('eqslot:'+idx,labels[draft.equation[idx]]??'□');
      const termSum=box(0)+box(1)+box(2);
      model+=row(Object.entries(labels).map(([id,value])=>card('ribterm:'+id,value)).join(''))+
        row((draft.reverse?box(3)+' = '+termSum:termSum+' = '+box(3))+button('swap-equation',T('交換等號兩側','Swap sides')));
      if(draft.equation.every(Boolean)){
        const correct=[a,b].includes('short')&&[a,b].includes('long')&&op==='plus'&&c==='total';
        if(correct){
          model+=tip('方程已表示兩部分與總量的關係。','Your equation represents both parts and the total.')+
            row('<label>'+(fee?T('所求人數','Number of people'):T('所求帶長（cm）','Requested length (cm)'))+' <input type="number" data-ribbon-answer value="'+(draft.answerInput??'')+'"></label>'+button('ribanswer',T('核對','Check')));
          if(draft.answer!==null)model+='<div data-ribbon-feedback>'+(draft.answer===(fee||transfer?short:long)?tip('所求數量正確。','The requested quantity is correct.'):tip('核對所求數量及單位，代回題設。','Check the requested quantity and units, then substitute.'))+'</div>';
        }else if(fee&&[a,b].includes('zero')&&[a,b].includes('long'))model+=tip('已計入按人收費，哪筆一次性費用尚未計入？','The per-person charges are included. Which one-time fee is missing?');
        else model+=tip('檢查兩個不同部分是否各計入一次。','Check that each of the two different parts is counted once.');
      }
    }
    if(fee&&valid&&draft.equation[3]==='total'&&draft.equation.filter(t=>t==='long').length===1&&
        !draft.equation.includes('short')&&draft.equation.includes(null)){
      model+=tip('按人收費只是其中一部分。還有哪項只收一次的費用？','Per-person charges are only part of the total. Which cost is paid once?');
    }
    const eq=fee?fixed+' + '+multiplicativeValue:byLong?x+' + '+multiplicativeValue:x+' + '+multiplicativeValue;
    if(reveal)model+='<ol><li>'+T('教師示範：設','Teacher example: let')+' '+x+'　'+variableName+'</li><li>'+statement(eq+' = '+total,true)+'</li>'+
      (reveal>=2?'<li>'+statement(x+' = '+(fee?R.fraction(total+' − '+fixed,multiplier):byLong?R.fraction(total+' × '+multiplier,multiplier+1):R.fraction(total,multiplier+1))+' = '+(byLong?long:short))+'</li><li>'+
        (fee?T(short+' 人',''+short+' people')+' · '+fixed+' + '+multiplier+' × '+short+' = '+total:T('甲','A')+' '+short+' cm · '+T('乙','B')+' '+long+' cm · '+short+' + '+long+' = '+total)+'</li>':'')+'</ol>';
    return model;
  }
  const pages={
    '1.1':[numberBuilder,'數位建構與整除','Build and test a number'],
    '1.2':[factorLab,'冪、點陣與質因數','Powers, arrays and prime factors'],
    '1.3':[divisionLab,'操作短除法','Work with short division'],
    '1.4':[expressionLab,'運算工作區','Order of operations workspace'],
    '2.1':[numberLine,'數線上的兩個點','Two points on a number line'],
    '2.2':[numberLine,'數線移動與零對','Movement and zero pairs'],
    '2.3':[multiplyLab,'跨越零的乘積規律','Multiplication patterns across zero'],
    '3.1':[algebraLab,'從語句建構算式','Build expressions from phrases'],
    '3.2':[substituteLab,'代入同一個變數','Substitute the same variable'],
    '3.3':[sequenceLab,'用圖形建構數列','Build a sequence with patterns'],
    '4.1':[balanceLab,'保持等式平衡','Keep both sides in balance'],
    '4.2':[applicationLab,'用線段與數量關係列式','Build equations from quantities']
  };
  function render(){
    const focusKey=host.contains(document.activeElement)?document.activeElement.dataset.model:null;
    const [view,zh,en]=pages[key];
    const open=new Set(Array.from(host.querySelectorAll('details[open]')).map(d=>d.dataset.demoDetails));
    host.innerHTML='<h2>'+T(zh,en)+'</h2>'+view()+
      (notice?'<output class="wrong">'+T(...notice)+'</output>':'')+
      row(button('example',T('換示例','New example'))+button('reset',T('重設','Reset'))+button('undo',T('復原','Undo'))+
        button('redo',T('重做','Redo'))+button('reveal',T(...revealLabels[Math.min(reveal,revealMax-1)]))+
        (reveal?button('conceal',T('隱藏結果','Hide results')):''));
    host.querySelectorAll('details').forEach(d=>{if(open.has(d.dataset.demoDetails))d.open=true;});
    for(const [name,disabled] of [['undo',!undo.length],['redo',!redo.length],['reveal',reveal>=revealMax]]){
      host.querySelector('[data-model="'+name+'"]').disabled=disabled;
    }
    if(key==='2.3'&&s.op==='÷'&&reveal)host.querySelector('[data-model="reveal"]').hidden=true;
    if(key==='4.2'){
      const places=[T('第一個量','First quantity'),T('運算','Operation'),T('第二個量','Second quantity'),T('等式另一邊','Other side')];
      host.querySelectorAll('[data-model^="eqslot:"]').forEach(node=>{
        node.setAttribute('aria-label',places[Number(node.dataset.model.split(':')[1])]+': '+node.textContent);
      });
      host.querySelectorAll('[data-model^="ribbon:"]').forEach(node=>{
        const role=node.dataset.model.split(':')[1],label=role==='people'?T('人數','Participants'):role==='short'?T('甲帶','Ribbon A'):T('乙帶','Ribbon B');
        node.setAttribute('aria-label',label+': '+node.textContent);
      });
    }
    if(key==='4.2'&&(s.mode===1&&s.transfer||s.mode===2&&s.ratioTransfer))host.querySelector('[data-model="reveal"]').hidden=true;
    if(focusKey)host.querySelector('[data-model="'+focusKey+'"]')?.focus({preventScroll:true});
    if(selected)host.querySelector('[data-model="'+selected+'"]')?.setAttribute('aria-pressed','true');
  }
  function divide(d){
    const values=s.used.reduce((ns,p)=>ns.map(v=>v%p===0?v/p:v),divisionInputs());
    const matching=values.filter(v=>v%d===0).length;
    if(legal(s.mode==='hcf'?matching===values.length:matching>=2,'這個除數不符合目前目標。','This divisor does not satisfy the current goal.'))edit(()=>s.used.push(d));
  }
  function split(value,slot){
    const leaves=s.leaves||[[s.number,'']];
    const leaf=leaves[slot];
    if(!leaf||!legal(value>1&&value<leaf[0]&&leaf[0]%value===0,'因數對必須精確相乘。','The factors must multiply to the leaf.'))return;
    edit(()=>{s.branches[leaf[1]]=leaf[0];s.leaves=leaves.slice();s.leaves.splice(slot,1,[value,leaf[1]+'L'],[leaf[0]/value,leaf[1]+'R']);});
  }
  function operate(from,to){
    const [action,param]=from.split(':');
    const [receiver,index]=to.split(':');
    if(action==='score'&&to==='score-target'){
      const id=Number(param);
      if(Number.isInteger(id)&&id>=0&&id<Math.abs(s.b)+(s.b<0?1:0)&&s.moved.length<Math.abs(s.b)&&!s.moved.includes(id))edit(()=>s.moved.push(id));
      return;
    }
    if(action==='digit'&&receiver==='slot'){
      if(legal(!(param==='0'&&index==='0'),'首位不可填 0。','The first digit cannot be zero.'))edit(()=>{if(+index===s.missing)s.trial=Number(param);else s.digits[index]=Number(param);});
    }
    if(action==='take'&&to==='remove-counter'){
      if(!legal(s.removed<Math.abs(s.b),'已完成所需步數。','All requested counters have been removed.'))return;
      if(!legal(s.counters[+param]===Math.sign(s.b),'核對要減去的數的符號，選相同符號的棋子。','Choose a counter with the same sign as the number being subtracted.'))return;
      return edit(()=>{s.counters.splice(+param,1);s.removed++;});
    }
    if(action==='setx'&&receiver==='ribbon')return edit(()=>{s.draft=emptyDraft();s.draft.role=index;reveal=0;});
    if(action==='ribtoken'&&to==='ribexpr'&&s.draft.tokens.length<3)return edit(()=>{s.draft.tokens.push(param);s.draft.answer=null;s.draft.answerInput='';});
    if(action==='ribterm'&&receiver==='eqslot')return edit(()=>{s.draft.equation[+index]=param;s.draft.answer=null;s.draft.answerInput='';});
    if(action==='split'&&receiver==='leaf')split(Number(param),Number(index));
    if(action==='divide'&&to==='divide-row')divide(Number(param));
    if(action==='match'&&to==='factor-match'){
      const p=Number(param),counts=divisionInputs().map(v=>N.primes(v).filter(f=>f===p).length);
      const limit=s.mode==='hcf'?Math.min(...counts):Math.max(...counts);
      if(legal(s.matched.filter(f=>f===p).length<limit,'此質因數已達可取次數。','This prime has reached its allowable count.'))edit(()=>s.matched.push(p));
    }
    if(action==='continue'&&to==='next-term')edit(()=>s.nextPlaced=Number(param));
    if(action==='classify'&&receiver==='class')edit(()=>s.decision=index);
    if(action==='take'&&receiver==='take'){
      if(legal(s.counters[param]+s.counters[index]===0&&param!==index,'只可抵消一正一負。','Cancel one positive and one negative.'))
        edit(()=>s.counters=s.counters.filter((_,i)=>i!==+param&&i!==+index));
    }
    if(action==='symbol'&&to==='expression-zone'){
      const tokens=[...new Set([s.a,s.b,'x','+','−','÷','×','(',')'])];
      if(s.parts.length<12)edit(()=>s.parts.push(tokens[param]));
    }
    if(action==='substitute'&&to==='formula-zone')edit(()=>s.placed=true);
    if(from==='transpose'&&to==='right-side'){
      const old=s.eq,shift=fmt(old[1]);edit(()=>{s.eq=N.transform(old,'−',old[1]);s.ledger.push({shift,equation:equation(s.eq)});});
    }
  }
  const destinations={score:'score-target',take:'remove-counter',setx:'ribbon',ribtoken:'ribexpr',ribterm:'eqslot',digit:'slot',split:'leaf',divide:'divide-row',match:'factor-match',continue:'next-term',classify:'class',symbol:'expression-zone',substitute:'formula-zone',transpose:'right-side'};
  const accepts=(from,to)=>from!==to&&(destinations[from.split(':')[0]]===to.split(':')[0]||
    from.startsWith('take:')&&to.startsWith('take:'));
  AlgebraDrag.connect(host,{target:accepts,drop:operate});
  host.addEventListener('click',e=>{
    const code=e.target.closest('[data-model]')?.dataset.model;
    if(!code)return;
    const [action,param]=code.split(':');
    if(action==='predict-score')return edit(()=>s.prediction=Number(param));
    if(action==='test-quotient')return edit(()=>s.tested=true);
    if(action==='undo')return undoKey();
    if(action==='redo')return redoKey();
    if((action==='reset'||action==='example')&&key==='4.2'&&s.mode===2){
      if(action==='example'){s.a=2+Math.floor(Math.random()*9);s.qty=1+Math.floor(Math.random()*20);}
      else{s.a=s.ratioTransfer?4:3;s.qty=s.ratioTransfer?6:7;}
      s.draft=emptyDraft();undo=[];redo=[];reveal=0;notice='';selected=null;return render();
    }
    if((action==='reset'||action==='example')&&key==='4.2'&&s.mode===1){
      if(action==='example'){seed++;s.short=1+Math.floor(Math.random()*20);s.gap=1+Math.floor(Math.random()*12);}
      else {s.short=s.transfer?13:10;s.gap=s.transfer?5:4;}
      s.draft=emptyDraft();undo=[];redo=[];selected=null;notice='';reveal=0;return render();
    }
    if(action==='reset'||action==='example'){if(action==='example')seed++;s=initial();undo=[];redo=[];selected=null;notice='';reveal=0;return render();}
    if(action==='reveal'||action==='conceal'){
      reveal=action==='conceal'?0:Math.min(reveal+1,revealMax);
      render();
      host.querySelector('[data-model="'+(reveal===revealMax?'conceal':'reveal')+'"]')?.focus({preventScroll:true});
      return;
    }
    if(action==='cancel-pair')return edit(()=>{s.counters.splice(s.counters.indexOf(1),1);s.counters.splice(s.counters.indexOf(-1),1);});
    if(action==='add-operand'){
      if(legal(s.removed<Math.abs(s.b),'已加入所需數量。','The requested counters have been added.'))edit(()=>{s.counters.push(Math.sign(s.b));s.removed++;});
      return;
    }
    if(action==='zero-pair')return edit(()=>s.counters.push(1,-1));
    if(action==='ratio-challenge')return edit(()=>{s.ratioTransfer=!s.ratioTransfer;s.a=s.ratioTransfer?4:3;s.qty=s.ratioTransfer?6:7;s.draft=emptyDraft();reveal=0;});
    if(action==='transfer')return switchRibbon(!s.transfer);
    if(action==='ribback')return edit(()=>{s.draft.tokens.pop();s.draft.equation.fill(null);s.draft.answer=null;s.draft.answerInput='';});
    if(action==='swap-equation')return edit(()=>s.draft.reverse=!s.draft.reverse);
    if(action==='ribanswer'){
      const input=host.querySelector('[data-ribbon-answer]');
      if(input.value!=='')edit(()=>s.draft.answer=input.valueAsNumber);
      return;
    }
    if(action==='growth'){
      edit(()=>{
        const dots=new Set(s.added||[]);
        if(dots.has(param))dots.delete(param);
        else dots.add(param);
        s.added=[...dots];
      });
      host.querySelector('[data-model="growth:'+param+'"]').focus({preventScroll:true});
      return;
    }
    if(action==='pin-tree')return edit(()=>{
      s.pinned={leaves:structuredClone(s.leaves||[[s.number,'']]),branches:{...s.branches}};
      s.leaves=null;s.branches={};s.treeCompare=false;reveal=0;
    });
    if(action==='compare-trees')return edit(()=>s.treeCompare=!s.treeCompare);
    if(action==='factor-in'||action==='factor-out'){
      const c=action==='factor-in'?s.candidate*Number(param):s.candidate/Number(param);
      if(Number.isInteger(c)&&c>0&&c<=candidateMax)return edit(()=>{s.candidate=c;});
      return;
    }
    if(action==='check-common')return edit(()=>s.showCommon=!s.showCommon);
    if(action==='keep-candidate')return edit(()=>s.kept=s.candidate);
    if(action==='optimal')return edit(()=>s.showOptimal=!s.showOptimal);
    if(action==='witness')return edit(()=>{const i=Number(param);s.witness=s.witness.includes(i)?s.witness.filter(j=>j!==i):[...s.witness,i];});
    if(action==='array')return edit(()=>s.active++);
    if(action==='erase')return edit(()=>s.parts.pop());
    if(action==='eq'){
      const next=N.transform(s.eq,param,F(s.k));
      if(legal(next,'乘或除的數必須非零。','Multipliers and divisors must be nonzero.'))edit(()=>{s.eq=next;s.ledger.push(equation(next));});
      return;
    }
    if(action==='calculate'){
      const replace=(t,path='r')=>path===param?N.value(t):Array.isArray(t)?t:{...t,left:replace(t.left,path+'l'),right:replace(t.right,path+'r')};
      return edit(()=>s.tree=replace(s.tree||tree()));
    }
    if(action==='split')return split(Number(param),selected?.startsWith('leaf:')?Number(selected.slice(5)):0);
    if(selected&&destinations[selected.split(':')[0]]===action)return operate(selected,code);
    if(action==='formula-zone')return operate('substitute',code);
    selected=selected===code?null:code;render();
  });
  function assign(field,value){
    if(key==='3.3'&&['kind','position','a','b'].includes(field))s.added=[];
    if(key==='1.1'&&['div','length','missing'].includes(field)){reveal=0;s.trial=null;}
    if(key==='1.1'&&field==='missing'){s.missing=value==='none'?-1:value;return;}
    if(key==='1.1'&&field==='length'){
      s.digits=Array.from({length:value},(_,i)=>s.digits[i]??0);s.missing=-1;return;
    }
    if(key==='4.2'&&['mode','gap','short','a','b','qty'].includes(field)){
      if(field==='mode'&&s.transfer){practiceRibbon=structuredClone(s);s=teachingRibbon??initial();s.transfer=false;}
      if(field==='mode')s.draft=emptyDraft();
      s.draft.answer=null;s.draft.answerInput='';reveal=0;
    }
    if(key==='2.3'){
      if(field==='op'&&value==='÷')s.dividend=s.a*s.b;
      if(['a','b','op'].includes(field)){s.moved=[];s.prediction=null;}
      if(['a','b','op','dividend'].includes(field)){reveal=0;s.tested=false;}
    }
    s[field]=value;
    if(key==='2.2'&&['a','b','op'].includes(field))resetCounters();
    if(key==='1.2'&&field==='number'){s.leaves=null;s.branches={};s.active=0;s.pinned=null;s.treeCompare=false;selected=null;}
    if(key==='1.3'&&field!=='view'){
      s.used=[];s.matched=[];s.kept=null;s.witness=[];s.showCommon=false;s.showOptimal=false;reveal=0;
      if(s.mode==='hcf'&&s.view==='cycle')s.view='matching';
    }
    if(key==='1.4'||key==='2.3')s.tree=null;
    if(key==='3.1'&&field!=='quantity')s.parts=[];
    if(key==='3.3'&&field==='pattern')s.nextPlaced=null;
    if(key==='4.1'&&field==='category')s.decision=null;
  }
  host.addEventListener('input',e=>{
    const target=e.target,field=target.dataset.parameter;
    if(target.hasAttribute('data-candidate')){
      const raw=target.value,start=target.selectionStart,end=target.selectionEnd;
      const c=/^\d+$/.test(raw)?Number(raw):NaN;
      if(!Object.is(c,s.candidate)){
        edit(()=>s.candidate=c);
        const replacement=host.querySelector('[data-candidate]');
        replacement.value=raw;replacement.focus({preventScroll:true});replacement.setSelectionRange(start,end);
      }
      return;
    }
    if(target.hasAttribute('data-ribbon-answer')){
      s.draft.answerInput=target.value;
      if(s.draft.answer!==null){
        s.draft.answer=null;
        const feedback=host.querySelector('[data-ribbon-feedback]');
        if(feedback)feedback.remove();
      }
      return;
    }
    if(!field)return;
    const value=target.type==='range'||/^\d+$/.test(target.value)?Number(target.value):target.value;
    if(s[field]===value)return;
    edit(()=>assign(field,value));
    host.querySelector('[data-parameter="'+field+'"]').focus({preventScroll:true});
  });
  let pointer=null;
  function movePoint(e){
    if(pointer.field){
      const {field,min,max,step,left,width}=pointer;
      const value=Math.max(min,Math.min(max,min+step*Math.round((max-min)*(e.clientX-left)/width/step)));
      if(s[field]!==value){assign(field,value);render();}
      return;
    }
    const rect=host.querySelector('svg').getBoundingClientRect(),dx=((e.clientX-rect.x)*760/rect.width-380)/30;
    const val=Math.max(-5,Math.min(5,Math.round(dx*2)/2));
    if(pointer.k==='opposite')s.a=-val;
    else if(pointer.k==='b'&&key==='2.2')s.b=Math.max(-5,Math.min(5,s.op==='+'?val-s.a:s.a-val));
    else s[pointer.k]=val;
    if(key==='2.2')resetCounters();
    render();
  }
  host.addEventListener('pointerdown',e=>{
    const line=e.target.dataset.line, slider=e.target.matches('input[type="range"][data-parameter]')?e.target:null;
    if((!line&&!slider)||pointer||e.button!==0||!e.isPrimary)return;
    e.preventDefault();
    pointer={id:e.pointerId,k:line,old:structuredClone(s)};
    if(slider){
      const bounds=slider.getBoundingClientRect();
      Object.assign(pointer,{field:slider.dataset.parameter,min:+slider.min,max:+slider.max,step:+slider.step,
        left:bounds.left+7,width:Math.max(1,bounds.width-14)});
    }
    host.setPointerCapture(e.pointerId);
    if(slider)movePoint(e);
  });
  host.addEventListener('pointermove',e=>{if(e.pointerId===pointer?.id)movePoint(e);});
  host.addEventListener('pointerup',e=>{
    if(e.pointerId===pointer?.id){
      const field=pointer.field;
      if(pointer.old[field??(pointer.k==='opposite'?'a':pointer.k)]!==s[field??(pointer.k==='opposite'?'a':pointer.k)])save(pointer.old);
      pointer=null;
      if(field)host.querySelector('[data-parameter="'+field+'"]')?.focus({preventScroll:true});
    }
  });
  host.addEventListener('pointercancel',()=>{if(pointer){s=pointer.old;pointer=null;render();}});
  document.addEventListener('foundation-language',render);
  render();
})();
