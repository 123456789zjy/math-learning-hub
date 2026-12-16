(function(root){
  'use strict';
  const chapter=root.S1Labs?.[9]||require('../../../../assets/s1-chapter-09');
  const N=root.SchoolNumbers||require('../../../../assets/shared/number-engine');
  const M=root.MathRenderer||require('../../../../assets/shared/math-renderer');
  const section=chapter.sections.find(s=>s.path==='9.2-percentage-problems');
  const levels=[['rate','part','other'],['whole','difference','pool'],['nested','remainder','inverse']];
  function parse(raw,unit){
    let text=String(raw).normalize('NFKC').trim();
    if(unit==='%'&&text.endsWith('%'))text=text.slice(0,-1);
    else if(unit==='cm')text=text.replace(/cm$/i,'');
    else if(unit==='people')text=text.replace(/(?:人|students?|people)$/i,'');
    else if(unit==='tickets')text=text.replace(/(?:張|tickets?)$/i,'');
    return N.parse(text);
  }
  function item(kind,facts,prompt,hint,unit,answer,steps,errors){
    const exact=N.parse(answer);
    return {kind,facts,unit,prompt,hint,answer:String(answer),retry:true,
      grade:raw=>N.same(parse(raw,unit),exact),
      diagnose(raw){
        const value=parse(raw,unit);
        if(!value)return ['請填數值或分數，核對單位和分母。','Use a number or fraction. Check the unit and denominator.'];
        return errors.find(([n])=>N.same(value,Array.isArray(n)?n:N.parse(n)))?.slice(1)||hint;
      },
      solutionHtml(u){
        const suffix=unit==='people'?u.t(' 人',' students'):unit==='tickets'?u.t(' 張',' tickets'):unit==='cm'?' cm':'%';
        return '<div class="p92-output">'+steps.map(([zh,en,formula],i)=>'<div>'+u.t(zh,en)+'</div>'+
          M.equation(formula+(i===steps.length-1?suffix:''))).join('')+'</div>';
      }
    };
  }
  function build(random,kind){
    const rand=(min,max)=>min+Math.floor(random()*(max-min+1));
    const base=20*rand(2,20),p=5*rand(1,kind==='rate'?36:19),part=base*p/100;
    const frac=M.fraction;
    const denom=['先指出哪個長度代表 100%。','Which length represents 100%?'];
    if(kind==='rate'){
      return item(kind,{base,part},[part+' cm 是 '+base+' cm 的百分之幾？以 % 作答。',
        'What percentage of '+base+' cm is '+part+' cm? Answer in %.'],denom,'%',p,
        [['以 '+base+' cm 為基準。',base+' cm represents 100%.',frac(part,base)+' × 100% = '+p]],
        [[N.frac(100*base,part),'分母應是哪一條長度？','Which length belongs in the denominator?'],
         [p/100,'比值要換成百分數。','Convert the ratio to a percentage.']]);
    }
    if(kind==='part'){
      const rate=5*rand(1,36),answer=base*rate/100;
      return item(kind,{base,p:rate},['紅繩長 '+base+' cm。藍繩長度是紅繩的 '+rate+'%。藍繩長多少 cm？',
        'A red cord is '+base+' cm long. A blue cord is '+rate+'% as long. How long is the blue cord in cm?'],
        denom,'cm',answer,[['紅繩代表 100%。','The red cord represents 100%.',base+' × '+rate+'% = '+answer]],
        [[N.frac(base*100,rate),'已知的是基準長度。','The reference length is already known.'],
         [base*rate,'百分數是以一百為分母的比。','A percentage is a ratio out of 100.']]);
    }
    if(kind==='other'){
      return item(kind,{base,part},['活動有 '+base+' 人。'+part+' 人坐校車，其餘步行。步行的佔百分之幾？以 % 作答。',
        'Of '+base+' students, '+part+' took the bus and the rest walked. What percentage walked? Answer in %.'],
        ['先找步行人數，哪些人屬於全體？','Count the walkers. Who belongs in the whole?'],'%',100-p,
        [['步行人數','Walkers',base+' − '+part+' = '+(base-part)],['以全體為準。','Use the entire group.',frac(base-part,base)+' × 100% = '+(100-p)]],
        [[p,'題目要找沒有坐車的一組。','Look for the students who did not take the bus.']]);
    }
    if(kind==='whole'){
      return item(kind,{part,p},['一條絲帶的 '+p+'% 長 '+part+' cm。整條長多少 cm？',
        p+'% of a ribbon measures '+part+' cm. What is the full length in cm?'],
        ['已知一段的長度，整條應較長還是較短？','Should the whole ribbon be longer or shorter than this piece?'],'cm',base,
        [['還原到 100%。','Recover 100%.',part+' ÷ '+p+'% = '+base]],
        [[part*p/100,'再取同一百分率只會令這段更短。','Taking that percentage again makes the piece even shorter.']]);
    }
    if(kind==='difference'){
      const less=rand(0,1)===1,b=less?base-part:base+part;
      return item(kind,{a:base,b},['A 長 '+base+' cm，B 長 '+b+' cm。B 比 A '+(less?'短':'長')+'百分之幾？以 % 作答。',
        'A is '+base+' cm and B is '+b+' cm. By what percentage is B '+(less?'shorter':'longer')+' than A? Answer in %.'],
        ['相差的長度與誰比較？','Which length do you compare the gap to?'],'%',p,
        [['先找相差的長度。','Find the gap.',Math.max(base,b)+' − '+Math.min(base,b)+' = '+part+' cm'],
         ['以 A 作基準。','Use A as the reference.',frac(part,base)+' × 100% = '+p]],
        [[b*100/base,'量度相差的一段，不取整條 B。','Measure only the gap.'],
         [N.frac(part*100,b),'「比 A」應以 A 為準。','The comparison is relative to A.']]);
    }
    if(kind==='pool'){
      // Complementary team sizes totalling 200 and rates chosen for an integral overall percentage.
      const a=20*rand(1,4),b=200-a,r=10*rand(1,9),q=10*rand(1,9);
      const m=a*r/100,n=b*q/100,answer=(m+n)/2;
      return item(kind,{a,b,r,q},['甲隊 '+a+' 人，有 '+r+'% 參賽。乙隊 '+b+' 人，有 '+q+'% 參賽。兩隊沒有重複隊員。合計參賽率是多少？以 % 作答。',
        'Of '+a+' students in team A, '+r+'% competed. Of '+b+' others in team B, '+q+'% competed. What percentage competed overall? Answer in %.'],
        ['兩隊人數相同嗎？先數參賽者。','Are the teams equally large? Count the competitors first.'],'%',answer,
        [['甲隊參賽人數','Team A competitors',a+' × '+r+'% = '+m],['乙隊參賽人數','Team B competitors',b+' × '+q+'% = '+n],
         ['合計兩隊人數。','Combine the two groups.',frac(m+' + '+n,a+' + '+b)+' × 100% = '+answer]],
        [[(q+r)/2,'兩隊大小不同，直接取兩個百分率的平均值會給兩隊相同的分量。','A simple average gives unequal teams the same weight.'],
         [q+r,'先把每隊百分率換成人數才相加。','Convert the percentages to headcounts before adding.']]);
    }
    if(kind==='nested'){
      const total=400*rand(1,4),q=5*rand(1,19),group=total*p/100,answer=group*(100-q)/100;
      return item(kind,{total,p,q},['全校 '+total+' 人，'+p+'% 參加社團。其中 '+q+'% 參加音樂社。參加社團而沒有參加音樂社的有多少人？',
        'In a school of '+total+' students, '+p+'% belong to clubs. Of the club members, '+q+'% joined the music club. How many club members did not join the music club?'],
        ['「其中」的基準是全校還是社團成員？','Does the second percentage refer to all students or club members?'],'people',answer,
        [['全校中的社團成員','Club members in the school',total+' × '+p+'% = '+group],
         ['這一步以社團成員作為 100%。','Club members now represent 100%.',group+' × (100% − '+q+'%) = '+answer]],
        [[group*q/100,'要數社團中沒有參加音樂社的成員。','Count club members outside the music club.'],
         [total*(100-q)/100,'第二個百分率只適用於社團成員。','Only club members form the second reference group.']]);
    }
    if(kind==='remainder'){
      const a=5*rand(1,9),b=5*rand(1,9),left=base*(100-a-b)/100,answer=base*b/100;
      return item(kind,{a,b,left},['一批門票，首日售出總數的 '+a+'%，次日售出總數的 '+b+'%，餘下 '+left+' 張。次日售出多少張？',
        'On day one, '+a+'% of the tickets were sold. On day two, '+b+'% of the original total were sold. There are '+left+' tickets left. How many sold on day two?'],
        ['餘下張數對應哪個百分率？','Which percentage corresponds to the unsold tickets?'],'tickets',answer,
        [['未售百分率','Unsold percentage','100% − '+a+'% − '+b+'% = '+(100-a-b)+'%'],
         ['原有門票張數','Original number of tickets',left+' ÷ '+(100-a-b)+'% = '+base],
         ['次日按原有總數計算。','Use the original total on day two.',base+' × '+b+'% = '+answer]],
        [[base,'求出原數後再取次日的百分率。','Apply the day two percentage to the original total.'],
         [left*b/100,'次日百分率以原有總數為準。','The day two percentage uses the original total.']]);
    }
    if(kind==='inverse'){
      const b=base-part;
      return item(kind,{p,b},['B 比 A 短 '+p+'%。B 長 '+b+' cm。A 長多少 cm？',
        'B is '+p+'% shorter than A. B is '+b+' cm. How long is A in cm?'],
        ['B 佔 A 的百分之幾？','What percentage of A is B?'],'cm',base,
        [['B 佔 A 的百分率','B as a percentage of A','100% − '+p+'% = '+(100-p)+'%'],
         ['求 A，即基準量。','Recover A, the reference.',b+' ÷ '+(100-p)+'% = '+base]],
        [[b*(100+p)/100,'把 B 加長同一百分率，基準就變了。','Increasing B by the same percentage changes the reference.'],
         [N.frac(b*100,p),'已知的是 B 的長度，不是相差的長度。','You know the length of B, not the gap.']]);
    }
    throw new RangeError('Unknown item type');
  }
  section.practice=(random,level)=>build(random,levels[level][Math.floor(random()*levels[level].length)]);
  if(typeof module!=='undefined'&&module.exports)module.exports={build,levels};
})(globalThis);
