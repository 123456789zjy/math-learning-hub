(function(root){
  'use strict';
  const chapter=root.S1Labs?.[8] || require('../../../../assets/s1-chapter-08.js');
  const section=chapter.sections[0];
  const {sum,sectors,reallocate}=chapter.model;
  const M=root.MathRenderer || require('../../../../assets/shared/math-renderer.js');
  const codes=['A','B','C','D','E'];
  const clubs=[['樂隊','Band'],['籃球','Basketball'],['繪畫','Art'],['棋藝','Chess'],['園藝','Garden']];
  const colours=['#087c75','#3468ae','#a45214','#7652a2'];
  const month=i=>[(i+1)+' 月',['Jan','Feb','Mar','Apr','May','Jun'][i]];
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,Math.round(x)));
  const changeAt=(data,i,value)=>data.map((v,j)=>j===i?value:v);
  const short=n=>Number(n.toFixed(2));
  const result=html=>'<div data-lab-result class="chart81-result">'+html+'</div>';
  const buttons=html=>'<div class="controls">'+html+'</div>';
  const table=(head,rows)=>'<table class="upper-table"><thead><tr>'+head.map(t=>'<th scope="col">'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const stage=(name,prompt,figure,tools,below='')=>'<div class="chart81" data-classroom-activity="'+name+'"><div class="chart81-stage">'+figure+below+'</div><div class="chart81-tools"><p class="chart81-question">'+prompt+'</p>'+tools+'</div></div>';
  const label=(x,y,text,attr='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+attr+'>'+text+'</text>';
  const line=(x1,y1,x2,y2,attr='')=>'<line x1="'+x1+'" x2="'+x2+'" y1="'+y1+'" y2="'+y2+'" '+attr+'/>';
  function handle(name,x,y,step,value,body,radius=38){
    return '<g data-lab-point="'+name+'" tabindex="0" role="button" aria-label="'+value+'" data-step="'+step+'" data-x="'+x+'" data-y="'+y+'">'+
      body+'<circle class="chart81-hit" cx="'+x+'" cy="'+y+'" r="'+radius+'" fill="transparent"/></g>';
  }
  const sortedSpan=s=>[Math.min(s.a,s.b),Math.max(s.a,s.b)];
  const Y=n=>241-5*n;
  const X=(i,bar)=>bar?101+109*i:85+97*i;

  // The editable observations and the forecast have disjoint indices.
  function plot(u,s,bar,exercise=false){
    const {data}=s, future=!bar&&!exercise&&u.visible('forecast');
    const [a,b]=sortedSpan(s);
    const hue=bar?colours[0]:colours[1];
    let svg='', ink='';
    if(!bar&&!exercise){
      svg+='<rect x="'+(X(a)-23)+'" y="37" width="'+(46+(b-a)*97)+'" height="210" rx="9" fill="#e7f0fa"/>';
    }
    for(let n=0;n<=40;n++){
      svg+=line(48,Y(n),n%5===0?589:57,Y(n),'stroke="'+(n%10===0?'#bdccdd':'#e2e9f0')+'"');
      if(n%10===0)svg+=label(24,Y(n)+7,n,'class="math-label"');
    }
    svg+='<path d="M48 41V241H589" fill="none" stroke="#647991" stroke-width="2"/>';
    if(!bar){
      svg+='<polyline points="'+data.map((v,i)=>X(i)+','+Y(v)).join(' ')+'" stroke="'+hue+'" fill="none" stroke-linejoin="round" stroke-width="4"/>';
      if(future)svg+=line(X(4),Y(data[4]),X(5),Y(s.future),'stroke="#975622" stroke-width="3" stroke-dasharray="8 6"');
    }
    [...data,...(future?[s.future]:[])].forEach((v,i)=>{
      const x=X(i,bar),y=Y(v),guess=i===5;
      const name=bar?codes[i]:u.text(month(i)),selected=!exercise&&s.idx===i;
      if(bar)svg+='<rect data-column="'+i+'" x="'+(x-32)+'" y="'+y+'" width="64" height="'+(241-y)+'" fill="'+(selected?'#51b6a8':'#a6dcd3')+'" stroke="'+hue+'" stroke-width="2"/>';
      if(!exercise&&u.visible('trace')&&selected){
        svg+=line(48,y,x,y,'stroke="#253952" stroke-dasharray="5 4" stroke-width="2"')+label(x,y-15,v,'class="math-label chart81-value"');
      }
      const axis=bar?name:u.text(month(i));
      svg+=label(x,274,axis.includes('/')?String(i+1):axis,'class="chart81-axis"');
      if(guess)svg+=label(x,302,'?','class="chart81-forecast"');
      const dot='<circle cx="'+x+'" cy="'+y+'" r="'+(exercise?5:10)+'" fill="'+(exercise?hue:'white')+'" stroke="'+(guess?'#975622':hue)+'" stroke-width="4"/>';
      if(!exercise&&bar&&s.from!==null&&(s.from===i||v<40)){
        const proposed=v+(s.from===i?-1:1);
        ink+=line(x-34,Y(proposed),x+34,Y(proposed),'stroke="#975622" stroke-width="3" stroke-dasharray="6 3"');
      }
      if(exercise)ink+=bar?'':dot;
      else ink+=handle(guess?'future':(bar?'bar':'line')+i,x,y,5,name+' '+v,dot);
    });
    if(!bar&&!exercise){
      svg+=line(X(0),318,X(4),318,'stroke="#d8e3ef" stroke-width="8" stroke-linecap="round"')+
        line(X(a),318,X(b),318,'stroke="#3468ae" stroke-width="8"');
      for(const k of ['a','b']){
        const pos=X(s[k])+(k==='a'?-19:19);
        ink+=handle(k,pos,318,97,u.t('時段端點','Interval endpoint')+' '+u.text(month(s[k])),
          '<rect x="'+(pos-15)+'" y="301" width="30" height="34" rx="9" fill="#244c85"/>'+
          line(pos,309,pos,327,'stroke="white" stroke-width="3"'),21);
      }
    }
    if(!bar&&u.text(month(0)).includes('/'))svg+=label(503,24,'月份 / Month','class="chart81-axis"');
    return u.svg(svg+ink,bar?['柱形圖','Bar chart']:['折線圖','Broken-line graph'],612,bar||exercise?290:346,exercise?'img':'group');
  }

  function ballot(s,from,to){
    let issue='';
    if(s.data[from]===0)issue='empty';
    else if(from===to)issue='same';
    else if(s.data[to]>=40)issue='full';
    if(issue)return {...s,issue,from:null};
    return {...s,issue:'',from:null,idx:to,data:s.data.map((n,i)=>n+(i===from?-1:i===to?1:0))};
  }
  function series(bar){
    const initial=()=>({data:[12,31,24,36,18],idx:bar?1:2,a:1,b:3,from:null,issue:'',future:24});
    return {
      title:bar?['柱形圖','Bar chart']:['折線圖','Broken-line graph'],initial,reset:initial,
      fragment:bar?'votes':'months',resultKeys:['summary','trace','total'],
      presentationActions:['idx'],recordChange:(s,t)=>s.data!==t.data||s.a!==t.a||s.b!==t.b||s.future!==t.future,
      restore:s=>({...s,from:null,issue:''}),
      cancelSelection:s=>s.from!==null?{...s,from:null,issue:''}:s,
      handleInvalidDrop:true,
      canDrop:(s,f,t)=>s.data[+f]>0&&s.data[+t]<40,
      dragPreview:key=>codes[+key]+' −1',
      act(s,key,v){
        if(key==='drop')return ballot(s,...v.split('|').map(Number));
        if(key==='vote'){
          if(s.from===null&&s.data[+v]>0)return {...s,from:+v,issue:''};
          return ballot(s,s.from??+v,+v);
        }
        if(key==='value')return {...s,data:changeAt(s.data,s.idx,clamp(v,0,40)),from:null,issue:''};
        if(key==='future')return {...s,future:clamp(v,0,40)};
        if(['idx','a','b'].includes(key))return {...s,[key]:clamp(v,0,4),from:null,issue:''};
        return s;
      },
      dropAt:(key,[x,y])=>x>=0&&x<=612&&y>=0&&y<=(bar?290:346),
      move(s,key,[x,y]){
        if(key==='a'||key==='b')return {...s,[key]:clamp((x-X(0)+(key==='a'?19:-19))/97,0,4)};
        if(key==='future')return {...s,future:clamp((241-y)/5,0,40)};
        const i=Number(key.slice(bar?3:4));
        return {...s,data:changeAt(s.data,i,clamp((241-y)/5,0,40)),idx:i,from:null,issue:''};
      },
      render(s,u){
        const unit=bar?u.t('票數','Votes'):u.t('人次','Visits');
        const [lo,hi]=bar?[0,4]:sortedSpan(s);
        const rows=s.data.map((v,i)=>[bar?codes[i]+' · '+u.text(clubs[i]):u.text(month(i)),v]);
        const options=rows.map(([name],i)=>[i,name]);
        const title=bar?u.t('午間活動選舉 · 每人一票','Lunch clubs · One vote each'):u.t('活動室每月人次','Monthly visits to the activity room');
        let figure='<div class="chart81-heading"><strong>'+title+'</strong><span>'+unit+'</span></div>'+plot(u,s,bar);
        let tools=buttons(u.select('idx',bar?['活動','Club']:['月份','Month'],s.idx,options))+
          u.range('value',bar?['增減票數','Add or remove votes']:['更正人次','Correct a count'],s.data[s.idx],0,40);
        if(bar){
          const issue={
            empty:['沒有票可轉出。','No votes to move.'],full:['該組已達上限 40 票。','That group already has 40 votes.'],
            same:['請改投另一組。','Choose a different group.']
          };
          figure+='<div class="chart81-votes">'+codes.map((code,i)=>u.button('vote',code+' · '+s.data[i],i,s.from===i)
            .replace('<button','<button data-object="'+i+'" data-receiver="'+i+'" aria-label="'+u.text(clubs[i])+' '+code+' '+s.data[i]+'"')).join('')+'</div>'+
            '<div class="chart81-note" role="status" data-lab-invalid-drop>'+ (s.issue?u.text(issue[s.issue]):s.from!==null?
            u.t('從 '+codes[s.from]+' 改投一票，請選另一組。','Move one vote from '+codes[s.from]+'. Pick a destination.'):
            u.t('拖動柱頂增減票數。把票卡拖給另一組，或點兩張票卡改投一票。','Drag a bar top to edit. Drag between vote cards or tap two cards to transfer one vote.'))+'</div>';
        }else{
          tools+='<div class="chart81-period">'+u.select('a',['端點一','Endpoint 1'],s.a,options)+u.select('b',['端點二','Endpoint 2'],s.b,options)+'</div>';
          if(!u.visible('summary')&&!u.visible('total'))figure+='<div class="chart81-note">'+u.t('拖動點改記錄，拖動把手選月份。','Drag points to edit, handles to select months.')+'</div>';
        }
        tools+=buttons(u.reveal('trace',['讀刻度','Read scale'],['收起輔線','Hide guide'])+
          u.reveal('summary',bar?['數據摘要','Summary']:['區間趨勢','Trend'],['隱藏摘要','Hide summary'])+
          (bar?'':u.reveal('total',['區間合計','Interval total'],['隱藏合計','Hide total'])+u.reveal('forecast',['預測六月','Forecast June'],['收起預測','Hide forecast']))+
          u.reveal('table',['資料表','Data'],['收起資料表','Hide data']));
        const values=s.data.slice(lo,hi+1);
        if(!bar&&u.visible('forecast')){
          figure+='<strong class="chart81-prediction">'+u.t('┄ ○ 六月預測','┄ ○ June forecast')+'</strong>';
          tools+=u.range('future',['六月預測，未有記錄','June forecast, not observed'],s.future,0,40);
        }
        if(!bar&&u.visible('total'))figure+=result('<div class="chart81-sum">'+u.t('區間人次','Visits in interval')+u.math(values.join(' + ')+' = '+sum(values))+'</div>');
        if(u.visible('summary')){
          const extreme=(v,title)=>title+' · '+rows.filter((row,i)=>i>=lo&&i<=hi&&row[1]===v).map(r=>r[0]).join('、')+' ('+v+')';
          let text=extreme(Math.max(...values),u.t('最高','Maximum'))+'<br>'+extreme(Math.min(...values),u.t('最低','Minimum'));
          if(bar)text=sum(values)?text+'<br>'+u.t('總票數','Total')+' · '+sum(values):u.t('總票數 0，尚無人投票。','Total 0. No votes have been cast.');
          else text+='<br>'+(lo===hi?u.t('一個月無法判斷趨勢。','One month cannot show a trend.'):
            values.slice(1).map((v,k)=>u.text(month(k+lo))+' '+(v===values[k]?'→ '+u.t('持平','flat'):v>values[k]?'↗ '+u.t('升','up'):'↘ '+u.t('跌','down'))+' '+u.text(month(k+lo+1))).join(' · '));
          figure+=result(text);
        }
        if(u.visible('table'))tools+=table([bar?u.t('活動','Club'):u.t('月份','Month'),unit],rows);
        const question=bar?u.t('B 多一票，D 一定少一票嗎？','If B gains one vote, must D lose one?'):
          u.visible('forecast')?u.t('六月的走勢已經確定嗎？試畫另一種可能。','Is the June trend certain? Try another forecast.'):
          u.t('哪三個連續月份合計人次最多？','Which three consecutive months have the most visits altogether?');
        return stage(bar?'votes':'months',question,figure,tools);
      }
    };
  }
  const polar=(angle,r)=>[201+r*Math.sin(angle*Math.PI/180),158-r*Math.cos(angle*Math.PI/180)];
  const point=(angle,r)=>polar(angle,r).join(' ');
  const arc=(start,end,r)=>'M'+point(start,r)+' A'+r+' '+r+' 0 '+(end-start>180?1:0)+' 1 '+point(end,r);
  function wheel(u,data,focus,lock=false,interactive=true,selected=0){
    const wedges=sectors(data),total=sum(data);
    let body='<circle cx="201" cy="158" r="112" fill="#eff3f7" stroke="#bfcfdc"/>',labels='',knobs='';
    wedges.forEach(({start,end,angle},i)=>{
      const tone=colours[i],code=codes[i];
      const style=' fill="'+tone+'" stroke="'+(focus===i?'#1b2f49':'white')+'" stroke-width="'+(focus===i?4:2)+'"'+
        (focus===i?' data-pie-focus="'+code+'"':'')+(interactive?' data-lab-action="sector" data-value="'+i+'" role="button" tabindex="0" aria-label="'+code+'" style="cursor:pointer"':'');
      if(angle===360)body+='<circle cx="201" cy="158" r="112"'+style+'/>';
      else if(angle>0)body+='<path d="M201 158 L'+arc(start,end,112).slice(1)+' Z"'+style+'/>';
      if(angle>=14)labels+=label(...polar((start+end)/2,angle<19?93:77).map((v,j)=>v+7*j),code,'class="chart81-white"');
      if(angle>0&&i===focus){
        if(angle<360)labels+='<path d="'+arc(start,end,34)+'" stroke="white" stroke-width="3" fill="none"/>';
        else labels+='<circle cx="201" cy="158" r="34" fill="none" stroke="white" stroke-width="3"/>';
      }
      if(lock&&total&&i<3){
        const [x,y]=polar(end,130);
        const h=handle('division'+i,x,y,6,code+' / '+codes[i+1],
          '<circle cx="'+x+'" cy="'+y+'" r="12" fill="'+(selected===i?tone:'white')+'" stroke="'+tone+'" stroke-width="4"/>',23);
        knobs=selected===i?knobs+h:h+knobs;
      }
    });
    if(total)body+='<path d="M201 158 V46" stroke="white" stroke-width="2"/>'+labels+
      '<circle cx="201" cy="158" r="5" fill="#192b44" stroke="white" stroke-width="2"/>';
    else body+=label(201,163,u.t('尚無資料','No data'));
    return u.svg(body+knobs,['圓形圖','Pie chart'],402,316,interactive?'group':'img');
  }
  function inverseFacts(percent,base){
    const parts=percent?[4,6,3,7]:[3,4,2,3];
    const data=parts.map(n=>n*base/parts[0]);
    return {data,total:sum(data),shares:parts.map(n=>(percent?100:360)*n/sum(parts)),whole:percent?100:360,unit:percent?'%':'°'};
  }
  function reverse(s,u){
    const {percent,known,base,target}=s;
    const {data,total,shares,unit,whole}=inverseFacts(percent,base);
    const select=buttons(u.button('scene',['圓心角','Angles'],'angles',!percent)+u.button('scene',['百分率','Percentages'],'percent',percent));
    let tools=select+buttons(u.button('known',known?['遮蓋人數','Cover count']:['顯示已知人數','Show given count'],undefined,known));
    if(known)tools+=u.range('base',['A 的人數','Count for A'],base,percent?4:3,percent?40:30,percent?4:3);
    tools+=buttons(u.reveal('rest',['補足餘項','Remainder'],['收起餘項','Hide remainder'])+
      u.reveal('whole',['推算總數','Find total'],['收起總數','Hide total'])+
      u.reveal('target',['所選組人數','Group size'],['收起人數','Hide group size'])+
      u.button('inverse',['返回調查','Back to survey']));
    if(u.visible('rest'))tools+=result(u.math('D · '+whole+unit+' − ('+shares.slice(0,3).join(unit+' + ')+unit+') = '+shares[3]+unit));
    const solve=u.visible('whole')||u.visible('target');
    if(!known&&solve){
      const example=percent?40:36;
      tools+=result(u.t('還欠一組人數。全體可以有 '+example+' 人，也可以有 '+example*2+' 人，圖形一樣。','A count is missing. Both '+example+' and '+example*2+' members fit this chart.'));
    }
    if(known&&u.visible('whole'))tools+=result(u.t('總人數','Total')+u.math(base+' ÷ '+M.fraction(shares[0],whole)+' = '+total));
    if(known&&u.visible('target'))tools+=result(u.t(codes[target]+' 組人數','Group '+codes[target])+u.math(total+' × '+M.fraction(shares[target],whole)+' = '+data[target]));
    const row=buttons(codes.slice(0,4).map((code,i)=>u.button('sector',code+' · '+(i===3?'?':shares[i]+unit),i,target===i)).join(''));
    return stage('reverse',u.t('能從 A 推算 '+codes[target]+' 組有多少人嗎？','Can A tell us how many are in '+codes[target]+'?'),
      '<strong>'+u.t('社團報名 · 點選所求的組別','Club sign-ups · Pick a group')+'</strong>'+wheel(u,data,target)+row,tools);
  }

  const pieInitial=()=>({data:[9,16,25,10],idx:1,divider:1,locked:false,inverse:false,percent:false,known:true,base:12,target:1});
  const pie={
    title:['圓形圖','Pie chart'],initial:pieInitial,reset:pieInitial,fragment:'shares',
    resetPresentationOn:['scene','inverse'],resultKeys:['focus','rule','shares','rest','target','whole'],
    presentationActions:['idx','sector','known'],
    act(s,key,v){
      if(key==='inverse')return {...s,inverse:!s.inverse};
      if(s.inverse){
        if(key==='scene')return {...s,percent:v==='percent',base:v==='percent'?16:12,target:v==='percent'?3:1,known:true};
        if(key==='base'&&s.known){
          const d=s.percent?4:3;
          return {...s,base:d*clamp(v/d,1,10)};
        }
        if(key==='known')return {...s,known:!s.known};
        if(key==='sector')return {...s,target:clamp(v,0,3)};
        return s;
      }
      if(key==='lock')return {...s,locked:!s.locked,divider:Math.min(s.idx,2)};
      if(key==='idx'||key==='sector')return {...s,idx:clamp(v,0,3),divider:Math.min(2,clamp(v,0,3))};
      if(key==='value'&&!s.locked)return {...s,data:changeAt(s.data,s.idx,clamp(v,0,Math.max(60,s.data[s.idx])))};
      if(key==='boundary'&&s.locked)return {...s,data:reallocate(s.data,s.divider,Number(v))};
      return s;
    },
    dropAt:(_, [x,y])=>Math.hypot(x-201,y-158)>15&&x>=0&&x<=402&&y>=0&&y<=316,
    move(s,key,[x,y]){
      if(!s.locked||s.inverse||!/^division[012]$/.test(key)||Math.hypot(x-201,y-158)<15)return s;
      const i=Number(key.slice(8)),total=sum(s.data);
      if(!total)return s;
      const cur=sum(s.data.slice(0,i+1));
      let next=((Math.atan2(x-201,158-y)*180/Math.PI+360)%360)*total/360;
      if(next-cur>total/2)next-=total;
      if(cur-next>total/2)next+=total;
      return {...s,idx:i,divider:i,data:reallocate(s.data,i,next)};
    },
    render(s,u){
      if(s.inverse)return reverse(s,u);
      const {data,idx,divider,locked}=s,total=sum(data),v=data[idx];
      const head=u.t('午間首選調查 · 每人選一項','Lunch survey · One choice each');
      const focus=u.visible('focus')?idx:-1,share=u.visible('shares'),rule=u.visible('rule');
      const figure='<strong>'+head+'</strong>'+wheel(u,data,focus,locked,true,divider);
      const choices=codes.slice(0,4).map((c,i)=>[i,c+' · '+u.text(clubs[i])]);
      let tools=buttons(u.button('lock',locked?['解除固定','Unlock total']:['固定總頻數','Lock total'],undefined,locked)+
        u.button('inverse',['反推人數','Find missing counts']));
      if(!locked)tools+=u.select('idx',['所選項目','Category'],idx,choices)+u.range('value',['頻數','Count'],v,0,Math.max(60,v));
      else tools+=u.select('idx',['相鄰分界','Boundary'],divider,[[0,'A / B'],[1,'B / C'],[2,'C / D']])+
        u.range('boundary',['至分界的累計人數','Cumulative count'],sum(data.slice(0,divider+1)),sum(data.slice(0,divider)),sum(data.slice(0,divider+2)));
      tools+=buttons(u.reveal('focus',['標記','Mark'],['取消標記','Unmark'])+
        u.reveal('shares',['量度','Measure'],['隱藏量度','Hide measures'])+u.reveal('rule',['換算','Convert'],['隱藏換算','Hide rule']));
      if(!total)tools+=result(u.t('總數是 0，沒有可計算的佔比或圓心角。','The total is zero. Shares and angles are undefined.'));
      else{
        if(share)tools+=result('<div data-pie-reading>'+u.math(codes[idx]+' · '+short(100*v/total)+'% · '+short(360*v/total)+'°')+'</div>'+
          ((36000*v%total||10000*v%total)?'<small>'+u.t('有需要時取兩位小數','Rounded to two decimal places where needed')+'</small>':''));
        if(rule){
          const equation=(m,suffix)=>u.math(M.fraction(v,total)+' × '+m+suffix+(m*100*v%total?' ≈ ':' = ')+short(m*v/total)+suffix);
          tools+=result('<div data-pie-rule>'+equation(360,'°')+equation(100,'%')+'</div>');
        }
      }
      const detail=table([u.t('首選','Choice'),u.t('人數','Count')],choices.map(([i,name])=>[
        '<button type="button" class="chart81-key" style="--group:'+colours[i]+'" data-lab-action="sector" data-value="'+i+'" aria-pressed="'+(i===idx)+'">'+name+'</button>',data[i]]));
      return stage('survey',locked?u.t('C 改選 B，A 的扇形會變嗎？','If C voters switch to B, does A change?'):
        u.t('只增加 B 的人數，A 的扇形會變嗎？','If only B gains people, does A change?'),figure,tools,detail);
    }
  };
  section.modules=[series(true),pie,series(false)];
  const api={section,plot,wheel,month,inverseFacts};
  root.S1Charts81=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
