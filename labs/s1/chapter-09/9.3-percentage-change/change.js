(function(root) {
  'use strict';
  const chapter = root.S1Labs?.[9] || require('../../../../assets/s1-chapter-09');
  const N = root.SchoolNumbers || require('../../../../assets/shared/number-engine');
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer');
  const {change, apply, divide, reverse} = chapter.model;
  const original = ['原值','Original'], current = ['新值','New value'], delta = ['變化量','Change'];
  const modes = [
    ['direct',['由前後數值求變化','Find the change']],
    ['apply',['由原值求新值','Find the new value']],
    ['reverse',['由新值反求原值','Work back from the new value']],
    ['delta',['由變化量反求原值','Work back from the change']]
  ];
  const numeric = ([n,d]) => Number(n)/Number(d);
  const fmt = n => String(n).replace(/^-/, '−');
  const signed = n => (n>0?'+':'') + fmt(n);
  const factor = p => '(1 '+(p<0?'−':'+')+' '+Math.abs(p)+'%)';
  function exact(f) {
    const k = N.scaledRounded(f,4);
    return N.same(f,N.frac(k,10000)) ? fmt(Number(k)/10000) : M.number(...f.map(Number));
  }
  function percent(f, sign = false) {
    const rounded = N.scaledRounded(f,1);
    return (N.same(f,N.frac(rounded,10))?'':'≈ ')+(sign?signed:fmt)(Number(rounded)/10)+'%';
  }
  const describe = (u,p) => {
    const amount = percent(N.frac(p[0]<0n?-p[0]:p[0],p[1]));
    return p[0]<0n ? u.t('跌幅 ','Decrease ')+amount :
      p[0]>0n ? u.t('升幅 ','Increase ')+amount : u.t('沒有變化','No change');
  };
  // Percentage changes are defined only with a positive starting value.
  function solve(s) {
    if (s.mode==='direct') {
      const {difference,fraction} = change(s.original,s.current);
      return {d:difference,rate:fraction && N.calc('×',fraction,N.frac(100))};
    }
    const multiplier = N.frac(100+s.p,100);
    if (s.mode==='apply') {
      return {a:N.frac(s.original),b:apply(s.original,multiplier),d:apply(s.original,N.frac(s.p,100))};
    }
    const byChange = s.mode==='delta';
    const a = byChange ? divide(s.delta,N.frac(s.p,100)) : reverse(s.current,s.p);
    if (!a) return {status:(byChange?s.delta:s.current)===0?'many':'none'};
    if (a[0]<=0n) return {status:'none'};
    return {a,b:N.calc('×',a,multiplier),d:N.calc('×',a,N.frac(s.p,100))};
  }
  function consecutive({original,p}) {
    const more = apply(original,N.frac(100+p,100));
    const loss = N.calc('×',more,N.frac(p,100));
    return {more,loss,final:N.calc('−',more,loss)};
  }

  // Each lane uses the same x coordinates for drawing and pointer capture.
  // Only its horizontal scale stretches. The outer SVG keeps text and grips in CSS pixels.
  const left=68, span=504, width=640;
  const xOf = (n,scale) => left+span*(n-scale[0])/(scale[1]-scale[0]);
  const horizontal = x => x/width*100+'%';
  const limits = {
    direct:{original:[0,240],current:[0,240]},
    apply:{original:[0,240],p:[-100,200]},
    reverse:{current:[0,240],p:[-100,200]},
    delta:{delta:[-240,240],p:[-100,200]},
    compare:{a:[1,240],b:[0,240],c:[1,240],d:[0,240]},
    successive:{original:[1,160],p:[0,100]}
  };
  function scaleFor(s) {
    // Never rescale from the value of the handle being dragged.
    if(s.mode==='delta')return [-240,240];
    if(s.mode==='successive')return [0,320];
    if(s.mode==='apply')return [0,240*Math.max(100,100+s.p)/100];
    return [0,240];
  }
  function act(s,key,v) {
    if(key==='mode' && modes.some(([id])=>id===v))return s.mode===v?s:{...s,mode:v};
    if(key==='swap' && s.mode==='direct' && s.original!==s.current)return {...s,original:s.current,current:s.original};
    if(key==='repurpose'){
      if(s.mode==='reverse')return {...s,mode:'delta',delta:(s.p<0?-1:1)*s.current};
      if(s.mode==='delta')return {...s,mode:'reverse',current:Math.abs(s.delta)};
    }
    const bounds=limits[s.mode][key];
    const n=Number(v);
    if(!Array.isArray(bounds)||!Number.isInteger(n)||n<bounds[0]||n>bounds[1]||s[key]===n)return s;
    return {...s,[key]:n};
  }
  const manual = {
    act, fromDragStart:true, resultKeys:['basis','calculation','align'],
    move(s,key,[x]){
      const bounds=limits[s.mode][key];
      if(!bounds||key==='p')return s;
      const [min,max]=scaleFor(s);
      return act(s,key,Math.min(bounds[1],Math.max(bounds[0],Math.round(min+(x-left)*(max-min)/span))));
    },
    dropAt(key,[x,y]){return x>=0 && x<=width && y>=-18 && y<=70;}
  };

  const ink = {start:'#08746c',end:'#305f9d',marked:'#99510d'};
  function handle(u,row,x,y,scale,bounds) {
    if(!row.key)return '';
    const [min,max]=bounds[row.key];
    const step=span/(scale[1]-scale[0]);
    return '<circle cx="'+horizontal(x)+'" cy="'+(y+26)+'" r="14" fill="'+ink[row.tone]+'" stroke="white" stroke-width="2"/>'+
      '<svg x="'+horizontal(x)+'" y="'+(y+26)+'" width="1" height="1" overflow="visible">'+
      '<path d="M-6 0 l3 -3 M-6 0 l3 3 M6 0 l-3 -3 M6 0 l-3 3" fill="none" stroke="white" stroke-linecap="round" stroke-width="2"/></svg>'+
      '<svg y="'+y+'" width="100%" height="52" viewBox="0 0 '+width+' 52" preserveAspectRatio="none">'+
      '<rect x="'+(x-66)+'" y="1" width="132" height="50" fill="transparent" tabindex="0" role="slider" '+
      'data-lab-point="'+row.key+'" data-x="'+x+'" data-y="26" data-step="'+step+'" aria-label="'+
      u.escape(u.t('拖動','Drag')+' '+u.text(row.name))+'" aria-valuemin="'+min+'" aria-valuemax="'+max+'" aria-valuenow="'+row.n+'"/></svg>';
  }
  function arrow(from,to,y) {
    if(from===to)return '';
    const d=Math.sign(to-from)*Math.min(8,Math.abs(to-from)*.45);
    return '<path data-percent-change d="M '+from+' '+y+' H '+to+' m '+(-d)+' -5 L '+to+' '+y+' l '+(-d)+' 5" stroke="'+ink.marked+
      '" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>';
  }
  function chart(u,s,rows,title,scale=scaleFor(s)) {
    const x = n=>xOf(n,scale);
    const line = (x1,y1,x2,y2,style='')=>'<line x1="'+horizontal(x1)+'" y1="'+y1+'" x2="'+horizontal(x2)+'" y2="'+y2+'" '+style+'/>';
    const label = (px,y,content,anchor,cls)=>'<text x="'+horizontal(px)+'" y="'+y+'" text-anchor="'+anchor+'" class="'+cls+'">'+u.escape(content)+'</text>';
    const h=86*rows.length+6;
    const grid=Array.from({length:9},(_,i)=>line(left+span*i/8,25,left+span*i/8,h-15,
      'stroke="#dbe5ee" stroke-dasharray="3 5"')).join('');
    const lanes=rows.map((row,i)=>{
      const y=86*i+23, a=x(0), b=x(row.n);
      const bar=(start,end,style)=>'<rect x="'+horizontal(Math.min(start,end))+'" y="'+(y+14)+'" width="'+
        horizontal(Math.abs(start-end))+'" height="24" '+style+'/>';
      const base = row.base==null?null:x(row.base);
      const paint = row.tone==='start'?'#9fdcd0':row.tone==='end'?'#b2d1f7':'#f8cf96';
      const band = row.unknown ? '' : bar(a,b,'data-quantity="'+row.n+'" fill="'+paint+'" stroke="'+ink[row.tone]+'" stroke-width="1.8"');
      const guide = base===null?'':(
        (base===b?'':bar(base,b,'fill="'+(base>b?'#fff6e3':'#ffe1b8')+'" stroke="'+ink.marked+'" stroke-width="2" stroke-dasharray="'+(base>b?'5 4':'none')+'"'))+
        line(base,y-50,base,y+44,'stroke="#674820" stroke-width="1.75" stroke-dasharray="4 4"')+
        '<svg y="'+(y+37)+'" width="100%" height="20" viewBox="0 0 '+width+' 20" preserveAspectRatio="none">'+arrow(base,b,10)+'</svg>');
      return '<g data-bar="'+(row.key||row.tone)+'">'+
        line(left,y+26,left+span,y+26,'stroke="#d7e2ed" stroke-width="2"')+
        line(a,y+8,a,y+43,'stroke="#697d90" stroke-width="2"')+band+guide+handle(u,row,b,y,scale,limits[s.mode])+
        (row.key==='delta'?label(width/2,y-4,'0','middle','s93-role'):'')+
        label(6,y-4,u.text(row.name),'start','s93-role')+
        label(width-6,y-4,row.value??fmt(row.n),'end','s93-number math-label')+'</g>';
    }).join('');
    return '<svg class="upper-diagram s93-chart" height="'+h+'" role="group" aria-label="'+u.escape(u.text(title))+'">'+grid+lanes+'</svg>';
  }
  const note = html=>'<div class="s93-note" data-lab-result>'+html+'</div>';
  const result = html=>'<div class="s93-result" data-lab-result>'+html+'</div>';
  function controls(u,s,pairs) {
    return pairs.map(([key,name])=>u.range(key,name,s[key],...limits[s.mode][key])).join('');
  }
  function workspace(u,question,figure,tools,actions,working) {
    return '<div class="s93"><div class="s93-board"><p>'+u.escape(question)+'</p>'+figure+
      '</div><div class="s93-tools">'+tools+'<div class="s93-actions">'+actions+'</div></div>'+
      (working?result(working):'')+'</div>';
  }
  const calculation = u=>u.reveal('calculation',['揭示計算','Show working'],['收起計算','Hide working']);
  const basis = u=>u.reveal('basis',['標出基準與變化','Mark base and change'],['收起標記','Hide marks']);
  const start = (n,key='original',name=original)=>({n,key,name,tone:'start'});
  const end = (n,key='current',name=current)=>({n,key,name,tone:'end'});
  function rawPair(s,u) {
    const {d,rate}=solve(s), show=u.visible('basis');
    const a=start(s.original), b=end(s.current);
    if(show) {
      if(s.original)a.value=s.original+'  ·  100%';
      b.base=s.original;
    }
    let figure=chart(u,s,[a,b],['比較前後數值','Compare the two values']);
    if(show)figure+=note(u.t('變化量為 '+signed(d)+'。','The change is '+signed(d)+'.')+' '+
      (s.original?u.t('以原值 '+s.original+' 作基準。','Use '+s.original+' as the base.'):u.t('原值為零。','The base is zero.')));
    let working='';
    if(u.visible('calculation')) {
      working=u.math(s.current+' − '+s.original+' = '+signed(d))+
        (rate?u.math(M.fraction(signed(d),s.original)+' × 100% '+(percent(rate).startsWith('≈')?'':'= ')+percent(rate,true))+
          '<strong>'+describe(u,rate)+'</strong>':u.t('原值是 0，不能除以 0，百分變化沒有定義。','The original is 0. Division by zero makes the percentage change undefined.'));
    }
    return {figure,working};
  }
  function forward(s,u) {
    const {d,b}=solve(s), show=u.visible('basis'), calc=u.visible('calculation');
    const a=start(s.original), next=end(numeric(b),null);
    if(show&&s.original)a.value=s.original+'  ·  100%';
    if(show)next.base=s.original;
    next.unknown=!show&&!calc;
    next.value=calc?exact(b):'?';
    let figure=chart(u,s,[a,next],['變化後的數量','After the change']);
    if(show)figure+=note(s.original ? u.t('變化量為 ','The change is ')+signed(numeric(d))+
      ' · '+u.t('新值佔原值 ','New value as a share of the original ')+(100+s.p)+'%' :
      u.t('零長度無法作百分比較。','A zero length cannot serve as the base.'));
    const working=calc?u.math(s.original+' × '+(s.p<0?'('+fmt(s.p)+'%)':s.p+'%')+' = '+signed(numeric(d)))+
      u.math(s.original+' × '+factor(s.p)+' = '+exact(b))+
      (s.original===0?u.t('把 0 乘任何倍率仍是 0。不能由兩個 0 求百分變化。','Scaling zero gives zero. Two zeros cannot determine a percentage change.'):
        s.p<0?u.t('減少量為 ','Decrease by ')+fmt(-numeric(d)):u.t('新值佔原值 '+(100+s.p)+'%。','The new value is '+(100+s.p)+'% of the original.')):'';
    return {figure,working};
  }
  function boundary(u,s,status) {
    if (s.mode==='delta') {
      if(status==='many')return u.t('原值 40 或 80 不變，變化量和百分變化都為 0。原值不唯一。','Both 40 and 80 can stay unchanged. Zero change at 0% does not determine the original.');
      return u.t('正原值的變化量和百分變化必須同號，或同為 0。沒有符合的原值。','For a positive original the change and its rate must have the same sign or both be zero. No solution.');
    }
    if(status==='many')return u.t('40 和 80 各減少 100% 都是 0。原值不唯一。','Both 40 and 80 fall to 0 after a 100% decrease. There is no unique original.');
    return s.p===-100?u.t('減少 100% 後必為 0。新值非零，無解。','A 100% decrease leaves zero. A nonzero result is impossible.'):
      u.t('仍有部分保留，新值卻是 0，沒有符合的正原值。','A positive share of a positive original cannot be zero. No solution.');
  }
  function backward(s,u) {
    const {status,a,b}=solve(s), byChange=s.mode==='delta';
    const known=byChange?{key:'delta',n:s.delta,name:delta,value:signed(s.delta),tone:'marked'}:end(s.current);
    const diagram=chart(u,s,[known],['已知量','Given quantity']);
    const ask=byChange?Math.abs(s.p):100+s.p;
    const share=byChange?Math.abs(s.delta):s.current;
    const show=u.visible('basis'), calc=u.visible('calculation');
    let figure=diagram, working='';
    if((show||calc)&&status)return {figure:diagram+note(boundary(u,s,status)),working};
    if(show){
      const first=start(100,null),second=end(100+s.p,null);
      first.value='100%';
      second.value=(100+s.p)+'%';
      second.base=100;
      figure+=note(u.t('換用百分尺','Percentage scale')+' · '+
        (byChange?u.t('變化段的長度','Change segment'):u.t('新值全長','Whole new bar'))+' '+share+' ↔ '+ask+'%')+
        chart(u,s,[first,second],['原值與新值所佔百分比','Original and new percentages'],[0,Math.max(100,100+s.p)]);
    }
    if(calc) {
      const equation=byChange?share+' ÷ '+ask+'%':share+' ÷ '+factor(s.p);
      working=u.math(equation+' = '+exact(a))+
        u.math(exact(a)+' × '+factor(s.p)+' = '+exact(b))+
        '<strong>'+u.t('原值','Original')+' <span class="math">'+exact(a)+'</span> · '+u.t('新值','New value')+' <span class="math">'+exact(b)+'</span></strong>';
    }
    return {figure,working};
  }
  const transition = {
    ...manual, title:['原值與變化','Base and change'],
    initial:()=>({mode:'direct',original:80,current:102,p:25,delta:24}),
    render(s,u){
      const byChange=s.mode==='delta',direct=s.mode==='direct',givenOriginal=s.mode==='apply';
      const {figure,working}=direct?rawPair(s,u):givenOriginal?forward(s,u):backward(s,u);
      const question=direct?u.t('拖動端點。對調前後，百分變化只會換正負號嗎？','Drag the ends. If you swap the values, does only the sign change?'):
        givenOriginal?u.t('哪一段表示變化量？新值是多少？','Which part shows the change? What is the new value?'):
        byChange?u.t('已知變化量，它佔原值多少？原值和新值是多少？','What share of the original changed? Find both values.'):
        u.t('新值佔原值多少？怎樣找回原值？','What share does the new value represent? Recover the original.');
      const pairs=direct?[['original',original],['current',current]]:
        [givenOriginal?['original',original]:byChange?['delta',delta]:['current',current],['p',['百分變化 (%)','Signed change (%)']]];
      return workspace(u,question,figure,
        u.select('mode',['探究問題','Question'],s.mode,modes)+controls(u,s,pairs),
        (direct?u.button('swap',['對調前後','Swap values']):givenOriginal?'':u.button('repurpose',byChange?
          ['把 '+Math.abs(s.delta)+' 改作新值','Use '+Math.abs(s.delta)+' as the new value']:
          ['把 '+s.current+' 改作增減量','Use '+s.current+' as the amount changed']))+basis(u)+calculation(u),working);
    }
  };
  const comparison = {
    ...manual, title:['比較兩組','Compare two changes'],
    initial:()=>({mode:'compare',a:40,b:60,c:120,d:150}),
    render(s,u) {
      const aligned=u.visible('align'),show=u.visible('basis'),calc=u.visible('calculation');
      const scale=aligned?[0,Math.max(1,s.b/s.a,s.d/s.c)]:scaleFor(s);
      const pairs=[],work=[];
      const group=(key,next,name)=>{
        const before=[name[0]+'原值',name[1]+' original'],after=[name[0]+'新值',name[1]+' new'];
        pairs.push([key,before],[next,after]);
        const {d,rate}=solve({mode:'direct',original:s[key],current:s[next]});
        const a=start(aligned?1:s[key],aligned?null:key,before);
        const b=end(aligned?s[next]/s[key]:s[next],aligned?null:next,after);
        a.value=s[key]+(aligned?'  ·  100%':'');
        b.value=fmt(s[next]);
        if(show||aligned)b.base=a.n;
        if(calc)work.push('<div><strong>'+u.text(name)+' · '+describe(u,rate)+'</strong>'+
          u.math(M.fraction(s[next]+' − '+s[key],s[key])+' × 100% '+
            (percent(rate).startsWith('≈')?'':'= ')+percent(rate,true))+'</div>');
        return chart(u,s,[a,b],name,scale)+(show?note(u.text(name)+' · '+u.text(delta)+' '+signed(d)):'');
      };
      const figure='<div class="s93-compare" data-scale="'+(aligned?'relative':'absolute')+'">'+
        '<div class="s93-scale"'+(aligned?' data-lab-result':'')+'>'+(aligned?u.t('原值對齊 100% · 兩組各用自己的原值','Each original is scaled to 100%'):
          u.t('相同單位 · 拖動四個端點','Same units · Drag any of the four ends'))+'</div>'+
        group('a','b',['甲','A'])+group('c','d',['乙','B'])+'</div>';
      return workspace(u,u.t('變化量相同，百分變化也會相同嗎？','Does the same change mean the same percentage change?'),figure,
        controls(u,s,pairs),u.reveal('basis',['標出差額','Mark differences'],['收起差額','Hide differences'])+
        u.reveal('align',['對齊 100%','Align at 100%'],['回到同一把尺','Restore common scale'])+calculation(u),work.join(''));
    }
  };
  const successive = {
    ...manual, title:['同率先加後減','Increase then decrease'],
    initial:()=>({mode:'successive',original:100,p:30}),
    render(s,u) {
      const show=u.visible('basis'),calc=u.visible('calculation');
      const {more,loss,final}=consecutive(s);
      const a=start(s.original),b=end(numeric(more),null,['增加後','After increase']);
      const last=end(numeric(final),null,['減少後','After decrease']);
      b.unknown=!show&&!calc;
      b.value=b.unknown?'?':exact(more);
      last.unknown=!calc;
      last.value=calc?exact(final):'?';
      if(show||calc)b.base=a.n;
      if(calc)last.base=b.n;
      const figure=chart(u,s,[a,b,last],['連續兩次變化','Two successive changes'])+
        (show||calc?note(u.t('第二次以 '+exact(more)+' 作基準。','The second base is '+exact(more)+'.')):'');
      const working=calc?u.math(s.original+' × '+factor(s.p)+' = '+exact(more))+
        u.math(exact(more)+' − '+exact(loss)+' = '+exact(final))+
        '<strong>'+u.t('第二次減去 ','Second decrease ')+'<span class="math">'+exact(loss)+' = '+exact(more)+' × '+s.p+'%</span></strong>':'';
      return workspace(u,u.t('同樣的百分率，先加後減會回到起點嗎？','Will an increase and decrease at the same rate cancel?'),figure,
        controls(u,s,[['original',original],['p',['兩次幅度 (%)','Rate each time (%)']]]),
        u.reveal('basis',['揭示第一步','Show first step'],['收起第一步','Hide first step'])+calculation(u),working);
    }
  };
  chapter.sections[2].modules=[transition,comparison,successive];
  if(typeof module!=='undefined')module.exports={solve,consecutive,scaleFor,xOf,transition,comparison,successive};
})(globalThis);
