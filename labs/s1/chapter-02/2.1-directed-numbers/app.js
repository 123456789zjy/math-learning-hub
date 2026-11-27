const el = id => document.getElementById(id);
const tr = (zh,en) => [zh,en,zh + ' / ' + en][el('lang').selectedIndex];
const fmt = n => String(n).replace('-', '−');
const compare = (a,b) => a < b ? '<' : a > b ? '>' : '=';
let revealed = false, quiz;
function draw() {
  const mode = el('mode').selectedIndex;
  const a = Number(el('point').value);
  const b = mode === 2 ? -a : -2;
  const canvas = el('diagram');
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  const scale = devicePixelRatio || 1;
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale,scale);
  ctx.font = '14px system-ui';
  ctx.textAlign = 'center';
  const x = n => 22 + (n+5)*(width-44)/10;
  const y = n => 110 - n*18;
  ctx.strokeStyle = '#546982';
  ctx.beginPath();
  if (mode === 0) {
    ctx.moveTo(width/2,20);
    ctx.lineTo(width/2,200);
  } else {
    ctx.moveTo(15,110);
    ctx.lineTo(width-15,110);
  }
  ctx.stroke();
  for(let n=-5;n<=5;n++){
    ctx.fillStyle = '#18273d';
    if(mode === 0) ctx.fillText(fmt(n),width/2-24,y(n)+5);
    else {
      ctx.fillRect(x(n),104,1,12);
      ctx.fillText(fmt(n),x(n),138);
    }
  }
  function marker(n,label,color,offset){
    const px = mode === 0 ? width/2 : x(n);
    const py = mode === 0 ? y(n) : 110;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(px,py,7,0,Math.PI*2);
    ctx.fill();
    ctx.fillText(label+' = '+fmt(n),Math.max(29,Math.min(width-29,px+(mode===0?38:0))),py+offset);
  }
  marker(a,'A','#174eb1',mode===0?5:-18);
  if(mode===1 || (mode===2 && revealed)) marker(b,'B','#9c3219',50);
  canvas.setAttribute('aria-label', 'A = '+fmt(a)+(mode===1 || (mode===2 && revealed)?', B = '+fmt(b):''));
  const messages = [
    a === 0 ? tr('0 是地面層。','0 is ground level.') :
      tr('距地面 '+Math.abs(a)+' 層，方向向'+(a<0?'下。':'上。'),
        Math.abs(a)+' floors '+(a<0?'below':'above')+' ground level.'),
    fmt(a)+' '+compare(a,b)+' '+fmt(b)+'。 '+tr('數線上右方的數較大。','The number farther right is greater.'),
    fmt(a)+' ↔ '+fmt(b)+'。 '+tr('兩點距零都是 '+Math.abs(a)+'。','Both points are '+Math.abs(a)+' units from zero.')
  ];
  el('explanation').textContent = revealed ? messages[mode] : '';
}
const roll = n => Math.floor(Math.random()*n);
function newQuiz(){
  const level = el('level').selectedIndex;
  const a = roll(21)/2-5, b = roll(21)/2-5, c = roll(21)/2-5;
  if(level===0){
    const n = roll(5)+1, sign = roll(2)?1:-1;
    quiz={prompt:()=>tr('地面'+(sign<0?'下':'上')+' '+n+' 層','Floor '+n+' '+(sign<0?'below':'above')+' ground'), options:[fmt(-n),'0',fmt(n)], answer:fmt(sign*n)};
  } else if(level===1){
    quiz={prompt:()=>fmt(a)+' □ '+fmt(b),options:['<','=','>'],answer:compare(a,b)};
  } else {
    const sorted=[a,b,c].sort((x,y)=>x-y);
    const order=values=>values.map(fmt).join(', ');
    quiz={prompt:()=>tr('由小至大排列 ','Order from least to greatest: ')+order([a,b,c]),options:[...new Set([order(sorted),order([...sorted].reverse()),order([sorted[1],sorted[0],sorted[2]])])],answer:order(sorted)};
    for(let i=quiz.options.length-1;i>0;i--){
      const j=roll(i+1);
      [quiz.options[i],quiz.options[j]]=[quiz.options[j],quiz.options[i]];
    }
  }
  showQuiz();
}
function showQuiz(){
  el('question').textContent=quiz.prompt();
  el('feedback').textContent='';
  el('choices').replaceChildren(...quiz.options.map(option=>{
    const button=document.createElement('button');
    button.textContent=option;
    button.onclick=()=>{el('feedback').textContent=option===quiz.answer?tr('答對。','Correct.'):tr('再看看零點與方向。','Check the zero point and direction.');};
    return button;
  }));
}
el('mode').onchange=()=>{
  const mode=el('mode').selectedIndex;
  el('point').step=mode===0?'1':'.5';
  el('point').value=[-2,-4,-3.5][mode];
  revealed=false;
  draw();
};
el('point').oninput=draw;
el('reveal').onclick=()=>{revealed=!revealed;draw();};
el('new').onclick=el('level').onchange=newQuiz;
el('lang').onchange=()=>{
  document.documentElement.lang=el('lang').selectedIndex===1?'en':'zh-Hant';
  document.querySelectorAll('[data-t]').forEach(node=>{node.textContent=tr(...node.dataset.t.split('|'));});
  draw();
  showQuiz();
};
window.addEventListener('resize',draw);
newQuiz();
el('mode').onchange();
el('lang').onchange();
