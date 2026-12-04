(function(root) {
  'use strict';

  const A=root.Algebra, O=root.PolynomialOperations, M=root.MathRenderer, G=root.S1Planar, products=root.S3FactorProducts;
  const T=A.term;
  const intro = {
    one: ['一元交叉法','One-variable cross-method'],
    two: ['二元交叉法','Two-variable cross-method']
  };
  const variables={one:['x'],two:['u','v']};
  const cases={
    one:[
      ['monic',['首項係數是 1','Monic target'],1,1,7,1,-5],
      ['opposite',['調轉中項符號','Opposite middle sign'],1,1,5,1,-7],
      ['general',['兩個不同的首項','Unequal leading terms'],1,3,2,2,3],
      ['negative',['負的首項係數','Negative leading term'],-1,3,1,2,-3],
      ['content',['重排的多項式','Reordered polynomial'],2,3,2,2,-3],
      ['repeat',['相同的因式','Repeated factor'],1,2,-3,2,-3]
    ],
    two:[
      ['general',['兩個不同的首項','Unequal leading terms'],1,3,-2,2,5],
      ['monic',['首項係數是 1','Monic target'],1,1,4,1,-7],
      ['negative',['負的首項係數','Negative leading term'],-1,2,3,3,-2],
      ['repeat',['相同的因式','Repeated factor'],1,2,-1,2,-1],
      ['content',['有數值公因數','Numerical common factor'],3,2,1,3,2]
    ]
  };
  
  function termsFor(mode,k,p,r,q,s) {
    const y=mode==='two'?1:0;
    return {k, slots:[T(p,1),T(r,0,y),T(q,1),T(s,0,y)]};
  }
  const collect = terms => O.simplify(terms).sort((a,b)=>(b.x+b.y)-(a.x+a.y)||b.x-a.x);
  function trial(slots,k=1) {
    const pair=(i,j)=>slots[i] && slots[j] ? O.multiply(slots[i],slots[j]) : null;
    const ends=[pair(0,2),pair(1,3)],cross=[pair(0,3),pair(1,2)];
    const inside=slots.every(Boolean)?collect([...ends,...cross]):null;
    return {ends,cross,inside,expanded:inside && collect(inside.map(t=>({...t,n:t.n*k})))};
  }
  function example(mode,id) {
    const c=cases[mode].find(row=>row[0]===id);
    if(!c)return null;
    const source=termsFor(mode,...c.slice(2)), target=trial(source.slots,source.k).expanded;
    return {...source,target};
  }
  function monomial(t,letters,signed=false) {
    return A.display(t,signed).replace(/<i>(x|y)<\/i>/g,(_,v)=>M.variable(letters[v==='x'?0:1]));
  }
  function expression(terms,letters) {
    return terms.length ? terms.map((t,i)=>i?monomial(t,letters,true).replace(/^([+−])/,'$1 '):monomial(t,letters)).join(' ') : '0';
  }
  function plain(markup) {
    return markup.replace(/<sup>2<\/sup>/g,'²').replace(/<[^>]+>/g,'');
  }
  function bracket(pair,letters){return '('+expression(pair,letters)+')';}
  function factored(k,left,right,letters) {
    return (k===1?'':k===-1?'−':G.number(k))+bracket(left,letters)+bracket(right,letters);
  }
  function makeInitial(mode,id=cases[mode][0][0]) {
    const fixed=mode==='one' && ['monic','opposite'].includes(id);
    return {id,k:1,slots:fixed?[T(1,1),null,T(1,1),null]:[null,null,null,null],
      kind:fixed?'c':'x',choice:null,focus:null};
  }
  function mismatch(expected,actual) {
    const wanted=collect(expected), got=collect(actual);
    const order=[...wanted,...got.filter(t=>!wanted.some(e=>O.like(t,e)))];
    for(const key of order){
      const a=wanted.find(t=>O.like(key,t))?.n||0, b=got.find(t=>O.like(key,t))?.n||0;
      if(a!==b)return {key:{...key,n:1},needed:a,got:b};
    }
    return null;
  }
  const divisors = n=>Array.from({length:Math.abs(n)},(_,i)=>i+1).filter(i=>n%i===0);
  function optionsFor(mode,state,kind=state.kind) {
    const preset=example(mode,state.id), {target}=preset;
    const inner=kind==='x'?target[0].n:target[target.length-1].n;
    const factors=divisors(inner);
    return factors.flatMap(n=>[n,-n]);
  }
  const token = (kind,n) => kind+':'+n;
  function decode(mode,s,key) {
    const [kind,value]=String(key).split(':'), n=Number(value);
    if(!['x','c',...(mode==='two'?['y']:[])].includes(kind)||!optionsFor(mode,s,kind).includes(n))return null;
    return T(n,kind==='x'?1:0,kind==='y'?1:0);
  }
  const slotIndex = key=>/^slot-[0-3]$/.test(key)?Number(key.slice(-1)):-1;
  function put(s,i,t) {
    const slots=s.slots.slice();slots[i]=t;
    return {...s,slots,choice:null,focus:null};
  }
  const actions = (...parts)=>G.actions(parts.join(''));
  const line = s=>'<p class="lab-caption">'+s+'</p>';
  const output = (key,s)=>'<div data-lab-result data-cross-result="'+key+'">'+s+'</div>';
  function svgText(x,y,text,color=G.colors.ink,size=19) {
    return '<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="middle" dominant-baseline="central" style="font-family:var(--font-math)" font-size="'+size+'" paint-order="stroke" stroke="#f7fafb" stroke-width="3" stroke-linejoin="round">'+text+'</text>';
  }
  function svgTerm(t,letters,signed) {
    return plain(monomial(t,letters,signed));
  }
  function board(s,mode,u,stage) {
    const letters=variables[mode], centers=[[66,40],[266,40],[66,137],[266,137]];
    let body='<rect x="1" y="1" width="330" height="176" rx="15" fill="#f6f9fb" stroke="#d6e1e8"/>';
    if(u.visible('cross')){
      for(const [j,[i,k,color,fromX,toX,labelX]] of [[0,3,'#295f9e',102,230,143],[1,2,'#08796e',230,102,153]].entries()){
        if(!stage.cross[j])continue;
        body+='<g data-lab-result data-diagonal="'+i+'-'+k+'"><path d="M'+fromX+' 53 L'+toX+' 124" fill="none" stroke="'+color+'" stroke-width="3"'+(j?' stroke-dasharray="6 4"':'')+'/>'+
          svgText(labelX, j?100:77,svgTerm(stage.cross[j],letters,true),color,17)+'</g>';
      }
    }
    for(const [i,[x,y]] of centers.entries()){
      const t=s.slots[i], receiver='slot-'+i, text=t?svgTerm(t,letters,i%2===1):'□';
      const which=i%2===0?u.t('第一項','first term'):u.t('第二項','second term');
      const label=u.t('因式','Factor')+' '+(Math.floor(i/2)+1)+' · '+which+' · '+(t?plain(monomial(t,letters)):u.t('空格','empty'));
      body+='<g role="button" tabindex="0" data-lab-action="slot" data-value="'+i+'" data-receiver="'+receiver+'" aria-label="'+M.escape(label)+'" style="cursor:pointer">'+
        '<rect x="'+(x-39)+'" y="'+(y-24)+'" width="78" height="48" rx="9" fill="'+(s.focus===i?'#e5f4ef':'#fff')+'" stroke="'+(s.focus===i?'#087a73':'#718aa0')+'" stroke-width="2"'+(!t?' stroke-dasharray="5 3"':'')+'/>'+
        svgText(x,y,text,t?'#172238':'#768697',24)+'</g>';
    }
    return u.svg(body,['兩列因式卡，按交叉方向配對','Two factor rows with diagonal pairings'],332,178,'group');
  }
  function makeLab(mode) {
    const letters=variables[mode];
    return {
      title:intro[mode],initial:()=>makeInitial(mode),resetPresentationOn:['case'],
      canDrop:(s,src,dst)=>slotIndex(dst)>=0 && !!decode(mode,s,src),
      act(s,key,value){
        if(key==='case'){
          if(s.id===value||!example(mode,value))return s;
          if(mode==='one' && ['monic','opposite'].includes(s.id) && ['monic','opposite'].includes(value))return {...s,id:value};
          return makeInitial(mode,value);
        }
        if(key==='kind' && ['c','x',...(mode==='two'?['y']:[])].includes(value))return {...s,kind:value,choice:null};
        if(key==='chip'){
          const t=decode(mode,s,value);
          if(!t)return s;
          return s.focus===null?{...s,choice:value}:put(s,s.focus,t);
        }
        if(key==='erase')return s.focus===null?{...s,choice:'erase'}:put(s,s.focus,null);
        if(key==='slot' && /^[0-3]$/.test(String(value))){
          const i=Number(value);
          return s.choice===null?{...s,focus:s.focus===i?null:i}:put(s,i,s.choice==='erase'?null:decode(mode,s,s.choice));
        }
        if(key==='drop'){
          const [source,dst]=String(value).split('|'), term=decode(mode,s,source), i=slotIndex(dst);
          return term && i>=0 ? put(s,i,term) : s;
        }
        if(key==='swap' && ['left','right','rows'].includes(value)){
          const [p,r,q,t]=s.slots;
          return {...s,choice:null,focus:null,slots:value==='left'?[q,r,p,t]:value==='right'?[p,t,q,r]:[q,t,p,r]};
        }
        if(key==='scalar'){
          const k=Number(value);
          if(Number.isInteger(k)&&k!==0&&Math.abs(k)<=Math.abs(example(mode,s.id).k))return {...s,k};
        }
        return s;
      },
      render(s,u){
        const preset=example(mode,s.id), stage=trial(s.slots,s.k), reordered=mode==='one'&&s.id==='content';
        const ordered=reordered?[preset.target[2],preset.target[0],preset.target[1]]:preset.target;
        const target=M.equation(expression(ordered,letters),true);
        const selector=u.select('case',['目標多項式','Target polynomial'],s.id,cases[mode].map(c=>[c[0],c[1]]));
        const kinds=(mode==='two'?['x','y','c']:['c','x']).map(kind=>u.button('kind',kind==='c'?['常數','Constants']:
          [letters[kind==='x'?0:1]+' 項',letters[kind==='x'?0:1]+' terms'],kind,s.kind===kind));
        const chips=optionsFor(mode,s).map(n=>{
          const id=token(s.kind,n), t=decode(mode,s,id);
          return '<button type="button" data-lab-action="chip" data-value="'+id+'" data-object="'+id+'" class="term-card math" style="touch-action:none" aria-pressed="'+(s.choice===id)+'">'+monomial(t,letters,true)+'</button>';
        });
        const desc=mode==='one'?u.t('兩個常數的積和交叉項的和要符合哪些條件？試調換右邊兩張卡。',
          'Which constant product and cross sum fit the target? Try swapping just the two right-hand cards.'):
          u.t('哪些項相乘會得出混合項？試把一張 v 項卡換成相同係數的常數卡。',
          'Which products give a mixed term? Try replacing one v-term with its coefficient alone.');
        const scalarOptions=divisors(preset.k).flatMap(n=>[n,-n]).sort((a,b)=>b-a);
        const scalar=scalarOptions.length>2||preset.k<0?u.select('scalar',['括號外因數','Outside factor'],s.k,scalarOptions.map(n=>[n,G.number(n)])):'';
        const tools=selector+scalar+line(u.t('拖動項卡到格內，或依次選取項卡和格。','Drag a term to a slot, or select the term and the slot.'))+
          actions(...kinds)+actions(...chips)+u.button('erase',['清除一格','Clear a slot'],undefined,s.choice==='erase');
        const toggles=actions(u.reveal('ends',['顯示兩端乘積','Show end products'],['隱藏兩端乘積','Hide end products']),
          u.reveal('cross',['顯示交叉乘積','Show cross-products'],['隱藏交叉乘積','Hide cross-products']),
          u.reveal('check',['檢查我的乘積','Check my product'],['收起檢查','Hide check']),
          u.reveal('solution',['顯示一組因式','Show one factorization'],['隱藏因式','Hide factorization']));
        let reads='';
        const pairs=([i,j],value)=>value?bracket([s.slots[i]],letters)+bracket([s.slots[j]],letters)+' = '+monomial(value,letters):'□';
        if(u.visible('ends'))reads+=output('ends',u.math(pairs([0,2],stage.ends[0])+'　·　'+pairs([1,3],stage.ends[1])));
        if(u.visible('cross')){
          const [a,b]=stage.cross;
          reads+=output('cross',u.math('↘ '+pairs([0,3],a)+'　·　↙ '+pairs([1,2],b))+
            (a&&b?u.math(expression([a,b],letters)+' = '+expression(collect([a,b]),letters)):''));
        }
        if(u.visible('check')){
          if(!stage.expanded)reads+=output('check',line(u.t('請放好四項，再比較係數。','Place all four terms before comparing coefficients.')));
          else{
            const difference=mismatch(preset.target,stage.expanded);
            const what=difference?plain(monomial(difference.key,letters)):'';
            reads+=output('check',u.math(factored(s.k,s.slots.slice(0,2),s.slots.slice(2),letters)+' = '+expression(stage.expanded,letters))+
              line(difference?u.t('檢查 '+what+' 的係數。試得 '+G.number(difference.got)+'，目標是 '+G.number(difference.needed)+'。',
              'Compare the coefficient of '+what+'. Your trial gives '+G.number(difference.got)+' and the target needs '+G.number(difference.needed)+'.'):
              u.t('每一項的係數都與目標相同。','Every term agrees with the target.')));
          }
        }
        if(u.visible('solution'))reads+=output('solution',u.math(factored(preset.k,preset.slots.slice(0,2),preset.slots.slice(2),letters)));
        const current=s.slots.some(Boolean)?u.math((s.k===1?'':s.k===-1?'−':G.number(s.k))+
          [0,2].map(i=>'('+(s.slots[i]?monomial(s.slots[i],letters):'□')+' '+(s.slots[i+1]?monomial(s.slots[i+1],letters,true):'+ □')+')').join('')):'';
        const workspace=target+G.workspace(board(s,mode,u,stage)+current,tools)+line(desc);
        return workspace+actions(u.button('swap',['互換右列','Swap right terms'],'right'),u.button('swap',['互換左列','Swap left terms'],'left'),
          u.button('swap',['交換整個因式','Exchange whole factors'],'rows'))+toggles+reads;
      }
    };
  }

  const choose=(rng,values)=>values[G.integer(rng,0,values.length-1)];
  const sidePairs=[[1,2],[1,3],[1,5],[1,7],[2,3],[2,5],[3,2],[3,4],[4,3],[5,2]];
  const families={one:[['pair','missing'],['factor','negative'],['transfer','arrangements','content']],
    two:[['diagonal','changed-letter'],['factor','negative'],['transfer','group','content']]};
  function original(mode,family,rng,canonical=false) {
    const letters=mode==='one'?['x']:family==='transfer'?['m','n']:['u','v'];
    let [p,r]=choose(rng,sidePairs), [q,s]=choose(rng,sidePairs);
    r*=choose(rng,[-1,1]);s*=choose(rng,[-1,1]);
    if(p*s+q*r===0)s=-s;
    let k=family==='negative'?-1:family==='content'?choose(rng,[-3,-2,2,3]):1;
    let shift=choose(rng,[-5,-4,-3,-2,2,3,4,5]);
    if(family==='transfer'){
      if(canonical)[k,p,r,q,s]=mode==='one'?[2,3,2,2,-3]:[1,5,2,2,-3];
      else{
        [p,r]=choose(rng,sidePairs);
        [q,s]=choose(rng,sidePairs.filter(([lead,tail])=>p*tail!==lead*r));
        s=-s;k=mode==='one'?choose(rng,[-3,-2,2,3]):1;
      }
    }else if(family==='arrangements'){
      if(canonical)[p,r,q,s]=[3,2,2,3];
      else{
        [p,q]=choose(rng,[[1,2],[2,3],[3,4],[4,1],[5,3]]);
        [r,s]=choose(rng,[[2,5],[-3,2],[3,-2],[4,1],[-2,-3]]);
      }
    }else if(family==='group'&&canonical){
      [k,p,r,q,s,shift]=[1,3,-2,2,5,-4];
    }else if(family==='pair'){
      p=1;q=1;s=-r===s?s+1:s;
      if(!s || s===r)s=r>0?-r-1:-r+1;
    }
    const source=termsFor(mode,k,p,r,q,s), stage=trial(source.slots,k);
    return {letters,k,p,r,q,s,source,stage,shift};
  }
  const formatProduct=(data)=>factored(data.k,data.source.slots.slice(0,2),data.source.slots.slice(2),data.letters);
  function factorQuestion(mode,family,data) {
    const {letters,source,stage}=data;
    const extended=family==='group';
    const target=extended?collect([...stage.expanded,T(data.shift*data.q,1),T(data.shift*data.s,0,1)]):stage.expanded;
    const reordered=mode==='one'&&(family==='transfer'||family==='content');
    const order=reordered?[target[2],target[0],target[1]]:target;
    const product=extended?factored(1,source.slots.slice(2),[...source.slots.slice(0,2),T(data.shift)],letters):formatProduct(data);
    const publicTarget=plain(expression(order,letters));
    const transfer=mode==='two' && family==='transfer';
    const negative=collect(stage.cross.filter(t=>t.n<0));
    const nums=negative.length?negative[0]:null;
    const crossPlain=nums?plain(monomial(nums,letters)):'';
    const prompt=extended?['把下式完全分解為整係數因式。找出兩組可共用的括號。',
      'Factorize completely over the integers. Look for a bracket shared by the quadratic and linear terms.']:
      transfer?['先用兩個括號完全分解下式，再輸入帶負號的交叉乘積（寫成單項式）。兩項一起提交。',
        'Factorize completely as two brackets, then enter the negative cross-product as a single monomial. Submit both together.']:
        ['把下式完全分解為整係數因式，括號外提出所有數值公因數。',
          'Factorize completely over the integers, taking all numerical common factors outside the brackets.'];
    const hint=extended?['先分解前三個二次項，再從後兩項提出與其相同的整個括號。',
      'Factorize the three quadratic terms first. Look for one of those brackets again in the last two terms.']:
      ['兩端各自的乘積要正確，再檢查兩個交叉乘積合成的項。',
        'Match the two end products, then check what the two cross-products combine to give.'];
    const result=plain(product);
    const groupedTail=G.number(data.shift)+plain(bracket(source.slots.slice(2),letters));
    const worked=extended?['前三項是 '+plain(formatProduct(data))+'，後兩項是 '+groupedTail+'。提出共同括號得 '+result+'。',
      'The quadratic terms give '+plain(formatProduct(data))+', while the remaining terms give '+groupedTail+'. Extract the shared bracket to get '+result+'.']:
      [result+'。括號內的交叉乘積為 '+plain(monomial(stage.cross[0],letters))+' 和 '+plain(monomial(stage.cross[1],letters))+'。',
        result+'. Within the brackets, the two cross-products are '+plain(monomial(stage.cross[0],letters))+' and '+plain(monomial(stage.cross[1],letters))+'.'];
    const mono = raw => {
      let normalized=String(raw??'').normalize('NFKC').replace(/[−–]/g,'-').replace(/\s+/g,'');
      normalized=normalized.replace(/[a-z]/g,l=>({'0':'x','1':'y'}[letters.indexOf(l)]||'?'));
      const t=A.parseTerm(normalized);
      return !!t && nums && O.like(t,nums) && t.n===nums.n && t.d===1;
    };
    const verify = raw=>products.check(raw,target,letters);
    const q={family, publicTarget, prompt, hint, solution:worked, answer:transfer?[result,crossPlain]:result,
      figure:u=>u.math(expression(order,letters)), target,
      grade(raw) {
        if(transfer)return Array.isArray(raw)&&raw.length===2&&verify(raw[0]).ok&&mono(raw[1]);
        return verify(raw).ok;
      },
      diagnose(raw) {
        const v=verify(transfer?raw?.[0]:raw);
        if(v.ok&&transfer)return ['因式分解正確。另找積為負數的一對交叉項，保留兩個變數。',
          'Your factorization works. Find the diagonal with a negative product and include both variables.'];
        if(v.reason==='incomplete')return ['你的式子展開後正確。檢查還可提出的數值公因數、共同括號或未分解的二次因式。',
          'Your expression expands correctly. Check for numerical content left in a bracket, a shared bracket or a quadratic factor still to split.'];
        if(v.reason==='syntax')return ['以兩個括號表示乘積，數值公因數放在外面；每項保留原變數。',
          'Write the product with brackets and an outside numerical factor where needed. Keep the original variable letters.'];
        const diff=mismatch(target,v.actual);
        if(mode==='two' && v.actual.some(t=>t.x+t.y<2) && !extended)return ['你的括號產生了一次項或常數。檢查第二項是否保留了另一個變數，以及哪些項能合併。',
          'Your brackets produce a linear or constant term. Check that the second terms retain their variable and identify which products are like terms.'];
        if(diff){
          const term=plain(monomial(diff.key,letters));
          return ['乘回後 '+term+' 的係數是 '+G.number(diff.got)+'，而題目需要 '+G.number(diff.needed)+'。請追查產生該項的乘積。',
            'Your expansion gives coefficient '+G.number(diff.got)+' for '+term+'. The target needs '+G.number(diff.needed)+'. Trace the products that make this term.'];
        }
        return hint;
      }};
    if(transfer)q.fields=[['完整乘積','Complete product'],['帶負號的交叉乘積','Negative cross-product']];
    return q;
  }
  function generate(mode,rng,level,family=choose(rng,families[mode][level]),canonical=false) {
    const data=original(mode,family,rng,canonical), {letters,p,r,q,s,source,stage}=data;
    if(['factor','negative','transfer','content','group'].includes(family))return factorQuestion(mode,family,data);
    const publicTarget=plain(expression(stage.expanded,letters)), output=u=>u.math(expression(stage.expanded,letters));
    const hint=['從一個括號的第一項乘另一個括號的第二項，兩個方向都要核對。',
      'Multiply the first term of one bracket by the second term of the other. Check both directions.'];
    if(family==='arrangements'){
      const answer=[p*r+q*s,p*s+q*r].sort((a,b)=>a-b);
      const first=plain(monomial(T(p,1),letters)),second=plain(monomial(T(q,1),letters));
      const signed=n=>G.number(n);
      const trace=(v,w)=>signed(p*w)+' + ('+signed(q*v)+') = '+signed(p*w+q*v);
      return {family,prompt:['首項固定為 '+first+' 和 '+second+'。右面兩格必須各用一次 '+signed(r)+' 和 '+signed(s)+'。求所有可能的中項係數，用逗號分隔。',
        'The leading slots are fixed at '+first+' and '+second+'. Use '+signed(r)+' and '+signed(s)+' once each in the right slots. Enter all possible middle coefficients, separated by a comma.'],
        figure:u=>u.math('('+monomial(T(p,1),letters)+' + □)('+monomial(T(q,1),letters)+' + □)'),answer:answer.join(', '),hint,
        solution:['兩個配置的交叉和分別是 '+trace(r,s)+' 和 '+trace(s,r)+'。','The diagonal sums are '+trace(r,s)+' and '+trace(s,r)+'.'],
        grade(raw){const arr=String(raw).normalize('NFKC').replace(/−/g,'-').split(/[,;、]/).map(i=>i.trim());return arr.length===2&&arr.every(a=>/^[+-]?\d+$/.test(a))&&arr.map(Number).sort((a,b)=>a-b).join()===answer.join();},
        diagnose:raw=>String(raw).match(/[,，、;]/)?hint:['試交換右列的兩張卡，再算另一次交叉和。','Swap the two right-hand cards and find the other cross sum.']};
    }
    if(family==='pair'){
      const options=[[r,s],[-r,-s],[r,-s],[-r,s]].map(([a,b])=>'('+G.number(a)+', '+G.number(b)+')');
      const answer=options[0], order=options.slice(1);order.splice(G.integer(rng,0,3),0,answer);
      return {family,prompt:['首兩項均是 x。哪一對有號常數同時符合目標的中項和常數項？',
        'Both leading terms are x. Which pair of signed constants fits both the middle term and the constant term?'],
        figure:output,publicTarget, options:order,answer,hint,
        solution:['兩數的和為 '+G.number(r+s)+'，積為 '+G.number(r*s)+'，所以選 '+answer+'。',
          'The constants add to '+G.number(r+s)+' and multiply to '+G.number(r*s)+', giving '+answer+'.'],
        diagnose(raw){return raw===options[1]?['兩端乘積相同，但兩個交叉項的和符號相反。','The end products match, but the cross sum has the opposite sign.']:['先把兩個常數相乘，再與目標的常數項比較。','First multiply the two constants and compare with the constant term of the target.'];}};
    }
    if(family==='missing'){
      const lhs=expression(stage.expanded,letters);
      return {family,publicTarget,prompt:['填上缺去的有號整數。','Enter the missing signed integer.'],
        figure:u=>u.math(lhs+' = '+bracket(source.slots.slice(0,2),letters)+'('+monomial(source.slots[2],letters)+' + □)'),
        answer:s,hint,solution:['常數項為 '+G.number(r*s)+'，除以 '+G.number(r)+' 得 '+G.number(s)+'。再核對交叉和 '+G.number(p*s+q*r)+'。',
          'Divide the constant '+G.number(r*s)+' by '+G.number(r)+' to get '+G.number(s)+'. The cross sum is '+G.number(p*s+q*r)+'.'],
        grade:raw=>G.gradeNumber(raw,s),diagnose:raw=>Number(raw)===-s?['檢查常數項相乘後的符號。','Check the sign of the constant product.']:hint};
    }
    if(family==='diagonal'){
      const product=plain(monomial(stage.cross[0],letters));
      const options=[product,G.number(-p*s)+'uv',G.number(p*s)+'u²',G.number(p*s)+'v²'];
      const order=options.slice(1);order.splice(G.integer(rng,0,3),0,product);
      return {family,prompt:['從第一個括號的 u 項乘第二個括號的 v 項，得到哪個交叉乘積？',
        'Multiply the u-term in the first bracket by the v-term in the second. Which cross-product do you obtain?'],
        figure:u=>u.math(formatProduct(data)),options:order,answer:product,hint,
        solution:['('+plain(monomial(source.slots[0],letters))+')('+plain(monomial(source.slots[3],letters))+') = '+product+'。',
          '('+plain(monomial(source.slots[0],letters))+')('+plain(monomial(source.slots[3],letters))+') = '+product+'.'],
        diagnose:raw=>raw===options[1]?['留意兩個有號係數相乘的符號。','Check the sign of the product of the two coefficients.']:
          ['兩個不同變數相乘產生 uv。平方源自相同變數相乘。','Two different variables multiply to give uv. A square uses two copies of one variable.']};
    }
    const changed=[...source.slots.slice(0,3),T(s)], mid=q*r;
    return {family,prompt:['第二個括號的末項是一個常數。展開並合併後，uv 的係數是多少？',
      'The second bracket ends with a constant. After collecting, what is the coefficient of uv?'],
      figure:u=>u.math(factored(1,changed.slice(0,2),changed.slice(2),letters)),answer:mid,hint,grade:raw=>G.gradeNumber(raw,mid),
      solution:['只有 ('+plain(monomial(changed[1],letters))+')('+plain(monomial(changed[2],letters))+') 產生 uv，其係數為 '+G.number(mid)+'。',
        'Only ('+plain(monomial(changed[1],letters))+')('+plain(monomial(changed[2],letters))+') gives uv, with coefficient '+G.number(mid)+'.'],
      diagnose:raw=>Number(raw)===p*s+q*r?['第一個 u 項乘常數只得 u 項，不能與 uv 項合併。','Multiplying the first u-term by a constant produces u. It cannot be collected with uv.']:hint};
  }
  const sections=['one','two'].map((mode,i)=>{
    const counts=[0,0,0];
    return {number:i+2,path:mode==='one'?'1.2-one-variable-cross-method':'1.3-two-variable-cross-method',
      title:mode==='one'?['一元二次多項式的十字相乘法','Cross-method for Quadratics in One Variable']:
        ['二元二次多項式的十字相乘法','Cross-method for Quadratics in Two Variables'],
      modules:[makeLab(mode)],generate:(rng,level)=>generate(mode,rng,level),
      practice(rng,level){
        const count=counts[level]++, types=families[mode][level];
        return generate(mode,rng,level,types[count%types.length],count<types.length);
      }};
  });
  root.S3CrossSections=sections;
  if(typeof module!=='undefined'&&module.exports)module.exports={sections,trial,example,generate,makeInitial};
})(globalThis);
