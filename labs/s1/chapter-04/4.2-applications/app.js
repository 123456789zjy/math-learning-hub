const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh+' / '+en][el('lang').selectedIndex];
const examples = [
  {
    story:['活動固定成本為 $200，每人另需 $85，總成本為 $1900。求參加人數。','An event costs $200 plus $85 per person. The total is $1900. Find the number of participants.'],
    bar:['$200','$85 × n'],
    steps:[['設 n 為參加人數。','Let n be the number of participants.'], '200 + 85n = 1900',
      '85n = 1900 − 200 = 1700\nn = 1700 ÷ 85 = 20',
      ['20 人。驗算：200 + 85 × 20 = 1900。','20 participants. Check: 200 + 85 × 20 = 1900.']]
  },
  {
    story:['付 $1500 買 4 張同價門票，找回 $20。求每張票價。','Four tickets of equal price are paid for with $1500. The change is $20. Find the price per ticket.'],
    bar:['$20','$x','$x','$x','$x'],
    steps:[['設 x 為每張票價（元）。','Let x be the ticket price in dollars.'], '4x + 20 = 1500',
      '4x = 1500 − 20 = 1480\nx = 1480 ÷ 4 = 370',
      ['每張 $370。驗算：4 × 370 + 20 = 1500。','$370 per ticket. Check: 4 × 370 + 20 = 1500.']]
  }
];
let step=0, quiz;
function render() {
  const example=examples[el('example').selectedIndex];
  el('story').textContent=tr(...example.story);
  el('bar').replaceChildren(...(step>=1?example.bar:[]).map(text=>{
    const block=document.createElement('span');
    block.textContent=text;
    return block;
  }));
  el('work').textContent=example.steps.slice(0,step).map(line=>Array.isArray(line)?tr(...line):line).join('\n');
  el('prompt').textContent=[
    tr('先說明未知數代表甚麼。','First name the unknown.'),
    tr('圖中各部分加起來等於甚麼？','What do the parts of the bar add up to?'),
    tr('先從總數扣除固定部分，再平分。','Remove the fixed part from the total, then divide.'),
    tr('用題意回答並驗算。','Answer in context and check.'),
    ''
  ][step];
  el('next').disabled=step===example.steps.length;
}
function generate() {
  const roll=(min,count)=>min+Math.floor(Math.random()*count);
  const n=roll(4,17), rate=roll(2,8)*5, fixed=roll(1,8)*10, tickets=roll(2,5);
  quiz=[
    {prompt:['固定費用 $'+fixed+'，每人 $'+rate+'，共 $'+(fixed+rate*n)+'。有多少人？',
      'Fixed fee $'+fixed+', plus $'+rate+' per person. The total is $'+(fixed+rate*n)+'. How many people?'],answer:n},
    {prompt:['買 '+tickets+' 張同價票，付 $'+(tickets*rate+fixed)+'，找回 $'+fixed+'。每張多少元？',
      'Pay $'+(tickets*rate+fixed)+' for '+tickets+' equal-price tickets and receive $'+fixed+' change. What is the price per ticket?'],answer:rate},
    {prompt:['若 C = '+fixed+' + '+rate+'n，而 C = '+(fixed+rate*n)+'，求 n。',
      'Given C = '+fixed+' + '+rate+'n and C = '+(fixed+rate*n)+', find n.'],answer:n}
  ][el('level').selectedIndex];
  el('answer').value='';
  renderQuiz();
}
function renderQuiz(){
  el('question').textContent=tr(...quiz.prompt);
  el('feedback').textContent='';
}
el('next').onclick=()=>{step++;render();};
el('reset').onclick=el('example').onchange=()=>{step=0;render();};
el('new').onclick=el('level').onchange=generate;
el('check').onclick=()=>{
  el('feedback').textContent=el('answer').valueAsNumber===quiz.answer?tr('答對。','Correct.'):
    tr('先找固定部分，再找重複多少次的部分。','Identify the fixed part and the repeated part first.');
};
el('lang').onchange=()=>{
  document.documentElement.lang=el('lang').selectedIndex===1?'en':'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node=>{node.textContent=tr(...node.dataset.t.split('|'));});
  render();
  renderQuiz();
};
generate();
el('lang').onchange();
