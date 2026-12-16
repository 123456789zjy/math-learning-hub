// Suggested checkpoints for the already released ICY solutions. These are not school marks.
(function(root){
  const steps={
    '1-1-divisibility-nine':['M 13, 12, 27','A 62577'],
    '1-1-repeated-digit':['M 8 → 偶數 / even','M 13 + 2 × ♠','A 1, 4, 7'],
    '1-2-prime-factors':['M 2 × 2 × 2 × 3','A 2³ × 3'],
    '1-3-hcf-short-division':['M (18, 27) → (6, 9) → (2, 3)','A 3 × 3 = 9'],
    '1-3-lcm-prime-factors':['M 12 = 2² × 3, 18 = 2 × 3², 24 = 2³ × 3','M 2³ × 3²','A 72'],
    '1-4-nested-calculation':['M 6 − 4 = 2, 10 − 2 = 8','A 4 ÷ 8 = 0.5'],
    '1-4-mixed-fractions':['M 23/8 − 11/6 = 25/24','M 25/24 × 2','A 25/12'],
    '3-1-translate-expression-with-powers':['M (a) 5 − x','A (a) (5 − x)y 或 y(5 − x) / (a) (5 − x)y or y(5 − x)','M (b) b² ÷ (4a³)','A (b) b²/4a³'],
    '3-2-substitute-two-variables':['B (a) 5 × 4 + 8 × 6 = $68','M (b) 5 × 7 + 8 × 8 = $99','A $99 ≤ $100'],
    '3-2-write-and-use-formula':['B (a) L = 25m + 35n','M (b) 25 × 7 + 35 × 8','A 455 cm'],
    '3-3-extend-dot-pattern':['M 5 → 7 → 9 (+2)','A 11, 13'],
    '5-1-complete-and-subtract':['M 3 + 6 = 9 cm','M ½ × 17 × 9 = 76.5 cm²','M ½ × 7 × 3 = 10.5 cm²','A 76.5 − 10.5 = 66 cm²'],
    '5-1-reverse-height':['M ½ × 8 × 3 = 12 cm²','M 32 − 12 = 20 cm²','A h = 20 ÷ 5 = 4 cm'],
    '5-1-area-overlap':['M △ABC = 4 m², △DBC = 3 m²','M △EBC = 2 m²','A 4 + 3 − 2 = 5 m²'],
    '5-3-triangle-base-volume':['M ½ × 8 × 5 = 20 cm²','A 20 × 7 = 140 cm³'],
    '5-3-trapezium-base-unknown':['M 540 ÷ 15 = 36 m²','M ½ × (8 + b) × 6 = 36','A b = 4 m'],
    '5-3-chocolate-conservation':['B (a) 2 × 3 × 5 = 30 cm³','M (b) V = 30 cm³','A 30 ÷ 10 = 3 cm'],
    '5-4-trapezium-prism-surface':['M B = 30 cm²','M P = 24 cm','A 2 × 30 + 24 × 15 = 420 cm²'],
    '5-4-inverse-surface':['M 2B = 60 cm²','M 270 − 60 = 210 cm²','M P = 210 ÷ 7 = 30 cm','A y = 13 cm'],
    '5-4-cutaway-paint':['M B = 510 cm²','M P = 130 cm','M 2B + 15P = 2970 cm²','A 2970 × 0.1 × 15 = $4455'],
    '6-1-sort-by-x':['M x 的指數為 0, 1, 2, 3 / Powers of x · 0, 1, 2, 3','A 1 − 5ax + 4a²x² − 7x³'],
    '6-1-negative-substitution':['B (a) 4','M (b) 5(−2)² + 2(−2) − 3','A 13'],
    '6-2-collect-like-terms':['B (a) 9x − 3x²','B (b) 3x² − 5x'],
    '6-2-subtract-all-terms':['M −4xy − 2x² + 7y²','A −x² − 7xy + 10y²'],
    '6-2-match-after-subtracting':['M 3 − a = −4','A a = 7','B b = −1'],
    '6-3-multiply-indices':['B (a) a⁸','B (b) 12y⁹'],
    '6-3-distribute-negative-term':['M (−3x)(4x) + (−3x)(−2)','A −12x² + 6x'],
    '6-3-expand-two-polynomials':['M 4x³ − x² + 2x','M 12x² − 3x + 6','A 4x³ + 11x² − x + 6'],
    '6-3-match-after-expanding':['M 7 − 2a = −1','A a = 4','B b = 21']
  };
  function scheme(item){
    const legacy=!item.rubric&&item.id.startsWith('notes-s1-')?steps[item.id.slice(9)]:null;
    const rubric=legacy?legacy.map(step=>{
      const [zh,en=zh]=step.slice(2).split(' / ');
      return {code:step[0]+'1',marks:1,text:[zh,en]};
    }):Array.isArray(item.rubric)?item.rubric:[];
    const total=rubric.reduce((n,r)=>n+(Number.isInteger(r?.marks)?r.marks:0),0);
    const max=Number.isInteger(item.marks)&&item.marks>0?item.marks:total;
    const valid=total===max&&rubric.every(r=>Number.isInteger(r?.marks)&&r.marks>0&&r.text);
    return {max,rows:valid?rubric:[]};
  }
  function awarded(scheme,attempt){
    if(attempt.manual!==undefined){
      if(!/^\d+$/.test(attempt.manual)||Number(attempt.manual)>scheme.max)return null;
      return Number(attempt.manual);
    }
    if(!scheme.rows.length)return null;
    return scheme.rows.reduce((n,r,i)=>n+(attempt.ticks?.includes(i)?r.marks:0),0);
  }
  // Binary results keep completed MC attempts out of the pending queue.
  // They count questions, never marks, when the paper gives no allocation.
  const isCountOnly=item=>item.sourceMarksUnknown===true||item.gradingUnit==='correct-item';
  function totals(items,progress){
    const result={earned:0,possible:0,marked:0,wrong:0,checked:0,correct:0};
    for(const item of items){
      const p=progress[item.id];
      if(p?.incorrect)result.wrong++;
      if(!Number.isInteger(p?.score))continue;
      if(isCountOnly(item)||isCountOnly(p)){
        result.checked++;
        if(p.result===true)result.correct++;
        continue;
      }
      result.marked++;
      result.earned+=p.score;
      result.possible+=p.max;
    }
    return result;
  }
  function correctCount({correct,checked},lang){
    if(!checked)return '';
    if(lang==='zh')return '未列配分 · '+checked+' 題中答對 '+correct+' 題';
    return (lang==='bi'?'未列配分 / ':'')+'Marks unspecified · '+correct+' of '+checked+' correct';
  }
  root.ReviewMarking={scheme,awarded,isCountOnly,totals,correctCount};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.ReviewMarking;
})(globalThis);
