const el = id => document.getElementById(id);
const tr = (zh, en) => [zh, en, zh + ' / ' + en][el('lang').selectedIndex];
const product = values => values.reduce((a, b) => a * b, 1);
function factorize(n) {
  const counts = new Map();
  for (let p = 2; p <= n; p++) {
    while (n % p === 0) {
      counts.set(p, (counts.get(p) || 0) + 1);
      n /= p;
    }
  }
  return counts;
}
function columns(values) {
  const factors = values.map(factorize);
  const primes = [...new Set(factors.flatMap(f => [...f.keys()]))].sort((a,b) => a-b);
  return primes.map(p => [p, factors.map(f => f.get(p) || 0)]);
}
const exponent = (counts, lcm) => lcm ? Math.max(...counts) : Math.min(...counts);
const solve = (values, lcm) => product(columns(values).map(([p, counts]) => p ** exponent(counts, lcm)));
const formatPower = (p, e) => e === 1 ? String(p) : p + String(e).replace(/[0-9]/g, d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]);
const multiply = values => values.length ? values.join(' × ') : '1';
let step = 0;
function render() {
  const values = el('example').value.split(', ').map(Number);
  const lcm = el('mode').selectedIndex === 1;
  const byPowers = el('method').selectedIndex === 1;
  const cols = columns(values);
  const lines = [values.join('　')];
  const label = lcm ? 'LCM' : 'HCF';
  let chosen;
  if (byPowers) {
    el('prompt').textContent = !step?tr('先預測每個質因數應取多少次。','Predict how many copies of each prime factor are needed.'):lcm ? tr('每個質因數取最高次數，才能包含每個原數。','Take the highest exponent so each original number divides the result.') :
      tr('每個質因數取最低次數。缺席的質因數次數為 0。','Take the lowest exponent. An absent prime has exponent 0.');
    for (const [p, counts] of cols) {
      lines.push(counts.map(e => formatPower(p,e)).join('　') + '　→　' + formatPower(p,exponent(counts,lcm)));
    }
    chosen = cols.filter(([, counts]) => exponent(counts,lcm) > 0).map(([p, counts]) => formatPower(p,exponent(counts,lcm)));
  } else {
    el('prompt').textContent = !step?tr('先選想嘗試的除數。','Predict a suitable first divisor.'):lcm ? tr('可除至少兩項。其餘原樣抄下，最後乘左列和底行。','Divide at least two entries. Carry the others down, then multiply the left column and bottom row.') :
      tr('每步必須同時除盡所有數。最後只乘左列。','Each divisor must divide every entry. Multiply only the left column.');
    let row = [...values];
    chosen = [];
    for (const [p] of cols) {
      while (row.filter(n => n % p === 0).length >= (lcm ? 2 : row.length)) {
        if (chosen.length >= step) break;
        lines[lines.length - 1] = p + ' │ ' + row.join('　');
        row = row.map(n => n % p === 0 ? n / p : n);
        chosen.push(p);
        lines.push('  │ ' + row.join('　'));
      }
    }
    const canContinue = cols.some(([p]) => row.filter(n => n % p === 0).length >= (lcm ? 2 : row.length));
    if (canContinue) {
      el('work').textContent = lines.join('\n');
      el('next').disabled = false;
      return;
    }
    if (lcm) chosen.push(...row.filter(n => n > 1));
  }
  lines.push(label + ' = ' + multiply(chosen) + ' = ' + solve(values,lcm));
  el('work').textContent = lines.slice(0,step+1).join('\n');
  el('next').disabled = step >= lines.length - 1;
}
let quiz;
function showQuiz() {
  el('question').textContent = (quiz.lcm ? 'LCM' : 'HCF') + ' (' + quiz.values.join(', ') + ')';
  el('feedback').textContent = '';
}
function generate() {
  const level = el('level').selectedIndex;
  const random = () => 2 + Math.floor(Math.random() * 23);
  quiz = {values:Array.from({length:level === 2 ? 3 : 2}, random), lcm:level === 1 || (level === 2 && Math.random() < .5)};
  el('answer').value = '';
  showQuiz();
}
el('check').onclick = () => {
  const answer = Number(el('answer').value);
  const correct = solve(quiz.values,quiz.lcm);
  el('feedback').textContent = answer === correct ? tr('答對。','Correct.') :
    quiz.lcm ? tr('檢查答案能否被每個原數整除，再找最小值。','Check that every original number divides your answer, then look for the smallest.') :
      tr('檢查答案是否能整除每個原數，再找最大值。','Check that your answer divides every original number, then look for the largest.');
};
const reset = () => { step = 0; render(); };
el('next').onclick = () => { step++; render(); };
el('reset').onclick = el('example').onchange = el('mode').onchange = el('method').onchange = reset;
el('new').onclick = el('level').onchange = generate;
el('lang').onchange = () => {
  document.documentElement.lang = el('lang').selectedIndex === 1 ? 'en' : 'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node => {node.textContent = tr(...node.dataset.t.split('|'));});
  render();
  showQuiz();
};
generate();
el('lang').onchange();
