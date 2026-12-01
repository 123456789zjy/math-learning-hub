(function(root) {
  const G=root.S1Planar, M=root.MathRenderer;
  const frac=M.fraction;
  const n=G.number;
  const expr=(x,c)=>x+(c<0?' − ':' + ')+Math.abs(c);
  const bracket=x=>'('+x+')';
  const controls=html=>'<div class="controls">'+html+'</div>';
  const note=(u,zh,en)=>'<p>'+u.t(zh,en)+'</p>';
  const readout=(u,zh,en)=>'<p data-lab-result>'+u.t(zh,en)+'</p>';
  const reveal=(u,k,zh,en)=>u.reveal(k,[zh,en],['收起 · '+zh,'Hide · '+en]);
  const field=(u,s,key,title,lo,hi)=>u.range(key,title,s[key],lo,hi);
  const round=x=>n(G.round(x,5));

  function fractionCase(mode,c) {
    const plus=expr('x',c), minus=expr('x',-c);
    if(mode==='repeat')return {top:'x²'+bracket(plus),bottom:'x²',factors:['x','x',plus],den:['x','x'],root:0,num:x=>x*x*(x+c),div:x=>x*x};
    if(mode==='squares')return {top:expr('x²',-c*c),bottom:minus,factors:[minus,plus],den:[minus],root:c,
      num:x=>x*x-c*c,div:x=>x-c};
    if(mode==='opposite')return {top:bracket(c+' − x')+bracket(plus),bottom:minus,
      factors:['−1',minus,plus],den:[minus],root:c,num:x=>(c-x)*(x+c),div:x=>x-c};
    return {top:plus,bottom:expr('x',c+2),factors:[plus],den:[expr('x',c+2)],root:-c-2,num:x=>x+c,div:x=>x+c+2};
  }

  const simplify={
    title:['選擇可約去的因式','Choose factors to cancel'],
    initial:()=>({mode:'squares',c:2,x:3,expanded:false,top:-1,bot:-1,removed:false,gone:[],taken:[]}),
    act(s,k,v){
      if(k==='mode'||k==='c')return {...this.initial(),x:s.x,c:k==='c'?Number(v):s.c,mode:k==='mode'?v:s.mode};
      if(k==='x')return {...s,x:Number(v)};
      if(k==='factor')return {...s,expanded:!s.expanded,top:-1,bot:-1,removed:false,gone:[],taken:[]};
      if(k==='top'||k==='bot')return {...s,[k]:s[k]===Number(v)?-1:Number(v),removed:false};
      if(k==='drop'){const [src,dst]=v.split('|');return this.act({...s,top:Number(src.slice(1)),bot:Number(dst.slice(1))},'cancel');}
      if(k==='cancel'){
        const m=fractionCase(s.mode,s.c),t=m.factors[s.top],b=m.den[s.bot];
        return t&&t===b&&!s.gone.includes(s.top)&&!s.taken.includes(s.bot)?{...s,gone:[...s.gone,s.top],taken:[...s.taken,s.bot],top:-1,bot:-1,removed:t}:{...s,removed:true};
      }
    },
    render(s,u){
      const m=fractionCase(s.mode,s.c);
      const solved=typeof s.removed==='string';
      const toProduct=(parts,omit)=>parts.filter((_,i)=>!omit.includes(i)).map(x=>parts.length>1?bracket(x):x).join('')||'1';
      const math=frac(s.expanded?toProduct(m.factors,s.gone):m.top,s.expanded?toProduct(m.den,s.taken):m.bottom);
      const choose=(list,id)=>list.map((item,i)=>(id==='top'?s.gone:s.taken).includes(i)?'':u.button(id,item,i,s[id]===i).replace('<button ','<button '+(id==='top'?'style="touch-action:none" data-object="t'+i+'"':'data-receiver="d'+i+'"')+' ')).join('');
      const pick=s.expanded?note(u,'分子因式','Numerator factors')+controls(choose(m.factors,'top'))+note(u,'分母因式','Denominator factors')+controls(choose(m.den,'bot'))+
        u.button('cancel',['檢查並約去','Check cancellation']):'';
      let feedback='';
      if(s.removed)feedback=solved?readout(u,'分子及分母同除以 '+s.removed+'。原式仍要求 x ≠ '+n(m.root)+'。','Both parts were divided by '+s.removed+'. The original restriction x ≠ '+n(m.root)+' still applies.'):
        readout(u,'要在上下各選一個完整且相同的因式。括號內的 x 只是其中一項。','Select an identical whole factor in each part. An x inside a sum is only a term.');
      const domain=s.gone.length&&!solved?note(u,'保留原定義域：x ≠ '+n(m.root),'Original restriction: x ≠ '+n(m.root)):'';
      const test=u.visible('value')?readout(u,'x = '+n(s.x)+' 時，原式'+(s.x===m.root?'無定義。':'的值約為 '+round(m.num(s.x)/m.div(s.x))+'。'),
        'At x = '+n(s.x)+', the original expression '+(s.x===m.root?'is undefined.':'evaluates to approximately '+round(m.num(s.x)/m.div(s.x))+'.')):'';
      return G.workspace(u.math(math)+domain+pick+feedback,
        u.select('mode',['探究式子','Choose expression'],s.mode,[['squares',['平方差','Difference of squares']],['opposite',['相反因式','Opposite factors']],['sum',['兩個不同的和','Two different sums']],['repeat',['重複的因式','Repeated factors']]])+
        field(u,s,'c',['常數 c','Constant c'],1,6)+u.button('factor',s.expanded?['恢復原式','Restore original']:['辨認完整因式','Expose whole factors'])+
        field(u,s,'x',['代入 x','Substitute x'],-8,8)+reveal(u,'value','檢查代入值','Test this value')+test);
    }
  };

  const operations={
    title:['分母與運算','Denominators and operations'],
    initial:()=>({op:'+',a:2,b:3,c:2,work:'',first:'',second:'',attempt:false,nt:'',dt:'',cancelled:[],crossed:null}),
    act(s,k,v) {
      if(k==='op')return {...this.initial(),a:s.a,b:s.b,c:s.c,op:v};
      if(['a','b','c'].includes(k))return {...s,[k]:Number(v),attempt:false};
      if(k==='work')return {...s,work:v,attempt:false,nt:'',dt:'',cancelled:[],crossed:null};
      if(['nt','dt'].includes(k))return {...s,[k]:v,crossed:null};
      if(k==='cross')return {...s,crossed:s.nt!==''&&s.nt===s.dt,cancelled:s.nt!==''&&s.nt===s.dt?[...new Set([...s.cancelled,s.nt])]:s.cancelled,nt:'',dt:''};
      if(['first','second'].includes(k))return {...s,[k]:v,attempt:false};
      if(k==='check')return {...s,attempt:true};
    },
    render(s,u){
      const X='x',V=bracket(expr(X,s.c)),A=s.a,B=s.b,add=['+','−'].includes(s.op),div=s.op==='÷';
      const original=add?frac(A,X)+' '+s.op+' '+frac(B,V):frac(A+V,X)+' '+s.op+' '+(div?frac(B+V,X):frac(X,B+V));
      let stage='',choices='',correct=false,help;
      if(add){
        const factor=[['1','1'],['x','x'],['v',V],['2x','2x'],['2v','2'+V]];
        const labels={'1':'1',x:'x',v:V,'2x':'2x','2v':'2'+V};
        choices=u.select('first',['左式上下同乘','Multiply left by a unit fraction'],s.first,[['',['選擇因式','Choose factor']],...factor])+
          u.select('second',['右式上下同乘','Multiply right by a unit fraction'],s.second,[['',['選擇因式','Choose factor']],...factor]);
        const l=labels[s.first]||'1',r=labels[s.second]||'1';
        stage=frac(A+' × '+l,X+' × '+l)+' '+s.op+' '+frac(B+' × '+r,V+' × '+r);
        correct=(s.first==='v'&&s.second==='x')||(s.first==='2v'&&s.second==='2x');
        help=['先令兩個分母相等，並把每個分子同乘相應因式。','Make the denominators equal by multiplying each numerator by the same factor as its denominator.'];
      }else{
        choices=controls(u.button('work',['保留第二式','Keep second fraction'],'keep',s.work==='keep')+u.button('work',['將第二式取倒數','Reciprocate second fraction'],'flip',s.work==='flip'));
        const reciprocal=s.work==='flip'; const top=(div!==reciprocal)?B+V:X,bot=(div!==reciprocal)?X:B+V;
        if(s.work)stage=frac(A+V,X)+' × '+frac(top,bot);
        correct=s.work===(div?'flip':'keep');
        help=div?['除以分式等同乘以它的倒數；要倒轉除數。','Division uses the reciprocal of the divisor.']:['乘法保留兩式的方向；只可約去上下共有的非零因式。','Multiplication keeps both fractions. Cancel only shared nonzero factors across numerator and denominator.'];
      }
      if(!add&&correct){
        const chip=(key,id,value)=>s.cancelled.includes(id)?'<s>'+value+'</s>':u.button(key,value,id,s[key]===id);
        const numFactors=chip('nt','v',V)+chip('nt','x','x'),denFactors=chip('dt','x','x')+chip('dt','v',V);
        choices+=note(u,'分子因式','Numerator factors')+A+' × '+numFactors+note(u,'分母因式','Denominator factors')+B+' × '+denFactors+
          u.button('cross',['約去所選的一對','Cancel selected pair'])+(s.crossed===false?note(u,'兩個所選項必須是相同的完整因式。','Choose identical whole factors above and below.'):'');
      }
      if(!add&&correct&&s.cancelled.length){const left=[A,...(!s.cancelled.includes('v')?[V]:[]),...(!s.cancelled.includes('x')?[X]:[])]; const right=[B,...(!s.cancelled.includes('x')?[X]:[]),...(!s.cancelled.includes('v')?[V]:[])];stage=frac(left.join(' × '),right.join(' × '));}
      const result=add?frac(A+V+' '+s.op+' '+B+'x',X+V):frac(A,B);
      return G.workspace(u.math(original)+(stage?u.math(stage):'')+(s.attempt?(correct?u.math('= '+result)+note(u,'原來的限制仍是 x ≠ 0，x ≠ '+n(-s.c)+'。','Original restrictions: x ≠ 0 and x ≠ '+n(-s.c)+'.'):readout(u,...help)):''),
        u.select('op',['運算','Operation'],s.op,['+','−','×','÷'].map(x=>[x,x]))+
        field(u,s,'a',['第一個係數','First coefficient'],1,8)+field(u,s,'b',['第二個係數','Second coefficient'],1,8)+field(u,s,'c',['括號內常數','Constant in brackets'],1,6)+choices+u.button('check',['檢查這一步','Check this step']));
    }
  };
  function subjectLesson(s) {
    if(s.context==='bracket'){
      const left=s.p,right=s.q;
      const original=left+'(x + a) = '+right+'x + c';
      return {first:original,steps:['expand','group','divide'],
        lines:[left+'x + '+left+'a = '+right+'x + c','('+n(left-right)+')x = c − '+left+'a','x = '+frac('c − '+left+'a',n(left-right))],
        invalid:left===right,check:'x',value:(s.cost-left*s.f)/(left-right),
        givens:'a = '+s.f+' · c = '+s.cost};
    }
    const p=s.p,f=s.f,c=s.cost;
    if(s.divideFirst&&s.unknown==='t')return {first:'C = pt + f',steps:['divide','feeRatio'],lines:[frac('C','p')+' = t + '+frac('f','p'),'t = '+frac('C − f','p')],check:'t',value:(c-f)/p,givens:'C = '+c+' · p = '+p+' · f = '+f};
    if(s.unknown==='f')return {first:'C = pt + f',steps:['product'],lines:['f = C − pt'],check:'f',value:c-p*s.q,givens:'C = '+c+' · p = '+p+' · t = '+s.q};
    return {first:'C = pt + f',steps:['fee','divide'],lines:['C − f = pt','t = '+frac('C − f','p')],check:'t',value:(c-f)/p,givens:'C = '+c+' · p = '+p+' · f = '+f};
  }
  const operationsText={feeRatio:['兩邊減固定費與單價之比','Subtract the fixed fee divided by the unit cost'],fee:['兩邊減 f','Subtract f on both sides'],product:['兩邊減 pt','Subtract pt on both sides'],divide:['兩邊除以未知數的係數','Divide by the coefficient of the unknown'],expand:['展開左括號','Expand the left bracket'],group:['將含 x 項移至同側並抽出 x','Collect x terms and factor out x']};
  const formulas={
    title:['更換公式主項','Change the subject'],
    initial:()=>({context:'fee',unknown:'t',p:3,q:2,cost:30,f:6,step:0,msg:'',divideFirst:false}),
    act(s,k,v){
      if(['context','unknown'].includes(k))return {...s,[k]:v,step:0,msg:'',divideFirst:false};
      if(['p','q','cost','f'].includes(k))return {...s,[k]:Number(v),step:0,msg:'',divideFirst:false};
      if(k==='transform'){
        if(!s.step&&s.context==='fee'&&s.unknown==='t'&&v==='divide')return {...s,step:1,divideFirst:true,msg:''};
        const m=subjectLesson(s);
        if(v==='divide'&&m.invalid)return {...s,msg:'zero'};
        if(v!==m.steps[s.step])return {...s,msg:'route'};
        return {...s,step:s.step+1,msg:''};
      }
    },
    render(s,u){
      const m=subjectLesson(s),br=s.context==='bracket';
      const choices=br?['expand','group','divide']:(s.divideFirst?['feeRatio','divide','product']:['fee','product','divide']);
      const terminal=s.step>=m.steps.length;
      const msg=s.msg==='zero'?note(u,'此時 x 的係數為零。比較剩下兩側的常數，不能除以零。','The coefficient of x is zero. Compare the constants that remain; division by zero is undefined.'):
        s.msg==='route'?note(u,'這個步驟未能直接完成目前的目標。先找出在未知數外面的運算。','This does not directly complete the current step. Identify the operation around the unknown.'):'';
      return G.workspace(u.math(m.first)+m.lines.slice(0,s.step).map(x=>u.math(x)).join('')+msg+
        (terminal&&u.visible('sub')?u.math(m.givens)+u.math(m.check+' ≈ '+round(m.value)):''),
        u.select('context',['公式','Formula'],s.context,[['fee',['固定費與用量','Fixed and variable costs']],['bracket',['兩邊各含未知數','Unknown on both sides']]])+
        (br?note(u,'以 x 作主項。','Make x the subject.'):u.select('unknown',['目標主項','Target subject'],s.unknown,[['t','t'],['f','f']]))+
        controls(terminal?'':choices.map(k=>u.button('transform',operationsText[k],k)).join(''))+
        field(u,s,'p',br?['左式係數','Left coefficient']:['單價 p','Unit cost p'],1,9)+
        (br||s.unknown==='f'?field(u,s,'q',br?['右式 x 係數','Right x-coefficient']:['用量 t','Quantity t'],1,9):'')+
        (br||s.unknown==='t'?field(u,s,'f',br?['代入 a','Substitute a']:['固定費 f','Fixed fee f'],1,12):'')+
        field(u,s,'cost',br?['代入 c','Substitute c']:['總費用 C','Total cost C'],15,70)+
        (terminal?reveal(u,'sub','代入核對','Check by substitution'):''));
    }
  };

  function makeQuestion(section,random,level){
    const rand=(a,b)=>G.integer(random,a,b),k=rand(2,7),p=rand(2,5),x=rand(k+1,k+8),v=rand(2,9),b=rand(1,5);
    let q,math,answer,hint,why,kind;
    if(section===0){
      if(level===0){
        kind='coefficient';math=frac(k*p+'x²',p+'x')+' = Ax';answer=k;
        q=['在 x ≠ 0 時，求 A。','For x ≠ 0, find A.'];hint=['上下同除以非零的 px。','Divide both by the common nonzero monomial.'];why='A = '+(k*p)+' ÷ '+p+' = '+k;
      }else if(level===1){
        kind='domain';math=frac(expr('x²',-k*k),expr('x',-k));answer=k;
        q=['原式不能代入哪個 x 值？','Which x-value is excluded in the original expression?'];hint=['約分之前先檢查分母。','Check the denominator before cancelling.'];why=expr('x',-k)+' = 0 ⇒ x = '+k;
      }else{
        kind='reverse';math=frac(bracket(k+' − x')+bracket(expr('x',v)),expr('x',-k));answer=-(x+v);
        q=['先約分，再求 x = '+x+' 時的值。','Simplify first, then evaluate at x = '+x+'.'];hint=['留意兩個相反的因式。','Identify the opposite factors.'];why='−(x + '+v+') = '+n(answer);
      }
    }else if(section===1){
      if(level===0||level===1){
        const div=level===1;kind=div?'division':'multiplication';
        math=frac(k+'x',expr('x',b))+(div?' ÷ ':' × ')+(div?frac('x',bracket(expr('x',b))):frac(bracket(expr('x',b)),'x'));
        answer=k;q=['在兩式均有定義且 x ≠ 0 時，求化簡後的數值。','Find the simplified constant where both fractions are defined and x ≠ 0.'];hint=['整理成乘積，再約去共同因式。','Write a product, then cancel common factors.'];why='= '+k;
      }else{
        const minus=random()<.5;kind=minus?'subtract':'add';math=frac(k,'x')+(minus?' − ':' + ')+frac(p,expr('x',b))+' = '+frac('Ax + B','x'+bracket(expr('x',b)));
        answer=minus?k-p:k+p;q=['求分子中 x 的係數 A。','Find the coefficient A in the numerator.'];hint=['先選共同分母，再處理兩個分子的符號。','Find a common denominator and retain the signs of the numerators.'];why='A = '+k+(minus?' − ':' + ')+p+' = '+n(answer);
      }
    }else{
      kind=['forward','inverse','both-sides'][level];
      if(level===0){math='C = pt + f';answer=p*v+b;q=['p = '+p+'，t = '+v+'，f = '+b+'。求 C。','Given p = '+p+', t = '+v+' and f = '+b+', find C.'];hint=['先算隨用量改變的部分。','Calculate the variable part first.'];why='C = '+p+' × '+v+' + '+b+' = '+answer;}
      else if(level===1){math='C = pt + f';answer=v;q=['C = '+(p*v+b)+'，p = '+p+'，f = '+b+'。求 t。','Given C = '+(p*v+b)+', p = '+p+' and f = '+b+', find t.'];hint=['先扣固定費，再除以單價。','Subtract the fixed fee, then divide by the unit cost.'];why='t = ('+(p*v+b)+' − '+b+') ÷ '+p+' = '+v;}
      else{const a=p+k,c=k*x+a*v;math=a+'(x + '+v+') = '+p+'x + '+c;answer=x;q=['找出 x。','Find x.'];hint=['展開、收集含 x 的項，再除以其係數。','Expand, collect x terms and divide by their coefficient.'];why=k+'x = '+(k*x)+' ⇒ x = '+x;}
    }
    return {kind,answer,prompt:q,hint,solution:[why,why],figure:u=>u.math(math),grade:raw=>G.gradeNumber(raw,answer),data:{k,p,x,v,b,level,section}};
  }
  const sections=[
    ['5.1-algebraic-fractions',['代數分式','Algebraic Fractions'],simplify],
    ['5.2-operations',['代數分式的四則運算','Four Operations on Algebraic Fractions'],operations],
    ['5.3-formulas',['公式及更換主項','More about Formulas'],formulas]
  ].map(([path,title,module],i)=>({path,title,modules:[module],generate:(rng,level)=>makeQuestion(i,rng,level)}));
  const chapter={sections,models:{fractionCase,subjectLesson}};
  root.FormLabs ||= {};root.FormLabs.s2 ||= {};root.FormLabs.s2[5]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
