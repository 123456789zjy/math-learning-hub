(function(root){
  'use strict';
  const {install,drag,drop,number,x,signed,evidence}=root.S1Stories||require('./stories.js');
  const init=()=>({scene:'words',factor:4,constant:3,trial:0,scope:'',route:'divide',perimeter:29,
    rod:4,order:[],error:'',pick:'',method:'join'});
  const algebra=expr=>'<span class="math">'+expr+'</span>';
  const rods=[x,'2'+x+' + 1','2'+x+' + 3'];
  function model(s){
    const lengths=[s.rod,2*s.rod+1,2*s.rod+3];
    const t=s.trial,c=s.constant,m=s.factor;
    return {lengths,total:lengths.reduce((a,b)=>a+b,0),possible:lengths[0]+lengths[1]>lengths[2],
      whole:m*(c+2*t),part:m*c+2*t,root:[-20-m*c,2*m]};
  }
  function words(s,u){
    const {constant:c,factor:m,trial:t}=s;
    const {whole,part,root}=model(s);
    const base=c+' + 2'+x;
    const forms={left:m+'('+base+')',right:'('+base+') × '+m,part:m+' × '+base};
    const slot=key=>drop(key,algebra(forms[key])).replace('<button ','<button aria-pressed="'+(s.scope===key)+'" ');
    const value=s.scope==='part'?part:whole;
    const probe=t<0?'('+signed(t)+')':String(t);
    const outcome=s.scope?'<div class="s72-trial">'+u.math(forms[s.scope].replace(x,' × '+probe)+' = '+signed(value))+
      (s.scope==='part'?u.t('這次有幾份 2x？','How many copies of 2x are there?'):u.t('整組重複了幾次？','How many copies of the whole sum?'))+'</div>':'';
    const solve=s.route==='divide'?u.math(base+' = '+number(-20,m))+u.math('2'+x+' = '+number(-20-m*c,m)):
      u.math(m*c+' + '+2*m+x+' = −20')+u.math(2*m+x+' = '+signed(-20-m*c));
    return '<p class="s72-ask">'+u.t(c+' 與 2x 的和乘 '+m+'，得 −20。哪一部分要重複？',
      'Multiply the sum of '+c+' and 2x by '+m+' to get −20. Which part repeats?')+'</p>'+
      '<div class="s72-grid"><div class="s72-model"><div class="s72-row">'+
      drag('factor',algebra('× '+m),s.pick==='factor')+u.t('拖到或點選一種寫法','Drag to a form or select it')+'</div>'+
      '<div class="s72-row">'+slot('left')+slot('part')+slot('right')+'</div>'+
      '<div class="s72-copies">'+(s.scope?Array.from({length:m},()=>'<span>'+algebra(s.scope==='part'?c:base)+'</span>').join(' + ')+
        (s.scope==='part'?' + '+algebra('2'+x):''):'')+'</div>'+outcome+'</div>'+
      '<div class="s72-tools"><div class="s72-knobs">'+u.range('trial',['試代 x','Try x'],t,-15,15)+
      u.range('factor',['乘數','Multiplier'],m,2,6)+u.range('constant',['常數','Constant'],c,1,12)+'</div></div></div>'+
      '<div class="s72-reveal">'+u.reveal('contrast',['對照兩式','Compare'],['收起對照','Hide comparison'])+
      u.reveal('model-equation',['揭示方程','Reveal equation'],['隱藏方程','Hide equation'])+
      u.reveal('solution',['解與驗算','Solve and check'],['收起解法','Hide working'])+'</div>'+
      (u.visible('contrast')?evidence(u.math(forms.left+' = '+signed(whole)+'　　 '+forms.part+' = '+signed(part))+
        (whole===part?u.t('這次相同。換一個非零的試值呢？','They agree here. Try a non-zero value.'):
        u.t('只乘第一項會漏掉 '+(m-1)+' 份 2x。','Multiplying the first term alone misses '+(m-1)+' copies of 2x.'))):'')+
      (u.visible('model-equation')?evidence(u.math((s.scope==='right'?forms.right:forms.left)+' = −20')):'')+
      (u.visible('solution')?evidence('<div class="s72-top">'+u.button('route',['先除','Divide first'],'divide',s.route==='divide')+
        u.button('route',['先分配','Expand first'],'expand',s.route==='expand')+'</div>'+solve+
        u.math(x+' = '+number(...root))+u.math(m+'('+c+' + 2 × ('+number(...root)+')) = −20')):'');
  }
  function drawing(s,u,lengths,possible){
    const colors=['#08746c','#326bb2','#7952ac'];
    const used=s.order.reduce((sum,i)=>sum+lengths[i],0);
    const width=560/Math.max(s.perimeter,used);
    let from=20;
    let path='<path d="M20 18v12h'+s.perimeter*width+'v-12" fill="none" stroke="#65748b" stroke-width="2" stroke-dasharray="5 3"/>'+
      '<text x="'+(20+s.perimeter*width/2)+'" y="20" font-size="20" text-anchor="middle">'+s.perimeter+' cm</text>';
    for(const i of s.order){
      const w=lengths[i]*width;
      path+='<rect x="'+from+'" y="40" rx="3" width="'+w+'" height="16" fill="'+colors[i]+'"/>';
      from+=w;
    }
    if(s.order.length===3){
      // The two shorter rods meet only if their measured lengths allow it.
      const [a,b,c]=lengths, t=Math.min(450/c,113/a);
      const x0=300-c*t/2;
      const dx=possible?(a*a+c*c-b*b)/(2*c):a;
      const dy=Math.sqrt(Math.max(0,a*a-dx*dx));
      const pt=[x0+dx*t,210-dy*t];
      const segment=(i,start,end)=>'<line x1="'+start[0]+'" y1="'+start[1]+'" x2="'+end[0]+'" y2="'+end[1]+'" stroke="'+colors[i]+'" stroke-width="7" stroke-linecap="round"/>';
      const start=[x0,210],end=[x0+c*t,210];
      path+=segment(2,start,end)+segment(0,[x0,possible?210:196],possible?pt:[x0+a*t,196])+
        segment(1,possible?pt:[x0+(c-b)*t,196],[end[0],possible?210:196]);
    }
    return u.svg(path,['目標周界和試排的棒','Target perimeter and trial rods'],600,s.order.length===3?230:75);
  }
  function perimeter(s,u){
    const {lengths,total,possible}=model(s);
    const missing=rods.filter((_,i)=>!s.order.includes(i));
    const controls=rods.map((expr,i)=>drag('rod'+i,algebra(expr),s.pick==='rod'+i)).join('');
    const done=s.order.length===3;
    const statement=done?u.math(lengths.join(' + ')+' = '+total+' cm')+
      (possible?u.t('可以合攏。周界符合題意嗎？','The rods close. Does the perimeter fit?'):
       s.rod===2?u.t('兩短棒合起來剛好等於長棒，只能排成直線。','The two shorter rods exactly span the longest. They lie on a line.'):
        u.t('兩短棒接起來仍不夠長。','The shorter rods leave a gap.')):'';
    const diff=s.perimeter-4;
    const answer=number(diff,5);
    const eq=s.method==='join'?rods.map(v=>'('+v+')').join(' + ')+' = '+s.perimeter:
      s.perimeter+' − ('+rods[s.order[0]??0]+') = '+rods.filter((_,i)=>i!==(s.order[0]??0)).join(' + ');
    return '<p class="s72-ask">'+u.t('三枝棒的總長是 '+s.perimeter+' cm。求 x，並試試能否圍成三角形。',
      'Three rods have a total length of '+s.perimeter+' cm. Find x. Can they form a triangle?')+'</p>'+
      '<div class="s72-grid"><div class="s72-model">'+
      '<div class="s72-row s72-rods">'+controls+'</div>'+
      '<div class="s72-row">'+drop('tray',s.order.length?s.order.map(i=>algebra(rods[i])).join(' + '):
        u.t('把三枝棒逐枝拖到這裏','Drag each rod here'))+u.button('clear-rods',['拆開','Separate'])+'</div>'+
      '<div role="status" class="s72-error">'+(s.error?u.t('這一枝已經計過，還欠 ','Already counted. Still missing ')+
        (missing.length?missing.map(algebra).join(', '):u.t('0 枝','none')):'')+'</div>'+
      (s.order.length?drawing(s,u,lengths,possible):'')+statement+'</div><div class="s72-tools">'+
      '<div class="s72-knobs">'+u.range('rod',['試棒長 x（cm）','Trial x (cm)'],s.rod,1,15)+
      u.range('perimeter',['固定總長（cm）','Fixed total (cm)'],s.perimeter,9,79,5)+'</div>'+
      u.button('method',s.method==='join'?['先扣一枝','Subtract one first']:['三枝相加','Add all three'])+
      '<div class="s72-reveal">'+u.reveal('model-equation',['揭示方程','Reveal equation'],['收起方程','Hide equation'])+
      u.reveal('solution',['解與驗算','Solve and check'],['收起解法','Hide working'])+'</div></div></div>'+
      (u.visible('model-equation')?evidence(u.math(eq)):'')+
      (u.visible('solution')?evidence(u.math('5'+x+' + 4 = '+s.perimeter+'　　'+x+' = '+answer)+
        u.math([diff/5,2*diff/5+1,2*diff/5+3].join(' + ')+' = '+s.perimeter+' cm')+
        (diff>10?u.t('可合成三角形。','A triangle can be made.'):u.t('總長符合，仍無法圍成三角形。','The sum fits, but no triangle is possible.'))):'');
  }
  const activity=install(4,{title:['語句與周界','Grouping and perimeter'],initial:init,model,
    canDrop:(s,from,to)=>from==='factor'?['left','right','part'].includes(to):/^rod[012]$/.test(from)&&to==='tray',
    resultKeys:['contrast','model-equation','solution'],
    act(s,key,value){
      if(key==='place'){
        if(['left','right','part'].includes(value)&&(!s.pick||s.pick==='factor'))return {...s,scope:value};
        if(value!=='tray'||!/^rod[012]$/.test(s.pick))return s;
        const index=+s.pick[3];
        return s.order.includes(index)?{...s,error:'repeat'}:{...s,error:'',order:s.order.concat(index)};
      }
      if(key==='scene'||key==='route')return {...s,[key]:value};
      if(key==='method')return {...s,method:s.method==='join'?'subtract':'join'};
      if(key==='clear-rods')return {...s,order:[],error:''};
      if(['trial','constant','factor','rod','perimeter'].includes(key))return {...s,[key]:+value};
      return s;
    },
    render(s,u){
      return '<div class="s72-top">'+u.button('scene',['乘哪一組？','Which group?'],'words',s.scene==='words')+
        u.button('scene',['三枝棒','Three rods'],'perimeter',s.scene==='perimeter')+'</div>'+
        (s.scene==='words'?words(s,u):perimeter(s,u));
    }
  });
  if(typeof module!=='undefined'&&module.exports)module.exports=activity;
})(globalThis);
