(function (root) {
  const A = root.Algebra;
  const templates = {
    monomial:[0,'classify',['這是單項式嗎？','Is this a monomial?']],
    polynomial:[0,'classify',['這是多項式嗎？','Is this a polynomial?']],
    coefficient:[0,'number',['寫出標示項的係數。','Give the coefficient of the highlighted term.']],
    count:[0,'number',['這個多項式有多少項？','How many terms does this polynomial have?']],
    monoDegree:[0,'number',['求單項式的次數。','Find the degree of the monomial.']],
    polyDegree:[0,'number',['求多項式的次數。','Find the degree of the polynomial.']],
    order:[1,'order',['按指定變數及方向排列。','Order by the specified variable and direction.']],
    select:[1,'select',['點選所有總次數最高的項。','Select every term with the highest total degree.']],
    substitute:[1,'number',['代入所給數值，求多項式的值。','Substitute the given values and evaluate.']],
    construct:[2,'construct',['建立符合條件的單項式。','Build a monomial satisfying the conditions.']],
    mixedOrder:[2,'order',['這些項含不同變數。按指定變數及方向排列。','Order the mixed-variable terms by the specified variable and direction.']],
    mixedValue:[2,'number',['把兩個數值代入每一項，求總值。','Substitute both values into each term and find the total.']],
    diagnose:[2,'select',['有一項的次數被錯誤標示。點選該項。','One term has an incorrect degree label. Select it.']]
  };
  const explanations = {
    coefficient:['係數包括該項的正負號。省略的數值部分是 1。','Keep the sign with the coefficient. An omitted numerical factor is 1.'],
    count:['每張帶正負號的卡算一項，包括常數項。','Count each signed term, including the constant.'],
    monoDegree:['把該項各變數的指數相加。非零常數的次數是 0。','Add the indices of the variables. A nonzero constant has degree 0.'],
    polyDegree:['逐項加總指數，再取最大的項次數。','Add indices within each term, then take the highest term degree.'],
    order:['依指定變數的指數比較。不含該變數的項按 0 排列。','Compare indices of the chosen variable. If it is absent, use 0 for ordering.'],
    select:['比較各項的總次數。並列最高的項都要選。','Compare total degrees and include all ties for the maximum.'],
    substitute:['保留每項的正負號，先計算括號內數值的次方，再求和。','Keep each term sign, evaluate powers of bracketed values, then add the signed results.'],
    construct:['保留指定係數。兩個變數都必須出現，指數之和等於指定次數。','Keep the requested coefficient. Include both variables and make their indices sum to the target degree.'],
    diagnose:['每項的次數是指數之和。係數不影響這個和。','Degree is the sum of the variable indices. The coefficient does not affect that sum.']
  };
  const shapes = [[0,0],[1,0],[0,1],[2,0],[0,2],[1,1],[2,1],[1,2],[3,0],[0,3],[2,2],[4,0]];
  const classificationReasons = [
    ['這個分數是常數，所以是單項式。','This fraction represents a constant, so it is a monomial.'],
    ['單一變數本身是單項式。','A single variable is a monomial.'],
    ['數值與含正整數指數的變數相乘，形成單項式。','A number times variables with positive integer indices forms a monomial.'],
    ['這是兩個單項式的和，所以是多項式，含有兩項。','This is a polynomial with two terms because it is the sum of two monomials.'],
    ['分母含變數，所以既不是單項式，也不是多項式。','The denominator contains a variable, so this is neither a monomial nor a polynomial.']
  ];
  function classificationExplanation(q) {
    let reason = classificationReasons[q.kind];
    if (q.kind === 0 && q.terms[0].d === 1) {
      reason = ['這是一個常數，所以是單項式。','This is a constant, so it is a monomial.'];
    }
    if (q.kind < 3 && q.type === 'polynomial') {
      return [reason[0]+' 單項式本身也是多項式，只有一項。',
        reason[1]+' Every monomial is also a polynomial with one term.'];
    }
    if (q.kind === 3 && q.type === 'monomial') {
      return ['這個式子有兩項，所以不是單項式。兩項都是單項式，它們的和是多項式。',
        'The expression has two terms, so it is not a monomial. Both terms are monomials, so their sum is a polynomial.'];
    }
    return reason;
  }
  function pedagogical(q) {
    const spec = templates[q.type];
    return !!spec && q.level === spec[0] && q.mode === spec[1] &&
      q.terms.every(t => t.n !== 0 && A.valid(t) && A.degree(t) <= 5) &&
      new Set(q.terms.map(A.signature)).size === q.terms.length &&
      (q.mode !== 'order' || ['x','y'].includes(q.axis) && [-1,1].includes(q.dir)) &&
      (!q.values || Object.values(q.values).every(v => Number.isInteger(v) && Math.abs(v) <= 3));
  }
  function mathematical(q) {
    const degrees = q.terms.map(t=>t.x+t.y);
    const max = Math.max(...degrees);
    const equals = a => JSON.stringify(a) === JSON.stringify(q.answer);
    switch(q.type) {
      case 'monomial': return equals(q.kind < 3);
      case 'polynomial': return equals(q.kind < 4);
      case 'coefficient': return degrees[q.highlight]>0 && equals(q.terms[q.highlight].n/q.terms[q.highlight].d);
      case 'count': return equals(q.terms.length);
      case 'monoDegree': return equals(degrees[0]);
      case 'polyDegree': return equals(max);
      case 'select': return equals(degrees.flatMap((d,i)=>d===max?[i]:[]));
      case 'diagnose': return equals(degrees.flatMap((d,i)=>d!==q.labels[i]?[i]:[])) && q.answer.length === 1;
      case 'construct': return q.target >= 2 && q.target <= 5 && equals(q.target);
      case 'order': case 'mixedOrder': return q.answer.length===q.terms.length && new Set(q.answer).size===q.terms.length &&
        q.answer.every(i=>q.terms[i]) && A.ordered(q.answer.map(i=>q.terms[i]),q.axis,q.dir);
      case 'substitute': case 'mixedValue': {
        const repeated = (k,p) => Array(p).fill(q.values[k]).reduce((product,v)=>product*v,1);
        return Math.abs(q.answer-q.terms.reduce((sum,t)=>sum+t.n*repeated('x',t.x)*repeated('y',t.y)/t.d,0)) < 1e-9;
      }
      default:return false;
    }
  }
  function generate(type, random=Math.random) {
    const [level,mode,prompt]=templates[type];
    const pick = n => Math.floor(random()*n);
    const signed = () => (pick(2)?1:-1)*(1+pick(9));
    const pool = (type==='order'||type==='substitute' ? shapes.filter(s=>!s[1]) : shapes).slice();
    const terms = Array.from({length:3+pick(2)},() => A.term(signed(),...pool.splice(pick(pool.length),1)[0]));
    const q = {type,level,mode,prompt,terms,explain:explanations[type]};
    if(mode==='classify'){
      q.kind=pick(5);
      terms.splice(0,terms.length,...[ [A.term(signed(),0,0,1+pick(4))],[A.term(1,1)],[A.term(signed(),1+pick(3),1+pick(2))],[A.term(signed(),1),A.term(signed())],[A.term(signed(),0,1)] ][q.kind]);
      q.answer=q.kind<(type==='monomial'?3:4);
      q.explain=classificationExplanation(q);
    }
    if(type==='coefficient'){
      const options=terms.flatMap((t,i)=>t.x||t.y?[i]:[]);
      q.highlight=options[pick(options.length)];
      terms[q.highlight].d=1+pick(4);
      q.answer=A.value(terms[q.highlight],{x:1,y:1});
    }
    if(type==='count') q.answer=terms.length;
    if(type==='monoDegree') {terms.splice(1); q.answer=A.degree(terms[0]);}
    if(type==='polyDegree') q.answer=A.polynomialDegree(terms);
    if(type==='select') q.answer=terms.flatMap((t,i)=>A.degree(t)===A.polynomialDegree(terms)?[i]:[]);
    if(type==='diagnose') {
      q.answer=[pick(terms.length)];
      q.labels=terms.map((t,i)=>A.degree(t)+(q.answer.includes(i)?1:0));
    }
    if(mode==='order'){
      q.axis=type==='order'||pick(2)?'x':'y'; q.dir=pick(2)?1:-1;
      if(type==='mixedOrder'){
        const k=q.axis==='x'?[[0,2],[2,0],[2,2],[1,1]]:[[2,0],[0,2],[2,2],[1,1]];
        terms.splice(0,terms.length,...k.map(s=>A.term(signed(),...s)));
        for(let i=terms.length-1;i>0;i--){const j=pick(i+1);[terms[i],terms[j]]=[terms[j],terms[i]];}
      }
      if(A.ordered(terms,q.axis,q.dir))terms.reverse();
      q.answer=terms.map((_,i)=>i).sort((a,b)=>q.dir*(terms[a][q.axis]-terms[b][q.axis]));
      q.explain=explanations.order;
    }
    if(type==='substitute'||type==='mixedValue'){
      if(type==='mixedValue') terms.splice(0,terms.length,A.term(signed(),1+pick(2),1),A.term(signed(),0,2),A.term(signed()),A.term(signed(),2));
      q.values={x:pick(7)-3,y:pick(7)-3}; q.answer=A.evaluate(terms,q.values); q.explain=explanations.substitute;
    }
    if(type==='construct'){q.target=2+pick(4);q.coefficient=signed();q.answer=q.target;terms.splice(0);}
    if (!pedagogical(q)||!mathematical(q)) throw new Error('Invalid '+type);
    return q;
  }
  function grade(q,response) {
    if(q.mode==='order') return response.length===q.terms.length && new Set(response).size===q.terms.length &&
      response.every(i=>q.terms[i]) && A.ordered(response.map(i=>q.terms[i]),q.axis,q.dir);
    if(q.mode==='construct') return A.valid(response) && response.n/response.d===q.coefficient &&
      response.x>0 && response.y>0 && A.degree(response)===q.target;
    if(q.mode==='select') return response.length===q.answer.length && q.answer.every(i=>response.includes(i));
    if(q.mode==='number'){
      const match=typeof response==='string' && /^([+-]?\d{1,8})(?:\/(\d{1,8}))?$/.exec(response.trim().replace(/−/g,'-'));
      if(!match||Number(match[2]??1)===0)return false;
      const [n,d]=q.type==='coefficient'?[q.terms[q.highlight].n,q.terms[q.highlight].d]:[q.answer,1];
      return BigInt(match[1])*BigInt(d)===BigInt(n)*BigInt(match[2]??1);
    }
    return response===q.answer;
  }
  const classification = (q,highlight=false) => q.kind===4 ?
    '<span class="frac"><span>'+A.number(q.terms[0].n)+'</span><span'+(highlight?' class="marked"':'')+'><i>y</i></span></span>' :
    q.terms.map((t,i)=>(highlight&&q.kind===3&&i===1?'<span class="marked">':'')+
      A.display(t,i>0)+(highlight&&q.kind===3&&i===1?'</span>':'')).join(' ');
  root.PolynomialQuestions = {templates,generate,grade,pedagogical,mathematical,classification};
})(globalThis);
