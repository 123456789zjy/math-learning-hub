/* S3 2.4–2.5: moving place digits, constructing divisions and reassembling their bits. */
(function (root) {
  'use strict';
  const P = root.S1Planar, M = root.MathRenderer;
  const actions = (...items) => P.actions(items.join(''));
  const caption = (u, zh, en) => '<p class="lab-caption">' + M.escape(u.t(zh, en)) + '</p>';
  const output = (key, html) => '<div data-lab-result data-evidence="' + key + '">' + html + '</div>';
  const numeral = (s, base) => M.escape(s) + '<sub>' + base + '</sub>';
  const exponent = (base, power) => M.power(base, String(power).replace('-', '−'));
  const integer = raw => typeof raw !== 'boolean' && /^\d+$/.test(String(raw ?? '').trim()) ? Number(raw) : NaN;
  const gcd = (a,b) => b ? gcd(b, a % b) : a;
  const ratio = (n,d) => { const g = gcd(n,d); return {n:n/g,d:d/g}; };
  const ratioHTML = ({n,d}) => d === 1 ? String(n) : M.fraction(n,d);
  const ratioText = ({n,d}) => d === 1 ? String(n) : n + '/' + d;
  const weight = (b,e) => e < 0 ? {n:1,d:b ** -e} : {n:b ** e,d:1};
  const value = (digits, base, fractional) => ratio(digits.reduce((n,d) => n*base+d,0),base ** fractional);
  const placeName = (u, index) => u.t('由左數第 ' + (index+1) + ' 格','Column ' + (index+1) + ' from the left');
  const textInput = (u,key,labels,val) => '<label>' + M.escape(u.t(...labels)) +
    ' <input type="text" inputmode="numeric" size="5" maxlength="16" data-lab-control="' + key + '"' + (key === 'q' || key === 'r' ? ' data-lab-draft' : '') + ' value="' + M.escape(val) + '"></label>';
  function chip(key,id,body,pressed,attrs='',name='') {
    return '<button type="button" class="term-card math" data-lab-action="' + key + '" data-value="' + id +
      '" aria-pressed="' + !!pressed + '"' + (name?' aria-label="'+M.escape(name)+'"':'') + ' ' + attrs + '>' + body + '</button>';
  }
  function notice(u, text) { return text ? '<p role="status">' + M.escape(u.t(...text)) + '</p>' : ''; }
  const tightRow = 'display:flex;align-items:center;gap:.18rem;flex-wrap:nowrap;min-width:max-content';
  const scroll = html => '<div style="overflow-x:auto;max-width:100%;padding:.3rem .15rem">' + html + '</div>';
  const placeInitial = () => ({base:2,digits:[1,0,1,0,1],selected:null,moving:false,note:''});
  const joined = digits => digits.slice(0,3).join('')+'.'+digits.slice(3).join('');
  function moveDigit(s,from,to) {
    if (![from,to].every(n=>Number.isInteger(n)&&n>=0&&n<5)) return {...s,note:'edge',moving:false};
    if (Math.abs(to-from)!==1) return {...s,note:'adjacent',moving:false};
    const digits=s.digits.slice();
    [digits[from],digits[to]]=[digits[to],digits[from]];
    return {...s,digits,selected:to,moving:false,note: s.digits[to] ? 'swapped':'moved'};
  }
  function placeAct(s,key,raw) {
    if (key==='drop') {
      const m=/^digit-(\d)\|column-(\d)$/.exec(String(raw));
      return m ? moveDigit(s,+m[1],+m[2]) : s;
    }
    if (key==='select') {
      const i=integer(raw);
      if (i>=0 && i<5) return s.moving ? moveDigit(s,s.selected,i) : {...s,selected:i,note:''};
    }
    if (key==='pick' && s.selected!==null) return {...s,moving:!s.moving,note:''};
    if (key==='shift' && s.selected!==null && [-1,1].includes(Number(raw))) return moveDigit(s,s.selected,s.selected+Number(raw));
    if (key==='digit') {
      if (s.selected===null) return {...s,note:'choose'};
      const digit=integer(raw);
      if (!Number.isInteger(digit)||digit>=s.base||digit>9) return {...s,note:'illegal'};
      const digits=s.digits.slice();digits[s.selected]=digit;
      return {...s,digits,moving:false,note:''};
    }
    if (key==='base' && [2,10].includes(Number(raw))) {
      const base=Number(raw);
      return s.digits.some(d=>d>=base) ? {...s,note:'incompatible'} : {...s,base,moving:false,note:''};
    }
    if (key==='example') return {...placeInitial(),base:10,digits:[3,7,0,0,4],selected:1};
    return s;
  }
  const placeNotes={
    edge:['已到數位板的邊界，數字仍在原位。','The board ends here. The digit stays in place.'],
    adjacent:['請移至相鄰的一格。','Choose a neighbouring column.'],
    choose:['先選擇要改的數位。','Select a column to edit.'],
    incompatible:['數字串含有大於 1 的數字。先改成 0 或 1，才能以二進制解讀。','This string contains a digit above 1. Replace it with 0 or 1 before interpreting it as binary.'],
    moved:['數字已移位，空出的位置保留 0。','The digits moved between adjacent places. The empty position retains 0.'],
    swapped:['目的格已有非零數字，兩格的數字已交換。','The destination was occupied. The two digits swapped.']
  };
  function placeRender(s,u) {
    const {digits,base,selected}=s, weights=u.visible('weights'), contribution=u.visible('contribution');
    const slots=digits.map((d,i)=>{
      const e=2-i;
      const cell=chip('select',i,String(d),i===selected,'data-object="digit-'+i+'" data-receiver="column-'+i+'"',placeName(u,i)+' · '+d);
      return (i===3?'<b aria-hidden="true" style="font-size:1.5rem">.</b>':'')+
        '<div style="text-align:center">'+cell+(weights?'<div data-lab-result class="math">'+exponent(base,e)+'</div>':'')+'</div>';
    }).join('');
    let board=caption(u,'哪一個 1 表示四分之一？把它移近小數點一格，它的值會怎樣改變？',
      'Which 1 is worth one quarter? What happens to its value one place nearer the point?');
    if (base===10) board=caption(u,'選取一個數字，比較它的位值與該數字所代表的數值。','Select a digit and compare its place weight with its contribution.');
    board+=scroll('<div style="'+tightRow+'">'+slots+'<sub>'+base+'</sub></div>');
    if (weights) board+=output('weights',caption(u,'各格下方為位值。個位是零次方，小數點右方第一格是負一次方。','The weights appear below the digits. The units place has exponent zero and the first fractional place has exponent −1.'));
    if (contribution) {
      if (selected!==null) {
        const w=weight(base,2-selected), part=ratio(digits[selected]*w.n,w.d);
        board+=output('contribution',caption(u,'所選數位：數字 × 位值 = 此項數值。','Selected place: digit × place weight = contribution.')+
          u.math(digits[selected]+' × '+ratioHTML(w)+' = '+ratioHTML(part)));
      } else board+=output('contribution',caption(u,'選一格以查看該位的數值。','Select a column to inspect its contribution.'));
      board+=output('expansion',u.math(digits.map((d,i)=>d+' × '+exponent(base,2-i)).join(' + ')));
    }
    if (u.visible('total')) {
      const total=value(digits,base,2);
      board+=output('total',u.math(numeral(joined(digits),base)+' = '+numeral(total.n/total.d,10)+(total.d!==1?' = '+ratioHTML(total):'')));
    }
    let controls=u.select('base',['解讀相同數字串的底','Interpret the same digits in base'],base,[[2,['二進制','Binary']],[10,['十進制','Denary']]])+
      caption(u,'拖動數字至鄰格，或選取數位後用移位按鈕。','Drag a digit to a neighbouring slot, or select a column and use the move buttons.');
    if (selected!==null) controls+=actions(u.button('shift',['向左移一格','Move one place left'],-1),u.button('shift',['向右移一格','Move one place right'],1),
      u.button('pick',s.moving?['取消選取目的地','Cancel destination']:['點選目的格','Choose destination'],undefined,s.moving))+
      textInput(u,'digit',['輸入新數字','Enter a replacement digit'],digits[selected])+
      actions(...Array.from({length:base},(_,d)=>chip('digit',d,String(d),false,'',u.t('換成 '+d,'Replace with '+d))));
    const message=s.note==='illegal'?['此進制的合法數字為 0 至 '+(base-1)+'。原數字仍在該位。','Allowed digits in this base are 0 through '+(base-1)+'. The previous digit stays in place.']:placeNotes[s.note];
    controls+=notice(u,message)+actions(u.reveal('weights',['顯示位值','Show place weights'],['隱藏位值','Hide place weights']),
      u.reveal('contribution',['顯示各項數值','Show contributions'],['隱藏各項數值','Hide contributions']),
      u.reveal('total',['顯示十進制總值','Show denary total'],['隱藏總值','Hide total']))+
      u.button('example',['載入十進制例子 370.04','Load denary example 370.04']);
    return P.workspace(board,controls);
  }
  const placeModule={title:['數位與小數點','Digits and the radix point'],initial:placeInitial,act:placeAct,render:placeRender,
    canDrop:(s,from,to)=>/^digit-\d$/.test(from)&&/^column-\d$/.test(to)};

  const countSlots=n=>Math.max(1,n.toString(2).length);
  const divInitial=(n=26)=>({n,rows:[],q:'',r:'',slots:Array(countSlots(n)).fill(null),selected:null,note:''});
  const dividend=s=>s.rows.length?s.rows.at(-1).q:s.n;
  function cards(s) {
    const bits=s.rows.map(({r},i)=>({id:'r'+i,bit:r,power:i}));
    if (dividend(s)<2) bits.push({id:'end',bit:dividend(s),power:s.rows.length});
    return bits;
  }
  function witness(s) {
    if (!/^\d+$/.test(s.q)||!/^\d+$/.test(s.r)) return {reason:'trial'};
    const q=Number(s.q),r=Number(s.r),sum=2*q+r;
    if (![q,r,sum].every(Number.isSafeInteger)) return {reason:'trial'};
    return {q,r,sum,reason:r>1?'remainder':sum!==dividend(s)?'equality':''};
  }
  function putCard(s,id,index) {
    if (!cards(s).some(c=>c.id===id)||!Number.isInteger(index)||index<0||index>=s.slots.length) return s;
    const slots=s.slots.slice(), from=slots.indexOf(id);
    if (from===index) return {...s,selected:null,note:''};
    if (from>=0) slots[from]=slots[index];
    slots[index]=id;
    return {...s,slots,selected:null,note:''};
  }
  function divAct(s,key,raw) {
    if (key==='number') {
      const n=integer(raw);
      return Number.isInteger(n)&&n>=0&&n<=127 ? (n===s.n?s:divInitial(n)) : {...s,note:'number'};
    }
    if (key==='q'||key==='r') {const value=String(raw);return s[key]===value?s:{...s,[key]:value,note:''};}
    if (key==='row') {
      if (dividend(s)<2) return s;
      const trial=witness(s);
      if (trial.reason) return {...s,note:trial.reason};
      return {...s,rows:[...s.rows,{n:dividend(s),q:trial.q,r:trial.r}],q:'',r:'',note:''};
    }
    if (key==='rework') {
      const i=integer(raw), row=s.rows[i];if (!row) return s;
      const changed={...s,rows:s.rows.slice(0,i),q:String(row.q),r:String(row.r),selected:null,note:'reworking'};
      const kept=new Set(cards(changed).map(c=>c.id));
      return {...changed,slots:s.slots.map(id=>kept.has(id)?id:null)};
    }
    if (key==='card') return cards(s).some(c=>c.id===raw) ? {...s,selected:s.selected===raw?null:raw,note:''}:s;
    if (key==='slot') {
      const i=integer(raw);
      if (s.selected) return putCard(s,s.selected,i);
      return s.slots[i] ? {...s,selected:s.slots[i],note:''} : {...s,note:'card'};
    }
    if (key==='drop') {
      const m=/^(r\d+|end)\|slot-(\d+)$/.exec(String(raw));
      return m?putCard(s,m[1],+m[2]):s;
    }
    return s;
  }
  function reconstruct(s) {
    const available=new Map(cards(s).map(c=>[c.id,c.bit]));
    return s.slots.reduce((n,id,i)=>n+(available.get(id)||0)*2**(s.slots.length-i-1),0);
  }
  const divisionNotes={
    number:['請輸入 0 至 127 的非負整數，原有試算保持不變。','Enter a whole number from 0 to 127. Your current trial is preserved.'],
    trial:['商及餘數都須是非負整數。','Enter a nonnegative integer for both the quotient and remainder.'],
    remainder:['除以 2 的餘數只能是 0 或 1，即使算式相等也要符合此條件。','Division by 2 allows only remainder 0 or 1, even if the equality holds.'],
    equality:['餘數合法，但兩倍商加餘數與被除數不同。','The remainder is legal, but twice the quotient plus the remainder differs from the dividend.'],
    card:['先選一張已產生的數字卡，再點選位置。','Select an available card, then choose its position.'],
    reworking:['此行及以後的商、餘數卡已撤回，可重新輸入。','This row and its dependent cards have been withdrawn. You can revise it.']
  };
  function divRender(s,u) {
    const available=cards(s), n=dividend(s), complete=n<2, showPowers=u.visible('powers');
    const cardText=c=>c.id==='end'?u.t('最後商','Final quotient'):u.t('第 '+(c.power+1)+' 行餘數','Row '+(c.power+1)+' remainder');
    const body=c=>'<span>'+c.bit+'</span><small style="display:block">'+M.escape(cardText(c))+'</small>'+
      (showPowers?'<small data-lab-result>'+exponent(2,c.power)+'</small>':'');
    const bank=available.filter(c=>!s.slots.includes(c.id)).map(c=>chip('card',c.id,body(c),s.selected===c.id,'data-object="'+c.id+'"'));
    const slot=s.slots.map((id,i)=>{
      const c=available.find(card=>card.id===id);
      const bit=c?'<span>'+c.bit+'</span>'+(showPowers?'<small data-lab-result>'+exponent(2,c.power)+'</small>':''):'□';
      return chip('slot',i,bit,!!c&&id===s.selected,'data-receiver="slot-'+i+'"'+(c?' data-object="'+id+'"':''),
        placeName(u,i)+(c?' · '+c.bit+' · '+cardText(c):' · '+u.t('空格','Empty place')));
    });
    const table='<table style="width:100%;text-align:center"><thead><tr>'+[['被除數','Dividend'],['商','Quotient'],['餘數','Remainder']].map(label=>'<th scope="col">'+M.escape(u.t(...label))+'</th>').join('')+'</tr></thead><tbody>'+
      s.rows.map(({n,q,r},i)=>'<tr><td>'+u.button('rework',[n+' · 修改',n+' · Rework'],i)+'</td><td>'+q+'</td><td>'+r+'</td></tr>').join('')+'</tbody></table>';
    let board=u.math(numeral(s.n,10))+caption(u,'第一次除以 2 後，你已確定哪一個數位？','After the first division by 2, which binary digit have you already determined?')+table;
    if (bank.length) board+=actions(...bank);
    board+=caption(u,'二進制數位由高至低；點選一張卡，再點選數位，或直接拖入。','Binary places run from highest to lowest. Select a card and a place, or drag the card into position.')+
      '<div class="binary-result-slots" style="--bit-count:'+s.slots.length+'">'+slot.join('')+'<sub>2</sub></div>';
    const selectedCard=available.find(card=>card.id===s.selected);
    if (selectedCard) board+='<p class="lab-caption" role="status">'+M.escape(cardText(selectedCard))+' · '+selectedCard.bit+'</p>';
    if (u.visible('rebuild')) {
      const denary=reconstruct(s);
      board+=output('rebuild',caption(u,s.slots.includes(null)?'已放入的數位之和，空格尚未作答。':'所有數字卡的重建值與原數。',s.slots.includes(null)?'Sum of the placed bits. Empty slots remain unanswered.':'Reconstructed value compared with the starting number.')+
        u.math(numeral(denary,10)+(denary===s.n?' = ':' ≠ ')+numeral(s.n,10)));
    }
    let panel=textInput(u,'number',['起始整數（0–127）','Starting whole number (0–127)'],s.n);
    if (!complete) {
      panel+=u.math(n+' = 2 × '+M.variable('q')+' + '+M.variable('r'))+
        textInput(u,'q',['試填商 q','Trial quotient q'],s.q)+textInput(u,'r',['試填餘數 r','Trial remainder r'],s.r)+
        actions(u.button('row',['檢查並加入此行','Check and add row']));
      if (u.visible('witness')) {
        const trial=witness(s);
        panel+=output('witness',trial.sum===undefined?caption(u,'輸入商與餘數，核對它們所重建的數。','Enter both trial values to check what they reconstruct.'):
          u.math('2 × '+trial.q+' + '+trial.r+' = '+trial.sum+(trial.sum===n?'':' ≠ '+n)));
      }
    } else panel+=caption(u,s.rows.length?'最後的商少於 2，已生成最後的商卡。':'起始數已小於 2，不需相除，把它放入唯一的數位。',
      s.rows.length?'The final quotient is below 2. Its own card is now available.':'The starting number is below 2. Place it in the single slot without dividing.');
    if (u.visible('witness') && s.rows.length) {
      const [first,second]=s.rows;
      const reason=second ? u.math(s.n+' = 2(2 × '+second.q+' + '+second.r+') + '+first.r+
        ' = 4 × '+second.q+' + 2 × '+second.r+' + '+first.r) +
        caption(u,'把第二行代入第一行。第一個餘數乘 1，第二個餘數乘 2。','Substitute the second row into the first. The first remainder counts units and the second counts twos.') :
        u.math(s.n+' = 2 × '+first.q+' + '+first.r);
      panel+=output('substitution',reason);
    }
    panel+=notice(u,divisionNotes[s.note])+actions(u.reveal('witness',['顯示試算等式','Show trial equality'],['隱藏試算等式','Hide trial equality']),
      u.reveal('powers',['標示卡的位值','Label card weights'],['隱藏卡的位值','Hide card weights']),
      u.reveal('rebuild',['重建我的數值','Reconstruct my value'],['隱藏重建值','Hide reconstructed value']),
      u.reveal('answer',['顯示正確讀法','Show correct reading order'],['隱藏正確讀法','Hide reading order']));
    if (u.visible('answer')) panel+=output('answer',u.math(numeral(s.n,10)+' = '+numeral(s.n.toString(2),2))+
      (s.n<2?'':caption(u,'最後的商在最左，餘數從下往上讀。第一個餘數決定個位。','Read the final quotient first, then the remainders from bottom to top. The first remainder fixes the units bit.')));
    return P.workspace(board,panel);
  }
  const divisionModule={title:['除以二及排列餘數','Divide by two and arrange the bits'],initial:()=>divInitial(),act:divAct,render:divRender,
    canDrop:(s,from,to)=>cards(s).some(c=>c.id===from)&&/^slot-\d+$/.test(to)};
  const reverseModule={
    title:['選取位值重建整數','Rebuild a whole number from place weights'],initial:()=>({bits:'11010',selected:[],bad:false}),
    act(s,key,raw){
      if(key==='bits') return /^[01]{1,7}$/.test(String(raw)) ? {bits:String(raw),selected:[],bad:false}:{...s,bad:true};
      if(key==='weight') {const w=integer(raw);if(!Number.isInteger(Math.log2(w))||w>=2**s.bits.length)return s;
        return {...s,selected:s.selected.includes(w)?s.selected.filter(x=>x!==w):[...s.selected,w],bad:false};}
      return s;
    },
    render(s,u){
      const weights=Array.from(s.bits,(_,i)=>2**(s.bits.length-i-1)),total=s.selected.reduce((a,b)=>a+b,0);
      const target=parseInt(s.bits,2);
      let board=caption(u,'哪些位值有貢獻？試以不同次序選取。','Which places contribute? Select the weights in any order.')+u.math(numeral(s.bits,2))+
        actions(...weights.map(w=>chip('weight',w,String(w),s.selected.includes(w))))+
        (u.visible('sum')?output('sum',u.math((s.selected.join(' + ')||'0')+' = '+total)): '');
      if(u.visible('answer'))board+=output('answer',u.math(numeral(s.bits,2)+' = '+numeral(target,10))+
        caption(u,total===target?'已選的位值重建了原數。':'比較每個 1 所在的位置與已選位值。',total===target?'Your weights reconstruct the number.':'Compare the selected weights with the positions containing 1.'));
      return P.workspace(board,textInput(u,'bits',['二進制整數（1–7 位）','Binary whole number (1–7 bits)'],s.bits)+
        notice(u,s.bad?['只能使用 0 或 1，最多七位。','Use one to seven binary digits, each 0 or 1.']:null)+
        actions(u.reveal('sum',['計算已選位值之和','Sum selected weights'],['隱藏總和','Hide sum']),u.reveal('answer',['核對十進制數','Check denary value'],['隱藏十進制數','Hide denary value'])));
    }
  };

  const pick=(random,values)=>values[P.integer(random,0,values.length-1)];
  const norm=raw=>String(raw??'').normalize('NFKC').trim();
  function exactNumber(raw,wanted) {
    const s=norm(raw);
    if(s.length>90)return false;
    const frac=/^(\d+)\s*\/\s*(\d+)$/.exec(s), decimal=/^(\d*)(?:\.(\d+))?$/.exec(s);
    let n,d;
    if(frac){n=BigInt(frac[1]);d=BigInt(frac[2]);}
    else if(decimal && s){const f=decimal[2]||'';n=BigInt((decimal[1]||'0')+f);d=10n**BigInt(f.length);}
    else return false;
    return d>0n && n*BigInt(wanted.d)===BigInt(wanted.n)*d;
  }
  function sameNumeral(raw,wanted,base) {
    const canonical=s=>{
      if(s.length>128 || !(base===2?/^[01]+(?:\.[01]+)?$/:/^\d+(?:\.\d+)?$/).test(s)) return null;
      const [whole,frac='']=s.split('.');
      return (whole.replace(/^0+/,'')||'0')+'.'+frac.replace(/0+$/,'');
    };
    return canonical(norm(raw))===canonical(wanted);
  }
  const template=(kind,figure,ask,solution,hint,grade,diagnose,data,answer,fields)=>({
    data:{kind,...data},answer,prompt:ask,figure:u=>u.math(figure),solution,hint,grade,diagnose,fields
  });
  const placeFamilies=[['weight','contribution'],['rebuild','denary-build'],['move','rebuild']];
  function placeQuestion(random,level,forced,first=false) {
    const kind=forced||pick(random,placeFamilies[level]), hint=['由個位的零次方開始，向右每移一格就把位值除以底。','Start with exponent zero at the units place. Divide by the base at each step to the right.'];
    if(kind==='weight'||kind==='contribution'){
      const base=kind==='weight'?2:10;
      const text=kind==='weight'?(first?'100.101':pick(random,['10.01','101.001','11.1','100.101'])):
        pick(random,['370.04','28.37','307.8','51.09','640.05']);
      const frac=text.split('.')[1], e=-frac.length, digit=Number(frac.at(-1));
      const w=weight(base,e),answer=ratio((kind==='weight'?1:digit)*w.n,w.d);
      const ask=kind==='weight'?['求最右一位的位值，以十進制小數或分數作答。','Give the place weight of the rightmost digit as a denary decimal or fraction.']:
        ['求最右方數字本身在原數中的數值，以十進制小數或分數作答。','Give the contribution of the rightmost digit as a denary decimal or fraction.'];
      const solution=['該位的位值為 '+ratioText(w)+'，數字 '+digit+' 在該位的數值為 '+ratioText(ratio(digit*w.n,w.d))+'。',
        'The place weight is '+ratioText(w)+'. The digit '+digit+' contributes '+ratioText(ratio(digit*w.n,w.d))+'.'];
      return template(kind,numeral(text,base),ask,solution,hint,raw=>exactNumber(raw,answer),raw=>
        exactNumber(raw,{n:digit,d:1})?['你輸入了數字本身，請檢查它在小數點右方第幾格。','That is the digit itself. Count its position to the right of the radix point.']:hint,{base,text,e,digit},ratioText(answer));
    }
    if(kind==='move'){
      const whole=first?'1010':pick(random,['101','1100','1001','1011','10010']),fraction=first?'01':pick(random,['01','001','0001']);
      const original=whole+'.'+fraction, index=fraction.length-1;
      const goal=whole+'.'+fraction.slice(0,-2)+'10',delta=weight(2,-fraction.length);
      const grade=raw=>{
        const proposed=norm(raw);if(!/^[01]+\.[01]+$/.test(proposed)||proposed.length!==original.length)return false;
        const [wi,fr]=proposed.split('.');if(wi!==whole||fr.length!==fraction.length)return false;
        const changes=[...fr].map((d,i)=>d===fraction[i]?0:Number(d)-Number(fraction[i]));
        return changes.filter(x=>x===1).length===1 && changes.filter(x=>x===-1).length===1 &&
          parseInt(fr,2)-parseInt(fraction,2)===1;
      };
      return template(kind,numeral(original,2),['保持原來的格數和整數部分，把一個 1 移到一個 0 格，使總值增加 '+ratioText(delta)+'。輸入移動後的二進制數。','Keep the same slots and whole part. Move one existing 1 into a zero slot to increase the value by '+ratioText(delta)+'. Enter the new binary numeral.'],
        ['把最右的 1 左移一格，原格補 0，得到 '+goal+'。','Move the rightmost 1 left one place and leave a 0 behind to get '+goal+'.'],hint,grade,
        ()=>['保留小數點和原來的位數。一個 1 變成 0，另一個 0 變成 1，再核對增量。','Keep the point and the slot count fixed. Change one 1 to 0 and one 0 to 1, then check the increase.'],{original,delta,index},goal);
    }
    const base=kind==='rebuild'?2:10, top=first?4:pick(random,[2,3,4,5]),low=first?2:pick(random,[1,2,3]);
    const hi=base===2?1:pick(random,[2,4,7]), unit=base===2?1:pick(random,[3,5,8]), tail=base===2?1:pick(random,[4,6,9]);
    const terms=[[top,hi],[1,unit],[-low,tail]], ordered=first?terms:(random()<.5?[terms[2],terms[0],terms[1]]:[terms[1],terms[2],terms[0]]);
    const whole=hi*base**top+unit*base, goal=whole.toString(base)+'.'+'0'.repeat(low-1)+tail;
    const figure=ordered.map(([e,d])=>(d===1?'':d+' × ')+exponent(base,e)).join(' + ');
    return template(kind,figure,['按以上數值寫成'+(base===2?'二':'十')+'進制數，保留沒有貢獻的中間數位。','Reconstruct the '+(base===2?'binary':'denary')+' numeral. Keep zero placeholders between the occupied places.'],
      ['由最高位至最低位排列，空位填 0，得 '+goal+'。','Order the occupied places from highest to lowest and fill the gaps with zeros to get '+goal+'.'],hint,
      raw=>sameNumeral(raw,goal,base),()=>['根據指數定位；跳過沒有列出的冪時仍須保留該位的 0。','Use the exponents to locate the digits. An omitted power still needs a zero placeholder.'],{base,terms},goal);
  }

  const conversionFamilies=[['to-denary','power'],['to-binary','minimal'],['compare','to-binary']];
  function conversionQuestion(random,level,forced,first=false) {
    const kind=forced||pick(random,conversionFamilies[level]), n=first?(kind==='compare'?57:kind==='to-denary'?37:74):kind==='power'?2**P.integer(random,0,6):P.integer(random,0,127);
    const bits=n.toString(2),weights=Array.from(bits,(v,i)=>v==='1'?2**(bits.length-1-i):0).filter(Boolean),sum=weights.join(' + ')||'0';
    const hint=['第一個餘數決定個位。由位值重建原數可核對讀法。','The first remainder determines the units bit. Rebuild the starting value from the place weights to check the order.'];
    if(kind==='compare'){
      const other=first?n:Math.max(0,n+pick(random,[-9,-1,0,1,8])),relation=n===other?'=':n<other?'<':'>', fig=numeral(bits,2)+'　□　'+numeral(other,10);
      const fields=[['比較符號（<、=、>）','Comparison sign (<, =, >)'],['二進制數中各個 1 的位值，以 + 分隔','Place weights of the 1s, separated by +']];
      const parse=raw=>Array.isArray(raw)?raw:String(raw??'').split(/[,，;]/);
      function termsOK(raw) {
        const v=norm(raw);if(!/^\d+(?:\s*\+\s*\d+)*$/.test(v))return false;
        const list=v.split('+').map(Number).sort((a,b)=>b-a);
        return list.join(',')===(weights.length?weights:[0]).join(',');
      }
      return template(kind,fig,['在空格填比較符號，再寫出左方二進制數中各個 1 的位值作為理由；若全為零，填 0。','Compare the two numerals. Justify your sign by listing the weights occupied by 1 on the left. For zero, enter 0.'],
        [sum+' = '+n+'，所以比較符號是 '+relation+'。',sum+' = '+n+', so the comparison sign is '+relation+'.'],hint,
        raw=>{const pair=parse(raw);return pair.length===2&&norm(pair[0])===relation&&termsOK(pair[1]);},raw=>norm(parse(raw)[0])===relation?
          ['比較符號正確，請核對每一個 1 的位值。','Your comparison sign is correct. Check each occupied power of two.']:['先把左方按二進制位值求和，再和右方比較。','Add the occupied binary weights before comparing with the denary number.'],
        {n,other,bits,weights},[relation,sum],fields);
    }
    if(kind==='to-denary'||kind==='power')return template(kind,numeral(bits,2),['轉為十進制整數。','Convert to a denary whole number.'],
      [sum+' = '+n+'。',sum+' = '+n+'.'],hint,raw=>integer(norm(raw))===n,()=>['由右數起的位值為 1、2、4、8……。只加入數字為 1 的位。','The places from the right are worth 1, 2, 4, 8 and so on. Include only places containing 1.'],{n,bits},String(n));
    const minimal=kind==='minimal';
    return template(kind,numeral(n,10),minimal?['寫成最短的二進制整數，只在答案為零時以 0 開首。','Write the shortest binary whole numeral. Only zero itself begins with 0.']:
      ['寫成二進制整數。','Write a binary whole numeral for this value.'],
      ['對應的二進制數為 '+bits+'，其位值之和為 '+sum+'。','The binary numeral is '+bits+'. Its occupied weights contribute '+sum+'.'],hint,
      raw=>/^[01]+$/.test(norm(raw))&&(minimal?norm(raw)===bits:sameNumeral(raw,bits,2)),raw=>{
        if(minimal && sameNumeral(raw,bits,2))return ['數值正確。最短寫法須刪去多餘的前置零。','The value is correct. Remove leading zeros to give the shortest notation.'];
        if(norm(raw)===bits.split('').reverse().join(''))return ['你把餘數的方向反轉了。第一個餘數在個位。','Your digits are reversed. The first remainder belongs in the units place.'];
        return hint;
      },{n,bits,minimal},bits);
  }
  function sequence(generator,families){
    const visits=[0,0,0];
    return (rng,level)=>{const i=visits[level]++,f=families[level];return generator(rng,level,f[i%f.length],i===0);};
  }
  const sections={
    4:{number:4,path:'2.4-numeral-systems',title:['不同進制','Different Numeral Systems'],modules:[placeModule],generate:placeQuestion,practice:sequence(placeQuestion,placeFamilies)},
    5:{number:5,path:'2.5-base-conversion',title:['進制之間的互換','Conversion between Numeral Systems'],modules:[divisionModule,reverseModule],generate:conversionQuestion,practice:sequence(conversionQuestion,conversionFamilies)}
  };
  root.S3IndexSections||={};
  Object.assign(root.S3IndexSections,sections);
  if(typeof module!=='undefined'&&module.exports)module.exports={sections,value,weight,cards,witness,reconstruct,divInitial};
})(globalThis);
