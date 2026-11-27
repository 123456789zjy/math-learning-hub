const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh+' / '+en][el('lang').selectedIndex];
const fmt = n => String(n).replace('-', '−');
const celsius = f => (f - 32) * 5 / 9;
let step = 0;
let quiz;
function renderDemo() {
  const input = el('fahrenheit');
  const f = input.valueAsNumber;
  const valid = Number.isFinite(f) && input.validity.valid;
  const lines = ['C = 5 × [(' + fmt(f) + ') − 32] ÷ 9',
    '  = 5 × (' + fmt(f-32) + ') ÷ 9',
    '  ≈ ' + fmt(celsius(f).toFixed(2)) + ' °C'];
  if (valid && Number(celsius(f).toFixed(2)) === celsius(f)) {
    lines[2] = '  = ' + fmt(celsius(f)) + ' °C';
  }
  el('work').textContent = valid ? lines.slice(0,step).join('\n') : '';
  const hints = [
    tr('先指出 F 的位置，預測攝氏溫度的正負。','Point to F and predict the sign of the Celsius temperature.'),
    tr('用括號包住代入的溫度，保留原公式的減 32。','Put the substituted temperature in parentheses and keep the subtraction of 32.'),
    tr('先算括號內的差。','Evaluate the difference inside the brackets first.'),
    tr('乘 5、除 9，並寫上單位。','Multiply by 5, divide by 9, and include the unit.')
  ];
  el('reason').textContent = valid ? hints[step] : tr('請輸入 −100 至 200 的整數。','Enter an integer from −100 to 200.');
  el('next').disabled = !valid || step === 3;
}
function generate() {
  const roll = () => 2 + Math.floor(Math.random()*10);
  const a=roll(), b=roll(), f=32+9*(a-7);
  quiz = [
    {text:'P = 4l　·　l = '+a+' cm',answer:4*a},
    {text:'A = lw　·　l = '+a+' cm, w = '+b+' cm',answer:a*b},
    {text:'F = '+fmt(f)+' °F　→　C = ?',answer:celsius(f)}
  ][el('level').selectedIndex];
  el('question').textContent=quiz.text;
  el('answer').value=el('feedback').textContent='';
}
el('next').onclick=()=>{step++;renderDemo();};
el('fahrenheit').oninput=()=>{step=0;renderDemo();};
el('level').onchange=el('new').onclick=generate;
el('check').onclick=()=>{
  el('feedback').textContent=el('answer').valueAsNumber===quiz.answer ? tr('答對。','Correct.') :
    tr('核對每個數值代入了哪個字母，再按運算次序計算。','Check which letter each value replaces, then follow the order of operations.');
};
el('lang').onchange=()=>{
  document.documentElement.lang=el('lang').selectedIndex===1?'en':'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node=>{node.textContent=tr(...node.dataset.t.split('|'));});
  el('feedback').textContent='';
  renderDemo();
};
generate();
el('lang').onchange();
