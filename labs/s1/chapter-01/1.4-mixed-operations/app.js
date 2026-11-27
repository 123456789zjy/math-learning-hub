const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh + ' / ' + en][el('lang').selectedIndex];
const rules = {
  brackets:['先算最內層括號。','Start with the innermost brackets.'],
  multiply:['乘除先於加減。','Multiply or divide before adding or subtracting.'],
  left:['同級運算由左至右。','For equal priority, work from left to right.'],
  power:['先算冪，再做乘除。','Evaluate the power before multiplying or dividing.'],
  divide:['把除法寫成分數，然後約簡。','Write the division as a fraction and simplify.']
};
const examples = [
  {forms:['16 − 4 + 3 × 2','16 − 4 + 6','12 + 6','18'], moves:[
    ['multiply','3 × 2','16 − 4'],['left','16 − 4','4 + 6'],['left','12 + 6']]},
  {forms:['16 − (4 + 3) × 2','16 − 7 × 2','16 − 14','2'], moves:[
    ['brackets','4 + 3','3 × 2'],['multiply','7 × 2','16 − 7'],['left','16 − 14']]},
  {forms:['16 − (4 + 3 × 2)','16 − (4 + 6)','16 − 10','6'], moves:[
    ['multiply','3 × 2','4 + 3'],['brackets','4 + 6','16 − 4'],['left','16 − 10']]},
  {forms:['2 ÷ [10 × (6 − 4)]','2 ÷ [10 × 2]','2 ÷ 20',[1,10]], moves:[
    ['brackets','6 − 4','2 ÷ 10'],['brackets','10 × 2','2 ÷ 10'],['divide','2 ÷ 20']]},
  {forms:['24 ÷ 3 × 2²','24 ÷ 3 × 4','8 × 4','32'], moves:[
    ['power','2²','24 ÷ 3'],['left','24 ÷ 3','3 × 4'],['multiply','8 × 4']]}
];
let step = 0;
function render() {
  const example = examples[el('example').selectedIndex];
  el('steps').replaceChildren(...example.forms.slice(0,step+1).map((form,i) => {
    const row = document.createElement('div');
    row.textContent = i ? '= ' : '';
    if (Array.isArray(form)) {
      const fraction = document.createElement('span');
      fraction.className = 'fraction';
      for (const n of form) {
        const part = document.createElement('span');
        part.textContent = n;
        fraction.append(part);
      }
      row.append(fraction);
    } else row.append(form);
    return row;
  }));
  el('choices').replaceChildren();
  const move = example.moves[step];
  if (!move) return;
  const [rule, correct, distractor] = move;
  const options = distractor && step % 2 === 0 ? [distractor,correct] : [correct,distractor];
  for (const option of options.filter(Boolean)) {
    const button = document.createElement('button');
    button.textContent = option;
    button.onclick = () => {
      el('hint').textContent = tr(...rules[rule]);
      if (option === correct) {
        step++;
        render();
        el('choices').querySelector('button')?.focus();
      }
    };
    el('choices').append(button);
  }
}
let answer, hint;
function generate() {
  const roll = () => 2 + Math.floor(Math.random()*7);
  const a = roll(), b = roll(), c = roll(), d = roll();
  const level = el('level').selectedIndex;
  const tasks = [[a + ' + ' + b + ' × ' + c,a+b*c,'multiply'],
    [a + ' × (' + b + ' + ' + c + ')',a*(b+c),'brackets'],
    [a*b + ' ÷ ' + b + ' × ' + c + '² − ' + d,a*c*c-d,'power']];
  [el('question').textContent,answer,hint] = tasks[level];
  el('answer').value = el('feedback').textContent = '';
}
examples.forEach(({forms}) => el('example').add(new Option(forms[0])));
el('example').onchange = el('reset').onclick = () => {step=0;el('hint').textContent='';render();};
el('level').onchange = el('new').onclick = generate;
el('check').onclick = () => {
  el('feedback').textContent = el('answer').value !== '' && Number(el('answer').value) === answer
    ? tr('答對。','Correct.') : tr(...rules[hint]);
};
el('lang').onchange = () => {
  document.documentElement.lang = el('lang').selectedIndex === 1 ? 'en' : 'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node => {node.textContent=tr(...node.dataset.t.split('|'));});
  el('hint').textContent = el('feedback').textContent = '';
};
el('lang').onchange();
render();
generate();
