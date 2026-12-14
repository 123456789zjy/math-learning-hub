// P63k. The scratch work contains choices of pairs, never their answers.
(function(host){
  'use strict';
  const A=host.Algebra,M=host.PolynomialOperations,Q=host.ChapterSixQuestions;
  const {diagnose,create}=host.PolynomialPractice||require('../../../../assets/shared/polynomial-practice');
  const {T:t,leaf:l,product:mul,subtract:sub}=M;
  const levels=[['monomial'],['distribute','grid','square'],['mixed','unknownMultiply']];
  const names={monomial:['單項式','Product'],distribute:['分配律','Distribution'],
    grid:['乘法格','Grid'],square:['平方','Square'],mixed:['混合','Mixed'],
    unknownMultiply:['求 k','Find k']};
  const hints={
    monomial:['先判斷正負，再逐種字母數因子。','Decide the sign, then count factors of each letter.'],
    distribute:['括號外的一項跟哪幾項配對？','Which terms share the outside factor?'],
    grid:['逐行檢查還有沒有漏配。','Check for missing pairs one row at a time.'],
    square:['兩個相同括號各取一項。把來源交換，會落在同一格嗎？','Take one term from each copy. Does reversing the sources give the same cell?'],
    mixed:['先保留每個乘積外的符號，才把各項合併。','Follow the sign outside each product before collecting.'],
    unknownMultiply:['只需要哪些乘積就能湊出一次項？','Which pairs contribute to the linear term?']
  };
  const math=html=>'<span class="math">'+html+'</span>';
  const num=A.number;
  const factor=u=>u.n<0?'('+A.display(u)+')':A.display(u);
  const statement=Q.question;
  function generate(type,r=Math.random){
    const q=Q.generate(type,r),c=()=> (r()<.5?-1:1)*(1+Math.floor(r()*5));
    if(type==='square')q.prompt=['把平方寫成兩份相乘，只提交展開及化簡的結果。',
      'Think of the two identical factors. Enter only the expanded, simplified result.'];
    if(r()<.5){
      const v=c(),u=c();
      if(type==='distribute')q.node=mul(l(t(v,0,1),t(u)),l(r()<.5?t(c()):t(c(),1)));
      if(type==='grid')q.node=r()<.5?mul(l(t(v,1),t(u)),l(t(v,1),t(-u))):
        mul(l(t(v,1),t(u)),l(t(c(),2),t(c())));
      if(type==='mixed')q.node=sub(mul(l(t(c(),1)),l(t(v,1),t(u))),
        mul(l(t(c(),1),t(c())),l(t(c(),1),t(c()))));
      if(q.mode==='expression')q.answer=M.simplify(M.raw(q.node));
    }
    if(!Q.scope(q)||!Q.verify(q))throw Error('Invalid expansion');
    return q;
  }
  function pairs(node,sign=1){
    if(node.terms)return node.terms.map(a=>({term:{...a,n:a.n*sign},a,sign}));
    if(node.op==='+'||node.op==='−')
      return pairs(node.left,sign).concat(pairs(node.right,node.op==='+'?sign:-sign));
    const right=node.op==='²'?node.left:node.right;
    return node.left.terms.flatMap(a=>right.terms.map(b=>{
      const term=M.multiply(a,b);
      return {a,b,sign,term:sign===1?term:M.negate(term)};
    }));
  }
  const trace=({a,b,term,sign},T)=>{
    if(!b&&sign===1)return T('原有項','Original term')+' '+math(A.display(a));
    const value=b?factor(a)+' × '+factor(b):A.display(a);
    return math((sign<0?'−['+value+']':value)+' = '+A.display(term));
  };
  function feedback(q,response,report,T){
    const good=report.kind==='correct';
    if(report.kind==='number')return T('請輸入一個整數。','Enter one integer.');
    if(report.kind==='format')return T('請用整數和 x、y 寫展開式，省去係數為零的項。零式只填 0。',
      'Use integers, x and y, with no brackets or extra zero terms. Enter 0 for a zero result.');
    if(report.kind==='uncollected')return T('還有同類項。把相同字母及次方的項合併。','Collect the terms with matching variables and powers.');
    let reason='';
    if(q.mode==='number'){
      const [ax,b]=q.node.left.terms,d=q.node.right.terms[0];
      const signed=num(q.intercept);
      const eq=A.display(t(q.slope,1)).replace('<i>x</i>','<i>k</i>')+' '+A.display(t(q.intercept),true);
      reason=T('一次項來自這兩對。','These two pairs give the linear term.')+
        '<div class="compare62">'+math(factor(ax)+' × <i>k</i>')+math(factor(b)+' × '+factor(d))+'</div>'+
        math(eq+' = '+num(q.target)+'　⇒　<i>k</i> = '+num(q.answer))+
        '<div>'+T('代回核對','Check')+' '+math(num(q.slope)+' × ('+num(q.answer)+') + ('+signed+') = '+num(q.target))+'</div>';
      if(!good)reason+='<div>'+T('試值所得的係數','Your trial gives')+' '+math(num(report.actual)+' ≠ '+num(q.target))+'</div>';
    }else{
      const source=pairs(q.node);
      if(!good){
        const k=report.key,parts=source.filter(p=>M.like(p.term,k));
        const name=k.x||k.y?math(A.display(t(1,k.x,k.y)))+' '+T('的係數','coefficient'):T('常數項','Constant term');
        reason=name+'　'+T('你的答案','Yours')+' '+math(num(report.actual))+' · '+T('應為','Expected')+' '+math(num(report.expected))+
          '<div class="compare62">'+(parts.length?parts.map(p=>trace(p,T)).join(''):T('沒有乘積落在這一欄。','No product contributes to this column.'))+'</div>';
      }
      if(q.type==='monomial'){
        const {a,b}=source[0];
        reason+=T('數字相乘，逐種字母數因子。','Multiply the coefficients and count each letter separately.')+
          '<div class="compare62">'+math('('+num(a.n)+') × ('+num(b.n)+') = '+num(a.n*b.n))+
          ['x','y'].filter(k=>a[k]+b[k]).map(k=>'<span>'+math('<i>'+k+'</i>')+' '+T('的個數','factors')+'　'+
            math(a[k]+' + '+b[k]+' = '+(a[k]+b[k]))+'</span>').join('')+'</div>';
      }
      const print=terms=>terms.length?A.expression(terms,undefined,h=>'<span>'+h+'</span>'):'0';
      const raw=source.map(p=>p.term),sum=print(q.answer),work=print(raw);
      reason+='<div class="math proof62">'+(work===sum?'':work+' = ')+sum+'</div>';
    }
    return '<strong class="'+(good?'good':'wrong')+'">'+(good?T('正確。','Correct.'):T('再看這一步。','Check this step.'))+'</strong> '+reason;
  }
  function products(node){
    if(node.terms)return [];
    return node.op==='×'||node.op==='²'?[node]:products(node.left).concat(products(node.right));
  }
  function board(s,T){
    const q=s.q,nodes=products(q.node);
    if(!nodes.length||q.mode==='number')return '';
    const plan=q.plan??={open:false,links:[],pick:null};
    const text=T('配對草稿','Pairing sketch');
    if(!plan.open)return '<details class="scratch63"><summary>'+text+'</summary></details>';
    return '<details open class="scratch63"><summary>'+text+'</summary><div class="lab-caption">'+
      T('點上下各一項連線，再選同一對可取消。','Tap one term in each row. Repeat a pair to remove its line.')+
      '</div><div class="tools63">'+nodes.map((node,i)=>{
        const rows=[node.left.terms,(node.right||node.left).terms];
        const points=(side,j)=>(j+.5)*100/rows[side].length;
        const line=link=>{
          const [,a,b]=link.split(':').map(Number);
          return '<line x1="'+points(0,a)+'%" x2="'+points(1,b)+'%" y1="0" y2="100%" stroke="currentColor" stroke-width="2.5"/>';
        };
        const row=side=>'<div class="pair63" style="--terms:'+rows[side].length+'">'+rows[side].map((u,j)=>{
          const id=[i,side,j].join(':');
          return '<button data-link="'+id+'" data-object="'+id+'" data-receiver="'+id+'" aria-pressed="'+(plan.pick===id)+'" class="math">'+A.display(u,j>0)+'</button>';
        }).join('')+'</div>';
        return '<div class="scratch-map">'+row(0)+'<svg aria-hidden="true">'+plan.links.filter(k=>k.startsWith(i+':')).map(line).join('')+'</svg>'+row(1)+'</div>';
      }).join('')+'</div></details>';
  }
  function bind({root,s,refresh,connect}){
    const plan=s.q.plan,wrap=root.querySelector('.scratch63');
    if(!wrap)return;
    wrap.querySelector('summary').onclick=e=>{
      e.preventDefault();plan.open=!plan.open;refresh('.scratch63 summary');
    };
    const hit=(from,to)=>from&&to&&from[0]===to[0]&&from[2]!==to[2];
    const place=(a,b)=>{
      if(hit(a,b)){
        const id=[a[0],a[2]==='0'?a[4]:b[4],a[2]==='1'?a[4]:b[4]].join(':');
        const i=plan.links.indexOf(id);
        if(i<0)plan.links.push(id);else plan.links.splice(i,1);
        plan.pick=null;
      }else plan.pick=a===b?null:b;
      refresh('[data-link="'+b+'"]');
    };
    wrap.addEventListener('click',e=>{
      const id=e.target.closest('[data-link]')?.dataset.link;
      if(id)place(plan.pick,id);
    });
    wrap.onkeydown=e=>{
      if(e.key==='Escape'&&plan.pick){
        e.preventDefault();const id=plan.pick;plan.pick=null;refresh('[data-link="'+id+'"]');
      }
    };
    connect({target:hit,drop:(a,b)=>{if(hit(a,b))place(a,b);}});
  }
  const api=create({levels,names,generate,statement,feedback,hints,extras:{board,bind}});
  host.ProductPractice={...api,generate,statement,feedback,levels,pairs,diagnose};
})(globalThis);
