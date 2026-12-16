(function(root){
  'use strict';
  const section=(root.S1Labs?.[8]||require('../../../../assets/s1-chapter-08')).sections[1];
  const N=root.SchoolNumbers||require('../../../../assets/shared/number-engine');
  const M=root.MathRenderer||require('../../../../assets/shared/math-renderer');
  const levels=[['count','rate'],['pass','total','broken'],['pair']];
  const codes='ABCDE', teal='#09695f', blue='#235ba1';
  const x=i=>90+74*i, baseline=262;
  const places=[['泳池','pool'],['博物館','museum'],['溜冰場','ice rink']];
  const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');
  const month=m=>[m+' 月',months[m-1]];

  // No classroom measurements, selected guides or values in the SVG. All
  // points are on marked divisions. The broken scale starts at its first tick.
  function chart(u,{sales,labels,left,right,step,first,increment}){
    const label=(a,b,s,color,anchor='middle')=>'<text x="'+a+'" y="'+b+'" text-anchor="'+anchor+'" fill="'+color+'">'+s+'</text>';
    const n=sales?12:10, dy=240/n;
    const ly=v=>baseline-dy*v/step;
    const ry=v=>baseline-dy*((v-first)/increment+(sales?4:0));
    let ticks='',marks='',points='';
    for(let k=0;k<=n;k++){
      const y=baseline-k*dy;
      ticks+='<path d="M48 '+y+'H424" stroke="'+(k%2?'#d6e1e8':'#acbfcd')+'"/>';
      if(k%2)continue;
      ticks+=label(42,y+7,k*step,teal,'end');
      if(!sales||k===0||k>=4)ticks+=label(430,y+7,k===0?0:first+(k-(sales?4:0))*increment,blue,'start');
    }
    ticks+='<path d="M53 22V262H423" fill="none" stroke="'+teal+'" stroke-width="2"/>'+
      '<path d="M423 22V'+(sales?'214l-6 4 12 4-6 4V':'')+'262" fill="none" stroke="'+blue+'" stroke-width="2"/>';
    labels.forEach((s,i)=>{
      marks+='<rect data-bar="'+i+'" x="'+(x(i)-21)+'" y="'+ly(left[i])+'" width="42" height="'+(baseline-ly(left[i]))+'" fill="#a8ddd3" stroke="'+teal+'" stroke-width="2"/>'+
        label(x(i),292,s,'#17243b');
      points+='<circle data-point="'+i+'" cx="'+x(i)+'" cy="'+ry(right[i])+'" r="6" fill="'+blue+'" stroke="white" stroke-width="2"/>';
    });
    const line='<polyline points="'+right.map((v,i)=>x(i)+','+ry(v)).join(' ')+'" fill="none" stroke="'+blue+'" stroke-width="3"/>';
    const body='<g font-size="21">'+ticks+marks+line+points+'</g>'+
      labels.map((s,i)=>'<rect data-mark="'+i+'" x="'+(x(i)-35)+'" y="14" width="70" height="285" rx="8" fill="transparent" style="cursor:pointer"/>').join('');
    const a=sales?['售出件數（件）','Items sold']:['到訪人次','Visits'];
    const b=sales?['收入（元）','Revenue ($)']:['持證入場比例（%）','Visits with a pass (%)'];
    return '<div class="task82" style="max-width:36rem;margin:auto">'+
      '<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:.4rem;font-weight:600">'+
      '<span style="color:'+teal+'">■ '+u.text(a)+'</span><span style="color:'+blue+'">━●━ '+u.text(b)+'</span></div>'+
      u.svg(body,sales?['各攤位售出件數及收入','Sales and revenue by stall']:['每月到訪人次及持證入場比例','Monthly visits and share with a pass'],484,306)+
      '<div style="text-align:center;font-weight:600">'+u.text(sales?['攤位','Stall']:['月份','Month'])+'</div></div>';
  }

  function markers(facts){
    const marked=new Set(), pair=facts.kind==='pair';
    return function(target,u,draft,locked,save){
      const svg=target.parentElement.querySelector('.task82 svg');
      const row=document.createElement('div');
      row.style.cssText='display:flex;flex-wrap:wrap;justify-content:center;gap:.35rem;margin-bottom:.5rem';
      if(pair){
        marked.clear();
        for(const code of draft)marked.add(codes.indexOf(code));
      }else{
        const note=document.createElement('div');
        note.className='lab-caption';
        note.textContent=u.t('可點選圖中各組作記號。','Tap groups to mark them while you read.');
        target.append(note);
      }
      const groups=Array.from(svg.querySelectorAll('[data-mark]'));
      function paint(){
        groups.forEach((g,i)=>{
          const on=marked.has(i);
          row.children[i].setAttribute('aria-pressed',String(on));
          g.setAttribute('fill',on?'rgba(112,83,203,.08)':'transparent');
          g.setAttribute('stroke',on?'#7455be':'none');
          g.style.cursor=locked?'default':'pointer';
        });
      }
      groups.forEach((g,i)=>{
        const button=document.createElement('button');
        button.type='button';
        button.style.cssText='min-width:44px;min-height:44px;padding:.25rem';
        button.textContent=facts.labels[i];
        button.disabled=locked;
        button.onclick=g.onclick=()=>{
          if(locked)return;
          if(marked.has(i))marked.delete(i);
          else{
            if(pair&&marked.size===2)marked.delete(marked.values().next().value);
            marked.add(i);
          }
          if(pair)save(Array.from(marked,j=>codes[j]).join(''));
          paint();
        };
        row.append(button);
      });
      target.append(row);
      paint();
      if(pair)return;
      const label=document.createElement('label'),field=document.createElement('input');
      label.textContent=u.t('答案','Answer')+' ('+u.text(facts.unit)+') ';
      field.id='upper-answer';
      field.setAttribute('data-upper-answer','');
      field.inputMode='decimal';
      field.value=draft;
      field.readOnly=locked;
      label.append(field);
      target.append(label);
    };
  }

  function build(random,kind){
    const pick=a=>a[Math.floor(random()*a.length)];
    const integer=(a,b)=>a+Math.floor(random()*(b-a+1));
    const sales=kind==='broken'||kind==='pair', pair=kind==='pair';
    const step=sales?1:pick([10,20,30,40]), increment=sales?pick([20,25,30]):10;
    const first=sales?pick([150,200,250]):0;
    const start=integer(1,8), i=integer(0,kind==='total'?3:4);
    const end=kind==='total'?integer(i+1,4):i;
    const place=pick(places),[zh,en]=month(start+i),[z2,e2]=month(start+end);
    const labels=Array.from(codes,(c,j)=>sales?c:String(start+j));
    const left=labels.map(()=>integer(1,sales?11:9)*step);
    const right=labels.map(()=>sales?first+2*integer(0,4)*increment:10*integer(1,9));
    // Guarantee a witness using different sales counts, sometimes equal revenue.
    if(pair){
      const j=(i+integer(1,4))%5;
      left[i]=integer(1,7);
      left[j]=integer(left[i]+1,12);
      right[i]=first+2*integer(1,4)*increment;
      right[j]=pick([right[i],right[i]-2*increment]);
    }
    const unit=kind==='rate'?['%','%']:sales?['元','$']:['人次','visits'];
    const facts={kind,sales,labels,left,right,step,first,increment,i,end,start,unit};
    const a=left[i],b=right[i],prefix=[place[0]+'在 '+zh,'In '+en+', the '+place[1]];
    const bar=['柱頂對應左軸的到訪人次。','Read visits from the bar on the left scale.'];
    const line=['折線上的點對應右軸的百分率。','Read the percentage from the line point on the right scale.'];
    let answer,prompt,hint,steps,diagnose;
    if(kind==='count'){
      prompt=[prefix[0]+'有多少到訪人次？','How many visits did the '+place[1]+' receive in '+en+'?'];
      hint=bar;
      answer=a;
      steps=u=>u.t(zh+' 的柱頂對應左軸的到訪人次。','Read the '+en+' bar on the left scale.')+u.math(a+' '+u.text(unit));
      diagnose=n=>n===b?['右軸的單位是 %。所求的人次應讀哪個記號？','The right scale gives %. Which symbol shows visits?']:bar;
    }else if(kind==='rate'){
      prompt=[prefix[0]+'的到訪人次中，持證入場佔百分之幾？','What percentage of visits to the '+place[1]+' in '+en+' used a pass?'];
      hint=line;
      answer=b;
      steps=u=>u.t(zh+' 的折線點對應右軸的百分率。','Read the '+en+' point on the right scale.')+u.math(b+'%');
      diagnose=n=>n===a?['柱頂所示是人次，請核對百分率的圖例。','Bars show visits. Check the symbol for percentages.']:line;
    }else if(kind==='pass'){
      prompt=[prefix[0]+'有多少人次持證入場？','How many visits to the '+place[1]+' in '+en+' used a pass?'];
      hint=['讀同一個月的總人次和百分率，求出其中一部分。','Use the total visits and percentage for the same month to find the part.'];
      answer=a*b/100;
      steps=u=>u.t(zh+' 的柱頂讀左軸，折線點讀右軸。','For '+en+', read the bar on the left and the line point on the right.')+
        u.math(a+' × '+b+'% = '+a+' × '+M.fraction(b,100)+' = '+answer+' '+u.text(unit));
      diagnose=n=>n===b?[b+'% 是比例。請核對所求的人次。',b+'% is a share. Check the number of visits.']:
        n===a?['請從總人次中找出持證入場的部分。','Find the part of all visits made with a pass.']:hint;
    }else if(kind==='total'){
      const counts=left.slice(i,end+1);
      prompt=[place[0]+'從 '+zh+' 至 '+z2+'（包括首尾兩月）共有多少到訪人次？',
        'How many visits did the '+place[1]+' receive from '+en+' through '+e2+' inclusive?'];
      hint=['先標記首尾兩月及中間各月，核對每項的單位。','Mark both endpoints and all intervening months. Check the units.'];
      answer=counts.reduce((s,v)=>s+v,0);
      steps=u=>u.t('沿左軸讀取 '+zh+' 至 '+z2+' 的每根柱，再加起來。','Use the left scale and add the bars from '+en+' through '+e2+'.')+
        u.math(counts.join(' + ')+' = '+answer+' '+u.text(unit));
      diagnose=n=>n===answer-a||n===answer-left[end]?['請核對首月和末月是否都已計入。','Check that both endpoint months are included.']:hint;
    }else if(kind==='broken'){
      prompt=['攤位 '+codes[i]+' 的收入是多少元？','What was stall '+codes[i]+'’s revenue in dollars?'];
      hint=['沿折線點看右軸。先看斷口以上相鄰兩個標數。','Follow the line point to the right scale. Check two adjacent labels above the break.'];
      answer=b;
      const intervals=(b-first)/(2*increment);
      steps=u=>u.t('右軸斷口以上首個標數是 '+first+' 元，相鄰標數相差 '+2*increment+' 元。'+
        (intervals?'從這裏往上數 '+intervals+' 個標數間距，便到攤位 '+codes[i]+' 的點。':'攤位 '+codes[i]+' 的點剛好對準首個標數。'),
        'Start at $'+first+' above the break on the right. Each labelled interval is $'+2*increment+'. '+
        (intervals?'Count '+intervals+' labelled '+(intervals===1?'interval':'intervals')+' up to stall '+codes[i]+'.':'Stall '+codes[i]+' is at this first label.'))+
        u.math(first+' + '+intervals+' × '+2*increment+' = '+b+' '+u.t('元','dollars'));
      diagnose=n=>n===a?['左軸是件數。收入用甚麼單位？','The left scale shows items. What unit measures revenue?']:hint;
    }else if(pair){
      prompt=['「售出件數較多的攤位，收入一定較高。」點選兩個攤位，反駁這個說法。','“A stall selling more items always earns more.” Select two stalls that disprove the claim.'];
      hint=['比較兩根柱的高度，再分別讀這兩攤的折線點。','Compare the two bars, then read the line point for each stall.'];
      const valid=raw=>/^[A-E]{2}$/.test(raw)&&raw[0]!==raw[1];
      const ordered=raw=>Array.from(raw,c=>codes.indexOf(c)).sort((j,k)=>left[j]-left[k]);
      function witness(raw){
        if(!valid(raw))return false;
        const [j,k]=ordered(raw);
        return left[j]<left[k]&&right[j]>=right[k];
      }
      const sample=labels.flatMap(c=>labels.map(d=>c+d)).find(witness);
      let shown=sample;
      return {prompt,hint,retry:true,answer:sample,facts,figure:u=>chart(u,facts),mountAnswer:markers(facts),
        isIncomplete:raw=>!valid(raw),
        grade(raw){const ok=witness(raw);shown=ok?raw:sample;return ok},
        diagnose(raw){
          if(!valid(raw))return hint;
          const [j,k]=ordered(raw);
          return left[j]===left[k]?['售出件數相同，不能檢驗「較多」。','Equal sales counts cannot test “more items”.']:
            ['這一對的件數和收入都增加，能反駁原說法嗎？','Here, both sales count and revenue increase. Does that disprove the claim?'];
        },
        solutionHtml(u){
          const [j,k]=ordered(shown);
          return u.t('依次比較攤位 '+codes[k]+' 和 '+codes[j]+'。柱讀左軸件數，折線點讀右軸收入。',
            'Compare stalls '+codes[k]+' and '+codes[j]+', in that order. Read the bars on the left and the points on the right.')+
            u.math(left[k]+' > '+left[j]+' '+u.t('（件）','(items)'))+
            u.math('$'+right[k]+(right[k]===right[j]?' = ':' < ')+'$'+right[j])+
            u.t(codes[k]+' 售出較多，收入卻沒有較高。',codes[k]+' sold more items without earning more.');
        }};
    }else throw Error('Unknown 8.2 question');
    function parse(raw){
      let s=String(raw).normalize('NFKC').trim();
      if(s.length>48)return null;
      if(kind==='rate')s=s.replace(/%$/,'');
      if(sales)s=s.replace(/^\$/,'').replace(/元$/,'');
      return N.parse(s.trim());
    }
    return {prompt,hint,retry:true,answer:String(answer),facts,figure:u=>chart(u,facts),mountAnswer:markers(facts),solutionHtml:steps,
      grade(raw){const n=parse(raw);return !!n&&N.same(n,N.frac(answer))},
      diagnose(raw){const n=parse(raw);return n?diagnose(Number(n[0])/Number(n[1])):['請用數值作答，核對單位。','Enter a number and check the unit.']}
    };
  }
  section.practice=(random,level)=>build(random,levels[level][Math.floor(random()*levels[level].length)]);
  if(typeof module!=='undefined'&&module.exports)module.exports={levels,build};
})(globalThis);
