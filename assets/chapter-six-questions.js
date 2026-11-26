(function(root){
  const M=root.PolynomialOperations,V=root.PolynomialValidator,A=root.Algebra;
  const {T,leaf:L,sum:S,subtract:D,product:P,square:Sq,raw,simplify,like}=M;
  const types={
    degree:[1,'number','求多項式的次數。','Find the degree of the polynomial.'],
    substitution:[1,'number','代入所給數值，求多項式的值。','Evaluate at the given values.'],
    like:[2,'choice','這兩項是同類項嗎？','Are these like terms?'],
    combine:[2,'expression','合併同類項。','Collect like terms.'],
    addition:[2,'expression','移除括號並化簡。','Remove brackets and simplify.'],
    subtraction:[2,'expression','移除括號並化簡。','Remove brackets and simplify.'],
    nested:[2,'expression','移除內外括號並化簡。','Remove the nested brackets and simplify.'],
    unknownAdd:[2,'number','由指定項的係數求 k。','Find k from the given coefficient.'],
    monomial:[3,'expression','計算單項式的乘積。','Find the product of the monomials.'],
    distribute:[3,'expression','展開並化簡。','Expand and simplify.'],
    grid:[3,'expression','展開並化簡。','Expand and simplify.'],
    square:[3,'expression','把平方寫成兩個相同因式的乘積，然後展開及化簡。','Write the square as a product of identical factors, then expand and simplify.'],
    mixed:[3,'expression','先處理乘法，再合併同類項。','Multiply first, then collect like terms.'],
    unknownMultiply:[3,'number','由指定項的係數求 k。','Find k from the given coefficient.']
  };
  const pow=(n,p)=>Array(p).fill(n).reduce((a,b)=>a*b,1);
  const coefficient=(node,x,y)=>raw(node).filter(t=>t.x===x&&t.y===y).reduce((n,t)=>n+t.n,0);
  function generate(type,random=Math.random){
    const [section,mode,...prompt]=types[type];
    const i=n=>Math.floor(random()*n), c=()=> (i(2)?-1:1)*(i(6)+1);
    const U=(n=c())=>i(2)?T(n,1):T(n,0,1);
    const linear=()=>L(T(c(),1),T(c()));
    const triangle=()=>L(T(c(),2),T(c(),1),T(c()));
    const bilinear=()=>L(T(c(),1),T(c(),0,1));
    const pair=[T(c(),1,1),i(2)?T(c(),1,1):i(2)?T(c(),2,1):T(c(),1,2)];
    const q={type,section,mode,prompt};
    if(type==='like'){
      q.terms=pair;
      q.reverseSecond=!!i(2);
      q.answer=like(...pair);
    }
    if(type==='degree'||type==='substitution'){
      q.terms=[T(c(),0,2),T(c(),1+i(3),1),T(c())];
      if(type==='degree')q.answer=A.polynomialDegree(q.terms);
      else{
        q.values={x:i(7)-3,y:i(7)-3};
        q.answer=A.evaluate(q.terms,q.values);
      }
    }
    if(type==='combine'){
      const a=U(), b={...a,n:i(2)?-a.n:c()};
      q.node=L(...(i(3)?[a,T(c(),1,1),b]:[a,b]));
    }
    if(type==='addition')q.node=S(triangle(),i(2)?linear():bilinear());
    if(type==='subtraction')q.node=D(triangle(),i(2)?linear():bilinear());
    if(type==='nested')q.node=D(triangle(),i(2)?D(linear(),triangle()):S(linear(),triangle()));
    if(type==='monomial')q.node=P(L(T(c(),i(5)+1,i(3))),L(T(c(),i(5)+1,i(3))));
    if(type==='distribute')q.node=P(L(U()),triangle());
    if(type==='grid')q.node=P(i(2)?linear():bilinear(),i(2)?linear():triangle());
    if(type==='square')q.node=Sq(i(2)?linear():bilinear());
    if(type==='mixed')q.node=i(2)?D(P(linear(),linear()),P(L(U()),triangle())):S(triangle(),P(L(U()),linear()));
    if(type.startsWith('unknown')){
      const a=c(),b=c(),d=c(),k=i(13)-6;
      q.build=type==='unknownAdd'?
        n=>D(L(T(a,1),T(b)),L(T(n,1),T(d))):
        n=>P(L(T(a,1),T(b)),L(T(d,1),T(n)));
      q.node=q.build(k);
      q.template=type==='unknownAdd'?['('+M.show([T(a,1),T(b)])+') − (<i>k</i><i>x</i> '+A.display(T(d),true)+')']:
        ['('+M.show([T(a,1),T(b)])+')('+M.show([T(d,1)])+' + <i>k</i>)'];
      q.target=coefficient(q.node,1,0);
      q.answer=k;
      q.intercept=coefficient(q.build(0),1,0);
      q.slope=coefficient(q.build(1),1,0)-q.intercept;
    }
    if(mode==='expression')q.answer=simplify(raw(q.node));
    if(!scope(q)||!verify(q))throw new Error('Invalid Chapter 6 question: '+type);
    return q;
  }
  function scope(q){
    const spec=types[q.type];
    if(!spec||spec[0]!==q.section||spec[1]!==q.mode)return false;
    function allowed(node){
      if(node.terms)return node.terms.every(t=>t.d===1&&Math.abs(t.n)<=9&&t.x<=5&&t.y<=5&&t.x>=0&&t.y>=0);
      const operators=q.section===2?['+','−']:['+','−','×','²'];
      return operators.includes(node.op)&&allowed(node.left)&&(node.op==='²'||allowed(node.right));
    }
    return (!q.node||allowed(q.node))&&(!q.values||Object.values(q.values).every(v=>Number.isInteger(v)&&Math.abs(v)<=3));
  }
  function verify(q){
    if(q.mode==='expression')return V.equivalent(q.node,q.answer)&&q.answer.every((t,i)=>t.n&&q.answer.findIndex(u=>like(t,u))===i);
    if(q.mode==='choice')return q.answer===(q.terms[0].x===q.terms[1].x&&q.terms[0].y===q.terms[1].y);
    if(q.build)return q.answer===V.coefficientEquation(q.build(0),q.build(1),q.target,1,0);
    if(q.type==='degree')return q.answer===q.terms.reduce((max,t)=>Math.max(max,t.x+t.y),0);
    return q.answer===q.terms.reduce((n,t)=>n+t.n*pow(q.values.x,t.x)*pow(q.values.y,t.y),0);
  }
  function grade(q,response){
    if(q.mode==='choice')return response===q.answer;
    if(q.mode==='number')return typeof response==='string'&&/^[+−-]?\d{1,8}$/.test(response.trim())&&Number(response.trim().replace('−','-'))===q.answer;
    const parsed=M.parseExpanded(response);
    return !!parsed&&V.equivalent(q.node,parsed);
  }
  function question(q){
    if(q.template)return q.template[0];
    if(q.type==='like'){
      const b=q.terms[1], text=A.display(b);
      return A.display(q.terms[0])+' &nbsp; ; &nbsp; '+(q.reverseSecond&&b.x&&b.y?
        A.display({...b,x:0,y:0}).replace(/^1$/,'') // Render leading sign and coefficient independently.
          .replace(/^−1$/,'−')+'<i>y</i>'+(b.y>1?'<sup>'+b.y+'</sup>':'')+'<i>x</i>'+(b.x>1?'<sup>'+b.x+'</sup>':'')
        :text);
    }
    return q.node?M.literal(q.node):M.show(q.terms);
  }
  root.ChapterSixQuestions={types,generate,verify,scope,grade,question};
})(globalThis);
