(function(root){
  'use strict';
  const {section,plot,wheel,month}=root.S1Charts81||require('./charts');
  const N=root.SchoolNumbers||require('../../../../assets/shared/number-engine');
  const M=root.MathRenderer||require('../../../../assets/shared/math-renderer');
  const levels=[['read','month'],['total','angle','difference'],['interval','missingAngle','missingPercent']];
  const codes='ABCDE';
  const sum=a=>a.reduce((n,v)=>n+v,0);

  // Learners can mark a self-chosen set of months. No endpoint is supplied by
  // the renderer, and no marks participate in grading or expose correctness.
  function markMonths(){
    const selected=new Set();
    return function(target,u,draft,locked){
      const chart=target.parentElement.querySelector('.task81 svg');
      const row=document.createElement('div');
      row.className='chart81-months';
      const title=document.createElement('p');
      title.textContent=u.t('可標記要讀取的月份。','Mark the months you want to read.');
      const marks=document.createElementNS('http://www.w3.org/2000/svg','g');
      chart.prepend(marks);
      const paint=()=>{
        marks.innerHTML=Array.from(selected,i=>'<rect x="'+(58+i*97)+'" y="33" width="54" height="219" fill="#ceebea" rx="8"/>').join('');
        Array.from(row.children).forEach((button,i)=>button.setAttribute('aria-pressed',String(selected.has(i))));
      };
      for(let i=0;i<5;i++){
        const button=document.createElement('button');
        button.type='button';
        button.textContent=u.text(month(i));
        button.disabled=locked;
        button.onclick=()=>{
          if(selected.has(i))selected.delete(i);else selected.add(i);
          paint();
        };
        row.append(button);
      }
      const answer=document.createElement('label');
      answer.textContent=u.t('答案','Answer');
      const field=document.createElement('input');
      field.id='upper-answer';
      field.setAttribute('data-upper-answer','');
      field.readOnly=locked;
      field.value=draft;
      answer.append(field);
      target.append(title,row,answer);
      paint();
    };
  }

  function build(random,kind){
    const integer=(lo,hi)=>lo+Math.floor(random()*(hi-lo+1));
    const pick=a=>a[integer(0,a.length-1)];
    const i=integer(0,4),code=codes[i];
    const data=Array.from({length:5},()=>integer(0,8)*5);
    const bar=kind==='read'||kind==='total';
    let answer,prompt,hint,steps,diagnose,unit='',facts={kind,data,i};
    let figure=u=>'<div class="task81"><strong>'+u.t(...(bar?['午間活動票數','Lunch club votes']:['活動室每月人次','Monthly visits']))+'</strong>'+plot(u,{data},bar,true)+'</div>';

    if(kind==='read'||kind==='month'){
      answer=data[i];
      prompt=bar?['活動 '+code+' 有多少票？','How many votes did '+code+' receive?']:
        [month(i)[0]+' 有多少人次？','How many visits were recorded in '+month(i)[1]+'?'];
      hint=['先找橫軸的指定位置，再向左讀取刻度。','Find the requested label, then trace across to the left axis.'];
      steps=u=>u.t('讀取'+(bar?code+' 柱頂':month(i)[0]+' 的點')+'所對應的刻度。','Read horizontally from '+(bar?'the top of bar '+code:'the point for '+month(i)[1])+'.')+u.math((bar?code:u.text(month(i)))+' · '+answer);
    }else if(kind==='total'){
      answer=sum(data);
      prompt=['每位投票人只投一票，共有多少人投票？','Each voter cast exactly one vote. How many people voted?'];
      hint=['所有類別都要考慮。','Account for every category.'];
      steps=u=>u.t('每一票代表一人。','Each vote stands for one person.')+u.math(data.join(' + ')+' = '+answer);
      diagnose=n=>n===Math.max(...data)?['最高的一柱代表其中一組，還有哪幾組？','The tallest bar represents one group. Which others must count?']:hint;
    }else if(kind==='difference'||kind==='interval'){
      const interval=kind==='interval',a=integer(0,interval?2:3),b=integer(a+(interval?2:1),4);
      if(!data[a]&&!data[b]&&interval)data[b]=10;
      const part=data.slice(a,b+1),diff=Math.abs(data[a]-data[b]);
      facts={kind,data,a,b};
      answer=interval?sum(part):diff;
      prompt=interval?[month(a)[0]+' 至 '+month(b)[0]+'（包括首尾兩月）合計多少人次？','How many visits were recorded from '+month(a)[1]+' through '+month(b)[1]+', inclusive?']:
        [month(a)[0]+' 和 '+month(b)[0]+' 的人次相差多少？','What is the difference in visits between '+month(a)[1]+' and '+month(b)[1]+'?'];
      hint=interval?['逐個月數，包括兩個端點。','Count each month, including both endpoints.']:['求兩個讀數相距多遠。','How far apart are the two readings?'];
      const expr=interval?part.join(' + '):Math.max(data[a],data[b])+' − '+Math.min(data[a],data[b]);
      steps=u=>u.text(hint)+u.math(expr+' = '+answer);
      diagnose=n=>interval&&n===data[a]+data[b]?['兩個端點之間還有哪些月份？','Which months lie between the endpoints?']:
        interval&&n===diff?['相差只比較兩個端點。這題要整段的合計。','A difference compares two endpoints. The question asks for the whole interval.']:hint;
    }else{
      const knownAngle=kind==='angle',percent=kind==='missingPercent',whole=percent?100:360;
      const denominator=pick(percent?[10,20,25]:[10,12,15,18,20,24]);
      const parts=Array.from({length:3},()=>integer(1,Math.floor((denominator-1)/3)));
      parts.push(denominator-sum(parts));
      const multiple=integer(2,8),counts=parts.map(n=>n*multiple),total=sum(counts);
      const shares=parts.map(n=>n*whole/denominator),symbol=percent?'%':'°';
      const ref=integer(0,3),target=(ref+integer(1,3))%4,refCode=codes[ref],dest=codes[target];
      facts={kind,counts,shares,ref,target};
      answer=knownAngle?shares[ref]:counts[target];
      const given=shares.filter((_,j)=>j!==target);
      if(knownAngle){
        unit='°';
        prompt=['共 '+total+' 人，其中 '+counts[ref]+' 人選 '+refCode+'。求 '+refCode+' 的圓心角（°）。',
          counts[ref]+' of '+total+' people chose '+refCode+'. Find the central angle for '+refCode+' in degrees.'];
        hint=['全圓代表全體人數。','The full turn represents the entire group.'];
        diagnose=n=>n===360?['分母應代表全體人數，還是選 '+refCode+' 的人數？',
          'Should the denominator count everyone or only the people who chose '+refCode+'?']:
          n===counts[ref]?['人數換成圓心角時，這一組佔全圓多少？',
            'What fraction of the full turn represents this count?']:hint;
        steps=u=>u.text(hint)+u.math(M.fraction(counts[ref],total)+' × 360° = '+answer+'°');
      }else{
        prompt=['每人只選一項。'+refCode+' 有 '+counts[ref]+' 人，'+dest+' 有多少人？',
          'Each person chose one club. '+counts[ref]+' chose '+refCode+'. How many chose '+dest+'?'];
        hint=['先補足整個圓，再用已知一組判斷全體人數。','Complete the circle, then use the known group to recover the total count.'];
        steps=u=>u.t('補足 '+dest+' 的份額。','Complete the share for '+dest+'.')+
          u.math(whole+symbol+' − ('+given.join(symbol+' + ')+symbol+') = '+shares[target]+symbol)+
          u.t('由 '+refCode+' 回推總人數。','Use '+refCode+' to recover the total.')+
          u.math(counts[ref]+' ÷ '+M.fraction(shares[ref],whole)+' = '+total)+
          u.math(total+' × '+M.fraction(shares[target],whole)+' = '+answer);
        diagnose=n=>n===total?['所求是其中一組，請核對總人數與該組人數。','The question asks for one group. Check its count against the total.']:
          n===shares[target]?['檢查單位。份額和人數有何分別？','Check units. How does a share differ from a count?']:hint;
      }
      figure=u=>'<div class="task81 pie81">'+wheel(u,counts,-1,false,false)+(knownAngle?'':'<p class="chart81-givens">'+shares.map((n,j)=>codes[j]+' · '+(j===target?'?':n+symbol)).join('　')+'</p>')+'</div>';
    }
    function parse(raw){
      const text=String(raw).normalize('NFKC').trim();
      if(text.length>48)return null;
      return N.parse(unit?text.replace(/°$/,'').trim():text);
    }
    return {prompt,hint,retry:true,answer:String(answer),facts,figure,solutionHtml:steps,
      mountAnswer:['interval','difference'].includes(kind)?markMonths():null,
      grade(raw){const n=parse(raw);return !!n&&N.same(n,N.frac(answer))},
      diagnose(raw){const n=parse(raw);return n?(diagnose?.(Number(n[0])/Number(n[1]))||hint):['請用數值作答，核對單位。','Enter a number and check the unit.']}
    };
  }
  section.practice=(random,level)=>build(random,levels[level][Math.floor(random()*levels[level].length)]);
  if(typeof module!=='undefined'&&module.exports)module.exports={levels,build};
})(globalThis);
