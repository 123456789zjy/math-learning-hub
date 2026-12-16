(function(root){
  'use strict';
  const {install,drag,drop,x,signed,offset,evidence,number}=root.S1Stories||require('./stories.js');
  const series=[['all',['連續整數','Integers']],['odd',['連續奇數','Odd integers']],['even',['連續偶數','Even integers']]];
  const initial=()=>({scene:'sum',series:'all',n:3,total:15,anchor:0,spacing:1,
    flip:false,delta:8,trial:4,extra:'',multiply:'',pick:''});
  const count=s=>s.scene==='sum'?s.n:2;
  const gap=s=>s.series==='all'?1:2;
  function sequence(s){
    // Work in units of 1/n until the divisibility and parity tests have passed.
    const first=s.total-s.spacing*s.n*(s.n-1)/2;
    const values=Array.from({length:s.n},(_,i)=>first+i*s.n*s.spacing);
    const whole=first%s.n===0, parity=whole&&(s.series==='all'||Math.abs(first/s.n%2)===(s.series==='odd'?1:0));
    return {values,whole,parity,valid:parity&&gap(s)===s.spacing};
  }
  const plain=(n)=>n===0?'x':'x'+(n<0?' − ':' + ')+Math.abs(n);
  const ask=(s,u)=>s.scene==='sum'?
    u.t(s.n+' 個'+series.find(row=>row[0]===s.series)[1][0]+'的和是 '+signed(s.total)+'。最小的數是多少？',
      'The sum of '+s.n+' consecutive '+series.find(row=>row[0]===s.series)[1][1].toLowerCase()+' is '+signed(s.total)+'. Find the least number.'):
    s.flip?u.t('兩個連續整數，較大數減 '+s.delta+' 等於較小數的一半。求較大數。',
      'Subtract '+s.delta+' from the larger of two consecutive integers to get half the smaller. Find the larger.'):
      u.t('兩個連續整數，較小數加 '+s.delta+' 等於較大數的兩倍。求較小數。',
        'Add '+s.delta+' to the smaller of two consecutive integers to get twice the larger. Find the smaller.');
  function line(s,u){
    const n=count(s),step=s.scene==='sum'?s.spacing:1;
    const ticks=Array.from({length:7},(_,i)=>'<span style="left:'+(5+i*15)+'%"></span>').join('');
    const points=Array.from({length:n},(_,i)=>{
      const label=u.visible('offsets')?plain((i-s.anchor)*step):s.anchor===i?'x':String.fromCharCode(65+i);
      return '<button type="button" class="s72-point" data-lab-action="anchor" data-value="'+i+
        '" data-receiver="p'+i+'" '+(i===s.anchor?'data-object="unknown" ':'')+'aria-pressed="'+(i===s.anchor)+
        '" aria-label="'+u.t('將第 '+(i+1)+' 個數設為 x','Set number '+(i+1)+' as x')+'" style="left:'+
        (50+(i*step-Math.ceil((n-1)*step/2))*15)+'%"><span class="math" data-number-line-label>'+
        label.replace('x',x)+'</span></button>';
    }).join('');
    return '<div class="s72-axis"><div class="s72-ticks">'+ticks+'</div>'+points+'</div>'+
      '<div class="s72-key">'+u.t('拖動或點選數點設定','Drag or tap a point to set')+' '+x+
      ' <span>'+u.t('每小格代表 1','One unit per tick')+'</span></div>';
  }
  function sumView(s,u){
    const {values,whole,parity,valid}=sequence(s);
    const dx=values.map((_,i)=>(i-s.anchor)*s.spacing);
    const eq=dx.map(v=>v?'('+offset(v)+')':x).join(' + ')+' = '+signed(s.total);
    const explanation=valid?u.t('最小的數是 ','Least number ')+number(values[0],s.n):
      !whole?u.t('總和符合，但各數不是整數。','The sum fits, but these are not integers.'):
      s.spacing!==gap(s)?u.t('檢查間距。每對相鄰的數應相差 ','Check the gap. Adjacent numbers should differ by ')+gap(s):
      !parity?u.t('間距正確，但這組數的奇偶性不符。','The gap fits. The numbers have the wrong parity.'):'';
    return '<div class="s72-grid"><div class="s72-model">'+line(s,u)+
      '<div class="s72-knobs s72-space">'+u.range('spacing',['試調相鄰間距','Trial gap'],s.spacing,1,2)+'</div></div>'+
      '<div class="s72-tools"><div class="s72-top">'+u.select('series',['類別','Type'],s.series,series)+
      u.select('n',['個數','Count'],s.n,[[2,'2'],[3,'3']])+'</div><div class="s72-knobs">'+
      u.range('total',['固定總和','Fixed sum'],s.total,-90,510)+'</div><p class="lab-caption">'+
      u.t('換一個位置設為未知數，最小的數會改變嗎？','Will the least number change when the unknown moves?')+'</p></div></div>'+
      controls(u,s.n===3?['揭示三個數','Reveal the three numbers']:['揭示兩個數','Reveal both numbers'],
        s.n===3?['隱藏三個數','Hide the three numbers']:['隱藏兩個數','Hide both numbers'])+
      (u.visible('model-equation')?evidence(u.math(eq)+u.math(s.n+x+' = '+signed(s.total-dx.reduce((a,b)=>a+b)))):'')+
      (u.visible('numbers')?evidence((valid?'':u.t('按試調間距所得的候選數','Candidates at this trial gap'))+
        u.math(values.map(v=>number(v,s.n)).join(', '))+
        '<div class="'+(valid?'':'s72-error')+'">'+explanation+'</div>'):'');
  }
  function controls(u,show,hide){
    return '<div class="s72-reveal">'+u.reveal('offsets',['代數標記','Label terms'],['隱藏標記','Hide labels'])+
      u.reveal('model-equation',['揭示方程','Reveal equation'],['隱藏方程','Hide equation'])+
      u.reveal('numbers',show,hide)+'</div>';
  }
  function changeView(s,u){
    const term=i=>offset(i-s.anchor), a=s.flip?1:0,b=1-a,d=s.delta;
    const suffix=(s.flip?' − ':' + ')+d;
    const [l,r]=[s.trial,s.trial+1];
    const factor=s.flip?'÷ 2':'× 2';
    const group=expr=>s.flip?'('+expr+') ÷ 2':'2('+expr+')';
    const equation=term(a)+suffix+' = '+group(term(b));
    const root=s.flip?2*(d-1):d-2;
    const val=i=>i?r:l;
    const part=(k,i)=>s[k]===String(i);
    const slot=i=>drop(String(i),'<span>'+u.t(i?'較大數':'較小數',i?'Larger':'Smaller')+'</span><span class="math">'+
      (part('multiply',i)?group(signed(val(i))):signed(val(i)))+(part('extra',i)?suffix:'')+'</span>');
    const assembled=s.extra!==''&&s.multiply!=='';
    const proper=part('extra',a)&&part('multiply',b);
    const left=val(a)+(s.flip?-d:d),right=s.flip?l/2:2*r;
    const result=proper?u.math(signed(left)+' '+(left===right?'=':left>right?'&gt;':'&lt;')+' '+signed(right))+
      (left===right?u.t('兩邊相等。','Both sides agree.'):u.t('再沿數線試另一對數。','Try another pair.')):
      u.t('再讀比較句。哪一個數要先加減？','Read the comparison again. Which number changes by addition or subtraction?');
    return '<div class="s72-grid"><div class="s72-model">'+line(s,u)+
      '<div class="s72-row">'+drag('extra',suffix,s.pick==='extra')+drag('multiply',factor,s.pick==='multiply')+
      '<span>'+u.t('拖到對應的數','Move each operation to a number')+'</span></div>'+
      '<div class="s72-row s72-slots">'+slot(0)+slot(1)+'</div>'+
      (assembled?'<div aria-live="polite">'+result+'</div>':'')+'</div><div class="s72-tools">'+
      u.button('flip',s.flip?['改為加與倍數','Add and double']:['改為減與一半','Subtract and halve'])+
      '<div class="s72-knobs">'+u.range('delta',['增減量','Change'],d,2,40)+
      u.range('trial',['試較小數','Try the smaller number'],l,0,80)+'</div></div></div>'+
      controls(u,['揭示答案','Reveal answer'],['隱藏答案','Hide answer'])+
      (u.visible('model-equation')?evidence(u.math(equation)+(!s.flip&&s.anchor===0?
        u.t('若只把前一個數加倍，少算了多少？','What is lost when only the first number is doubled?')+
        u.math('2('+l+' + 1) = '+2*r+'　≠　2 × '+l+' + 1 = '+(2*l+1)) :'')):'')+
      (u.visible('numbers')?evidence(u.math(x+' = '+(root+s.anchor))+
        u.t(s.flip?'較大數為 ':'較小數為 ',s.flip?'Larger number ':'Smaller number ')+(root+a)+
        u.math((root+a)+suffix+' = '+(s.flip?root/2:2*(root+1)))):'');
  }
  function act(s,key,value){
    if(key==='scene')return {...s,scene:value,anchor:0,extra:'',multiply:''};
    if(key==='place'){
      if(s.pick==='unknown'&&/^p[0-2]$/.test(value))return act(s,'anchor',value[1]);
      if(['extra','multiply'].includes(s.pick)&&/^[01]$/.test(value))return {...s,[s.pick]:value};
      return s;
    }
    if(key==='anchor')return +value<count(s)&&+value!==s.anchor?{...s,anchor:+value}:s;
    if(key==='series')return {...s,series:value,spacing:value==='all'?1:2};
    if(key==='n')return {...s,n:+value,anchor:Math.min(s.anchor,+value-1)};
    if(key==='flip')return {...s,flip:!s.flip,extra:'',multiply:''};
    return ['spacing','trial','total','delta'].includes(key)?{...s,[key]:+value}:s;
  }
  const activity=install(0,{initial,act,sequence,resultKeys:['numbers','model-equation','offsets'],
    canDrop:(s,from,to)=>from==='unknown'?/^p[012]$/.test(to):['extra','multiply'].includes(from)&&/^[01]$/.test(to),
    render(s,u){
      return '<div class="s72-top">'+u.button('scene',['固定總和','Fixed sum'],'sum',s.scene==='sum')+
        u.button('scene',['加減與倍數','Operations and multiples'],'change',s.scene==='change')+'</div>'+
        '<p class="s72-ask">'+ask(s,u)+'</p>'+(s.scene==='sum'?sumView(s,u):changeView(s,u));
    }
  });
  if(typeof module!=='undefined'&&module.exports)module.exports=activity;
})(globalThis);
