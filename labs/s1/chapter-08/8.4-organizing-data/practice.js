(function(root){
  'use strict';
  const section=(root.S1Labs?.[8]||require('../../../../assets/s1-chapter-08.js')).sections[3];
  const M=root.MathRenderer||require('../../../../assets/shared/math-renderer.js');
  const N=root.SchoolNumbers||require('../../../../assets/shared/number-engine.js');
  const levels=[['one'],['group'],['threshold','percentage']];
  function build(random,kind){
    const percentage=kind==='percentage';
    let facts,prompt,hint;
    if(percentage||kind==='threshold'){
      const pick=n=>Math.floor(n*random());
      const width=percentage?20:pick(2)?5:10;
      const n=percentage?(pick(2)?10:20):12;
      // A cumulative count needs at least two included classes and a genuine
      // lower boundary. Guarantee observations on both sides of that boundary.
      const first=percentage?pick(3):1+pick(40/width-2);
      const lo=first*width,hi=percentage?lo+2*width-1:39;
      const d=Array.from({length:n},()=>pick(percentage?100:40));
      d.splice(0,3,lo,hi,percentage?hi+1:lo-1);
      for(let i=d.length-1;i>0;--i){
        const j=pick(i+1);
        [d[i],d[j]]=[d[j],d[i]];
      }
      facts={kind,d,lo,hi,width};
      if(percentage){
        const range=(lo/10).toFixed(1)+'–'+(hi/10).toFixed(1);
        prompt=['每次時間記至 0.1 秒。依 0.0–1.9、2.0–3.9 秒等分組。'+range+' 秒（包括兩端）佔全部記錄多少百分比（%）？',
          'Times are recorded to 0.1 s in classes 0.0–1.9, 2.0–3.9 s and so on. What percentage of the times fall in '+range+' s, including both ends?'];
        hint=['先圈出所求的兩組，分母應用組數還是全部記錄數？','Identify the two classes. Is the denominator the number of classes or the number of records?'];
      }else{
        const classes='0–'+(width-1)+'、'+width+'–'+(2*width-1);
        prompt=['得分按 '+classes+' 等組別整理。至少 '+lo+' 分的共有多少人？',
          'Scores are grouped in classes '+classes.replace('、',', ')+' and so on. How many people scored at least '+lo+' marks?'];
        hint=['先找出剛好達標的分數屬哪一組。由這一組起，逐組相加。','Find the class containing the cutoff and add the frequencies from that class upwards.'];
      }
    }else{
      const original=section.generate(random,['one','group'].indexOf(kind));
      ({facts,prompt,hint}=original);
    }
    const {d,lo,hi}=facts;
    const hit=d.filter(v=>v>=lo&&v<=hi),amount=hit.length;
    const answer=percentage?amount*100/d.length:amount;
    const fmt=n=>percentage?(n/10).toFixed(1):String(n);
    const parse=raw=>{
      const text=String(raw).normalize('NFKC').trim();
      return N.parse(percentage?text.replace(/%$/,''):text);
    };
    return {prompt,hint,facts,retry:true,answer:String(answer),
      figure:()=>'<div class="f84-practice">'+d.map(n=>'<span>'+fmt(n)+'</span>').join('')+'</div>',
      grade:raw=>N.same(parse(raw),N.frac(answer)),
      diagnose(raw){
        const value=parse(raw);
        if(!value)return ['核對輸入的數值及單位。','Check the number and its unit.'];
        if(percentage&&N.same(value,N.frac(amount)))return ['這是符合條件的次數。題目要的是百分率。','That counts times. Convert this count to a percentage.'];
        if(percentage&&N.same(value,N.frac(amount*100,5)))return ['每組筆數未必相同。分母應包括每一筆記錄。','Classes need not have equal sizes. Count every record in the denominator.'];
        if(kind==='one')return amount?
          ['逐筆檢查，只點算剛好等於 '+lo+' 的記錄。','Count each record equal to '+lo+' exactly once.']:
          ['找不到指定數值時，頻數是多少？','What frequency would an absent value have?'];
        if(kind==='threshold')return ['「至少」包括剛好 '+lo+' 分嗎？','Does “at least” include exactly '+lo+' marks?'];
        return ['核對上下限，兩端也要計算。','Check both limits. Include both ends.'];
      },
      solutionHtml(u){
        if(percentage){
          const first=hit.filter(n=>n<lo+facts.width).length;
          return u.t('兩組的次數合計','Sum of the two frequencies')+u.math(first+' + '+(amount-first)+' = '+amount)+
            u.math(M.fraction(amount,d.length)+' × 100% = '+answer+'%');
        }
        if(kind==='threshold'){
          const classes=[],counts=[];
          for(let first=lo;first<=hi;first+=facts.width){
            classes.push(first+'–'+(first+facts.width-1));
            counts.push(hit.filter(n=>n>=first&&n<first+facts.width).length);
          }
          return u.t('符合條件的組別','Qualifying classes')+' · '+classes.join(', ')+u.math(counts.join(' + ')+' = '+amount);
        }
        return u.t('符合條件的記錄','Matching records')+' · '+(amount?hit.join(', '):u.t('沒有','None'))+
          u.math(u.t('頻數','Frequency')+' = '+amount);
      }
    };
  }
  section.practice=(r,level)=>build(r,levels[level][Math.floor(r()*levels[level].length)]);
  if(typeof module!=='undefined'&&module.exports)module.exports={build};
})(globalThis);
