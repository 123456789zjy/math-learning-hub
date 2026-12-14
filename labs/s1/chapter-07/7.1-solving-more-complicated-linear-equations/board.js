(function (root) {
  'use strict';
  const E = root.S1EquationBoard, N = root.SchoolNumbers, M = root.MathRenderer;
  const lab = root.S1Labs[7].sections[0].modules[0];
  const {number, termMarkup, sideMarkup, equation, evaluate} = E;
  const math = value => '<span class="math">' + value + '</span>';
  const abs = ([n,d]) => [n < 0n ? -n : n, d];
  const parens = x => x[0] < 0n ? '(' + number(x) + ')' : number(x);
  const plain = ([n,d]) => (n < 0n ? '−' : '') + String(abs([n,d])[0]) + (d === 1n ? '' : '/' + d);
  const valueAt = (s,path) => E.at(s.sides, path);
  const isFactor = path => path.split(':').length > 2 && path.endsWith(':0');
  const signed = (term,i,letter) => termMarkup(term,i,letter);
  const numeral = ([n,d]) => {
    let den = d;
    for (const p of [2n,5n]) while (den % p === 0n) den /= p;
    if (d === 1n || den !== 1n) return number([n,d]);
    let remainder = abs([n,d])[0] % d, digits = '';
    while (remainder && digits.length < 8) {
      digits += remainder * 10n / d;
      remainder = remainder * 10n % d;
    }
    return number([n,d]) + (remainder ? '' : ' = ' + (n < 0n ? '−' : '') + (abs([n,d])[0] / d) + '.' + digits);
  };
  function prompt(s,u) {
    if (s.history.length) {
      if (s.which === 0 && s.operation === 'combine' && s.history.length === 1)
        return u.t('一定要把未知項移到左邊嗎？','Must the unknowns go on the left?');
      return u.t('這一步改變了甚麼？解會改變嗎？','What changed in this step? Did the solution change?');
    }
    if (s.edited) return u.t('改了這個數，你會先做哪一步？','With this change, which step would you try first?');
    if ([1,7,8,12].includes(s.which)) return u.t('拆括號後，第二項的符號會怎樣變？','What sign will the second term have after expansion?');
    if ([4,9].includes(s.which)) return u.t('可以先拆哪一層？還有別的方法嗎？','Which bracket could we expand first? Is there another way?');
    if ([2,11].includes(s.which)) return u.t('同乘哪個數可一次消去所有分母？','Which multiplier clears all denominators at once?');
    if (s.which === 3) return u.t('兩邊同乘後，代入的值會不會改變？','If we scale both sides, will their values stay the same?');
    if (s.which === 10) return u.t('中間的減號管到哪裏？','How far does the middle minus sign reach?');
    if (s.sides.some(side => side.some((term,i) => side.slice(i+1).some(other =>
      !term.terms && !other.terms && term.variable === other.variable))))
      return u.t('哪兩項可以先合併？','Which two terms could we combine first?');
    return u.t('你想先移走哪一項？','Which term would you move first?');
  }
  function termBoard(s,u) {
    const keyButton = (path,html,css,description) => {
      const invalid = s.error && [s.errorInfo?.from,s.errorInfo?.to].includes(path);
      return '<button type="button" data-lab-action="picked" data-value="' + path + '" data-object="' + path +
        '" data-receiver="' + path + '" aria-pressed="' + (s.selected === path) + '" class="eq-piece ' + css +
        (invalid ? ' eq-invalid' : '') + '"' + (description ? ' aria-label="' + u.escape(description) +
        '" title="' + u.escape(description) + '"' : '') + '>' + html + '</button>';
    };
    function tile(term,i,path) {
      if (!term.terms) return keyButton(path,signed(term,i,s.letter),'eq-single');
      const [n,d] = term.coefficient, magnitude = abs(term.coefficient)[0];
      const sign = n < 0n ? '−' : i ? '+' : '';
      const depth = path.split(':').length - 2;
      const whole = keyButton(path,'<svg width="14" height="20" viewBox="0 0 14 20" aria-hidden="true">' +
        [4,10,16].map(y => [4,10].map(x => '<circle cx="'+x+'" cy="'+y+'" r="1.65" fill="currentColor"/>').join('')).join('') +
        '</svg>','eq-handle',u.t('拖動整組','Move whole group'));
      const factor = content => keyButton(path+':0',content,'eq-factor',u.t('括號外的係數','Outer coefficient') + ' ' + plain(term.coefficient));
      const square = term.terms.some(t=>t.terms);
      const inner = term.terms.map((part,j)=>tile(part,j,path+':i'+j)).join('');
      const brackets = '<span class="eq-delim">' + (square?'[':'(') + '</span>' + inner + '<span class="eq-delim">' + (square?']':')') + '</span>';
      const factorText = sign + (magnitude === 1n ? '' : magnitude);
      const withFactor = factorText ? factor(factorText) + brackets :
        factor(square?'[':'(') + inner + '<span class="eq-delim">' + (square?']':')') + '</span>';
      const content = d === 1n ? withFactor :
        '<span class="eq-sign">' + sign + '</span><span class="eq-fraction"><span class="eq-numerator">' + (magnitude===1n ? inner : '<span class="eq-sign">' + magnitude + '</span>' + brackets) +
        '</span>' + factor(String(d)) + '</span>';
      return '<span class="eq-group' + (depth ? ' eq-inner' : '') + '" data-receiver="' + path + '">' +
        whole + content + '</span>';
    }
    const tray = (terms,k) => '<div class="eq-tray" data-receiver="' + k + ':side">' +
      (terms.map((term,i)=>tile(term,i,k+':'+i)).join('') || '0') + '</div>';
    return '<div class="upper-equation math" data-equation-row>' + tray(s.sides[0],0) +
      '<span class="eq-equals">=</span>' + tray(s.sides[1],1) + '</div>';
  }
  function selection(s,u) {
    if (!s.selected) return '';
    const factor = isFactor(s.selected), path = factor ? s.selected.slice(0,-2) : s.selected;
    const term = valueAt(s,path);
    const how = factor ? u.button('send',['整組分配','Expand all'],path) +
      (term.terms.length>1 ? u.button('send',['先乘第一項','First term'],path+':i0') : '') :
      path.includes(':i') ? u.t('這項仍在括號內。','This term is still inside a group.') :
        (path[0]==='0' ? u.button('send',['移到右邊','Move right'],'1:side') : u.button('send',['移到左邊','Move left'],'0:side'));
    return '<div class="eq-line eq-selection">' + (factor ? u.t('因數','Factor') : '') + math(lab.dragPreview(s,s.selected)) + how +
      u.button('cancel',['取消','Cancel']) + '</div>';
  }
  function editPanel(s,u) {
    if (!u.visible('edit-inputs')) return '';
    const select = (path,name,value,min,max) => {
      const choices = Array.from({length:max-min+1},(_,i)=>i+min);
      if (!choices.includes(Number(value))) choices.push(Number(value));
      return u.select(path,name,value,choices.map(n=>[n,String(n).replace('-','−')])) +
        (s.error && s.editField === path ? '<span class="eq-inline-error" role="status">'+u.text(E.errors[s.error])+'</span>' : '');
    };
    function editor(term,path) {
      const [n,d] = term.coefficient;
      const limit = term.variable || term.terms ? 9 : 24;
      const den = !path.includes(':i') ? select('d:'+path,['分母','Denominator'],d,1,12) : '';
      return '<div class="eq-edit">' + math(signed(term,0,s.letter)) +
        select('n:'+path,term.terms || term.variable ? ['係數分子','Coefficient numerator'] : ['分子','Numerator'],n,-limit,limit) + den + '</div>' +
        (term.terms || []).map((t,i)=>editor(t,path+':i'+i)).join('');
    }
    return '<div class="eq-edits"><p>' + u.t('更改原式後會從新題開始。係數或常數改為 0 可移除該項。','Changing a given starts a new problem. Set a coefficient or constant to 0 to remove its term.') + '</p>' +
      s.original.map((side,j)=>'<section><b>' + (j ? u.t('右邊','Right') : u.t('左邊','Left')) + '</b>' +
        side.map((term,i)=>editor(term,j+':'+i)).join('')+'</section>').join('') + '</div>';
  }
  function unlike(s,u) {
    const info = s.errorInfo;
    const pair = [valueAt(s,info.from),valueAt(s,info.to)].sort((a,b)=>Number(b.variable)-Number(a.variable));
    const coeff = N.calc('+',pair[0].coefficient,pair[1].coefficient);
    const guess = [{variable:true,coefficient:coeff}];
    const comparison = [1,0].map(n=>{
      const val = N.frac(n), correct = evaluate(pair,val), wrong = evaluate(guess,val);
      return '<div class="eq-trial">' + M.variable(s.letter) + ' = ' + n + '　' + number(correct) +
        (N.same(correct,wrong) ? ' = ' : ' ≠ ') + number(wrong) + '</div>';
    }).join('');
    return '<div class="eq-line">' + math(sideMarkup(pair,s.letter) + '　?　' + sideMarkup(guess,s.letter)) +
      u.reveal('unlike',['比較代入 1 和 0','Compare at 1 and 0'],['收起比較','Hide comparison']) + '</div>' +
      (u.visible('unlike') ? '<div data-lab-result class="eq-line">' + math(comparison) +
        u.t('一次相同，能說明每次都相同嗎？','Can one match establish equality for every value?') + '</div>' : '');
  }
  function reason(s,u) {
    if (!s.detail || !u.visible('reason')) return '';
    const {term,target,result,operand,part,all} = s.detail;
    const prev = s.history.at(-1).sides;
    const mark = str => '<strong>' + str + '</strong>';
    let title, proof;
    if (s.operation === 'combine') {
      const [a,b] = [target,term].sort((t,k)=>prev[s.detail.side].indexOf(t)-prev[s.detail.side].indexOf(k));
      const combined = number(a.coefficient) + (b.coefficient[0] < 0n ? ' − ' : ' + ') + number(abs(b.coefficient));
      title = a.variable ? u.t('合併同類項，字母部分不變。','Combine the coefficients of like terms. Keep the variable.') :
        u.t('兩項都是常數。','Both terms are constants.');
      proof = sideMarkup([a,b],s.letter)+' = '+(a.variable ? '('+combined+')'+M.variable(s.letter)+' = ' : '') +
        mark(result.coefficient[0] ? signed(result,0,s.letter) : '0');
    } else if (s.operation === 'move') {
      const positive = result.coefficient[0] > 0n;
      title = positive ? u.t('移項時，兩邊同加這一項。','Add the same term to both sides.') :
        u.t('移項時，兩邊同減這一項。','Subtract the same term from both sides.');
      const moved = signed(result,1,s.letter);
      proof = prev.map((side,i) => side.map((t,j)=>{
        const str = signed(t,j,s.letter);
        return i===s.detail.side && j===s.detail.index ? '<s>'+str+'</s>' : str;
      }).join(' ') + (side.length?'':'0') + ' ' + mark(i===s.detail.side ? '<s>'+moved+'</s>' : moved)).join(' = ');
    } else if (s.operation === 'distribute') {
      title = part === null ? u.t('用分配律，括號外的因數乘每一項。','Multiply every term in this group by the outside factor.') :
        u.t('只拆一項，其餘部分仍受同一因數所乘。','Only one term is expanded. The remaining group keeps its factor.');
      const products = term.terms.map((t,i)=>part===null||part===i ?
        '<span class="eq-product">'+mark(parens(term.coefficient))+' × ('+signed(t,0,s.letter)+')</span>' : '').filter(Boolean);
      proof = products.join(' + ') + (part===null?'':' '+signed(result.at(-1),1,s.letter)) + '　→　' + sideMarkup(result,s.letter);
    } else {
      const op = s.operation === 'divide' ? '÷' : '×';
      title = s.operation === 'divide' ? u.t('兩邊每一項都除以同一個非零數。','Divide each term by the same nonzero number.') :
        (all ? u.t('兩邊每一項都乘了同一個數。','Each term has the same multiplier.') :
          u.t('同乘合法，仍有分母。','This step is valid. Some denominators remain.'));
      const multiplier = mark(' '+op+' '+parens(N.frac(operand)));
      proof = prev.map(side=>side.map(t=>'<span class="eq-product">('+signed(t,0,s.letter)+')'+multiplier+'</span>').join(' + ')||'0').join(' = ');
    }
    return '<div class="eq-evidence" data-lab-result data-equation-reason>' + title + math(proof) + '</div>';
  }
  function omission(s,u) {
    const mock = E.omitted(s);
    if (!mock) return '';
    const key = 'eq-omission';
    const left = u.reveal(key,['試漏乘整數','Miss the integers'],['收起試稿','Hide draft']);
    if (!u.visible(key)) return left;
    const multiple = E.lcm(s.sides);
    function row(skip) {
      return s.sides.map(side=>side.map((t,i)=>{
        const missed = t.coefficient[1]===1n;
        const product = skip && missed ? t : E.multiply(t,N.frac(multiple));
        const rendered = signed(product,i,s.letter);
        return missed ? '<strong>'+rendered+'</strong>' : rendered;
      }).join(' ')||'0').join(' = ');
    }
    return left + '<div class="eq-evidence eq-draft" data-lab-result><b>' +
      u.t('試稿，不計入步驟','Draft only') + '　× ' + multiple + '</b><div>' +
      u.t('只乘分數項','Fraction terms only') + math(row(true)) + '</div><div>' +
      u.t('每一項都乘','Every term') + math(row(false)) + '</div></div>';
  }
  function check(s,u,solution) {
    let result;
    if (solution) {
      const value = E.powerSolution(s.original);
      result = {value,original:s.original.map(side=>evaluate(side,value)),current:s.sides.map(side=>evaluate(side,value))};
    } else if (s.trial) result = E.check(s,s.trial);
    if (!result) return s.trial ? '<span role="status" class="bad">'+u.t('請輸入數值，分母不可為零。','Enter a number with nonzero denominator.')+'</span>' : '';
    const row = (title,terms,values) => {
      const eq = N.same(...values) ? ' = ' : ' ≠ ';
      return '<div class="eq-check-row"><b>'+title+'</b>' +
        math(terms.map(side=>E.substitution(side,result.value)).join(eq)) + math(number(values[0])+eq+number(values[1])) + '</div>';
    };
    return '<div class="eq-checks" data-lab-result>' + (solution ? math(M.variable(s.letter)+' = '+numeral(result.value)+'　⇒') : '') +
      '<div>' + row(u.t('原式','Original'),s.original,result.original) +
      (s.history.length ? row(u.t('現在','Current'),s.sides,result.current) : '') + '</div></div>';
  }
  function render(s,u) {
    const scale = s.sides.flat().some(t=>t.coefficient[1]!==1n);
    const progress = s.history.length;
    const focus = u.visible('equation-solution');
    const tip = scale && s.sides.flat().some(t=>t.terms && t.coefficient[1]!==1n) ?
      u.t('點分母查看整個因數。拖動六點手柄可移動整組。','Tap a denominator to see the full factor. Drag the dotted handle to move a group.') :
      s.sides.flat().some(t=>t.terms) ?
        u.t('拖因數到括號內的一項，或拖到六點手柄分配給整組。','Drag a factor onto one term, or onto the dotted handle for the whole group.') :
        u.t('拖動有號項，或先選一項再點目標。','Drag a signed term, or select it and tap its destination.');
    const question = u.select('form',['方程','Equation'],s.which,E.notation.map((option,i)=>[i,option]));
    const tools = '<div class="eq-line eq-actions"><label class="eq-input">' + u.t('兩邊','Both sides') +
      '<input type="text" data-lab-draft data-lab-control="multiplier" aria-label="'+u.t('倍數或除數','Multiplier or divisor')+
      '" maxlength="6" placeholder="□" value="'+u.escape(s.multiplier)+'"></label>' +
      u.button('multiply',['同乘','Multiply']) + u.button('divide',['同除','Divide']) +
      (scale ? u.button('clear',['清分母','Clear denominators']) : '') +
      '<span class="eq-spacer"></span>' + (progress ? u.reveal('reason',['看理由','Why?'],['收起理由','Hide why']) : '') +
      u.reveal('trial',['試代入','Try a value'],['收起試算','Hide trial']) +
      u.reveal('equation-solution',['驗證解','Verify solution'],['隱藏解','Hide solution']) + '</div>';
    return '<div class="eq71" data-classroom-activity="eq71-'+s.which+'">'+
      '<div class="eq-line eq-top">'+question+u.button('fresh',['換一題','New equation'])+
      u.reveal('edit-inputs',['改原式','Edit givens'],['收起編輯','Close editor'])+'</div>' +
      editPanel(s,u) +
      '<div class="eq-board"><h2>'+prompt(s,u)+'</h2>' + termBoard(s,u) +
      (s.selected ? selection(s,u) : '<p class="eq-tip">' + tip + '</p>') +
      '</div>' + (s.error && !(s.editField && u.visible('edit-inputs')) ? '<div data-lab-invalid-drop class="eq-error" role="status">'+u.text(E.errors[s.error])+
        (s.error==='unlike' ? unlike(s,u) : '') + '</div>' : '') + tools +
      reason(s,u) + (u.visible('trial') ? '<div class="eq-line eq-try"><label class="eq-input">'+ math(M.variable(s.letter)+' =') +
      '<input type="text" maxlength="18" data-lab-draft data-lab-control="trial" placeholder="−2, 1/2" value="'+u.escape(s.trial)+'"></label>'+check(s,u,false)+'</div>' : '') +
      (focus ? check(s,u,true) : '') + '<div class="eq-line eq-bottom">' +
      (scale ? omission(s,u) : '') +
      (progress ? u.reveal('ledger',[progress+' 步','Steps · '+progress],['收起步驟','Hide steps']) : '') + '</div>' +
      (progress && u.visible('ledger') ? '<ol class="eq-ledger" start="0">' +
        [...s.history,{sides:s.sides}].map(step=>'<li>'+math(equation(step.sides,s.letter))+'</li>').join('') + '</ol>' : '') +
      '</div>';
  }
  root.S1EquationView = {render};
  const reduce = lab.act;
  Object.assign(lab, {
    resultKeys:['equation-solution','trial','reason','unlike','eq-omission'],
    problemChanged:(prev,s)=>prev.original!==s.original || (prev.which!==s.which),
    keepEditor:key=>/^[nd]:/.test(key),
    reset:s=>({...E.reset(s),edited:s.edited}),
    handleInvalidDrop:true,
    recordChange:(prev,s)=>s.original === prev.original && prev.sides !== s.sides,
    presentationActions:['trial','multiplier','cancel'],
    cancelSelection:s=>s.selected || s.error ? reduce(s,'cancel') : s,
    restore:(saved,s)=>({...saved,selected:'',error:null,errorInfo:null,trial:s.trial,multiplier:s.multiplier}),
    dragPreview(s,key) {
      if (isFactor(key)) return number(valueAt(s,key.slice(0,-2)).coefficient);
      return signed(valueAt(s,key),Number(key.split(':').at(-1).replace('i','')),s.letter);
    },
    act(s,key,value) {
      if (/^[nd]:/.test(key)) {
        const path = key.slice(2), [n,d] = E.at(s.original,path).coefficient;
        const updated = reduce(s,'edit',path+'|'+(key[0]==='n' ? value : n)+'|'+(key[0]==='d' ? value : d));
        return updated.original === s.original ? {...updated,editField:key} : {...updated,edited:true};
      }
      return reduce(s.editField ? {...s,editField:null} : s,key,value);
    }
  });
})(globalThis);
