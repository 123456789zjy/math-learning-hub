const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh+' / '+en][el('lang').selectedIndex];
const fmt = n => String(n).replace('-', '−');
const term = n => '(' + (n > 0 ? '+' : '') + fmt(n) + ')';
const expression = (a,op,b) => fmt(a)+' '+op+' '+term(b);
for(const id of ['a','b']) {
  for(let n=-6;n<=6;n++) el(id).add(new Option(fmt(n),n));
}
el('a').value = -2;
el('b').value = -3;
el('op').value = '−';
let step = 0;
function render(){
  const a=Number(el('a').value), b=Number(el('b').value), op=el('op').value;
  const delta=op==='−'?-b:b, end=a+delta;
  el('expression').textContent=expression(a,op,b)+(step && op==='−'?' = '+expression(a,'+',delta):'')+(step===2?' = '+fmt(end):'');
  const rewrite = op==='−' ? tr('減去一個數，等於加上它的相反數。','Subtracting a number is equivalent to adding its opposite.') :
    tr('第二個數的正負決定移動方向。','The sign of the second number determines the direction.');
  const movement = delta===0 ? tr('留在原位。','Stay at the starting point.') :
    tr('向'+(delta>0?'右':'左')+'移 '+Math.abs(delta)+' 格。','Move '+Math.abs(delta)+' units '+(delta>0?'right.':'left.'));
  el('reason').textContent=step ? rewrite+' '+movement : tr('先猜方向和終點，再揭示。','Predict the direction and endpoint before revealing.');
  el('next').disabled=step===2;
  const canvas=el('line'), width=canvas.clientWidth, scale=devicePixelRatio||1;
  canvas.width=width*scale;
  canvas.height=125*scale;
  const ctx=canvas.getContext('2d');
  ctx.scale(scale,scale);
  ctx.font='13px system-ui';
  ctx.textAlign='center';
  const x=n=>18+(n+12)*(width-36)/24;
  ctx.fillStyle='#536881';
  ctx.fillRect(12,67,width-24,2);
  for(let n=-12;n<=12;n++){
    ctx.fillRect(x(n),63,1,10);
    if(n%(width<450?3:2)===0) ctx.fillText(fmt(n),x(n),92);
  }
  if(step && delta!==0){
    const direction=Math.sign(delta), tip=step===2?x(end):x(a)+direction*18;
    ctx.strokeStyle='#9c3219';
    ctx.lineWidth=3;
    ctx.beginPath();
    ctx.moveTo(x(a),48);
    ctx.lineTo(tip,48);
    ctx.lineTo(tip-7*direction,42);
    ctx.moveTo(tip,48);
    ctx.lineTo(tip-7*direction,54);
    ctx.stroke();
  }
  for(const [n,color,y] of step===2?[[a,'#174eb1',111],[end,'#9c3219',28]]:[[a,'#174eb1',111]]){
    ctx.fillStyle=color;
    ctx.beginPath();
    ctx.arc(x(n),68,5,0,Math.PI*2);
    ctx.fill();
    ctx.fillText(fmt(n),x(n),y);
  }
  canvas.setAttribute('aria-label',tr('起點 ','Start ')+fmt(a)+(step===2?tr('，終點 ','; endpoint ')+fmt(end):''));
}
let expected;
function generate(){
  const roll=()=>Math.floor(Math.random()*13)-6;
  const a=roll(),b=roll(),c=roll(),level=el('level').selectedIndex;
  const op=level===0?'+':level===1?'−':Math.random()<.5?'+':'−';
  el('question').textContent=expression(a,op,b)+(level===2?' − '+term(c):'');
  expected=a+(op==='+'?b:-b)-(level===2?c:0);
  el('answer').value=el('feedback').textContent='';
}
el('next').onclick=()=>{step++;render();};
el('reset').onclick=el('a').onchange=el('b').onchange=el('op').onchange=()=>{step=0;render();};
el('new').onclick=el('level').onchange=generate;
el('check').onclick=()=>{
  el('feedback').textContent=el('answer').value!=='' && Number(el('answer').value)===expected ?
    tr('答對。','Correct.') : tr('先把減法改寫為加上相反數，再由左至右。','Rewrite subtraction as addition of the opposite, then work from left to right.');
};
el('lang').onchange=()=>{
  document.documentElement.lang=el('lang').selectedIndex===1?'en':'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node=>{node.textContent=tr(...node.dataset.t.split('|'));});
  el('feedback').textContent='';
  render();
};
window.addEventListener('resize',render);
generate();
el('lang').onchange();
