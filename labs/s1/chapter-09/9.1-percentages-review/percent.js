(function(root){
  'use strict';
  const section=(root.S1Labs?.[9] || require('../../../../assets/s1-chapter-09')).sections[0];
  const N=root.SchoolNumbers || require('../../../../assets/shared/number-engine');
  const M=root.MathRenderer || require('../../../../assets/shared/math-renderer');
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max;
  const row=content=>'<div class="p91-row">'+content+'</div>';
  const result=(key,body)=>'<div class="p91-evidence" data-lab-result data-p91-result="'+key+'">'+body+'</div>';
  const toggle=(u,key,zh,en)=>u.reveal(key,[zh,en],['收起'+zh,'Hide '+en.toLowerCase()]);
  const panel=(prompt,scene,tools)=>'<div class="p91"><div class="p91-stage"><h2>'+prompt+'</h2>'+scene+
    '</div><div class="p91-tools">'+tools+'</div></div>';
  const hit=(key,x,y,w,h)=>'<rect data-lab-tap data-lab-point="'+key+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="transparent"/>';
  const frac=f=>M.number(Number(f[0]),Number(f[1]));
  const fractionSteps=ticks=>{
    const steps=[M.fraction(ticks/10,100)];
    if(ticks%10)steps.push(M.fraction(ticks,1000));
    const reduced=frac(N.frac(ticks,1000));
    if(steps[steps.length-1]!==reduced)steps.push(reduced);
    return steps.join(' = ');
  };
  const eq=html=>'<div class="p91-formula math">'+html+'</div>';
  const initial=()=>({ticks:750,origin:0,cell:74,form:'percent',error:false});
  const reset={initial,reset:initial};

  // Unit: one tenth of a square. The magnified copy is linked to exactly one cell.
  function setTicks(s,t,cell=clamp(Math.ceil(t/10)-1,0,499)){
    if(!valid(t,5000)||!valid(cell,499)||t<10*cell||t>10*cell+10)return s;
    const origin=clamp(s.origin,Math.max(0,Math.floor(cell/100)-1),Math.min(3,Math.floor(cell/100)));
    return t===s.ticks&&s.cell===cell&&!s.error?s:{...s,ticks:t,cell,origin,error:false};
  }
  function act(s,key,v){
    if(key==='form'&&['decimal','percent','fraction'].includes(v))return {...s,form:v,error:false};
    if(key==='units')return setTicks(s,Number(v));
    if(key==='fine'&&valid(+v,10))return setTicks(s,s.cell*10+Number(v),s.cell);
    if(!['decimal','percent','fraction'].includes(key))return s;
    const raw=String(v).normalize('NFKC').trim();
    const number=N.parse(key==='percent'?raw.replace(/%$/,''):raw);
    if(!number)return {...s,error:true};
    const [n,d]=N.calc('×',number,N.frac(key==='percent'?10:1000));
    return d===1n&&n>=0n&&n<=5000n?setTicks(s,Number(n)):{...s,error:true};
  }
  function move(s,key,[x,y]){
    if(key==='rail'){
      // The whole-board ticks are narrower than a finger. Use the grid for the adjacent cells.
      const units=clamp(Math.round((x-30)*500/540),0,500),whole=100*Math.round(units/100);
      return setTicks(s,10*(Math.abs(units-whole)<=2?whole:units));
    }
    if(key==='fine')return act(s,key,clamp(Math.round((x-30)/54),0,10));
    if(key!=='boards')return s;
    const side=x>=300?1:0;
    const col=clamp(Math.floor((x-(side?324:26))/25),0,9);
    const row=clamp(Math.floor((y-44)/25),0,9);
    return setTicks(s,10*((s.origin+side)*100+row*10+col+1));
  }
  function dropAt(key,[x,y]){
    if(key==='boards')return x>=10&&x<=590&&y>=22&&y<=310;
    return x>=0&&x<=600&&y>=0&&y<=(key==='rail'?394:100);
  }
  const target=(x,y)=>'<circle cx="'+x+'" cy="'+y+'" r="11" fill="white" stroke="#a94c17" stroke-width="4"/>';
  const line=(x1,y1,x2,y2)=>'M'+x1+' '+y1+'L'+x2+' '+y2;
  const range=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  function boards(s,u){
    const {t,visible}=u;
    const board=(x,i)=>{
      const off=1000*(s.origin+i);
      const fill=clamp(s.ticks-off,0,1000);
      const rows=Math.floor(fill/100),rest=fill%100;
      const cell=s.cell-off/10;
      const label=t('第 '+(s.origin+i+1)+' 板','Board '+(s.origin+i+1));
      const net=range(9,i=>line(0,(i+1)*25,250,(i+1)*25)+line((i+1)*25,0,(i+1)*25,250));
      return '<g transform="translate('+x+' 44)" data-board-start="'+off+'" data-tenths="'+fill+'">'+
        '<text class="p91-caption" x="125" y="-13">'+label+'</text>'+
        '<rect width="250" height="250" fill="#fff"/>'+
        '<path fill="#0a7a72" d="M0 0H250V'+(25*rows)+'H0Z'+(rest?'M0 '+(25*rows)+'h'+(2.5*rest)+'v25H0Z':'')+'"/>'+
        '<path stroke="#b2d4d4" stroke-width="1.3" fill="none" d="'+net+'"/>'+
        '<path stroke="#49687a" stroke-width="2" fill="none" d="M125 0V250M0 125H250M0 0H250V250H0Z"/>'+
        (visible('detail')&&cell>=0&&cell<100?'<rect data-p91-cell="'+s.cell+'" x="'+(cell%10*25)+'" y="'+(Math.floor(cell/10)*25)+'" width="25" height="25" fill="none" stroke="#b65315" stroke-width="4"/>':'')+
        '</g>';
    };
    const end=30+s.ticks*540/5000;
    const rail='<rect x="30" y="323" width="540" height="18" rx="4" fill="#dbe6ef"/>'+
      '<rect x="30" y="323" width="'+(end-30)+'" height="18" rx="4" fill="#3072ad"/>'+
      range(6,i=>'<path stroke="#485b75" stroke-width="2" d="'+line(30+108*i,319,30+108*i,348)+'"/>'+
        '<text x="'+(30+108*i)+'" y="375" class="p91-caption">'+i+'</text>')+target(end,332);
    return u.svg(board(26,0)+board(324,1)+rail+hit('boards',10,34,580,265)+hit('rail',0,300,600,94),
      t('每板一個整體，下方刻度從零至五板。','One whole per board. Scale from zero to five wholes.'),600,394);
  }
  function magnify(s,u){
    const filled=s.ticks-s.cell*10;
    const label=u.t('第 '+(s.cell+1)+' 格的十等份','Cell '+(s.cell+1)+' in ten equal parts');
    const x=30+filled*54;
    return '<div class="p91-detail"><strong>'+label+'</strong>'+
      u.svg('<rect x="30" y="17" width="540" height="56" fill="white"/>'+
        '<rect x="30" y="17" width="'+(filled*54)+'" height="56" fill="#08776c" data-filled="'+filled+'"/>'+
        '<path d="M30 17H570V73H30Z'+range(9,i=>line(84+54*i,17,84+54*i,73))+'" fill="none" stroke="#88a7b6" stroke-width="2"/>'+
        '<path d="'+line(x,8,x,82)+'" stroke="#ac521d" stroke-width="4"/>'+target(x,45)+hit('fine',0,0,600,100),label,600,100)+
      '</div>';
  }
  function render(s,u){
    const {t,visible,button}=u;
    const f=N.frac(s.ticks,1000),pc=s.ticks/10,d=s.ticks/1000;
    const forms=[['percent',['百分數','Percentage']],['decimal',['小數','Decimal']],['fraction',['分數','Fraction']]];
    const field=s.form==='fraction'?'<label>'+t('分數（如 9/8）','Fraction (e.g. 9/8)')+
      '<input data-lab-control="fraction" type="text" maxlength="32" value="'+f[0]+'/'+f[1]+'"></label>':
      s.form==='percent'?u.range('percent',['百分數（%）','Percentage (%)'],pc,0,500,0.1):
        u.range('decimal',['小數','Decimal'],d,0,5,0.001);
    const detail=visible('detail');
    const question=detail?t('橙框內塗了幾份？每份佔整板多少？','How many parts are filled? What share of a board is each part?'):
      s.ticks>4500?t('一板是一個整體。擦掉半板，會剩多少？','One board is one whole. What remains if we erase half a board?'):
      t('一板是一個整體。多塗半板，會到哪裏？','One board is one whole. Where would another half end?');
    const scene=boards(s,u)+(detail?magnify(s,u):'')+
      '<p>'+t('拖過方格塗色，或沿下方刻度拖至另一板。','Drag across the grid to fill it or use the scale to reach another board.')+'</p>';
    let tools=row(forms.map(([id,name])=>button('form',name,id,s.form===id)).join(''))+field+
      (s.error?'<div role="status" class="p91-error">'+t('請寫 0 至 5 的分數，分母不可為零。這幅圖可細分至 0.001。','Use a fraction from 0 to 5 with a nonzero denominator. This grid steps by 0.001.')+'</div>':'')+
      row(toggle(u,'detail','放大一格','Magnify one cell')+button('units',['清至零','Zero'],0))+
      (detail?u.range('fine',['橙框內的份數','Parts inside the frame'],s.ticks-s.cell*10,0,10):'')+
      row(toggle(u,'basis','整體與格值','Cell values')+toggle(u,'calculation','三種表示','Conversions'));
    if(visible('basis'))tools+=result('basis',t('一板是 100%，一格是 1%，格內每一小份是 0.1%。','A board represents 100%, one cell 1%, and a tenth of a cell 0.1%.'));
    if(visible('calculation')){
      const equivalent=s.form==='percent'?
        pc+'% = '+fractionSteps(s.ticks)+(f[1]===1n?'':' = '+d):
        (f[1]===1n?'':(s.form==='fraction'?frac(f)+' = '+d:d+' = '+frac(f))+'<br>')+d+' × 100% = '+pc+'%';
      const boards=Math.floor(s.ticks/1000),cells=(s.ticks%1000)/10;
      tools+=result('calculation',t(boards+' 整板及 '+cells+' 格','Whole boards: '+boards+' · extra cells: '+cells)+eq(equivalent));
    }
    // In a narrow or pinned view the controls move below the diagram. Keep the
    // given notation with its board, without showing any of the conversions.
    const given=s.form==='percent'?pc+'%':s.form==='decimal'?d:frac(f);
    return panel('<span class="math p91-given">'+given+'</span>'+question,scene,tools);
  }
  const conversion={...reset,title:['百分格','Hundred grid'],act,move,render,dropAt,fromDragStart:true,
    resultKeys:['basis','calculation'],presentationActions:['form'],restore:(saved,current)=>({...saved,form:current.form,error:false}),
    recordChange:(s,n)=>s.ticks!==n.ticks||s.cell!==n.cell};

  // A ball is always one shot. Only the optional normalised strips use one length per team.
  const startTeams=()=>({a:12,ta:20,b:9,tb:12});
  function teamAct(s,key,v){
    const n=Number(v);
    if((key==='a'||key==='b')&&valid(n,s['t'+key]))return n===s[key]?s:{...s,[key]:n};
    if((key==='ta'||key==='tb')&&valid(n,20)&&n>=s[key[1]]&&n>0)return {...s,[key]:n};
    return s;
  }
  const teamMove=(s,key,[x])=>teamAct(s,key,clamp(Math.ceil((x-30)/27-0.05),0,s['t'+key]));
  function renderTeams(s,u){
    const {t,visible}=u,normal=visible('normal');
    const team=(id,i)=>{
      const n=s['t'+id],k=s[id],y=51+(normal?177:125)*i;
      const name=id==='a'?t('甲','A'):t('乙','B');
      const ink=i?'#336ba1':'#09736d',end=30+27*k;
      return '<text class="p91-caption" x="72" y="'+(y-27)+'">'+name+'</text>'+
        '<text class="p91-caption" x="521" y="'+(y-27)+'">'+k+' / '+n+'</text>'+
        range(n,j=>'<circle cx="'+(43.5+j*27)+'" cy="'+(y+13)+'" r="10" stroke-width="2" stroke="'+ink+'" fill="'+(j<k?ink:'white')+'"/>')+
        '<path d="'+line(end,y-10,end,y+36)+'" stroke="#994310" stroke-width="3"/>'+target(end,y+36)+
        (normal?'<rect x="30" y="'+(y+66)+'" width="540" height="26" rx="4" fill="#dbe6ef"/>'+
          '<rect data-lab-result data-p91-share="'+id+'" x="30" y="'+(y+66)+'" width="'+(540*k/n)+'" height="26" rx="4" fill="'+ink+'"/>':'')+
        hit(id,0,y-20,600,94);
    };
    const scene=u.svg(team('a',0)+team('b',1),t('實心為命中，空心為未中。','Filled shots scored. Open shots missed.'),600,normal?351:240)+
      '<p>'+t('拖橙線改命中次數。實心表示命中，空心表示未中。','Move a divider. Filled shots scored, open shots missed.')+'</p>';
    let tools=['a','b'].map((id,i)=>'<div class="p91-pair">'+
      u.range(id,i?['乙命中','B hits']:['甲命中','A hits'],s[id],0,s['t'+id])+
      u.range('t'+id,i?['乙試投','B shots']:['甲試投','A shots'],s['t'+id],Math.max(1,s[id]),20)+'</div>').join('')+
      row(toggle(u,'normal','等長比較','Equal strips')+toggle(u,'rate','命中率','Hit rates'));
    if(visible('rate')){
      const diff=s.a*s.tb-s.b*s.ta;
      const rates=['a','b'].map((id,i)=>{
        const n=s['t'+id],k=s[id],v=100*k/n;
        return (i?t('乙','B'):t('甲','A'))+'　'+M.fraction(k,n)+' × 100% '+(10000*k%n?'≈ ':'= ')+Number(v.toFixed(2))+'%';
      });
      tools+=result('rate',eq(rates.join('<br>'))+(diff===0?t('兩組一樣準。','The rates are equal.'):
        diff>0?t('甲的命中率較高。','A has the higher rate.'):t('乙的命中率較高。','B has the higher rate.')));
    }
    return panel(t('投中較多球，命中率一定較高嗎？','Do more hits guarantee a higher hit rate?'),scene,tools);
  }
  const teams={title:['比較命中率','Compare shots'],initial:startTeams,reset:startTeams,act:teamAct,move:teamMove,
    render:renderTeams,resultKeys:['normal','rate'],dropAt:(key,[x,y])=>x>=0&&x<=600&&y>=0&&y<=(key==='a'?125:302)};
  section.modules=[conversion,section.modules[1],teams];
  if(root.document){
    const host=document.querySelector('[data-s1-lab]');
    host.addEventListener('keydown',event=>{
      if(['fraction','trial'].includes(event.target.dataset.labControl)&&event.key==='Enter'&&!event.isComposing)event.target.blur();
    });
  }
  const api={section,N,M,clamp,valid,row,result,toggle,panel,hit,frac,eq,range,target,line,conversion,teams,setTicks,fractionSteps};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else section.percentTools=api;
})(globalThis);
