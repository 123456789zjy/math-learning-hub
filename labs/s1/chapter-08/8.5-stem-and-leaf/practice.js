(function(root){
  'use strict';
  const chapter = root.S1Labs?.[8] || require('../../../../assets/s1-chapter-08');
  const numbers = root.SchoolNumbers || require('../../../../assets/shared/number-engine');
  const math = root.MathRenderer || require('../../../../assets/shared/math-renderer');
  const levels = [['decode','count'], ['repeat','range'], ['compare','percent']];
  const contexts = [
    [['跑步時間','Running times'], 's'],
    [['跳遠距離','Long jump distances'], 'cm'],
    [['紙飛機飛行距離','Paper plane flight distances'], 'cm'],
    [['步行時間','Walking times'], 'min']
  ];
  const tens = n => Math.floor(n/10);
  const key = value => tens(value)+' | '+(value%10);
  const sorted = values => values.slice().sort((a,b)=>a-b);

  // One real observation per leaf. Positions are unique even when values repeat.
  function diagram(u, facts) {
    const {rows, title, unit, target, kind, b} = facts;
    const both = b.length>0;
    const head = label => '<th scope="col">'+label+'</th>';
    const leaves = (side, stem, digits) => '<td><div class="leaf-line">'+digits.map((digit, index)=>{
      const focus = kind==='decode' && target===10*stem+digit &&
        index===digits.indexOf(digit);
      const label = (both?side+' · ':'')+u.t('莖 '+stem+'，葉 '+digit,'Stem '+stem+', leaf '+digit)+
        (focus?u.t('，有下劃線',', underlined'):'');
      return '<button type="button" aria-pressed="false" aria-label="'+math.escape(label)+'" data-leaf="'+
        [side,stem,index].join('-')+'"'+(focus?' class="underlined"':'')+'>'+digit+'</button>';
    }).join('')+'</div></td>';
    const cells = rows.map(r=>'<tr>'+(both?leaves('A',r.stem,r.left):'')+
      '<th scope="row">'+r.stem+'</th>'+leaves(both?'B':'A',r.stem,both?r.right:[...r.left].reverse())+'</tr>').join('');
    const example = rows.at(-1).stem>9 ? 125 : 35;
    const legend = example===target ? example+1 : example;
    return '<div class="leaf-task"><table class="'+(both?'paired':'single')+'"><caption>'+u.text(title)+' ('+unit+')</caption>'+
      '<thead><tr>'+(both?head(u.t('甲組的葉','A leaves')):'')+head(u.t('莖','Stem'))+
      head(both?u.t('乙組的葉','B leaves'):u.t('葉','Leaves'))+'</tr></thead><tbody>'+cells+'</tbody></table>'+
      '<div class="leaf-key">'+u.t('圖例','Key')+' <span class="math">'+key(legend)+' = '+legend+' '+unit+'</span></div></div>';
  }

  function responses(unit, facts) {
    // Working marks belong to this question, never to a particular render or language.
    const marked = new Set();
    return (mount,u,draft,locked)=>{
      const table = mount.parentElement.querySelector('.leaf-task');
      const comparing = mount.parentElement.querySelector('[data-leaf-solution]');
      const {kind, a, b, target, less} = facts;
      for(const button of table.querySelectorAll('[data-leaf]')){
        const id = button.dataset.leaf;
        button.setAttribute('aria-pressed',String(marked.has(id)));
        button.disabled = locked;
        if(comparing){
          const [side, stem] = id.split('-');
          const value = 10 * Number(stem) + Number(button.textContent);
          const used = kind==='count' || (kind==='range' && (value===Math.min(...a)||value===Math.max(...a))) ||
            (kind==='compare' && value===Math.max(...(side==='A'?a:b))) ||
            (kind==='percent' && (less?value<target:value>target)) ||
            (kind==='repeat' && value===target);
          if(used){
            button.classList.add('underlined');
            button.setAttribute('aria-label',button.getAttribute('aria-label')+u.t('，有下劃線',', underlined'));
          }
        }
        button.onclick = ()=>{
          if(locked)return;
          if(marked.has(id))marked.delete(id);else marked.add(id);
          button.setAttribute('aria-pressed',String(marked.has(id)));
        };
      }
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.id='upper-answer';
      input.dataset.upperAnswer='';
      input.inputMode='decimal';
      input.value=draft;
      input.readOnly=locked;
      label.textContent=u.t('答案','Answer')+' ';
      label.append(input, ' '+u.text(unit));
      const tip = document.createElement('span');
      tip.className='lab-caption';
      if(comparing)tip.textContent=u.t('底線標出解題用的葉。圓圈是你的記號。','Underlines show the leaves used in the solution. Circles are your marks.');
      else if(!locked)tip.textContent=u.t('點葉可作記號。只批改答案欄。','Tap leaves to mark your working. Only the answer is graded.');
      mount.className='leaf-response';
      mount.append(tip,label);
    };
  }

  function build(random, kind) {
    const choose = list => list[Math.floor(random()*list.length)];
    const digit = () => Math.floor(random()*10);
    // Leave a gap between two populated stems. Keep both sides readable on phones.
    const start = choose([0,1,2,3,7,8,9,10,11]);
    const [title,unit] = choose(start<2?contexts.slice(0,1):contexts);
    const gap = choose([1,2,3]);
    const stems = [0,1,2,3,4,5].filter(s=>s!==gap).map(s=>s+start);
    const sample = counts => stems.flatMap((stem,i)=>Array.from({length:counts[i]},()=>stem===0?1+Math.floor(random()*9):10*stem+digit()));
    const both = kind==='compare';
    const counts = both ? [2,1,2,choose([1,2])] :
      kind==='repeat' ? [choose([1,2]),4,4,choose([1,2,3])] :
      kind==='percent' ? choose([[1,2,1,1],[1,1,2,1],[2,3,3,2],[3,3,2,2],[2,2,3,3],[4,4,4,4,4]]) :
      [choose([1,2,3]),choose([2,3]),choose([2,3]),choose([1,2,3])];
    const a = sample(counts);
    const b = both ? sample([1,2,choose([1,2]),choose([0,1,2])]) : [];
    // Select two readings on one interior stem. The strict threshold need
    // not be central, and equal leaves must never be split by that threshold.
    const row = choose(counts.map((n,j)=>j).filter(j=>j>0 && j<counts.length-1 && counts[j]>=2));
    const first = counts.slice(0,row).reduce((sum,n)=>sum+n,0);
    const i = kind==='repeat'?first:first+1;
    if(kind==='repeat'){
      const copies=choose([1,2,3,4]);
      const match=a[i];
      // A repeated digit on another stem is not a copy of the same reading.
      a[a.length-1]=10*stems[counts.length-1]+match%10;
      for(let j=0;j<counts[row];j++){
        a[first+j]=j<copies?match:10*stems[row]+(match+1+Math.floor(random()*9))%10;
      }
    }else if(['count','percent'].includes(kind)) {
      // The same reading occurs at least twice. Keep a smaller and a larger record.
      a[i-1]=a[i];
    }
    if(both && choose([true,false,false,false]))b[b.length-1]=Math.max(...a);
    const target = kind==='decode' ? choose(a) : a[i];
    const less = choose([true,false]);
    const rows = chapter.model.stemRows(a,b);
    const facts = {kind, a, b, title, unit, target, rows, less};
    const lo=Math.min(...a), hi=Math.max(...a), freq=a.filter(x=>x===target).length;
    const hintCount=['每片葉算一筆，空行沒有紀錄。','Each leaf is one observation. An empty row has none.'];
    const hintOrder=['從莖向外讀，先看莖，再看葉。','Read outwards from the stem. Compare stems first, then leaves.'];
    let prompt, hint, answer, diagnose, solutionHtml, answerUnit=[unit,unit];
    if(kind==='decode'){
      prompt=['有下劃線的葉代表哪個數值？','What is the full value of the underlined leaf?'];
      hint=['用圖例找出莖和葉各佔哪個位。','Use the key to identify the place value of each part.'];
      answer=target;
      solutionHtml=u=>u.math(key(target)+' → '+tens(target)+' × 10 + '+(target%10)+' = '+target+' '+unit);
      diagnose=n=>n===target%10?['葉只表示個位。左邊的莖代表多少個十？','The leaf gives the units. How many tens are in the stem?']:hint;
    }else if(kind==='count'){
      prompt=['圖中共有多少筆紀錄？','How many observations are in the diagram?'];
      hint=hintCount;
      answer=a.length;
      answerUnit=['筆','observations'];
      solutionHtml=u=>u.t('從第一行開始，逐行數葉。','Count the leaves in each row, starting at the top.')+
        u.math(rows.map(row=>row.left.length).join(' + ')+' = '+answer);
      diagnose=n=>{
        const r=rows.find(row=>!row.left.length);
        if(r && n===answer+1)return ['莖 '+r.stem+' 這行沒有葉，應加多少？','There are no leaves on stem '+r.stem+'. How many should it add?'];
        if(n===new Set(a).size)return ['莖 '+tens(target)+' 的葉 '+target%10+' 重複出現，每片都要數。',
          'The leaf '+target%10+' repeats on stem '+tens(target)+'. Count each copy.'];
        return hint;
      };
    }else if(kind==='repeat'){
      prompt=[target+' '+unit+' 在圖中出現多少次？','How often does '+target+' '+unit+' occur?'];
      hint=['先定位莖，再逐片標記這行中符合的葉。','Find the stem and mark each matching leaf in that row.'];
      answer=freq;
      answerUnit=['',''];
      solutionHtml=u=>u.math(key(target)+' → '+target+' '+unit)+
        u.t('莖 '+tens(target)+' 中有 '+freq+' 片葉是 '+target%10+'。','Stem '+tens(target)+' has '+freq+
          (freq===1?' copy':' copies')+' of leaf '+target%10+'.');
      diagnose=n=>n===1 && freq>1 ? ['在莖 '+tens(target)+' 上檢查相同的葉。每片都來自一筆獨立紀錄。',
        'Check the repeated leaves on stem '+tens(target)+'. Every copy is a separate observation.']:hint;
    }else if(kind==='range'){
      prompt=['最大值和最小值相差多少？','Find the difference between the greatest and least readings.'];
      hint=hintOrder;
      answer=hi-lo;
      solutionHtml=u=>u.math(key(hi)+' → '+hi+' '+unit)+u.math(key(lo)+' → '+lo+' '+unit)+u.math(hi+' − '+lo+' = '+answer+' '+unit);
      diagnose=n=>n===Math.abs(hi%10-lo%10) ? ['個位相差多少只看了葉。請連同兩個莖讀出完整數值。','You have the difference of the units. Include both stems in the readings.']:hint;
    }else if(kind==='compare'){
      const highB=Math.max(...b);
      prompt=['甲、乙兩組的最大值相差多少？','How far apart are the two group maxima?'];
      hint=['兩組各自找有葉的最大莖。左邊哪一片葉離莖最遠？','Find the highest occupied stem on each side. Which left leaf is furthest from the stem?'];
      answer=Math.abs(hi-highB);
      solutionHtml=u=>u.math('A　'+key(hi)+' → '+hi+' '+unit)+u.math('B　'+key(highB)+' → '+highB+' '+unit)+
        u.math(Math.max(hi,highB)+' − '+Math.min(hi,highB)+' = '+answer+' '+unit);
      diagnose=n=>n<0?['求相差多少，用較大值減去較小值。','Subtract the smaller maximum from the larger one.']:hint;
    }else if(kind==='percent'){
      const ok=x=>less?x<target:x>target;
      const count=a.filter(ok).length;
      prompt=[(less?'少於':'多於')+target+' '+unit+' 的紀錄佔全部的百分之幾？',
        'What percentage of the observations are '+(less?'below ':'above ')+target+' '+unit+'?'];
      hint=['標出符合條件的葉，再找全圖的紀錄總數。','Mark the matching leaves and count all observations in the diagram.'];
      answer=100*count/a.length;
      answerUnit=['%','%'];
      solutionHtml=u=>u.t('不計剛好等於 '+target+' '+unit+' 的 '+freq+' 筆。符合條件的數值如下。',
        'Exclude the '+freq+' observations equal to '+target+' '+unit+'. The qualifying values are shown below.')+
        u.math(sorted(a.filter(ok)).join(', ')+' '+unit)+u.math(math.fraction(count,a.length)+' × 100% = '+answer+'%');
      diagnose=n=>n===100*(count+freq)/a.length ?
        ['界線上有相同的葉。「'+(less?'少於':'多於')+'」包含剛好等於界線的紀錄嗎？',
          'Several leaves lie on the boundary. Does “'+(less?'below':'above')+'” include equality?']:
        n===count ? ['還要把筆數換成佔全部的百分率。','Convert the count into a percentage of all observations.']:hint;
    }else throw Error('Unknown stem-and-leaf question');

    function parse(raw){
      let text=String(raw).normalize('NFKC').trim();
      if(kind==='percent')text=text.replace(/%$/,'');
      else if(answerUnit[0]===unit)text=text.replace(new RegExp(unit+'$'),'');
      return numbers.parse(text);
    }
    return {facts, prompt, hint, answer:String(answer), retry:true,
      solutionHtml:u=>'<div data-leaf-solution>'+solutionHtml(u)+'</div>',
      figure:u=>diagram(u,facts), mountAnswer:responses(answerUnit,facts),
      grade:raw=>numbers.same(parse(raw),numbers.frac(answer)),
      diagnose(raw){
        const f=parse(raw);
        return f?diagnose(Number(f[0])/Number(f[1])):['請填寫數值，並檢查單位。','Enter a number and check the unit.'];
      }
    };
  }

  chapter.sections[4].practice=(random,level)=>build(random,levels[level][Math.floor(random()*levels[level].length)]);
  if(typeof module!=='undefined'&&module.exports)module.exports={levels,build};
})(globalThis);
