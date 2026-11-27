(function(root){
  const chapterFive=['triangle','prism','trapeziumVolume','surface','compare'];
  const chapterSix=['degree','substitution','subtraction','grid','mixed'];
  function original(chapter,sectionCount,random=Math.random){
    if(chapter<=4){
      const Q=root.FoundationQuestions;
      const plan=Array.from({length:sectionCount},(_,i)=>[i+1,1]);
      plan.push([chapter===1?4:sectionCount,2]);
      if(chapter===2)plan.push([1,0]);
      if(chapter===4)plan.push([1,0]);
      return plan.map(([section,level])=>({source:'foundation',q:Q.build(chapter+'.'+section,level,random)}));
    }
    if(chapter===5)return chapterFive.map(type=>({source:'geometry',q:root.ChapterAssessment.make(type,random)}));
    if(chapter>=7){
      const sections=root.S1Labs?.[chapter]?.sections||[];
      return sections.flatMap(section=>(sections.length<=3?[1,2]:[1]).map(level=>({
        source:'upper',q:section.generate(random,level)
      })));
    }
    return chapterSix.map(type=>({source:'algebra',q:root.ChapterSixQuestions.generate(type,random)}));
  }
  function describe({source,q},lang){
    const T=(z,e)=>root.LabShell.text(lang,z,e);
    const local=value=>Array.isArray(value)?T(...value):value;
    const yesNo=[[true,T('是','Yes')],[false,T('否','No')]];
    const markup=value=>root.MathRenderer.equation(value);
    if(source==='upper'){
      const ui={t:T,text:local,escape:root.MathRenderer.escape,
        svg:(body,label,w=640,h=360)=>'<svg class="upper-diagram" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="'+
          root.MathRenderer.escape(local(label))+'">'+body+'</svg>',math:markup};
      return {prompt:local(q.prompt),figure:typeof q.figure==='function'?q.figure(ui):q.figure||'',
        options:q.options?.map(option=>[option,local(option)]),steps:root.MathRenderer.escape(local(q.solution))};
    }
    if(source==='foundation'){
      const pairs={yes:yesNo,choice:q.options?.map((option,i)=>[i,option]),
        prime:[['prime',T('質數','Prime')],['composite',T('合成數','Composite')],['neither',T('兩者皆非','Neither')]]};
      const note=q.kind==='digits'?T('用逗號分隔所有可用數字。若沒有，填「無」。','Separate all valid digits with commas. Enter “none” if there are no valid digits.'):
        q.kind==='equation'?T('輸入含 x 的方程和等號。','Enter an equation in x with an equals sign.'):
        q.kind==='number'?T('分數可在答案欄用 / 輸入。','Use / to enter a fraction.'):'';
      return {prompt:local(q.prompt),figure:q.markup?markup(local(q.markup)):'',note,options:pairs[q.kind],steps:markup(local(q.steps))};
    }
    if(source==='geometry'){
      const ui=root.ChapterAssessmentUI,type=q.questionType;
      const {images,facts}=ui.diagram(q,lang);
      return {prompt:local(ui.prompts[type]),figure:'<div class="assessment-views">'+images+'</div><p>'+facts+'</p>',
        options:ui.qualitative[type]?.map(key=>[key,local(ui.labels[key])]),
        note:ui.units[type]||'',steps:'<ol>'+q.solutionSteps.map(step=>'<li>'+local(step)+'</li>').join('')+'</ol>'};
    }
    const A=root.Algebra,M=root.PolynomialOperations,Q=root.ChapterSixQuestions;
    const values=q.values?'　'+markup('x = '+A.number(q.values.x)+', y = '+A.number(q.values.y)):'';
    let steps='';
    if(q.mode==='expression')steps=markup(M.show(M.raw(q.node))+' = '+M.show(q.answer));
    else if(q.type==='degree')steps=markup(local(['各項次數','Term degrees'])+' · '+q.terms.map(A.degree).join(', ')+'　⇒　'+q.answer);
    else if(q.values)steps=markup(A.expression(q.terms,q.values)+' = '+A.number(q.answer));
    return {prompt:local(q.prompt),figure:markup(Q.question(q))+values,steps};
  }
  function grade({source,q},response){
    if(source==='foundation'){
      if(q.kind==='digits'&&['無','none'].includes(String(response).trim().toLowerCase()))response=[];
      return root.FoundationQuestions.grade(q,response);
    }
    if(source==='upper'){
      if(q.grade)return q.grade(response);
      if(Array.isArray(response))return response.some(value=>String(value)===String(q.answer));
      const exact=root.SchoolNumbers;
      return String(response).trim()===String(q.answer)||Boolean(exact?.same(exact.parse(response),exact.parse(q.answer)));
    }
    if(source==='algebra')return root.ChapterSixQuestions.grade(q,response);
    const expected=q.expectedAnswer;
    return typeof expected==='number'?String(response).trim()!==''&&Math.abs(Number(response)-expected)<.011:response===expected;
  }
  const api={original,describe,grade};
  root.ReviewMock=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
