(function(root){
  'use strict';
  const N=root.SchoolNumbers,G=root.S1Planar,M=root.MathRenderer;
  const f=N.frac,add=(a,b)=>N.calc('+',a,b),sub=(a,b)=>N.calc('−',a,b),mul=(a,b)=>N.calc('×',a,b),div=(a,b)=>N.calc('÷',a,b);
  const hundred=f(100),one=f(1),zero=f(0);
  const multiplier=r=>f(100+r,100);
  const delta=(q,r)=>mul(q,f(r,100));
  const grow=(q,r)=>mul(q,multiplier(r));
  const net=(a,b)=>a[0]===0n?null:mul(div(sub(b,a),a),hundred);
  const val=q=>Number(q[0])/Number(q[1]);
  function exact(q){
    const [num,den]=q;if(den===1n)return String(num);
    let d=den;
    while(d%2n===0n)d/=2n;
    while(d%5n===0n)d/=5n;
    if(d!==1n)return num+'/'+den;
    const n=num<0n?-num:num;let r=n%den,s=(num<0n?'-':'')+(n/den)+'.';
    while(r){r*=10n;s+=r/den;r%=den;}
    return s;
  }
  const normal=s=>String(s).replace(/-/g,'−');
  const txt=q=>normal(exact(q));
  const signed=q=>(q[0]>0n?'+':'')+txt(q);
  const rateText=r=>(r>0?'+':'')+normal(r)+'%';
  const ratio=r=>normal(exact(multiplier(r)));
  const index=(n,lo,hi)=>Number.isInteger(Number(n))&&n!==''&&Number(n)>=lo&&Number(n)<=hi;
  const caption=s=>'<p class="lab-caption">'+s+'</p>';
  const buttons=(...xs)=>G.actions(xs.join(''));
  const evidence=(key,s)=>'<div data-lab-result data-percent-evidence="'+key+'">'+s+'</div>';
  const chip=(id,s,active)=>'<button type="button" data-lab-action="pick" data-value="'+id+'" data-object="'+id+'" style="touch-action:none" aria-pressed="'+(active===id)+'">'+s+'</button>';
  // WebKit lays out the popup list at its widest bilingual option, beyond the closed control.
  const select=(u,...args)=>u.select(...args).replace('<label>', '<label style="min-width:0;overflow:hidden;padding:2px">');
  const socket=(id,s)=>'<button type="button" data-receiver="'+id+'" data-lab-action="socket" data-value="'+id+'">'+s+'</button>';
  const resetChain=()=>({mode:'chain',stock:160,part:120,rates:[25,-20],slots:[null,null],base:'previous',selected:null});
  function chainModel(s){
    const original=f(s.stock), part=f(s.part), remainder=sub(original,part);
    const rates=s.slots.map(id=>id===null?null:s.rates[id]);
    if(s.mode==='parts'){
      const base=[part,remainder],changes=base.map((v,j)=>rates[j]===null?null:delta(v,rates[j]));
      const after=changes.map((d,j)=>d?add(base[j],d):null);
      const final=after.every(Boolean)?add(...after):null;
      return {original,base,changes,after,final,net:final?net(original,final):null};
    }
    const first=rates[0]===null?null:grow(original,rates[0]);
    const second=first&&rates[1]!==null?grow(first,rates[1]):null;
    const claim=first&&rates[1]!==null?add(first,delta(s.base==='original'?original:first,rates[1])):null;
    return {original,base:[original,first],changes:[first?sub(first,original):null,second?sub(second,first):null],
      after:[first,second],final:second,net:second?net(original,second):null,claim};
  }
  const colors=['#177b73','#396ba5','#956023'];
  const W=370,left=22,right=348,drawWidth=right-left;
  function label(x,y,s,align='start',size=16,color='#20384c'){
    return '<text x="'+x+'" y="'+y+'" font-family="var(--font-math)" font-size="'+size+'" text-anchor="'+align+'" fill="'+color+'">'+M.escape(s)+'</text>';
  }
  function knob(x,y,key,text,color=colors[0],step=4){
    return '<g tabindex="0" role="button" aria-label="'+M.escape(text)+'" data-lab-point="'+key+'" data-x="'+x+'" data-y="'+y+'" data-step="'+step+'" style="touch-action:none;cursor:grab"><circle cx="'+x+'" cy="'+y+'" r="21" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="8" fill="'+color+'" stroke="white" stroke-width="2"/></g>';
  }
  const splitWidth=s=>drawWidth/(1+Math.max(0,...s.rates)/100);
  function stockChart(s,g,u){
    const parts=s.mode==='parts', results=u.visible('total'), traces=u.visible('basis');
    const peakFactor=(1+Math.max(0,s.rates[0])/100)*(1+Math.max(0,s.rates[1])/100);
    const width=q=>Math.max(0,drawWidth*val(q)/(s.stock*peakFactor));
    let body='<rect width="370" height="'+(parts?170:205)+'" rx="14" fill="#f4f8fa"/>';
    if(parts){
      const scale=splitWidth(s)/s.stock,end=left+scale*s.part,originalEnd=left+s.stock*scale;
      body+=label(left,26,u.t('原有庫存','Original stock'))+label(right,26,s.stock,'end');
      body+='<rect x="'+left+'" y="43" width="'+(end-left)+'" height="25" fill="'+colors[0]+'"/><rect x="'+end+'" y="43" width="'+(originalEnd-end)+'" height="25" fill="'+colors[1]+'"/>'+
        label(left,99,'A · '+s.part)+label(right,99,'B · '+(s.stock-s.part),'end')+
        knob(end,56,'divider',u.t('調整 A 及 B 的分界','Move the divider between A and B'));
      if(results&&g.final){
        const a=scale*val(g.after[0]),b=scale*val(g.after[1]);
        body+='<g data-lab-result>'+label(left,130,u.t('新總量','New total')+' · '+txt(g.final))+
          '<rect x="'+left+'" y="140" width="'+a+'" height="16" fill="'+colors[0]+'"/><rect x="'+(left+a)+'" y="140" width="'+b+'" height="16" fill="'+colors[1]+'"/></g>';
      }
    }else{
      const rect=(q,y,color)=>'<rect x="'+left+'" y="'+y+'" width="'+width(q)+'" height="12" rx="4" fill="'+color+'"/>';
      body+=label(left,25,u.t('原有庫存','Original stock')+' · '+s.stock)+rect(g.original,36,colors[0]);
      for(let j=0;j<2;j++){
        const y=92+64*j,rate=s.slots[j]===null?'□':rateText(s.rates[s.slots[j]]);
        body+=label(left,y-10,u.t('階段 ','Stage ')+(j+1)+' · '+rate);
        if(g.after[j] && (j===0?traces:results))body+='<g data-lab-result>'+rect(g.after[j],y,colors[j+1])+label(right,y-10,txt(g.after[j]),'end')+'</g>';
        else body+='<line x1="'+left+'" x2="'+right+'" y1="'+(y+6)+'" y2="'+(y+6)+'" stroke="#b4c8ce" stroke-dasharray="4 5"/>';
      }
    }
    return u.svg(body,parts?['庫存組別分界','Stock group divider']:['分階段調整庫存','Stock adjusted in stages'],W,parts?170:205,parts?'group':'img');
  }
  function attach(s,source,to){
    const id=['R0','R1'].indexOf(source),dst=['S0','S1'].indexOf(to);
    if(id<0||dst<0)return s;
    const slots=s.slots.slice(),from=slots.indexOf(id);
    if(from!==-1)slots[from]=slots[dst];slots[dst]=id;
    return {...s,slots,selected:null};
  }
  const changes={
    title:['百分率作用在哪個量？','Which amount does the rate act on?'],initial:resetChain,resetPresentationOn:['mode'],
    canDrop:(s,id,to)=>['R0','R1'].includes(id)&&['S0','S1'].includes(to),
    move(s,key,p){if(key!=='divider'||s.mode!=='parts')return s;const part=G.clamp(Math.round((p[0]-left)*s.stock/splitWidth(s)),0,s.stock);
      return part===s.part?s:{...s,part};},
    act(s,k,v){
      if(k==='mode'&&['chain','parts'].includes(v)&&s.mode!==v)return {...s,mode:v,selected:null,rates:v==='parts'?[20,-20]:[25,-20],slots:v==='parts'?[0,1]:[null,null]};
      if(k==='stock'&&index(v,1,320))return {...s,stock:+v,part:Math.min(s.part,+v)};
      if(k==='part'&&index(v,0,s.stock))return {...s,part:+v};
      if(['r0','r1'].includes(k)&&index(v,-100,100)){const rates=s.rates.slice();rates[Number(k[1])]=+v;return {...s,rates};}
      if(k==='pick')return {...s,selected:v};
      if(k==='socket')return attach(s,s.selected,v);
      if(k==='drop')return attach(s,...String(v).split('|'));
      if(k==='swap')return {...s,slots:s.slots.slice().reverse(),selected:null};
      if(k==='base'&&['previous','original'].includes(v))return {...s,base:v};
      return s;
    },
    render(s,u){
      const g=chainModel(s),parts=s.mode==='parts';
      const mode=select(u,'mode',['比較方式','Comparison'],s.mode,[['chain',['連續改變','Successive changes']],['parts',['兩個組別','Two components']]]);
      const names=parts?['A','B']:[u.t('第一階段','Stage 1'),u.t('第二階段','Stage 2')];
      const sockets=buttons(...s.slots.map((id,j)=>socket('S'+j,names[j]+' · '+(id===null?'□':rateText(s.rates[id])))),u.button('swap',['對調兩張卡','Swap rate cards']));
      const controls=mode+caption(parts?u.t('拖動分界，在總量不變下調整兩組的比例。','Drag the divider to redistribute the same total between A and B.'):
        u.t('兩個百分率能否互相抵消？把率卡放到兩個階段，再選擇第二次的基準。','Can these two rates undo each other? Place the rate cards in the stages, then choose the reference for the second change.'))+
        buttons(...s.rates.map((r,j)=>chip('R'+j,(j?'B':'A')+' · '+rateText(r),s.selected)))+sockets+
        (parts?u.range('part',['A 組原有數量','Original amount in A'],s.part,0,s.stock):
          select(u,'base',['第二次變化的試算基準','Trial reference for stage 2'],s.base,[['previous',['第一階段後','After stage 1']],['original',['最初庫存','Original stock']]]));
      const setup=u.range('stock',['最初總量','Original stock'],s.stock,1,320)+u.range('r0',['A 卡，百分變化（%）','Card A · change (%)'],s.rates[0],-100,100)+u.range('r1',['B 卡，百分變化（%）','Card B · change (%)'],s.rates[1],-100,100);
      let result='';
      if(u.visible('basis')){
        result+=evidence('basis',g.changes.map((d,j)=>d?u.math(names[j]+' · '+txt(g.base[j])+' × '+rateText(s.rates[s.slots[j]])+' = '+signed(d)):'').join('')+
          (!g.changes.some(Boolean)?caption(u.t('先把率卡放入一格。','Place a rate card in a slot first.')):''));
        if(!parts&&g.claim&&s.base==='original'){
          const r=s.rates[s.slots[1]];
          result+=evidence('trial',caption(u.t('你的試算以原有庫存為基準；題目的第二個百分率以第一階段後的庫存為基準。',
            'Your trial uses the original stock. The stated second change uses the stock after stage 1.'))+
            u.math(txt(g.after[0])+' + ('+s.stock+' × '+rateText(r)+') = '+txt(g.claim)));
        }
      }
      if(u.visible('total'))result+=evidence('total',g.final?
        u.math((parts?g.after.map(txt).join(' + '):[String(s.stock),...s.slots.map(id=>ratio(s.rates[id]))].join(' × '))+' = '+txt(g.final))+
          caption(u.t('整體百分變化','Overall percentage change')+' · '+signed(g.net)+'%')+
          (!parts&&s.slots.some(id=>s.rates[id]===-100)?caption(u.t('其中一個因子是零；即使知道最終數量為零，也不能確定唯一原值。','A zero multiplier makes the final stock zero for every starting stock.')):''):
        caption(u.t('在兩格放入率卡後可計算。','Fill both slots to calculate the overall change.')));
      return G.workspace(stockChart(s,g,u),controls)+buttons(u.reveal('basis',['顯示基準與變化量','Show bases and changes'],['隱藏基準與變化量','Hide bases and changes']),
        u.reveal('total',['顯示總量及淨變化','Show total and net change'],['隱藏總量及淨變化','Hide total and net change']))+result+setup;
    }
  };
  const resetGrowth=()=>({stock:80,final:45,n:3,k:2,r:25,d:-20,mode:'steady',direction:'forward',base:'previous',done:0,time:0,selected:null,notice:''});
  function timeModel(s){
    const rates=Array.from({length:s.n},(_,j)=>s.mode==='mixed'&&j>=s.k?s.d:s.r);
    const product=rates.reduce((q,r)=>mul(q,multiplier(r)),one);
    const original=s.direction==='forward'?f(s.stock):product[0]?div(f(s.final),product):null;
    const amounts=original?[original]:[],fixed=original?[original]:[];
    if(original)for(const rate of rates){
      amounts.push(grow(amounts.at(-1),rate));fixed.push(add(fixed.at(-1),delta(original,rate)));
    }
    return {rates,product,original,amounts,fixed};
  }
  const X=30,span=306;
  function timeline(s,g,u){
    const rev=s.direction==='back';
    const x=t=>X+(s.n?t/s.n:0)*span, mixed=s.mode==='mixed';
    let body='<rect width="370" height="'+(mixed?176:117)+'" rx="12" fill="#f3f8fa"/>';
    for(let j=0;j<=s.n;j++){
      if(j<s.n){const built=rev?j>=s.n-s.done:j<s.done;
        const active=j===(rev?s.n-s.done-1:s.done);
        if(active&&g.original)body+='<g data-receiver="next" data-lab-action="socket" data-value="next" role="button" tabindex="0" aria-label="'+M.escape(u.t('把印章蓋在這個區間','Apply selected stamp to this interval'))+'"><rect x="'+(x(j)+4)+'" y="12" width="'+Math.max(12,x(j+1)-x(j)-8)+'" height="44" rx="6" fill="#e2edf6" stroke="#88a4bd" stroke-dasharray="3 4"/></g>';
        body+='<line pointer-events="none" x1="'+x(j)+'" x2="'+x(j+1)+'" y1="52" y2="52" stroke="'+(built?colors[g.rates[j]<0?2:0]:'#afc1cc')+'" stroke-width="7"'+(built?'':' stroke-dasharray="5 4"')+'/>';
        if(built)body+=label((x(j)+x(j+1))/2,33,rateText(g.rates[j]),'middle',13);
      }
      body+='<circle cx="'+x(j)+'" cy="52" r="4" fill="#24425b"/>'+label(x(j),78,String(j),'middle');
    }
    body+=knob(x(s.time),52,'time',u.t('移動觀察時間','Move observation time'),colors[1],s.n?span/s.n:1);
    body+=label(X,105,u.t('觀察期 ','Observation period ')+s.time+' · '+(s.direction==='forward'?u.t('期初 ','Initial ')+s.stock:u.t('期末 ','Final ')+s.final));
    if(mixed){
      body+='<line x1="'+X+'" x2="'+x(s.n)+'" y1="132" y2="132" stroke="#d3b38b" stroke-width="5"/><line x1="'+X+'" x2="'+x(s.k)+'" y1="132" y2="132" stroke="#188376" stroke-width="5"/>'+
        knob(x(s.k),132,'boundary',u.t('移動階段分界','Move phase boundary'),colors[2],s.n?span/s.n:1)+label(X,161,u.t('階段分界，第 ','Phase boundary · ')+s.k+u.t(' 期',''));
    }
    return u.svg(body,['已蓋印區間、觀察點與階段分界','Stamped intervals, observation time and phase boundary'],370,mixed?176:117,'group');
  }
  function stamp(s,many){
    const back=s.direction==='back',g=timeModel(s);
    if(s.done>=s.n||!g.original)return s;
    let count=1;const ix=back?s.n-s.done-1:s.done,sign=back?-1:1;
    while(many&&count+s.done<s.n&&g.rates[ix+count*sign]===g.rates[ix])count++;
    const done=s.done+count;
    return {...s,done,time:back?s.n-done:done,selected:null,notice:''};
  }
  const growth={
    title:['逐期改變基準','Change the base each period'],initial:resetGrowth,resetPresentationOn:['mode','direction'],
    canDrop:(s,id,to)=>['stamp','run'].includes(id)&&to==='next',
    move(s,key,[x]){
      const t=G.clamp(Math.round((x-X)*s.n/span),0,s.n);
      return key==='time'?{...s,time:t}:key==='boundary'&&s.mode==='mixed'?{...s,k:t}:s;
    },
    act(s,k,v){
      if(k==='mode'&&['steady','mixed'].includes(v))return {...s,mode:v,r:v==='mixed'?Math.abs(s.r):s.r,done:0,time:s.direction==='back'?s.n:0,selected:null};
      if(k==='direction'&&['forward','back'].includes(v))return {...s,direction:v,done:0,time:v==='back'?s.n:0,base:'previous',selected:null};
      if(k==='n'&&index(v,0,6))return {...s,n:+v,k:Math.min(s.k,+v),done:0,time:s.direction==='back'?+v:0,selected:null};
      if(k==='time'&&index(v,0,s.n))return {...s,time:+v};
      if(k==='k'&&index(v,0,s.n))return {...s,k:+v};
      if(k==='r'&&index(v,s.mode==='mixed'?0:-100,100)||k==='d'&&index(v,-100,0))return {...s,[k]:+v};
      if(['stock','final'].includes(k)&&index(v,0,1000))return {...s,[k]:+v};
      if(k==='base'&&['previous','fixed'].includes(v))return {...s,base:v};
      if(k==='pick')return {...s,selected:v,notice:''};
      if(k==='socket')return s.selected?stamp(s,s.selected==='run'):{...s,notice:'pick'};
      if(k==='drop'){const [id,to]=v.split('|');return to==='next'&&['run','stamp'].includes(id)?stamp(s,id==='run'):s;}
      if(k==='stamp')return stamp(s,v==='run');
      return s;
    },
    render(s,u){
      const g=timeModel(s), back=s.direction==='back',mix=s.mode==='mixed',t=s.time,stampIndex=back?s.n-s.done-1:s.done;
      const valid=!!g.original, built=back?t>=s.n-s.done:t<=s.done;
      const operation=select(u,'mode',['變化率','Rate pattern'],s.mode,[['steady',['固定百分率','One rate']],['mixed',['先增長後衰減','Growth then decay']]])+
        select(u,'direction',['計算方向','Direction'],s.direction,[['forward',['從期初向前','Forward from the start']],['back',['從期末倒算','Back from the end']]]);
      const current=g.rates[stampIndex], stampLabel=current===undefined?'':rateText(current);
      const kit=valid&&s.done<s.n?buttons(chip('stamp',u.t('一期 ','One period ')+stampLabel,s.selected),chip('run',u.t('連續同率區間','All consecutive equal rates'),s.selected),
        socket('next',u.t('蓋印在下一區間','Stamp next interval'))):'';
      const controls=operation+caption(u.t('同一百分率會否每期改變相同的數量？選取一期或同率區間的印章，再蓋到時間線。',
        'Does an equal rate change the amount by the same number each period? Choose a stamp, then apply it to the timeline.'))+kit+
        (s.notice?caption(u.t('先選擇一個印章。','Select a stamp first.')):'')+
        (s.n?u.range('time',['觀察期','Observation period'],t,0,s.n):'')+
        (mix&&s.n?u.range('k',['增長期數（分界）','Growth periods (boundary)'],s.k,0,s.n):'')+
        (!back?select(u,'base',['試算基準','Trial reference'],s.base,[['previous',['上一期的數量','Previous period amount']],['fixed',['固定用期初數量','Always use the initial amount']]]):'');
      const setup=u.range(back?'final':'stock',back?['已知期末數量','Known final amount']:['期初數量','Initial amount'],back?s.final:s.stock,0,1000)+
        u.range('n',['完整區間數','Complete intervals'],s.n,0,6)+u.range('r',mix?['每期增長率（%）','Growth per period (%)']:['每期百分變化（%）','Change per period (%)'],s.r,mix?0:-100,100)+
        (mix?u.range('d',['每期衰減的帶號變化（%）','Signed decay per period (%)'],s.d,-100,0):'');
      let result='';
      if(!valid)result+=caption(s.final===0?u.t('因子為零，所有期初數量都可得到期末零，不能唯一倒算。','A zero multiplier takes every starting quantity to zero. The original is not unique.'):
        u.t('因子為零，所以正數期末值不可能。','A zero multiplier makes a positive final value impossible.'));
      if(valid){
        if(!back&&s.base==='fixed'&&built&&(u.visible('formula')||u.visible('table'))){
          const actual=g.amounts[t],trial=g.fixed[t],scale=Math.max(1,...g.amounts.map(val),...g.fixed.map(v=>Math.abs(val(v))));
          const tracks=[[actual,u.t('上一期基準','Previous-period base'),colors[0]],[trial,u.t('固定期初基準','Fixed initial base'),colors[2]]];
          result+=evidence('tracks',tracks.map(([v,name,color])=>'<div class="metric">'+name+' · '+txt(v)+'<div style="height:.55rem;margin-top:.3rem;width:'+Math.max(0,val(v))*100/scale+'%;background:'+color+'"></div></div>').join('')+
            (trial[0]<0n?caption(u.t('試算已跌至零以下；這個固定減量模型不能再代表實際庫存。','The fixed decrement has gone below zero and no longer represents a physical stock.')):''));
        }
        const ix=back?t:t-1,stepReady=ix>=0&&ix<s.n&&built;
        if(u.visible('base'))result+=evidence('base',stepReady?u.math(txt(g.amounts[ix])+' × '+rateText(g.rates[ix])+' = '+signed(sub(g.amounts[ix+1],g.amounts[ix])))+
          (!back&&s.base==='fixed'?caption(u.t('固定基準試算','Fixed-base trial')+' · '+txt(g.original)+' × '+rateText(g.rates[ix])+' = '+signed(delta(g.original,g.rates[ix]))):''):
          caption(u.t('把觀察點移到已蓋印區間的結果，查看該步的基準及變化量。','Move the marker to the result of a stamped interval to inspect its reference and increment.')));
        if(u.visible('table')){
          let rows='';
          for(let j=0;j<=s.n;j++)if(back?j>=s.n-s.done:j<=s.done)rows+='<tr><th scope="row">'+j+'</th><td>'+txt(g.amounts[j])+'</td>'+(!back&&s.base==='fixed'?'<td>'+txt(g.fixed[j])+'</td>':'')+'</tr>';
          result+=evidence('table','<table><thead><tr><th>'+u.t('期','Period')+'</th><th>'+u.t('每期重設基準','Previous-period base')+'</th>'+(!back&&s.base==='fixed'?'<th>'+u.t('固定期初基準試算','Fixed initial-base trial')+'</th>':'')+'</tr></thead><tbody>'+rows+'</tbody></table>');
        }
        if(u.visible('formula')){
          const start=back?t:0,end=back?s.n:t;
          let factors='';
          for(let j=start;j<end;){let next=j+1;while(next<end&&g.rates[next]===g.rates[j])next++;
            factors+=' '+(back?'÷':'×')+' '+M.power('('+ratio(g.rates[j])+')',next-j);j=next;}
          result+=evidence('formula',built?u.math('Q<sub>'+t+'</sub> = '+(back?s.final:s.stock)+factors+' = '+txt(g.amounts[t]))+
            (!back&&s.base==='fixed'?caption(u.t('固定期初基準的試算值','Trial using the initial base')+' · '+txt(g.fixed[t])):''):
            caption(u.t('先蓋印至觀察期。','Stamp the intervals leading to this observation.')));
        }
      }
      return G.workspace(timeline(s,g,u),controls)+buttons(u.reveal('base',['顯示這一步的基準','Show step reference'],['隱藏這一步的基準','Hide step reference']),
        u.reveal('table',['顯示逐期數表','Show period table'],['隱藏數表','Hide table']),u.reveal('formula',['顯示冪式和結果','Show power and result'],['隱藏冪式和結果','Hide power and result']))+result+setup;
    }
  };

  const families={1:[['chain','single'],['weighted','rectangle'],['preserve','inverse','volume']],2:[['loss','increase'],['earlier','elapsed'],['phases','reverse-phases']]};
  const choice=(rng,items)=>items[G.integer(rng,0,items.length-1)];
  const clean=(raw,percent)=>{const s=String(raw??'').normalize('NFKC').trim();return N.parse(percent?s.replace(/%$/,'').trim():s);};
  const rounded=q=>f((q[0]*2n+q[1])/(2n*q[1]));
  const powerRate=(q,r,n)=>Array.from({length:n}).reduce(v=>grow(v,r),q);
  const compareBase=['每個百分率應乘以哪個量？先找出基準。','Which quantity does each percentage act on? Identify its base.'];
  const combineRates=['先把每次變化改寫成乘數，再按先後次序連乘。','Convert each change to a multiplier and multiply the factors in order.'];
  const earlierHint=['從已知的最後數量倒算，每一期除以該期的乘數。','Work back from the given final amount, dividing by the multiplier for each interval.'];
  const countHint=['把起始時刻標作第 0 期，數一數兩個日期之間完整的區間。','Mark the start as period zero. Count complete intervals between the two dates.'];
  function generate(id,rng,level,family=choice(rng,families[id][level]),first=false){
    const pick=list=>choice(rng,list),any=(lo,hi)=>G.integer(rng,lo,hi);
    let prompt,solution,hint=compareBase,answers,units,fields;
    const traps=[];
    const pair=(a,b,names,unitFlags)=>{answers=[a,b];fields=names;units=unitFlags;};
    const oneAnswer=(v,percent=false)=>{answers=[v];units=[percent];};
    const target=(n,r,s)=>grow(grow(f(n),r),s);
    const explain=[['期末數量','Final quantity'],['有號淨變化（%）','Signed net change (%)']];
    if(family==='chain'){
      const n=first?240:pick([120,160,240,350,480,600]),r=first?10:pick([10,15,20,25,30]),s=first?-10:pick([-10,-15,-20,-25,-30]);
      const end=target(n,r,s),change=net(f(n),end);
      prompt=['庫存原有 '+n+' 單位。先改變 '+rateText(r)+'，再以上一階段為基準改變 '+rateText(s)+'。求最終庫存和帶號淨百分變化。',
        'Stock starts at '+n+' units. Apply '+rateText(r)+', then '+rateText(s)+' to the updated stock. Find the final stock and signed net percentage change.'];
      pair(end,change,explain,[false,true]);hint=combineRates;
      solution=[n+' × '+ratio(r)+' × '+ratio(s)+' = '+txt(end)+'；淨變化為 '+signed(change)+'%。',n+' × '+ratio(r)+' × '+ratio(s)+' = '+txt(end)+', giving a net change of '+signed(change)+'%.'];
      traps.push([1,f(r+s),['直接相加會把兩個率當成用了同一基準。','Adding the two rates uses the same base for both steps.']]);
    }else if(family==='single'){
      const n=any(3,12)*20,r=pick([-25,-15,10,20,35]),end=grow(f(n),r);
      prompt=['數量由 '+n+' 改為 '+txt(end)+'，求帶號百分變化。','A quantity changes from '+n+' to '+txt(end)+'. Find the signed percentage change.'];
      oneAnswer(f(r),true);solution=['以原有 '+n+' 為分母，百分變化為 '+rateText(r)+'。','Use the original '+n+' as denominator, giving '+rateText(r)+'.'];
      traps.push([0,mul(div(sub(end,f(n)),end),hundred),['應使用原值作分母。','Use the starting value as the denominator.']]);
    }else if(family==='weighted'){
      const a=first?2:any(1,5),b=first?3:pick([2,3,4,5,6].filter(v=>v!==a)),r=first?15:pick([10,15,20,25]),s=first?-5:pick([-5,-10,-15,-20]);
      const answer=div(f(a*r+b*s),f(a+b));
      prompt=['兩組原有數量之比 A:B = '+a+':'+b+'。A 改變 '+rateText(r)+'，B 改變 '+rateText(s)+'。求總數的帶號百分變化，可用確切分數。',
        'The original amounts have ratio A:B = '+a+':'+b+'. A changes by '+rateText(r)+' and B by '+rateText(s)+'. Find the signed percentage change of the total. An exact fraction is accepted.'];
      oneAnswer(answer,true);solution=['按原有份數加權，('+a+' × '+r+' + '+b+' × ('+s+')) ÷ '+(a+b)+' = '+txt(answer)+'%。',
        'Weight by original shares: ('+a+' × '+r+' + '+b+' × ('+s+')) ÷ '+(a+b)+' = '+txt(answer)+'%.'];
      traps.push([0,f(r+s,2),['兩組原有份額不同，不能給兩個率相同權重。','The original shares are unequal. Weight each rate by its starting share.']]);
    }else if(family==='rectangle'||family==='volume'){
      const r=pick([5,10,15,20]),s=pick([-5,-10,-15,5,10]),cylinder=family==='volume';
      const mult=mul(cylinder?mul(multiplier(r),multiplier(r)):multiplier(r),multiplier(s)),change=net(one,mult);
      prompt=cylinder?['圓柱底半徑改變 '+rateText(r)+'，高改變 '+rateText(s)+'。求體積的有號百分變化。',
        'A cylinder’s base radius changes by '+rateText(r)+' and its height by '+rateText(s)+'. Find the signed percentage change in volume.']:
        ['長方形的長和闊分別改變 '+rateText(r)+' 和 '+rateText(s)+'。求面積的有號百分變化。',
          'A rectangle’s length and width change by '+rateText(r)+' and '+rateText(s)+'. Find the signed percentage change in area.'];
      oneAnswer(change,true);const expression=ratio(r)+(cylinder?'²':'')+' × '+ratio(s)+' = '+txt(mult);
      solution=[expression+'，所以變化為 '+signed(change)+'%。',expression+', giving '+signed(change)+'%.'];
      traps.push([0,f(r+s),combineRates]);if(cylinder)traps.push([0,net(one,mul(multiplier(r),multiplier(s))),['底面積中的半徑需要平方。','The base area uses the square of the radius.']]);
    }else if(family==='preserve'){
      const r=first?25:pick([10,20,25,50,60,100]),h=net(one,div(one,multiplier(r)));
      prompt=['長方形的闊增加 '+r+'%。若面積保持不變，高須作甚麼有號百分變化？可用確切分數。',
        'A rectangle’s width increases by '+r+'%. Give the signed percentage change in height that keeps the area unchanged. An exact fraction is accepted.'];
      oneAnswer(h,true);hint=['長與闊的兩個乘數相乘，面積的乘數應是 1。','The two length multipliers must multiply to an area multiplier of 1.'];
      solution=['高的乘數為 1 ÷ '+ratio(r)+'，所以變化為 '+signed(h)+'%。','The height multiplier is 1 ÷ '+ratio(r)+', giving '+signed(h)+'%.'];
      traps.push([0,f(-r),['相反的百分率通常不足以保持面積。請使用倒數乘數。','Opposite rates do not restore the area. Find the reciprocal multiplier.']]);
    }else if(family==='inverse'){
      const n=first?200:any(4,25)*20,r=first?-10:pick([-5,-10,-15,-20,-25]),s=first?5:pick([5,10,15,20,25]),end=target(n,r,s);
      prompt=['連續改變 '+rateText(r)+' 和 '+rateText(s)+' 後，庫存為 '+txt(end)+' 單位。求原有庫存。',
        'After successive changes of '+rateText(r)+' and '+rateText(s)+', the stock is '+txt(end)+' units. Find the original stock.'];
      oneAnswer(f(n));hint=earlierHint;solution=[txt(end)+' ÷ '+ratio(s)+' ÷ '+ratio(r)+' = '+n+'。',txt(end)+' ÷ '+ratio(s)+' ÷ '+ratio(r)+' = '+n+'.'];
      traps.push([0,grow(grow(end,-s),-r),earlierHint]);
    }else if(family==='loss'||family==='increase'){
      const loss=family==='loss',n=first&&loss?96:pick([64,80,96,120,160,240]),r=first&&loss?-25:(loss?-1:1)*pick([10,20,25,50]),k=first?2:any(2,4);
      const end=powerRate(f(n),r,k), amount=loss?sub(f(n),end):sub(end,f(n));
      const changeName=loss?['減少量（正數）','Amount lost (positive)']:['增加量','Amount gained'];
      prompt=['訊號初值為 '+n+' 單位，每完整一小時改變 '+rateText(r)+'。經過 '+k+' 小時的強度是多少？共'+(loss?'損失':'增加')+'多少？',
        'A signal starts at '+n+' units and changes by '+rateText(r)+' per complete hour. After '+k+' hours, find its strength and the amount '+(loss?'lost':'gained')+'.'];
      pair(end,amount,[['最終強度','Final strength'],changeName],[false,false]);hint=combineRates;
      solution=[n+' × ('+ratio(r)+')^'+k+' = '+txt(end)+'，相差 '+txt(amount)+'。',n+' × ('+ratio(r)+')^'+k+' = '+txt(end)+', a difference of '+txt(amount)+'.'];
      traps.push([0,add(f(n),mul(f(k),delta(f(n),r))),['每期的率相同，但絕對改變量按上一期數量計算。','The rate repeats, but each absolute change uses the previous period’s quantity.']]);
    }else if(family==='earlier'||family==='reverse-phases'){
      const two=family==='reverse-phases',n=first&&!two?100:any(5,16)*20,r=first&&!two?10:pick([5,10,20,25]),k=first?2:any(1,3),j=two?any(1,3):0,s=two?-pick([5,10,20,25]):0;
      const end=powerRate(powerRate(f(n),r,k),s,j),changes=two?' '+uSeq(r,k,s,j):' '+rateText(r)+' × '+k;
      prompt=['已知最後數量為 '+txt(end)+'。各期按上一期數量改變，依序為'+changes+'（率 × 完整期數）。求最初數量。',
        'The final amount is '+txt(end)+'. The changes, in order, are'+changes+' (rate × complete periods). Each rate uses the preceding amount. Find the starting amount.'];
      oneAnswer(f(n));hint=earlierHint;const inverse=txt(end)+(two?' ÷ ('+ratio(s)+')^'+j:'')+' ÷ ('+ratio(r)+')^'+k+' = '+n;
      solution=[inverse+'。',inverse+'.'];traps.push([0,powerRate(powerRate(end,-s,j),-r,k),earlierHint]);
    }else if(family==='elapsed'){
      const n=pick([4250,6800,9500,12500]),rate=-pick([3,5,8,12]),years=pick([1,2,3]),per=pick([2,4]),start=any(2016,2023),end=powerRate(f(n),rate,years*per);
      const duration=per===2?['每半年','per half-year']:['每季','per quarter'];
      prompt=['在 '+start+' 年 12 月底，儀器值 $'+n+'，'+duration[0]+'貶值 '+(-rate)+'%。求 '+(start+years)+' 年 12 月底的價值，取最接近的元。',
        'At the end of December '+start+' an instrument is worth $'+n+'. It depreciates by '+(-rate)+'% '+duration[1]+'. Find its value at the end of December '+(start+years)+', to the nearest dollar.'];
      oneAnswer(rounded(end));hint=countHint;solution=['完整區間有 '+years+' × '+per+' = '+years*per+' 個。最後才取整，得 $'+txt(rounded(end))+'。',
        'There are '+years+' × '+per+' = '+years*per+' complete intervals. Round the final value to $'+txt(rounded(end))+'.'];
      traps.push([0,rounded(powerRate(f(n),rate,years*per+1)),countHint]);
    }else{
      const n=first?500:pick([200,320,400,500,600]),r=first?20:pick([5,10,20,25]),s=first?-10:-pick([5,10,20,25]),k=first?2:any(1,3),j=first?1:any(1,3);
      const end=powerRate(powerRate(f(n),r,k),s,j),chg=net(f(n),end);
      prompt=['存量由 '+n+' 單位開始，依序按 '+uSeq(r,k,s,j)+'（率 × 完整期數）改變。求最終存量和有號淨百分變化。',
        'A stock of '+n+' units changes in order by '+uSeq(r,k,s,j)+' (rate × complete periods). Find the final amount and signed net percentage change.'];
      pair(end,chg,explain,[false,true]);hint=combineRates;const calc=n+' × ('+ratio(r)+')^'+k+' × ('+ratio(s)+')^'+j+' = '+txt(end);
      solution=[calc+'，淨變化為 '+signed(chg)+'%。',calc+', giving a net change of '+signed(chg)+'%.'];
      traps.push([1,f(k*r+j*s),combineRates]);
    }
    function uSeq(r,k,s,j){return rateText(r)+' × '+k+' → '+rateText(s)+' × '+j;}
    const input=raw=>fields?(Array.isArray(raw)?raw:[]):[raw];
    const printed=answers.map(exact);
    return {family,prompt,fields,hint,solution,answer:fields?printed:printed[0],
      grade(raw){const v=input(raw);return v.length===answers.length&&answers.every((ans,j)=>N.same(clean(v[j],units[j]),ans));},
      diagnose(raw){
        const v=input(raw);
        for(const [field,val,message] of traps)if(N.same(clean(v[field],units[field]),val))return message;
        if(fields&&N.same(clean(v[0],units[0]),answers[0]))return [fields[1][0]+'：檢查所求的單位和比較基準。',fields[1][1]+' · Check its unit and the original reference amount.'];
        return hint;
      }};
  }
  const sections={};
  for(const [id,lab,path,title] of [[1,changes,'3.1-percentage-changes',['百分變化的進一步應用','More about Percentage Changes']],
    [2,growth,'3.2-growth-decay',['增長與衰減','Growth and Decay']]]){
    const seen=[0,0,0];
    sections[id]={number:id,path,title,modules:[lab],generate:(rng,level)=>generate(id,rng,level),
      practice(rng,level){const types=families[id][level],n=seen[level]++;return generate(id,rng,level,types[n%types.length],n<types.length);}};
  }
  root.S3PercentSections||={};Object.assign(root.S3PercentSections,sections);
  if(typeof module!=='undefined'&&module.exports)module.exports={sections,chainModel,timeModel,stamp,generate,exact};
})(globalThis);
