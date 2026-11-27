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
      '1.3':{a:12+seed%5,b:18+seed%5,c:24+seed%5,mode:'lcm',used:[],matched:[],view:'division'},
      '1.4':{a,b,c:3,form:0,tree:null},
      '2.1':{a:-4+seed%6,b:2,mode:'compare'},
      '2.2':{a:-2+seed%5,b:-3,op:'−',counters:[1,1,1,-1,-1]},
      '2.3':{a:-a,b:-3,op:'×',form:0,tree:null},
      '3.1':{a,b,form:0,parts:[],quantity:3},
      '3.2':{a:-a,b,placed:false},
      '3.3':{position:4,a,b,kind:'triangle',pattern:'fibonacci',nextPlaced:null},
      '4.1':{category:0,decision:null,eq:[F(a),F(b),F(0),F(b-a*3+seed%4*a)],trial:0,k:2,ledger:[]},
      '4.2':{a,b,qty:7+seed%5,mode:0,unknown:0}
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
  const legal=(pred,z,e)=>{if(!pred){notice=T(z,e);render();}return pred;};
  function numberBuilder(){
    const number=Number(s.digits.join('')),sum=s.digits.reduce((x,y)=>x+y),d=s.div;
    const unit=({2:10,5:10,10:10,4:100,8:1000})[d];
    const tail=unit?number%unit:0;
    const proof=unit?number+' = '+Math.floor(number/unit)+' × '+unit+' + '+tail+' · '+unit+' ÷ '+d+' = '+unit/d:
      d===6?T('2 的條件：','Test for 2: ')+(number%2===0?'✓':'✗')+' · '+T('3 的條件：','Test for 3: ')+(sum%3===0?'✓':'✗'):
        number+' = '+s.digits.map((v,i)=>v+' × '+(10**(s.digits.length-1-i)-1)).join(' + ')+' + '+sum;
    const slots=s.digits.map((v,i)=>zone('slot:'+i,s.missing===i?'□':v)).join('');
    return tip('拖數字到指定數位，或點數字後點數位。','Drag a digit to a place, or select the digit and place.')+
      row(digits)+row(slots)+row(menu('length',T('位數','Number of places'),[2,3,4,5,6].map(i=>[i,i]),s.digits.length)+menu('div',T('除數','Divisor'),[2,3,4,5,6,8,9,10].map(d=>[d,d]),d))+
      statement(number+' ÷ '+d)+result(T('個位','Ones')+' = '+s.digits.at(-1)+'　;　'+
        T('末兩位／末三位','Last two / last three')+' = '+s.digits.slice(-2).join('')+' / '+s.digits.slice(-3).join('')+
        '　·　'+T('數位和','Digit sum')+' = '+sum+'<br>'+proof)+
      result(number+' ÷ '+d+'　'+(number%d===0?T('可整除','Divisible'):T('不可整除','Not divisible')),2);
  }
  function factorLab(){
    const fs=N.factors(s.number);
    const width=fs[s.active%fs.length],height=s.number/width;
    const dot='<span class="pattern-dot"></span>';
    const leaves=s.leaves||[[s.number,'']];
    function branch(path){
      const leaf=leaves.findIndex(([,location])=>location===path);
      if(leaf!==-1)return '<div class="tree-node">'+card('leaf:'+leaf,leaves[leaf][0])+'</div>';
      return '<div class="tree-node"><span class="metric math">'+s.branches[path]+'</span><div class="tree-branches">'+branch(path+'L')+branch(path+'R')+'</div></div>';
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
    return row(range('base',T('底數','Base'),2,8,s.base)+range('power',T('指數','Index'),1,5,s.power)+range('number',T('點數','Array size'),1,54,s.number))+
      statement(Array(s.power).fill(s.base).join(' × ')+(reveal?' = '+R.power(s.base,s.power):'')+(reveal>=2?' = '+s.base**s.power:''))+
      statement(T('比較：','Compare: ')+s.base+' × '+s.power+(reveal>=2?' = '+s.base*s.power:''))+
      '<div class="pattern" style="--columns:'+width+'">'+dot.repeat(s.number)+'</div>'+
      row(button('array',T('下一個因數排列','Next factor arrangement')))+
      result(width+' × '+height+' = '+s.number+' · '+(s.number===1?T('既非質數亦非合成數','Neither prime nor composite'):fs.length===2?T('質數','Prime'):T('合成數','Composite')))+
      '<h3>'+T('質因數分解','Prime factor split')+'</h3>'+tip('選一個末端，再選或拖入一對因數。','Select a leaf, then select or drag a factor pair onto it.')+
      '<div class="tree-branches">'+choices+'</div>'+(pairs?row(pairs):primeLeaf?tip('這個末端是質數。','This leaf is prime.'):'')+result(complete?notation:s.number===1?T('1 只有一個正因數。','1 has only one positive factor.'):
        T('仍可分拆的末端','Leaves still to split')+' · '+factors.filter(v=>v>1&&N.primes(v).length!==1).join(', '),2);
  }
  function divisionLab(){
    const ns=[s.a,s.b,s.c];
    let values=ns.slice();
    const lines=s.used.map(d=>{
      const line=d+' │ '+terms(values);
      values=values.map(v=>v%d===0?v/d:v);return line;
    });
    const answer=s.mode==='hcf'?N.hcf(ns):N.lcm(ns);
    const primes=[...new Set(ns.flatMap(N.primes))].sort((a,b)=>a-b);
    const matches=primes.map(p=>[p,ns.map(v=>N.primes(v).filter(f=>f===p).length)]);
    const limits=matches.map(([p,counts])=>[p,s.mode==='hcf'?Math.min(...counts):Math.max(...counts)]);
    const pickers=row(menu('view',T('工作區','Workspace'),[['division',T('短除','Short division')],['matching',T('配對質因數','Match prime factors')],['cycle',T('同時相遇','Synchronise cycles')]],s.view)+
      menu('mode',T('目標','Goal'),[['hcf','H.C.F.'],['lcm','L.C.M.']],s.mode));
    const sliders=row(['a','b','c'].map(k=>range(k,k,2,32,s[k])).join(''));
    if(s.view==='matching'){
      const displayed=matches.map(([p,counts])=>'<div class="controls"><b>'+p+'</b>'+counts.map((k,i)=>'<span class="metric">'+ns[i]+': '+R.power(p,k)+'</span>').join('')+'</div>').join('');
      return pickers+sliders+(reveal?displayed:'')+
        tip('拖入一份質因數。最高公因數不能超過任何一列；最小公倍數須覆蓋各列。','Drag one copy of a prime at a time. For H.C.F. use the common copies; for L.C.M. cover every column.')+
        row(smallPrimes.map(p=>card('match:'+p,p)).join('')+zone('factor-match',s.matched.join(' × ')||'□'))+
        result(limits.map(([p,k])=>k?R.power(p,k):null).filter(Boolean).join(' × ')+' = '+answer,2);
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
      return pickers+sliders+tip('從零點出發，找出三個活動首次再次同時發生的位置。','Start at zero and find the first positive coincidence.')+svg+
        (end/Math.min(...ns)>100?tip('週期太密時，圖上只標出部分事件。','Dense event marks are sampled.'):'')+result('L.C.M. = '+common,2);
    }
    return pickers+sliders+
      tip('將除數拖至短除行。求最小公倍數時，未能整除的數照抄。','Drop a divisor onto the row. For L.C.M. carry down entries not divisible by it.')+
      row(smallPrimes.map(p=>card('divide:'+p,p)).join(''))+
      (lines.length?statement(lines.join('<br>')):'')+row(zone('divide-row',terms(values)))+
      result(ns.map(v=>v+' = '+N.primes(v).join(' × ')).join('　·　'))+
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
      (isSum?'<h3>'+T('抵消一個零對','Cancel a zero pair')+'</h3>'+row(s.counters.map((c,i)=>card('counter:'+i,c>0?'+1':'−1')).join(''))+(s.counters.length<5?statement(T('棋子總值','Net counter value')+' = '+math(s.counters.reduce((a,b)=>a+b,0))):''):'');
  }
  function multiplyLab(){
    const products=Array.from({length:9},(_,i)=>i-4).map(v=>math(s.a)+' × ('+math(v)+')'+(reveal>=2?' = '+math(s.a*v):''));
    const left=s.op==='×'?s.a:s.a*s.b;
    return row(range('a','A',-6,6,s.a)+range('b','B',-6,6,s.b)+menu('op',T('運算','Operation'),[['×','×'],['÷','÷']],s.op))+
      statement(math(left)+' '+s.op+' ('+math(s.b)+')',true)+
      result(!s.b&&s.op==='÷'?T('不能除以零。','Division by zero is undefined.'):
        s.op==='×'?math(left*s.b):math(s.a)+'　↔　'+math(s.b)+' × ('+math(s.a)+') = '+math(left))+
      (reveal>=2?'<div class="cards" data-product-pattern>'+products.map(p=>'<span class="metric math">'+p+'</span>').join('')+'</div>':'')+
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
  function sequenceLab(){
    const index=s.position,kind=s.kind;
    const val=N.dotCount(kind,index,s.a,s.b),before=index===1?0:N.dotCount(kind,index-1,s.a,s.b);
    const figures=kind==='square'?Array(index).fill(index):kind==='triangle'?Array.from({length:index},(_,i)=>i+1):Array.from({length:index},(_,i)=>kind==='even'?2:kind==='odd'?(i?2:1):(i?s.a:s.a+s.b));
    const formula={odd:'2'+n+' − 1',even:'2'+n,square:R.power(n,2),triangle:R.fraction(n+'('+n+' + 1)',2),linear:s.a+n+' + '+s.b}[kind];
    return row(menu('kind',T('圖形','Pattern'),[['triangle',T('三角形','Triangular')],['square',T('正方形','Square')],['odd',T('奇數','Odd')],['even',T('偶數','Even')],['linear',T('固定增量','Constant increment')]],kind)+
      range('position',n,1,9,index)+(kind==='linear'?range('a','a',1,5,s.a)+range('b','b',0,7,s.b):''))+
      figures.map((count,i)=>'<div class="pattern-row">'+Array.from({length:count},(_,j)=>'<span class="pattern-dot '+(reveal&&(i===index-1||kind==='square'&&j===index-1)?'fresh':'')+'"></span>').join('')+'</div>').join('')+
      statement(n+' = '+index,true)+result(T('新增的點','New dots')+' = '+(val-before))+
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
  function applicationLab(){
    const a=s.a,b=s.b,qty=s.qty,total=a*qty+b;
    const comparison=s.mode!==0,multiple=s.mode===2;
    const larger=multiple?a*qty:qty+b;
    const shorter=s.unknown===0?x:multiple?R.fraction(x,a):x+' − '+b;
    const longer=s.unknown===0?(multiple?a+x:x+' + '+b):x;
    const given=comparison?(multiple?T('較長量是較短量的 '+a+' 倍。','The longer quantity is '+a+' times the shorter.'):
      T('較長量比較短量多 '+b+' 單位。','The longer quantity exceeds the shorter by '+b+' units.'))+
      ' '+T('兩量的和是 '+(qty+larger)+'。','Their sum is '+(qty+larger)+'.'):
      T('固定費 $'+b+'，每人 $'+a+'，總費用 $'+total+'。','Fixed fee $'+b+', $'+a+' per person, and $'+total+' in total.');
    const relation=comparison?shorter+' + ('+longer+')':b+' + '+a+x;
    const equationHtml=relation+' = '+(comparison?qty+larger:total);
    const answer=comparison&&s.unknown?larger:qty;
    const units=comparison?T('單位長度','length units'):T('人','people');
    const solving=comparison?x+' = '+(s.unknown&&multiple?R.fraction((qty+larger)+' × '+a,a+1):multiple?
      R.fraction(qty+larger,a+1):R.fraction((qty+larger)+(s.unknown?' + ':' − ')+b,2))+' = '+answer:
      x+' = '+R.fraction(total+' − '+b,a)+' = '+answer;
    const named=comparison?T(s.unknown===0?'較短量':'較長量',s.unknown===0?'shorter length':'longer length'):T('參加人數','number of participants');
    const totalChoices=Array.from({length:12},(_,i)=>{
      const size=i+3;
      return [size,comparison?(multiple?(1+a)*size:2*size+b):'$'+(a*size+b)];
    });
    return row(menu('mode',T('情境','Context'),[[0,T('活動費','Activity cost')],[1,T('長度相差','Difference of lengths')],[2,T('長度倍數','Multiple of a length')]],s.mode)+
      (!comparison||multiple?range('a',multiple?T('倍數','Multiplier'):T('每人費用','Rate'),2,10,a):'')+
      (!multiple?range('b',T('差額／固定費','Difference / fixed fee'),1,12,b):'')+
      menu('qty',comparison?T('兩量的總和','Sum of the two quantities'):T('總費用','Total cost'),totalChoices,qty))+
      (comparison?row(button('unknown',T('切換哪一個量是 x','Switch what x represents'))):'')+
      '<p>'+given+'</p><div class="bar-model" data-receiver="equation-zone">'+
      '<div style="width:'+(comparison?qty/larger*100:100*(a*qty)/total)+'%">'+(comparison?(reveal?shorter:T('較短量','Shorter length')):(reveal?T('每人費用','Per person')+' × '+x:T('按人數收費','Per-person charges')))+'</div>'+
      '<div style="width:'+(comparison?100:100*b/total)+'%">'+(comparison?(reveal?longer:T('較長量','Longer length')):T('另加固定費','Fixed fee')+' $'+b)+'</div></div>'+
      row(card('show-equation',T('列出數量關係','Build the equation'))+zone('equation-zone',T('方程欄','Equation area')))+
      (reveal?'<ol><li>'+T('設 ','Let ')+x+' '+T('表示','represent')+' '+named+' ('+units+')</li><li>'+
        statement(equationHtml,true)+'</li>'+
        (reveal>=2?'<li>'+result(solving,2)+'</li><li>'+named+' '+answer+' '+units+' · '+T('驗算','Check')+' '+
          (comparison?qty+' + '+larger+' = '+(qty+larger):b+' + '+a+' × '+qty+' = '+total)+'</li>':'')+'</ol>':'');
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
    const [view,zh,en]=pages[key];
    const open=new Set(Array.from(host.querySelectorAll('details[open]')).map(d=>d.dataset.demoDetails));
    host.innerHTML='<h2>'+T(zh,en)+'</h2>'+view()+
      (notice?'<output class="wrong">'+notice+'</output>':'')+
      row(button('example',T('換示例','New example'))+button('reset',T('重設','Reset'))+button('undo',T('復原','Undo'))+
        button('redo',T('重做','Redo'))+button('reveal',T(...revealLabels[Math.min(reveal,revealMax-1)]))+
        (reveal?button('conceal',T('隱藏結果','Hide results')):''));
    host.querySelectorAll('details').forEach(d=>{if(open.has(d.dataset.demoDetails))d.open=true;});
    for(const [name,disabled] of [['undo',!undo.length],['redo',!redo.length],['reveal',reveal>=revealMax]]){
      host.querySelector('[data-model="'+name+'"]').disabled=disabled;
    }
    if(selected)host.querySelector('[data-model="'+selected+'"]')?.setAttribute('aria-pressed','true');
  }
  function divide(d){
    const values=s.used.reduce((ns,p)=>ns.map(v=>v%p===0?v/p:v),[s.a,s.b,s.c]);
    const matching=values.filter(v=>v%d===0).length;
    if(legal(s.mode==='hcf'?matching===3:matching>=2,'這個除數不符合目前目標。','This divisor does not satisfy the current goal.'))edit(()=>s.used.push(d));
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
    if(action==='digit'&&receiver==='slot'){
      if(legal(!(param==='0'&&index==='0'),'首位不可填 0。','The first digit cannot be zero.'))edit(()=>{s.digits[index]=Number(param);s.missing=-1;});
    }
    if(action==='split'&&receiver==='leaf')split(Number(param),Number(index));
    if(action==='divide'&&to==='divide-row')divide(Number(param));
    if(action==='match'&&to==='factor-match'){
      const p=Number(param),counts=[s.a,s.b,s.c].map(v=>N.primes(v).filter(f=>f===p).length);
      const limit=s.mode==='hcf'?Math.min(...counts):Math.max(...counts);
      if(legal(s.matched.filter(f=>f===p).length<limit,'此質因數已達可取次數。','This prime has reached its allowable count.'))edit(()=>s.matched.push(p));
    }
    if(action==='continue'&&to==='next-term')edit(()=>s.nextPlaced=Number(param));
    if(action==='classify'&&receiver==='class')edit(()=>s.decision=index);
    if(action==='counter'&&receiver==='counter'){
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
    if(from==='show-equation'&&to==='equation-zone'){reveal=Math.max(reveal,1);selected=null;render();}
  }
  const destinations={digit:'slot',split:'leaf',divide:'divide-row',match:'factor-match',continue:'next-term',classify:'class',counter:'counter',symbol:'expression-zone',substitute:'formula-zone',transpose:'right-side','show-equation':'equation-zone'};
  AlgebraDrag.connect(host,{target:(from,to)=>destinations[from.split(':')[0]]===to.split(':')[0]&&from!==to,drop:operate});
  host.addEventListener('click',e=>{
    const code=e.target.closest('[data-model]')?.dataset.model;
    if(!code)return;
    const [action,param]=code.split(':');
    if(action==='undo')return undoKey();
    if(action==='redo')return redoKey();
    if(action==='reset'||action==='example'){if(action==='example')seed++;s=initial();undo=[];redo=[];selected=null;notice='';reveal=0;return render();}
    if(action==='reveal'||action==='conceal'){
      reveal=action==='conceal'?0:Math.min(reveal+1,revealMax);
      render();
      host.querySelector('[data-model="'+(reveal===revealMax?'conceal':'reveal')+'"]')?.focus({preventScroll:true});
      return;
    }
    if(action==='array')return edit(()=>s.active++);
    if(action==='unknown')return edit(()=>s.unknown=1-s.unknown);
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
    if(action==='equation-zone')return operate('show-equation',code);
    selected=selected===code?null:code;render();
  });
  function assign(field,value){
    if(key==='1.1'&&field==='length'){
      s.digits=Array.from({length:value},(_,i)=>s.digits[i]??0);s.missing=-1;return;
    }
    s[field]=value;
    if(key==='1.2'&&field==='number'){s.leaves=null;s.branches={};s.active=0;selected=null;}
    if(key==='1.3'&&field!=='view'){s.used=[];s.matched=[];}
    if(key==='1.4'||key==='2.3')s.tree=null;
    if(key==='3.1'&&field!=='quantity')s.parts=[];
    if(key==='3.3'&&field==='pattern')s.nextPlaced=null;
    if(key==='4.1'&&field==='category')s.decision=null;
  }
  host.addEventListener('input',e=>{
    const target=e.target,field=target.dataset.parameter;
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
