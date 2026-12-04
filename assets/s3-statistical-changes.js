(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,D=root.S3DataMeasures,C=G.colors,V=G.frame(0,0,1);
  const b=(zh,en)=>[zh,en],num=v=>G.number(G.round(v,6)),list=a=>a.map(num).join(', ');
  const parse=v=>N.parse(String(v??'').trim().replace(/−/g,'-')),q=v=>Array.isArray(v)?v:parse(v);
  const add=(a,b)=>N.calc('+',q(a),q(b)),sub=(a,b)=>N.calc('−',q(a),q(b)),mul=(a,b)=>N.calc('×',q(a),q(b)),div=(a,b)=>N.calc('÷',q(a),q(b));
  const value=a=>Number(a[0])/Number(a[1]),str=a=>String(a[0])+(a[1]===1n?'':'/'+a[1]),same=(v,n)=>N.same(parse(v),q(n));
  const sum=xs=>xs.reduce((a,b)=>add(a,b),q(0));
  const fmt=v=>M.escape(v).replace(/([−-]?\d+)\/(\d+)/g,(_,n,d)=>M.fraction(n.replace('-','−'),d));
  const note=(u,z,e)=>'<p class="lab-caption">'+fmt(u.t(z,e))+'</p>';
  const ev=(u,k,z,e)=>'<p data-lab-result data-measure-evidence="'+k+'">'+fmt(u.t(z,e))+'</p>';
  const reveal=(u,k,z,e)=>u.reveal(k,b(z,e),b('收起'+z,'Hide '+e.toLowerCase()));
  const row=(...html)=>G.actions(html.join(''));
  const select=(u,...args)=>u.select(...args).replace('<label>','<label style="min-width:0;overflow:hidden;padding:2px">');
  const field=(key,name,v)=>'<label>'+M.escape(name)+' <input type="text" size="9" data-lab-control="'+key+'" value="'+M.escape(v)+'"></label>';
  const lbl=(x,y,v,c=C.ink,size=15)=>G.label(V,[x,-y],v,c,size);
  const line=(x,y,a,b,c=C.ink,w=2,d='')=>G.line(V,[x,-y],[a,-b],c,w,d);
  const dot=(x,y,id,c,text,step=1,r=8)=>G.mark(V,[x,-y],id,c,text,r).replace('data-step="1"','data-step="'+step+'"');
  const choice=(u,k,z,e,val,on)=>u.button(k,b(z,e),val,on);
  const colors=[C.teal,C.blue,C.orange],names=['A','B','C'],bounded=(f,lo,hi)=>f&&value(f)>=lo&&value(f)<=hi;
  function weighted(scores,weights){
    const w=weights.map(q),parts=scores.map((x,i)=>mul(x,w[i])),total=sum(parts),weight=sum(w),mean=weight[0]?div(total,weight):null;
    return {parts,total,weight,mean,shares:w.map(t=>mean?mul(100,div(t,weight)):null)};
  }
  function pieces(w){
    let left=q(w);const out=[];
    while(value(left)>=1&&out.length<5){out.push('1');left=sub(left,1);}
    if(left[0])out.push(str(left));return out;
  }
  const wInit=()=>({scores:[40,70,90],weights:['1','2','1'],mode:'fixed',repr:'ratio',index:0,pick:'',candidate:'',checked:'',error:false});
  function transfer(s,from,to,amount){
    const n=parse(amount);if(!n||n[0]<=0n||from===to||!names[from]||!names[to]||value(n)>value(q(s.weights[from])))return s;
    const weights=s.weights.slice();weights[from]=str(sub(weights[from],n));weights[to]=str(add(weights[to],n));
    return {...s,weights,pick:'',checked:'',error:false};
  }
  function wAct(s,k,v){
    if(k==='mode'||k==='repr')return {...s,[k]:v,pick:'',error:false,checked:''};
    if(k==='index')return {...s,index:+v,error:false};
    if(k==='score'){const scores=s.scores.slice();scores[s.index]=+v;return {...s,scores,checked:''};}
    if(k==='weight'&&s.mode==='raw'){
      const t=parse(v);if(!bounded(t,0,120))return {...s,error:true};
      const weights=s.weights.slice();weights[s.index]=str(t);return {...s,weights,error:false,checked:''};
    }
    if(k==='pick')return {...s,pick:v};
    if(k==='receiver'&&s.pick)return wAct(s,'drop',s.pick+'|'+v);
    if(k==='drop'&&s.mode==='fixed'){const [source,to]=v.split('|'),[from,id]=source.split('-').map(Number),amount=pieces(s.weights[from])[id];return amount?transfer(s,from,+to,amount):s;}
    if(k==='double'){const ws=s.weights.map(x=>mul(x,2));return ws.some(x=>value(x)>120)?{...s,error:true}:{...s,weights:ws.map(str),pick:'',checked:'',error:false};}
    if(k==='place')return {...s,candidate:'50',checked:''};
    if(k==='candidate')return {...s,candidate:String(v),checked:''};
    if(k==='check')return {...s,checked:'candidate'};
    if(k==='preset')return {...wInit(),weights:v==='zero'?['0','0','0']:['1','2','1'],mode:v==='zero'?'raw':'fixed'};
    return s;
  }
  const weightLab={title:b('移動權重與平衡分數','Move weights and balance scores'),initial:wInit,act:wAct,
    canDrop:(s,src,to)=>s.mode==='fixed'&&/^[0-2]-\d+$/.test(src)&&/^[0-2]$/.test(to)&&src[0]!==to,
    move(s,k,p){return k==='candidate'?wAct(s,'candidate',G.clamp(Math.round((p[0]-36)/3.6*2)/2,0,100)):s;},
    render(s,u){
      const g=weighted(s.scores,s.weights),candidate=parse(s.candidate),x=n=>36+3.6*n;
      let board='<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.4rem">';
      s.weights.forEach((w,i)=>{
        const tokens=pieces(w),p=s.repr==='percent'?(g.shares[i]?str(g.shares[i])+'%':'—'):w;
        board+='<div data-weight-row="'+i+'" data-receiver="'+i+'" style="min-width:0;border:1px solid var(--lab-border);border-top:4px solid '+colors[i]+';padding:.4rem;text-align:center"><strong>'+names[i]+' · '+s.scores[i]+'/100</strong><p>'+fmt(p)+'</p>'+
          (s.mode==='fixed'?'<div style="display:flex;flex-wrap:wrap;gap:.2rem;justify-content:center">'+tokens.map((t,j)=>'<button type="button" data-lab-action="pick" data-value="'+i+'-'+j+'" data-object="'+i+'-'+j+'" style="touch-action:none;min-width:2em" aria-pressed="'+(s.pick===i+'-'+j)+'" aria-label="'+M.escape(u.t('選權重','Pick weight')+' '+t+' · '+names[i])+'">'+fmt(t)+'</button>').join('')+'</div>'+choice(u,'receiver','移到 '+names[i],'To '+names[i],String(i)):'')+'</div>';
      });
      board+='</div>';
      let axis=line(x(0),69,x(100),69);for(let i=0;i<=100;i+=20)axis+=line(x(i),65,x(i),74,C.grid)+lbl(x(i),87,i,C.muted,14);
      const distinct=[...new Set(s.scores)].sort((a,b)=>a-b),lanes=[];
      distinct.forEach(v=>{
        const ids=s.scores.flatMap((n,i)=>n===v?[i]:[]),text=ids.map(i=>names[i]).join(' = ')+' · '+v,w=text.length*8.5,px=G.clamp(x(v),w/2+3,432-w/2-3);
        let lane=lanes.findIndex(row=>row.every(box=>px-w/2>box[1]+4||px+w/2<box[0]-4));if(lane<0){lane=lanes.length;lanes.push([]);}lanes[lane].push([px-w/2,px+w/2]);
        const y=13+21*lane;axis+=line(x(v),y+9,x(v),66,colors[ids[0]],1.5)+lbl(px,y,text,colors[ids[0]],15);
      });
      if(bounded(candidate,0,100))axis+=dot(x(value(candidate)),108,'candidate',C.purple,u.t('加權平均數預測','Predicted weighted mean'),1.8)+line(x(value(candidate)),72,x(value(candidate)),98,C.purple,1);
      board+=u.svg(axis,b('共同分數刻度與預測標記','Common score scale and a proposed balance point'),432,126,'group');
      let ctl=note(u,'保持三個分數，將一份權重從低分移往高分。預測加權平均數怎樣改變。','Keep the scores fixed and transfer one unit of weight from a lower score to a higher score. Predict the direction of change.')+
        select(u,'mode',b('權重操作','Weight operation'),s.mode,[['fixed',b('固定總權，重新分配','Reallocate a fixed budget')],['raw',b('單獨編輯原始權重','Edit one raw weight')]])+
        select(u,'repr',b('權重表示','Weight notation'),s.repr,[['ratio',b('相對權重','Relative weights')],['percent',b('等值百分比分佈','Equivalent percentage shares')]])+
        select(u,'index',b('選取項目','Select component'),s.index,names.map((n,i)=>[i,n]))+u.range('score',b('所選分數（滿分 100）','Selected score (out of 100)'),s.scores[s.index],0,100)+
        (s.mode==='raw'?field('weight',u.t('原始相對權重 0 至 120（可填分數）','Raw relative weight, 0 to 120 (fractions accepted)'),s.weights[s.index]):'')+
        row(u.button('double',b('所有權重加倍','Double every weight')),u.button('preset',b('所有權重歸零','Set every weight to zero'),'zero'),u.button('preset',b('回到原例','Original budget'),'intro'));
      if(s.error)ctl+=note(u,'權重必須是 0 至 120 的數。','Weights must be numbers between 0 and 120.');
      let rev=(s.candidate===''?u.button('place',b('放置我的平衡標記','Place my balance marker')):field('candidate',u.t('預測分數','Predicted score'),s.candidate)+u.button('check',b('核對預測','Check prediction')))+
        row(...[['part','一項加權貢獻','One weighted contribution'],['w','權重總和','Total weight'],['sum','加權分數總和','Weighted-score total'],['range','有效分數範圍','Positive-weight score range'],['result','加權平均數','Weighted mean']].map(([k,z,e])=>reveal(u,k,z,e)));
      if(s.checked)rev+=ev(u,'check',!g.mean?'總權為零，沒有可核對的平均數。':same(s.candidate,g.mean)?'標記準確。':'用預測分數乘總權，能否還原加權分數總和？',!g.mean?'Total weight is zero. The mean is undefined.':same(s.candidate,g.mean)?'The balance marker is correct.':'Does your predicted score times the total weight reproduce the weighted-score total?');
      if(u.visible('part'))rev+=ev(u,'part',names[s.index]+' 的加權貢獻 '+s.scores[s.index]+' × '+s.weights[s.index]+' = '+str(g.parts[s.index]),names[s.index]+' contribution '+s.scores[s.index]+' × '+s.weights[s.index]+' = '+str(g.parts[s.index]));
      if(u.visible('w'))rev+=ev(u,'w','總權 '+str(g.weight),'Total weight '+str(g.weight));
      if(u.visible('sum'))rev+=ev(u,'sum','加權分數總和 '+str(g.total),'Weighted-score total '+str(g.total));
      if(u.visible('range')&&g.mean){const used=s.scores.filter((v,i)=>q(s.weights[i])[0]>0n);rev+=ev(u,'range','正權分數界乎 '+Math.min(...used)+' 與 '+Math.max(...used)+'。','Positive-weight scores range from '+Math.min(...used)+' to '+Math.max(...used)+'.');}
      if(u.visible('result'))rev+=g.mean?ev(u,'result','加權平均數 '+str(g.total)+' ÷ '+str(g.weight)+' = '+str(g.mean),'Weighted mean '+str(g.total)+' ÷ '+str(g.weight)+' = '+str(g.mean)):ev(u,'result','總權是零，加權平均數未定義。','Total weight is zero; the weighted mean is undefined.');
      return G.workspace(board,ctl)+rev;
    }};
  function unknown(scores,fixed,target){
    const subtotal=add(mul(scores[0],fixed[0]),mul(scores[2],fixed[1])),fw=add(fixed[0],fixed[1]);
    const rhs=sub(mul(target,fw),subtotal),coef=sub(scores[1],target);
    if(!coef[0])return {kind:rhs[0]?'none':'all',rhs,coef,subtotal,fw};
    const w=div(rhs,coef);return {kind:w[0]<0n||add(fw,w)[0]===0n?'none':'unique',w,rhs,coef,subtotal,fw};
  }
  const inverseInit=()=>({scores:[54,72,90],fixed:[2,1],target:'69',trial:'1',claim:'unique',checked:''});
  const invLab={title:b('調整未知權重以達到目標','Adjust an unknown weight to reach a target'),initial:inverseInit,
    act(s,k,v){
      if(k==='pose'){const sets={unique:[[54,72,90],[2,1],'69'],none:[[40,75,90],[1,2],'70'],any:[[40,65,90],[1,1],'65'],parallel:[[40,70,90],[1,1],'70']},[scores,fixed,target]=sets[v];return {...inverseInit(),scores,fixed,target};}
      if(['trial','target','claim'].includes(k))return {...s,[k]:String(v),checked:''};if(k==='check')return {...s,checked:v};return s;},
    render(s,u){
      const target=parse(s.target),t=parse(s.trial),g=target&&unknown(s.scores,s.fixed,target),test=t&&t[0]>=0n?weighted(s.scores,[s.fixed[0],t,s.fixed[1]]):null;
      const fig='<div>'+s.scores.map((score,i)=>'<div class="stage math" style="border-left:4px solid '+colors[i]+'">'+names[i]+'　'+score+'/100　·　'+M.escape(u.t('權','Weight'))+' '+(i===1?M.variable('w'):s.fixed[i===0?0:1])+'</div>').join('')+'</div>';
      let ctl=note(u,'只調整 B 的權重；它可以是非負分數。什麼情況下目標可能無法達到，或有多個答案？','Adjust only B’s weight. Nonnegative fractional weights are allowed. When might a target be impossible, or allow more than one answer?')+
        field('target',u.t('目標平均數','Target mean'),s.target)+field('trial',u.t('試用的非負權重','Trial nonnegative weight'),s.trial)+u.button('check',b('試用權重','Test this weight'),'trial')+
        select(u,'claim',b('可行權重的個數','Number of possible weights'),s.claim,[['unique',b('唯一','One')],['none',b('沒有','None')],['all',b('所有非負權重','Every nonnegative weight')]])+u.button('check',b('核對可行性','Check feasibility'),'claim');
      if(s.checked==='trial')ctl+=ev(u,'trial',!g||!test?'請輸入數值目標及非負權重。':N.same(test.mean,target)?'這個權重達到目標。':'目前平均數 '+str(test.mean)+'，未達目標。',!g||!test?'Enter a numerical target and a nonnegative weight.':N.same(test.mean,target)?'This weight reaches the target.':'The trial mean is '+str(test.mean)+', which misses the target.');
      if(s.checked==='claim'&&g)ctl+=ev(u,'claim',g.kind===s.claim?'可行性判斷正確。':'檢查未知權重的係數是否為零，以及求出的權重正負。',g.kind===s.claim?'The feasibility claim is correct.':'Check whether the coefficient of the unknown is zero and whether its solution is nonnegative.');
      let rev=row(reveal(u,'equation','目標方程','Target equation'),reveal(u,'answer','可行解','Admissible solution'));
      if(g&&u.visible('equation'))rev+=ev(u,'equation',str(g.subtotal)+' + '+s.scores[1]+'w = ('+s.target+') × ('+str(g.fw)+' + w)',str(g.subtotal)+' + '+s.scores[1]+'w = ('+s.target+') × ('+str(g.fw)+' + w)');
      if(g&&u.visible('answer'))rev+=ev(u,'answer',g.kind==='unique'?'唯一解 w = '+str(g.w):g.kind==='all'?'兩邊對所有非負權重相等。':g.w?'代數解 '+str(g.w)+' 不符合非負權重。':'係數為零但常數不相等，沒有可行權重。',g.kind==='unique'?'Unique solution w = '+str(g.w):g.kind==='all'?'Both sides agree for every nonnegative weight.':g.w?'The algebraic solution '+str(g.w)+' fails the nonnegative-weight condition.':'The coefficient vanishes but the constants differ. No weight works.');
      return G.workspace(fig,ctl)+row(...[['unique','原例','Original'],['none','不可行目標','Outside attainable range'],['any','中間分數等於固定平均','Middle score equals fixed mean'],['parallel','目標等於中間分數','Target equals middle score']].map(([k,z,e])=>choice(u,'pose',z,e,k)))+rev;
    }};
  const samples={original:[1,1,3,7,8],distinct:[1,2,4,7],even:[-2,1,4,9],ties:[-2,-2,1,4,4],empty:[]};
  const changeInit=()=>({sample:'original',xs:samples.original,op:'add',a:'0',picked:4,one:'8',prediction:'',pin:null});
  const operationNames={add:b('加上固定數','Add a constant'),scale:b('乘以固定數','Multiply by a constant'),divide:b('除以固定數','Divide by a constant'),percent:b('改變百分比','Percentage change'),single:b('只改一個觀測值','Edit one observation')};
  function transformed(s){
    const a=parse(s.a),one=parse(s.one);
    if((s.op==='single'?!one:!a)||s.op==='divide'&&!a[0])return null;
    return s.xs.map((x,i)=>s.op==='add'?add(x,a):s.op==='scale'?mul(x,a):s.op==='divide'?div(x,a):s.op==='percent'?mul(x,add(1,div(a,100))):q(i===s.picked?one:x));
  }
  function exactStats(xs){
    if(!xs?.length)return null;
    const all=xs.map(q),ordered=all.map((v,id)=>({v,id})).sort((a,b)=>{
      const difference=a.v[0]*b.v[1]-b.v[0]*a.v[1];return difference<0n?-1:difference>0n?1:a.id-b.id;
    });
    const values=[...new Set(ordered.map(d=>str(d.v)))],indices=new Map(values.map((v,i)=>[v,i]));
    const ranks=D.describe(all.map(x=>indices.get(str(x)))),n=xs.length,left=Math.floor((n-1)/2),right=Math.floor(n/2);
    return {sum:sum(all),mean:div(sum(all),n),ordered,median:div(add(ordered[left].v,ordered[right].v),2),modes:ranks.modes.map(i=>q(values[i])),
      ranks:left===right?[left]:[left,right],freq:new Map(Array.from(ranks.frequency,([i,f])=>[values[i],f]))};
  }
  const defaultA={add:'0',scale:'1',divide:'1',percent:'0',single:'0'};
  function changeAct(s,k,v){
    if(k==='sample'){const xs=samples[v];return {...changeInit(),sample:v,xs,picked:Math.max(0,xs.length-1),one:String(xs.at(-1)??0)};}
    if(k==='op')return {...s,op:v,a:defaultA[v],one:String(s.xs[s.picked]??0),prediction:''};
    if(k==='picked')return {...s,picked:+v,one:String(s.xs[+v]),prediction:''};
    if(k==='a'||k==='one')return {...s,[k]:String(v)};
    if(k==='pin')return transformed(s)?{...s,pin:s.pin?null:transformed(s).map(str)}:s;
    return s;
  }
  function axisFor(s,images){
    const values=[0,...s.xs,...(images||[]).map(value),...(s.pin||[]).map(x=>value(q(x)))];
    const lo=Math.min(-3,...values)-2,hi=Math.max(9,...values)+2,step=354/(hi-lo),ticks=[1,2,5,10,20,50,100,200,500,1000,10000,1000000].find(n=>n*step>=32)||Math.max(1,Math.ceil(35/step));
    return {lo,hi,step,ticks,x:n=>46+(n-lo)*step,n:px=>lo+(px-46)/step};
  }
  function arrange(xs,axis){
    const rows=[];return xs.map((v,id)=>{const x=axis.x(value(q(v)));let layer=rows.findIndex(r=>r.every(px=>Math.abs(px-x)>22));if(layer<0){layer=rows.length;rows.push([]);}rows[layer].push(x);return {v,x,id,layer};});
  }
  function plotted(s,u,ims){
    const axis=axisFor(s,ims),from=arrange(s.xs,axis),to=arrange(ims||[],axis);
    const depth=ds=>Math.max(0,...ds.map(p=>p.layer)),base1=68+23*depth(from),base2=base1+92+23*depth(to),h=base2+62;
    let body='';const drawn=[from,to];
    [base1,base2].forEach((y,j)=>{
      body+=line(32,y,414,y,C.ink,1.5)+lbl(21,y-10,j?'②':'①',C.muted,15);
      for(let n=Math.ceil(axis.lo/axis.ticks)*axis.ticks;n<=axis.hi;n+=axis.ticks)body+=line(axis.x(n),y-3,axis.x(n),y+4,C.muted,1)+lbl(axis.x(n),y+16,num(n),C.muted,12);
      for(const d of drawn[j])body+=line(d.x,y-21-d.layer*23,d.x,y-2,C.grid,1,'3 3');
    });
    if(ims&&u.visible('link')&&s.xs.length){const a=from[s.picked],b=to[s.picked];body+=line(a.x,base1-21-a.layer*23,b.x,base2-21-b.layer*23,C.orange,2,'5 4');}
    [from,to].forEach((ds,j)=>{
      const base=j?base2:base1;
      for(const d of ds){
        const y=base-21-23*d.layer,c=d.id===s.picked?C.orange:j?C.blue:C.teal;
        const editable=j===1&&(s.op==='single'||s.op==='add'||['scale','percent','divide'].includes(s.op)&&s.xs[d.id]!==0);
        body+=(editable?dot(d.x,y,'image'+d.id,c,u.t('拖動像','Move image')+' #'+(d.id+1),axis.step*(s.op==='add'||s.op==='single'?.5:Math.max(.1,Math.abs(s.xs[d.id])/4)),9):G.point(V,[d.x,-y],c,9))+
          lbl(d.x,y,d.id+1,C.paper,12).replace('stroke-width="3"','stroke-width="0"');
      }
    });
    if(s.pin)for(const v of s.pin){const x=axis.x(value(q(v)));body+=line(x,base2+22,x,base2+29,C.purple,2);}
    if(s.op==='add'&&ims?.length){
      const px=axis.x(0),tx=axis.x(value(parse(s.a))),y=h-15;
      body+=G.arrow(V,[px,-y],[tx,-y],C.purple,2)+dot(tx,y,'shift',C.purple,u.t('平移箭頭','Translation arrow'),axis.step/2,7);
    }
    return u.svg(body,b('上排原數據，下排為相應的像；編號連結同一個觀測值','Upper row: original observations. Lower row: corresponding images, linked by number.'),435,h,'group')+
      note(u,'① 原觀測值　② 改變後；同一編號屬同一觀測。','① Original observations　② After the change. Matching numbers identify the same observation.');
  }
  const transformLab={fromDragStart:true,title:b('在兩條數線追蹤每個數值','Track individual observations on two number lines'),initial:changeInit,act:changeAct,
    move(s,k,p){
      const ims=transformed(s),axis=axisFor(s,ims),at=G.clamp(axis.n(p[0]),-200,200);
      if(k==='shift')return changeAct(s,'a',Math.round(at*2)/2);
      if(!k.startsWith('image'))return s;
      const i=+k.slice(5),x=s.xs[i];
      if(s.op==='single')return {...s,picked:i,one:String(Math.round(at*2)/2)};
      if(s.op==='add')return changeAct({...s,picked:i},'a',Math.round((at-x)*2)/2);
      if(!x)return s;
      const f=Math.round(at/x*4)/4;
      if(s.op==='divide'&&!f)return s;
      return changeAct({...s,picked:i},'a',s.op==='divide'?str(div(1,f)):s.op==='percent'?(f-1)*100:f);
    },
    render(s,u){
      const ims=transformed(s),old=exactStats(s.xs),next=exactStats(ims),has=s.xs.length>0;
      const options=[['original',b('原例','Original')],['distinct',b('互異值','Distinct values')],['even',b('偶數個有號數','Even signed sample')],['ties',b('並列眾數','Tied modes')],['empty',b('空樣本','Empty sample')]];
      let ctl=note(u,'若所有點同時右移三格，哪些集中量一定跟隨？若只改最後一點又如何？','If every dot moves three units to the right, which centres must follow? What changes if only the last dot moves?')+
        select(u,'sample',b('原樣本','Original sample'),s.sample,options)+select(u,'op',b('操作','Operation'),s.op,Object.entries(operationNames))+
        (has?select(u,'picked',b('追蹤觀測值','Track observation'),s.picked,s.xs.map((x,i)=>[i,'#'+(i+1)+' = '+num(x)])):'')+
        (s.op==='single'?field('one',u.t('這一點的新值','New value for this dot'),s.one):field('a',u.t(...({add:b('所加的固定數','Constant to add'),scale:b('乘數','Multiplier'),divide:b('除數','Divisor'),percent:b('百分率變化 (%)','Percentage change (%)')}[s.op])),s.a))+
        (ims&&has?u.button('pin',s.pin?b('清除固定刻痕','Clear pinned marks'):b('固定目前下排刻痕','Pin the current lower row')):'');
      if(!ims)ctl+=ev(u,'invalid',s.op==='divide'&&same(s.a,0)?'除數為零，數據像及集中量都沒有定義。':'請輸入整數、分數或小數。',
        s.op==='divide'&&same(s.a,0)?'Division by zero is undefined. There are no images or new centres.':'Enter an integer, fraction or decimal.');
      if(!has)ctl+=ev(u,'empty','樣本中沒有觀測值，沒有可計算的集中量。','The sample is empty. No centre can be calculated.');
      let rev=row(...[['link','一對觀測值','One linked observation'],['order','排序與中央位置','Rank order and central positions'],['freq','數值頻數','Value frequencies'],['total','總和','Totals'],['mean','平均數','Means'],['median','中位數','Medians'],['mode','眾數','Modes'],['rule','適用規則','Rule and conditions']].map(([k,z,e])=>reveal(u,k,z,e)));
      if(old&&next){
        if(u.visible('link'))rev+=ev(u,'link','#'+(s.picked+1)+'：'+s.xs[s.picked]+' → '+str(ims[s.picked]),'#'+(s.picked+1)+': '+s.xs[s.picked]+' → '+str(ims[s.picked]));
        const rankText=g=>g.ordered.map(d=>'#'+(d.id+1)+' ('+str(d.v)+')').join(', ');
        if(u.visible('order'))rev+=ev(u,'order','原次序 '+rankText(old)+'；新次序 '+rankText(next)+'。中央位置 '+next.ranks.map(x=>x+1).join('、')+'。',
          'Original sorted order '+rankText(old)+'. New sorted order '+rankText(next)+'. Central ranks '+next.ranks.map(x=>x+1).join(', ')+'.');
        if(u.visible('freq')){const fs=g=>Array.from(g.freq,([n,f])=>n+' → '+f).join(', ');rev+=ev(u,'freq','值 → 頻數，原：'+fs(old)+'；新：'+fs(next),'Value → count. Before: '+fs(old)+'. After: '+fs(next));}
        for(const [key,z,e] of [['sum','總和','Total'],['mean','平均數','Mean'],['median','中位數','Median']])if(u.visible(key==='sum'?'total':key))rev+=ev(u,key,z+'：'+str(old[key])+' → '+str(next[key]),e+': '+str(old[key])+' → '+str(next[key]));
        if(u.visible('mode')){const m=(g,none)=>g.modes.length?g.modes.map(str).join(', '):none;rev+=ev(u,'mode','眾數：'+m(old,'沒有')+' → '+m(next,'沒有'),'Modes: '+m(old,'none')+' → '+m(next,'none'));}
        if(u.visible('rule')){
          const a=value(parse(s.a)||q(0)),f=s.op==='percent'?1+a/100:s.op==='divide'?1/a:a;
          const rule=s.op==='single'?b('只改一點會改總和，也可能改變排序或頻數。應從新樣本重算。','A one-point edit changes the total and may change ranks or counts. Recalculate using the new sample.'):
            s.op==='add'?b('整組加同一數：總和增加個數乘該數；平均數、中位數及所有原有眾數各加該數。','Adding the same constant increases the total by count times constant. The mean, median and each existing mode shift by the constant.'):
            f===0?b('零乘數把全部數值合併成 0。多個觀測值的眾數現為 0，即使原來沒有眾數。','A zero multiplier collapses every value to zero. With repeated observations the new mode is zero, even if the original had none.'):
              f<0?b('負倍數令原排序反轉，中央位置仍對應原中央值。平均數、中位數及每個眾數乘同一倍數。','A negative multiplier reverses order, keeping the central observation or pair central. Mean, median and each mode scale by that multiplier.'):
                b('同一正倍數保留次序及重複次數。平均數、中位數和所有眾數均乘同一倍數。','The positive multiplier preserves order and repetitions. It scales the mean, median and every mode by that multiplier.');
          rev+=ev(u,'rule',...rule);
        }
      }
      return G.workspace(plotted(s,u,ims),ctl)+rev;
    }};
  const invChange=()=>({xs:[10,30,30,60,70],delta:8,rate:20,correct:'percent',rule:'add',checked:''});
  const built=s=>{const old=exactStats(s.xs),get=rule=>exactStats(s.xs.map(x=>rule==='add'?add(x,s.delta):mul(x,add(1,div(s.rate,100)))));return {old,target:get(s.correct),trial:get(s.rule)};};
  const ruleLab={title:b('以兩個集中量檢驗候選規則','Test candidate rules against two centres'),initial:invChange,
    act(s,k,v){if(k==='rule')return {...s,rule:v,checked:''};if(k==='check')return {...s,checked:v};if(k==='case')return v==='plus'?{...invChange(),xs:[2,8,8,12,20],delta:2,rate:20,correct:'add'}:invChange();return s;},
    render(s,u){const g=built(s);
      const fig=note(u,'原數據：'+list(s.xs),'Original observations: '+list(s.xs))+ev(u,'givens','目標平均數 '+str(g.target.mean)+'，目標中位數 '+str(g.target.median)+'。','Target mean '+str(g.target.mean)+', target median '+str(g.target.median)+'.');
      let controls=note(u,'以下兩項是完整的候選規則。先以平均數試驗，再用中位數決定兩項中哪個可行。','These are the two candidate rules. Test the mean first, then use the median to decide between them.')+
        select(u,'rule',b('猜測規則','Proposed rule'),s.rule,[['add',b('全部加 '+s.delta,'Add '+s.delta+' to all')],['percent',b('全部增加 '+s.rate+'%','Increase all by '+s.rate+'%')]])+
        row(choice(u,'check','檢查平均數','Test mean','mean'),choice(u,'check','檢查兩個量','Test both centres','both'));
      if(s.checked){const mm=N.same(g.target.mean,g.trial.mean),med=N.same(g.target.median,g.trial.median);controls+=ev(u,'check',s.checked==='mean'?(mm?'平均數吻合；仍須測中位數。':'平均數不符。'):mm&&med?'兩個集中量都吻合。':'平均數吻合，中位數不符。',s.checked==='mean'?(mm?'The mean matches. Test the median as well.':'The mean differs.'):mm&&med?'Both centres match.':'The mean matches but the median differs.');}
      return G.workspace(fig,controls)+row(choice(u,'case','原例','Original','base'),choice(u,'case','另試一組','Another target','plus'),reveal(u,'trace','候選的兩個結果','Candidate results'))+
        (u.visible('trace')?ev(u,'trace','此規則平均數 '+str(g.trial.mean)+'，中位數 '+str(g.trial.median)+'。','This rule gives mean '+str(g.trial.mean)+' and median '+str(g.trial.median)+'.'):'');
    }};
  const rnd=(r,a,b)=>G.integer(r,a,b),pick=(r,arr)=>arr[rnd(r,0,arr.length-1)];
  const table=(u,heads,rows)=>'<table class="stats-table"><thead><tr>'+heads.map(h=>'<th scope="col">'+M.escape(u.t(...h))+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(v=>'<td>'+fmt(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const wBanks=[['basic','doubling'],['percent','transfer'],['solve','feasible']],tBanks=[['shift','single'],['negative','zero'],['choose','edit-mean']];
  const modeOK=(raw,expected)=>{
    if(!expected.length)return /^(none|no mode|無|沒有眾數|無眾數)$/i.test(String(raw).trim());
    const arr=String(raw).trim().replace(/−/g,'-').split(/\s*(?:、|,|，|;|\band\b|和|及)\s*/i);
    return arr.length===expected.length&&expected.every(x=>arr.some(y=>same(y,x)));
  };
  function weightQuestions(r,l,family=pick(r,wBanks[l]),first=false){
    const qn={family};let scores,ws;
    if(['basic','doubling','percent','transfer'].includes(family)){
      const isPct=family==='percent',three=isPct||family==='transfer';
      scores=isPct&&first?[62,78,94]:family==='basic'&&first?[30,90]:three?[rnd(r,2,5)*8,rnd(r,10,13)*5,rnd(r,16,20)*5]:[rnd(r,2,8)*5,rnd(r,12,19)*5];
      if(isPct){const a=first?20:rnd(r,1,5)*10,b2=first?50:rnd(r,1,8-a/10)*10;ws=[a,b2,100-a-b2];}
      else ws=family==='basic'&&first?[1,3]:scores.map(()=>rnd(r,1,5));
      const g=weighted(scores,ws),after=ws.slice();
      if(family==='transfer'){after[0]--;after[after.length-1]++;}
      const rows=scores.map((x,i)=>[names[i],x,isPct?ws[i]+'%':ws[i]]);
      qn.figure=u=>table(u,[b('項目','Component'),b('分數（滿分 100）','Score (out of 100)'),isPct?b('重要性百分比','Percentage weight'):b('相對權重','Relative weight')],rows);
      if(family==='basic'){
        qn.prompt=b('表中分數採同一滿分。求總權及加權平均數。','Scores use a common scale. Find the total weight and weighted mean.');qn.fields=[b('總權','Total weight'),b('加權平均數','Weighted mean')];qn.answer=[str(g.weight),str(g.mean)];
      }else if(family==='percent'){
        qn.prompt=b('按表中的百分比分配重要性。求 B 對最終滿分 100 的貢獻及最終分數。','The percentages allocate importance. Find B’s contribution to the final 100-point score, then the final score.');
        qn.fields=[b('B 的實際分數貢獻','B’s score contribution'),b('最終分數','Final score')];qn.answer=[str(div(g.parts[1],100)),str(g.mean)];
      }else if(family==='doubling'){
        qn.prompt=b('先計算表中加權平均數。保持分數相同，將所有權重加倍後，再求新的加權平均數。','Calculate the weighted mean. Keep all scores fixed, double every weight and calculate the new weighted mean.');
        qn.fields=[b('原平均數','Original mean'),b('新平均數','New mean')];qn.answer=[str(g.mean),str(g.mean)];
      }else{
        const a=weighted(scores,after);qn.prompt=b('由項目 A 移一單位權重到項目 C。求轉移前及轉移後的平均數；保持原有總權。','Move one unit of weight from A to C. Give the mean before and after transfer, keeping the total weight fixed.');
        qn.fields=[b('轉移前','Before transfer'),b('轉移後','After transfer')];qn.answer=[str(g.mean),str(a.mean)];
      }
      qn.grade=x=>Array.isArray(x)&&qn.answer.every((v,i)=>same(x[i],v));
      qn.hint=b('先按同一個比例尺度計算各項分數乘其權重，再計總權。','Use a consistent scale for every weight. Multiply each score by its weight and keep track of the total weight.');
      qn.diagnose=x=>Array.isArray(x)&&same(x[1],div(g.total,scores.length))&&!N.same(g.weight,q(scores.length))?b('分母是權重總和，並非項目個數。','Divide by the total weight. The number of components counts rows.'):qn.hint;
      qn.solution=b('各加權乘積 '+g.parts.map(str).join('、')+'。原平均數 '+str(g.total)+' ÷ '+str(g.weight)+' = '+str(g.mean)+'。'+(isPct?'B 的實際貢獻 '+qn.answer[0]+'。':family==='doubling'?'分子分母同時加倍，平均數保持相同。':family==='transfer'?'新權重 '+after.join('：')+'，新平均數 '+qn.answer[1]+'。':''),
        'Weighted products '+g.parts.map(str).join(', ')+'. Initial mean '+str(g.total)+' ÷ '+str(g.weight)+' = '+str(g.mean)+'. '+(isPct?'B contributes '+qn.answer[0]+' marks.':family==='doubling'?'Doubling numerator and denominator leaves the mean unchanged.':family==='transfer'?'New weights '+after.join(' : ')+' give mean '+qn.answer[1]+'.':''));
    }else{
      let fixed,t;
      if(family==='solve'){
        scores=first?[54,72,90]:[rnd(r,3,6)*8,rnd(r,10,14)*5,rnd(r,17,20)*5];fixed=first?[2,1]:[rnd(r,1,4),rnd(r,1,4)];
        if(value(weighted([scores[0],scores[2]],fixed).mean)===scores[1])scores[1]++;
        const w=first?3:rnd(r,0,10)/2;t=weighted(scores,[fixed[0],w,fixed[1]]).mean;
      }else if(first){scores=[40,75,90];fixed=[1,2];t=q(70);}
      else{
        const a=rnd(r,2,5)*8,c=rnd(r,17,20)*4,mid=(a+c)/2,variant=pick(r,['all','parallel','negative','unique']);fixed=[1,1];
        scores=[a,variant==='all'?mid:mid+6,c];t=q(variant==='all'?mid:variant==='parallel'?mid+6:variant==='negative'?mid-4:mid+2);
      }
      const computed=unknown(scores,fixed,t),ans=computed.kind==='unique'?str(computed.w):computed.kind;
      qn.figure=u=>table(u,[b('項目','Component'),b('分數','Score'),b('相對權重','Relative weight')],scores.map((x,i)=>[names[i],x,i===1?'w':fixed[i===0?0:1]]));
      qn.prompt=b('目標加權平均數是 '+str(t)+'。B 的權重 w 為非負實數。填固定兩項的加權乘積和，再求 w；若無解填 none，若所有非負數均可填 all。',
        'The target weighted mean is '+str(t)+'. The unknown B weight w is a nonnegative real number. Give the fixed weighted subtotal, then w. Enter none for no solution or all if every nonnegative weight works.');
      qn.fields=[b('固定加權小計','Fixed weighted subtotal'),b('可行的 w','Admissible w')];qn.answer=[str(computed.subtotal),ans];
      qn.grade=x=>Array.isArray(x)&&same(x[0],computed.subtotal)&&(computed.kind==='unique'?same(x[1],computed.w):computed.kind==='none'?/^(none|無|沒有|無解)$/i.test(String(x[1]).trim()):/^(all|全部|所有|所有非負數)$/i.test(String(x[1]).trim()));
      qn.hint=b('總加權乘積必須等於目標乘總權，再檢查權重是否非負。','Equate the weighted total to target times total weight, then check admissibility.');
      qn.diagnose=x=>Array.isArray(x)&&computed.w&&computed.w[0]<0n&&same(x[1],computed.w)?b('這是方程的代數解，但權重必須非負。','That value solves the algebraic equation but violates the nonnegative-weight condition.'):qn.hint;
      const why=computed.kind==='unique'?b('可行解 w = '+ans,'Admissible w = '+ans):computed.kind==='all'?b('兩邊恆等，所以全部非負 w 均可。','Both sides agree for all nonnegative w.'):computed.w?b('代數解 '+str(computed.w)+' 為負，故無可行解。','The algebraic solution '+str(computed.w)+' is negative, so no admissible solution exists.'):b('兩邊常數不同，無解。','The constants disagree, so there is no solution.');
      qn.solution=b(str(computed.subtotal)+' + '+scores[1]+'w = ('+str(t)+') × ('+str(computed.fw)+' + w)。'+why[0],str(computed.subtotal)+' + '+scores[1]+'w = ('+str(t)+') × ('+str(computed.fw)+' + w). '+why[1]);
    }
    return qn;
  }
  function transformationQuestions(r,l,family=pick(r,tBanks[l]),first=false){
    const p={family};
    if(['shift','single','negative','zero'].includes(family)){
      let xs,images,description,reason,why;
      const offset=rnd(r,-3,5),a=rnd(r,1,5);
      if(family==='shift'){
        xs=first?[2,4,4,7,8]:pick(r,[[offset,offset+2,offset+2,offset+4,offset+7],[offset,offset,offset+2,offset+4,offset+4],[offset-2,offset,offset+4,offset+7]]);const d=first?5:pick(r,[-a,a]);images=xs.map(x=>add(x,d));description=b('所有觀測值都加上 '+num(d)+'。','Add '+num(d)+' to every observation.');
      }else if(family==='single'){
        xs=[offset,offset+2,offset+2,offset+5,offset+7];images=xs.map((x,i)=>q(i===4?x+a:x));description=b('只把最後的 '+xs[4]+' 改為 '+(xs[4]+a)+'。','Change only the final '+xs[4]+' to '+(xs[4]+a)+'.');
      }else if(family==='negative'){
        const divisor=first?-4:-rnd(r,2,6);xs=first?[12,12,16,20,30]:pick(r,[[offset,offset,offset+2*a,offset+4*a,offset+6*a],[offset-3*a,offset,offset+2*a,offset+7*a],[offset,offset,offset+3*a,offset+3*a,offset+5*a]]);images=xs.map(x=>div(x,divisor));
        description=b('每個值都除以 '+num(divisor)+'。','Divide every observation by '+num(divisor)+'.');reason='reverse';why=b('負倍數把次序反轉，中央位置仍在中央。','Negative scaling reverses order, leaving the middle observation or pair central.');
      }else{
        xs=first?[offset,offset+2,offset+4,offset+7]:pick(r,[[offset,offset+a,offset+3*a,offset+7*a],[offset,offset+a,offset+a,offset+5*a],[offset,offset,offset+a,offset+2*a,offset+2*a]]);images=xs.map(()=>q(0));description=b('全部乘 0。','Multiply every observation by zero.');reason='collapse';why=b('所有值合併成零，新值 0 出現 '+xs.length+' 次。','All observations collapse to zero, now repeated '+xs.length+' times.');
      }
      const next=exactStats(images);p.prompt=b('原數據 '+list(xs)+'。'+description[0]+'求新的平均數、中位數及所有眾數（沒有時填「無」）。'+(reason?'選出排序或頻數的解釋。':''),
        'Original observations: '+list(xs)+'. '+description[1]+' Find the new mean, median and all modes (enter none for no mode).'+(reason?' Choose the explanation about ranks or frequencies.':''));
      p.fields=[b('新平均數','New mean'),b('新中位數','New median'),b('全部新眾數','All new modes')];
      p.answer=[str(next.mean),str(next.median),next.modes.map(str).join(',')||'none'];
      if(reason){p.fields.push(b('解釋','Explanation'));p.fieldChoices={3:[['same',b('所有名次和頻數都維持原樣','Every rank and frequency stays unchanged')],['reverse',b('次序逆轉，中央位置仍對應原中央值','Order reverses and the central ranks correspond')],['collapse',b('各個值合併成同一數值','All values merge into one')]]};p.answer.push(reason);}
      const old=exactStats(xs);
      if(family==='zero'){p.prompt[0]+='另寫出變換前的全部眾數。';p.prompt[1]+=' Also give all modes before the change.';p.fields.push(b('原有全部眾數','All original modes'));p.answer.push(old.modes.length?old.modes.map(str).join(','):'none');}
      p.grade=x=>Array.isArray(x)&&same(x[0],next.mean)&&same(x[1],next.median)&&modeOK(x[2],next.modes)&&(!reason||x[3]===reason)&&(family!=='zero'||modeOK(x[4],old.modes));
      p.hint=b('把變換後的各值排序。留意是改動每一個值，還是只改一個。','Order the resulting observations. Check whether the rule applies to all values or just one.');
      p.diagnose=x=>reason==='reverse'&&Array.isArray(x)&&x[3]==='same'?b('負乘數會把最小值和最大值的相對位置對調。','A negative multiplier swaps the relative order of the smallest and largest observations.'):p.hint;
      p.solution=b('新排序 '+next.ordered.map(d=>str(d.v)).join('、')+'，平均數 '+p.answer[0]+'、中位數 '+p.answer[1]+'、眾數 '+p.answer[2]+'。'+(why?why[0]:''),'New order '+next.ordered.map(d=>str(d.v)).join(', ')+'. Mean '+p.answer[0]+', median '+p.answer[1]+', modes '+p.answer[2]+'. '+(why?why[1]:''));
      if(family==='zero'){p.solution[0]+='原眾數：'+(old.modes.length?old.modes.map(str).join('、'):'沒有')+'。';p.solution[1]+=' Original modes: '+(old.modes.length?old.modes.map(str).join(', '):'none')+'.';}
    }else if(family==='choose'){
      const m=first?40:rnd(r,3,10)*10,med=first?30:m-rnd(r,1,3)*5,rate=first?20:pick(r,[10,20,25,50]),amount=m*rate/100,kind=first?'percent':pick(r,['add','percent']),targetMean=m+amount,targetMed=kind==='percent'?med*(1+rate/100):med+amount;
      p.prompt=b('原平均數 '+m+'、中位數 '+med+'，新平均數 '+num(targetMean)+'、中位數 '+num(targetMed)+'。兩個候選規則是全部加 '+num(amount)+' 或全部增加 '+rate+'%。選出符合兩者的規則，並計算另一規則會預測的中位數。',
        'Original mean '+m+' and median '+med+' become mean '+num(targetMean)+' and median '+num(targetMed)+'. The two proposed rules are add '+num(amount)+' to all or increase all by '+rate+'%. Choose the rule fitting both summaries and give the median that the other rule predicts.');
      p.fields=[b('符合規則','Matching candidate'),b('另一規則所預測的中位數','Median under the other candidate')];p.fieldChoices={0:[['add',b('加固定數','Add the fixed amount')],['percent',b('增加百分比','Increase by the percentage')]]};p.answer=[kind,kind==='percent'?med+amount:G.round(med*(1+rate/100),8)];p.grade=x=>Array.isArray(x)&&x[0]===kind&&same(x[1],p.answer[1]);
      p.hint=b('兩個規則都能符合平均數，故把候選操作分別用在原中位數。','Both candidates fit the mean. Apply each one separately to the original median.');
      p.solution=b('相加的中位數 '+num(med+amount)+'；按百分比的中位數 '+num(med*(1+rate/100))+'。只有一個符合給定的兩項。','Addition gives median '+num(med+amount)+'; percentage increase gives '+num(med*(1+rate/100))+'. Only one matches both target centres.');
    }else{
      const a=rnd(r,0,7),d=rnd(r,1,5),xs=[a,a+2,a+2,a+4,a+7],n=xs.length,shift=exactStats(xs.map(x=>add(x,d))),end=xs.at(-1)+n*d,one=exactStats(xs.slice(0,-1).concat(end));
      p.prompt=b('數據 '+list(xs)+'。先全組加 '+d+'；另一個方案只把最後觀測值改到兩方案的平均數相同。求最後值的新值，以及兩種方案各自的中位數。','Data: '+list(xs)+'. First add '+d+' to every value. Another plan changes only the final observation to give the same new mean. Find its replacement value and both medians.');
      p.fields=[b('最後值的替代值','Replacement for final observation'),b('全組改變的中位數','Median after changing all'),b('只改一點的中位數','Median after one edit')];p.answer=[end,str(shift.median),str(one.median)];p.grade=x=>Array.isArray(x)&&p.answer.every((v,i)=>same(x[i],v));
      p.hint=b('樣本大小相同。為使平均數相同，總和需要同樣增幅。','Both samples have the same size. Equal means therefore require equal increases in their totals.');
      p.solution=b('總和增 '+n+' × '+d+' = '+n*d+'，故末值改為 '+end+'。兩中位數分別是 '+str(shift.median)+' 和 '+str(one.median)+'。','The total rises by '+n+' × '+d+' = '+n*d+', so the final value becomes '+end+'. The medians are '+str(shift.median)+' and '+str(one.median)+'.');
    }
    p.diagnose||=()=>p.hint;return p;
  }
  function section(number,path,title,modules,banks,build){
    const seen=[0,0,0];return {number,path,title,modules,practiceText:fmt,generate:(r,l)=>build(r,l),
      practice(r,l){const i=seen[l]++,names=banks[l];return build(r,l,names[i%names.length],i<names.length);}};
  }
  const four=section(4,'10.4-weighted-mean',b('加權平均數','Weighted mean'),[weightLab,invLab],wBanks,weightQuestions);
  const five=section(5,'10.5-changes-in-data',b('數據改變對集中趨勢的影響','How changing data affects the centre'),[transformLab,ruleLab],tBanks,transformationQuestions);
  const sections=root.S3Statistics||={};sections[4]=four;sections[5]=five;
  if(typeof module!=='undefined'&&module.exports)module.exports={four,five,weighted,unknown,transformed,exactStats,axisFor,wBanks,tBanks,weightQuestions,transformationQuestions};
})(globalThis);
