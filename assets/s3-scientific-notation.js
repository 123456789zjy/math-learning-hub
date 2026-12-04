(function (root) {
  'use strict';
  const D = root.SchoolDecimal || require('./shared/school-decimal');
  const M = root.MathRenderer || require('./shared/math-renderer');
  const G = root.S1Planar || require('./s1-planar-geometry');
  const magnitude = n => (n < 0n ? -n : n).toString().length - 1;
  const signed = text => String(text).replace(/^-/, '−');
  const power = exp => M.power('10', signed(exp));
  const notation = (coefficient, exp) => signed(coefficient) + ' × ' + power(exp);
  const bounded = (n, min, max) => Math.max(min, Math.min(max, n));
  const tidy = str => str.includes('.') ? str.replace(/0+$/, '').replace(/\.$/, '') : str;

  function scientific(value, figures) {
    if (!value || value.coefficient === 0n) return null;
    let coefficient = value.coefficient;
    let exponent = value.exponent;
    if (figures !== undefined) {
      const place = magnitude(coefficient) + exponent - figures + 1;
      coefficient = D.quantize(value, place);
      exponent = place;
    }
    const order = magnitude(coefficient) + exponent;
    const text = D.format(coefficient, exponent-order, figures === undefined ? Math.max(0, order-exponent) : figures-1);
    return {coefficient:figures === undefined ? tidy(text) : text, exponent:order};
  }

  const presets = ['0.0000726','-0.0000726','999.6','125000','1','9.999','10','0.1','0'];
  function start(raw = presets[0]) {
    const value = D.decimal(raw);
    return {raw, draftRaw:raw, point:value.whole.length+1, exponent:0, mode:'linked', error:false};
  }
  function strip(s) {
    const value = D.decimal(s.raw);
    // A spare zero at both ends lets pupils move across the original number's boundaries.
    const digits = '0' + value.digits + '0';
    const initial = value.whole.length+1;
    const coefficient = tidy(D.format(value.coefficient, value.exponent+s.point-initial));
    return {digits,initial,coefficient};
  }
  function putPoint(s,pos) {
    const point = bounded(Math.round(pos), 1, strip(s).digits.length);
    if (point === s.point) return s;
    return {...s,point,exponent:s.mode==='linked' ? strip(s).initial-point : s.exponent};
  }
  const xAt = (i,n) => 26 + 394*i/n;
  function digitBoard(s,u) {
    const {digits} = strip(s), x = xAt(s.point,digits.length), step = 394/digits.length;
    const cells = Array.from(digits,(digit,i) => {
      const at = xAt(i+.5,digits.length);
      const spare = i===0 && s.point>1 || i===digits.length-1 && s.point<digits.length;
      if(spare) return '<path d="M'+(at-5)+' 69h10" stroke="#bfccd5" stroke-width="1.5"/>';
      return '<text x="'+at+'" y="62" text-anchor="middle" style="font: 34px var(--font-math);fill:var(--lab-ink)">'+digit+'</text>';
    }).join('');
    const sign = s.raw.startsWith('-') ? '<text x="6" y="62" style="font:24px var(--font-math)">−</text>' : '';
    return u.svg(sign+'<path d="M26 76H420" stroke="var(--lab-line)" stroke-width="2"/>'+cells+
      '<g tabindex="0" role="slider" data-lab-point="point" data-step="'+step+'" data-x="'+x+'" data-y="75" aria-valuemin="1" aria-valuemax="'+digits.length+
      '" aria-valuenow="'+s.point+'" aria-label="'+u.escape(u.t('小數點位置','Decimal point position'))+'" style="cursor:ew-resize;touch-action:none">'+
      '<rect x="'+(x-18)+'" y="32" width="36" height="73" fill="transparent"/><circle cx="'+x+'" cy="64" r="4.3" fill="var(--lab-accent)"/>'+
      '<path d="M'+x+' 76l-8 12h16z" fill="var(--lab-accent)"/></g>',
      ['拖動小數點，觀察系數和十的冪','Move the decimal point and observe the coefficient and power of ten'],450,110,'group');
  }
  const lab = {
    title:['移動小數點','Move the decimal point'],fragment:'decimal-shift',initial:start,
    resetPresentationOn:['preset','raw'],
    move(s,key,point) { return key==='point' ? putPoint(s,(point[0]-26)*strip(s).digits.length/394) : s; },
    act(s,key,v) {
      if(key==='step') return putPoint(s,s.point+Number(v));
      if(key==='preset'||key==='raw'){
        const val = D.decimal(String(v).trim());
        if(!val || val.digits.length > 12) return {...s,draftRaw:String(v),error:true};
        const raw = val.raw.replace(/^\+/,'').replace(/^(-?)0+(?=\d)/,'$1');
        return {...start(raw),draftRaw:String(v)};
      }
      if(key==='mode' && ['linked','free'].includes(v)) return {...s,mode:v,exponent:v==='linked'?strip(s).initial-s.point:s.exponent};
      if(key==='exponent'&&s.mode==='free'&&Number.isInteger(+v)&&Math.abs(v)<=14) return {...s,exponent:+v};
      return s;
    },
    render(s,u) {
      const {coefficient,initial} = strip(s), original = D.decimal(s.raw);
      const value = {...original,exponent:original.exponent+s.point-initial};
      const trial = {coefficient:value.coefficient, exponent:value.exponent+s.exponent};
      const current = D.format(trial.coefficient,trial.exponent), target = D.decimal(s.raw);
      const point = scientific(target), round = scientific(target,3);
      const order = value.coefficient===0n ? null : magnitude(value.coefficient)+value.exponent;
      const proposed = u.math(notation(coefficient,s.exponent)+' m');
      const controls = u.select('preset',['測量例子','Sample measurement'],presets.includes(s.raw)?s.raw:'custom',
        [...presets.map(p=>[p,signed(p)+' m']),...(!presets.includes(s.raw)?[['custom',signed(s.raw)+' m']]:[])])+
        '<label>'+u.t('輸入測量值（m）','Enter a measurement (m)')+'<input type="text" data-lab-control="raw" data-lab-draft maxlength="15" value="'+u.escape(s.draftRaw)+'"></label>'+
        (s.error?'<p role="status">'+u.t('請輸入最多十二個數位的十進小數或整數。','Enter a decimal or whole number of up to twelve digits.')+'</p>':'')+
        u.select('mode',['移動小數點時','When the point moves'],s.mode,[['linked',['保持原值','Preserve value']],['free',['自行調整指數','Test my exponent']]])+
        (s.mode==='free'?u.range('exponent',['十的指數','Exponent of ten'],s.exponent,-14,14):'');
      const equation = G.workspace('<p>'+u.t('原來的測量值','Original measurement')+'</p>'+u.math(signed(s.raw)+' m')+digitBoard(s,u)+
        G.actions(u.button('step',['向左一位','One place left'],-1)+u.button('step',['向右一位','One place right'],1))+proposed,controls);
      let results='';
      if(u.visible('value')){
        const equal = trial.coefficient===0n ? target.coefficient===0n :
          scientific(trial).coefficient===point?.coefficient && scientific(trial).exponent===point?.exponent;
        results+='<div data-lab-result data-science="value">'+u.math(notation(coefficient,s.exponent)+' m = '+signed(tidy(current))+' m')+
          '<p>'+ (equal?u.t('數值與原量相同。','The value agrees with the measurement.'):u.t('數值已改變。試調整十的指數來還原原量。','The value changed. Adjust the exponent to recover the measurement.'))+'</p></div>';
      }
      if(u.visible('standard')){
        results+='<div data-lab-result data-science="standard">'+(point?'<p>'+
          (order===0?u.t('目前系數的絕對值在 1 至 10 之間（不包括 10）。','The current coefficient has magnitude at least 1 and less than 10.'):
          u.t('目前系數的絕對值超出標準範圍。','The current coefficient is outside the normalised range.'))+
          '</p><p>'+u.t('原量的科學記數法','Original measurement in scientific notation')+'</p>'+u.math(notation(point.coefficient,point.exponent)+' m'):
          '<p>'+u.t('零沒有絕對值介乎 1（包括）和 10（不包括）的標準系數。','Zero has no normalised coefficient of magnitude at least 1 and less than 10.')+'</p>')+'</div>';
      }
      if(u.visible('round')&&round){
        const digits = target.digits.slice(target.first);
        results+='<div data-lab-result data-science="round"><p>'+u.t('保留三位有效數字。','Round the original measurement to three significant figures.')+
          (digits.length>3?' '+u.t('第四個有效數位是 '+digits[3]+'。','The fourth significant digit is '+digits[3]+'.'):'')+'</p>'+
          u.math(notation(round.coefficient,round.exponent)+' m')+'</div>';
      }
      return equation+G.actions(u.reveal('value',['核對數值','Check value'],['收起數值','Hide value'])+
        u.reveal('standard',['檢查標準形式','Check normalisation'],['收起標準形式','Hide normalisation'])+
        (round?u.reveal('round',['取三位有效數字','Round to 3 s.f.'],['收起近似值','Hide rounded value']):''))+results;
    }
  };

  function inspectAnswer(raw, value, figures) {
    const parts = Array.isArray(raw) ? raw : String(raw).match(/^\s*([+−-]?[\d.]+)\s*(?:[eE]|[×*]\s*10\s*\^?)\s*([+−-]?\d+)\s*$/)?.slice(1);
    const decimal = parts && D.decimal(parts[0]);
    const expText = parts ? String(parts[1]).trim().normalize('NFKC').replace('−','-') : '';
    if (!decimal || !/^[-+]?\d{1,2}$/.test(expText)) return 'format';
    const exponent = Number(expText), expected = scientific(value,figures);
    if (!expected || !decimal.coefficient) return 'value';
    const proposed = scientific({coefficient:decimal.coefficient,exponent:decimal.exponent+exponent});
    const coefficient = D.decimal(expected.coefficient);
    const correct = scientific({coefficient:coefficient.coefficient,exponent:coefficient.exponent+expected.exponent});
    if (proposed.coefficient!==correct.coefficient || proposed.exponent!==correct.exponent) return 'value';
    if (exponent!==expected.exponent) return 'normalise';
    if (figures!==undefined && decimal.digits.length-decimal.first!==figures) return 'precision';
    return 'correct';
  }
  const feedback = {
    format:['分別輸入十進小數係數和整數指數。','Enter a decimal coefficient and an integer exponent.'],
    value:['將答案展開成十進小數，核對符號、位值及題目要求的近似程度。','Expand your answer and check its sign, place value and requested rounding.'],
    normalise:['數值相等。移動小數點，令係數的絕對值由 1（包括）至 10（不包括），並調整指數。','The value matches. Move the point and compensate in the exponent until the magnitude of the coefficient is at least 1 and less than 10.'],
    precision:['數值及指數正確。請用末位的零表示要求的有效數字位數。','Your value and exponent agree. Show the requested precision in the written coefficient, including trailing zeros.']
  };
  const families = [['normal','decimal'],['round','carry'],['length','sum']];
  function question(rng,level,family) {
    const int=(a,b)=>G.integer(rng,a,b),pick=list=>list[int(0,list.length-1)];
    const kind=family||pick(families[level]);
    const sign=pick([-1,1]), amount=sign*int(112,989);
    let value={coefficient:BigInt(amount),exponent:pick([-8,-6,-5,1,2,4])};
    let figures, formula, prompt, method;
    if(kind==='decimal'){
      const normal=scientific(value), ordinary=tidy(D.format(value.coefficient,value.exponent));
      return {prompt:['把這個數寫成普通十進小數或整數。','Write the number as an ordinary decimal or integer.'],
        figure:u=>u.math(notation(normal.coefficient,normal.exponent)),answer:ordinary,
        grade:raw=>{
          const entry=D.decimal(raw);
          if(!entry)return false;
          const check=scientific(entry);
          return check?.coefficient===normal.coefficient && check.exponent===normal.exponent;
        },
        hint:['先根據指數符號決定小數點的移動方向。','First use the sign of the exponent to decide the direction of the decimal shift.'],
        solution:['將小數點向'+(normal.exponent<0?'左':'右')+'移 '+Math.abs(normal.exponent)+' 位，得 '+signed(ordinary)+'。','Move the point '+Math.abs(normal.exponent)+' places '+(normal.exponent<0?'left':'right')+' to obtain '+signed(ordinary)+'.']};
    }
    if(kind==='length'){
      figures=3;
      const pitch=int(2,8)*3, count=int(115,980)*100, length=pitch*count, exp=pick([-5,-4]);
      const km = tidy(D.format(BigInt(length),exp-3));
      const spacing=scientific({coefficient:BigInt(pitch),exponent:exp});
      value={coefficient:BigInt(count),exponent:0};
      prompt=['一卷電線長 '+km+' km。每段標距如下。整卷共有多少段？用科學記數法表示，取三位有效數字。',
        'A spool contains '+km+' km of wire. The length of one interval is shown below. Give the number of intervals in scientific notation to three significant figures.'];
      formula=notation(spacing.coefficient,spacing.exponent)+' m';
      method=['先把全長換成 '+tidy(D.format(BigInt(length),exp))+' m，再除以一段的長度。','Convert the total length to '+tidy(D.format(BigInt(length),exp))+' m, then divide by the length of one interval.'];
    }else if(kind==='sum'){
      const a=int(21,80), b=int(11,79), exp=int(1,4);
      value={coefficient:BigInt(10*a+b),exponent:exp-2};
      formula=notation(D.format(BigInt(a),-1),exp)+' + '+notation(D.format(BigInt(b),-1),exp-1);
      prompt=['把兩數之和寫成科學記數法。','Write the sum in scientific notation.'];
      method=['先把兩項改寫為同一次方的 10，再把系數相加。','Rewrite both quantities using the same power of ten before adding their coefficients.'];
    }else if(kind==='round'||kind==='carry'){
      figures=3;
      value={coefficient:BigInt(sign*(kind==='carry'?int(9995,9999):int(1151,8939))),exponent:int(-6,2)};
      formula=signed(tidy(D.format(value.coefficient,value.exponent)));
      prompt=['用科學記數法表示，準確至三位有效數字。','Write in scientific notation, correct to three significant figures.'];
      method=['先決定第三位有效數字，看下一位是否達 5；進位後再核對係數範圍。','Identify the third significant digit and inspect the next digit. Check the coefficient range after carrying.'];
    }else{
      formula=signed(tidy(D.format(value.coefficient,value.exponent)));
      prompt=['把這個數寫成科學記數法。','Write the number in scientific notation.'];
      method=['移動小數點至首個非零數字之後，同時補償十的指數。','Move the decimal point after the first nonzero digit and compensate with the exponent.'];
    }
    const result=scientific(value,figures);
    return {prompt,figure:u=>u.math(formula),value,figures,kind,
      fields:[['係數','Coefficient'],['十的指數','Exponent of ten']],answer:[result.coefficient,String(result.exponent)],
      grade:raw=>inspectAnswer(raw,value,figures)==='correct',
      diagnose:raw=>feedback[inspectAnswer(raw,value,figures)] || method,hint:method,
      solution:[method[0]+' 係數為 '+signed(result.coefficient)+'，指數為 '+signed(result.exponent)+'。',
        method[1]+' The coefficient is '+signed(result.coefficient)+' and the exponent is '+signed(result.exponent)+'.']};
  }
  const visits=[0,0,0];
  const section={number:3,path:'2.3-scientific-notation',title:['科學記數法及其應用','Scientific Notation and Its Applications'],
    modules:[lab],generate:question,practice:(rng,level)=>question(rng,level,families[level][visits[level]++%families[level].length])};
  root.S3IndexSections ||= {};
  root.S3IndexSections[3]=section;
  if(typeof module!=='undefined'&&module.exports)module.exports={scientific,inspectAnswer,lab,section,question};
})(globalThis);
