(function(root){
  'use strict';
  const section=(root.S1Labs?.[8]||require('../../../../assets/s1-chapter-08')).sections[2];
  const levels=[['general','match'],['recorded','possible'],['why','exception']];
  const discrete=['離散數據','Discrete data'],continuous=['連續數據','Continuous data'];
  const counts=[['借出的書本數目','Number of books on loan'],['到場人數','Number of visitors'],['停泊的車輛數目','Number of parked vehicles'],['已完成的整圈數','Number of completed laps']];
  const quantities=[['幼苗的實際高度','Actual height of a seedling','cm'],['短跑的實際用時','Actual sprint time','s'],
    ['雞蛋的實際質量','Actual mass of an egg','g'],['果汁的實際體積','Actual volume of juice','mL']];
  const goods=[['一包米的標稱質量','Nominal mass of one bag of rice','kg'],['一卷布的標稱長度','Nominal length of one roll of fabric','m'],['一瓶水的標稱容量','Nominal capacity of one water bottle','L'],['一包茶葉的標稱質量','Nominal mass of one tea packet','kg'],['一條繩的標稱長度','Nominal length of one cord','m']];
  const pick=(a,r)=>a[Math.floor(r()*a.length)];
  const hint=['先想想兩個相鄰刻度之間能否取值，再分清實際的量和記錄值。','Can the quantity fall between marks? Distinguish the actual quantity from its recorded values.'];
  function build(r,kind){
    let prompt,solution,correct,others,diagnose;
    const base=12+Math.floor(r()*28), measure=pick(quantities,r), item=pick(counts,r);
    const n=measure[2]==='g'?base+30:base;
    const unit=measure[2],part=pick(goods,r);
    const facts={kind,n,measure,item};
    if(kind==='general'){
      const measured=r()<.5;
      const label=measured?measure:item;
      const sample=[n,n+1,n+3].join(', ')+(measured?' '+unit:'');
      prompt=[label[0]+'的數據有 '+sample+'。這個量屬哪一類？',label[1]+'. Observations include '+sample+'. How would you classify this variable?'];
      correct=measured?continuous:discrete;
      others=[measured?discrete:continuous];
      solution=measured?
        ['連續數據。實際的量可取範圍內的任何值，例如 '+(n+.5)+' '+unit+'。','Continuous. Any value in the range is possible, including '+(n+.5)+' '+unit+'.']:
        ['離散數據。這裏按完整單位計數，'+n+' 與 '+(n+1)+' 之間沒有可取值。','Discrete. These are whole counts. No value between '+n+' and '+(n+1)+' is possible.'];
    }else if(kind==='match'){
      const values=[n,n+.25,n+1].join(', ');
      const set=values+' '+unit;
      prompt=['哪個情境可能記下這組數據？ '+set,'Which context could give these observations? '+set];
      correct=measure.slice(0,2);
      const other=pick(quantities.filter(q=>q!==measure),r);
      others=[item,other.slice(0,2)];
      solution=[unit+' 可量度'+measure[0]+'，'+(n+.25)+' 也可以是讀數。',unit+' measures '+measure[1].toLowerCase()+'. '+(n+.25)+' is a possible reading.'];
      diagnose=answer=>answer===item?
        ['計算完整的個數時可以有 '+(n+.25)+' 個嗎？','Could a whole count be '+(n+.25)+'?']:
        ['這個量可以用 '+unit+' 量度嗎？','Can this quantity be measured in '+unit+'?'];
    }else if(kind==='recorded'||kind==='why'){
      const display=r()<.5,step=pick([1,.1],r);
      const rounded=n.toFixed(step===1?0:1)+' '+unit, finer=(n+step*.2).toFixed(step===1?1:2)+' '+unit;
      const subject=display?['記錄牌可顯示的數值','the possible readings on the display']:['原來所量的量','the underlying quantity'];
      const ask=kind==='why'?['哪個解釋正確？','Which explanation is correct?']:['屬哪一類？','Discrete or continuous?'];
      prompt=[measure[0]+'記至最接近 '+step+' '+unit+'，其中一次記作 '+rounded+'。考慮'+subject[0]+'。'+ask[0],
        measure[1]+' is recorded to the nearest '+step+' '+unit+'. One reading is '+rounded+'. Consider '+subject[1]+'. '+ask[1]];
      solution=display?
        ['記錄值離散。記錄牌只顯示 '+step+' '+unit+' 的倍數，不能顯示 '+finer+'。','The readings are discrete. Only multiples of '+step+' '+unit+' can appear, never '+finer+'.']:
        ['實際的量連續。刻度之間也能取值，例如 '+finer+' 會記作 '+rounded+'。','The actual quantity is continuous. It can fall between marks. '+finer+' would be recorded as '+rounded+'.'];
      if(kind==='recorded'){
        correct=display?discrete:continuous;
        others=[display?continuous:discrete];
      }else{
        correct=display?['離散，記錄值受刻度限制。','Discrete. Recorded values are restricted by the scale.']:
          ['連續，實際的量可取範圍內任何值。','Continuous. The quantity can take any value in its range.'];
        others=[['離散，只因這次讀數是整數。','Discrete just because this reading is a whole number.'],
          ['連續，因為每次結果可以不同。','Continuous because the results may vary.']];
      }
      diagnose=()=>['請分開考慮記錄牌能顯示的數值和刻度之間可量到的值。','Separate what can appear on the display from what can lie between marks.'];
    }else if(kind==='possible'||kind==='exception'){
      const step=pick([10,20,25,50,75],r), k=3+Math.floor(r()*10);
      const value=cm=>cm/100+' '+part[2];
      // Vary the rank independently of the button position. Work in hundredths
      // so every off-step amount lies strictly between consecutive totals.
      const rank=Math.floor(3*r());
      const between=n=>step*n+1+Math.floor(r()*(step-1));
      const full=step*k;
      const condition=[part[0]+'為 '+value(step)+'，按完整包裝出售。',part[1]+' is '+value(step)+'. Only whole packages are sold.'];
      const label=cm=>[value(cm),value(cm)];
      if(kind==='possible'){
        prompt=[condition[0]+'以下哪個標稱總量可以買到？',condition[1]+' Which nominal total is possible?'];
        correct=label(full);
        others=[label(between(k-rank)),label(between(k-rank+1))];
        solution=[k+' 份剛好是 '+value(full)+'，按完整份數購買時，總量離散。',k+' packages give '+value(full)+'. Whole packages give discrete totals.'];
      }else{
        prompt=[condition[0]+'哪個標稱總量無法買到？',condition[1]+' Which nominal total is impossible?'];
        const extra=between(k), first=k+1-rank;
        correct=label(extra);
        others=[label(step*first),label(step*(first+1))];
        solution=[k+' 份是 '+value(full)+'，'+(k+1)+' 份是 '+value(full+step)+'。'+value(extra)+' 在兩者之間。',k+' packages give '+value(full)+' and '+(k+1)+' give '+value(full+step)+'. '+value(extra)+' lies between them.'];
        diagnose=answer=>{
          const count=Math.round(parseFloat(answer[1])*100/step);
          return [count+' 份正好可得 '+answer[0]+'。請找無法買到的總量。',count+' whole packages give '+answer[1]+'. Look for the impossible total.'];
        };
      }
      if(r()<.5)others.reverse();
      Object.assign(facts,{step,k,part});
    }else throw Error('Unknown 8.3 task');
    const options=[...others];
    const index=Math.floor(r()*(others.length+1));
    options.splice(index,0,correct);
    return {facts,prompt,options,solution,answer:String(index),retry:true,diagnose,hint,feedback:hint,
      grade:response=>Array.isArray(response)?response.length===2&&response.every((x,i)=>x===correct[i]):String(response)===String(index)};
  }
  section.practice=(r,level)=>build(r,pick(levels[level],r));
  if(typeof module!=='undefined'&&module.exports)module.exports={levels,build};
})(globalThis);
