// Keep the original six types and the shared independent coefficient check.
// Alternate structures are local to this lesson, never added to the school bank.
(function(host){
  'use strict';
  const A=host.Algebra,M=host.PolynomialOperations,Q=host.ChapterSixQuestions;
  const levels=[['like','combine'],['addition','subtraction'],['nested','unknownAdd']];
  const names={like:['辨同類','Like terms'],combine:['合併','Collect'],addition:['加法','Addition'],
    subtraction:['減法','Subtraction'],nested:['兩層括號','Nested'],unknownAdd:['反求係數','Find k']};
  const {T:t,leaf,sum,subtract}=M;
  const math=html=>'<span class="math">'+html+'</span>';
  const variable=(x,y)=>x||y?A.display(t(1,x,y)):'';
  function generate(type,random=Math.random){
    const q=Q.generate(type,random);
    if(type==='unknownAdd'||random()<.45)return q;
    const i=size=>Math.floor(random()*size);
    const coefficient=()=>(i(2)?-1:1)*(1+i(6));
    const pair=()=>[t(coefficient(),2,1),t(coefficient(),1,2)];
    if(type==='like'){
      const [a,b]=pair();
      q.terms=[[a,b],[a,{...a,n:b.n}],[t(a.n),t(b.n)],[t(a.n,2),t(b.n,1,1)]][i(4)];
      q.reverseSecond=Boolean(i(2));
      q.answer=M.like(...q.terms);
    }else{
      const v=coefficient(),u=coefficient();
      if(type==='combine'){
        const a=t(v,1,1);
        q.node=leaf(a,...(i(2)?[t(coefficient(),2)]:[]),t(i(2)?u:-v,1,1));
        q.swap=true;
      }else if(type==='nested'){
        const op=i(2)?subtract:sum;
        q.node=subtract(leaf(t(v,2),t(u)),op(leaf(t(coefficient(),2),t(coefficient(),1)),leaf(t(coefficient(),2),t(coefficient()))));
      }else{
        const op=type==='addition'?sum:subtract;
        q.node=i(2)?op(leaf(...pair()),leaf(...pair())):
          op(leaf(t(v,3),t(u,1)),leaf(t(coefficient(),3),t(coefficient(),2),t(coefficient())));
      }
      q.answer=M.simplify(M.raw(q.node));
    }
    if(!Q.verify(q)||!Q.scope(q))throw Error('Invalid practice model');
    return q;
  }
  function statement(q){
    if(!q.swap)return Q.question(q);
    return A.expression(q.node.terms,undefined,(html,i)=>i===q.node.terms.length-1?
      html.replace('<i>x</i><i>y</i>','<i>y</i><i>x</i>'):html);
  }
  const {diagnose,create}=host.PolynomialPractice||require('../../../../assets/shared/polynomial-practice');
  // Follow only the signs that enclose this term, from the inside out.
  function steps(node,key,outer=[]){
    if(node.terms)return node.terms.filter(term=>M.like(term,key)).map(term=>({
      start:term.n,outer,finish:outer.reduce((n,op)=>op==='−'?-n:n,term.n)
    }));
    return steps(node.left,key,outer).concat(steps(node.right,key,[node.op,...outer]));
  }
  function feedback(q,response,report,T){
    const good=report.kind==='correct',num=A.number;
    const hint={
      number:['請輸入整數。','Enter an integer.'],
      format:['請用 x、y 和整數寫已去括號的式子。零式填 0。','Enter an expanded expression in x and y with integer coefficients. Use 0 for a zero result.'],
      uncollected:['還有同類項可以合併。先找變數部分相同的兩項。','There are uncollected terms. Look for two identical variable parts.']
    };
    if(hint[report.kind])return '<div class="wrong">'+T(...hint[report.kind])+'</div>';
    const label=good?T('正確。','Correct.'):T('再看這一步。','Check this step.');
    let reason='';
    if(q.mode==='choice'){
      const [a,b]=q.terms;
      reason=T('按同一字母逐一看指數。','Compare one letter at a time.')+
        '<div class="compare62">'+['x','y'].map(k=>math('<i>'+k+'</i> &nbsp; '+a[k]+(a[k]===b[k]?' = ':' ≠ ')+b[k])).join('')+'</div>'+
        (q.answer?T('兩項同類。因子次序不影響分類。','Like terms. Factor order makes no difference.'):
          T('至少有一個字母的指數不同。','At least one letter has different powers.'))+
        (!(a.x&&a.y&&b.x&&b.y)?' '+T('沒有該字母記作 0 格。','An absent letter counts as zero places.'):'');
    }else if(q.mode==='number'){
      const equation=num(q.intercept)+' − <i>k</i> = '+num(q.target);
      reason=T('扣掉整個第二組，只有一次項影響目標。','Subtract the entire second group. Only the linear terms contribute.')+
        '<div class="math proof62">'+equation+'　⇒　<i>k</i> = '+num(q.answer)+'</div>'+
        (good?'':T('試值所得的係數','Coefficient from your trial')+' '+
          math(num(q.intercept)+' − ('+num(Number(response.trim().replace('−','-')))+') = '+num(report.actual)+' ≠ '+num(q.target)));
    }else{
      if(!good){
        const key=report.key,path=steps(q.node,key);
        const column=variable(key.x,key.y);
        const heading=column?math(column)+' '+T('的係數','coefficient'):T('常數項','Constant term');
        const trace=path.map(p=>{
          const operation=p.outer.reduce((text,op)=>op+'('+text+')',num(p.start));
          return math(operation+(p.outer.length?' → '+num(p.finish):''));
        });
        reason=heading+'　'+T('你的答案','Yours')+' '+math(num(report.actual))+' · '+
          T('應為','Expected')+' '+math(num(report.expected))+
          (trace.length?'<div class="compare62">'+trace.join('')+math('⟹ '+num(report.expected))+'</div>':
            '<div>'+T('原式沒有這一類的項。','The original has no term in this column.')+'</div>');
      }
      const expanded=A.expression(M.raw(q.node),undefined,html=>'<span>'+html+'</span>');
      reason+='<div class="math proof62">'+expanded+' = '+M.show(q.answer)+'</div>';
    }
    return '<strong class="'+(good?'good':'wrong')+'">'+label+'</strong> '+reason;
  }
  const hints={
    like:['把同一個字母放在一起想。只看總次數夠嗎？','Compare powers letter by letter. Is the total degree enough?'],
    combine:['哪兩項數的是同一種東西？','Which terms count the same thing?'],
    addition:['加上整組，裏面的符號會變嗎？','Does adding a group change its signs?'],
    subtraction:['先圈出整個被減去的組。','Trace the whole group being subtracted.'],
    nested:['挑最內的一項，沿路指出包着它的每個運算。','Trace one inner term through every enclosing operation.'],
    unknownAdd:['只看一次項。哪一組被扣除？','Look at the linear terms. Which group is subtracted?']
  };
  const {initial,render}=create({levels,names,generate,statement,hints,feedback});
  host.SumPractice={render,initial,levels,generate,steps,statement,diagnose,feedback};
})(globalThis);
