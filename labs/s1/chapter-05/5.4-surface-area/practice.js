// Reuse all eight Chapter 5 templates. Here the teacher can pause at the
// feedback, rotate a solid, retry, or disclose the worked response separately.
(function(root){
  'use strict';
  const Q=root.ChapterAssessment;
  const levels={foundation:['perimeter','side'],application:['surface'],challenge:['inverseSurface','open','composite','cost','compare']};
  const names={perimeter:['底周界','Perimeter'],side:['一個側面','One side face'],surface:['總面積','Closed prism'],
    inverseSurface:['倒求柱高','Find height'],open:['開口','Open end'],composite:['缺角','Notch'],cost:['費用','Cost'],compare:['比較','Compare']};
  function next(type,prev,random=Math.random){
    let q;
    for(let i=0;i<12;i++){
      q=Q.make(type,random);
      if(!prev||prev.questionType!==type||JSON.stringify(q.givenMeasurements)!==JSON.stringify(prev.givenMeasurements))break;
    }
    return q;
  }
  function hint(q,x){
    const {questionType:type,internalGeometry:{model:g}}=q;
    if(type==='surface'&&x===g.P*g.h)return ['這只包住四周。還有哪些面沒有紙？','That wraps the sides. Which faces still need paper?'];
    if(type==='surface'&&x===g.T-g.B)return ['檢查兩端。剛才算了幾個三角形？','Check both ends. How many triangles did you count?'];
    if(type==='open'&&x===g.T)return ['你把開口也封上了。哪一個三角形要拿走？','You sealed the opening. Which triangle should be removed?'];
    return {
      perimeter:['沿外框走一圈，每邊走一次。','Trace the boundary, counting each edge once.'],
      side:['找同一塊長方形紙上互相垂直的兩邊。','Find two perpendicular edges on the same rectangular panel.'],
      surface:['紙帶包住四周，兩端還要多少紙？','The strip wraps the sides. How much paper covers both ends?'],
      inverseSurface:['兩底先拿走。用餘下紙帶的面積和長度找闊。','Remove the two ends. Find the strip width from its area and length.'],
      open:['虛線圍着的一端有紙嗎？','Is there paper at the dashed end?'],
      composite:['缺角的兩條新邊各取代了哪一段？','Which lengths did the two new edges replace?'],
      cost:['先算一個開口盒，再核對單價和數量。','Check one open box, then its unit rate and the number made.'],
      compare:['體積相同，包紙量也一樣嗎？按題目次序相減。','Same volume, same amount of paper? Check the order of subtraction.']
    }[type];
  }
  let state;
  function mount(host,lang){
    const T=(z,e)=>ChapterFive.text(lang,z,e);
    const D=ChapterAssessmentUI;
    state??={level:'foundation',count:0,score:0};
    const s=state;
    function fresh(type){
      s.q=next(type,s.q);
      Object.assign(s,{draft:'',checked:false,correct:false,solution:false,clue:false,attempted:false,
        cam:{...GeometryRenderer.isometric,yaw:-Math.PI/4}});
    }
    if(!s.q)fresh('perimeter');
    const draw=()=>{
      const q=s.q,k=q.questionType;
      const {images,facts}=D.diagram(q,lang,s.cam);
      const levelsBar=Object.keys(levels).map((level,i)=>'<button data-assess-level="'+level+'" aria-pressed="'+(level===s.level)+'">'+
        [T('基礎','Foundation'),T('應用','Application'),T('挑戰','Challenge')][i]+'</button>').join('');
      const types=levels[s.level].map(id=>'<option value="'+id+'" '+(id===k?'selected':'')+'>'+T(...names[id])+'</option>').join('');
      const btn=(key,label,disabled=false)=>'<button type="button" data-assess-'+key+(disabled?' disabled':'')+'>'+label+'</button>';
      const canHelp=s.clue||s.checked&&!s.correct;
      host.innerHTML='<div class="band54">'+levelsBar+'<select aria-label="'+T('題型','Type')+'" data-practice-kind>'+types+'</select>'+
        btn('next',T('換題','New question'))+'<span>'+T('首次答對','First attempt')+' '+s.score+' / '+s.count+'</span></div>'+
        '<h3>'+T(...D.prompts[k])+'</h3><div class="assessment-views">'+images+'</div><p>'+facts+'</p>'+
        '<form class="band54">'+(k==='perimeter'?'':btn('rotate',T('旋轉','Rotate')))+
        '<label class="label54">'+T('答案','Answer')+' '+(k==='cost'?'$':'')+
        '<input data-assess-answer required type="number" step="any" '+(s.checked?'readonly':'')+'>'+
        (k==='cost'?'':D.units[k])+'</label>'+btn('hint',T('提示','Hint'))+
        (s.checked?(s.correct?'':btn('retry',T('重試','Retry')))+btn('solution',s.solution?T('收起解法','Hide working'):T('顯示解法','Show working')):
          '<button type="submit" data-assess-check>'+T('提交','Submit')+'</button>')+'</form>'+
        '<output aria-live="polite" class="'+(s.checked?s.correct?'good':'wrong':'')+'">'+
        (s.checked?s.correct?T('正確。','Correct.'):T('再看看。','Look again. '):'')+(canHelp?T(...hint(q,s.checked?Number(s.draft):NaN)):'')+'</output>'+
        (s.solution?'<ol class="math">'+q.solutionSteps.map(pair=>'<li>'+T(...pair).replaceAll('-','−')+'</li>').join('')+'</ol>':'');
      const el=host.querySelector('[data-assess-answer]');
      el.value=s.draft;
      el.oninput=()=>{s.draft=el.value;};
      host.querySelector('form').onsubmit=e=>{
        e.preventDefault();if(s.checked||!el.checkValidity())return;
        s.draft=el.value;s.checked=true;s.correct=Q.grade(q,s.draft);
        if(!s.attempted){s.count++;if(s.correct)s.score++;s.attempted=true;}
        s.clue=false;draw();
      };
      host.querySelector('select').onchange=e=>{fresh(e.target.value);draw();};
    };
    host.onclick=e=>{
      const k=e.target.closest('button')?.dataset;
      if(!k)return;
      if(k.assessLevel){if(s.level===k.assessLevel)return;s.level=k.assessLevel;fresh(levels[s.level][0]);}
      else if('assessNext'in k)fresh(s.q.questionType);
      else if('assessRotate'in k)s.cam.yaw+=Math.PI/4;
      else if('assessRetry'in k)Object.assign(s,{draft:'',checked:false,correct:false,solution:false,clue:false});
      else if('assessSolution'in k)s.solution=!s.solution;
      else if('assessHint'in k)s.clue=!s.clue;
      else return;
      draw();
    };
    draw();
  }
  root.SurfacePractice={levels,next,hint,mount};
})(typeof window==='undefined'?globalThis:window);
