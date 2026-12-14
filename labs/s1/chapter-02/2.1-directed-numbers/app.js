(() => {
  'use strict';
  const {lesson, T} = S1FoundationUI;
  const host = document.createElement('section');
  host.className = 'foundation-model lab-panel lab-workspace directed-studio';
  lesson.append(host);

  // Keep floor numbers, grid indices and signed readings separate. Moving the
  // reference or changing tick spacing never moves a physical object.
  const initial = () => ({floor:-2, reference:0, a:-4, b:-2, unit:1});
  let state = initial(), mode = 'lift', measure = false, reading = false, descending = false;
  let undo = [], redo = [], drag = null;
  const signed = n => (n > 0 ? '+' : '') + String(n).replace('-', '−');
  const steps = (n, fn) => Array.from({length:2*n+1}, (_,i) => fn(i-n)).join('');
  const control = (key, label, attrs='') =>
    `<button type="button" data-model="${key}" ${attrs}>${label}</button>`;
  const modes = {
    lift:['升降機','Lift'],
    compare:['比較大小','Compare'],
    opposite:['相反數','Opposites']
  };
  const labels = {floor:['升降機','Lift'],reference:['起算層','Reference'],a:['A','A'],b:['B','B'],opposite:['B','B']};
  const name = key => labels[key][0] === labels[key][1] ? labels[key][0] : T(...labels[key]);
  const index = key => key === 'opposite' ? -state.a : state[key];
  const floorKey = key => key === 'floor' || key === 'reference';
  const limit = key => floorKey(key) ? 5 : 10;
  const pos = n => (n+10)*5 + '%';
  const slider = key => {
    const max = limit(key), n = index(key);
    const spoken = floorKey(key) ? signed(n) :
      T('相對零點的格數 ' + signed(n), 'Steps from zero ' + signed(n));
    return `role="slider" tabindex="0" aria-label="${name(key)}" aria-orientation="${floorKey(key)?'vertical':'horizontal'}"
      aria-valuemin="-${max}" aria-valuemax="${max}" aria-valuenow="${n}" aria-valuetext="${spoken}" data-line="${key}"`;
  };
  function toolbar() {
    const names = Object.keys(modes);
    return `<div class="directed-bar">
      <div class="directed-modes">${names.map(key=>control('mode:'+key,T(...modes[key]),
        `data-module="${key}" aria-pressed="${mode===key}"`)).join('')}</div>
      <select class="directed-mobile" data-parameter="mode" aria-label="${T('活動','Activity')}">
      ${names.map(key=>`<option value="${key}" ${mode===key?'selected':''}>${T(...modes[key])}</option>`).join('')}</select>
      <div class="directed-actions">
        ${control('example',T('換例','New example'))}
        ${control('undo',T('復原','Undo'), undo.length?'':'disabled')}
        ${control('redo',T('重做','Redo'), redo.length?'':'disabled')}
        ${control('reset',T('重設','Reset'))}
      </div></div>`;
  }
  function evidence() {
    const onLift = mode === 'lift';
    const first = onLift ? T('數層數','Count floors') : T('量距離','Measure distance');
    const second = onLift ? T('顯示讀數','Read position') :
      mode === 'compare' ? T('比較數值','Compare values') : T('顯示相反數','Reflect point');
    // Keep a direct shortcut to the reading as well as the staged reveal.
    return `<div class="directed-actions">
      ${control(measure ? 'measure' : 'reveal', first, `aria-pressed="${measure}"`)}
      ${control(measure && !reading ? 'reveal' : 'reading', second, `aria-pressed="${reading}"`)}
      ${measure || reading ? control('conceal',T('收起','Hide')) : ''}
    </div>`;
  }
  function axis(linked) {
    const unit = linked ? 1 : state.unit;
    const ticks = steps(10,n => {
      const show = n === 0 || (linked ? n%5===0 : n===unit);
      return `<span class="axis-tick ${n===0?'zero':''} ${n%unit===0?'whole':''}" style="left:${pos(n)}"></span>
        ${show?`<span class="axis-value math ${n===0?'zero':''}" style="left:${pos(n)}">${signed(n/unit)}</span>`:''}`;
    });
    return `<div class="directed-axis ${linked?'relative-axis':'point-axis'}">
      <div class="axis-rule"></div>${ticks}
      ${linked ? relativeMark() : point('a')+(mode==='compare'?point('b'):reading?point('opposite'):'')}
    </div>`;
  }
  function relativeMark() {
    if (!measure && !reading) return '';
    const offset = state.floor - state.reference;
    return `<div class="axis-measure" style="left:${pos(Math.min(0,offset))};width:${Math.abs(offset)*5}%"></div>
      <div class="relative-mark" style="left:${pos(offset)}"><span class="math">${reading?signed(offset):'?'}</span></div>`;
  }
  function point(key) {
    const n = index(key), top = key === 'a';
    return `<div class="point-rail ${top?'point-upper':'point-lower'}" data-track="${key}">
      ${measure ? `<span class="axis-measure" style="left:${pos(Math.min(0,n))};width:${Math.abs(n)*5}%"></span>` : ''}
      <span ${slider(key)} class="point-handle" style="left:${pos(n)}">
        <i>${name(key)}</i>
      </span></div>`;
  }
  function building() {
    const {floor,reference} = state;
    const levels = steps(5,row => `<div class="tower-level ${row===0?'ground':''}" style="top:${(5+row)*10}%">
      <span class="math">${row===0?'G · 0':signed(-row)}</span>
      <div class="windows"></div>
    </div>`);
    const show = (measure || reading) && floor!==reference;
    return `<div class="tower">
      <div class="tower-head">
        <span>${T('樓層','Floor')}</span><span>${name('floor')}</span><span>${name('reference')}</span>
      </div>
      <div class="building">
        ${levels}
        <div class="lift-rail" data-track="floor">
          <div class="cable" style="height:${(5-floor)*10}%"></div>
          <div class="lift-car" ${slider('floor')} style="top:${(5-floor)*10}%">
            <span><i></i><i></i></span>
          </div>
        </div>
        ${show?`<div class="tower-path ${floor>reference?'rise':'fall'}" style="top:${(5-Math.max(floor,reference))*10}%;height:${Math.abs(floor-reference)*10}%"></div>`:''}
        <div class="reference-rail" data-track="reference">
          <div class="reference-flag" ${slider('reference')} style="top:${(5-reference)*10}%"><span>0</span></div>
        </div>
      </div></div>`;
  }
  // Use the signed grid position in storage, including half-unit graduations.
  function nudge(key) {
    const n=index(key), vertical=floorKey(key);
    const decrease=vertical?T('向下移一層','Down one floor'):T('向左移一格','Left one tick');
    const increase=vertical?T('向上移一層','Up one floor'):T('向右移一格','Right one tick');
    const arrow = (amount,symbol,caption) => control('move:'+key+':'+amount,symbol,
      `aria-label="${name(key)} · ${caption}" ${Math.abs(n+amount)>limit(key)?'disabled':''}`);
    return `<div class="nudge ${key}" data-for="${key}"><strong>${name(key)}</strong>
      ${arrow(-1,vertical?'↓':'←',decrease)}
      <span class="math">${vertical?signed(n):(reading?signed(n/state.unit):'?')}</span>
      ${arrow(1,vertical?'↑':'→',increase)}</div>`;
  }
  function lift() {
    const delta=state.floor-state.reference, count=Math.abs(delta);
    const direction=delta===0 ? T('與起算層相同','At the reference level') :
      T('比起算層'+(delta>0?'高':'低')+count+'層',
        count+' floor'+(count===1?'':'s')+(delta>0?' above':' below')+' the reference');
    return `<div class="lift-layout">${building()}
      <div class="lift-side">
        <div class="nudge-row">${nudge('floor')}${nudge('reference')}</div>
        <p class="lift-help">${T('拖動升降機或橙色起算標記，也可點選同一欄的樓層。','Drag the lift or orange marker, or tap a floor in its column.')}</p>
        <div class="relative-panel">
          <h3>${T('相對起算層的位置','Position from the reference')}</h3>
          ${axis(true)}
          <div class="direction-key"><span>${T('下方','Below')} −</span><span>+ ${T('上方','Above')}</span></div>
        </div>
        ${evidence()}
        <div class="directed-result" aria-live="polite">
          ${reading?`<strong class="math" data-position>${signed(delta)}</strong>`:''}
          ${reading || measure?direction:T('以橙色標記為 0。升降機在它上方、下方，還是同一層？','Take the orange marker as zero. Is the lift above, below or level with it?')}
          ${reading && !delta?`<div>${T('0 非正非負，也是偶數。','Zero is neither positive nor negative. It is even.')}</div>`:''}
        </div>
      </div></div>`;
  }
  function readings() {
    const a=state.a/state.unit, b=index(mode==='compare'?'b':'opposite')/state.unit;
    const zero = T('0 的相反數仍是 0。','Zero is its own opposite.');
    const equal = T('兩點重合，數值相同。','Both points have the same value.');
    const comparison = a===b ? (a===0?zero:equal) :
      Math.abs(a)===Math.abs(b) ? T('兩點分居零的兩側，距零相等，互為相反數。','The points are equally far from zero on opposite sides. They are opposites.') :
      T('較右的點代表較大的數。','The point farther right represents the greater number.');
    const ordered = [0,a,b].sort((x,y)=>descending?y-x:x-y);
    const chain = ordered.map((v,i)=>(i===0?'':v===ordered[i-1]?' = ':descending?' &gt; ':' &lt; ')+signed(v)).join('');
    const pair = a===b?' = ':a>b?' &gt; ':' &lt; ';
    const parity = n => !Number.isInteger(n)?T('非整數','not an integer'):
      n%2===0?T('偶數','even'):T('奇數','odd');
    return `<div class="point-evidence" aria-live="polite">
      ${measure?`<div class="distance-readout">${T('到零的距離','Distance to zero')}
        <span class="math">A → ${Math.abs(a)}</span>
        ${mode==='compare'||reading?`<span class="math">B → ${Math.abs(b)}</span>`:''}</div>`:''}
      ${reading?`<div class="directed-result"><strong class="math" data-comparison>${signed(a)}${pair}${signed(b)}</strong>${comparison}</div>
        ${mode==='compare'?`<div class="ordering">
          ${control('order',descending?T('降序','Descending'):T('升序','Ascending'),'aria-pressed="'+descending+'"')}
          <span class="math">${chain}</span>
          <span class="parity">A · ${parity(a)}　B · ${parity(b)}</span></div>`:''}`:''}
    </div>`;
  }
  function line() {
    return `<div class="point-controls">
      <div class="nudge-row">${nudge('a')}${mode==='compare'?nudge('b'):''}</div>
      <div class="directed-actions"><span>${T('每單位','Per unit')}</span>
        ${[1,2].map(n=>control('unit:'+n,T(n+' 格',n+' interval'+(n>1?'s':'')),`aria-pressed="${state.unit===n}"`)).join('')}
      </div>
    </div>
    <div class="point-panel">${axis(false)}</div>
    <div class="point-controls">${evidence()}
      <span class="lift-help">${T('拖動字母，或點選同一行的新位置。','Drag a letter or tap its row at a new location.')}</span>
    </div>${readings()}`;
  }
  function render(focusKey) {
    const title = mode === 'lift' ? T('升降機不動，只改起算層，讀數能由負變正嗎？','Can the reading change from negative to positive without moving the lift?') :
      mode === 'compare'?T('哪個數較大？哪個離零較遠？','Which value is greater? Which point is farther from zero?') :
      T('A 的相反數應放在哪裏？','Where does the opposite of A belong?');
    host.innerHTML = toolbar() + `<h2>${title}</h2>` + (mode==='lift'?lift():line());
    if(focusKey) host.querySelector(focusKey)?.focus({preventScroll:true});
  }
  function save(old) {
    undo.push(old);
    if(undo.length>80)undo.shift();
    redo=[];
  }
  function reposition(key,n) {
    n=Math.round(Math.max(-limit(key),Math.min(limit(key),n)));
    state=key==='opposite'?{...state,a:-n}:{...state,[key]:n};
  }
  function switchMode(key,focus) {
    if(!Object.hasOwn(modes,key) || mode===key) return;
    cancel();
    mode=key;
    measure=reading=descending=false;
    undo=[];redo=[];
    render(focus);
  }
  host.addEventListener('input',e=>{
    if(e.target.dataset.parameter==='mode') switchMode(e.target.value,'[data-parameter=mode]');
  });
  host.addEventListener('click',e=>{
    if(drag)return;
    const key=e.target.closest('[data-model]')?.dataset.model;
    if(!key)return;
    const [action,arg,direction]=key.split(':');
    let focus='[data-model="'+key+'"]';
    switch(action){
      case 'mode': return switchMode(arg,focus);
      case 'measure': measure=!measure;break;
      case 'reading': reading=!reading;break;
      case 'reveal': if(measure)reading=true;else measure=true;break;
      case 'conceal': measure=reading=false;break;
      case 'move': save(state);reposition(arg,index(arg)+Number(direction));break;
      case 'order': descending=!descending;break;
      case 'unit': if(state.unit!==Number(arg)){save(state);state={...state,unit:Number(arg)};}break;
      case 'undo': if(undo.length){redo.push(state);state=undo.pop();}break;
      case 'redo': if(redo.length){undo.push(state);state=redo.pop();}break;
      case 'reset':
        state=initial();undo=[];redo=[];measure=reading=descending=false;break;
      case 'example':
        save(state);
        if(mode==='lift')state={...state,floor:(state.floor+8)%11-5,reference:(state.reference+12)%11-5};
        else state={...state,a:(state.a+17)%21-10,b:(state.b+22)%21-10};
        measure=reading=false;break;
    }
    if(action==='reveal')focus=reading?'[data-model="reading"]':'[data-model="measure"]';
    if(action==='conceal')focus='[data-model="reveal"]';
    render(focus);
  });

  // Pointer capture need not imply keyboard focus, especially on a touch screen.
  document.addEventListener('keydown',e=>{
    if(drag && e.key==='Escape'){e.preventDefault();cancel();}
  },true);
  host.addEventListener('keydown',e=>{
    const key=e.target.dataset.line;
    if(!key||drag)return;
    const n=index(key), max=limit(key);
    const value={ArrowUp:n+1,ArrowRight:n+1,ArrowDown:n-1,ArrowLeft:n-1,Home:-max,End:max}[e.key];
    if(value===undefined)return;
    e.preventDefault();
    if(value===n||Math.abs(value)>max)return;
    save(state);reposition(key,value);render('[data-line="'+key+'"]');
  });
  function move(e) {
    const {key,rect,offset}=drag;
    const n=floorKey(key) ? 5-(e.clientY-rect.top-offset)*10/rect.height :
      (e.clientX-rect.left-offset)*20/rect.width-10;
    const next=Math.max(-limit(key),Math.min(limit(key),Math.round(n)));
    if(next!==index(key)){reposition(key,next);render();}
  }
  host.addEventListener('pointerdown',e=>{
    const track=e.target.closest('[data-track]');
    if(!track||drag||!e.isPrimary||e.button!==0)return;
    e.preventDefault();
    const key=track.dataset.track, rect=track.getBoundingClientRect();
    const grab=e.target.closest('[data-line]');
    const offset=grab?(floorKey(key)?e.clientY-rect.top-(5-index(key))*rect.height/10:
      e.clientX-rect.left-(index(key)+10)*rect.width/20):0;
    host.setPointerCapture(e.pointerId);
    drag={key,id:e.pointerId,rect,offset,old:state};
    move(e);
  });
  host.addEventListener('pointermove',e=>{if(e.pointerId===drag?.id)move(e);});
  function cancel() {
    if(!drag)return;
    const {id,old}=drag;
    drag=null;
    if(host.hasPointerCapture(id))host.releasePointerCapture(id);
    state=old;render();
  }
  host.addEventListener('pointerup',e=>{
    if(e.pointerId!==drag?.id)return;
    const {key,rect,old}=drag, tolerance=28;
    if(e.clientX<rect.left-tolerance||e.clientX>rect.right+tolerance||
       e.clientY<rect.top-tolerance||e.clientY>rect.bottom+tolerance) return cancel();
    move(e);
    drag=null;
    if(state.a!==old.a||state.b!==old.b||state.floor!==old.floor||state.reference!==old.reference)save(old);
    render('[data-line="'+key+'"]');
  });
  for(const event of ['pointercancel','lostpointercapture'])host.addEventListener(event,e=>{if((event!=='lostpointercapture'||e.target===host)&&e.pointerId===drag?.id)cancel()});
  document.addEventListener('foundation-language',()=>{cancel();render();});
  render();
})();
