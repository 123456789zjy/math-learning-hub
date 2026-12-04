(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers,M=root.MathRenderer,C=G.colors;
  const b=(zh,en)=>[zh,en],say=(u,z,e)=>'<p class="lab-caption">'+u.escape(u.t(z,e))+'</p>';
  const evidence=(k,text)=>'<div data-lab-result data-expectation="'+k+'">'+text+'</div>';
  const show=(u,k,zh,en)=>u.reveal(k,b(zh,en),b('收起'+zh,'Hide '+en));
  const row=(...xs)=>G.actions(xs.join('')),pick=(rng,min,max)=>G.integer(rng,min,max);
  const fmt=x=>G.number(G.round(x,4)),asNumber=q=>Number(q[0])/Number(q[1]);
  const frac=(n,d=1)=>{const [a,k]=N.frac(n,d);return k===1n?G.number(Number(a)):M.fraction(G.number(Number(a)),String(k));};
  const sel=(u,...args)=>u.select(...args).replace('<label>','<label class="prob-select">');
  const eq=(raw,n,d=1)=>N.same(N.parse(raw),N.frac(n,d));
  const screen=G.frame(0,0,1);
  const text=(x,y,s,color=C.ink,size=14)=>G.label(screen,[x,-y],s,color,size);
  function next(seed){return (Math.imul(seed,1664525)+1013904223)>>>0;}
  function oneBatch(s){
    let seed=s.seed,hits=0;
    for(let i=0;i<s.trials;i++){seed=next(seed);if(s.tokens[Math.floor(seed/2**32*s.tokens.length)])hits++;}
    const histogram=s.histogram.slice();histogram[hits]=(histogram[hits]||0)+1;
    return {...s,seed,histogram,last:hits,batches:s.batches+1,successes:s.successes+hits};
  }
  function clearSeries(s){return {...s,histogram:[],last:null,batches:0,successes:0,progress:0};}
  const countX=(s,n)=>32+(s.trials?n/s.trials:0)*348;
  const atCount=(s,x)=>G.clamp(Math.round((x-32)/348*s.trials*4)/4,0,s.trials);
  function distribution(s,u){
    const showBars=u.visible('history'),showExpected=u.visible('expected'),observed=u.visible('observed'),n=s.trials,star=s.tokens.filter(Boolean).length,m=s.tokens.length;
    let body=G.line(screen,[32,-127],[380,-127],C.ink,1.7);
    const max=Math.max(1,...s.histogram.filter(Number.isFinite)),barWidth=Math.min(26,235/Math.max(1,n));
    if(showBars){
      const ticks=[...new Set([0,Math.ceil(max/2),max])];
      for(const tick of ticks){
        const y=125-75*tick/max;
        body+=G.line(screen,[27,-y],[391,-y],C.muted,0.8,'2 4')+text(14,y+4,String(tick),C.ink,11);
      }
    }
    for(let i=0;i<=n;i++){
      const x=countX(s,i),count=s.histogram[i]||0;
      body+=G.line(screen,[x,-127],[x,-131],C.muted,1);
      if(n<15||i%2===0||i===n)body+=text(x,145,i,C.ink,12);
      if(showBars&&count){const h=count/max*75;body+='<rect x="'+(x-barWidth/2)+'" y="'+(125-h)+'" width="'+barWidth+'" height="'+h+'" fill="'+C.blue+'"><title>'+u.escape(u.t(i+' 次成功：'+count+' 批',i+' successes: '+count+' batches'))+'</title></rect>';}
    }
    if(showExpected){const x=countX(s,n*star/m);body+=G.line(screen,[x,-38],[x,-124],C.teal,2.4,'5 3')+text(x,23,'E',C.teal,16);}
    if(observed&&s.batches){const x=countX(s,s.successes/s.batches);body+=G.line(screen,[x,-55],[x,-124],C.purple,1.8,'2 4')+text(x,45,'M',C.purple,15);}
    body+=G.mark(screen,[countX(s,s.guess),-164],'prediction',C.orange,u.t('移動預測次數','Move the predicted count'),6).replace('data-step="1"','data-step="'+348/Math.max(1,s.trials)/4+'"');
    const axis=showBars?'<p class="lab-caption">'+u.escape(u.t('縱軸：批數','Vertical axis: batches'))+'</p>':'';
    return axis+u.svg(body,b('整數實際次數與預期次數的位置','Integer observed counts and predicted count positions'),414,187,'group');
  }
  const batch={
    title:b('一次觀察與多批平均','One batch and many batches'),fragment:'expected-count',playbackKey:'progress',
    initial:()=>clearSeries({tokens:[true,false,false,false],trials:6,guess:0,seed:Math.floor(Math.random()*2**32),pin:null}),
    act(s,k,v){
      if(k==='token'){const i=Number(v);if(i<0||i>=s.tokens.length)return s;return clearSeries({...s,tokens:s.tokens.map((x,j)=>i===j?!x:x)});}
      if(k==='add'&&s.tokens.length<16)return clearSeries({...s,tokens:[...s.tokens,false]});
      if(k==='remove'&&s.tokens.length>1)return clearSeries({...s,tokens:s.tokens.slice(0,-1)});
      if(k==='trials'&&Number.isInteger(+v)&&+v>=0&&+v<=24)return clearSeries({...s,trials:+v,guess:Math.min(s.guess,+v)});
      if(k==='guess')return {...s,guess:G.clamp(+v,0,s.trials)};
      if(k==='run')return oneBatch(s);
      if(k==='progress'){
        let state=s;const count=Math.max(0,+v-s.progress);
        for(let i=0;i<count;i++)state=oneBatch(state);
        return {...state,progress:+v};
      }
      if(k==='pin')return {...s,pin:{n:s.trials,stars:s.tokens.filter(Boolean).length,m:s.tokens.length,batches:s.batches,successes:s.successes}};
      if(k==='clear')return clearSeries(s);
      return s;
    },
    move(s,k,xy){return k==='prediction'?{...s,guess:atCount(s,xy[0])}:s;},
    render(s,u){
      const m=s.tokens.length,stars=s.tokens.filter(Boolean).length,n=s.trials;
      const tiles='<div class="chance-tiles">'+s.tokens.map((star,i)=>u.button('token',b((i+1)+(star?' ★':' ●'),(i+1)+(star?' ★':' ●')),i,star)
        .replace('<button','<button aria-label="'+u.escape(u.t('翻轉第 '+(i+1)+' 粒','Flip token '+(i+1)))+'"')).join('')+'</div>';
      let picture=tiles+distribution(s,u)+say(u,'橙點是你預測每批抽中的平均次數。把它拖到數線上適合的位置。','The orange marker is your predicted average number of successes per batch. Drag it along the scale.');
      if(s.pin)picture+=say(u,'固定計劃：每批 '+s.pin.n+' 抽，'+s.pin.m+' 粒中有 '+s.pin.stars+' 粒星，已觀察 '+s.pin.batches+' 批。',
        'Pinned plan: '+s.pin.n+' draws per batch; '+s.pin.stars+' stars among '+s.pin.m+' tiles, with '+s.pin.batches+' batches observed.');
      let ctl=say(u,'每次抽後放回並重新攪勻。每批的星數只能是整數；很多批的平均星數也一定是整數嗎？',
        'Replace the tile and mix between draws. One batch can only have a whole number of stars. Must the average over many batches also be whole?')+
        row(u.button('add',b('加一粒圓形','Add a circle')),u.button('remove',b('取走末粒','Remove last token')),u.button('pin',b('固定此計劃','Pin this plan')))+
        u.range('trials',b('每批抽幾次','Draws per batch'),n,0,24)+u.range('guess',b('預測每批的平均星數','Predict mean stars per batch'),s.guess,0,n,.25)+
        row(u.button('run',b('做一批','Run one batch')),u.playback().replace(u.escape(u.t('播放重組','Play rearrangement')),u.escape(u.t('連續抽樣','Run repeated batches'))),u.button('clear',b('清除這輪觀察','Clear this series')))+
        say(u,'已完成 '+s.batches+' 批。','Completed batches: '+s.batches+'.')+
        row(show(u,'probability','每抽中星機會','Chance per draw'),show(u,'expected','預期次數 E','Expected count E'),show(u,'history','實際次數圖','Observed histogram'),show(u,'observed','多批實際平均 M','Observed mean M'));
      if(u.visible('probability'))ctl+=evidence('probability',u.math('P(★) = '+frac(stars,m)));
      if(u.visible('expected'))ctl+=evidence('expected',u.math('E = '+n+' × '+frac(stars,m)+' = '+frac(n*stars,m))+say(u,'這是每批的預期星數。','This is an expected count per batch.'));
      if(u.visible('history')||u.visible('observed')){
        if(!s.batches)ctl+=say(u,'先做一批以取得觀察。','Run a batch for an observation.');
        else{
          if(u.visible('history'))ctl+=evidence('last',say(u,'剛才一批實際抽中 '+s.last+' 次。每根柱的高度是出現該次數的批數。',
            'The last batch produced '+s.last+' successes. Each bar counts the batches with that many successes.'));
          if(u.visible('history')){
            const rows=Array.from({length:n+1},(_,i)=>'<tr><th scope="row">'+i+'</th><td>'+(s.histogram[i]||0)+'</td></tr>').join('');
            ctl+=show(u,'frequencyTable','查看每個星數的批數','Read exact batch counts');
            if(u.visible('frequencyTable'))ctl+='<div class="chance-frequency"><table><thead><tr><th>'+u.escape(u.t('每批星數','Stars per batch'))+'</th><th>'+u.escape(u.t('批數','Batches'))+'</th></tr></thead><tbody>'+rows+'</tbody></table></div>';
          }
          if(u.visible('observed'))ctl+=evidence('observed',u.math('M = '+frac(s.successes,s.batches))+
            say(u,'只統計這個計劃的 '+s.batches+' 批。改動抽樣計劃會開始新紀錄。','This uses the '+s.batches+' batches from the current plan. An edited plan starts a new record.'));
        }
      }
      return G.workspace(picture,ctl);
    }
  };
  const wheelColours=[C.teal,C.blue,C.purple,C.orange,C.ink,C.muted];
  function wheelSVG(s,u){
    const c=[164,126],r=91,point=(rad,angle)=>[c[0]+rad*Math.cos(angle),c[1]+rad*Math.sin(angle)];
    let body='';
    s.scores.forEach((score,i)=>{
      const a=-Math.PI/2+i*Math.PI/3,b=a+Math.PI/3,from=point(r,a),to=point(r,b),mid=point(r*.68,(a+b)/2);
      body+='<g data-lab-action="sector" data-value="'+i+'" role="button" tabindex="0" aria-label="'+u.escape(u.t('扇區 '+(i+1)+'，分數 '+score,'Sector '+(i+1)+', score '+score))+'"><path d="M '+c.join(' ')+' L '+from.join(' ')+' A '+r+' '+r+' 0 0 1 '+to.join(' ')+' Z" fill="'+wheelColours[i]+'" fill-opacity="'+(s.chosen.includes(i)?'.5':'.14')+'" stroke="'+C.ink+'" stroke-width="1.2"/>'+
        text(...mid,(score>0?'+':'')+fmt(score),C.ink,17)+'</g>';
    });
    const x=39+(s.scores[s.edit]+12)*9.4;
    body+=G.line(screen,[39,-257],[340,-257],C.ink,1.5);
    for(let n=-12;n<=20;n+=4){const x=39+(n+12)*9.4;body+=text(x,280,n,C.muted,13);}
    body+=G.mark(screen,[x,-257],'payoff',C.orange,u.t('移動分值','Move payoff'),6).replace('data-step="1"','data-step="9.4"');
    return u.svg(body,b('六個等機會扇區及分值調節線','Six equiprobable sectors and a payoff line'),386,302,'group');
  }
  function expected(s){return N.frac(s.scores.reduce((a,b)=>a+b,0),s.scores.length);}
  function editPay(s,k){
    const value=G.clamp(Math.round(k),-12,20),old=s.scores[s.edit];
    const scores=s.scores.map((v,i)=>(s.scope==='all'?v===old:i===s.edit)?value:v);
    return {...s,scores,chosen:[],spins:0,observedTotal:0,last:null};
  }
  const wheel={
    title:b('收益與公平收費','Payoffs and a fair entry charge'),fragment:'expected-payoff',
    initial:()=>({scores:[8,2,2,-2,-2,-2],chosen:[],edit:0,scope:'one',fee:'0',spins:0,observedTotal:0,last:null}),
    act(s,k,v){
      if(k==='sector'){const i=Number(v);return {...s,edit:i,chosen:s.chosen.includes(i)?s.chosen.filter(x=>x!==i):[...s.chosen,i]};}
      if(k==='edit')return {...s,edit:+v};
      if(k==='scope')return {...s,scope:v};
      if(k==='pay')return editPay(s,+v);
      if(k==='fee'){const q=N.parse(v);return q&&asNumber(q)>=0&&asNumber(q)<=20?{...s,fee:String(v),feeError:false}:{...s,feeError:true};}
      if(k==='spin'){const i=pick(Math.random,0,5);return {...s,spins:s.spins+1,observedTotal:s.observedTotal+s.scores[i],last:i};}
      if(k==='clear-group')return {...s,chosen:[]};
      return s;
    },
    move(s,k,xy){return k==='payoff'?editPay(s,(xy[0]-39)/9.4-12):s;},
    render(s,u){
      const chosen=s.chosen.map(i=>s.scores[i]),x=chosen[0],group=s.scores.filter(v=>v===x).length,ok=chosen.length>0&&chosen.length===group&&chosen.every(v=>v===x);
      const [n,d]=expected(s),fee=N.parse(s.fee),net=N.calc('−',[n,d],fee);
      let ctl=say(u,'六個扇區同樣大。點選同一分值的所有扇區，試從所佔份數預測平均得分。','All six sectors have equal area. Select every sector showing one payoff and use its share to predict the mean score.')+
        row(u.button('clear-group',b('清除所選','Clear selection')),show(u,'group','檢驗分組與貢獻','Check grouping and contribution'))+
        sel(u,'edit',b('編輯扇區','Edit sector'),s.edit,s.scores.map((v,i)=>[i,String(i+1)]))+
        sel(u,'scope',b('修改範圍','Apply change to'),s.scope,[['one',b('只改所選扇區','Selected sector only')],['all',b('此分值的全部扇區','All sectors with this payoff')]])+
        u.range('pay',b('所選分值','Selected payoff'),s.scores[s.edit],-12,20)+
        '<label>'+tLabel(u,b('每次固定入場費（分，可輸入分數）','Entry charge in points (fractions accepted)'))+'<input data-lab-control="fee" type="text" size="10" value="'+u.escape(s.fee)+'"></label>'+
        row(show(u,'gross','每次預期得分','Expected gross score'),show(u,'net','預期淨收益','Expected net gain'),u.button('spin',b('轉一次','Spin once')),show(u,'spins','觀看實際得分','Observed scores'));
      if(s.feeError)ctl+=say(u,'請輸入 0 至 20 之間的數或分數。','Enter an amount or fraction between 0 and 20.');
      if(u.visible('group'))ctl+=evidence('group',ok?u.math('P = '+frac(group,6)+'　 ·　'+frac(group,6)+' × ('+fmt(x)+') = '+frac(group*x,6)):
        say(u,'選出所有同一分值的扇區。先看每個扇區的標記。','Select every sector with one common payoff. Compare the labels on the wheel.'));
      if(u.visible('gross'))ctl+=evidence('gross',u.math('E = '+frac(n,d))+say(u,'每個等大的扇區各佔一份；相同的分值可能佔多份。','Each equal sector counts once. A repeated payoff can occupy several sectors.'));
      if(u.visible('net'))ctl+=evidence('net',u.math(frac(n,d)+' − '+frac(...fee)+' = '+frac(...net))+say(u,net[0]===0n?'預期淨收益為零，個別得分仍視乎轉到哪個扇區。':'調整固定收費，試使期望淨收益為零。',
        net[0]===0n?'Zero expected net gain is fair in expectation. Individual scores still depend on the sector.':'Adjust the fixed charge to seek zero expected net gain.'));
      if(u.visible('spins'))ctl+=evidence('spins',s.spins?say(u,'最近轉到第 '+(s.last+1)+' 區，得 '+s.scores[s.last]+' 分。'+s.spins+' 次的實際平均得分為 '+fmt(s.observedTotal/s.spins)+'。',
        'Last: sector '+(s.last+1)+', score '+s.scores[s.last]+'. The observed mean gross score over '+s.spins+' spins is '+fmt(s.observedTotal/s.spins)+'.'):say(u,'未有轉動紀錄。','No spins recorded.'));
      return G.workspace(wheelSVG(s,u),ctl);
    }
  };
  const tLabel=(u,label)=>u.escape(u.t(...label));
  function practice(rng,level,variant=pick(rng,0,1)){
    const draw=(a,b)=>pick(rng,a,b),q={};let check;
    if(level===0){
      const n=draw(3,20),den=draw(4,12),num=draw(1,den-1);
      if(!variant){
        const possible=(n*num)%den===0;
        q.prompt=b('每次標記的機會是 '+num+' ÷ '+den+'。一批有 '+n+' 次。求每批預期標記數，以及一批實際數目能否恰好等於這個預期值（Y/N）。',
          'Each independent run has mark probability '+num+' ÷ '+den+'. A batch has '+n+' runs. Give the expected count per batch and whether a single observed count can equal that value exactly (Y/N).');
        q.fields=[b('預期次數','Expected count'),b('可以恰等於它？','Can it equal this exactly?')];
        check=v=>eq(v[0],n*num,den)&&String(v[1]).trim().toUpperCase()===(possible?'Y':'N');
        q.solution=b('預期為 '+n+' × '+num+' ÷ '+den+'。一批的實際次數只取整數。','The expectation is '+n+' × '+num+' ÷ '+den+'. A realised count can take only integer values.');
      }else{
        const d=draw(2,7),s=draw(1,d-1),batches=d*draw(2,6);
        q.prompt=b('每次有放回抽樣，'+d+' 粒中有 '+s+' 粒星。某班計劃抽 '+batches+' 次並記錄星數。求預期星數。代表實際次數的是期望（E）或紀錄（R）？',
          'A draw with replacement uses '+d+' tokens including '+s+' stars. A class plans '+batches+' draws and records its successes. Give the expected count and specify which describes the actual count: the expectation (E) or their record (R).');
        q.fields=[b('預期次數','Expected count'),['E / R','E / R']];check=v=>eq(v[0],s*batches,d)&&String(v[1]).trim().toUpperCase()==='R';
        q.solution=b('把 '+batches+' 乘每抽的星形概率。實際抽中次數應從紀錄讀取。','Multiply '+batches+' by the star probability. The observed count comes from the record.');
      }
      q.hint=b('固定概率乘以抽樣次數。分辨「平均預期」和「實際數目」。','Multiply the per-trial probability by the number of trials. Distinguish expectation from observation.');
    }else if(level===1){
      const w=draw(1,5),z=draw(1,5),t=draw(1,4),a=variant?-draw(1,6):0,bv=draw(1,9),c=bv+draw(2,7),n=draw(3,15),den=w+z+t,sum=w*a+z*bv+t*c;
      q.prompt=b('等大轉盤上，'+w+' 區得 '+a+' 分，'+z+' 區得 '+bv+' 分，'+t+' 區得 '+c+' 分。求每次預期得分及 '+n+' 次預期總分。',
        'On an equal-sector wheel, '+w+' sectors pay '+a+' points, '+z+' sectors pay '+bv+', and '+t+' sectors pay '+c+'. Find the expected score per spin and expected total over '+n+' spins.');
      q.fields=[b('每次','Per spin'),b('總分','Total score')];check=v=>eq(v[0],sum,den)&&eq(v[1],n*sum,den);
      q.hint=b('兩個扇區若得同一分數，計平均時應給幾份權？','How often should a score on two equal sectors enter the mean?');
      q.solution=b('所有扇區分值總和為 '+sum+'，除以 '+den+' 得每次期望。再乘 '+n+' 得預期總分。','Divide the sector payoff sum '+sum+' by '+den+' for the per-spin mean. Multiply by '+n+' for the expected total.');
    }else{
      const win=draw(1,3),lose=draw(2,4),known=draw(1,4),loss=draw(3,9),fee=variant?draw(1,4):0,n=win+lose+1,num=n*fee+lose*loss-known;
      q.prompt=b('轉盤有 '+win+' 個扇區各得 x 分，一個得 '+known+' 分，'+lose+' 個各失 '+loss+' 分。每次固定收 '+fee+' 分。求使預期淨收益為零的 x，並求未扣收費的期望得分。',
        'An equal-sector wheel pays x on '+win+' sectors, awards '+known+' on one and loses '+loss+' on '+lose+' sectors. Each play costs '+fee+' points. Find x for zero expected net gain and the expected gross score before the charge.');
      q.fields=[['x','x'],b('未扣費期望','Expected gross')];check=v=>eq(v[0],num,win)&&eq(v[1],fee);
      q.hint=b('公平時每次的預期總收益應等於哪個固定數？','For a fair game, which fixed cost must the expected gross equal?');
      q.solution=b('分值總和必須是 '+n+' × '+fee+'。把 '+win+'x + '+known+' − '+lose+' × '+loss+' 設成該數，得 x = '+num+' ÷ '+win+'。','Set the sum '+win+'x + '+known+' − '+lose+' × '+loss+' equal to '+n+' × '+fee+'. Thus x = '+num+' ÷ '+win+'.');
    }
    return {...q,grade:v=>Array.isArray(v)&&v.length===q.fields.length&&check(v)};
  }
  const count=[0,0,0];root.S3Probability||={};root.S3Probability[5]={modules:[batch,wheel],generate:practice,practice:(rng,l)=>practice(rng,l,count[l]++%2)};
  if(typeof module!=='undefined'&&module.exports)module.exports={batch,wheel,expected,oneBatch,practice};
})(globalThis);
