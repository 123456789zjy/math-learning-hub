const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh+' / '+en][el('lang').selectedIndex];
const make = (tag,text) => {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
};
let step = 0, rulersRevealed = false, quiz;
function demo() {
  const division = el('example').selectedIndex === 1;
  el('sentence').textContent = division ? tr('把 a 除以 b。','Divide a by b.') :
    tr('從 5 減去 x，再把結果乘以 y。','Subtract x from 5, then multiply the result by y.');
  el('work').replaceChildren();
  el('reason').textContent = '';
  el('next').disabled = step >= 2;
  if (!step) return;
  if (!division) {
    el('work').textContent = step === 1 ? '5 − x' : 'y(5 − x)';
    el('reason').textContent = step === 1 ? tr('5 是起點，從 5 減去 x。','Start with 5 and subtract x.') :
      tr('y 乘整個差，所以 5 − x 要放在同一對括號內。','Multiply the whole difference by y, so group 5 − x.');
  } else if (step === 1) {
    el('work').textContent = 'a ÷ b';
    el('reason').textContent = tr('a 是被除數。','a is the dividend.');
  } else {
    const fraction = make('span','');
    fraction.className = 'fraction';
    fraction.append(make('span','a'),make('span','b'));
    el('work').append(fraction);
    el('reason').textContent = tr('a 在上，b 在下，b 不能為 0。','a goes on top, b goes below, and b cannot be 0.');
  }
}
function rulers() {
  const n = Number(el('count').value);
  el('groups').replaceChildren(...Array.from({length:n},()=>make('span','x + 5')));
  el('total').textContent = rulersRevealed?n+' × (x + 5) = '+(n === 1 ? 'x + 5' : n+'(x + 5)')+' g':'';
  el('show-ruler-total').textContent=rulersRevealed?tr('隱藏總重量','Hide total mass'):tr('揭示總重量','Reveal total mass');
  el('show-ruler-total').setAttribute('aria-pressed',String(rulersRevealed));
}
const roll = n => Math.floor(Math.random()*n);
function generate() {
  const level=el('level').selectedIndex, a=2+roll(8), b=2+roll(8), v=['x','p','m'][roll(3)];
  const questions=[
    {prompt:[a+v+' − '+b+' 的變量是哪一個？','Which is the variable in '+a+v+' − '+b+'?'],options:[v,String(a),String(b)]},
    {prompt:['從 '+v+' 減去 '+a,'Subtract '+a+' from '+v],options:[v+' − '+a,a+' − '+v,v+' + '+a]},
    {prompt:['從 '+a+' 減去 '+v+'，再把結果乘以 '+b,'Subtract '+v+' from '+a+', then multiply the result by '+b],options:[b+'('+a+' − '+v+')',b+'('+v+' − '+a+')',a+' − '+b+v]}
  ];
  quiz=questions[level];
  quiz.answer=quiz.options[0];
  quiz.options=[...new Set(quiz.options)];
  for(let i=quiz.options.length-1;i>0;i--){
    const j=roll(i+1);
    [quiz.options[i],quiz.options[j]]=[quiz.options[j],quiz.options[i]];
  }
  showQuiz();
}
function showQuiz() {
  el('question').textContent=tr(...quiz.prompt);
  el('feedback').textContent='';
  el('choices').replaceChildren(...quiz.options.map(option=>{
    const button=make('button',option);
    button.onclick=()=>{
      el('feedback').textContent=option===quiz.answer?tr('答對。','Correct.'):
        [tr('找出可代表不同數值的字母。','Look for the letter that can vary.'),
         tr('先找從哪個數開始減。','Identify what you start with.'),
         tr('先寫出差，再把整個差乘以指定數。','Write the difference first, then multiply the whole difference.')][el('level').selectedIndex];
    };
    return button;
  }));
}
el('next').onclick=()=>{step++;demo();};
el('reset').onclick=el('example').onchange=()=>{step=0;demo();};
el('count').oninput=rulers;
el('show-ruler-total').onclick=()=>{rulersRevealed=!rulersRevealed;rulers();};
el('new').onclick=el('level').onchange=generate;
el('lang').onchange=()=>{
  document.documentElement.lang=el('lang').selectedIndex===1?'en':'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node=>{node.textContent=tr(...node.dataset.t.split('|'));});
  demo();
  showQuiz();
};
generate();
rulers();
el('lang').onchange();
