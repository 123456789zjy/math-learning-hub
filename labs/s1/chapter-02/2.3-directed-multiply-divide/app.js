const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh+' / '+en][el('lang').selectedIndex];
const value = id => Number(el(id).value);
const signed = n => n > 0 ? '+'+n : String(n).replace('-', '−');
const term = n => '('+signed(n)+')';
let step = 0, revealed = false, answer;
function renderCards() {
  const points = value('points'), count = value('count');
  const remove = el('action').selectedIndex === 1;
  const change = points * count * (remove ? -1 : 1);
  el('cards').replaceChildren(...Array.from({length:count}, () => {
    const card = document.createElement('span');
    card.className = 'card' + (points < 0 ? ' negative' : '') + (remove && step ? ' removed' : '');
    card.textContent = signed(points);
    return card;
  }));
  el('expression').textContent = term(points)+' × '+term(remove ? -count : count)+(step===2?' = '+signed(change):'');
  const verb = remove ? tr('移走','Remove') : tr('加入','Add');
  el('reason').textContent = step===0 ? tr('先預測總分增加還是減少。','Predict whether the total rises or falls.') :
    step===1 ? verb+' '+count+' × '+term(points) :
      tr('總分'+(change>0?'增加':'減少')+' '+Math.abs(change)+' 分。','The total '+(change>0?'rises':'falls')+' by '+Math.abs(change)+' points.');
  el('next').disabled = step===2;
}
function renderDivision() {
  const n=value('dividend'), d=value('divisor');
  const prefix=term(n)+' ÷ '+term(d);
  if(!revealed) {
    el('quotient').textContent=prefix+' = ?';
  } else if(d===0) {
    el('quotient').textContent=prefix+' → '+tr('除數不能為零。','Division by zero is undefined.');
  } else {
    const q=n/d;
    el('quotient').textContent=prefix+' = '+signed(q)+'　↔　'+term(d)+' × '+term(q)+' = '+signed(n);
  }
}
function generate() {
  const random=()=> (2+Math.floor(Math.random()*8))*(Math.random()<.5?-1:1);
  const a=random(), b=random(), c=random(), level=el('level').selectedIndex;
  const expressions=[term(a)+' × '+term(b),term(a*b)+' ÷ '+term(b),term(a)+' × '+term(b)+' × '+term(c)];
  answer=[a*b,a,a*b*c][level];
  el('question').textContent=expressions[level];
  el('answer').value=el('feedback').textContent='';
}
el('next').onclick=()=>{step++;renderCards();};
el('reset').onclick=el('points').onchange=el('count').onchange=el('action').onchange=()=>{step=0;renderCards();};
el('division').onclick=()=>{revealed=!revealed;renderDivision();};
el('dividend').onchange=el('divisor').onchange=()=>{revealed=false;renderDivision();};
el('new').onclick=el('level').onchange=generate;
el('check').onclick=()=>{
  el('feedback').textContent=el('answer').value!=='' && value('answer')===answer ? tr('答對。','Correct.') :
    tr('先判斷符號，再計算數值。','Decide the sign first, then calculate the magnitude.');
};
el('lang').onchange=()=>{
  document.documentElement.lang=el('lang').selectedIndex===1?'en':'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node=>{node.textContent=tr(...node.dataset.t.split('|'));});
  el('feedback').textContent='';
  renderCards();
  renderDivision();
};
generate();
el('lang').onchange();
