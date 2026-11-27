const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh+' / '+en][el('lang').selectedIndex];
let stage = 0, quiz;
function tile(label, gone=false) {
  const node = document.createElement('span');
  node.className = 'weight' + (label==='x'?' unknown':'') + (gone?' gone':'');
  node.textContent = label;
  return node;
}
function balance() {
  const [a,b,c] = el('example').selectedIndex ? [2,2,8] : [1,1,2];
  const groups = stage===2 ? 1 : a;
  const total = stage===2 ? (c-b)/a : c;
  const xs = Array.from({length:groups},()=>tile('x'));
  const ones = Array.from({length:stage===2?0:b},()=>tile('1',stage===1));
  el('left').replaceChildren(...xs,...ones);
  el('right').replaceChildren(...Array.from({length:total},(_,i)=>tile('1',stage===1 && i<b)));
  const ax = a===1?'x':a+'x';
  const lines = [ax+' + '+b+' = '+c];
  if(stage>=1) lines.push(ax+' + '+b+' − '+b+' = '+c+' − '+b,ax+' = '+c+' − '+b,ax+' = '+(c-b));
  if(stage===2) lines.push(ax+' ÷ '+a+' = '+(c-b)+' ÷ '+a,'x = '+(c-b)/a);
  el('work').textContent=lines.join('\n');
  el('subtract').disabled=stage!==0;
  el('divide').disabled=stage!==1 || a===1;
}
function verify() {
  const x=el('root').valueAsNumber;
  el('root-result').textContent=Number.isFinite(x)?tr('左邊','Left side')+': 3 × ('+x+') = '+3*x+'\n'+tr('右邊','Right side')+': 36\n'+
    (3*x===36?tr('兩邊相等。','Both sides are equal.'):tr('兩邊不相等。','The sides are unequal.')):'';
}
function generate() {
  const roll = () => 2+Math.floor(Math.random()*7);
  const level=el('level').selectedIndex, x=roll(), a=roll(), b=roll();
  const guess=Math.random()<.5?x:x+1;
  quiz={level,x,guess,a,b};
  el('root-choices').hidden=level!==0;
  el('solve-input').hidden=level===0;
  el('answer').value='';
  showQuiz();
}
function showQuiz() {
  const {level,x,guess,a,b}=quiz;
  el('question').textContent=level===0?tr('x = '+guess+' 是 '+a+'x = '+a*x+' 的解嗎？','Is x = '+guess+' a solution to '+a+'x = '+a*x+'?'):
    level===1?'x + '+a+' = '+(x+a):a+'x + '+b+' = '+(a*x+b);
  el('feedback').textContent='';
}
function feedback(ok) {
  el('feedback').textContent=ok?tr('答對。','Correct.'):quiz.level===0?
    tr('先代入，再比較兩邊。','Substitute, then compare both sides.'):
    tr('每一步對等號兩邊做同一運算。','Apply the same operation to both sides at each step.');
}
el('subtract').onclick=()=>{stage=1;balance();};
el('divide').onclick=()=>{stage=2;balance();};
el('reset').onclick=el('example').onchange=()=>{stage=0;balance();};
el('verify').onclick=verify;
el('root').oninput=()=>{el('root-result').textContent='';};
el('new').onclick=el('level').onchange=generate;
el('yes').onclick=()=>feedback(quiz.guess===quiz.x);
el('no').onclick=()=>feedback(quiz.guess!==quiz.x);
el('check').onclick=()=>feedback(el('answer').valueAsNumber===quiz.x);
el('lang').onchange=()=>{
  document.documentElement.lang=el('lang').selectedIndex===1?'en':'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node=>{node.textContent=tr(...node.dataset.t.split('|'));});
  if(el('root-result').textContent) verify();
  showQuiz();
};
balance();
generate();
el('lang').onchange();
