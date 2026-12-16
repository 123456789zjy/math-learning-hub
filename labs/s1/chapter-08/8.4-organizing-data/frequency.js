(function(root){
  'use strict';
  const chapter=root.S1Labs?.[8] || require('../../../../assets/s1-chapter-08.js');
  const M=root.MathRenderer || require('../../../../assets/shared/math-renderer.js');
  const section=chapter.sections[3];
  // Time is stored in tenths. The two grouped examples have independent records.
  function dataset(kind){
    return {kind,data:kind==='hits'?[2,4,1,3,0,6,4,2,4,5]:[18,31,46,53,62,45,62,19,24,87],
      width:kind==='hits'?1:kind==='time'?20:10,idx:0,done:[],pins:[null,null],pin:0};
  }
  function initial(grouped){
    return {...dataset(grouped?'time':'hits'),other:grouped?dataset('score'):null,
      mode:'sort',trace:null,message:null};
  }
  const widths={hits:[1],time:[10,20,25,50],score:[5,10,20]};
  const format=(s,n)=>s.kind==='time'?(n/10).toFixed(1):String(n);
  const count=s=>(s.kind==='hits'?10:100)/s.width;
  const interval=(s,lo,hi)=>format(s,lo)+(lo===hi?'':'–'+format(s,hi));
  const name=(s,i)=>interval(s,i*s.width,(i+1)*s.width-1);
  const inside=(n,max)=>Number.isInteger(n)&&n>=0&&n<max;
  const replace=(a,j,n)=>a.map((v,i)=>i===j?n:v);
  const rowOf=(s,id)=>Math.floor(s.data[id]/s.width);
  const frequency=(s,full)=>chapter.model.frequency(full?s.data:s.done.map(id=>s.data[id]),s.width,0,count(s));
  function selection(s){
    if(s.pins.includes(null))return null;
    const a=Math.min(...s.pins),b=Math.max(...s.pins);
    const rows=frequency(s,true).slice(a,b+1);
    return {a,b,name:interval(s,rows[0].lo,rows.at(-1).hi),counts:rows.map(r=>r.count),
      total:chapter.model.sum(rows.map(r=>r.count))};
  }
  function place(s,id,i){
    if(!inside(id,s.data.length)||!inside(i,count(s)))return s;
    const mode='sort',idx=id;
    if(s.done.includes(id))return {...s,mode,idx,message:{type:'repeat'}};
    if(rowOf(s,id)!==i)return {...s,mode,idx,message:{type:'wrong',row:i}};
    return {...s,mode,idx,done:[...s.done,id],message:{type:'placed'}};
  }
  function clip(s,pin,i){
    if(s.mode!=='span'||!inside(i,count(s))||!inside(pin,2))return s;
    const pins=s.pins[pin]===i?s.pins:replace(s.pins,pin,i);
    return {...s,pins,pin:1-pin,message:null};
  }
  function act(s,key,v){
    const i=Number(v);
    switch(key){
      case 'dataset': {
        if(!s.other||s.other.kind!==v)return s;
        const {mode,trace,message,other,...saved}=s;
        return {...other,other:saved,mode:'sort',trace:null,message:null};
      }
      case 'mode':
        return ['sort','trace','span'].includes(v)?{...s,mode:v,message:null,trace:null}:s;
      case 'idx':
        return inside(i,s.data.length)?{...s,idx:i,message:null}:s;
      case 'width':
        if(!widths[s.kind].includes(i)||i===s.width)return s;
        return {...s,width:i,trace:null,pin:0,pins:[null,null],message:{type:'regroup'}};
      case 'value': {
        const n=i*(s.kind==='time'?10:1);
        if(v===''||!inside(n,count(s)*s.width)||n===s.data[s.idx])return s;
        const undoCount=s.done.includes(s.idx);
        return {...s,data:replace(s.data,s.idx,n),done:undoCount?s.done.filter(j=>j!==s.idx):s.done,
          message:undoCount?{type:'check'}:null};
      }
      case 'remove':
        return s.done.includes(s.idx)?{...s,done:s.done.filter(j=>j!==s.idx),message:null}:s;
      case 'pin':
        return inside(i,2)?{...s,pin:i,message:null}:s;
      case 'clear':
        return {...s,pins:s.pins.every(p=>p===null)?s.pins:[null,null],pin:0,message:null};
      case 'destination':
        if(v===''||!inside(i,count(s)))return s;
        if(s.mode==='trace')return {...s,trace:i,message:null};
        if(s.mode==='span')return clip(s,s.pin,i);
        return place(s,s.idx,i);
      case 'drop': {
        const m=/^(v|pin)(\d+)\|row(\d+)$/.exec(v);
        if(!m)return s;
        return m[1]==='v'?place(s,+m[2],+m[3]):clip(s,+m[2],+m[3]);
      }
      default:return s;
    }
  }
  // A feedback message, a retry, or a different card focus should not consume Undo.
  const recordChange=(a,b)=>['kind','data','width','done','pins'].some(k=>a[k]!==b[k]);
  const restore=(saved,now)=>({...saved,message:null,mode:saved.kind===now.kind?now.mode:saved.mode,
    trace:saved.width===now.width&&saved.kind===now.kind?now.trace:null});

  function feedback(s,u){
    const t=u.t,n=format(s,s.data[s.idx]),id=s.idx+1;
    const m=s.message;
    if(m?.type==='wrong'){
      const lo=m.row*s.width,hi=lo+s.width-1;
      return t('第 '+id+' 筆','Record '+id)+' · '+n+(s.data[s.idx]<lo?' < '+format(s,lo):' > '+format(s,hi))+
        ' · '+t('超出這一列的範圍，請再試。','Outside this row. Try again.');
    }
    if(m?.type==='repeat')return t('第 '+id+' 筆已點過，沒有加劃。','Record '+id+' was already counted. No extra mark.');
    if(m?.type==='check')return t('這筆已改動，請重新點算。','This value changed. Count this record again.');
    if(m?.type==='regroup')return t('已點的資料已重新分組。','Counted records have been regrouped.')+
      (s.mode==='span'?t(' 請重選範圍。',' Select the range again.'):'');
    if(m?.type==='placed')return t('第 '+id+' 筆已記入','Record '+id+' added to')+' '+name(s,rowOf(s,s.idx))+' ✓';
    if(s.mode==='trace')return t('點一列，找出每一劃來自哪一筆。','Tap a row to trace each tally to a record.');
    if(s.mode==='span')return t('拖 A、B 夾到兩列，或依次點兩列。','Drag A and B to rows or tap two rows in turn.');
    return t('拖一筆到表中，或選卡後點一列。','Drag a card into the table or tap a card, then a row.');
  }
  function marks(n){
    if(!n)return '';
    let path='';
    for(let i=0;i<n;i++){
      const x=Math.floor(i/5)*34+4;
      path+=i%5===4?'M'+(x-3)+' 18l27 -14':'M'+(x+i%5*7)+' 2v18';
    }
    const length=34*Math.floor(n/5)+7*(n%5);
    return '<svg class="f84-marks" width="'+(length*1.28)+'" aria-hidden="true" viewBox="0 0 '+length+' 22"><path d="'+path+'" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>';
  }
  function grid(s,u,rows,selected,full){
    const t=u.t,group=s.kind!=='hits';
    const label=group?t('組別','Class'):t('次數','Hits');
    const heading='<div class="f84-head"><span>'+label+'</span><span>'+t('點算','Tally')+'</span><span>'+t('頻數','Frequency')+'</span></div>';
    const step=rows.length>5?rows.length/2:rows.length;
    const columns=[];
    for(let j=0;j<rows.length;j+=step){
      const list=rows.slice(j,j+step).map((r,k)=>{
        const i=j+k,active=selected(i),shown=full||s.done.length===s.data.length||r.count>0;
        const pin=s.mode==='span'?s.pins.map((p,n)=>p===i?'AB'[n]:'').join(''):'';
        const aria=name(s,i)+(shown?', '+t('頻數','frequency')+' '+r.count:'')+(pin?', '+pin:'');
        return '<button type="button" class="f84-row" data-lab-action="destination" data-value="'+i+'" data-receiver="row'+i+
          '" aria-label="'+aria+'" data-selected="'+active+'"><span>'+name(s,i)+'</span><span class="f84-tally">'+
          marks(r.count)+'</span><b>'+(shown?r.count:'')+'</b>'+(pin?'<small>'+pin+'</small>':'')+'</button>';
      }).join('');
      columns.push('<div class="f84-column">'+heading+list+'</div>');
    }
    return '<div class="f84-grid" data-columns="'+columns.length+'">'+columns.join('')+'</div>';
  }
  function cards(s,u,selected,full){
    return '<div class="f84-cards">'+s.data.map((n,i)=>{
      const marked=s.done.includes(i),value=format(s,n);
      const linked=selected(rowOf(s,i))&&(s.mode==='span'||full||marked);
      const aria=u.t('第 '+(i+1)+' 筆','Record '+(i+1))+', '+value+(marked?', '+u.t('已點','Counted'):'')+(linked?', '+u.t('選中範圍','In selection'):'');
      return '<button type="button" class="f84-card" data-lab-action="idx" data-value="'+i+'" aria-label="'+aria+
        '" aria-pressed="'+(s.idx===i)+'" data-counted="'+marked+'" data-linked="'+linked+'"'+
        (s.mode==='sort'?' data-object="v'+i+'"':'')+'><small>'+String(i+1).padStart(2,'0')+(marked?' ✓':'')+
        '</small><span>'+value+'</span></button>';
    }).join('')+'</div>';
  }
  function panel(s,u,span){
    const t=u.t,group=s.kind!=='hits';
    const toggle=(k,a,b)=>u.reveal(k,[a,b],['隱藏'+a,'Hide '+b.toLowerCase()]);
    const modeButtons=[['sort','點算','Count'],['trace','查來源','Trace'],['span','圈選範圍','Select range']].map(([key,zh,en])=>
      u.button('mode',[zh,en],key,s.mode===key)).join('');
    const pins=['A','B'].map((p,i)=>u.button('pin',p+' · '+(s.pins[i]===null?'—':name(s,s.pins[i])),i,i===s.pin)
      .replace('<button ','<button data-object="pin'+i+'" ')).join('');
    const showSum=u.visible('sum'),showRate=group&&u.visible('rate');
    let result='';
    if(s.mode==='span'&&span){
      result='<div class="f84-scope">'+t('全體記錄中','All records')+' · '+span.name+'</div>';
      if(showSum||showRate){
        const equation=span.counts.length>1?span.counts.join(' + ')+' = '+span.total:String(span.total);
        result+='<div class="f84-result" data-lab-result>'+
          (showSum?u.math(equation):'')+
          (showRate?u.math(M.fraction(span.total,s.data.length)+' × 100% = '+100*span.total/s.data.length+'%'):'')+'</div>';
      }
    }
    const edit=u.visible('edit-inputs'),decimal=s.kind==='time';
    return '<div class="f84-panel"><div class="f84-modes">'+modeButtons+'</div>'+
      (s.mode==='span'?'<div class="f84-pins">'+pins+u.button('clear',['清除','Clear'])+'</div>'+result:'')+
      (s.mode==='span'&&(showSum||showRate)&&!span?'<small>'+t('先圈選兩端。','Set both ends first.')+'</small>':'')+
      (group?'<div class="f84-group">'+u.select('dataset',['記錄','Data'],s.kind,[['time',['時間','Time']],['score',['得分','Score']]])+
        u.select('width',['組距','Class width'],s.width,widths[s.kind].map(w=>[w,format(s,w)]))+'</div>':'')+
      '<div class="f84-actions">'+toggle('edit-inputs','編輯數據','Edit data')+
      (s.done.includes(s.idx)?u.button('remove',['取消這一筆','Uncount card']):'')+'</div>'+
      (edit?'<div class="f84-edit">'+u.select('idx',['觀察資料','Select a datum'],s.idx,s.data.map((n,i)=>[i,(i+1)+' · '+format(s,n)]))+
        u.range('value',['改動所選資料','Change selected datum'],s.data[s.idx]/(decimal?10:1),0,decimal?9.9:group?99:9,decimal?.1:1)+
        (s.mode==='sort'?u.select('destination',['放入組別','Place in row'],'',[['',['選擇組別','Choose row']],...Array.from({length:count(s)},(_,i)=>[i,name(s,i)])]):'')+'</div>':'')+
      '</div>';
  }
  function render(s,u){
    const t=u.t,full=u.visible('complete'),span=selection(s),rows=frequency(s,full);
    const buttons='<div class="f84-actions f84-reveals">'+u.reveal('complete',['完整分布','Full table'],['手動點算','Manual count'])+
      (s.mode==='span'?u.reveal('sum',['合計','Total'],['隱藏合計','Hide total'])+
        (s.kind!=='hits'?u.reveal('rate',['百分率','Percentage'],['隱藏百分率','Hide percentage']):''):'')+'</div>';
    const selected=i=>s.mode==='span'?(s.pins.includes(i)||!!span&&i>=span.a&&i<=span.b):
      s.mode==='trace'?s.trace===i:s.message?.type==='placed'&&i===rowOf(s,s.idx);
    const heading=s.kind==='hits'?t('每局命中次數','Hits per round'):
      s.kind==='time'?t('時間（記至 0.1 秒）','Time (nearest 0.1 s)'):t('得分（整數）','Score (whole marks)');
    const prompt=s.mode==='span'?
      (s.kind==='hits'?t('多於 2 次和至少 2 次，相差哪幾局？','More than 2 or at least 2 hits. Which rounds make the difference?'):
      t('圈選相鄰兩組，佔全部記錄多少？','What share of the records falls in two adjacent classes?')):
      s.mode==='trace'?t('哪幾筆讓這一列多了一劃？','Which records contributed to this row?'):
      s.kind==='hits'?(s.data[1]===s.data[6]?
        t('第 2、7 局各命中 '+s.data[1]+' 次。只計這兩局，應畫多少劃？','Rounds 2 and 7 each have '+s.data[1]+' hits. How many tallies for these two rounds alone?'):
        t('第 2、7 局的記錄有變。兩劃分別應放在哪一列？','Where does each tally for rounds 2 and 7 belong now?')):
      t('只差一格，會落在同一組嗎？','Could one step change the class?');
    const showRaw=!u.visible('cover')||s.mode==='sort';
    const total=full?s.data.length:s.done.length;
    const long=rows.length>10;
    const note='<div class="f84-note" role="status" data-wrong="'+(s.message?.type==='wrong')+'">'+
      (showRaw?feedback(s,u):t('只看頻數表，能否知道每筆的原值？','Can the table alone recover every value?'))+'</div>';
    return '<div class="f84" data-classroom-activity="'+s.kind+'"'+(long?' data-long':'')+'>'+
      (long?'<div class="f84-strip">'+note+buttons+'</div>':'')+'<div class="f84-stage">'+
      '<div class="f84-top"><strong>'+heading+'</strong><span class="f84-meter" '+(full?'data-lab-result':'')+'>'+
      (full?t('全表','Full table'):t('已點','Counted'))+' '+total+' / '+s.data.length+'</span></div>'+
      (showRaw?cards(s,u,selected,full):'')+
      (long?'':note)+grid(s,u,rows,selected,full)+(long?'':buttons)+
      (s.kind!=='hits'?'<div class="f84-caption">'+t('按記錄值分組，兩端都計入。','Both endpoints are included for recorded values.')+'</div>':'')+
      '</div><aside><p class="f84-prompt">'+prompt+'</p>'+panel(s,u,span)+
      (s.mode!=='sort'?u.reveal('cover',['遮住原卡','Cover cards'],['顯示原卡','Show cards']):'')+'</aside></div>';
  }
  section.modules=section.modules.map((old,index)=>({
    title:old.title,initial:()=>initial(index===1),reset:()=>initial(index===1),act,render,recordChange,restore,
    clearRevealsOnChange:(before,after)=>before.kind!==after.kind,
    resultKeys:['complete','sum','rate'],
    dragPreview(s,key){return key[0]==='v'?format(s,s.data[+key.slice(1)]):'AB'[+key.at(-1)];}
  }));
  if(typeof module!=='undefined'&&module.exports)module.exports={section,initial,act,frequency,selection,recordChange,restore};
})(globalThis);
