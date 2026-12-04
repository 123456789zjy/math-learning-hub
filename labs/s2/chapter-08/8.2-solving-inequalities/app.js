(() => {
  'use strict';
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const pair=(zh,en)=>({zh,en});
  const I={
    title:pair('不等式變換實驗室','Inequality Transformation Lab'),tagline:pair('代數變換 × 數線 × 驗算','Algebra × Number line × Verification'),home:pair('返回課程導航','Back to curriculum'),
    tabMeaning:pair('解是甚麼？','What is a solution?'),tabProperty:pair('為何要反轉？','Why reverse the sign?'),tabSolver:pair('一步步解題','Solve step by step'),tabChallenge:pair('隨機挑戰','Random challenge'),
    bridge:pair('概念橋樑','Concept bridge'),meaningTitle:pair('方程是一個位置；不等式是一段範圍','An equation is a point; an inequality is a range'),meaningLead:pair('拖動 x，找出哪些數令 x − 3 > 0 成立。','Drag x and find the values that make x − 3 > 0 true.'),dragX:pair('拖動 x','Drag x'),teacherLens:pair('教師提問','Teacher prompt'),meaningQuestion:pair('哪些 x 可以令左邊大於 0？答案只有一個嗎？','Which x-values make the left side positive? Is there only one answer?'),equation:pair('方程','Equation'),inequality:pair('不等式','Inequality'),revealSet:pair('顯示所有解','Reveal the solution set'),meaningTip:pair('先測試 2、3、4，再把零散答案連成一條射線。','Test 2, 3 and 4 first, then connect the valid values into a ray.'),
    coreConcept:pair('核心概念','Core concept'),propertyTitle:pair('負數把數線反射，大小次序亦隨之交換','A negative factor reflects the number line and reverses the order'),propertyLead:pair('逐格觀看兩個數穿越零點、完成鏡射及交換位置。','Watch both values pass through zero, reflect and exchange positions.'),multiplyMode:pair('同乘 k','Multiply both sides by k'),addMode:pair('同加 k','Add k to both sides'),observe:pair('觀察重點','What to notice'),playReflection:pair('播放完整變換','Play full transformation'),mistakeDemo:pair('錯誤示範','Common-error demo'),mistakePrompt:pair('故意不反轉不等號，再用一個數驗算。','Keep the sign wrongly, then disprove it by substitution.'),
    phase1:pair('原來次序','Original order'),phase2:pair('同乘負數','Multiply both'),phase3:pair('穿越零點','Pass through zero'),phase4:pair('位置交換','Swap positions'),phase5:pair('反轉符號','Reverse sign'),transformProgress:pair('變換進度','Transformation progress'),studentZone:pair('學生獨立練習區','Independent student practice'),quickExamples:pair('快捷例子','Quick examples'),
    workedExamples:pair('例題示範','Worked examples'),solverTitle:pair('每一步都對兩邊做相同運算','Apply the same operation to both sides at every step'),solverLead:pair('選擇筆記中的代表題型，再逐步播放。','Choose a representative notes example and play it step by step.'),previous:pair('上一步','Previous'),next:pair('下一步','Next'),playAll:pair('自動播放','Play all'),teachingFocus:pair('本步重點','Teaching focus'),askStudents:pair('可問學生','Ask students'),showMistake:pair('顯示常見錯誤','Show common mistake'),
    independentPractice:pair('獨立練習','Independent practice'),challengeTitle:pair('隨機挑戰：每次題目都不同','Random challenge: a new question every time'),score:pair('得分','Score'),streak:pair('連勝','Streak'),easy:pair('基礎','Basic'),medium:pair('標準','Standard'),hard:pair('挑戰','Challenge'),newQuestion:pair('換一題','New question'),check:pair('檢查答案','Check answer'),diagnosis:pair('錯誤診斷','Error diagnosis'),chooseAnswer:pair('選擇答案後按「檢查答案」。','Choose an answer, then press “Check answer”.'),diag1:pair('↔ 不等號方向','↔ Inequality direction'),diag2:pair('○／● 邊界','○/● Endpoint'),diag3:pair('→ 數線方向','→ Ray direction'),diag4:pair('ℤ 整數限制','ℤ Integer restriction'),footer:pair('根據學校 S2 Chapter 8《Inequalities》8.2 的教學次序設計。','Designed around the school S2 Chapter 8 “Inequalities” Section 8.2 sequence.')
  };
  const shell = window.LabShell;
  const chapter = {
    form: 'S2', chapter: 8,
    paths: ['8.1-simple-inequalities', '8.2-solving-inequalities', 'review'],
    titles: [['簡單不等式','Simple Inequalities'], ['解一元一次不等式','Solving Linear Inequalities'], ['全章複習','Chapter Review']]
  };
  let lang = shell.read();
  function renderShell() {
    const workspace = $('#inequality-workspace');
    const host = $('#inequality-shell');
    const restoreFocus = document.activeElement?.hasAttribute('data-lang');
    host.innerHTML = shell.shell({
      chapter, index: 1, lang, body: '<div data-workspace-slot></div>',
      languageButton: (key, name, selected) =>
        '<button type="button" data-lang="' + key + '" aria-pressed="' + selected + '">' + name + '</button>'
    });
    $('[data-workspace-slot]').replaceWith(workspace);
    if (restoreFocus) host.querySelector('[data-lang="' + lang + '"]').focus({preventScroll:true});
  }
  const text=o=>lang==='zh'?o.zh:lang==='en'?o.en:`${o.zh}<span class="dual-en">${o.en}</span>`;
  const plain=o=>lang==='en'?o.en:o.zh;
  function mathHTML(value){
    const fraction=(numerator,denominator)=>`<span class="fraction" aria-label="${numerator} over ${denominator}"><span class="fraction-num">${numerator}</span><span class="fraction-den">${denominator}</span></span>`;
    return String(value)
      .replace(/\(([^()<>]+)\)\s*\/\s*\(([^()<>]+)\)/g,(_,n,d)=>fraction(n,d))
      .replace(/\(([^()<>]+)\)\s*\/\s*([−-]?\d+(?:\.\d+)?)/g,(_,n,d)=>fraction(n,d))
      .replace(/([−-]?\d+(?:\.\d+)?)\s*\/\s*\(([^()<>]+)\)/g,(_,n,d)=>fraction(n,d))
      .replace(/([−-]?\d+(?:\.\d+)?)\s*\/\s*([−-]?\d+(?:\.\d+)?)/g,(_,n,d)=>fraction(n,d));
  }
  const put=(el,o)=>{const e=typeof el==='string'?$(el):el;if(e)e.innerHTML=mathHTML(text(o))};
  const fmt=n=>{const raw=(Number.isInteger(n)?String(n):Number(n.toFixed(2)).toString());return raw.startsWith('-')?'−'+raw.slice(1):raw};
  const sign=n=>n<0?'−'+Math.abs(n):fmt(n);
  const relation=(a,b,strict=true)=>a===b?'=':a<b?(strict?'<':'≤'):(strict?'>':'≥');
  const inverseRel=r=>({'>':'<','<':'>','≥':'≤','≤':'≥'}[r]||r);
  let module='meaning', meaningReveal=false, opMode='multiply', propertyPosition=0, kAnimation=null, solverTimer=null;

  function renderLanguage(){
    renderShell();
    Object.entries(I).forEach(([key,value])=>$$(`[data-i18n="${key}"]`).forEach(e=>put(e,value)));
    const showMistake = !$('#commonMistake').hidden;
    renderMeaning();renderProperty();renderExamples();renderSolver();renderChallenge(true);
    if (showMistake) {
      $('#commonMistake').hidden = false;
      put('#commonMistake', currentExample().mistake);
    }
    if (solverTimer) put('#playSteps', pair('暫停','Pause'));
    $$('#challengeOptions .option').forEach(button => button.classList.toggle('selected', button.dataset.answer === practice.selected));
    if (practice.answered) displayChallengeResult();
  }
  function switchModule(next){module=next;$$('.module').forEach(s=>s.classList.toggle('active',s.id===next+'Module'));$$('[data-module]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.module===next));}
  $$('[data-module]').forEach(b=>b.onclick=()=>switchModule(b.dataset.module));
  $('#inequality-shell').addEventListener('click', event => {
    const button = event.target.closest('button[data-lang]');
    if (!button || button.dataset.lang === lang) return;
    lang = button.dataset.lang;
    shell.save(lang);
    renderLanguage();
  });

  function scaleX(v,min=-12,max=12){return 70+(v-min)/(max-min)*760}
  function baseLine(y,min=-12,max=12){const span=max-min,labelStep=span<=24?2:span<=50?5:10;let s=`<line x1="70" y1="${y}" x2="830" y2="${y}" stroke="#55667f" stroke-width="5"/><path d="M830 ${y}l-15 -9v18z" fill="#55667f"/>`;for(let i=min;i<=max;i++){const x=scaleX(i,min,max),major=i%labelStep===0;s+=`<line x1="${x}" y1="${y-(major?10:6)}" x2="${x}" y2="${y+(major?10:6)}" stroke="#75849a" stroke-width="${major?2.5:1.5}"/>`;if(major)s+=`<text x="${x}" y="${y+38}" text-anchor="middle" fill="#4f6078" font-size="19" font-weight="700">${i}</text>`}return s}
  function endpoint(x,y,closed,color='#2962ff'){return `<circle cx="${x}" cy="${y}" r="10" fill="${closed?color:'#fff'}" stroke="${color}" stroke-width="5"/>`}
  function ray(bound,rel,y=125,min=-12,max=12,color='#2962ff'){const x=scaleX(bound,min,max),right=rel==='>'||rel==='≥',x2=right?820:80;return `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y}" stroke="${color}" stroke-width="10" stroke-linecap="round"/>${endpoint(x,y,rel==='≥'||rel==='≤',color)}<path d="M${x2} ${y}l${right?-16:16} -11v22z" fill="${color}"/>`}
  function renderMeaning(){
    const x=Number($('#xSlider').value),value=x-3,ok=value>0;$('#xOutput').textContent=x;const verdict=$('#meaningVerdict');put(verdict,ok?pair('成立','True'):pair('不成立','False'));verdict.classList.toggle('false',!ok);
    const y=125,min=-10,max=12,px=scaleX(x,min,max),b=scaleX(3,min,max);let svg=baseLine(y,min,max);if(meaningReveal)svg+=ray(3,'>',y,min,max,'#159b75');svg+=`<line x1="${px}" y1="62" x2="${px}" y2="${y}" stroke="${ok?'#159b75':'#ef735f'}" stroke-width="3" stroke-dasharray="6 5"/><circle cx="${px}" cy="58" r="19" fill="${ok?'#159b75':'#ef735f'}"/><text x="${px}" y="65" text-anchor="middle" fill="#fff" font-size="19" font-weight="900">${x}</text><text x="450" y="220" text-anchor="middle" fill="#43546e" font-size="21" font-weight="800">${x} − 3 = ${value}</text>`;if(!meaningReveal)svg+=`<line x1="${b}" y1="${y-35}" x2="${b}" y2="${y+35}" stroke="#f2b84b" stroke-width="3" stroke-dasharray="5 5"/>`;$('#meaningLine').innerHTML=svg;
  }
  $('#xSlider').oninput=renderMeaning;$('#meaningReveal').onclick=()=>{meaningReveal=!meaningReveal;put('#meaningReveal',meaningReveal?pair('隱藏解集','Hide solution set'):I.revealSet);renderMeaning()};

  function safeAB(){let a=Number($('#aSlider').value),b=Number($('#bSlider').value);if(a>=b){if(document.activeElement===$('#aSlider'))b=Math.min(12,a+1);else a=Math.max(-12,b-1);$('#aSlider').value=a;$('#bSlider').value=b}return[a,b]}
  function phaseData(stage,k){
    if(opMode==='add')return [
      [pair('先比較原來位置','Compare the original positions'),pair('A 在 B 左方，所以 A < B。','A lies to the left of B, so A < B.'),pair('哪一點較接近數線右方？','Which point is farther to the right?')],
      [pair('兩邊同加一個數','Add the same number to both sides'),pair('兩點開始以相同距離、相同方向平移。','Both points translate by the same distance in the same direction.'),pair('兩點之間的距離有沒有改變？','Does the distance between the points change?')],
      [pair('整體平移','Translate together'),pair('沒有鏡射，也沒有任何一點穿越另一點。','There is no reflection and neither point passes the other.'),pair('A 有沒有追過 B？','Does A overtake B?')],
      [pair('左右次序保持','Order is preserved'),pair('A 仍在 B 左方。','A is still to the left of B.'),pair('不等號需要改變嗎？','Does the inequality sign need to change?')],
      [pair('同加減不反轉','No reversal for addition or subtraction'),pair(`兩邊同加 ${sign(k)}，不等號方向保持。`,`Adding ${sign(k)} to both sides preserves the direction.`),pair('你能用另一組數驗證嗎？','Can you verify this with another pair of values?')]
    ][stage];
    const negative=k<0;
    return [
      [pair('先固定原來次序','Fix the original order first'),pair('A 在 B 左方，所以 A < B。先不要急着背規則。','A lies left of B, so A < B. Do not memorise a rule yet.'),pair('A 和 B，哪一個在數線較右？','Which point, A or B, is farther right?')],
      [pair(negative?'兩個數同乘負數':'兩個數同乘正數',negative?'Multiply both values by a negative':'Multiply both values by a positive'),pair('同一個倍率同時作用於兩點；沿着連線觀察它們的移動。','The same scale factor acts on both points; follow their paths.'),pair('兩點會向零靠近，還是離零更遠？','Do the points move towards or away from zero?')],
      [pair(negative?'在零點重合的一刻':'比較中途位置',negative?'At the instant they meet at zero':'Compare the halfway positions'),pair(negative?'倍率經過 0 時，兩個結果暫時都是 0，原來的大小次序消失。':'正倍率不會令兩點交換左右。',negative?'When the factor reaches 0, both results are 0 and the old order temporarily disappears.':'A positive factor never swaps the two points.'),pair(negative?'過了零點後，哪一點會走到較右？':'A 有沒有越過 B？',negative?'After crossing zero, which point will be farther right?':'Does A pass B?')],
      [pair(negative?'鏡射後位置交換':'位置次序不變',negative?'Positions swap after reflection':'The order stays the same'),pair(negative?'原來較大的 B 被送到更左；原來較小的 A 反而在更右。':'A 仍然在 B 左方。',negative?'The larger B moves farther left, while the smaller A ends up farther right.':'A remains to the left of B.'),pair(negative?'現在應讀成 A′ > B′ 嗎？':'現在仍是 A′ < B′ 嗎？',negative?'Should we now read A′ > B′?':'Do we still have A′ < B′?')],
      [pair(negative?'所以不等號必須反轉':'所以不等號保持',negative?'Therefore the sign must reverse':'Therefore the sign stays'),pair(negative?'不是「負號碰到不等號」的口訣，而是數線左右次序真的交換了。':'正數只縮放或拉伸數線，左右次序沒有交換。',negative?'This is not a magic sign rule—the left-right order on the number line has genuinely reversed.':'A positive factor only scales the line; it does not reverse the order.'),pair('請用最終兩個數直接讀出正確符號。','Read the correct sign directly from the final two values.')]
    ][stage];
  }
  function propertyMilestones(k){
    if(opMode==='add')return [0,k*.25,k*.5,k*.75,k];
    if(k<0)return [1,.5,0,k/2,k];
    return [1,1+(k-1)*.25,1+(k-1)*.5,1+(k-1)*.75,k];
  }
  function currentTransform(k){const marks=propertyMilestones(k),lo=Math.min(3,Math.floor(propertyPosition)),hi=Math.min(4,lo+1),raw=propertyPosition-lo,ease=raw*raw*(3-2*raw);return marks[lo]+(marks[hi]-marks[lo])*ease}
  function stopPropertyAnimation(){if(kAnimation){cancelAnimationFrame(kAnimation);kAnimation=null}put('#playK',I.playReflection)}
  function setPropertyPosition(value){propertyPosition=Math.max(0,Math.min(4,value));$('#propertyProgress').value=Math.round(propertyPosition*100);renderProperty()}
  function renderProperty(){
    const [a,b]=safeAB(),k=Number($('#kSlider').value),effective=currentTransform(k),effectiveDisplay=Number(effective.toFixed(2));$('#aOutput').textContent=sign(a);$('#bOutput').textContent=sign(b);$('#kOutput').textContent=sign(k);$('#progressOutput').textContent=Math.round(propertyPosition/4*100)+'%';
    const av=opMode==='multiply'?a*effective:a+effective,bv=opMode==='multiply'?b*effective:b+effective,after=Math.abs(av-bv)<.001?'=':(av<bv?'<':'>'),stage=Math.round(propertyPosition),finalA=opMode==='multiply'?a*k:a+k,finalB=opMode==='multiply'?b*k:b+k,finalRel=finalA===finalB?'=':(finalA<finalB?'<':'>');
    const operation=opMode==='multiply'?`× ${sign(effectiveDisplay)}`:`+ ${sign(effectiveDisplay)}`;$('#transformEquation').innerHTML=`<span class="original">${sign(a)} < ${sign(b)}</span><span class="arrow">${operation}　→</span><span class="current">${sign(Number(av.toFixed(2)))} <span class="live-sign ${after==='>'?'reversed':''}">${after}</span> ${sign(Number(bv.toFixed(2)))}</span>`;
    const limit=Math.max(10,Math.ceil(Math.max(Math.abs(a),Math.abs(b),Math.abs(finalA),Math.abs(finalB),1)/5)*5),min=-limit,max=limit,sx=v=>scaleX(v,min,max),y1=125,y2=315,x0=sx(0);let svg=baseLine(y1,min,max)+baseLine(y2,min,max);
    svg+=`<rect x="${x0-3}" y="70" width="6" height="285" rx="3" fill="#f2b84b" fill-opacity="${opMode==='multiply'&&k<0?.42:.14}"/><text x="${x0}" y="54" text-anchor="middle" fill="#a77718" font-size="15" font-weight="900">0 · ${plain(pair('鏡面','mirror'))}</text><text x="74" y="76" fill="#596a82" font-size="16" font-weight="900">${plain(pair('原來','Original'))}: ${sign(a)} < ${sign(b)}</text><text x="74" y="267" fill="#596a82" font-size="16" font-weight="900">${plain(pair('現在','Now'))}: ${sign(Number(av.toFixed(2)))} ${after} ${sign(Number(bv.toFixed(2)))}</text>`;
    [[a,'A','#2962ff'],[b,'B','#ef735f']].forEach(([v,n,c])=>{const nv=opMode==='multiply'?v*effective:v+effective;svg+=`<path d="M${sx(v)} ${y1} C ${sx(v)} 205, ${sx(nv)} 225, ${sx(nv)} ${y2}" fill="none" stroke="${c}" stroke-width="4" stroke-opacity=".35" stroke-dasharray="8 7"/><circle cx="${sx(v)}" cy="${y1}" r="15" fill="${c}"/><text x="${sx(v)}" y="${y1-25}" text-anchor="middle" fill="${c}" font-size="17" font-weight="900">${n} = ${sign(v)}</text><circle cx="${sx(nv)}" cy="${y2}" r="16" fill="${c}" stroke="#fff" stroke-width="4"/><text x="${sx(nv)}" y="${y2-25}" text-anchor="middle" fill="${c}" font-size="17" font-weight="900">${n}′ = ${sign(Number(nv.toFixed(2)))}</text>`});
    if(opMode==='multiply'&&k<0&&stage>=3)svg+=`<path d="M${sx(finalB)} 385 Q ${x0} 420 ${sx(finalA)} 385" fill="none" stroke="#d14e39" stroke-width="3"/><text x="${x0}" y="414" text-anchor="middle" fill="#b74534" font-size="16" font-weight="900">${plain(pair('左右次序交換','left-right order swaps'))}</text>`;
    $('#propertyLine').innerHTML=svg;
    $$('#phaseRail button').forEach((button,i)=>{button.classList.toggle('active',i===stage);button.classList.toggle('done',i<stage)});const phase=phaseData(stage,k);put('#phaseNumber',pair(`步驟 ${stage+1}／5`,`Step ${stage+1} of 5`));put('#phaseTitle',phase[0]);put('#phaseBody',phase[1]);put('#phaseQuestion',phase[2]);$('#prevPhase').disabled=stage===0;$('#nextPhase').disabled=stage===4;
    let heading,body;if(stage<4){heading=pair('先觀察移動，不急着下結論','Observe the movement before stating the rule');body=pair(`目前的實際運算是 ${operation}；比較下方兩點的左右位置。`,`The current operation is ${operation}; compare the lower points.`)}else if(opMode==='add'){heading=pair('同加減：次序保持','Addition/subtraction preserves order');body=pair('兩點只作相同平移，所以不等號方向不變。','Both points translate equally, so the direction stays.')}else if(k<0){heading=pair('同乘除負數：次序反轉','A negative factor reverses order');body=pair(`${sign(a)} < ${sign(b)}，但 ${sign(finalA)} > ${sign(finalB)}；因此「<」必須改成「>」。`,`${sign(a)} < ${sign(b)}, but ${sign(finalA)} > ${sign(finalB)}; therefore “<” must become “>”.`)}else if(k>0){heading=pair('同乘除正數：次序保持','A positive factor preserves order');body=pair('正倍率沒有把數線鏡射，所以方向不變。','A positive scale factor does not reflect the number line, so the direction stays.')}else{heading=pair('乘以 0：大小關係消失','Multiplying by 0 removes the order');body=pair('兩邊都變成 0，不能再保留原來的嚴格不等式。','Both sides become 0, so the original strict inequality is lost.')}
    $('#ruleStatus').innerHTML=`<strong>${text(heading)}</strong>${text(body)}`;
    if($('#mistakeToggle').checked){$('#mistakeResult').hidden=false;$('#mistakeResult').className='feedback bad';put('#mistakeResult',pair(`若最後仍寫 ${sign(finalA)} < ${sign(finalB)}，直接比較兩個數便知道是錯的。鏡射後正確符號是「${finalRel}」。`,`Keeping ${sign(finalA)} < ${sign(finalB)} is numerically false. After reflection the correct sign is “${finalRel}”.`))}else $('#mistakeResult').hidden=true;
  }
  function animateProperty(){if(kAnimation){stopPropertyAnimation();return}if(propertyPosition>3.98)propertyPosition=0;const from=propertyPosition,start=performance.now(),duration=Math.max(1200,(4-from)*1050);put('#playK',pair('暫停','Pause'));const frame=now=>{const t=Math.min(1,(now-start)/duration),ease=t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;propertyPosition=from+(4-from)*ease;$('#propertyProgress').value=Math.round(propertyPosition*100);renderProperty();if(t<1)kAnimation=requestAnimationFrame(frame);else{propertyPosition=4;kAnimation=null;put('#playK',I.playReflection);renderProperty()}};kAnimation=requestAnimationFrame(frame)}
  ['#aSlider','#bSlider','#kSlider'].forEach(id=>$(id).oninput=()=>{stopPropertyAnimation();propertyPosition=4;renderProperty()});$('#propertyProgress').oninput=e=>{stopPropertyAnimation();propertyPosition=Number(e.target.value)/100;renderProperty()};$$('.operation-switch button').forEach(b=>b.onclick=()=>{stopPropertyAnimation();opMode=b.dataset.operation;propertyPosition=0;$$('.operation-switch button').forEach(x=>x.classList.toggle('active',x===b));renderProperty()});$$('.contrast-buttons button').forEach(b=>b.onclick=()=>{stopPropertyAnimation();opMode='multiply';propertyPosition=4;$$('.operation-switch button').forEach(x=>x.classList.toggle('active',x.dataset.operation==='multiply'));$('#kSlider').value=b.dataset.k;renderProperty()});$$('#valuePresets button').forEach(b=>b.onclick=()=>{stopPropertyAnimation();$('#aSlider').value=b.dataset.a;$('#bSlider').value=b.dataset.b;propertyPosition=0;renderProperty()});$$('#phaseRail button').forEach(b=>b.onclick=()=>{stopPropertyAnimation();setPropertyPosition(Number(b.dataset.phase))});$('#prevPhase').onclick=()=>{stopPropertyAnimation();setPropertyPosition(Math.max(0,Math.round(propertyPosition)-1))};$('#nextPhase').onclick=()=>{stopPropertyAnimation();setPropertyPosition(Math.min(4,Math.round(propertyPosition)+1))};$('#mistakeToggle').onchange=renderProperty;$('#playK').onclick=animateProperty;

  const examples=[
    {id:'add',name:pair('加減法','Add / subtract'),type:pair('單步加減','One-step addition'),steps:[
      ['x + 6 < 0',pair('先找出加在 x 上的數。','Identify the number added to x.'),pair('要在兩邊做甚麼，才能只剩下 x？','What must we do to both sides to leave x alone?'),pair('觀察原式','Inspect the original inequality')],
      ['x + 6 − 6 < 0 − 6',pair('兩邊同減 6，不等號方向不變。','Subtract 6 from both sides; the direction stays.'),pair('為甚麼右邊也要減 6？','Why must the right side also subtract 6?'),pair('兩邊同減 6','Subtract 6 from both sides')],
      ['x < −6',pair('答案是一段範圍。','The answer is a range.'),pair('在數線上應畫空心還是實心圓？','Should the endpoint be open or closed?'),pair('化簡','Simplify'),'<',-6]],mistake:pair('只在左邊減 6，會破壞原來兩邊的關係。','Subtracting 6 on only one side breaks equivalence.')},
    {id:'positive',name:pair('正數係數','Positive coefficient'),type:pair('除以正數','Divide by a positive'),steps:[
      ['3x < 12',pair('x 被乘以 3。','x is multiplied by 3.'),pair('應該用哪個逆運算？','Which inverse operation should we use?'),pair('觀察原式','Inspect')],
      ['3x ÷ 3 < 12 ÷ 3',pair('兩邊同除以正數 3，方向不變。','Divide both sides by positive 3; the direction stays.'),pair('正數會否交換數線上的左右次序？','Does a positive factor swap the left-right order?'),pair('兩邊同除以 3','Divide both sides by 3')],
      ['x < 4',pair('以空心圓表示 4 不包括在解集內。','An open circle shows that 4 is excluded.'),pair('哪一邊的數才小於 4？','Which side of 4 contains smaller numbers?'),pair('化簡','Simplify'),'<',4]],mistake:pair('除以正數不需要反轉不等號。','Do not reverse the sign when dividing by a positive number.')},
    {id:'negative',name:pair('負數係數','Negative coefficient'),type:pair('除以負數','Divide by a negative'),steps:[
      ['−2x < 14',pair('x 的係數是負數，這是本題唯一的新關鍵。','The coefficient is negative—the single new critical feature.'),pair('最後除以甚麼數？','What number will we divide by?'),pair('觀察係數','Inspect the coefficient')],
      ['−2x ÷ (−2) > 14 ÷ (−2)',pair('除以 −2 時，不等號必須反轉。','Dividing by −2 requires reversing the sign.'),pair('數線反射後，原來左邊的點會去哪裏？','After reflection, where does the left point move?'),pair('兩邊同除以 −2；反轉','Divide by −2; reverse')],
      ['x > −7',pair('大於 −7 的數在數線右方。','Values greater than −7 lie to its right.'),pair('−7 本身是否包括在答案內？','Is −7 included?'),pair('化簡','Simplify'),'>',-7]],mistake:pair('若寫成 x < −7，代入 x = 0：原式 0 < 14 成立，但錯誤答案卻排除了 0。','If you write x < −7, test x = 0: the original is true, but the wrong solution excludes 0.')},
    {id:'both',name:pair('未知數在兩邊','x on both sides'),type:pair('收集未知數','Collect x terms'),steps:[
      ['2x < 6 + 5x',pair('先把所有 x 項放到同一邊。','Collect all x terms on one side.'),pair('減 5x 還是減 2x，哪個會產生負係數？','Will subtracting 5x or 2x create a negative coefficient?'),pair('選擇收集方向','Choose a collection direction')],
      ['2x − 5x < 6 + 5x − 5x',pair('兩邊同減 5x。','Subtract 5x from both sides.'),pair('左邊合併後的係數是甚麼？','What is the coefficient after collecting?'),pair('兩邊同減 5x','Subtract 5x')],
      ['−3x < 6',pair('現在出現負係數，下一步要準備反轉。','A negative coefficient appears; prepare to reverse.'),pair('除以 −3 後，不等號怎樣改？','What happens to the sign after division by −3?'),pair('合併同類項','Collect like terms')],
      ['x > −2',pair('除以負數，方向反轉。','Divide by a negative, so reverse the direction.'),pair('用 x = 0 驗算是否成立。','Test x = 0 in the original inequality.'),pair('÷ (−3)，反轉','÷ (−3), reverse'),'>',-2]],mistake:pair('「移項」容易掩蓋兩邊做了甚麼；應寫清楚兩邊同減 5x。','“Moving a term” hides the equivalent operation; show subtracting 5x from both sides.')},
    {id:'bracket',name:pair('括號','Brackets'),type:pair('先展開括號','Expand first'),steps:[
      ['−4(1 − 3x) ≥ 12',pair('先處理括號；負數要乘入每一項。','Expand first; multiply the negative factor into every term.'),pair('−4 × (−3x) 的符號是甚麼？','What is the sign of −4 × (−3x)?'),pair('觀察括號','Inspect the bracket')],
      ['−4 + 12x ≥ 12',pair('第二項是正 12x。','The second term is positive 12x.'),pair('下一步如何消去 −4？','How can we remove −4?'),pair('展開括號','Expand')],
      ['12x ≥ 16',pair('兩邊同加 4。','Add 4 to both sides.'),pair('最後除以正數還是負數？','Will the final divisor be positive or negative?'),pair('兩邊同加 4','Add 4')],
      ['x ≥ 4/3',pair('除以正 12，方向不變；≥ 使用實心圓。','Divide by positive 12; direction stays. ≥ uses a closed circle.'),pair('4/3 是否包括在解集內？','Is 4/3 included?'),pair('÷ 12','÷ 12'),'≥',4/3]],mistake:pair('常見錯誤是只把 −4 乘入第一項，漏掉 −3x。','A common mistake is multiplying −4 into only the first term.')},
    {id:'fraction',name:pair('負分母','Negative denominator'),type:pair('分數不等式','Fractional inequality'),steps:[
      ['(7x + 1)/(−2) < 3',pair('可先把兩邊同乘 −2 消去分母。','Multiply both sides by −2 to clear the denominator.'),pair('乘 −2 時，方向要怎樣？','What happens to the sign when multiplying by −2?'),pair('辨認負分母','Notice the negative denominator')],
      ['7x + 1 > −6',pair('乘以負數 −2，不等號反轉。','Multiplying by negative −2 reverses the sign.'),pair('為甚麼不是 7x + 1 < −6？','Why is it not 7x + 1 < −6?'),pair('× (−2)，反轉','× (−2), reverse')],
      ['7x > −7',pair('兩邊同減 1。','Subtract 1 from both sides.'),pair('最後除以 7 是否要反轉？','Do we reverse when dividing by 7?'),pair('兩邊同減 1','Subtract 1')],
      ['x > −1',pair('除以正 7，方向保持。','Divide by positive 7; direction stays.'),pair('代入 x = 0 驗算。','Verify with x = 0.'),pair('÷ 7','÷ 7'),'>',-1]],mistake:pair('負號藏在分母時仍屬「乘／除負數」，不可漏掉反轉。','A negative denominator still means multiplying/dividing by a negative; the reversal cannot be skipped.')},
    {id:'notes1',name:pair('完整雙邊題','Full two-sided example'),type:pair('筆記例 1','Notes Example 1'),steps:[
      ['5x − 1 > −2(x − 1)',pair('先展開右邊括號，保留左邊不變。','Expand the bracket on the right and keep the left unchanged.'),pair('−2 乘入括號後兩項的符號是甚麼？','What are the signs after distributing −2?'),pair('展開右邊括號','Expand the right bracket')],
      ['5x − 1 > −2x + 2',pair('把 x 項收集到係數保持正數的一邊。','Collect x terms on the side that keeps a positive coefficient.'),pair('兩邊應同加 2x 還是同減 5x？','Add 2x to both sides or subtract 5x?'),pair('兩邊同加 2x','Add 2x to both sides')],
      ['7x − 1 > 2',pair('再把常數項移除，但仍要寫成兩邊同一運算。','Remove the constant with the same operation on both sides.'),pair('要消去 −1，兩邊應做甚麼？','What removes −1 from the left?'),pair('兩邊同加 1','Add 1 to both sides')],
      ['7x > 3',pair('最後除以正數 7，方向不變。','Finally divide by positive 7; the direction stays.'),pair('這一步需不需要反轉？','Does this step require a reversal?'),pair('兩邊同除以 7','Divide both sides by 7')],
      ['x > 3/7',pair('完成後把答案連到數線右方。','Connect the solution to the right-hand ray.'),pair('3/7 是否包括在解集內？','Is 3/7 included?'),pair('化簡','Simplify'),'>',3/7]],mistake:pair('展開 −2(x − 1) 時，第二項應是 +2，不是 −2。','When expanding −2(x − 1), the second term is +2, not −2.')},
    {id:'doubleNegative',name:pair('雙重負號','Double negatives'),type:pair('筆記例 3','Notes Example 3'),steps:[
      ['(−3x − 1)/(−2) ≤ −4',pair('先辨認負分母；消去分母要乘 −2。','Notice the negative denominator; clear it by multiplying by −2.'),pair('乘負數後 ≤ 應變成甚麼？','What does ≤ become after multiplying by a negative?'),pair('兩邊同乘 −2；反轉','Multiply by −2; reverse')],
      ['−3x − 1 ≥ 8',pair('右邊是 (−4)(−2)=8。','The right side is (−4)(−2)=8.'),pair('下一步怎樣消去 −1？','How do we remove −1?'),pair('兩邊同加 1','Add 1')],
      ['−3x ≥ 9',pair('現在除以 −3，要第二次反轉。','Now divide by −3, requiring another reversal.'),pair('≥ 除以負數後變成甚麼？','What does ≥ become after division by a negative?'),pair('÷ (−3)，反轉','÷ (−3), reverse')],
      ['x ≤ −3',pair('本題在兩個不同位置出現反轉判斷。','This example requires reversal decisions at two different stages.'),pair('−3 是否包括在解集？','Is −3 included?'),pair('化簡','Simplify'),'≤',-3]],mistake:pair('兩個負號相乘會變正，但這與不等號反轉是兩件不同的事。','A negative times a negative becomes positive, but that is separate from reversing the inequality sign.')},
    {id:'reversed',name:pair('倒寫與負數','Reversed form'),type:pair('右方先化簡','Simplify the right side'),steps:[
      ['−3x − 1 ≥ 8/(−2)',pair('先把右邊純數值化簡。','Simplify the numerical expression on the right first.'),pair('8 ÷ (−2) 等於多少？','What is 8 ÷ (−2)?'),pair('先計算右方','Evaluate the right side')],
      ['−3x − 1 ≥ −4',pair('兩邊同加 1。','Add 1 to both sides.'),pair('−4 + 1 是多少？','What is −4 + 1?'),pair('兩邊同加 1','Add 1')],
      ['−3x ≥ −3',pair('最後除以負數 −3。','Finally divide by negative −3.'),pair('不等號要向哪邊？','Which way should the sign face?'),pair('÷ (−3)，反轉','÷ (−3), reverse')],
      ['x ≤ 1',pair('小於或等於1的數在左方，包括端點。','Values less than or equal to 1 lie left, including the endpoint.'),pair('數線端點應是空心還是實心？','Should the endpoint be open or closed?'),pair('化簡','Simplify'),'≤',1]],mistake:pair('把右邊的負號忽略，會令後續每一步都錯。','Ignoring the negative sign on the right makes every later step wrong.')},
    {id:'fractionsBoth',name:pair('兩邊分數','Fractions on both sides'),type:pair('綜合分數題','Mixed fraction example'),steps:[
      ['(x + 2)/3 > (x − 4)/2',pair('最小公倍數是6；兩邊同乘正6，方向不變。','The LCM is 6; multiply both sides by positive 6, so the direction stays.'),pair('為甚麼這一步不需反轉？','Why is no reversal needed here?'),pair('兩邊同乘 6','Multiply both sides by 6')],
      ['2(x + 2) > 3(x − 4)',pair('兩邊括號都要完整展開。','Expand both brackets completely.'),pair('右邊3要乘入哪兩項？','Which two terms receive the factor 3?'),pair('展開括號','Expand both brackets')],
      ['2x + 4 > 3x − 12',pair('兩邊同減 2x，使右邊保留正 x。','Subtract 2x from both sides to keep positive x on the right.'),pair('收集後 x 留在哪一邊？','Which side contains x after collecting?'),pair('兩邊同減 2x','Subtract 2x')],
      ['4 > x − 12',pair('兩邊同加12。','Add 12 to both sides.'),pair('4 + 12 是多少？','What is 4 + 12?'),pair('兩邊同加 12','Add 12')],
      ['16 > x　即　x < 16',pair('最後把答案改寫成 x 在左邊，符號要保持同一意思。','Rewrite with x on the left while preserving the same meaning.'),pair('16 > x 等同哪一句？','What is equivalent to 16 > x?'),pair('改寫答案','Rewrite the solution'),'<',16]],mistake:pair('把16 > x改寫成x > 16，會改變原句意思；交換左右時符號方向亦要交換。','Rewriting 16 > x as x > 16 changes the meaning; swapping sides also swaps the sign direction.')}
  ];
  let exampleId='negative',stepIndex=0;
  function currentExample(){return examples.find(e=>e.id===exampleId)}
  function renderExamples(){$('#examplePick').innerHTML=examples.map(e=>`<button type="button" data-example="${e.id}" class="${e.id===exampleId?'active':''}">${text(e.name)}</button>`).join('');$$('#examplePick button').forEach(b=>b.onclick=()=>{exampleId=b.dataset.example;stepIndex=0;renderExamples();renderSolver()})}
  function renderSolver(){const e=currentExample(),s=e.steps[stepIndex],expression=$('#solverExpression'),operation=$('#operationCard');put('#stepType',e.type);$('#stepCount').textContent=`${stepIndex+1} / ${e.steps.length}`;expression.innerHTML=`<span class="math-line">${mathHTML(s[0])}</span>`;put('#stepFocus',s[1]);put('#stepQuestion',s[2]);put(operation,s[3]);[expression,operation].forEach(el=>{el.classList.remove('step-enter');void el.offsetWidth;el.classList.add('step-enter')});put('#stepExplain',stepIndex===e.steps.length-1?pair('把最終答案與數線方向連結，並選一個數代入原式驗算。','Connect the final answer to its number-line ray, then verify one value in the original inequality.'):pair('算式沒有跳步：左右兩邊仍保持等價。','No hidden jump: both sides remain equivalent.'));$('#prevStep').disabled=stepIndex===0;$('#nextStep').disabled=stepIndex===e.steps.length-1;$('#commonMistake').hidden=true;$('#solverLine').innerHTML=s.length>4?baseLine(115,-12,12)+ray(s[5],s[4],115,-12,12):baseLine(115,-12,12)+`<text x="450" y="185" text-anchor="middle" fill="#738198" font-size="19">${plain(pair('完成最後一步後顯示解集','The solution set appears at the final step'))}</text>`}
  $('#prevStep').onclick=()=>{if(stepIndex>0){stepIndex--;renderSolver()}};$('#nextStep').onclick=()=>{if(stepIndex<currentExample().steps.length-1){stepIndex++;renderSolver()}};$('#showCommonMistake').onclick=()=>{const box=$('#commonMistake');box.hidden=!box.hidden;if(!box.hidden){box.className='feedback bad';put(box,currentExample().mistake)}};
  $('#playSteps').onclick=()=>{if(solverTimer){clearInterval(solverTimer);solverTimer=null;put('#playSteps',I.playAll);return}stepIndex=0;renderSolver();put('#playSteps',pair('暫停','Pause'));solverTimer=setInterval(()=>{if(stepIndex>=currentExample().steps.length-1){clearInterval(solverTimer);solverTimer=null;put('#playSteps',I.playAll)}else{stepIndex++;renderSolver()}},1300)};

  const practice={level:'easy',score:0,streak:0,current:null,selected:null,answered:false};
  const rnd=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;const pick=a=>a[rnd(0,a.length-1)];
  function relText(r,n){return `x ${r} ${fmt(n)}`}
  function uniqueChoices(correct,alts){const list=[correct,...alts.filter(x=>x!==correct)];return [...new Set(list)].slice(0,4).sort(()=>Math.random()-.5)}
  function generateQuestion(){let q;if(practice.level==='easy'){
      if(Math.random()<.5){const add=rnd(-8,8)||3,target=rnd(-6,8),r=pick(['<','≤','>','≥']),right=target+add;q={prompt:`x ${add>=0?'+ '+add:'− '+Math.abs(add)} ${r} ${sign(right)}`,answer:relText(r,target),kind:pair('加減法','Add / subtract'),explain:pair(`兩邊同${add>=0?'減':'加'} ${Math.abs(add)}，方向不變。`,`Apply the inverse addition/subtraction to both sides; the direction stays.`)}}else{const c=rnd(2,6),target=rnd(-5,7),r=pick(['<','≤','>','≥']);q={prompt:`${c}x ${r} ${sign(c*target)}`,answer:relText(r,target),kind:pair('正數係數','Positive coefficient'),explain:pair(`兩邊同除以正數 ${c}，方向不變。`,`Divide both sides by positive ${c}; the direction stays.`)}}
    }else if(practice.level==='medium'){
      if(Math.random()<.55){const c=-rnd(2,6),target=rnd(-6,6),r=pick(['<','≤','>','≥']),after=inverseRel(r);q={prompt:`${sign(c)}x ${r} ${sign(c*target)}`,answer:relText(after,target),kind:pair('負數係數','Negative coefficient'),explain:pair(`兩邊同除以 ${sign(c)}，所以不等號反轉。`,`Divide by ${sign(c)}, so reverse the inequality sign.`)}}else{let a=rnd(1,5),c=a+rnd(1,4),target=rnd(-5,6),b=rnd(-5,7),d=(a-c)*target+b,r=pick(['<','≤','>','≥']),after=inverseRel(r);q={prompt:`${a}x ${b>=0?'+ '+b:'− '+Math.abs(b)} ${r} ${c}x ${d>=0?'+ '+d:'− '+Math.abs(d)}`,answer:relText(after,target),kind:pair('未知數在兩邊','x on both sides'),explain:pair('收集 x 項後得到負係數，最後一步要反轉。','Collecting x terms gives a negative coefficient, so the final step reverses the sign.')}}
    }else{
      const type=rnd(0,2),target=rnd(-5,6),r=pick(['<','≤','>','≥']);if(type===0){const m=rnd(2,5),p=rnd(1,4),constant=m*(target-p);q={prompt:`−${m}(${p} − x) ${r} ${constant}`,answer:relText(r,target),kind:pair('展開括號','Expand brackets'),explain:pair('先把負數乘入括號每一項，再解所得不等式。','Distribute the negative factor to every term before solving.')}}else if(type===1){const d=rnd(2,5),m=rnd(2,5),c=rnd(-4,5),b=-d*c-m*target,after=inverseRel(r);q={prompt:`(${m}x ${b>=0?'+ '+b:'− '+Math.abs(b)})/(−${d}) ${r} ${c}`,answer:relText(after,target),kind:pair('負分母','Negative denominator'),explain:pair(`乘以 −${d} 消去分母時，不等號要反轉。`,`Multiplying by −${d} to clear the denominator reverses the sign.`)}}else{const rel=pick(['>','≥','<','≤']),bound=rnd(-4,7);q={prompt:pair(`解集為 ${relText(rel,bound)}。哪一個是${rel==='>'||rel==='≥'?'最小':'最大'}整數解？`,`The solution set is ${relText(rel,bound)}. Find the ${rel==='>'||rel==='≥'?'least':'greatest'} integer solution.`),answer:String(rel==='>'?bound+1:rel==='≥'?bound:rel==='<'?bound-1:bound),kind:pair('整數限制','Integer restriction'),explain:pair('先看邊界是否包括，再沿數線方向找第一個整數。','Check whether the endpoint is included, then take the first integer along the ray.'),integer:true,rel,bound}}
    }
    if(q.integer){q.choices=uniqueChoices(q.answer,[String(Number(q.answer)+1),String(Number(q.answer)-1),String(q.bound)]);return q}
    const m=q.answer.match(/^x ([<>≤≥]) (.+)$/),rr=m[1],n=m[2],boundarySwap=({'<':'≤','≤':'<','>':'≥','≥':'>'})[rr];q.rel=rr;q.bound=Number(n);q.choices=uniqueChoices(q.answer,[`x ${inverseRel(rr)} ${n}`,`x ${boundarySwap} ${n}`,`x ${inverseRel(rr)} ${fmt(-Number(n))}`,`x ${rr} ${fmt(Number(n)+1)}`]);return q
  }
  function renderChallenge(keep=false){if(!keep||!practice.current){practice.current=generateQuestion();practice.selected=null;practice.answered=false}const q=practice.current;put('#difficultyTag',I[practice.level]);put('#questionKind',q.kind);$('#challengeQuestion').innerHTML=mathHTML(typeof q.prompt === 'string' ? q.prompt : text(q.prompt));$('#challengeOptions').innerHTML=q.choices.map((c,i)=>`<button class="option" type="button" data-answer="${c}"><span>${String.fromCharCode(65+i)}.</span> ${mathHTML(c)}</button>`).join('');$$('#challengeOptions .option').forEach(b=>b.onclick=()=>{if(practice.answered)return;practice.selected=b.dataset.answer;$$('#challengeOptions .option').forEach(x=>x.classList.toggle('selected',x===b))});$('#challengeFeedback').className='feedback neutral';put('#challengeFeedback',I.chooseAnswer);$('#challengeFigure').innerHTML=q.rel?baseLine(115,-12,12)+ray(q.bound,q.rel,115,-12,12,'#c5cfdd')+`<rect x="68" y="52" width="764" height="126" fill="#f8fafc" fill-opacity=".78"/> <text x="450" y="122" text-anchor="middle" fill="#65758b" font-size="18" font-weight="800">${plain(pair('作答後揭示正確數線','Correct number line appears after checking'))}</text>`:baseLine(115,-12,12);$('#score').textContent=practice.score;$('#streak').textContent=practice.streak}
  function displayChallengeResult() {
    const q = practice.current;
    const ok = practice.selected === q.answer;
    $$('#challengeOptions .option').forEach(button => {
      button.classList.toggle('correct', button.dataset.answer === q.answer);
      button.classList.toggle('wrong', !ok && button.dataset.answer === practice.selected);
    });
    $('#challengeFeedback').className = 'feedback ' + (ok ? 'good' : 'bad');
    put('#challengeFeedback', ok
      ? pair('正確。' + q.explain.zh, 'Correct. ' + q.explain.en)
      : pair('答案是 ' + q.answer + '。' + q.explain.zh, 'The answer is ' + q.answer + '. ' + q.explain.en));
    if (q.rel) $('#challengeFigure').innerHTML = baseLine(115,-12,12) + ray(q.bound,q.rel,115,-12,12);
  }
  function checkChallenge() {
    if (!practice.selected || practice.answered) return;
    practice.answered = true;
    if (practice.selected === practice.current.answer) {
      practice.score += {easy:10,medium:20,hard:30}[practice.level];
      practice.streak++;
    } else {
      practice.streak = 0;
    }
    displayChallengeResult();
    $('#score').textContent = practice.score;
    $('#streak').textContent = practice.streak;
  }
  $$('.level-tabs button').forEach(b=>b.onclick=()=>{practice.level=b.dataset.level;$$('.level-tabs button').forEach(x=>x.classList.toggle('active',x===b));renderChallenge()});$('#newQuestion').onclick=()=>renderChallenge();$('#checkAnswer').onclick=checkChallenge;

  renderLanguage();switchModule('meaning');
})();
