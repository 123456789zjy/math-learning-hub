const byId = id => document.getElementById(id);
const divisors = [2, 5, 10, 4, 8, 3, 9, 6];
const spanByDivisor = {2:1, 5:1, 10:1, 4:2, 8:3};
const tr = (zh, en) => [zh, en, zh + ' / ' + en][Number(byId('language').value)];
const digitSum = n => [...String(n)].reduce((sum, digit) => sum + Number(digit), 0);
const verdict = (n, d) => n % d === 0 ? tr('可整除', 'divisible') : tr('不可整除', 'not divisible');
const digitInputs = [];
let step = 0;
let question;
let previousQuestion;

for (const d of divisors) byId('divisor').add(new Option(d, d));
for (const [index, label] of ['千位 Thousands', '百位 Hundreds', '十位 Tens', '個位 Ones'].entries()) {
  const input = document.createElement('select');
  input.setAttribute('aria-label', label);
  for (let digit = index === 0 ? 1 : 0; digit <= 9; digit++) input.add(new Option(digit, digit));
  input.onchange = reset;
  digitInputs.push(input);
  byId('digits').append(input);
}
function setNumber(n) {
  [...String(n)].forEach((digit, i) => { digitInputs[i].value = digit; });
}
function reset() {
  step = 0;
  renderDemo();
}
function renderDemo() {
  const n = Number(digitInputs.map(input => input.value).join(''));
  const d = Number(byId('divisor').value);
  const span = spanByDivisor[d];
  digitInputs.forEach((input, i) => input.classList.toggle('focus', step > 0 && (!span || i >= 4 - span)));
  byId('prompt').textContent = tr('先預測。改變哪一位可能改變判定？', 'Predict first. Which digit could change the result?');
  let explanation;
  if (span) {
    const power = 10 ** span;
    const tail = n % power;
    explanation = n + ' = ' + Math.floor(n / power) + ' × ' + power + ' + ' + tail + '\n' +
      tr('前一部分一定可被 ' + d + ' 整除，只需檢查 ' + tail + '。', 'The first part is a multiple of ' + d + ', so check only ' + tail + '.');
  } else if (d === 6) {
    explanation = '÷ 2 → ' + verdict(n, 2) + '\n' + [...String(n)].join(' + ') + ' = ' + digitSum(n) +
      '　÷ 3 → ' + verdict(n, 3) + '\n' + tr('兩個條件都要成立。', 'Both tests must pass.');
  } else {
    explanation = [...String(n)].join(' + ') + ' = ' + digitSum(n) + '\n' +
      tr('用數字總和判定。各位的位值與 1 相差 ' + d + ' 的倍數。', 'Test the digit sum. Each place value differs from 1 by a multiple of ' + d + '.');
  }
  byId('proof').textContent = step ? explanation + (step > 1 ? '\n' + n + ' ÷ ' + d + ' → ' + verdict(n, d) : '') : '';
  byId('reveal').disabled = step === 2;
}
const random = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
function newQuestion() {
  const level = Number(byId('level').value);
  let n, d, position, key;
  do {
    d = level === 0 ? divisors[random(0, 7)] : [4, 8, 9, 6][random(0, 3)];
    n = Math.random() < .5 ? random(30, 180) * d : random(100, 999);
    position = random(0, String(n).length - 1);
    key = [level, n, d, position].join(':');
  } while (key === previousQuestion);
  previousQuestion = key;
  question = {level, n, d, position};
  renderQuestion();
}
function renderQuestion() {
  const {level, n, d, position} = question;
  const other = {4:8, 8:4, 9:3, 6:2}[d];
  const digits = [...String(n)];
  const candidate = digit => Number(digits.map((v, i) => i === position ? digit : v).join(''));
  const options = level === 2 ? Array.from({length:10}, (_, i) => i).slice(position === 0 ? 1 : 0)
    : level === 1 ? [d, other] : [0, 1];
  byId('question').textContent = level === 2 ? digits.map((v, i) => i === position ? '□' : v).join('') + '　÷ ' + d : n + '　÷ ' + d + (level === 1 ? ' / ' + other : '');
  byId('instruction').textContent = level === 2 ? tr('選出所有可填數字', 'Select every possible digit') :
    level === 1 ? tr('選出所有可整除該數的除數', 'Select every divisor that divides the number') : tr('可以整除嗎？', 'Is it divisible?');
  byId('choices').replaceChildren(...options.map(value => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = level === 0 ? 'radio' : 'checkbox';
    input.name = 'answer';
    input.value = value;
    label.append(input, level ? String(value) : value ? tr('可以', 'Yes') : tr('不可以', 'No'));
    return label;
  }));
  byId('feedback').textContent = '';
  byId('check').onclick = () => {
    const expected = options.filter(value => level === 2 ? candidate(value) % d === 0 : level === 1 ? n % value === 0 : value === Number(n % d === 0));
    const selected = [...byId('choices').querySelectorAll(':checked')].map(input => Number(input.value));
    const correct = expected.join() === selected.join();
    const answer = level === 0 ? verdict(n, d) : expected.join(', ') || tr('沒有', 'None');
    byId('feedback').textContent = (correct ? tr('答對。', 'Correct.') : tr('再核對整除條件。', 'Check the divisibility conditions again.')) + ' ' + answer;
  };
}
byId('divisor').onchange = reset;
byId('reveal').onclick = () => { step++; renderDemo(); };
byId('place').onclick = () => {
  const current = digitInputs.map(input => input.value).join('');
  setNumber(current === '1628' ? 1728 : 1628);
  byId('divisor').value = 8;
  reset();
};
byId('swap').onclick = () => {
  const current = digitInputs.map(input => input.value).join('');
  setNumber(current === '1230' ? 1203 : 1230);
  byId('divisor').value = 6;
  reset();
};
byId('new').onclick = byId('level').onchange = newQuestion;
byId('language').onchange = () => {
  document.documentElement.lang = byId('language').value === '1' ? 'en' : 'zh-Hant';
  document.querySelectorAll('[data-copy]').forEach(el => { el.textContent = tr(...el.dataset.copy.split('|')); });
  renderDemo();
  renderQuestion();
};
setNumber(1628);
byId('divisor').value = 4;
newQuestion();
byId('language').onchange();
