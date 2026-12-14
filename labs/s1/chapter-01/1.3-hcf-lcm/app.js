(() => {
  const {lesson, T} = S1FoundationUI;
  const M = CommonModel, N = SchoolNumbers, R = MathRenderer;
  const host = document.createElement('section');
  host.className = 'foundation-model lab-panel lab-workspace common';
  lesson.append(host);

  const examples = [[12,18,24],[12,18,30],[8,12,15],[7,11],[18,27],[18,30,66],[18,30,60],[15,26]];
  const initial = (index=0) => ({
    index, values: [...examples[index]], count: examples[index].length,
    mode: 'lcm', path: [], candidate: 1, saved: null, time: 0
  });
  let s = initial(), view = 'division', step = 0, showAll = false, showBest = false;
  let witnesses = new Set(), selected = null, notice = null, dragging, editing;
  const past = [], future = [];
  const ns = () => s.values.slice(0,s.count).map(Number);
  const hcf = () => s.mode === 'hcf';
  const goal = () => hcf() ? 'H.C.F.' : 'L.C.M.';
  const answer = () => hcf() ? N.hcf(ns()) : N.lcm(ns());
  const valid = (n,max) => /^\d+$/.test(n) && +n >= 1 && +n <= max;
  const cap = 2000000;

  const btn = (k,label,attrs='') => `<button type="button" data-model="${k}" ${attrs}>${label}</button>`;
  const math = x => `<span class="math">${x}</span>`;
  const summary = () => math(goal()+' = '+answer());
  const product = list => list.join(' × ') || '1';
  const option = (key, choices, value, title) => `<select data-parameter="${key}" aria-label="${title}">
    ${choices.map(([v,t]) => `<option value="${v}" ${value==v?'selected':''}>${t}</option>`).join('')}</select>`;
  const input = (key,label,n) => `<input inputmode="numeric" type="text" data-parameter="${key}"
    ${key==='candidate'?'data-candidate':''} aria-label="${label}" maxlength="20" value="${R.escape(n)}">`;

  function conceal() {
    step = 0;
    showAll = showBest = false;
    witnesses.clear();
  }
  function save(before) {
    past.push(before);
    if(past.length > 100) past.shift();
    future.length = 0;
  }
  function edit(change) {
    save(structuredClone(s));
    change();
    selected = notice = null;
    render();
  }
  function restore(from,to) {
    if(!from.length) return;
    to.push(s);
    const old = s;
    s = from.pop();
    if(hcf() && view === 'cycle') view = 'matching';
    if(old.mode !== s.mode || old.count !== s.count) conceal();
    selected = notice = null;
    render();
  }
  function instructions() {
    if(view === 'cycle') return s.count === 2 ? T('兩行何時再一起到站？','When do both events return together?') : T('兩行同時到站，第三行也到了嗎？','Do all three events repeat together?');
    if(view === 'matching') return hcf()
      ? T('每個數都能分完，還能再加一個質因數嗎？','If this divides every number, can we add a factor?')
      : T('每個數都能整除它，還能拿走一個質因數嗎？','If this is a common multiple, can we remove a factor?');
    return hcf() ? T('哪一欄會令這一步行不通？','Which column can rule out a divisor?')
      : T('試除 2 和 3，哪幾欄要照抄？','Try 2 and 3. Which entries carry down?');
  }
  function toolbar() {
    const views = [['division',T('短除法','Short division')],['matching',T('質因數配對','Prime factors')]];
    if(!hcf()) views.push(['cycle',T('同步週期','Cycles')]);
    return `<div class="cm-tools">
      <div class="cm-tabs">${views.map(([id,title])=>btn('view:'+id,title,`data-module="${id}" aria-pressed="${view===id}"`)).join('')}</div>
      ${option('view',views,view,T('工作區','Workspace'))}
      <div class="cm-history">${btn('example',T('換例','New example'))}
      ${btn('undo',T('復原','Undo'))}${btn('redo',T('重做','Redo'))}${btn('reset',T('重設','Reset'))}</div>
    </div>
    <div class="cm-tools">
      <h2>${instructions()}</h2>
      <div class="cm-inputs">
        ${option('mode',[['hcf','H.C.F.'],['lcm','L.C.M.']],s.mode,T('目標','Goal'))}
        ${option('count',[[2,T('兩數','Two')],[3,T('三數','Three')]],s.count,T('數目','Inputs'))}
        ${s.values.slice(0,s.count).map((v,i)=>input('abc'[i],T('原數','Number')+' '+(i+1),v)).join('')}
      </div>
    </div>`;
  }
  function powers() {
    return ns().map(n=>`<div>${n===1?T('1 沒有質因數','1 has no prime factors'):math(n+' = '+product(N.primes(n)))}</div>`).join('');
  }
  function reveal() {
    const next = step === 1 ? T('揭示答案','Reveal answer') :
      view==='cycle' ? T('標示首次重合','Mark first return') : T('展示質因數','Show prime factors');
    return `<div class="cm-reveals">
      ${step<2 && !showBest ? btn('reveal',next,'class="primary"') : ''}
      ${step || showAll || showBest || witnesses.size ? btn('conceal',T('收起證據','Conceal')):''}
    </div>`;
  }
  function tray(kind) {
    const card = p => btn(kind+':'+p, p, `class="term-card" data-object="${kind}:${p}" aria-pressed="${selected===p}"`);
    return `<div class="cm-tray">${M.primes.slice(0,11).map(card).join('')}</div>
      <details data-primes><summary>${T('其他質數','More primes')}</summary>
      <div class="cm-tray">${M.primes.slice(11).map(card).join('')}</div></details>`;
  }
  const board = (scene,side) => `<div class="cm-grid">
    <div class="cm-scene">${scene}</div>
    <div class="cm-side">${side}</div></div>`;
  const rowValues = (row, remainders=[]) => row.map((v,i)=>
    `<span ${remainders[i]?'class="copied"':''}>${v}${remainders[i]?`<small>${T('照抄','carry')}</small>`:''}</span>`).join('');
  function preview(p, row) {
    if(!p) return '';
    const trial = M.trial(row,p,hcf());
    return `<div class="cm-row math cm-trial ${trial.valid?'':'invalid'}">
      <span>${trial.valid?'↓':'×'}</span>${trial.next.map((v,i)=>`<span>${v}
        <small>${!trial.remainders[i]?'÷ '+p:trial.valid?T('照抄','carry'):T('餘 ','rem. ')+trial.remainders[i]}</small>
      </span>`).join('')}</div>`;
  }
  function division() {
    const {steps,row,left,next} = M.division(ns(),s.path,hcf());
    const target = 'divide-row';
    const history = steps.map(({p,row},i)=>`<div class="cm-row cm-step math">
      <span>${p}</span>${rowValues(row, steps[i-1]?.remainders)}</div>`).join('');
    const active = btn(target, `<span class="cm-slot">${selected||'?'}</span>${rowValues(row,steps.at(-1)?.remainders)}`,
      `class="cm-row cm-active math" data-receiver="${target}" aria-label="${T('試除','Try divisor')} ${row.join(', ')}"`);
    const help = T('拖一張質數卡到虛線行，或先選卡再按該行。','Drag a prime onto the dashed row or tap a prime and then the row.');
    const rule = hcf()
      ? T('每一欄都能整除才可取出這個質因數。','The prime must divide every entry.')
      : T('至少兩欄能整除，其餘的照抄。','Divide at least two entries. Carry the others down.');
    const parts = next ? M.inventory(ns(),1,hcf()).flatMap(c=>Array(c.needed).fill(c.p)) :
      s.path.concat(hcf()?[]:row.filter(n=>n!==1));
    const evidence = step>=2 ? `<div class="cm-proof">
      ${next ? T('短除尚未完成。以下由原數的質因數求得。','The ladder is unfinished. Using the original prime factors gives') :
        hcf()?T('已取盡共同質因數，乘左列。','No shared prime remains. Multiply the left column.') :
        T('末行各數兩兩互質，乘左列和末行。','The bottom entries are pairwise coprime. Multiply the left column and the bottom row.')}
      <div class="math">${goal()} = ${answer()}${parts.length>1?' = '+product(parts):''}</div>
      ${hcf()?T('公因數','Common factors')+'　'+N.factors(answer()).join(', '):
        T('首三個正公倍數','First three positive common multiples')+'　'+[1,2,3].map(k=>k*answer()).join(', ')}
      </div>`:'';
    return board(`<div class="cm-ladder" style="--count:${s.count}">
        ${history}${active}<div data-preview>${preview(selected,row)}</div>
      </div>
      ${s.path.length ? `<div class="cm-product">${T('左列積','Left product')}　${math((s.path.length>1?product(s.path)+' = ':'')+left)}</div>`:''}
      <div class="cm-status" role="status">${notice?.()||''}</div>`,
      `<p>${help}</p>${tray('divide')}
      <div class="cm-reveals">${btn('next',T('示範一步','Show a step'),next?'':'disabled')}${reveal()}</div>
      ${evidence}${step ? `<div class="cm-proof">${powers()}${rule}</div>`:''}`);
  }

  function matrix() {
    const cols = M.inventory(ns(),+s.candidate,hcf());
    if(!cols.length) return T('各數均為 1，沒有質因數。','All numbers are 1, with no prime factors.');
    const copies = k => `<b>${k}</b><i style="--copies:${k}"></i>`;
    const line = (name,fn,kind='') => `<tr class="${kind}"><th>${name}</th>${cols.map(fn).join('')}</tr>`;
    return `<div class="cm-matrix"><table>
      <thead>${line(T('質數','Prime'),c=>`<th>${c.p}</th>`)}</thead>
      <tbody>${ns().map((v,i)=>line(v,c=>`<td class="${showBest && c.copies[i]===c.needed?'limit':''}">${copies(c.copies[i])}</td>`)).join('')}
      ${line(T('候選','Trial')+' '+Number(s.candidate),c=>`<td>${copies(c.current)}</td>`,'cm-own')}
      ${showBest?line(hcf()?T('最少','Min'):T('最多','Max'),c=>`<td>${c.needed}</td>`,'cm-limits'):''}
      </tbody></table></div>`;
  }
  function checkLine({a,b,q,r,n},i) {
    const open = showAll || witnesses.has(i);
    return `<div class="cm-check">${btn('witness:'+i,math(n),`aria-pressed="${open}" aria-label="${T('檢查第','Check row ')}${i+1} ${n}"`)}
      <div>${math(open ? a+' = '+b+' × '+q+(r?' + '+r:'') : a+' ÷ '+b+' = ?')}
        ${open ? `<span class="${r?'cm-rem':'good'}">${T('餘 ','remainder ')}${r}</span>
          <div class="cm-strip" style="--rem:${100*r/b}%" aria-hidden="true"></div>`:''}
      </div></div>`;
  }
  function matching() {
    const c = +s.candidate, checks = M.witnesses(ns(),c,hcf());
    const common = checks.every(t=>!t.r);
    const factors = N.primes(c);
    const pool = factors.map(p=>btn('factor-out:'+p,'÷ '+p,`class="term-card" aria-label="${T('移走一個','Remove one')} ${p}"`)).join('');
    const diff = showBest && M.inventory(ns(),c,hcf()).find(x=>x.current!==x.needed);
    const correction = !diff ? '' : diff.current>diff.needed
      ? T(`多取了 ${diff.current-diff.needed} 個 ${diff.p}。`,`Extra copies of ${diff.p} · ${diff.current-diff.needed}.`)
      : T(`還欠 ${diff.needed-diff.current} 個 ${diff.p}。`,`Missing copies of ${diff.p} · ${diff.needed-diff.current}.`);
    const evidence = showBest ? `<div class="cm-proof" data-optimal-result>
      ${hcf()?T('每種質數最多能取各行中最少的份數。','For each prime, at most the smallest count is common to every row.'):
        T('每種質數至少要覆蓋各行中最多的份數。','For each prime, cover the largest count among all rows.')}
      <div>${summary()}　${correction}</div></div>`:'';
    return board(`<div class="cm-collection">
        <div class="cm-target" data-model="factor-match" data-receiver="factor-match">
          ${factors.length?math((factors.length>1?product(factors)+' = ':'')+c):T('放入質因數','Drop a prime here')}
        </div>
        <div class="cm-factors">${pool}</div>
      </div>
      <div class="cm-status" role="status">${notice?.()||''}</div>
      ${evidence}<div class="cm-checks">${checks.map(checkLine).join('')}</div>
      <div class="cm-reveals">
        ${btn('check-common',showAll?T('隱藏商餘','Hide checks'):T('逐行驗算','Check all'),`aria-pressed="${showAll}"`)}
        ${showAll && common ? btn('keep-candidate',T('保留此數','Keep candidate')):''}
        ${btn('optimal',showBest?T('收起最佳值','Hide optimum'):T('為何最高或最小？','Why the highest or lowest?'),`aria-pressed="${showBest}"`)}
      </div>
      ${showAll?`<div class="${common?'good':'wrong'}" data-common-result>${common?T('每一數均通過。','Every input passes.'):
        T('仍有餘數。','At least one remainder is nonzero.')}</div>`:''}
      ${s.saved!==null ? `<div class="cm-saved">${T('上次保留','Saved')}　${math(s.saved+' '+(s.saved<c?'&lt;':s.saved>c?'&gt;':'=')+' '+c)}　${T('現時','Now')}</div>`:''}
      `,
      `<p>${T('拖或按質數卡乘入一份。按下除法卡移走一份。','Drag or tap a prime to multiply. Tap a division card to remove one copy.')}</p>
        ${tray('match')}${reveal()}
        ${step || showBest ? matrix():''}`);
  }
  function cycles() {
    const {first,end,sampled} = M.timeline(ns());
    const x = t => 45 + 660 * t / end;
    const y = i => 32 + 55*i;
    const t = +s.time;
    const rows = M.witnesses(ns(),t,false);
    const diagram = rows.map(({n,r},i)=>{
      const stride = Math.max(1,Math.ceil(end/(80*n))) * n;
      return `<text x="3" y="${y(i)+8}" class="cm-period">${n}</text>
        <line x1="45" x2="705" y1="${y(i)}" y2="${y(i)}"/>
        ${Array.from({length:Math.floor(end/stride)+1},(_,k)=>`<circle cx="${x(k*stride)}" cy="${y(i)}" r="5"/>`).join('')}
        ${step?`<circle data-cycle-coincidence cx="${x(first)}" cy="${y(i)}" r="10"/>`:''}
        <circle class="cm-now ${!r?'hit':''}" cx="${x(t)}" cy="${y(i)}" r="8"/>`;
    }).join('');
    const bottom = y(rows.length)-25;
    const axis = Array.from({length:6},(_,k)=>end>=10000 && k>0 && k<5 ? '' : `<text x="${x(k*end/5)}" y="${bottom+26}" text-anchor="${k===5 && end>=10000?'end':'middle'}">${k*end/5}</text>`).join('');
    return board(`<div class="cm-track">
        <svg viewBox="0 0 770 ${bottom+38}" aria-hidden="true">
          <line class="ruler" x1="${x(t)}" x2="${x(t)}" y1="3" y2="${bottom-9}"/>${diagram}${axis}
        </svg>
        <input type="range" data-cursor min="0" max="${end}" value="${t}" aria-label="${T('時間游標','Time cursor')}">
      </div>
      ${sampled?`<div class="tag">${T('刻度較密，圖中只標出部分事件。','Dense events are sampled. The cursor is exact.')}</div>`:''}
      <div class="cm-status">${!t?T('0 是共同起點。','Zero is the shared start.'):
        rows.every(v=>!v.r)?T('全都到站。是否第一次？','All coincide. Is this the first time?'):T('還有哪行未到？','Which row has not arrived?')}</div>
      ${step===2 ? `<div class="cm-proof">${T('首次再次同時出現','First positive coincidence')}　${summary()}</div>`:''}`,
      `<p>${T('拖動游標，讀出每行的完整週期和餘時。','Slide the cursor. Read full cycles and the time left over.')}</p>
      ${rows.map(({n,q,r})=>`<div class="cm-time ${r?'':'hit'}">${math(t+' = '+n+' × '+q+' + '+r)} ${r?T('餘 ','rem. ')+r:t?T('到站','Hit'):T('起點','Start')}</div>`).join('')}
      ${reveal()}`);
  }

  function render(keepField=false) {
    const open = host.querySelector('[data-primes]')?.open;
    if(!keepField) {
      const focus = document.activeElement?.dataset;
      const extra = view==='matching' ? `<label class="cm-entry">${T('候選數','Candidate')} ${input('candidate',T('候選數','Candidate'),s.candidate)}</label>`
        : view==='cycle'?`<label class="cm-entry">${T('時刻','Time')} ${input('time',T('時刻','Time'),s.time)}</label>`:'';
      host.innerHTML = toolbar()+extra+'<div class="cm-content"></div>';
      updateContent();
      const selector = focus?.model ? `[data-model="${focus.model}"]` : focus?.parameter ? `[data-parameter="${focus.parameter}"]` : focus?.cursor!==undefined ? '[data-cursor]' : null;
      if(selector) host.querySelector(selector)?.focus({preventScroll:true});
    } else updateContent();
    const more = host.querySelector('[data-primes]');
    if(more && open) more.open = true;
  }
  function updateContent() {
    host.querySelector('[data-model=undo]').disabled = !past.length;
    host.querySelector('[data-model=redo]').disabled = !future.length;
    let issue = '';
    if(!s.values.slice(0,s.count).every(n=>valid(n,100))) issue = T('原數須為 1 至 100 的整數。','Enter whole numbers from 1 to 100.');
    else if(view==='matching'&&!valid(s.candidate,cap)) issue = T('候選數須為 1 至 2 000 000 的整數。','Enter a whole number from 1 to 2,000,000.');
    else if(view==='cycle' && (!/^\d+$/.test(s.time) || +s.time>M.timeline(ns()).end)) {
      const end = M.timeline(ns()).end;
      issue = T('請輸入 0 至 '+end+' 的整數。','Enter a whole number from 0 to '+end+'.');
    }
    host.querySelector('.cm-content').innerHTML = issue ? `<output class="wrong">${issue}</output>` :
      ({division,matching,cycle:cycles})[view]();
  }

  function divide(p) {
    const {row} = M.division(ns(),s.path,hcf());
    const {valid,remainders} = M.trial(row,p,hcf());
    if(valid) return edit(()=>s.path.push(p));
    const i = remainders.findIndex(r=>r);
    selected = p;
    notice = ()=>T(`${row[i]} 除以 ${p} 餘 ${remainders[i]}。`,`${row[i]} ÷ ${p} leaves ${remainders[i]}. `)+
      (hcf()?T('每欄都要除盡。','The divisor must divide every entry.'):T('可除盡的欄少於兩欄。','Fewer than two entries divide exactly.'));
    render();
  }
  function changeCandidate(p,remove=false) {
    const c = remove ? +s.candidate/p : +s.candidate*p;
    if(valid(c,cap)) return edit(()=>s.candidate=c);
    notice = ()=>T('超出 2 000 000。','This exceeds 2,000,000.');
    render();
  }

  const accepts = (key,to) => (key.startsWith('divide:') && to==='divide-row') ||
    (key.startsWith('match:') && to==='factor-match');
  const abortCard=AlgebraDrag.connect(host, {
    target: accepts,
    drop(key,to) {
      if(!accepts(key,to)) return;
      const p = +key.split(':')[1];
      if(to==='divide-row') divide(p);
      else changeCandidate(p);
    }
  });
  function previewDrag() {
    const previewBox = host.querySelector('[data-preview]');
    if(!previewBox) return;
    const source = host.querySelector('.drag-source');
    const p = source && host.querySelector('.cm-active.drop-active') ? +source.dataset.object.split(':')[1] : selected;
    if(previewBox.dataset.prime!==String(p)) {
      previewBox.dataset.prime = String(p);
      previewBox.innerHTML = preview(p,M.division(ns(),s.path,hcf()).row);
    }
  }
  for(const type of ['pointermove','pointercancel','pointerup','lostpointercapture']) host.addEventListener(type,previewDrag);

  function switchView(id) {
    view = id;
    selected = notice = null;
    conceal();
    render();
  }
  host.addEventListener('click',e=>{
    const b = e.target.closest('[data-model]');
    if(!b) return;
    const [key,n] = b.dataset.model.split(':');
    const p = +n;
    if(key==='factor-match') return;
    if(key==='view') return switchView(n);
    if(key==='undo') return restore(past,future);
    if(key==='redo') return restore(future,past);
    if(key==='reset') {
      host.querySelector('[data-primes]')?.removeAttribute('open');
      s = initial();
      past.length = future.length = 0;
      return switchView('division');
    }
    if(key==='example') return edit(()=>{
      s = {...initial((s.index+1)%examples.length), mode:s.mode};
      conceal();
    });
    if(key==='next') return divide(M.division(ns(),s.path,hcf()).next);
    if(key==='divide-row' && selected) return divide(selected);
    if(key==='match' || key==='factor-out') return changeCandidate(p,key==='factor-out');
    if(key==='keep-candidate') return edit(()=>s.saved=+s.candidate);
    if(key==='witness') {
      if(showAll) {
        showAll=false;
        witnesses=new Set(ns().map((_,i)=>i));
      }
      if(witnesses.has(p)) witnesses.delete(p);
      else witnesses.add(p);
    }
    if(key==='check-common') {
      showAll=!showAll;
      witnesses.clear();
    }
    if(key==='divide') selected = selected===p ? null : p;
    if(key==='optimal') {
      showBest=!showBest;
      if(step===2) step=1;
    }
    if(key==='reveal') {
      step++;
      if(view==='matching' && step===2) showBest=true;
    }
    if(key==='conceal') conceal();
    if(key==='divide') notice=null;
    if(key==='divide-row') notice=()=>T('先選一個質數。','Choose a prime first.');
    render();
  });

  function fieldChanged(e) {
    const node=e.target, key=node.dataset.parameter;
    if(!key) return;
    const value=node.value;
    if(key==='view') return switchView(value);
    const index='abc'.indexOf(key);
    if(node!==editing) {
      save(structuredClone(s));
      editing=node;
    }
    selected=notice=null;
    if(index>=0) s.values[index]=value;
    else s[key] = key==='count'?+value:value;
    if(index>=0 || key==='count' || key==='mode') {
      if(s.count===3 && s.values.length===2) s.values.push(24);
      s.path=[];
      s.saved=null;
      s.time=0;
      if(hcf() && view==='cycle') view='matching';
      if(key==='mode') conceal();
      else witnesses.clear();
      const time=host.querySelector('[data-parameter=time]');
      if(time) time.value='0';
    }
    render(node.tagName==='INPUT');
  }
  host.addEventListener('input',fieldChanged);
  host.addEventListener('focusout',()=>editing=null);
  host.addEventListener('input',e=>{
    if(!e.target.matches('[data-cursor]')) return;
    const next = +e.target.value;
    if(!dragging) save(structuredClone(s));
    s.time=next;
    host.querySelector('[data-model=undo]').disabled = !past.length;
    host.querySelector('[data-model=redo]').disabled = !future.length;
    host.querySelector('[data-parameter=time]').value=next;
    const box=host.querySelector('.cm-content');
    const holder=document.createElement('div');
    holder.innerHTML=cycles();
    for(const name of ['svg','.cm-status','.cm-side']) box.querySelector(name).replaceWith(holder.querySelector(name));
  });
  host.addEventListener('pointerdown',e=>{
    const graphic = e.target.closest('.cm-track svg');
    if((!graphic && !e.target.matches('[data-cursor]')) || e.button || !e.isPrimary) return;
    dragging={id:e.pointerId, before:structuredClone(s),bounds:graphic?.getBoundingClientRect()};
    (graphic?.parentElement || e.target).setPointerCapture(e.pointerId);
    moveCursor(e);
  });
  function moveCursor(e) {
    if(dragging?.id !== e.pointerId || !dragging.bounds) return;
    const {x,width} = dragging.bounds;
    const slider = host.querySelector('[data-cursor]');
    const fraction = (770 * (e.clientX-x) / width - 45) / 660;
    slider.value = Math.round(fraction * slider.max);
    if(+slider.value !== +s.time) slider.dispatchEvent(new Event('input',{bubbles:true}));
  }
  host.addEventListener('pointermove',moveCursor);
  function finish(e) {
    if(e.pointerId!==dragging?.id) return;
    if(e.type==='pointerup') {
      if(+s.time!==+dragging.before.time) save(dragging.before);
    } else s=dragging.before;
    dragging=null;
    render();
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture']) host.addEventListener(type,finish);
  document.addEventListener('keydown',e=>{
    if(e.key!=='Escape'||(!dragging&&!host.querySelector('.drag-source')))return;
    e.preventDefault();
    abortCard();
    if(dragging)finish({pointerId:dragging.id});
    else previewDrag();
  },true);
  document.addEventListener('foundation-language',()=>{
    abortCard();
    if(dragging) { s=dragging.before; dragging=null; }
    render();
  });
  render();
})();
