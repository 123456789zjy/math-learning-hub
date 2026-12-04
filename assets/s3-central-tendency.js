(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,C=G.colors,V=G.frame(0,0,1);
  const b=(z,e)=>[z,e],sum=xs=>xs.reduce((a,x)=>a+x,0),ordered=xs=>xs.slice().sort((a,b)=>a-b);
  const txt=x=>G.number(G.round(x,5)),clamp=(n,a,b)=>G.clamp(n,a,b),int=(v,a,b)=>Number.isInteger(+v)&&+v>=a&&+v<=b;
  const asNum=q=>q?Number(q[0])/Number(q[1]):null;
  const ratio=(n,d)=>N.calc('÷',N.parse(String(n)),N.frac(d));
  const fraction=q=>String(q[0])+(q[1]===1n?'':'/'+q[1]),fmt=s=>M.escape(s).replace(/([−-]?\d+)\/(\d+)/g,(_,n,d)=>M.fraction(n.replace('-','−'),d));
  const equals=(raw,q)=>N.same(N.parse(String(raw).trim().replace(/−/g,'-')),Array.isArray(q)?q:N.parse(String(q)));
  const sameList=(a,b)=>a.length===b.length&&ordered(a).every((x,i)=>x===ordered(b)[i]);
  const textList=xs=>xs.map(txt).join(', ');
  const say=(u,z,e)=>'<p class="lab-caption">'+fmt(u.t(z,e))+'</p>';
  const result=(u,key,z,e)=>'<p data-lab-result data-stat-evidence="'+key+'">'+fmt(u.t(z,e))+'</p>';
  const reveal=(u,k,z,e)=>u.reveal(k,b(z,e),b('收起'+z,'Hide '+e.toLowerCase()));
  const actions=(...s)=>G.actions(s.join(''));
  const select=(u,...args)=>u.select(...args).replace('<label>','<label style="min-width:0;overflow:hidden;padding:2px">');
  const line=(x,y,a,b,c=C.ink,w=2,d='')=>G.line(V,[x,-y],[a,-b],c,w,d);
  const label=(x,y,t,c=C.ink,size=16)=>G.label(V,[x,-y],t,c,size);
  const mark=(x,y,k,c,aria,step=1,r=8)=>G.mark(V,[x,-y],k,c,aria,r).replace('data-step="1"','data-step="'+step+'"');
  function field(k,name,value){return '<label>'+M.escape(name)+' <input type="text" size="10" data-lab-control="'+k+'" value="'+M.escape(value)+'"></label>';}
  function summary(values){
    const d=root.S3DataMeasures.describe(values),n=d.n;
    return {n,total:d.sum,sorted:d.ordered,freq:d.frequency,ranks:n?(n%2?[(n+1)/2]:[n/2,n/2+1]):[],
      modes:d.modes,mean:n?ratio(d.sum,n):null,median:d.median};
  }
  const empty=b('沒有觀測值，未能計算集中量。','There are no observations from which to calculate a centre.');
  const modeText=(m,u)=>m.length?textList(m):u.t('沒有眾數','No mode');
  function statsTable(headers,rows){
    return '<div style="max-width:100%;overflow-x:auto"><table class="lab-table" style="border-collapse:collapse;width:100%;text-align:center"><thead><tr>'+headers.map(x=>'<th scope="col" style="padding:.3em">'+x+'</th>').join('')+'</tr></thead><tbody>'+
      rows.map(r=>'<tr>'+r.map(x=>'<td style="padding:.23em;border-top:1px solid var(--lab-border)">'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  function ids(vals){return vals.map((v,i)=>({id:i+1,v}));}
  const rawInitial=()=>({dots:ids([2,4,4,6,9]),picked:5,next:6,task:'observe',view:'line',centre:'0',paired:0,picks:[],modes:[],checked:'',digit:'',mask:null});
  function rawChange(s,dots,picked=s.picked){
    return {...s,dots,picked,paired:0,picks:[],modes:[],checked:'',mask:null,digit:''};
  }
  function axisScale(vals){
    const lo=Math.min(0,...vals)-1,hi=Math.max(15,...vals)+1,step=360/(hi-lo);
    return {lo,hi,step,x:n=>40+(n-lo)*step,n:x=>lo+(x-40)/step};
  }
  function numberedDots(s){
    return s.dots.slice().sort((a,b)=>a.v-b.v||a.id-b.id);
  }
  function setDatum(s,id,value){
    if(!Number.isFinite(value))return s;
    return rawChange(s,s.dots.map(d=>d.id===id?{id,v:clamp(Math.round(value*2)/2,-15,39)}:d),id);
  }
  function stemEncoding(dots){
    const unit=dots.some(d=>!Number.isInteger(d.v))?0.1:1;
    const groups=new Map();
    for(const {id,v} of dots.slice().sort((a,b)=>a.v-b.v||a.id-b.id)){
      const n=Math.round(Math.abs(v)/unit),stem=(v<0?'−':'')+Math.floor(n/10),leaf=n%10;
      if(!groups.has(stem))groups.set(stem,[]);groups.get(stem).push({id,leaf,v});
    }
    return {unit,groups};
  }
  function rawAct(s,k,v){
    if(k==='task')return {...s,task:v,checked:''};
    if(k==='view'||k==='pick')return {...s,[k==='pick'?'picked':k]:k==='pick'?+v:v,checked:'',mask:null};
    if(k==='datum')return setDatum(s,s.picked,Number(v));
    if(k==='add'&&s.dots.length<14)return {...rawChange(s,[...s.dots,{id:s.next,v:0}],s.next),next:s.next+1};
    if(k==='remove'){const d=s.dots.filter(x=>x.id!==s.picked);return rawChange(s,d,d.at(-1)?.id??0);}
    if(k==='reorder'&&s.dots.length>1)return {...s,dots:s.dots.slice(1).concat(s.dots[0]),checked:''};
    if(k==='centre')return {...s,centre:String(v),checked:''};
    if(k==='rank'){const i=+v;return {...s,picks:s.picks.includes(i)?s.picks.filter(x=>x!==i):s.picks.concat(i),checked:''};}
    if(k==='pair'){
      const n=s.dots.length;
      if(n-2*s.paired<=2)return {...s,checked:'middle'};
      return sameList(s.picks,[s.paired+1,n-s.paired])?{...s,paired:s.paired+1,picks:[],checked:''}:{...s,checked:'ends'};
    }
    if(k==='mode'){const n=+v;return {...s,modes:s.modes.includes(n)?s.modes.filter(x=>x!==n):s.modes.concat(n),checked:''};}
    if(k==='check')return {...s,checked:'claim'};
    if(k==='hide-leaf')return {...s,mask:s.picked,digit:'',checked:''};
    if(k==='digit')return {...s,digit:String(v),checked:''};
    if(k==='leaf-check')return {...s,checked:'leaf'};
    if(k==='preset'){const xs={start:[2,4,4,6,9],even:[1,3,7,9],bimodal:[1,1,4,4,8],stem:[14,17,21,23,28,30],same:[4,4,4],empty:[]}[v];return {...rawInitial(),dots:ids(xs),next:xs.length+1,picked:xs.length,view:v==='stem'?'stem':'line'};}
    return s;
  }
  function stagger(items,toX){
    const rows=[];
    return items.map(item=>{
      const x=toX(item.v);let level=rows.findIndex(xs=>xs.every(px=>Math.abs(px-x)>21));
      if(level<0){level=rows.length;rows.push([]);}rows[level].push(x);
      return {...item,x,level:level+1};
    });
  }
  function dotBoard(s,u){
    const a=summary(s.dots.map(d=>d.v)),candidate=asNum(N.parse(s.centre)),v=axisScale([...a.sorted,...(candidate!==null&&candidate>=-15&&candidate<=39&&s.task!=='observe'?[candidate]:[])]);
    const layout=stagger(numberedDots(s),v.x),maxStack=Math.max(1,...layout.map(p=>p.level)),gap=24,axisY=Math.max(96,maxStack*gap+27),H=axisY+76;
    let body=line(22,axisY,418,axisY,C.ink);const increment=v.hi-v.lo>32?5:2;
    for(let i=Math.ceil(v.lo/increment)*increment;i<=v.hi;i+=increment)body+=line(v.x(i),axisY-3,v.x(i),axisY+4,C.ink,1)+label(v.x(i),axisY+17,txt(i),C.muted,13);
    for(const d of layout)body+=line(d.x,axisY-gap*d.level,d.x,axisY-4,C.grid,1,'3 3');
    for(const d of layout){
      const y=axisY-gap*d.level;body+=mark(v.x(d.v),y,'dot'+d.id,d.id===s.picked?C.orange:C.teal,u.t('觀測值','Observation')+' '+d.id+' = '+txt(d.v),v.step/2,9)+label(v.x(d.v),y,d.id,C.paper,12).replace('stroke-width="3"','stroke-width="0"');
    }
    if(['mean','median'].includes(s.task)&&candidate!==null&&candidate>=-15&&candidate<=39){
      body+=line(v.x(candidate),axisY+5,v.x(candidate),axisY+35,C.purple,2)+mark(v.x(candidate),axisY+43,'centre',C.purple,u.t('我的中心位置','My centre marker'),v.step/Math.max(2,a.n*2))+
        label(v.x(candidate),axisY+64,s.centre,C.purple,13);
    }
    return u.svg(body,b('每個編號表示一個觀測值，可沿數線拖動','Each numbered dot is an individual observation; drag it along the number line'),440,H,'group');
  }
  function stemBoard(s,u){
    const {groups,unit}=stemEncoding(s.dots);const rows=[];
    for(const [stem,ds] of groups){
      rows.push([M.escape(stem),actions(...ds.map(d=>u.button('pick',s.mask===d.id?'□':String(d.leaf),String(d.id),s.picked===d.id)))]);
    }
    return statsTable([M.escape(u.t('莖','Stem')),M.escape(u.t('葉','Leaves'))],rows)+say(u,'圖例：2 | 4 表示 '+txt(24*unit)+'；負莖的負號適用於整個數。','Key: 2 | 4 means '+txt(24*unit)+'. A negative stem applies its sign to the whole value.');
  }
  const rawLab={fromDragStart:true,title:b('移動觀測值與尋找中心','Move observations and locate their centre'),initial:rawInitial,act:rawAct,
    move(s,k,p){
      const a=summary(s.dots.map(d=>d.v)),candidate=asNum(N.parse(s.centre)),v=axisScale([...a.sorted,...(candidate!==null&&candidate>=-15&&candidate<=39&&s.task!=='observe'?[candidate]:[])]);
      if(k.startsWith('dot'))return setDatum(s,+k.slice(3),v.n(p[0]));
      if(k==='centre'){const scale=Math.max(2,2*a.n);return rawAct(s,'centre',fraction(ratio(Math.round(clamp(v.n(p[0]),-15,39)*scale),scale)));}return s;
    },
    render(s,u){
      const a=summary(s.dots.map(d=>d.v)),current=s.dots.find(d=>d.id===s.picked),candidate=asNum(N.parse(s.centre));
      let controls=say(u,'若把最右邊的點向右移 5，哪些集中量會改變？先預測，再移動它。','Predict which centres change if the rightmost dot moves five units to the right. Move it to test your prediction.')+
        select(u,'view',b('表示方式','Representation'),s.view,[['line',b('點圖','Dot plot')],['stem',b('莖葉圖','Stem-and-leaf')]])+
        select(u,'task',b('探究','Investigate'),s.task,[['observe',b('觀察數據','Observe data')],['mean',b('平衡平均數','Balance the mean')],['median',b('配對找中位數','Pair ranks for the median')],['mode',b('選擇眾數','Select the modes')]])+
        (current?select(u,'pick',b('選擇個別觀測值','Select an observation'),s.picked,s.dots.map(d=>[d.id,'#'+d.id+' = '+txt(d.v)]))+u.range('datum',b('移動選取的數值','Move the selected value'),current.v,-15,39,.5):'')+
        actions(s.dots.length<14?u.button('add',b('加入數值 0','Add a zero')):'',current?u.button('remove',b('移走選取的值','Remove selected value')):'',s.dots.length>1?u.button('reorder',b('改變記錄次序','Reorder the record')):'')+
        say(u,'原記錄次序：'+textList(s.dots.map(d=>d.v)),'Recorded order: '+textList(s.dots.map(d=>d.v)));
      if(s.view==='stem'&&s.mask)controls=say(u,'一片葉被遮住了。所有完整觀測值的總和是 '+txt(a.total)+'。用其餘資料還原所遮的葉。','One leaf is covered. The total of the complete observations is '+txt(a.total)+'. Use the visible leaves to reconstruct the missing digit.')+u.button('view',b('回到完整莖葉圖','Return to the complete stem-and-leaf plot'),'stem');
      let build='';
      if(s.view==='stem'&&current)build+=actions(u.button('hide-leaf',b('遮住所選的葉','Cover selected leaf')))+(s.mask?field('digit',u.t('重填所遮數字','Restore the missing digit'),s.digit)+u.button('leaf-check',b('核對葉','Check leaf')):'');
      if(s.checked==='leaf'&&current){const d=Math.round(Math.abs(current.v)/stemEncoding(s.dots).unit)%10,ok=/^\d$/.test(s.digit)&&+s.digit===d;build+=result(u,'leaf',ok?'所填葉數字正確。':'填一個個位數字，完整數值還包括莖。',ok?'The leaf digit is correct.':'Enter one digit. The stem supplies the rest of the value.');}
      if(a.n&&['mean','median'].includes(s.task))build+=field('centre',u.t('我的中心位置（可填分數）','My centre marker (fractions accepted)'),s.centre);
      if(s.task==='median'&&a.n){
        build+=say(u,'在排序後的兩端各選一個位置，再移去這對位置。','Select one rank at each end of the ordered record and remove the pair.')+actions(...a.sorted.map((v,i)=>i<s.paired||i>=a.n-s.paired?'':u.button('rank','#'+(i+1)+' · '+txt(v),String(i+1),s.picks.includes(i+1))),u.button('pair',b('移去所選的一對','Remove selected pair')));
        if(s.checked==='ends'||s.checked==='middle')build+=result(u,'pair',s.checked==='ends'?'選尚未移去的最左及最右位置。':'已剩下中央位置。',s.checked==='ends'?'Choose the leftmost and rightmost remaining ranks.':'Only the central rank or ranks remain.');
      }
      if(s.task==='mode'&&a.n)build+=say(u,'選出所有最高且有重複的數值。若全部只出現一次，留空後核對。','Choose every tallest repeated value. If every value occurs once, leave the selection empty and check.')+actions(...[...a.freq.keys()].map(v=>u.button('mode',txt(v),String(v),s.modes.includes(v))));
      if(s.task!=='observe'&&a.n)build+=u.button('check',b('核對我的選擇','Check my claim'));
      if(s.checked==='claim'&&a.n){
        const ok=s.task==='mean'?equals(s.centre,a.mean):s.task==='median'?s.paired===Math.floor((a.n-1)/2)&&equals(s.centre,a.median):sameList(s.modes,a.modes);
        build+=result(u,'claim',ok?'所構作的集中量正確。':s.task==='mean'?'把中心移至正負離差總和為零的位置。':s.task==='median'?'從兩端移去配對，再取中央值或兩中央值的中點。':'選數值本身；並列時須選出所有最高而重複的數值。',
          ok?'The constructed centre is correct.':s.task==='mean'?'Place the marker where the signed deviations sum to zero.':s.task==='median'?'Pair from the ends, then mark the central value or the midpoint of the remaining two.':'Select the values themselves, including all tied tallest repeated stacks.');
      }
      let rev=actions(reveal(u,'total','總和與個數','Total and count'),reveal(u,'deviations','相對標記的離差','Deviations from marker'),reveal(u,'ranks','中央位置','Central ranks'),reveal(u,'counts','各值的頻數','Value frequencies'));
      if(s.view==='stem'&&s.mask)return G.workspace(stemBoard(s,u),controls)+build;
      if(s.task!=='observe')rev+=reveal(u,'answer','所選集中量','Selected centre');
      if(u.visible('total'))rev+=result(u,'total','總和 '+txt(a.total)+'，個數 '+a.n+'。','Total '+txt(a.total)+', count '+a.n+'.');
      if(!a.n)rev+=result(u,'empty',...empty);
      else{
        if(u.visible('deviations')){const left=sum(a.sorted.map(v=>Math.max(0,(candidate??0)-v))),right=sum(a.sorted.map(v=>Math.max(0,v-(candidate??0))));rev+=candidate===null?result(u,'deviations','請輸入數值標記。','Enter a numerical marker.'):result(u,'deviations','以 '+s.centre+' 為基準：左方總距 '+txt(left)+'，右方總距 '+txt(right)+'；有號和 '+txt(right-left)+'。','About '+s.centre+': total left distance '+txt(left)+', total right distance '+txt(right)+', signed sum '+txt(right-left)+'.');}
        if(u.visible('ranks'))rev+=result(u,'ranks','中央位置 '+a.ranks.join('、')+'，數值 '+textList(a.ranks.map(i=>a.sorted[i-1]))+'。','Central ranks '+a.ranks.join(', ')+', values '+textList(a.ranks.map(i=>a.sorted[i-1]))+'.');
        if(u.visible('counts'))rev+=result(u,'counts','數值 → 頻數：'+[...a.freq].map(([k,v])=>txt(k)+' → '+v).join('，'),'Value → frequency: '+[...a.freq].map(([k,v])=>txt(k)+' → '+v).join(', '));
        if(u.visible('answer')&&s.task!=='observe'){const ans=s.task==='mean'?fraction(a.mean):s.task==='median'?txt(a.median):modeText(a.modes,u);rev+=result(u,'answer',({mean:'平均數',median:'中位數',mode:'眾數'})[s.task]+'：'+ans,({mean:'Mean',median:'Median',mode:'Mode'})[s.task]+': '+ans);}
      }
      return G.workspace(s.view==='line'?dotBoard(s,u):stemBoard(s,u),controls)+build+rev+actions(...[['start','原例','Original'],['even','四個不同值','Four distinct values'],['bimodal','雙眾數','Two modes'],['same','全相同','All equal'],['stem','兩位數','Two-digit data'],['empty','空資料','Empty data']].map(([k,z,e])=>u.button('preset',b(z,e),k)));
    }};
  const groupInitial=()=>({na:3,nb:7,ma:4,mb:8,estimate:'',checked:false});
  const pooling={title:b('合併人數不同的兩組','Pool two groups of different sizes'),initial:groupInitial,
    act(s,k,v){if(k==='check')return {...s,checked:true};if(k==='estimate')return {...s,estimate:v,checked:false};
      if(['na','nb','ma','mb'].includes(k)&&int(v,k[0]==='n'?1:-10,k[0]==='n'?12:20))return {...s,[k]:+v,checked:false};return s;},
    render(s,u){
      const pooled=root.S3DataMeasures.weighted([s.ma,s.mb],[s.na,s.nb]),total=pooled.total,n=pooled.weight,mean=ratio(total,n);
      const fig=u.svg([['A',s.na,s.ma,C.teal],['B',s.nb,s.mb,C.orange]].map(([name,count,m,c],row)=>{
        const y=40+row*73;let body=label(33,y,name,c,19);
        for(let i=0;i<count;i++)body+=G.point(V,[62+i*28,-y],c,8);
        return body+label(213,y+25,u.t('組平均數 ','Group mean ')+txt(m),c,16);
      }).join(''),b('兩組的人數及各自平均數','Group sizes and group means'),435,150);
      let ctl=say(u,'兩組人數不同。若把兩組平均數直接相加再除以 2，是否仍能保持原有總和？','The group sizes differ. Does averaging the two means preserve the original total?');
      for(const k of ['a','b'])ctl+=u.range('n'+k,b(k.toUpperCase()+' 組人數','Group '+k.toUpperCase()+' size'),s['n'+k],1,12)+u.range('m'+k,b(k.toUpperCase()+' 組平均數','Group '+k.toUpperCase()+' mean'),s['m'+k],-10,20);
      let rev=field('estimate',u.t('合併平均數預測','Predicted pooled mean'),s.estimate)+u.button('check',b('核對預測','Check prediction'));
      if(s.checked)rev+=result(u,'claim',equals(s.estimate,mean)?'預測能保持兩組總和。':'先用各組人數乘組平均數。',equals(s.estimate,mean)?'Your prediction preserves the combined total.':'Multiply each group size by its own mean first.');
      rev+=actions(...[['a','A 組總和','Group A total'],['b','B 組總和','Group B total'],['n','合併人數','Pooled count'],['mean','合併平均數','Pooled mean']].map(([k,z,e])=>reveal(u,k,z,e)));
      for(const k of ['a','b'])if(u.visible(k))rev+=result(u,k,k.toUpperCase()+' 組：'+s['n'+k]+' × ('+txt(s['m'+k])+') = '+txt(s['n'+k]*s['m'+k]),'Group '+k.toUpperCase()+': '+s['n'+k]+' × ('+txt(s['m'+k])+') = '+txt(s['n'+k]*s['m'+k]));
      if(u.visible('n'))rev+=result(u,'n','合併人數 '+n,'Pooled count '+n);
      if(u.visible('mean'))rev+=result(u,'mean','合併平均數 '+total+'/'+n+' = '+fraction(mean),'Pooled mean '+total+'/'+n+' = '+fraction(mean));
      return G.workspace(fig,ctl)+rev;
    }};
  const expand=(values,counts)=>values.flatMap((v,i)=>Array(counts[i]).fill(v));
  const cumulative=cs=>cs.reduce((a,n)=>a.concat(a.at(-1)+n),[0]);
  const freqInitial=()=>({inverse:false,values:[0,1,3],counts:[2,3,1],row:1,selected:[],modes:[],pinLo:null,pinHi:null,checked:''});
  function setFrequency(s,i,n){
    if(!int(n,s.inverse&&i===0?1:0,15))return s;
    const counts=s.counts.slice();counts[i]=+n;return {...s,counts,selected:[],modes:[],checked:''};
  }
  function moveToken(s,from,to){
    if(s.inverse||from===to||!s.counts[from]||s.counts[to]>=15)return s;
    const counts=s.counts.slice();counts[from]--;counts[to]++;return {...s,counts,row:to,selected:[],modes:[],checked:''};
  }
  function freqAct(s,k,v){
    if(k==='case')return v==='inverse'?{...freqInitial(),inverse:true,values:[0,1,2],counts:[1,4,3],row:0}:freqInitial();
    if(k==='row')return {...s,row:+v};
    if(k==='count')return s.inverse&&s.row!==0?s:setFrequency(s,s.row,+v);
    if(k==='drop'){const [from,to]=String(v).split('|');return moveToken(s,+from.split('-')[1],+to.slice(3));}
    if(k==='transfer')return moveToken(s,s.row,+v);
    if(k==='rank'||k==='mode'){const prop=k==='rank'?'selected':'modes',n=+v;return {...s,[prop]:s[prop].includes(n)?s[prop].filter(x=>x!==n):s[prop].concat(n),checked:''};}
    if(k==='pin')return {...s,[v==='low'?'pinLo':'pinHi']:s.counts[0],checked:''};
    if(k==='check')return {...s,checked:v};
    return s;
  }
  const frequencyLab={title:b('把頻數轉成排序位置','Expand frequency into ordered ranks'),initial:freqInitial,act:freqAct,
    canDrop:(s,from,to)=>!s.inverse&&/^token-[0-2]-\d+$/.test(from)&&/^row[0-2]$/.test(to)&&s.counts[+from.split('-')[1]]>0,
    render(s,u){
      const a=summary(expand(s.values,s.counts)),cum=cumulative(s.counts),max=Math.max(1,...s.counts);
      let body='',height=55+max*23;
      for(const [i,v] of s.values.entries()){
        const x=84+130*i,y=height-33;
        body+='<g data-receiver="row'+i+'"><rect x="'+(x-55)+'" y="5" width="110" height="'+(height-8)+'" fill="transparent" stroke="'+(s.row===i?C.teal:C.grid)+'"/>';
        for(let j=0;j<s.counts[i];j++){
          const cy=y-j*23-15;
          body+='<g data-object="token-'+i+'-'+j+'" style="touch-action:none;cursor:grab" role="img" aria-label="'+M.escape(u.t('數值','Value')+' '+v)+'"><circle cx="'+x+'" cy="'+cy+'" r="10" fill="'+[C.teal,C.orange,C.blue][i]+'"/><circle cx="'+x+'" cy="'+cy+'" r="12" fill="transparent"/></g>';
        }
        body+=label(x,height-15,v,C.ink,17)+'</g>';
      }
      const fig=u.svg(body,b('三個數值的頻數堆，可把一枚移去另一欄','Stacks of frequencies; move a token to another column'),430,height,'group');
      let controls=select(u,'case',b('任務','Task'),s.inverse?'inverse':'free',[['free',b('由頻數找位置','Find ranks from counts')],['inverse',b('反求正整數頻數','Find possible positive frequencies')]])+
        say(u,s.inverse?'數值 0、1、2 的頻數為 k、4、3。哪些正整數 k 使中位數等於 1？':'哪兩個位置藏在頻數堆的正中央？試把一枚移到另一欄。',
          s.inverse?'Values 0, 1, 2 have frequencies k, 4, 3. Which positive integers k give median 1?':'Which ranks lie in the middle of the stacks? Try moving one token to another column.')+
        (s.inverse?'':select(u,'row',b('選取資料列','Select row'),s.row,s.values.map((x,i)=>[i,txt(x)])))+
        u.range('count',s.inverse?b('正整數 k','Positive integer k'):b('所選列的頻數','Selected row frequency'),s.counts[s.row],s.inverse?1:0,15);
      if(!s.inverse)controls+=actions(...s.values.map((x,i)=>i===s.row?'':u.button('transfer',b('移一枚至 '+x,'Move one to '+x),String(i))));
      const table=statsTable([u.t('數值','Value'),u.t('頻數','Frequency'),...(u.visible('ranges')?[u.t('排序位置','Ordered ranks')]:[])],s.values.map((v,i)=>[txt(v),s.counts[i],...(u.visible('ranges')?[s.counts[i]?(cum[i]+1)+'–'+cum[i+1]:'—']:[])]));
      let build=table;
      if(a.n)build+=say(u,'按排序數位選取中央的一位或兩位。每種邊框顏色對應一列數值。','Select the middle rank or pair on the ordered strip. Border colours match the three value rows.')+
        '<div class="geometry-actions" style="display:flex;flex-wrap:wrap;gap:.25rem">'+s.values.map((v,i)=>Array.from({length:s.counts[i]},(_,j)=>u.button('rank','#'+(cum[i]+j+1),String(cum[i]+j+1),s.selected.includes(cum[i]+j+1)).replace('<button ','<button style="border-bottom:3px solid '+[C.teal,C.orange,C.blue][i]+'" ')).join('')).join('')+'</div>'+u.button('check',b('核對中央位置','Check central ranks'),'ranks')+
        actions(...s.values.map((v,i)=>u.button('mode',b('數值 '+v,'Value '+v),String(v),s.modes.includes(v))),u.button('check',b('核對所選眾數','Check chosen modes'),'modes'));
      if(s.checked==='ranks'||s.checked==='modes'){
        const ok=s.checked==='ranks'?sameList(s.selected,a.ranks):sameList(s.modes,a.modes);
        build+=result(u,'claim',ok?'已正確選出。':s.checked==='ranks'?'先算觀測值總數，再在完整排序中計數。':'只選頻數最高的重複數值，並列時選齊所有。',ok?'Your selection is correct.':s.checked==='ranks'?'Count the observations first, then use ranks in the entire ordered list.':'Select all repeated values tied for highest frequency.');
      }
      if(s.inverse){
        build+=actions(u.button('check',b('試驗目前 k','Test current k'),'trial'),u.button('pin',b('記下下限','Pin lower endpoint'),'low'),u.button('pin',b('記下上限','Pin upper endpoint'),'high'))+
          say(u,'已記下的兩端：'+[s.pinLo??'□',s.pinHi??'□'].join('、'),'Pinned endpoints: '+[s.pinLo??'□',s.pinHi??'□'].join(', '))+u.button('check',b('核對範圍','Check range'),'bounds');
        if(s.checked==='trial')build+=result(u,'trial','k = '+s.counts[0]+' 時，中位數 '+txt(a.median)+'。','At k = '+s.counts[0]+', the median is '+txt(a.median)+'.');
        if(s.checked==='bounds')build+=result(u,'bounds',s.pinLo===1&&s.pinHi===6?'1 ≤ k ≤ 6。k = 7 的中央值為 0 和 1；更多零只會令中央位置更靠近零。':'試驗所記下端點的相鄰整數；下限亦須符合 k > 0。',s.pinLo===1&&s.pinHi===6?'1 ≤ k ≤ 6. At k = 7 the central values are 0 and 1. More zeros move the central ranks into the zero block.':'Try the neighbouring integers outside your pinned endpoints. The lower endpoint must also satisfy k > 0.');
      }
      let rev=actions(...[['n','總數','Total count'],['product','所選列的乘積','Selected row contribution'],['ranges','累積位置','Cumulative ranks'],['mean','平均數','Mean'],['median','中位數','Median'],['mode','眾數','Mode']].map(([k,z,e])=>reveal(u,k,z,e)));
      if(u.visible('n'))rev+=result(u,'n','觀測值總數 N = '+a.n,'Number of observations N = '+a.n);
      if(u.visible('product'))rev+=result(u,'product','所選列：'+s.counts[s.row]+' × '+s.values[s.row]+' = '+s.counts[s.row]*s.values[s.row],'Selected row: '+s.counts[s.row]+' × '+s.values[s.row]+' = '+s.counts[s.row]*s.values[s.row]);
      if(!a.n)rev+=result(u,'empty',...empty);
      else{
        if(u.visible('mean'))rev+=result(u,'mean','平均數 '+a.total+'/'+a.n+' = '+fraction(a.mean),'Mean '+a.total+'/'+a.n+' = '+fraction(a.mean));
        if(u.visible('median'))rev+=result(u,'median','位置 '+a.ranks.join('、')+'，中位數 '+txt(a.median),'Ranks '+a.ranks.join(', ')+', median '+txt(a.median));
        if(u.visible('mode'))rev+=result(u,'mode','眾數：'+modeText(a.modes,u),'Mode(s): '+modeText(a.modes,u));
      }
      return G.workspace(fig,controls)+build+rev;
    }};
  function groupedModel(base,width,counts){
    const n=sum(counts),cum=cumulative(counts),edges=counts.map((_,i)=>base-.5+i*width).concat(base-.5+counts.length*width);
    const marks=counts.map((_,i)=>(edges[i]+edges[i+1])/2),classes=counts.map((_,i)=>[base+i*width,base+(i+1)*width-1]);
    const half=n/2,intersections=[];
    if(n)for(let i=0;i<counts.length;i++){
      if(half<cum[i]||half>cum[i+1])continue;
      if(!counts[i])intersections.push(edges[i],edges[i+1]);
      else intersections.push(edges[i]+(half-cum[i])*width/counts[i]);
    }
    return {n,cum,edges,marks,classes,half,range:intersections.length?[Math.min(...intersections),Math.max(...intersections)]:null,
      mean:n?ratio(sum(marks.map((v,i)=>v*counts[i])),n):null,modal:n?counts.flatMap((x,i)=>x===Math.max(...counts)?[i]:[]):[]};
  }
  const groupedInitial=()=>({source:'table',raw:[0,0,10,10,10,10,10,10,20,20],counts:[2,6,2],row:1,picked:0,y:0,x:-.5,down:false,modes:[],checked:''});
  function gc(s){return s.source==='table'?s.counts:[0,1,2].map(i=>s.raw.filter(x=>Math.floor(x/10)===i).length);}
  const intervalName=([a,b])=>a+'–'+b;
  function groupedAct(s,k,v){
    if(k==='source')return {...s,source:v,row:1,y:0,x:-.5,down:false,modes:[],checked:''};
    if(k==='row'||k==='picked')return {...s,[k]:+v,checked:''};
    if(k==='count'&&s.source==='table'&&int(v,0,15)){const counts=s.counts.slice();counts[s.row]=+v;return {...s,counts,y:Math.min(s.y,sum(counts)),modes:[],checked:''};}
    if(k==='datum'&&int(v,0,29))return {...s,raw:s.raw.map((x,i)=>i===s.picked?+v:x),modes:[],checked:''};
    if(k==='edge')return {...s,raw:s.raw.map(x=>Math.floor(x/10)*10+(v==='upper'?9:0)),checked:''};
    if(k==='y')return {...s,y:clamp(+v,0,sum(gc(s))),down:false,checked:''};
    if(k==='x')return {...s,x:clamp(+v,-.5,29.5),down:false,checked:''};
    if(k==='down')return {...s,down:true,checked:'guide'};
    if(k==='mode'){const i=+v;return {...s,modes:s.modes.includes(i)?s.modes.filter(x=>x!==i):s.modes.concat(i),checked:''};}
    if(k==='check')return {...s,checked:v};
    return s;
  }
  function graphFrame(g){
    const left=61,width=337,top=26,bottom=207,yMax=Math.max(2,g.n);
    return {x:n=>left+(n-g.edges[0])*width/(g.edges.at(-1)-g.edges[0]),y:f=>bottom-f*(bottom-top)/yMax,
      worldX:px=>g.edges[0]+(px-left)*(g.edges.at(-1)-g.edges[0])/width,worldY:py=>(bottom-py)*yMax/(bottom-top),left,width,top,bottom};
  }
  function graph(g,u,student){
    const f=graphFrame(g),x=f.x,y=f.y,tick=g.n<=12?1:Math.ceil(g.n/10);
    let body=line(f.left,y(0),409,y(0))+line(f.left,y(0),f.left,15);
    for(let i=0;i<=Math.max(2,g.n);i+=tick)body+=line(f.left-3,y(i),f.left+f.width,y(i),C.grid,1)+(i%Math.max(1,tick*2)===0?label(40,y(i),i,C.muted,13):'');
    body+=label(18,14,'F',C.ink,15)+label(410,y(0)+11,'x',C.ink,15);
    g.edges.forEach((v,i)=>{body+=line(x(v),y(0),x(v),y(0)+5,C.muted,1)+label(x(v),y(0)+19,txt(v),C.ink,14);if(i)body+=line(x(g.edges[i-1]),y(g.cum[i-1]),x(v),y(g.cum[i]),C.teal,3);body+=G.point(V,[x(v),-y(g.cum[i])],C.teal,4);});
    if(student){
      const sy=y(student.y),sx=x(student.x);
      body+=line(f.left,sy,sx,sy,C.orange,2,'5 3');
      if(student.down)body+=line(sx,sy,sx,y(0),C.purple,2,'5 3');
      body+=line(f.left-44,sy,f.left,sy,C.orange,2)+mark(f.left-44,sy,'guideY',C.orange,u.t('垂直軸的累積頻數','Cumulative frequency on vertical axis'),(f.bottom-f.top)/Math.max(2,g.n)/2)+mark(sx,sy,'guideX',C.purple,u.t('水平移至多邊形','Move horizontally to the polygon'),f.width/(g.edges.at(-1)-g.edges[0])/10);
    }
    return u.svg(body,b('累積頻數多邊形，橫軸為量度值，縱軸為累積頻數','Cumulative frequency polygon: measurement on horizontal axis, cumulative frequency on vertical axis'),430,247,student?'group':'img')+
      say(u,'橫軸：量度值（單位）；縱軸：累積頻數（個）。','Horizontal axis: measurement (units). Vertical axis: cumulative frequency (observations).');
  }
  const groupedLab={title:b('從組別與累積圖估計中心','Estimate centres from classes and a cumulative plot'),initial:groupedInitial,act:groupedAct,
    move(s,k,p){const g=groupedModel(0,10,gc(s)),f=graphFrame(g);
      if(k==='guideY')return groupedAct(s,'y',Math.round(f.worldY(p[1])*2)/2);
      if(k==='guideX')return groupedAct(s,'x',Math.round(f.worldX(p[0])*10)/10);
      if(k.startsWith('raw'))return groupedAct({...s,picked:+k.slice(3)},'datum',clamp(Math.round((p[0]-36)/12),0,29));
      return s;},
    render(s,u){
      const cs=gc(s),g=groupedModel(0,10,cs),raw=s.source==='raw',a=summary(s.raw);
      let fig=statsTable([u.t('組別（單位）','Class (units)'),u.t('頻數','Frequency'),...(u.visible('boundaries')?[u.t('組界','Boundaries')]:[]),...(u.visible('marks')?[u.t('組中點','Class mark')]:[])],g.classes.map((v,i)=>[intervalName(v),cs[i],...(u.visible('boundaries')?[txt(g.edges[i])+' … '+txt(g.edges[i+1])]:[]),...(u.visible('marks')?[txt(g.marks[i])]:[])]));
      if(raw){
        const layout=stagger(s.raw.map((v,id)=>({v,id})),v=>36+12*v),h=Math.max(104,54+Math.max(...layout.map(d=>d.level))*24);
        let dots=line(24,h-26,402,h-26);for(const n of [0,5,10,15,20,25,29])dots+=label(36+12*n,h-9,n,C.muted,13);
        for(const v of [9.5,19.5])dots+=line(36+12*v,8,36+12*v,h-26,C.grid,1,'3 3');
        for(const d of layout)dots+=line(d.x,h-22-24*d.level,d.x,h-27,C.grid,1,'3 3');
        for(const {x,v,id,level} of layout)dots+=mark(x,h-22-24*level,'raw'+id,id===s.picked?C.orange:C.teal,u.t('觀測值','Observation')+' #'+(id+1)+' = '+v,12);
        fig+=u.svg(dots,b('已知的個別觀測值','Known individual observations'),430,h,'group');
      }
      let ctl=say(u,'量度值四捨五入至最接近的整數。只知道組別頻數，能否確定原來的平均數？','Measurements are rounded to the nearest unit. Do the class frequencies determine the original mean?')+
        select(u,'source',b('資料來源','Data source'),s.source,[['table',b('只給頻數表','Frequency table only')],['raw',b('已知個別數值','Known observations')]])+
        (raw?select(u,'picked',b('觀測值','Observation'),s.picked,s.raw.map((x,i)=>[i,'#'+(i+1)+' = '+x]))+u.range('datum',b('移動數值','Move value'),s.raw[s.picked],0,29)+
          actions(u.button('edge',b('移至各組最低值','Move to class minima'),'lower'),u.button('edge',b('移至各組最高值','Move to class maxima'),'upper')):
          select(u,'row',b('編輯組別','Edit class'),s.row,g.classes.map((c,i)=>[i,intervalName(c)]))+u.range('count',b('組頻數','Class frequency'),cs[s.row],0,15));
      let build=actions(...g.classes.map((v,i)=>u.button('mode',intervalName(v),String(i),s.modes.includes(i))),u.button('check',b('核對所選眾數組','Check selected modal classes'),'modes'));
      if(s.checked==='modes')build+=result(u,'claim',g.n&&sameList(s.modes,g.modal)?'選擇正確。':'若有觀測值，選所有頻數最高的組別。',g.n&&sameList(s.modes,g.modal)?'Selection verified.':'For nonempty data, choose every class tied for highest frequency.');
      let rev=actions(...[['boundaries','組界','Class boundaries'],['marks','組中點','Class marks'],['mean','組中點平均數估計','Class-mark mean estimate'],['modal','眾數組','Modal classes'],['polygon','累積頻數多邊形','Cumulative frequency polygon'],['median','圖像中位數估計','Graphical median estimate']].map(([k,z,e])=>reveal(u,k,z,e)),raw?reveal(u,'rawmean','實際平均數','Observed mean'):'');
      if(!g.n)rev+=result(u,'empty',...empty);
      if(raw&&u.visible('rawmean'))rev+=result(u,'rawmean','原數據的實際平均數 = '+fraction(a.mean),'Exact observed mean = '+fraction(a.mean));
      if(g.n&&u.visible('mean'))rev+=result(u,'mean','組中點估計平均數 = '+fraction(g.mean)+'。','Estimated mean from class marks = '+fraction(g.mean)+'.');
      if(g.n&&u.visible('modal'))rev+=result(u,'modal','眾數組：'+g.modal.map(i=>intervalName(g.classes[i])).join('、'),'Modal classes: '+g.modal.map(i=>intervalName(g.classes[i])).join(', '));
      if(u.visible('polygon')){
        rev+=graph(g,u,s)+say(u,'先在縱軸選一半的總頻數，再把紫點水平拖到多邊形，最後向下讀值（橫軸估讀容差 ±0.2 單位）。','First place the vertical-axis marker at half the total frequency. Slide the purple point across to the polygon, then project down (horizontal reading tolerance ±0.2 unit).')+
          u.range('y',b('縱軸讀數','Vertical-axis reading'),s.y,0,Math.max(1,g.n),.5)+u.range('x',b('水平移動至量度值','Move across to measurement'),s.x,-.5,29.5,.1)+u.button('down',b('向下投影並核對','Project down and check'));
        if(s.checked==='guide'&&g.n){const ok=Math.abs(s.y-g.half)<1e-8&&s.x>=g.range[0]-.20000001&&s.x<=g.range[1]+.20000001;rev+=result(u,'guide',ok?'讀圖位置正確。':s.y!==g.half?'先由總累積頻數的一半開始。':'沿同一高度到達折線，再垂直讀 x。',ok?'Your graphical reading is correct.':s.y!==g.half?'Start at half the final cumulative frequency.':'Follow that height across to the polygon, then project vertically to read x.');}
      }
      if(g.n&&u.visible('median')){const [lo,hi]=g.range;rev+=result(u,'median',lo===hi?'在累積頻數 '+txt(g.half)+'，圖像中位數估計約 '+txt(G.round(lo,3))+'。':'折線在半數頻數上呈水平；整段 '+txt(lo)+' 至 '+txt(hi)+' 均相交，不能唯一讀值。',
        lo===hi?'At cumulative frequency '+txt(g.half)+', the graphical median estimate is about '+txt(G.round(lo,3))+'.':'The polygon is horizontal at half frequency. Every x from '+txt(lo)+' to '+txt(hi)+' intersects; there is no single reading.');}
      return G.workspace(fig,ctl)+build+rev;
    }};
  const random=(r,a,b)=>G.integer(r,a,b),pick=(r,list)=>list[random(r,0,list.length-1)];
  function readList(raw){
    const s=String(raw??'').normalize('NFKC').trim().replace(/−/g,'-');
    if(/^(?:none|no mode|沒有|沒有眾數|無|無眾數)$/i.test(s))return [];
    if(!s)return null;
    const ns=s.split(/\s*(?:,|、|;|\band\b|和|及)\s*|\s+/i).map(x=>asNum(N.parse(x)));
    return ns.every(Number.isFinite)?ns:null;
  }
  const listOK=(raw,expected,sort)=>{const ns=readList(raw);return !!ns&&(sort?sameList(ns,expected):ns.length===expected.length&&ns.every((v,i)=>v===expected[i]));};
  function listFigure(u,values){return statsTable([M.escape(u.t('記錄次序','Recorded order'))],[ [textList(values)] ]);}
  function tableFigure(u,values,counts,grouped=false){
    return statsTable([M.escape(u.t(grouped?'組別':'數值',grouped?'Class':'Value')),M.escape(u.t('頻數','Frequency'))],values.map((v,i)=>[Array.isArray(v)?intervalName(v):txt(v),String(counts[i])]));
  }
  const rawBanks=[['ranks','modes'],['missing','pooled'],['leaf','modal-unknown']],freqBanks=[['discrete','zero-row'],['grouped','within'],['inverse','plateau']];
  function practiceRaw(r,l,family=pick(r,rawBanks[l]),first=false){
    const q={family};let xs;
    if(family==='ranks'||family==='modes'){
      const v=first?2:random(r,-6,9),d=first?2:random(r,1,4);
      if(family==='ranks'){
        xs=first?[8,2,6,6]:r()<.5?[v+3*d,v,v+2*d,v+2*d]:[v+4*d,v+d,v+3*d,v+d,v+2*d];
        const a=summary(xs);
        q.prompt=b('記錄次序為 '+textList(xs)+'。由小至大排列，再給出中央位置、中位數和眾數；多個數字用逗號分隔。','The recorded order is '+textList(xs)+'. Sort in ascending order, then give the central rank(s), median and mode. Separate multiple numbers with commas.');
        q.fields=[b('由小至大','Sorted observations'),b('中央位置','Central rank(s)'),b('中位數','Median'),b('眾數','Mode')];q.answer=[a.sorted.join(','),a.ranks.join(','),a.median,a.modes[0]];
        q.grade=x=>Array.isArray(x)&&listOK(x[0],a.sorted,false)&&listOK(x[1],a.ranks,true)&&equals(x[2],a.median)&&equals(x[3],a.modes[0]);
        q.hint=b('把重複的數值保留在各自的位置，才數中央排名。','Keep a separate rank for each repeated observation, then count to the centre.');
        q.diagnose=x=>Array.isArray(x)&&!listOK(x[0],a.sorted,false)?b('按數值排位，保留每一次出現；觀測值原本的記錄次序可以改變。','Order the values and retain every occurrence. The original recording order can be shuffled.'):q.hint;
        q.solution=b('排序 '+textList(a.sorted)+'；中央位置 '+a.ranks.join('、')+'；中位數 '+a.median+'，眾數 '+a.modes[0]+'。','Sorted: '+textList(a.sorted)+'. Central ranks '+a.ranks.join(', ')+'. Median '+a.median+', mode '+a.modes[0]+'.');
      }else{
        xs=(first||r()<.5)?[v,v+2*d,v,v+3*d,v+2*d]:[v+3*d,v-d,v,v+2*d];
        const a=summary(xs);
        q.prompt=b('觀測值 '+textList(xs)+'。給出全部眾數（沒有時填「無」），以及最高頻數。','Observations: '+textList(xs)+'. Give all modes (enter none if there is no repeated value) and the highest frequency.');
        q.fields=[b('全部眾數','All modes'),b('最高頻數','Highest frequency')];q.answer=[a.modes.length?a.modes.join(','):'none',Math.max(...a.freq.values())];
        q.grade=x=>Array.isArray(x)&&listOK(x[0],a.modes,true)&&equals(x[1],q.answer[1]);
        q.hint=b('最高頻數是一個次數；眾數是達到這次數的數據值。','The highest frequency is a count. Modes are the values reaching that repeated count.');
        q.solution=b('最高頻數 '+q.answer[1]+'；'+(a.modes.length?'眾數 '+textList(a.modes):'沒有重複值，所以沒有眾數')+'。','Highest frequency '+q.answer[1]+'. '+(a.modes.length?'Modes: '+textList(a.modes):'Every observation is different, so there is no mode')+'.');
      }
      q.figure=u=>listFigure(u,xs);
    }else if(family==='missing'){
      const n=first?4:random(r,3,9),avg=first?7.5:random(r,2,12)+.5,newAvg=first?8:avg+pick(r,[-1,-.5,.5,1]),old=n*avg,all=(n+1)*newAvg,removed=!first&&r()<.5;
      q.prompt=removed?b('原有 '+(n+1)+' 個觀測值，平均數 '+txt(newAvg)+'；移走一個後，餘下 '+n+' 個的平均數 '+txt(avg)+'。求移走的值及前後兩組總和（先填較小組）。',
        (n+1)+' observations have mean '+txt(newAvg)+'. Removing one leaves '+n+' with mean '+txt(avg)+'. Give the removed value and the two totals, smaller group first.'):
        b(n+' 個觀測值的平均數是 '+txt(avg)+'，加入一個後，'+(n+1)+' 個的平均數是 '+txt(newAvg)+'。求加入的值及兩組總和（先填較小組）。',
          n+' observations have mean '+txt(avg)+'. Including one more gives '+(n+1)+' with mean '+txt(newAvg)+'. Give the new value and the two totals, smaller group first.');
      q.fields=[b('該個觀測值','Individual observation'),b('較小組總和','Smaller group total'),b('較大組總和','Larger group total')];q.answer=[all-old,old,all];q.grade=x=>Array.isArray(x)&&q.answer.every((v,i)=>equals(x[i],v));
      q.hint=b('人數乘以該組平均數，才可把兩個總和相減。','Multiply each count by its own mean before subtracting totals.');
      q.solution=b('總和 '+txt(old)+' 及 '+txt(all)+'；單個觀測值 '+txt(all)+' − ('+txt(old)+') = '+txt(all-old)+'。','Totals '+txt(old)+' and '+txt(all)+'. The individual value is '+txt(all)+' − ('+txt(old)+') = '+txt(all-old)+'.');
    }else if(family==='pooled'){
      const n=first?3:random(r,2,5),k=first?7:random(r,6,10),a=first?4:random(r,-4,5),b2=first?8:a+random(r,2,9),t=n*a+k*b2,m=ratio(t,n+k);
      q.prompt=b('甲組 '+n+' 個觀測值平均 '+a+'，乙組 '+k+' 個觀測值平均 '+b2+'。求合併總和與合併平均數。','Group A has '+n+' observations with mean '+a+'. Group B has '+k+' with mean '+b2+'. Find the pooled total and mean.');
      q.fields=[b('合併總和','Pooled total'),b('合併平均數','Pooled mean')];q.answer=[t,fraction(m)];q.grade=x=>Array.isArray(x)&&equals(x[0],t)&&equals(x[1],m);
      q.hint=b('每組都有自己的觀測值個數。先合併組總和。','Each group has its own sample size. Combine group totals first.');
      q.diagnose=x=>Array.isArray(x)&&equals(x[1],(a+b2)/2)?b('直接平均兩個組平均數等於假設兩組人數相同。','Averaging the two group means gives them equal weight even though their counts differ.'):q.hint;
      q.solution=b('合併總和 '+n+' × ('+a+') + '+k+' × ('+b2+') = '+t+'，平均數 '+fraction(m)+'。','Pooled total '+n+' × ('+a+') + '+k+' × ('+b2+') = '+t+'. Divide by '+(n+k)+' to give '+fraction(m)+'.');
    }else if(family==='leaf'){
      const stem=first?2:random(r,2,6),a=first?4:random(r,0,4),b2=first?7:random(r,5,9),c=first?1:random(r,0,3),x=first?3:random(r,c+1,7),e=first?8:random(r,x+1,9),f=first?0:random(r,0,5),v=10*stem;
      const values=[v-10+a,v-10+b2,v+c,v+x,v+e,v+10+f],m=summary(values);
      q.prompt=b('圖例 2 | 4 表示 24。莖葉圖按升序排列；中位數是 '+txt(m.median)+'。填缺漏的葉數字、該完整數值及全組平均數。',
        'Key: 2 | 4 means 24. The leaves are ordered and the median is '+txt(m.median)+'. Find the missing leaf digit, its full observation and the mean.');
      q.figure=u=>statsTable([u.t('莖','Stem'),u.t('葉','Leaves')],[[stem-1,a+'　'+b2],[stem,c+'　x　'+e],[stem+1,f]]);
      q.fields=[b('葉數字','Leaf digit'),b('完整數值','Full observation'),b('平均數','Mean')];q.answer=[x,v+x,fraction(m.mean)];q.grade=raw=>Array.isArray(raw)&&/^\d$/.test(String(raw[0]).trim())&&+raw[0]===x&&equals(raw[1],v+x)&&equals(raw[2],m.mean);
      q.hint=b('六個數據的中位數使用第 3 及第 4 個完整數值。','For six observations use the complete values at ranks 3 and 4.');
      q.diagnose=raw=>Array.isArray(raw)&&equals(raw[0],v+x)?b('首欄要一個葉數字；十位已由莖給出。','The first field needs a single digit. The stem already supplies the tens.'):q.hint;
      q.solution=b('第 3 和第 4 個數為 '+(v+c)+'、'+(v+x)+'；葉為 '+x+'。總和 '+m.total+'，平均數 '+fraction(m.mean)+'。','Ranks 3 and 4 give '+(v+c)+' and '+(v+x)+'. The leaf is '+x+'. Total '+m.total+', mean '+fraction(m.mean)+'.');
    }else{
      const a=random(r,-5,6),b2=a+random(r,2,5),c=b2+random(r,2,5),known=[a,b2,a,c,b2],target=pick(r,[a,b2]),aff=random(r,1,6);
      q.prompt=b('已知 '+textList(known)+' 和未知數值 x + '+aff+'。唯一眾數是 '+target+'。求未知觀測值及 x。','The observations are '+textList(known)+' and the unknown value x + '+aff+'. The unique mode is '+target+'. Find the unknown observation and x.');
      q.fields=[b('未知觀測值','Unknown observation'),['x','x']];q.answer=[target,target-aff];q.grade=x=>Array.isArray(x)&&q.answer.every((v,i)=>equals(x[i],v));
      q.hint=b('已知觀測值有兩個並列最高的數值。另一個觀測值必須打破平手。','Two values tie among the known observations. The added observation must break that tie.');
      q.solution=b('新值是 '+target+'，令它出現三次；x = '+target+' − '+aff+' = '+(target-aff)+'。','The new value is '+target+', bringing its count to three. Thus x = '+target+' − '+aff+' = '+(target-aff)+'.');
    }
    q.diagnose||=()=>q.hint;return q;
  }
  function practiceFrequency(r,l,family=pick(r,freqBanks[l]),first=false){
    const q={family};
    if(family==='discrete'||family==='zero-row'){
      const lo=first?2:random(r,-3,7),v=[lo,lo+(first?2:random(r,1,4)),lo+(first?5:random(r,5,8))];
      const cs=family==='zero-row'?[random(r,2,5),0,1]:first?[3,1,2]:[random(r,3,6),1,2],a=summary(expand(v,cs));q.figure=u=>tableFigure(u,v,cs);
      q.prompt=b('頻數表列出每個實際數值。求觀測值總數、平均數、中位數及眾數。','The frequency table shows exact values. Find the observation count, mean, median and mode.');
      q.fields=[['N','N'],b('平均數','Mean'),b('中位數','Median'),b('眾數','Mode')];q.answer=[a.n,fraction(a.mean),a.median,a.modes[0]];
      q.grade=x=>Array.isArray(x)&&equals(x[0],a.n)&&equals(x[1],a.mean)&&equals(x[2],a.median)&&equals(x[3],a.modes[0]);
      q.hint=b('將每列視為一段位置，零頻數的列沒有觀測值。','Treat each row as a block of ranks. A zero-frequency row has no observations.');
      q.diagnose=x=>Array.isArray(x)&&equals(x[0],3)&&a.n!==3?b('你數了資料列，每列代表的觀測值數目由頻數給出。','That counts the rows. The frequency tells how many observations each row represents.'):q.hint;
      q.solution=b('N = '+a.n+'，數值總和 '+a.total+'；平均數 '+fraction(a.mean)+'。中央位置 '+a.ranks.join('、')+' 給出中位數 '+txt(a.median)+'；眾數 '+txt(a.modes[0])+'。','N = '+a.n+', total '+a.total+', mean '+fraction(a.mean)+'. Ranks '+a.ranks.join(', ')+' give median '+txt(a.median)+'. Mode '+txt(a.modes[0])+'.');
    }else if(family==='grouped'||family==='within'){
      const base=first?1:random(r,0,5),w=first?5:random(r,3,7);
      const freq=first?[1,6,3]:[random(r,1,3),random(r,5,9),random(r,1,4)],offset=first?0:random(r,0,2);
      const cs=freq.map((_,i)=>freq[(i+offset)%3]),g=groupedModel(base,w,cs),modal=g.modal[0],cl=intervalName(g.classes[modal]);
      q.figure=u=>tableFigure(u,g.classes,cs,true)+(family==='grouped'?graph(g,u,null):'');
      if(family==='grouped'){
        q.prompt=b('量度值四捨五入至最接近的整數。以組中點估計平均數，寫出眾數組，從累積頻數多邊形估計中位數（讀圖容許相差 0.1 單位），並指出可由表準確確定的項目。',
          'Measurements are rounded to the nearest unit. Estimate the mean using class marks, name the modal class, read the median on the cumulative polygon (within 0.1 unit), and identify what the table determines exactly.');
        q.fields=[b('組中點平均數估計','Class-mark mean estimate'),b('眾數組','Modal class'),b('圖像中位數估計','Graphical median estimate'),b('可準確確定','Exactly determined')];
        q.fieldChoices={3:[['mean',b('原數據平均數','Original-data mean')],['class',b('最高頻數的組別','Class with highest frequency')],['median',b('原數據中位數','Original-data median')]]};
        q.answer=[fraction(g.mean),cl,G.round(g.range[0],2),'class'];
        q.grade=x=>{const m=Array.isArray(x)?asNum(N.parse(String(x[2]).trim())):null;return m!==null&&equals(x[0],g.mean)&&matchesClass(x[1],g.classes[modal])&&Math.abs(m-g.range[0])<=.100000001&&x[3]==='class';};
        q.hint=b('先把最終累積頻數除以 2，從縱軸水平移至折線，再向下讀值。','Halve the final cumulative frequency, move horizontally from the vertical axis to the polygon, then read down.');
        q.diagnose=x=>Array.isArray(x)&&equals(x[1],cs[modal])?b('眾數組須填組別的範圍；最高頻數是次數。','Give the interval for the modal class. The highest frequency is a count.'):q.hint;
        q.solution=b('組中點 '+textList(g.marks)+'，估計平均數 '+fraction(g.mean)+'。最高頻數 '+cs[modal]+' 屬 '+cl+'；其組別是確定的。縱軸 '+txt(g.half)+' 對應約 '+txt(G.round(g.range[0],2))+'。','Class marks '+textList(g.marks)+' give estimated mean '+fraction(g.mean)+'. Frequency '+cs[modal]+' identifies modal class '+cl+' exactly. Cumulative frequency '+txt(g.half)+' gives about '+txt(G.round(g.range[0],2))+'.');
      }else{
        const low=ratio(sum(g.classes.map((c,i)=>c[0]*cs[i])),g.n),high=ratio(sum(g.classes.map((c,i)=>c[1]*cs[i])),g.n);
        q.prompt=b('原觀測值都是整數，按表中範圍分類。分別求所有可能原數據中最小和最大的平均數，然後給出以組中點計算的估計。','The original observations are integers in the displayed classes. Find the smallest and largest possible original means, then the class-mark estimate.');
        q.fields=[b('最小可能平均數','Smallest possible mean'),b('最大可能平均數','Largest possible mean'),b('組中點估計','Class-mark estimate')];q.answer=[low,high,g.mean].map(fraction);q.grade=x=>Array.isArray(x)&&[low,high,g.mean].every((t,i)=>equals(x[i],t));
        q.hint=b('讓每組觀測值全部取該組最小整數，再全部取最大整數，比較組頻數。','Put all observations at each class minimum, then at each maximum. The counts are preserved.');
        q.solution=b('各組取最低值給 '+fraction(low)+'，取最高值給 '+fraction(high)+'；用組中點給 '+fraction(g.mean)+'。','Class minima give '+fraction(low)+', class maxima give '+fraction(high)+', and class marks give '+fraction(g.mean)+'.');
      }
    }else if(family==='inverse'){
      const middle=first?4:random(r,2,8),high=first?3:random(r,2,9),lo=Math.max(1,high-middle+1),hi=middle+high-1;
      q.figure=u=>tableFigure(u,[0,1,2],['k',middle,high]);q.prompt=b('k 為正整數，表中數值 0、1、2 的頻數為 k、'+middle+'、'+high+'。中位數必須是 1。求最小及最大的 k，及超出上限一個時的中位數。','The positive integer k is unknown. Values 0, 1, 2 have counts k, '+middle+', '+high+'. The median must be 1. Give the smallest and largest k, and the median one step above the upper limit.');
      q.fields=[b('最小 k','Smallest k'),b('最大 k','Largest k'),b('上限加一時的中位數','Median one above the upper limit')];q.answer=[lo,hi,.5];q.grade=x=>Array.isArray(x)&&q.answer.every((v,i)=>equals(x[i],v));
      q.hint=b('中央位置能落在 1 的區段時，零的個數和 2 的個數都各自少於全數的一半。','For the centre to remain in the ones, the zeros and the twos must each account for less than half the observations.');
      q.solution=b('須 k < '+(middle+high)+'，且 k + '+middle+' > '+high+'，並有 k ≥ 1。所以 '+lo+' ≤ k ≤ '+hi+'。k = '+(hi+1)+' 的中央兩個值為 0、1，中位數 0.5。','Require k < '+(middle+high)+' and k + '+middle+' > '+high+', with k ≥ 1. Thus '+lo+' ≤ k ≤ '+hi+'. At k = '+(hi+1)+', the middle values 0 and 1 have median 0.5.');
    }else{
      const base=random(r,0,6),w=random(r,3,8),n=random(r,2,8),cs=[n,0,n],g=groupedModel(base,w,cs);q.figure=u=>tableFigure(u,g.classes,cs,true)+graph(g,u,null);
      q.prompt=b('量度值取至最接近的整數。中央一組沒有觀測值。求半數累積頻數，並求此水平線與多邊形相交的最左及最右橫坐標。','Measurements are rounded to the nearest unit. The middle class is empty. Find half the total cumulative frequency and the leftmost and rightmost readings where that height meets the polygon.');
      q.fields=[b('半數累積頻數','Half the total frequency'),b('最左橫坐標','Leftmost measurement'),b('最右橫坐標','Rightmost measurement')];q.answer=[n,g.edges[1],g.edges[2]];q.grade=x=>Array.isArray(x)&&q.answer.every((v,i)=>equals(x[i],v));
      q.hint=b('零頻數令累積圖在該組的整個組界範圍內保持不變。','Zero frequency creates a horizontal segment across the full width between the class boundaries.');
      q.solution=b('累積頻數 '+n+' 時，'+txt(g.edges[1])+' 至 '+txt(g.edges[2])+' 整段均相交。','At cumulative frequency '+n+', the entire interval from '+txt(g.edges[1])+' to '+txt(g.edges[2])+' intersects.');
    }
    q.diagnose||=()=>q.hint;return q;
  }
  function matchesClass(raw,c){return String(raw??'').normalize('NFKC').trim().replace(/\s+/g,'').replace(/至|to|[-—–~～]/gi,'–')===intervalName(c);}
  function section(number,path,title,modules,banks,build){
    const seen=[0,0,0];return {number,path,title,modules,practiceText:fmt,generate:(r,l)=>build(r,l),
      practice(r,l){const i=seen[l]++,names=banks[l];return build(r,l,names[i%names.length],i<names.length);}};
  }
  const one=section(1,'10.1-ungrouped-data',b('不分組數據的集中趨勢','Central tendency for ungrouped data'),[rawLab,pooling],rawBanks,practiceRaw);
  const two=section(2,'10.2-frequency-tables',b('頻數分佈表的集中趨勢','Central tendency from frequency tables'),[frequencyLab,groupedLab],freqBanks,practiceFrequency);
  const sections=root.S3Statistics||={};sections[1]=one;sections[2]=two;
  if(typeof module!=='undefined'&&module.exports)module.exports={one,two,summary,stemEncoding,rawAct,expand,groupedModel,graphFrame,gc,freqAct,groupedAct,practiceRaw,practiceFrequency,rawBanks,freqBanks};
})(globalThis);
