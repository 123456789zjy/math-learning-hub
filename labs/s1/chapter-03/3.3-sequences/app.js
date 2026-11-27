const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh+' / '+en][el('lang').selectedIndex];
const values = [n => 5+2*(n-1), n => n*n, n => n*(n+1)/2];
let reveal = 0, quiz;
function dotRow(count,isAdded) {
  const row = document.createElement('div');
  row.className = 'row';
  for(let i=0;i<count;i++){
    const dot=document.createElement('span');
    dot.className=isAdded(i)?'dot added':'dot';
    row.append(dot);
  }
  return row;
}
function render(){
  const n=Number(el('position').value), mode=el('pattern').selectedIndex, total=values[mode](n);
  el('position-label').textContent='n = '+n;
  const dots=el('dots');
  dots.replaceChildren();
  if(mode===0){
    dots.append(dotRow(5,()=>reveal>0&&n===1));
    for(let i=2;i<=n;i++) dots.append(dotRow(2,()=>reveal>0&&i===n));
  }else{
    for(let i=1;i<=n;i++) dots.append(dotRow(mode===1?n:i,j=>reveal>0&&(i===n || (mode===1 && j===n-1))));
  }
  const rows=[...dots.children].map(row=>row.childElementCount).join(', ');
  dots.setAttribute('aria-label',tr('第 '+n+' 項，各行點數 '+rows,'Term '+n+', dots per row: '+rows));
  el('sequence-reveal-caption').textContent=reveal?tr('橙色是這一項新增的點。','Orange marks the dots added in this term.'):'';
  el('reveal').textContent=[tr('揭示新增的點','Reveal added dots'),tr('揭示通項','Reveal general term'),tr('隱藏新增標記及通項','Hide additions and general term')][reveal];
  const rule=el('rule');
  rule.replaceChildren();
  if(reveal<2) return;
  if(mode===2){
    const fraction=document.createElement('span');
    fraction.className='fraction';
    for(const text of ['n(n + 1)','2']){
      const part=document.createElement('span');
      part.textContent=text;
      fraction.append(part);
    }
    rule.append('aₙ = ',fraction,'　→　a'+ ' ('+n+') = '+total);
  }else{
    rule.textContent='aₙ = '+(mode===0?'5 + 2(n − 1)':'n²')+'　→　a ('+n+') = '+total;
    if(mode===0) rule.append('　'+tr('增加 '+(n-1)+' 次', (n-1)+' additions'));
  }
}
function generate(){
  const level=el('level').selectedIndex, n=2+Math.floor(Math.random()*6);
  const start=2+Math.floor(Math.random()*8), change=2+Math.floor(Math.random()*4);
  const term=i=>start+(i-1)*change;
  const mode=Math.floor(Math.random()*3);
  const first=Array.from({length:5},(_,i)=>term(i+1)).join(', ');
  const multiply=Math.random()<.5;
  const next=[start,multiply?start*change:start+change,multiply?start*change**2:start+2*change];
  quiz=[
    {prompt:[first+'。第 '+Math.min(n,5)+' 項是甚麼？',first+'. What is term '+Math.min(n,5)+'?'],answer:term(Math.min(n,5))},
    {prompt:[next.join(', ')+'，下一項是甚麼？',next.join(', ')+'. What is the next term?'],answer:multiply?start*change**3:start+3*change},
    {prompt:['把 n = '+n+' 代入通項。','Substitute n = '+n+' into the general term.'],answer:values[mode](n),mode}
  ][level];
  el('answer').value='';
  renderQuiz();
}
function renderQuiz(){
  const question=el('question');
  question.textContent=tr(...quiz.prompt);
  if(quiz.mode===2){
    const fraction=document.createElement('span');
    fraction.className='fraction';
    for(const text of ['n(n + 1)','2']){
      const part=document.createElement('span');
      part.textContent=text;
      fraction.append(part);
    }
    question.append('　aₙ = ',fraction);
  }else if(quiz.mode!==undefined) question.append('　aₙ = '+(quiz.mode===0?'5 + 2(n − 1)':'n²'));
  el('feedback').textContent='';
}
el('reveal').onclick=()=>{reveal=(reveal+1)%3;render();};
el('pattern').onchange=()=>{reveal=0;render();};
el('position').oninput=render;
el('new').onclick=el('level').onchange=generate;
el('check').onclick=()=>{
  el('feedback').textContent=el('answer').valueAsNumber===quiz.answer?tr('答對。','Correct.'):
    [tr('由第一項開始數位置。','Count positions from the first term.'),
     tr('比較相鄰兩項的差或比。','Compare differences or ratios between consecutive terms.'),
     tr('n 表示位置，把它代入公式。','n is the position. Substitute it into the rule.')][el('level').selectedIndex];
};
el('lang').onchange=()=>{
  document.documentElement.lang=el('lang').selectedIndex===1?'en':'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node=>{node.textContent=tr(...node.dataset.t.split('|'));});
  render();
  renderQuiz();
};
generate();
el('lang').onchange();
