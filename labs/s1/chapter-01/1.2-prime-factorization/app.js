const el = id => document.getElementById(id);
const tr = (zh, en) => [zh, en, zh + ' / ' + en][Number(el('lang').value)];
const factors = n => Array.from({length:n}, (_, i) => i + 1).filter(d => n % d === 0);
const prime = n => n > 1 && factors(n).length === 2;
const superscript = n => [...String(n)].map(d => '⁰¹²³⁴⁵⁶⁷⁸⁹'[d]).join('');
const notation = values => [...new Set(values)].map(p => {
  const count = values.filter(n => n === p).length;
  return p + (count > 1 ? superscript(count) : '');
}).join(' × ');
let powerStage=0, factorsShown=false;
function power() {
  const base = Number(el('base').value);
  const exponent = Number(el('exponent').value);
  el('power').innerHTML = Array(exponent).fill(base).join(' × ')+
    (powerStage? ' = '+MathRenderer.power(base,exponent):'')+(powerStage===2?' = '+base**exponent:'');
  el('power-reveal').textContent = [tr('揭示冪的寫法','Reveal power notation'),tr('揭示數值','Reveal value'),tr('隱藏結果','Hide result')][powerStage];
}
let tree, selected, question;
const leaves = node => node.children ? node.children.flatMap(leaves) : [node];
function button(label, action) {
  const b = document.createElement('button');
  b.textContent = label;
  b.onclick = action;
  return b;
}
function renderNode(node) {
  const branch = document.createElement('div');
  branch.className = 'tree';
  const label = node.children || node.n === 1 || prime(node.n)
    ? document.createElement('span')
    : button(node.n, () => { selected = node; renderTree(); });
  const markPrime=prime(node.n)&&(node!==tree||factorsShown);
  label.textContent = node.n + (markPrime ? ' ✓' : '');
  if (label.tagName === 'BUTTON') label.setAttribute('aria-pressed', String(node === selected));
  if (markPrime) label.className = 'prime';
  branch.append(label);
  if (node.children) {
    const children = document.createElement('div');
    children.className = 'branches';
    children.append(...node.children.map(renderNode));
    branch.append(children);
  }
  return branch;
}
function renderTree() {
  el('tree').replaceChildren(renderNode(tree));
  el('factor-reveal').textContent = factorsShown?tr('隱藏因數','Hide factors'):tr('揭示因數','Reveal factors');
  el('factor-reveal').setAttribute('aria-pressed', String(factorsShown));
  el('factors').textContent = factorsShown?tr('因數：','Factors: ')+factors(tree.n).join(', '):'';
  el('splits').replaceChildren();
  if (selected) {
    for (const d of factors(selected.n).filter(d => d > 1 && d <= Math.sqrt(selected.n))) {
      const node = selected;
      el('splits').append(button(node.n + ' = ' + d + ' × ' + node.n / d, () => {
        node.children = [{n:d}, {n:node.n / d}];
        selected = null;
        renderTree();
      }));
    }
  }
  const values = leaves(tree).map(leaf => leaf.n).sort((a, b) => a - b);
  el('result').textContent = tree.n === 1 ? (factorsShown?tr('1 只有一個正因數，既非質數也非合成數。', '1 has one positive factor. It is neither prime nor composite.'):'') :
    values.every(prime)&&(tree.children||factorsShown) ? tree.n + ' = ' + notation(values) :
    selected ? tr('下一步：分解 ', 'Next split: ') + selected.n + '\n' +
      tr('目前末端：', 'Current leaves: ') + leaves(tree).map(leaf => leaf.n).join(' × ') : '';
}
function reset() {
  factorsShown=false;
  tree = {n:Number(el('example').value)};
  selected = null;
  renderTree();
}
const rand = n => Math.floor(Math.random() * n);
function generate() {
  const level = Number(el('level').value);
  if (level === 0) {
    const b = 2 + rand(8), e = 2 + rand(5);
    question = {label:b + superscript(e), answer:String(b ** e), options:[...new Set([b ** e, b * e, e ** b, b ** (e - 1)])].map(String)};
  } else if (level === 1) {
    const n = 1 + rand(40);
    question = {label:String(n), answer:prime(n) ? 'prime' : 'other', options:['prime','other']};
  } else {
    const p = [2,3,5,7][rand(4)], q = [2,3,5,7].filter(x => x !== p)[rand(3)];
    const answer = notation([p,p,q].sort((a,b) => a-b));
    question = {label:String(p*p*q), answer, options:[answer, p + ' × ' + p*q, notation([p,q,q].sort((a,b) => a-b))]};
  }
  for (let i = question.options.length - 1; i > 0; i--) {
    const j = rand(i + 1);
    [question.options[i], question.options[j]] = [question.options[j], question.options[i]];
  }
  renderQuestion();
}
function renderQuestion() {
  const level = Number(el('level').value);
  el('question').textContent = [tr('求值：','Evaluate: '), tr('是質數嗎？','Is this prime? '), tr('選出質因數連乘式：','Choose the prime factorization: ')][level] + question.label;
  el('feedback').textContent = '';
  el('options').replaceChildren(...question.options.map(value => button(
    value === 'prime' ? tr('是質數','Prime') : value === 'other' ? tr('不是質數','Not prime') : value,
    () => {
      el('feedback').textContent = value === question.answer ? tr('答對。','Correct.') :
        [tr('數一數有多少個相同因數。','Count the repeated factors.'),
         tr('質數恰有兩個正因數。','A prime has exactly two positive factors.'),
         tr('檢查每個因數是否為質數，再乘回原數。','Check that each factor is prime and multiply back.')][level];
    }
  )));
}
el('base').oninput = el('exponent').oninput = power;
el('power-reveal').onclick=()=>{powerStage=(powerStage+1)%3;power();};
el('factor-reveal').onclick=()=>{factorsShown=!factorsShown;renderTree();};
el('example').onchange = el('reset').onclick = reset;
el('level').onchange = el('new').onclick = generate;
el('lang').onchange = () => {
  document.documentElement.lang = el('lang').value === '1' ? 'en' : 'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node => {node.textContent = tr(...node.dataset.t.split('|'));});
  power();
  renderTree();
  renderQuestion();
};
reset();
generate();
el('lang').onchange();
