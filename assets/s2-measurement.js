(function(root){
  const G=root.S1Planar,C=G.colors;
  const fmt=n=>G.number(G.round(n,5));
  const round=(x,dp=2)=>Number(x.toFixed(dp));
  const cap=(x,lo,hi,d=0)=>G.clamp(round(Number(x),d),lo,hi);
  const toggle=(u,k,zh,en)=>u.reveal(k,['顯示'+zh,'Show '+en],['收起'+zh,'Hide '+en]);
  const result=(u,s)=>'<div data-lab-result>'+u.math(s)+'</div>';
  const tip=(u,zh,en)=>'<p>'+u.t(zh,en)+'</p>';
  const percent=n=>fmt(n*100)+'%';
  const instrumentView=G.frame(64,150,64);
  function scaleDrawing(start,end,step,time,interactive,u,show=false) {
    const v=instrumentView,last=8,unit=time?'s':'cm';
    let body=G.line(v,[0,0],[last,0])+G.line(v,[start,.7],[end,.7],C.teal,8);
    for(let i=0;i<=last/step;i++){
      const x=round(i*step),major=Math.abs(x/2-Math.round(x/2))<1e-7;
      body+=G.line(v,[x,0],[x,major?.35:.17],C.ink,major?2:1);
      if(major)body+=G.label(v,[x,-.42],fmt(x),C.ink,18);
    }
    body+=G.label(v,[8.25,-.42],unit,C.muted,16);
    for(const [k,x] of [['A',start],['B',end]]){
      body+=G.line(v,[x,.7],[x,0],C.orange,1.5,'3 3')+G.label(v,[x,Math.abs(end-start)<.8 && k==='B'?1.95:1.42],k+(show?' = '+fmt(x):''),C.ink,19);
      if(interactive)body+=G.mark(v,[x,.7],k,C.orange,u.t('移動 '+k,'Move '+k)).replace('data-step="64"','data-step="'+64*step+'"');
    }
    return u.svg(body,[time?'計時刻度':'刻度尺',time?'Time scale':'Graduated ruler'],640,225,'group');
  }
  const scale={
    title:['讀取刻度差','Read a difference on a scale'],
    initial:()=>({A:2.4,B:5.8,step:.2,time:false}),
    act(s,k,v){
      if(k==='unit')return {...s,time:!s.time};
      if(k==='step')return {...s,step:Number(v)};
      if(k==='A'||k==='B'){
        const x=round(Math.round(Number(v)/s.step)*s.step);
        return {...s,[k]:G.clamp(x,k==='A'?0:s.A,k==='A'?s.B:8)};
      }
    },
    move(s,k,p){return this.act(s,k,instrumentView.world(p)[0]);},
    render(s,u){
      const unit=s.time?'s':'cm';
      return G.workspace(scaleDrawing(s.A,s.B,s.step,s.time,true,u,u.visible('read')),
        tip(u,'先數相隔的格數，再比較 A 和 B 的讀數。','Count the intervals between numbered ticks, then compare the readings at A and B.')+
        u.button('unit',s.time?['使用刻度尺','Use ruler']:['使用計時刻度','Use time scale'])+
        u.select('step',['每兩個數字之間的格數','Intervals per labelled span'],s.step,[[.1,20],[.2,10],[.5,4],[1,2]])+
        u.range('A',['起點 A','Start A'],s.A,0,s.B,.1)+u.range('B',['終點 B','End B'],s.B,s.A,8,.1)+
        G.actions(toggle(u,'step','每格量值','division size')+toggle(u,'read','端點讀數','endpoint readings')+toggle(u,'delta','量度差','measured difference'))+
        (u.visible('step')?result(u,'2 ÷ '+fmt(2/s.step)+' = '+fmt(s.step)+' '+unit):'')+
        (u.visible('delta')?result(u,fmt(s.B)+' − '+fmt(s.A)+' = '+fmt(s.B-s.A)+' '+unit):''));
    }
  };
  // Physical length and rounding unit are scaled to hundredths of a centimetre.
  const measure=(actual,step)=>Math.floor((2*actual+step)/(2*step))*step;
  const bounds={
    title:['一個讀數代表哪些真值？','Which lengths share a reading?'],
    initial:()=>({value:8.36,step:.2}),
    act(s,k,v){if(k==='value')return {...s,value:cap(v,7,10,2)};if(k==='step')return {...s,step:Number(v)};},
    move(s,k,[px]){return this.act(s,'value',7+(px-64)/170);},
    render(s,u){
      const x=Math.round(s.value*100),step=Math.round(s.step*100),m=measure(x,step),v=G.frame(64-7*170,135,170);
      const a=(m-step/2)/100,b=(m+step/2)/100;
      let body=G.line(v,[7,0],[10,0]);
      for(let j=7;j<=10;j+=.5)body+=G.line(v,[j,-.05],[j,.05])+G.label(v,[j,-.21],fmt(j),C.ink,18);
      if(u.visible('interval')){
        body+=G.line(v,[Math.max(7,a),.19],[Math.min(10,b),.19],C.teal,4);
        if(a>=7)body+=G.point(v,[a,.19],C.teal,5);
        const [ex,ey]=v.point([b,.19]);if(b<=10)body+='<circle cx="'+ex+'" cy="'+ey+'" r="5" stroke="'+C.teal+'" stroke-width="2" fill="white"/>';
      }
      body+=G.mark(v,[s.value,0],'value',C.orange,u.t('移動實際長度','Move true length')).replace('data-step="170"','data-step="1.7"')+
        G.label(v,[8.5,.52],u.t('量度值','Reading')+' = '+fmt(m/100)+' cm',C.teal,23);
      return G.workspace(u.svg(body,this.title,640,218,'group'),tip(u,'移動真值，看看讀數在哪裏跳動。正數剛好居中時向上捨入。','Move the actual length and watch when the reading changes. Positive halfway cases round up.')+
        u.select('step',['捨入至最接近','Round to nearest'],s.step,[.1,.2,.5,1].map(x=>[x,fmt(x)+' cm']))+
        u.range('value',['實際長度（cm）','Actual length (cm)'],s.value,7,10,.01)+
        G.actions(toggle(u,'error','實際絕對誤差','actual absolute error')+toggle(u,'interval','界限','bounds'))+
        (u.visible('error')?result(u,'|'+fmt(m/100)+' − '+fmt(s.value)+'| = '+fmt(Math.abs(x-m)/100)+' cm'):'')+
        (u.visible('interval')?result(u,fmt(a)+' ≤ L &lt; '+fmt(b)+' cm')+tip(u,'最大絕對誤差為 '+fmt(s.step/2)+' cm。','The maximum absolute error is '+fmt(s.step/2)+' cm.'):''));
    }
  };
  const accuracy={
    title:['比較量度的準確度','Compare accuracy'],
    initial:()=>({unknown:false,a:10,b:100,error:1,step:.5,reading:60}),
    act(s,k,v){
      if(k==='mode')return {...s,unknown:!s.unknown};
      if(['a','b'].includes(k))return {...s,[k]:cap(v,5,120)};
      if(k==='error')return {...s,error:cap(v,0,4,1)};
      if(k==='step')return {...s,step:Number(v)};
      if(k==='reading')return {...s,reading:cap(v,1,100)};
    },
    render(s,u){
      const {a,b,error,step,reading,unknown}=s;
      const stats=unknown?[[reading,step/2]]:[[a,error],[b,error]];
      let body='';
      for(const [i,[length,e]] of stats.entries()){
        const view=G.frame(54,86+108*i,4);
        body+=G.label(view,[0,9],unknown?'M':i?'B':'A',C.ink,20)+G.line(view,[0,0],[length,0],C.blue,10)+
          G.line(view,[(unknown?length:length-e),0],[unknown?length+e:length,0],C.orange,11)+
          G.label(view,[length/2,-6],unknown?'M = '+fmt(length)+' cm':'T = '+fmt(length)+' cm  ·  M = '+fmt(length-e)+' cm',C.ink,18);
      }
      const tools=u.button('mode',unknown?['有已知真值','Known true values']:['只有量度值','Measured value only'])+
        tip(u,unknown?'量度刻度已知，可用甚麼誤差估計精確度？':'兩項量度的偏差相同。這對哪一項量度影響較大？',
          unknown?'With the precision given, what error can be used to estimate accuracy?':'Both measurements miss by the same amount. Which is affected more?')+
        (unknown?u.range('reading',['量度值 M（cm）','Reading M (cm)'],reading,1,100)+
          u.select('step',['精確至','Precision'],step,[.1,.2,.5,1].map(x=>[x,fmt(x)+' cm'])):
          u.range('a',['A 真值（cm）','True A (cm)'],a,5,120)+u.range('b',['B 真值（cm）','True B (cm)'],b,5,120)+
          u.range('error',['少量了（cm）','Under-reading (cm)'],error,0,4,.1));
      const rows=stats.map(([den,e],i)=>{
        const top=Math.round(e*100),bottom=Math.round(den*100);
        let p=top,q=bottom;
        while(q){const remainder=p%q;p=q;q=remainder;}
        const exact=bottom===p?fmt(top/p):root.MathRenderer.fraction(top/p,bottom/p);
        return result(u,(unknown?'':i?'B · ':'A · ')+fmt(e)+' ÷ '+fmt(den)+' = '+exact+' ≈ '+percent(e/den));
      }).join('');
      return G.workspace(u.svg(body,this.title,640,260),tools+toggle(u,'ratio','相對及百分誤差','relative and percentage error')+
        (u.visible('ratio')?tip(u,unknown?'校本量度慣例：最大絕對誤差 ÷ 量度值。':'絕對誤差 ÷ 真值。',
          unknown?'Measurement convention: maximum absolute error divided by the measured value.':'Absolute error divided by the true value.')+rows:''));
    }
  };
  function problem(index,r,level){
    const n=G.integer(r,1,12),step=[.1,.2,.5][G.integer(r,0,2)];
    let start,end,answer,prompt,solution,hint,figure;
    if(index===0){
      const maxStart=Math.floor(4/step);start=step*G.integer(r,0,maxStart);
      end=round(start+step*G.integer(r,1,Math.floor((8-start)/step)));
      const time=r()<.5,unit=time?'s':'cm';
      figure=u=>scaleDrawing(start,end,step,time,false,u);
      answer=level===0?step:level===1?round(end-start):round((end-start)*(time?1000:10));
      const wanted=level===2?(time?'ms':'mm'):unit;
      prompt=level===0?['最小一格是多少 '+unit+'？','What is one small division in '+unit+'?']:
        ['由 A 到 B，相差多少 '+wanted+'？','Find the difference from A to B in '+wanted+'.'];
      solution=level===0?'2 ÷ '+fmt(2/step)+' = '+fmt(step)+' '+unit:
        '('+fmt(end)+' − '+fmt(start)+')'+(level===2?' × '+(time?1000:10):'')+' = '+fmt(answer)+' '+wanted;
      hint=['先數每個已標示間距內有多少小格。','Count intervals between labelled ticks before subtracting.'];
    }else if(index===1){
      const measured=round(n*step),actual=round(measured-step*.2,3),hi=round(measured+step/2,3);
      if(level===0){
        answer=round(Math.abs(actual-measured),3);
        prompt=['真值是 '+fmt(actual)+' cm，量度值是 '+fmt(measured)+' cm。絕對誤差是多少 cm？',
          'The true length is '+fmt(actual)+' cm, the reading '+fmt(measured)+' cm. Find the absolute error in cm.'];
        solution='|'+fmt(measured)+' − '+fmt(actual)+'| = '+fmt(answer)+' cm';
      }else{
        answer=level===1?step/2:round(hi*3,3);
        prompt=['每條繩均量得 '+fmt(measured)+' cm，取至最接近 '+step+' cm。'+(level===1?'最大絕對誤差是多少 cm？':'三條繩的實際總長必定小於哪個最緊上界（cm）？'),
          'Each cord measures '+fmt(measured)+' cm to the nearest '+step+' cm. '+(level===1?'Find the maximum absolute error (cm).':'Find the strict upper bound for the true total length of three such cords (cm).')];
        solution=level===1?fmt(step)+' ÷ 2 = '+fmt(answer)+' cm':'3 × ('+fmt(measured)+' + '+fmt(step/2)+') = '+fmt(answer)+' cm';
      }
      hint=['只有取捨量度值時，先找最小單位的一半。','For a rounded measurement, examine half the rounding step.'];
    }else{
      const truth=10*n,mae=step/2;
      answer=level===0?10:level===1?round(mae/truth*100,3):mae;
      if(level===0){
        // Generate a range of relative errors while keeping exact integer percentages.
        const pct=G.integer(r,1,8)*5,actual=20*n,m=actual*(1-pct/100);
        prompt=['量得 '+fmt(m)+' cm，真值 '+actual+' cm。求百分誤差（%）。','Measured '+fmt(m)+' cm; true length '+actual+' cm. Find the percentage error (%).'];
        answer=pct;solution=fmt(actual-m)+' ÷ '+actual+' × 100% = '+pct+'%';
      }else if(level===1){
        prompt=['記錄長度 '+truth+' cm，取至最接近 '+step+' cm。按量度慣例求百分誤差（%，取至三位小數）。',
          'Recorded '+truth+' cm to the nearest '+step+' cm. Find the measurement percentage error (%, three decimal places).'];
        solution=fmt(mae)+' ÷ '+truth+' × 100% ≈ '+fmt(answer)+'%';
      }else{
        const pct=G.integer(r,1,5)*.5;answer=round(truth*pct/100,4);
        prompt=['量度值 '+truth+' cm，百分誤差 '+pct+'%。求最大絕對誤差（cm）。','Measurement '+truth+' cm with '+pct+'% error. Find the maximum absolute error (cm).'];
        solution=truth+' × '+pct+' ÷ 100 = '+fmt(answer)+' cm';
      }
      hint=['分清真值已知或只有量度值；百分數以 100 為基準。','Distinguish known truth from a measured value alone. Percent means per hundred.'];
    }
    return {prompt,answer:round(answer,6),figure,hint,solution:[solution,solution],grade:v=>G.gradeNumber(v,answer)};
  }
  const sections=[
    ['6.1-measuring-instruments',['量度與量度工具','Measurements and Measuring Instruments'],scale],
    ['6.2-absolute-errors',['絕對誤差與最大絕對誤差','Absolute and Maximum Absolute Errors'],bounds],
    ['6.3-relative-errors',['相對誤差與百分誤差','Relative and Percentage Errors'],accuracy]
  ].map(([path,title,model],index)=>({path,title,modules:[model],generate:(r,l)=>problem(index,r,l)}));
  const chapter={sections,models:{measure}};
  root.FormLabs||={};root.FormLabs.s2||={};root.FormLabs.s2[6]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
