(function(root){
  'use strict';
  const chapter=root.S1Labs?.[8] || require('../../../../assets/s1-chapter-08.js');
  const M=root.MathRenderer || require('../../../../assets/shared/math-renderer.js');
  const section=chapter.sections.find(entry=>entry.path==='8.5-stem-and-leaf');
  // Identities survive sorting. Two 32s have two distinct removable leaves.
  const ids=(s,side)=>s[side].map((_,i)=>side+i);
  const value=(s,id)=>s[id[0]][Number(id.slice(1))];
  const stem=n=>Math.floor(n/10);
  const leaf=n=>n%10;
  const limits=s=>s.sample==='hundred'?[90,119]:s.digits===3?[100,159]:[0,59];
  const ordered=(s,side)=>ids(s,side).sort((x,y)=>value(s,x)-value(s,y));
  const stems=s=>{
    const all=s.a.concat(s.b),first=stem(Math.min(...all)),last=stem(Math.max(...all));
    return Array.from({length:last-first+1},(_,i)=>first+i);
  };
  const inRow=(s,id,side,row)=>id[0]===side && stem(value(s,id))===row;
  const draft=(s,side,row)=>s.placed.filter(id=>inRow(s,id,side,row));
  function initial(mode,sample='normal'){
    const read=mode==='read',pair=mode==='pair',mixed=sample==='hundred',unequal=sample==='unequal';
    return {mode,sample,read,pair,digits:2,
      a:read?(mixed?[96,99,100,100,103,111]:[6,10,18,18,30,34]):
        unequal?[32,36,37,39,40,44]:[28,32,35,47,24,32],
      b:pair?(unequal?[32,36,37,44]:[30,26,39,42,38,37]):[],
      placed:[],id:'a0',zoom:'',swap:null,row:null,message:'',limit:read?(mixed?103:18):35,op:'lt'};
  }
  function check(s){
    const conflicts=[];
    for(const row of stems(s))for(const side of ['a','b']){
      const line=draft(s,side,row);
      for(let i=1;i<line.length;i++)if(value(s,line[i-1])>value(s,line[i]))conflicts.push([line[i-1],line[i]]);
    }
    return conflicts;
  }
  const selection=(s,id=s.id)=>({...s,id,row:null,swap:null,message:''});
  function place(s,id,target,row){
    if(target!=='both' && target!==id[0])return {...selection(s,id),message:'side'};
    if(stem(value(s,id))!==row)return {...selection(s,id),message:'stem'};
    if(s.placed.includes(id))return {...selection(s,id),message:'already'};
    return {...selection(s,id),placed:[...s.placed,id],message:'added'};
  }
  function exchange(s,from,to){
    if(from===to || !s.placed.includes(from) || !s.placed.includes(to))return selection(s,to);
    if(!inRow(s,from,to[0],stem(value(s,to))))return {...selection(s,from),message:'sameRow'};
    return {...selection(s,from),placed:s.placed.map(id=>id===from?to:id===to?from:id),message:'swapped'};
  }
  const take=(s,id)=>s.placed.includes(id)?
    {...selection(s,id),placed:s.placed.filter(other=>other!==id),message:'taken'}:s;
  const permitted=(s,key,n)=>{
    const [min,max]=limits(s);
    return Number.isInteger(n)&&n>=min&&n<=max+Number(key==='limit');
  };
  function act(s,key,v){
    const n=Number(v);
    if(key==='sample' && v!==s.sample && (v==='normal'||(s.read&&v==='hundred')||(s.pair&&v==='unequal')))return initial(s.mode,v);
    if(key==='digits'&&!s.read&&[2,3].includes(n)&&s.digits!==n){
      const offset=n===3?100:-100,shift=a=>a.map(x=>x+offset);
      return {...selection(s),digits:n,a:shift(s.a),b:shift(s.b),limit:s.limit+offset,placed:[]};
    }
    if(key==='value'&&v!==''&&permitted(s,key,n)&&n!==value(s,s.id)){
      const side=s.id[0],removed=s.placed.includes(s.id);
      return {...selection(s),[side]:s[side].map((x,i)=>s.id===side+i?n:x),
        placed:s.placed.filter(id=>id!==s.id),message:removed?'edited':''};
    }
    if(key==='limit'&&v!==''&&permitted(s,key,n)&&n!==s.limit)return {...s,limit:n};
    if(key==='op'&&['lt','gt'].includes(v))return {...s,op:v};
    if(key==='id'&&ids(s,'a').concat(ids(s,'b')).includes(v))return selection(s,v);
    if(key==='destination'&&v!==''&&stems(s).includes(n))return place(s,s.id,'both',n);
    if(key==='take')return take(s,s.id);
    if(key==='row'){
      const [side,which]=v.split(':');
      return place(s,s.id,side,Number(which));
    }
    if(key==='magnify')return {...s,zoom:s.zoom===v?'':v};
    if(key==='inspect')return {...selection(s),row:n};
    if(key==='inspectLeaf')return selection(s,v);
    if(key==='swap'){
      if(s.swap)return exchange(s,s.swap,v);
      return {...selection(s,v),swap:v};
    }
    if(key==='drop'){
      const [from,to]=v.split('|'),[kind,id]=from.split(':'),[target,side,row]=to.split(':');
      if(kind==='limit'&&target==='boundary')return act(s,'limit',side);
      if(kind==='card'){
        if(target==='row')return place(s,id,side,Number(row));
        if(target==='leaf')return place(s,id,side[0],stem(value(s,side)));
      }
      if(kind==='leaf'){
        if(target==='leaf')return exchange(s,id,side);
        if(target==='tray')return take(s,id);
        if(target==='row'&&(side==='both'||side===id[0])&&Number(row)===stem(value(s,id))){
          // Last in outward order is farthest from the stem, also for the left group.
          const line=draft(s,id[0],Number(row));
          if(line.at(-1)===id)return s;
          return {...selection(s,id),placed:[...s.placed.filter(item=>item!==id),id]};
        }
        if(target==='row')return {...selection(s,id),message:'sameRow'};
      }
    }
    return s;
  }
  function tally(s,side){
    const chosen=n=>s.pair?n>=s.limit:s.op==='lt'?n<s.limit:n>s.limit;
    const all=s[side],count=all.filter(chosen).length;
    return {count,total:all.length,chosen};
  }
  function summary(s){
    const min=Math.min(...s.a),max=Math.max(...s.a),second=s.pair?Math.max(...s.b):min;
    return {min,max,second,gap:Math.abs(max-second)};
  }
  const result=(body,key)=>'<div data-lab-result data-stem-result="'+key+'" class="s85-result">'+body+'</div>';
  const rowId=(side,i)=>side+':'+i;
  function display(s,u){
    const {t,visible,button,range,select,math}=u;
    const words=(zh,en)=>M.escape(t(zh,en));
    const groups=s.pair?['a','b']:['a'];
    const complete=s.read||visible('complete'),split=s.pair&&complete&&visible('split');
    const showLimit=complete&&(s.read||s.pair)&&visible('boundary');
    const extremes=complete&&visible('extremes'),span=summary(s);
    const conflicts=visible('check')?check(s):[];
    const inspect=s.read&&s.row!==null;
    const [min,max]=limits(s),current=value(s,s.id);
    const allIds=groups.flatMap(side=>ids(s,side)),rows=stems(s);
    const group=side=>side==='a'?t('甲','A'):t('乙','B');
    const toggle=(key,zh,en)=>u.reveal(key,[zh,en],['隱藏'+zh,'Hide '+en.toLowerCase()]);
    const wrap=items=>'<div class="s85-actions">'+items+'</div>';
    const prompt=s.read?(s.sample==='hundred'?t('99 變成 100，莖和葉怎樣改？','What changes when 99 becomes 100?'):
      t('空行和葉 0 各代表甚麼？','How does an empty row differ from a zero leaf?')):
      s.pair?t('哪組的最高分較高？至少 '+s.limit+' 分的比例也較高嗎？',
        'Which group has the higher maximum? Is its proportion scoring at least '+s.limit+' also higher?'):
      t('如果兩張卡相同，要記多少片葉？','If two cards match, how many leaves do they need?');
    const chip=(id)=>{
      const done=s.placed.includes(id);
      const name=(s.pair?group(id[0])+' · ':'')+value(s,id);
      return '<button data-lab-action="id" data-value="'+id+'" data-stem-card="'+id+'"'+
        (complete?'':' data-object="card:'+id+'"')+' aria-pressed="'+(s.id===id)+'" aria-label="'+
        words('第 '+(Number(id.slice(1))+1)+' 張','Card '+(Number(id.slice(1))+1))+' · '+M.escape(name)+
        (!complete&&done?' · '+words('已記','Plotted'):'')+'"'+(done&&!complete?' data-recorded':'')+'>'+
        value(s,id)+'</button>';
    };
    const shelf=side=>'<div class="s85-cards" data-side="'+side+'">'+
      (s.pair?'<strong>'+group(side)+'</strong>':'')+ids(s,side).map(chip).join('')+'</div>';
    const tray=s.read?'':'<div class="s85-tray" data-receiver="tray">'+groups.map(shelf).join('')+'</div>';
    const rendered=side=>complete?ordered(s,side):s.placed.filter(id=>id[0]===side);
    const picked=s.id;
    const leafButton=(id,small=false)=>{
      const num=value(s,id),side=id[0],isExtreme=extremes&&(s.read?(num===span.min||num===span.max):num===(side==='a'?span.max:span.second));
      const mark=showLimit?(tally(s,side).chosen(num)?'yes':num===s.limit?'equal':'no'):'';
      const selected=!inspect&&id===picked;
      const name=(s.pair?group(side)+' · ':'')+t('莖','Stem')+' '+stem(num)+' · '+t('葉','Leaf')+' '+leaf(num);
      const attrs=complete?(s.read?'data-receiver="boundary:'+num+'"':''):'data-object="leaf:'+id+'" data-receiver="leaf:'+id+'"';
      const highlights=(isExtreme?' data-extreme':'')+(mark?' data-mark="'+mark+'"':'');
      if(small)return '<span'+highlights+(selected?' data-selected':'')+'>'+leaf(num)+'</span>';
      return '<button class="s85-leaf" '+attrs+' data-leaf="'+id+'" data-lab-action="'+(complete?'inspectLeaf':'swap')+
        '" data-value="'+id+'" aria-pressed="'+selected+'" aria-label="'+M.escape(name)+'"'+
        (s.swap===id&&!complete?' data-swap':'')+highlights+
        (!complete&&conflicts.flat().includes(id)?' data-conflict':'')+'>'+leaf(num)+'</button>';
    };
    function sideCell(side,row,left){
      const items=rendered(side).filter(id=>inRow(s,id,side,row));
      const arg=rowId(side,row),called=words('放到莖','Place on stem')+' '+row+(s.pair?' · '+group(side):'');
      const empty=!items.length&&!ids(s,side).some(id=>inRow(s,id,side,row));
      const rowLabel=complete?'':'<button class="s85-end" data-lab-action="row" data-value="'+arg+'" aria-label="'+called+'">'+
        (empty?'':'＋')+'</button>';
      // Keep an entire outward sequence on one line when six full-size buttons cannot fit.
      // The same group of leaves can expand into individual 44 px controls by tapping the line.
      const compact=s.pair&&complete&&items.length?
        '<button class="s85-compact" data-lab-action="magnify" data-value="'+arg+'" aria-expanded="'+(s.zoom===arg)+
        '" aria-label="'+words('展開或收起葉','Expand or collapse leaves')+' '+group(side)+' '+row+'">'+
        (s.zoom===arg?words('收起','Close'):items.map(id=>leafButton(id,true)).join(' '))+'</button>':'';
      return '<div class="s85-cell'+(left?' s85-left':'')+'" data-side="'+side+'"'+
        (complete?'':' data-receiver="row:'+arg+'"')+'>'+
        compact+items.map(id=>leafButton(id)).join('')+rowLabel+'</div>';
    }
    function diagram(sides){
      const both=sides.length===2,unit=s.read?words('時間（分鐘）','Time (min)'):s.pair?words('分數','Marks'):'';
      const title=side=>'<strong data-side="'+side+'">'+(s.pair?group(side)+' · ':'')+words('葉','Leaves')+'</strong>';
      const head=(both?title('a'):'')+'<strong>'+words('莖','Stem')+'</strong>'+title(sides.at(-1));
      return '<div class="s85-table'+(both?' s85-two':'')+'">'+(unit?'<div class="s85-unit">'+unit+'</div>':'')+
        '<div class="s85-line s85-head">'+head+'</div>'+rows.map(row=>{
          const key='both:'+row,marked=inspect?s.row===row:complete?stem(current)===row:false;
          const mid=complete?(s.read?'<button class="s85-stem" data-lab-action="inspect" data-value="'+row+'">'+row+'</button>':
            '<strong class="s85-stem">'+row+'</strong>'):
            '<button class="s85-stem" data-lab-action="row" data-value="'+key+'" data-receiver="row:'+key+'">'+row+'</button>';
          return '<div class="s85-line" data-stem="'+row+'"'+(marked?' data-focus':'')+'>'+
            (both?sideCell('a',row,true):'')+mid+sideCell(sides.at(-1),row,false)+'</div>';
        }).join('')+'</div>';
    }
    function rateText(side){
      const {count,total}=tally(s,side),rounded=Math.round(1000*count/total);
      return (s.pair?group(side)+'　':'')+M.fraction(count,total)+' × 100% '+
        (rounded*total===1000*count?'= ':'≈ ')+rounded/10+'%';
    }
    function readLimit(){
      const op=s.pair?'≥':s.op==='lt'?'&lt;':'&gt;';
      const handle=s.read?'<button class="s85-threshold" data-object="limit" aria-label="'+words('拖到一片葉設定界線','Drag onto a leaf to set the threshold')+'">'+
        '↕ '+op+' '+s.limit+'</button>':'';
      let html='<div class="s85-boundary">'+(s.read?wrap(handle+button('op',['少於','Less than'],'lt',s.op==='lt')+
        button('op',['多於','More than'],'gt',s.op==='gt')):'')+range('limit',s.read?['界線（分鐘）','Threshold (min)']:['至少（分）','At least (marks)'],s.limit,min,max+1)+
        '<div class="s85-help">'+(s.read?t('拖界線牌到一片葉，或調整刻度。底線表示符合條件，虛線框表示剛好相等。','Drag the threshold onto a leaf or move the slider. Underline = included, dashed = equal.'):
          t('有底線的葉達標。','Underlined leaves meet the threshold.'))+'</div>';
      html+=wrap(toggle('count','符合筆數','Count')+toggle('share','百分率','Percentage'));
      if(visible('count'))html+=result(groups.map(side=>{
        const {count,total}=tally(s,side);
        return (s.pair?group(side)+'　':'')+count+' / '+total;
      }).join('　'),'count');
      if(visible('share'))html+=result(groups.map(side=>math(rateText(side))).join(''),'share');
      return html+'</div>';
    }
    let leading='',results='',controls='',tail='';
    if(!s.read){
      leading='<div class="s85-title">'+(complete?words('標準圖','Ordered diagram'):words('草稿','Working diagram'))+'</div>';
      controls+=wrap(u.reveal('complete',['揭示完整莖葉圖','Reveal complete diagram'],['隱藏完整莖葉圖','Hide complete diagram'])+
        (complete&&s.pair?u.reveal('split',['拆成兩圖','Separate diagrams'],['合併兩圖','Combine diagrams']):'')+
        (!complete?toggle('check','次序檢查','Order check'):''));
      if(visible('check')&&!complete){
        const wrong=conflicts[0];
        const detail=wrong?t('從莖向外讀。這兩片葉要對調嗎？','Read outwards. Should these two leaves switch places?')+
          '　'+wrong.map(id=>leaf(value(s,id))).join(' → '):
          s.placed.length===allIds.length?t('每行均已由小至大排列。','Each row is in order.'):
          t('目前沒有逆序，還有資料未記。','No inversions yet. Some cards are still unplotted.');
        results+=result(detail,'check');
      }
      if(!complete && s.placed.includes(s.id)){
        tail+=wrap(button('take',[ '取回 '+current,'Take back '+current]));
      }
      if(!complete && s.message){
        const messages={
          side:['先核對甲、乙兩組。這張卡應放在哪一側？','Check the group. Which side should the card go on?'],
          stem:['這一行的莖不符。遮住個位再看。','Wrong stem. Cover the units digit and look again.'],
          already:['這張卡已記一次，試找另一張。','This card is already plotted. Look for a different card.'],
          added:['已記入一次。','Counted once.'],
          taken:['已取回這一張卡。','This card is back in the tray.'],
          swapped:['已交換兩片葉。','Leaves swapped.'],
          edited:['只取回了改動的一張，請重新放入。','Only the edited card was removed. Plot it again.'],
          sameRow:['只可在同一組、同一莖內調序。','Reorder leaves only within one group and stem.']
        };
        tail+='<span role="status" data-stem-message="'+s.message+'">'+u.text(messages[s.message])+'</span>';
      }
    }
    controls+=wrap(toggle('place-value',s.read?'所選讀數':'分拆',s.read?'Reading':'Place value')+
      toggle('key','圖例','Key')+toggle('decode','還原數據','Recovered data'));
    if(visible('place-value')){
      const expression=math(current+' = '+stem(current)+' × 10 + '+leaf(current));
      if(inspect){
        const count=s.a.filter(n=>stem(n)===s.row).length;
        results+=result(s.row*10+'–'+(s.row*10+9)+' '+t('分鐘','min')+'　'+(count?t(count+' 筆',count+' recorded'):t('沒有資料','No observations')),'place-value');
      }else results+=result(expression,'place-value');
    }
    if(visible('key')){
      const large=s.digits===3||s.sample==='hundred';
      const key=large?t('圖例　10 | 3 表示 103。','Key: 10 | 3 means 103.'):t('圖例　3 | 2 表示 32。','Key: 3 | 2 means 32.');
      results+=result(key+' '+t('個位是葉，其餘數位作莖。','Units form the leaf. All other digits form the stem.'),'key');
    }
    if(visible('decode')){
      const line=side=>rendered(side).map(id=>value(s,id)).sort((a,b)=>a-b).join(', ')||'—';
      results+=result((complete?'':words('只計已記的資料','Plotted only')+'　')+
        groups.map(side=>'<div class="math">'+(s.pair?group(side)+'　':'')+line(side)+'</div>').join(''),'decode');
    }
    if(s.read||s.pair){
      if(complete){
        controls+=wrap((s.read?toggle('size','葉的總數','Leaf count'):'')+
          toggle('extremes',s.read?'最長與最短':'兩組最大值',s.read?'Longest and shortest':'Maxima')+
          toggle('boundary',s.read?'界線':'達標比例',s.read?'Threshold':'Pass rates'));
        if(s.read&&visible('size'))results+=result(rows.map(r=>s.a.filter(n=>stem(n)===r).length).join(' + ')+' = '+s.a.length+' '+t('筆','observations'),'size');
        if(extremes){
          const {max:a,second:b,gap}=span;
          results+=result((s.pair?group('a')+' '+a+'　'+group('b')+' '+b+(a===b?'　'+t('並列','Tied'):''):'')+
            math(Math.max(a,b)+' − '+Math.min(a,b)+' = '+gap+' '+(s.read?t('分鐘','min'):t('分','marks'))),'extremes');
        }
        if(showLimit)controls+=readLimit();
      }else controls+='<small class="s85-help">'+words('打開完整圖可拆成兩圖、比較最大值和達標比例。','Open the full diagram to separate groups or compare maxima and shares.')+'</small>';
      controls+=wrap(s.read?button('sample',['空行及零','Zero or blank'],'normal',s.sample==='normal')+
        button('sample',['跨過 100','Across 100'],'hundred',s.sample==='hundred'):
        button('sample',['人數相同','Equal sizes'],'normal',s.sample==='normal')+
        button('sample',['人數不同','Unequal sizes'],'unequal',s.sample==='unequal'));
    }
    if(!s.read){
      controls+=range('value',[ '改動所選資料','Edit selection'],current,min,max);
    }
    controls+=wrap(toggle('edit',s.read?'資料編輯':'選卡及位數',s.read?'Data editor':'Card and digits'));
    if(visible('edit')){
      controls+='<div class="s85-edit">'+
        select('id',['所選資料','Selected datum'],s.id,allIds.map(id=>[id,(s.pair?group(id[0])+' ':'')+(Number(id.slice(1))+1)+' · '+value(s,id)]))+
        (s.read?range('value',['時間（分鐘）','Time (min)'],current,min,max):
          select('digits',['位數','Digits'],s.digits,[[2,['一至兩位','1–2 digits']],[3,['三位','3 digits']]])+
          '<small>'+words('切換時全組加減 100，重新建圖。','Switching shifts all data by 100 and clears the draft.')+'</small>'+
          (!complete?select('destination',['放入莖','Place on stem'],'',[['',['選擇莖','Choose a stem']],...rows.map(i=>[i,i])]):''))+'</div>';
    }
    const help=s.read?t('點一片葉或一個莖，再試讀。','Select a leaf or stem, then read it.'):
      complete?(s.pair&&!split?t('由中間的莖向兩旁讀，按葉追查原卡。','Read outwards from the stem. Tap leaves to trace a card.'):
        t('收起標準圖，可返回原草稿。','Hide the ordered view to continue your draft.')):
      s.swap?t('選同一行另一片葉交換，或取回這張卡。','Select another leaf in the same row to swap, or take the card back.'):
      t('把卡拖到一行，或先選卡再點莖。拖葉交換位置。','Drag a card, or pick a card and tap a stem. Drag leaves to swap.');
    const grid=split?'<div class="s85-split">'+diagram(['a'])+diagram(['b'])+'</div>':diagram(groups);
    const showResults=complete&&!s.read||showLimit;
    return '<div class="s85" data-classroom-activity="stem-'+s.mode+'"><div class="s85-stage">'+
      '<p>'+prompt+'</p>'+tray+'<div class="s85-status">'+leading+'<small>'+help+'</small></div>'+grid+
      (showResults?'<span data-lab-result></span>':'')+'<div class="s85-feedback">'+tail+'</div>'+results+'</div>'+
      '<div class="s85-tools">'+controls+'</div></div>';
  }
  section.modules=['single','pair','read'].map((mode,i)=>({
    title:[['莖葉分拆','Split data'],['背對背莖葉圖','Back-to-back'],['讀圖與界線','Reading and thresholds']][i],
    initial:()=>initial(mode),reset:()=>initial(mode),act,render:display,
    resultKeys:['complete','check','decode','key','place-value','extremes','count','share','size','boundary'],
    presentationActions:['id','inspect','inspectLeaf','magnify','op'],
    resetPresentationOn:['sample'],
    recordChange:(s,next)=>['sample','digits','a','b','placed','limit'].some(key=>s[key]!==next[key]),
    clearRevealsOnChange:(s,next)=>s.sample!==next.sample,
    restore:(saved,now)=>({...saved,message:'',swap:null,op:now.op}),
    cancelSelection:s=>s.swap?selection(s):s,
    handleInvalidDrop:true,
    canDrop:(s,from,to)=>from==='limit'?to.startsWith('boundary:'):
      to.startsWith('row:')||to.startsWith('leaf:')||from.startsWith('leaf:')&&to==='tray',
    dragPreview:(s,from)=>{
      if(from==='limit')return (s.op==='lt'?'&lt;':'&gt;')+' '+s.limit;
      const [kind,id]=from.split(':'),v=value(s,id);
      return kind==='card'?v:leaf(v);
    }
  }));
  const api={section,initial,act,check,value,stem,leaf,stems,ordered,limits,tally,summary};
  root.S1Stem85=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
