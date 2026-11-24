/* Teaching interactions: state → mathematics → geometry / values / explanations. */
(() => {
  'use strict';
  const M=VolumeModel,G=VolumeGeometry,$=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
  const defaults={a:{length:3,width:4,layers:2,target:5,isolate:0},b:{V:60,B:20,h:3,shape:'rectangle',lock:true},c:{base:8,altitude:5,height:7,showT:true,showH:true,mistake:false},d:{a:3,b:2,depth:5,A:10,capacity:8,progress:0}};
  const copy=x=>JSON.parse(JSON.stringify(x));
  const s={...copy(defaults),manualHide:false,panel:'a',lang:read('mathLabLanguage')||'zh',reveal:false,classroom:false,prediction:'',predResult:null,samples:[],comparisons:[],transferPrediction:'',transferResult:null,error:'',level:'foundation',q:null,raw:'',result:null,hint:0,score:0,answered:false};
  if(!['zh','en','bi'].includes(s.lang))s.lang='zh';
  let animation=null,spin=null;
  function read(k){try{return localStorage.getItem(k);}catch{return null;}}
  const T=(zh,en)=>s.lang==='zh'?zh:s.lang==='en'?en:`${zh} / ${en}`;
  const f=n=>Number(n.toFixed(3)).toLocaleString(s.lang==='en'?'en-HK':'zh-HK',{maximumFractionDigits:3});
  const rel=n=>Math.abs(n-Number(n.toFixed(3)))>1e-8?'≈':'=';
  const frac=(a,b)=>`<span class="frac"><span>${a}</span><span>${b}</span></span>`;
  const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const names=()=>[T('層積與公式','Layers & formula'),T('同體積，不同形狀','Same volume, different shapes'),T('分清兩種高度','The two heights'),T('轉移與體積守恆','Transfer & conservation')];
  function field(path,label,min,max,step=1,unit='cm'){
    const [p,k]=path.split('.'),v=s[p][k],id=path.replace('.','-');
    return `<div class="field"><label for="${id}-number">${label}${unit?` (${unit})`:''}</label><div class="input-pair"><input type="range" aria-label="${label}" data-param="${path}" min="${min}" max="${max}" step="${step}" value="${v}"><input id="${id}-number" type="number" data-param="${path}" min="${min}" max="${max}" step="${step}" value="${v}"></div></div>`;
  }
  function svg(id,label,small=false){return `<svg id="${id}" class="solid" tabindex="0" role="img" aria-label="${label}" ${small?'viewBox="0 0 360 370"':'viewBox="0 0 760 460"'}></svg>`;}
  function view(id){return `<div class="view-tools"><button data-view="${id}" data-action="out" aria-label="${T('縮小','Zoom out')}">−</button><button data-view="${id}" data-action="home">${T('重設視角','Reset view')}</button><button data-view="${id}" data-action="in" aria-label="${T('放大','Zoom in')}">＋</button></div>`;}
  function gestures(){return `<p class="gesture">${T('拖曳旋轉 · 滾輪／雙指縮放 · 方向鍵旋轉，Home 重設','Drag to rotate · wheel / pinch to zoom · arrow keys rotate, Home resets')}</p>`;}
  function btn(action,zh,en,cls=''){return `<button class="${cls}" data-action="${action}">${T(zh,en)}</button>`;}
  function metric(label,value){return `<div class="metric"><span>${label}</span><strong>${value}</strong></div>`;}
  function panel(id,title,subtitle,visual,settings,task){return `<section id="panel-${id}" class="panel ${s.panel===id?'active':''}" aria-label="${title}"><div class="workspace"><div class="heading"><h2>${title}</h2><p>${subtitle}</p></div><div class="lab-grid"><div class="visual">${visual}</div><aside class="settings">${settings}</aside></div><div class="task">${task}</div></div></section>`;}
  function build(){
    const y=window.scrollY;
    document.documentElement.lang=s.lang==='en'?'en':'zh-Hant';document.title=T('S1 5.3｜稜柱體積探索','S1 5.3 | Discover Prism Volume');
    $('#app').innerHTML=`<header><a class="brand" href="../../../../index.html">Math Learning Hub<small>${T('返回課程導航','Return to curriculum')}</small></a><div class="languages" role="group" aria-label="Language">${[['zh','繁中'],['en','English'],['bi','中英']].map(([l,t])=>`<button data-language="${l}" class="${s.lang===l?'active':''}" aria-pressed="${s.lang===l}">${t}</button>`).join('')}</div></header><main><p class="eyebrow">S1 · CHAPTER 05 · SECTION 5.3</p><h1>${T('體積，從一層開始','Volume begins with a layer')}</h1><p class="intro">${T('改變尺寸、比較形狀、先預測再驗證。找出底面積與柱高怎樣共同決定體積。','Change dimensions, compare shapes, predict and verify. Discover how base area and prism height determine volume together.')}</p><label class="checkline teacher"><input id="classroom" type="checkbox" ${s.classroom?'checked':''}>${T('課堂展示：隱藏計算結果，按「揭示」才顯示','Classroom display: hide calculated results until Reveal')}</label><nav class="tabs" aria-label="${T('概念探索','Concept exploration')}">${names().map((n,i)=>`<button data-panel="${'abcd'[i]}" class="${s.panel==='abcd'[i]?'active':''}" aria-pressed="${s.panel==='abcd'[i]}">${n}</button>`).join('')}</nav><div id="input-error" class="error" role="alert"></div>
    ${panel('a',T('增加一層，增加多少？','What does one extra layer add?'),T('先建立立體，再預測指定層數的總量。','Build a solid, then predict the total for a target number of layers.'),svg('stack',T('單位立方體模型','Unit-cube model'))+view('stack')+gestures()+`<div id="layer-summary" class="note"></div>`,field('a.length',T('底長','Base length'),1,6)+field('a.width',T('底闊','Base width'),1,6)+field('a.layers',T('目前層數','Current layers'),1,8,1,'')+field('a.target',T('預測目標層數','Target layers'),1,8,1,'')+`<label for="isolate">${T('觀察哪一層？','Which layer to inspect?')}</label><select id="isolate"></select><div class="metrics" id="a-metrics"></div><div id="a-equation" class="equation"></div>`+btn('reveal','揭示／隱藏結果','Reveal / hide results')+`<p class="help">${T('每粒是 1 cm³。隔離一層只改變視野，不會移除立方體。','Each cube is 1 cm³. Isolating a layer changes visibility, not the solid.')}</p>`,`<h3 id="prediction-question"></h3><div class="task-row"><label for="predict">${T('我的預測','My prediction')} (cm³)</label><input id="predict" type="number" min="0" value="${esc(s.prediction)}">${btn('predict','提交並逐層驗證','Submit & build','primary')}${btn('pause','暫停動畫','Pause animation')}${btn('reset-a','重設模型','Reset model')}</div><p id="prediction-result" class="status" aria-live="polite"></p><div class="actions">${btn('record-a','記錄這組尺寸','Record dimensions')}${btn('clear-a','清除記錄','Clear records')}</div><div id="a-samples" class="sample-wrap"></div><p class="note">${T('整數尺寸可數完整立方體。對連續尺寸，每一薄層的體積為 B × 厚度；均勻截面各層相加仍是 B × 總高度。','Whole cubes explain integer dimensions. For continuous dimensions, a thin layer has volume B × thickness; uniform layers sum to B × total height.')}</p>`)}
    ${panel('b',T('底面積較大，體積一定較大？','Does a larger base always mean more volume?'),T('兩個模型共用相同比例及視角；比較數值，也比較實際尺寸。','Both models share scale and camera. Compare values and actual dimensions.'),`<div class="comparison"><figure><figcaption>${T('參考柱 A','Reference A')}</figcaption>${svg('reference',T('參考稜柱','Reference prism'),true)}</figure><figure><figcaption>${T('探索柱 B','Explorer B')}</figcaption>${svg('compare',T('可變稜柱','Variable prism'),true)}</figure></div>${view('compare')}${gestures()}<svg class="plot" id="inverse" viewBox="0 0 500 180" role="img" aria-label="${T('底面積與柱高關係圖','Base-area and height graph')}"></svg>`,field('b.V',T('參考體積','Reference volume'),24,240,1,'cm³')+field('b.B',T('探索柱底面積 B','Explorer base area B'),4,80,1,'cm²')+field('b.h',T('探索柱柱高 h（自由模式）','Explorer height h (free mode)'),.5,15,.5)+`<label class="checkline"><input id="volume-lock" type="checkbox" ${s.b.lock?'checked':''}>${T('保持兩柱體積相同，h 隨 B 改變','Keep equal volume: h changes with B')}</label><label for="base-shape">${T('探索柱底面','Explorer base')}</label><select id="base-shape"><option value="rectangle">${T('正方形','Square')}</option><option value="triangle">${T('三角形','Triangle')}</option></select><div id="b-equation" class="equation"></div>`+btn('reveal','揭示／隱藏結果','Reveal / hide results'),`<div id="comparison-table"></div><p id="comparison-conclusion" class="note"></p><div class="actions">${btn('counterexample','試找反例：大底面、小體積','Try a larger-base, smaller-volume case')}${btn('record-b','記錄比較','Record comparison')}${btn('clear-b','清除記錄','Clear records')}${btn('reset-b','重設模型','Reset model')}</div><div id="b-samples" class="sample-wrap"></div>`)}
    ${panel('c',T('兩條高，各自改變甚麼？','Two heights: what does each change?'),T('先固定柱高改三角形高，再固定底面改柱高。','First keep prism height fixed and change triangle height; then keep the base fixed and change prism height.'),svg('triangle',T('可改尺寸的三角柱與兩種高度','Variable triangular prism and its two heights'))+view('triangle')+gestures()+`<div class="actions">${btn('spin','自動旋轉／停止','Auto-rotate / stop')}${btn('toggle-t','顯示／隱藏三角形高','Show / hide triangle height')}${btn('toggle-h','顯示／隱藏柱高','Show / hide prism height')}</div>`,field('c.base',T('三角形底邊 b','Triangle base b'),1,12,.5)+field('c.altitude',T('三角形垂直高 t','Triangle altitude t'),1,12,.5)+field('c.height',T('稜柱垂直高 h','Prism height h'),1,12,.5)+`<div id="c-equation" class="equation"></div><label class="checkline"><input id="mistake" type="checkbox" ${s.c.mistake?'checked':''}>${T('錯誤實驗：最後一步誤用 t 代替 h','Error experiment: use t instead of h in the final step')}</label><div id="mistake-result" class="note"></div>`+btn('reveal','揭示／隱藏結果','Reveal / hide results'),`<p class="note"><b class="legend-t">t</b> ${T('在三角形底面內，垂直於所選底邊。','lies inside the triangular base, perpendicular to its chosen edge.')} <b class="legend-p">h</b> ${T('是兩個平行底面之間的垂直距離。','is the perpendicular distance between the parallel bases.')}</p>${btn('equal-heights','測試 t = h 的特殊情況','Test the special case t = h')}${btn('reset-c','重設模型','Reset model')}`)}
    ${panel('d',T('同一份材料，液面為何不同？','Same material, different depths?'),T('模型假設密度不變、無蒸發或收縮；溢出亦計入總量。','Assume constant density with no evaporation or shrinkage. Spillage is included in the total.'),`<div class="comparison"><figure><figcaption>${T('來源容器','Source container')}</figcaption>${svg('source-tank',T('來源液體深度','Source liquid depth'),true)}</figure><figure><figcaption>${T('接收容器','Receiving container')}</figcaption>${svg('target-tank',T('接收液體深度與容量','Receiving depth and capacity'),true)}</figure></div>${view('target-tank')}${gestures()}<p class="help">${T('兩容器共用厘米比例。框線為容量，藍色為液體；液面依體積除以底面積計算。','Both containers share a centimetre scale. The frame is capacity; blue is liquid. Depth is volume divided by base area.')}</p>`,field('d.a',T('來源底長','Source base length'),1,8)+field('d.b',T('來源底闊','Source base width'),1,8)+field('d.depth',T('來源初始深度','Initial source depth'),1,12)+field('d.A',T('接收底面積 A','Receiving base area A'),4,80,1,'cm²')+field('d.capacity',T('接收容器容量高','Receiving capacity height'),2,15)+field('d.progress',T('轉移進度','Transfer progress'),0,100,.1,'%')+`<div class="actions">${btn('pour','播放／暫停轉移','Play / pause transfer')}${btn('reset-d','重設模型','Reset model')}</div>`,`<h3>${T('先預測：全部轉移後，理想深度是多少？','Predict: what depth would all the liquid need?')}</h3><div class="task-row"><label for="transfer-predict">${T('理想深度','Required depth')} (cm)</label><input id="transfer-predict" type="number" step="any" min="0" value="${esc(s.transferPrediction)}">${btn('predict-transfer','驗證預測','Verify prediction','primary')}${btn('reveal','揭示／隱藏結果','Reveal / hide results')}</div><p id="transfer-feedback" class="status" aria-live="polite"></p><div class="ledger" id="ledger"></div><div id="d-equation" class="equation"></div><p id="overflow" class="status"></p>`)}
    <section class="practice" id="practice"><div class="practice-heading"><div><span class="pill">${T('獨立練習','Independent practice')}</span><h2>${T('把理解用在新情況','Use your understanding in a new case')}</h2></div><span class="score" id="score"></span></div><div class="levels">${['foundation','application','challenge'].map((l,i)=>`<button data-level="${l}" class="${s.level===l?'active':''}">${[T('基礎概念','Foundation'),T('應用推理','Application'),T('遷移挑戰','Challenge')][i]}</button>`).join('')}</div><div id="question-content"></div></section></main><footer><span>S1 5.3 · Volume of Prisms</span><a href="../../../../index.html">${T('返回課程導航','Return to curriculum')}</a></footer>`;
    $('#base-shape').value=s.b.shape;
    $$('.solid').forEach(e=>G.bind(e,()=>{syncCameras(e.id);update();}));
    renderQuestion();update();window.scrollTo(0,y);
  }
  function syncCameras(id){const groups=[['reference','compare'],['source-tank','target-tank']];for(const group of groups)if(group.includes(id))group.forEach(other=>Object.assign(G.camera(other),G.camera(id)));}
  function hide(){return s.classroom?!s.reveal:s.manualHide;}
  function value(n,unit=''){return hide()?'?':`${f(n)}${unit?` ${unit}`:''}`;}
  function metricsForA(){const a=s.a,B=a.length*a.width;
    $('#a-metrics').innerHTML=metric(T('每層數量','Cubes per layer'),f(B))+metric(T('目前層數','Current layers'),a.layers)+metric(T('總體積','Total volume'),s.reveal?`${f(B*a.layers)} cm³`:'?');
    $('#a-equation').innerHTML=s.reveal?`${B} × ${a.layers} = ${B*a.layers} cm³<br>V = B × h` : T('先預測，再揭示總數與公式。','Predict before revealing the total and formula.');
  }
  function updateA(){const a=s.a,solids=[];
    const layerVisible=k=>k>=0&&k<a.layers&&(!a.isolate||(a.isolate>0?k===a.isolate-1:k!==-a.isolate-1));
    for(let k=0;k<a.layers;k++)if(layerVisible(k))for(let i=0;i<a.length;i++)for(let j=0;j<a.width;j++){
      const points=M.base('rectangle',1,1).map(([x,z])=>[x+i-(a.length-1)/2,z+j-(a.width-1)/2]);
      solids.push({model:M.prism(points,1),center:[0,a.layers/2,0],shift:[0,k,0],exposed:[!layerVisible(k-1),!layerVisible(k+1),j===0,i===a.length-1,j===a.width-1,i===0],color:['#8ccbc4','#b9cce8','#c6b7e4','#e7c58f'][k%4]});
    }
    G.draw($('#stack'),solids,{extent:13});
    const select=$('#isolate'),old=select.value;
    if(select.options.length!==2*a.layers+1||select.options[0]?.text!==T('全部層','All layers'))select.innerHTML=`<option value="0">${T('全部層','All layers')}</option>`+Array.from({length:a.layers},(_,k)=>`<option value="${k+1}">${T(`只顯示第 ${k+1} 層`,`Show only layer ${k+1}`)}</option><option value="${-k-1}">${T(`隱藏第 ${k+1} 層`,`Hide layer ${k+1}`)}</option>`).join('');
    select.value=a.isolate;
    $('#layer-summary').textContent=T(`每層 ${a.length} × ${a.width} = ${a.length*a.width} 粒。${a.isolate>0?`現在只顯示第 ${a.isolate} 層。`:a.isolate<0?`已隱藏第 ${-a.isolate} 層，數學上的立體不變。`:''}`,`Each layer: ${a.length} × ${a.width} = ${a.length*a.width} cubes. ${a.isolate>0?`Only layer ${a.isolate} is shown.`:a.isolate<0?`Layer ${-a.isolate} is hidden; the mathematical solid is unchanged.`:''}`);
    metricsForA();
    $('#prediction-question').textContent=T(`如果有 ${a.target} 層，一共有多少 cm³？`,`For ${a.target} ${a.target===1?'layer':'layers'}, what is the volume in cm³?`);
    $('#prediction-result').textContent=s.predResult===null?'':s.predResult?T('預測正確。逐層觀察，每次都增加同一個底面積。','Correct prediction. Each extra layer adds the same base area.'):T('再看每層數量 × 目標層數；不要把兩個數相加。','Reconsider cubes per layer × target layers, rather than adding them.');
    $('#prediction-result').className=`status ${s.predResult===null?'':s.predResult?'good':'bad'}`;
    $('#a-samples').innerHTML=s.samples.length?table([T('底尺寸','Base'),T('層數','Layers'),'V (cm³)'],s.samples.map(x=>[`${x.length} × ${x.width}`,x.layers,s.reveal?x.length*x.width*x.layers:'?'])):'';
  }
  function table(headers,rows){return `<table class="data-table"><thead><tr>${headers.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`;}
  function updateB(){const b=s.b,h=b.lock?M.height(b.V,b.B):b.h,refH=b.V/12,V=b.B*h;
    const extent=Math.max(11,refH+4,h+4,2*Math.sqrt(b.B)+3);
    const dims=(B,H)=>[{a:[-Math.sqrt(B)/2,-H/2,0],b:[-Math.sqrt(B)/2,H/2,0],text:`h${rel(H)}${hide()?'?':f(H)} cm`,dx:-12}];
    G.draw($('#reference'),[{model:M.prism(M.areaBase('rectangle',12),refH)}],{extent,width:360,height:370,dimensions:dims(12,refH)});
    G.draw($('#compare'),[{model:M.prism(M.areaBase(b.shape,b.B),h)}],{extent,width:360,height:370,dimensions:dims(b.B,h)});
    $$('[data-param="b.h"]').forEach(e=>{e.disabled=b.lock;e.closest('.field').hidden=b.lock;if(b.lock)e.value=h;});
    $('#b-equation').innerHTML=b.lock?`h = ${frac('V','B')} = ${frac(b.V,b.B)} ${rel(h)} ${value(h,'cm')}`:`V = B × h = ${f(b.B)} × ${f(h)} = ${value(V,'cm³')}`;
    $('#comparison-table').innerHTML=table(['','B (cm²)','h (cm)','V (cm³)'],[['A',12,value(refH),value(b.V)],['B',f(b.B),value(h),value(V)]]);
    $('#comparison-conclusion').textContent=hide()?T('先比較，再揭示體積。','Compare before revealing the volumes.'):Math.abs(V-b.V)<1e-7?T('底面可以不同，B × h 相同，體積就相同。','The bases may differ: equal B × h means equal volume.'):V<b.V&&b.B>12?T('找到反例：B 的底面較大，體積卻較小，因為柱高也改變了。','Counterexample: B has a larger base but smaller volume because height also changed.'):T('同時比較底面積和柱高，不能只比較其中一項。','Compare base area and prism height together, not one alone.');
    const maxH=Math.max(20,b.V/4),maxB=80,px=B=>45+B/maxB*420,py=H=>145-H/maxH*120;
    const path=Array.from({length:77},(_,i)=>{const B=i+4;return`${i?'L':'M'}${px(B)},${py(b.V/B)}`;}).join(' ');
    $('#inverse').innerHTML=`<path d="M45 15V145H475" fill="none" stroke="#52637a"/><path d="${path}" fill="none" stroke="#087a73" stroke-width="3"/><circle cx="${px(b.B)}" cy="${py(h)}" r="5" fill="#b83545"/><text x="465" y="170">B</text><text x="20" y="20">h</text><text x="65" y="25">V = ${f(b.V)} cm³ (${T('固定','fixed')})</text><text x="55" y="163">0</text><text x="440" y="163">80</text><text x="5" y="30">${f(maxH)}</text>`;
    $('#b-samples').innerHTML=s.comparisons.length?table(['B (cm²)','h (cm)','V (cm³)'],s.comparisons.map(x=>[f(x.B),value(x.h),value(x.B*x.h)])):'';
  }
  function triangleDims(a,b,h,{unknown=false}={}){
    return [{a:[-a/2,h/2,-b/3],b:[a/2,-h/2,-b/3],text:`b=${f(a)} cm`,dy:30},
      {a:[0,h/2,-b/3],b:[0,h/2,2*b/3],text:`t=${unknown?'?':f(b)} cm`,color:'#b83545',dx:-35,dash:true},
      {a:[a/2,h/2,-b/3],b:[a/2,-h/2,-b/3],text:`h=${f(h)} cm`,color:'#6851bc',dx:35,dash:true}];
  }
  function updateC(){const c=s.c,B=M.triangleArea(c.base,c.altitude),V=B*c.height,wrong=B*c.altitude;
    const dims=triangleDims(c.base,c.altitude,c.height).filter((d,i)=>!i||(i===1?c.showT:c.showH));
    const size=Math.min(c.base,c.altitude)*.12,z=-c.altitude/3,y=c.height/2;
    G.draw($('#triangle'),[{model:M.prism(M.base('triangle',c.base,c.altitude),c.height)}],{extent:Math.max(10,c.base+c.altitude*.7,c.height+5),dimensions:dims,annotations:c.showT?[{path:[[size,y,z],[size,y,z+size],[0,y,z+size]],color:'#b83545'}]:[]});
    $('#c-equation').innerHTML=`B = ${frac(1,2)} × ${f(c.base)} × <span class="legend-t">${f(c.altitude)}</span> = ${value(B,'cm²')}<br>V = B × <span class="legend-p">${f(c.height)}</span> = ${value(V,'cm³')}`;
    $('#mistake-result').innerHTML=c.mistake&&!hide()?`${T('錯式','Incorrect')}: B × t = ${f(wrong)} cm³. ${Math.abs(wrong-V)<1e-8?T('這次 t=h，答案巧合相同；改其中一條高再驗證。','Here t=h, so the answer coincides. Change just one height to test it.'):T('t 已用來計底面積；最後必須乘兩底面間的柱高 h。','t was already used for base area. The final factor must be the distance h between bases.')}`:'';
  }
  function transfer(){const d=s.d;return M.transfer(d.a,d.b,d.depth,d.A,d.capacity,d.progress/100);}
  function updateD(){const d=s.d,v=transfer(),extent=Math.max(17,d.capacity+4,Math.sqrt(d.A)*2,d.a+d.b+3);
    G.tank($('#source-tank'),M.base('rectangle',d.a,d.b),12,v.sourceDepth,{width:360,height:370,extent,label:`${value(v.sourceDepth,'cm')}`});
    G.tank($('#target-tank'),M.areaBase('rectangle',d.A),d.capacity,v.targetDepth,{width:360,height:370,extent,label:`${value(v.targetDepth,'cm')}`});
    $('#ledger').innerHTML=metric(T('原總量','Initial total'),value(v.initial,'cm³'))+metric(T('來源剩餘','Remaining'),value(v.left,'cm³'))+metric(T('接收已有','Received'),value(v.received,'cm³'))+metric(T('已溢出','Spilled'),value(v.overflow,'cm³'));
    $('#d-equation').innerHTML=hide()?'?':`${f(v.left)} + ${f(v.received)} + ${f(v.overflow)} = ${f(v.initial)} cm³<br>${T('接收深度','Receiving depth')} = ${frac(f(v.received),f(d.A))} ${rel(v.targetDepth)} ${f(v.targetDepth)} cm`;
    $('#overflow').textContent=hide()?'':v.overflow>0?T(`容量只有 ${f(v.capacity)} cm³；溢出 ${f(v.overflow)} cm³。容器內總量減少，但加回溢出仍守恆。`,`Capacity is ${f(v.capacity)} cm³; ${f(v.overflow)} cm³ has spilled. Include spillage to conserve the total.`):T('目前無溢出：來源剩餘＋接收已有＝原總量。','No spillage: remaining + received = initial volume.');
    $('#overflow').className=`status ${v.overflow>0?'bad':''}`;
    $('#transfer-feedback').textContent=s.transferResult===null?'':s.transferResult?T('預測正確；再比較所需深度和容器容量高，檢查會否溢出。','Correct. Compare the required depth with capacity height to check for overflow.'):T('先由來源尺寸求 V，再用 V ÷ 接收底面積。高度不一定保持原值。','Find V from source dimensions, then divide by receiving base area. Depth need not stay the same.');
  }
  function update(){
    $('#input-error').textContent=s.error;
    if(s.panel==='a')updateA();if(s.panel==='b')updateB();if(s.panel==='c')updateC();if(s.panel==='d')updateD();
    $$('[data-param]').forEach(e=>{const[p,k]=e.dataset.param.split('.');if(!(p==='b'&&k==='h'&&s.b.lock))e.value=s[p][k];});
    $('#score').textContent=T(`本次答對 ${s.score} 題`,`Correct this session: ${s.score}`);
  }
  function stop(){if(animation){cancelAnimationFrame(animation);animation=null;}if(spin){cancelAnimationFrame(spin);spin=null;}}
  function animate(duration,step,done){
    if(animation)cancelAnimationFrame(animation);
    if(matchMedia('(prefers-reduced-motion: reduce)').matches){step(1);done?.();return;}
    let start;
    const frame=time=>{if(start===undefined)start=time;const t=Math.min(1,(time-start)/duration);step(t);if(t<1)animation=requestAnimationFrame(frame);else{animation=null;done?.();}};
    animation=requestAnimationFrame(frame);
  }
  function reset(p){stop();s[p]=copy(defaults[p]);s.error='';s.reveal=false;s.manualHide=false;
    if(p==='a'){s.prediction='';s.predResult=null;}if(p==='d'){s.transferPrediction='';s.transferResult=null;}
    const views={a:['stack'],b:['reference','compare'],c:['triangle'],d:['source-tank','target-tank']}[p];views.forEach(id=>G.resetView(id));build();
  }
  // All question wording derives from the current immutable mathematical question.
  function qText(q){const d=q.data;
    switch(q.type){
      case'layers':return T(`每層有 ${d.a} × ${d.b} 粒單位立方體，共 ${d.h} 層。體積是多少？`,`Each layer has ${d.a} × ${d.b} unit cubes. There are ${d.h} layers. What is the volume?`);
      case'units':return T('底面積用 cm²、柱高用 cm，體積應用哪個單位？','Base area is in cm² and prism height in cm. Which unit measures volume?');
      case'compare':return T(`A：B=${d.B1} cm²、h=${d.h1} cm；B：B=${d.B2} cm²、h=${d.h2} cm。哪個體積較大？`,`A: B=${d.B1} cm², h=${d.h1} cm; B: B=${d.B2} cm², h=${d.h2} cm. Which has greater volume?`);
      case'same':return T(`長方柱 A 與三角柱 B 的底面積都是 ${d.B} cm²，柱高都是 ${d.h} cm。比較體積。`,`Rectangular prism A and triangular prism B both have base area ${d.B} cm² and prism height ${d.h} cm. Compare their volumes.`);
      case'triangle':return T(`三角底邊 b=${d.a} cm、垂直高 t=${d.b} cm，柱高 h=${d.h} cm。求體積。`,`Triangle base b=${d.a} cm, altitude t=${d.b} cm, prism height h=${d.h} cm. Find the volume.`);
      case'trapezium':return T(`梯形底兩平行邊 ${d.a}、${d.top} cm，垂直高 ${d.b} cm，柱高 ${d.h} cm。求體積。`,`The trapezoidal base has parallel sides ${d.a}, ${d.top} cm and altitude ${d.b} cm. Prism height is ${d.h} cm. Find the volume.`);
      case'step':return T(`長方形底 ${d.a} × ${d.b} cm，切去右上角 ${d.cut} × ${d.cutH} cm。柱高 ${d.h} cm。求體積。`,`From a ${d.a} × ${d.b} cm rectangular base, remove the top-right ${d.cut} × ${d.cutH} cm corner. Prism height is ${d.h} cm. Find the volume.`);
      case'height':return T(`稜柱 V=${d.V} cm³，B=${d.B} cm²。求柱高。`,`A prism has V=${d.V} cm³ and B=${d.B} cm². Find prism height.`);
      case'base':return T(`稜柱 V=${d.V} cm³，柱高 ${d.h} cm。求底面積。`,`A prism has V=${d.V} cm³ and height ${d.h} cm. Find base area.`);
      case'triangleHeight':return T(`三角柱 V=${d.V} cm³，底邊 b=${d.a} cm，柱高 h=${d.h} cm。求三角形垂直高 t。`,`A triangular prism has V=${d.V} cm³, triangle base b=${d.a} cm and prism height h=${d.h} cm. Find triangle altitude t.`);
      case'transfer':return T(`把 ${d.a} × ${d.b} × ${d.h} cm 的液體全部轉移至底面積 ${d.A} cm²、容量高 ${d.H} cm 的直柱容器。溢出多少 cm³？`,`Transfer all liquid of dimensions ${d.a} × ${d.b} × ${d.h} cm into a straight-sided container with base area ${d.A} cm² and capacity height ${d.H} cm. What volume spills?`);
      case'roof':return T(`屋形底由長方形（闊 ${d.a} cm、高 ${d.wall} cm）及三角形（同底、垂直高 ${d.roof} cm）組成，柱高 ${d.h} cm。求體積。`,`A house-shaped base consists of a rectangle (width ${d.a} cm, height ${d.wall} cm) and a triangle (same base, altitude ${d.roof} cm). Prism height is ${d.h} cm. Find volume.`);
      case'design':return T(`同體積設計：原長方柱 ${d.a} × ${d.b} × ${d.h} cm，新三角柱底面積 ${d.B} cm²。新柱高應是多少？`,`Equal-volume design: the original cuboid is ${d.a} × ${d.b} × ${d.h} cm. A new triangular prism has base area ${d.B} cm². Find its height.`);
    }
  }
  const optionLabel=x=>({A:T('A 較大','A is larger'),B:T('B 較大','B is larger'),equal:T('體積相同','Equal volume'),unknown:T('無法判斷','Cannot determine')}[x]||String(x));
  function explanation(q,hint=false){const d=q.data;
    const lines={layers:`${d.a} × ${d.b} × ${d.h}`,units:'cm² × cm = cm³',compare:`${d.B1} × ${d.h1} ${d.B1*d.h1>d.B2*d.h2?'>':'='} ${d.B2} × ${d.h2}`,same:T('體積由底面積和柱高決定，不由底面外觀決定。','Volume depends on base area and prism height, not base appearance.'),triangle:`B = ½ × ${d.a} × ${d.b}; V = B × ${d.h}`,trapezium:`B = ½ × (${d.a} + ${d.top}) × ${d.b}; V = B × ${d.h}`,step:`B = ${d.a} × ${d.b} − ${d.cut} × ${d.cutH}; V = B × ${d.h}`,height:`h = V ÷ B = ${d.V} ÷ ${d.B}`,base:`B = V ÷ h = ${d.V} ÷ ${d.h}`,triangleHeight:`B = ${d.V} ÷ ${d.h}; t = 2B ÷ ${d.a}`,transfer:`V = ${d.a} × ${d.b} × ${d.h}; ${T('容量','capacity')} = ${d.A} × ${d.H}; ${T('溢出','spill')} = max(0, V − ${T('容量','capacity')})`,roof:`B = ${d.a} × ${d.wall} + ½ × ${d.a} × ${d.roof}; V = B × ${d.h}`,design:`V = ${d.a} × ${d.b} × ${d.h}; h = V ÷ ${d.B}`};
    return lines[q.type]+(hint?'':` · ${T('答案','Answer')}: ${optionLabel(q.answer)} ${q.unit}`);
  }
  const diagnostics=()=>({missingDimension:T('少算了一個方向的單位數量；底長、底闊和層數都要計入。','One dimension is missing: include base length, base width and layers.'),layerCount:T('重新數層數，避免多算一層。','Recount the layers; avoid including an extra layer.'),missing:T('請先選擇或輸入答案。','Choose or enter an answer first.'),add:T('每層相同，應累加相同數量，即乘法，不是把層數與每層數量相加。','Equal layers repeat the same amount: multiply, rather than add layer count to cubes per layer.'),baseOnly:T('這只算了一層或底面積；還要乘柱高。','That counts one layer or base area only. Multiply by prism height.'),units:T('面積 × 長度是體積：cm² × cm = cm³。','Area × length gives volume: cm² × cm = cm³.'),largerBase:T('底面積較大不保證體積較大。請把各柱的 B 與 h 相乘比較；到「同體積」模組測試反例。','A larger base need not mean greater volume. Compare B × h for each prism; test a counterexample in the comparison module.'),shape:T('底面形狀不同，但相同 B 和 h 代表相同體積。','Different base shapes with equal B and h have equal volumes.'),half:T('三角形／梯形底面積須包含 ½，不能直接當長方形。','Triangle / trapezium base area needs the factor ½.'),twoHeights:T('三角形高 t 用來求底面積；最後應乘柱高 h。到「兩種高度」改一條高驗證。','Triangle altitude t gives base area; multiply by prism height h last. Change one height in the two-heights module.'),trapezium:T('梯形須用兩平行邊之和，乘垂直高，再乘 ½。','For a trapezium, use the sum of the parallel sides × perpendicular height × ½.'),cut:T('底面有缺口，先從外長方形減去缺角，再乘柱高。','Subtract the cut-out from the outer rectangle before multiplying by prism height.'),inverse:T('這是逆向求量：用已知體積除以另一個因數。','Work backwards: divide volume by the other known factor.'),halfInverse:T('由 B=½bt 求 t，需要先乘 2，再除以 b。','From B=½bt, multiply B by 2, then divide by b.'),capacity:T('先比較全部液體體積和接收容量。只有超過容量的部分才溢出。','Compare liquid volume with capacity. Only the excess spills.'),roof:T('屋頂是三角形，不能把整個底當成長方形。','The roof is triangular. The whole base is not a rectangle.'),conserveHeight:T('守恆的是體積，接收底面積改變後高度也會改變。','Volume is conserved; a changed base area changes the required height.'),reason:T('先辨認底面與所求量，再用圖和分步提示建立關係。','Identify the base and the unknown, then use the diagram and step-by-step hint.')});
  function renderQuestion(){const q=s.q;
    $('#question-content').innerHTML=`<div class="question-layout"><div class="question-figure">${svg('question-svg',T('本題幾何模型，尺寸見題幹','Question geometry; dimensions are stated in the question'))}</div><div><h3 class="question-title">${qText(q)}</h3>${q.mode==='mc'?`<div class="options">${q.options.map((o,i)=>`<button data-option="${esc(o.value)}" class="${String(s.raw)===String(o.value)?'selected':''}" aria-pressed="${String(s.raw)===String(o.value)}">${String.fromCharCode(65+i)}. ${optionLabel(o.value)}${q.unit?' '+q.unit:''}</button>`).join('')}</div>`:`<div class="answer"><label for="answer-input">${T('答案','Answer')}</label><input id="answer-input" type="number" step="any" value="${esc(s.raw)}"><b>${q.unit}</b></div>`}<div class="actions">${btn('check','檢查答案','Check answer','primary')}${btn('hint','分步提示','Step-by-step hint')}${btn('new','新題','New problem')}${btn('transfer-question','同概念新情境','Related transfer task')}</div></div></div><div id="practice-feedback" class="feedback" aria-live="polite"></div>`;
    drawQuestion();renderFeedback();
  }
  function drawQuestion(){const q=s.q,d=q.data,svg=$('#question-svg');let points,h,dimensions=[],solids=[],extent=18;
    if(['transfer','design'].includes(q.type)){
      const source=M.base('rectangle',d.a,d.b),target=M.areaBase(q.type==='design'?'triangle':'rectangle',q.type==='design'?d.B:d.A);
      const targetH=q.type==='design'?d.V/d.B:d.H,offset=(d.a+2*Math.sqrt(d.B||d.A))/2+3;
      solids=[{model:M.prism(source,d.h),shift:[-offset,0,0],color:'#87cddd'}];
      if(q.type==='design')solids.push({model:M.prism(target,targetH),shift:[offset,0,0]});
      const wire=q.type==='transfer'?[{points:[...target.map(([x,z])=>[x+offset,-targetH/2,z]),...target.map(([x,z])=>[x+offset,targetH/2,z])]}]:[];
      dimensions=[{a:[-offset,-d.h/2,0],b:[-offset,d.h/2,0],text:`${d.h} cm`,dx:-35},
        {a:[offset,-targetH/2,0],b:[offset,targetH/2,0],text:q.type==='design'?'h = ?':`${d.H} cm`,dx:40}];
      G.draw(svg,solids,{extent:Math.max(offset*3.5,d.h+targetH+5),dimensions,wire});return;
    }else if(['compare','same'].includes(q.type)){
      const B1=d.B1||d.B,B2=d.B2||d.B,H1=d.h1||d.h,H2=d.h2||d.h;
      const shift=Math.max(Math.sqrt(B1),Math.sqrt(B2))*1.2;
      solids=[{model:M.prism(M.areaBase('rectangle',B1),H1),shift:[-shift,0,0]},{model:M.prism(M.areaBase(q.type==='same'?'triangle':'rectangle',B2),H2),shift:[shift,0,0]}];extent=Math.max(shift*4,H1+H2);dimensions=[{a:[-shift,0,0],b:[-shift,0,0],text:'A',dy:85},{a:[shift,0,0],b:[shift,0,0],text:'B',dy:85}];
    }else{
      h=d.h||5;
      if(['triangle','triangleHeight'].includes(q.type)){points=M.base('triangle',d.a,d.b);dimensions=triangleDims(d.a,d.b,h,{unknown:q.type==='triangleHeight'});}
      else if(q.type==='trapezium')points=M.base('trapezium',d.a,d.b,d.top);
      else if(q.type==='step')points=[[0,0],[d.a,0],[d.a,d.b-d.cutH],[d.a-d.cut,d.b-d.cutH],[d.a-d.cut,d.b],[0,d.b]].map(([x,z])=>[x-d.a/2,z-d.b/2]);
      else if(q.type==='roof')points=[[-d.a/2,0],[d.a/2,0],[d.a/2,d.wall],[0,d.wall+d.roof],[-d.a/2,d.wall]].map(([x,z])=>[x,z-(d.wall+d.roof)/2]);
      else points=M.base('rectangle',d.a||4,d.b||3);
      solids=[{model:M.prism(points,h)}];extent=Math.max(12,h+5,...points.map(p=>Math.abs(p[0])+Math.abs(p[1])+5));
      if(!dimensions.length)dimensions=[{a:[points[0][0],-h/2,points[0][1]],b:[points[0][0],h/2,points[0][1]],text:`h=${q.type==='height'?'?':f(h)} cm`,dx:-35}];
    }
    G.draw(svg,solids,{extent,dimensions});
  }
  function renderFeedback(){let text=T('先觀察圖形，再回答。數值最多顯示三位小數，計算使用完整精度。','Observe the diagram before answering. Values display up to three decimals; calculations use full precision.'),cls='feedback';
    if(s.result){text=(s.result.correct?T('正確。','Correct.'):diagnostics()[s.result.code]||diagnostics().reason)+' '+(s.result.valid?explanation(s.q):'');cls+=' '+(s.result.correct?'good':'bad');}
    if(s.hint)text+=` ${T('提示','Hint')} ${s.hint}: ${s.hint===1?T('先找底面形狀、底面積和柱高的角色。','Identify base shape, base area and prism height.'):explanation(s.q,true)}`;
    $('#practice-feedback').textContent=text;$('#practice-feedback').className=cls;
  }
  function newQuestion(related=false){
    const map={compare:'same',same:'compare',triangle:'triangleHeight',triangleHeight:'triangle',height:'design',base:'height',transfer:'design',design:'transfer',step:'roof',roof:'step',units:'layers',layers:'units',trapezium:'triangle'};
    const forced=related?map[s.q.type]:undefined;
    const levels={triangleHeight:'challenge',design:'challenge',transfer:'challenge',roof:'challenge',step:'application',triangle:'application',height:'application',same:'foundation',compare:'foundation',layers:'foundation',units:'foundation'};
    if(forced)s.level=levels[forced];
    const old=JSON.stringify(s.q);for(let i=0;i<10;i++){s.q=M.question(s.level,Math.random,forced);if(JSON.stringify(s.q)!==old)break;}
    s.raw='';s.result=null;s.hint=0;s.answered=false;build();
  }
  document.addEventListener('input',e=>{
    const el=e.target;
    if(el.id==='predict')s.prediction=el.value;
    if(el.id==='transfer-predict')s.transferPrediction=el.value;
    if(el.id==='answer-input'){s.raw=el.value;s.result=null;renderFeedback();}
    if(!el.dataset.param)return;
    const [p,k]=el.dataset.param.split('.'),v=Number(el.value),min=+el.min,max=+el.max,step=+el.step;
    if(el.value.trim()===''||!Number.isFinite(v)||v<min||v>max||Math.abs((v-min)/step-Math.round((v-min)/step))>1e-6){s.error=T('輸入超出範圍或步長；模型保留上一個合法值。','Value is outside its range or step; the model keeps the last valid value.');$('#input-error').textContent=s.error;return;}
    if(p==='b'&&s.b.lock){const B=k==='B'?v:s.b.B,V=k==='V'?v:s.b.V;if(V/B<.3||V/B>30){s.error=T('這組固定體積需柱高介乎 0.3–30 cm，請調整底面積或體積。','Fixed-volume height must be between 0.3 and 30 cm. Adjust base area or volume.');$('#input-error').textContent=s.error;return;}}
    stop();s.error='';s[p][k]=v;
    if(p==='a'){s.reveal=false;s.predResult=null;if(Math.abs(s.a.isolate)>s.a.layers)s.a.isolate=0;}
    if(p==='d'&&k!=='progress'){s.d.progress=0;s.transferResult=null;}
    update();
  });
  document.addEventListener('change',e=>{
    if(e.target.id==='classroom'){s.classroom=e.target.checked;s.reveal=false;s.manualHide=false;update();}
    if(e.target.id==='isolate'){s.a.isolate=+e.target.value;update();}
    if(e.target.id==='base-shape'){s.b.shape=e.target.value;update();}
    if(e.target.id==='volume-lock'){const h=s.b.V/s.b.B;if(e.target.checked&&(h<.3||h>30)){e.target.checked=false;s.error=T('固定體積所需柱高超出 0.3–30 cm，請先調整體積或底面積。','Required height is outside 0.3–30 cm. Adjust volume or base area first.');}else{s.b.lock=e.target.checked;s.error='';if(!s.b.lock)s.b.h=Math.max(.5,Math.min(15,Math.round(h*2)/2));}update();}
    if(e.target.id==='mistake'){s.c.mistake=e.target.checked;update();}
  });
  document.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.language){s.lang=b.dataset.language;s.error='';try{localStorage.setItem('mathLabLanguage',s.lang);}catch{}build();return;}
    if(b.dataset.panel){stop();s.panel=b.dataset.panel;s.error='';build();return;}
    if(b.dataset.level){s.level=b.dataset.level;newQuestion();return;}
    if(b.dataset.option){s.raw=b.dataset.option;s.result=null;renderQuestion();return;}
    const action=b.dataset.action;
    if(b.dataset.view){const c=G.camera(b.dataset.view);if(action==='home')G.resetView(b.dataset.view);else c.zoom=Math.max(.5,Math.min(2,c.zoom*(action==='in'?1.15:1/1.15)));syncCameras(b.dataset.view);update();return;}
    if(action?.startsWith('reset-')){reset(action.slice(-1));return;}
    switch(action){
      case'reveal':if(s.panel==='a'||s.classroom)s.reveal=!s.reveal;else s.manualHide=!s.manualHide;update();break;
      case'predict':{
        if(s.prediction.trim()===''||!Number.isFinite(+s.prediction)){s.error=T('請先輸入預測。','Enter a prediction first.');update();break;}
        stop();s.predResult=+s.prediction===s.a.length*s.a.width*s.a.target;s.reveal=true;s.a.isolate=0;
        const target=s.a.target;s.a.layers=1;animate(Math.max(600,target*450),t=>{s.a.layers=Math.max(1,Math.ceil(t*target));update();});break;
      }
      case'pause':stop();break;
      case'record-a':s.samples.push(copy(s.a));s.samples=s.samples.slice(-10);update();break;
      case'clear-a':s.samples=[];update();break;
      case'record-b':s.comparisons.push({B:s.b.B,h:s.b.lock?s.b.V/s.b.B:s.b.h});s.comparisons=s.comparisons.slice(-10);update();break;
      case'clear-b':s.comparisons=[];update();break;
      case'counterexample':s.b={V:60,B:20,h:2,shape:s.b.shape,lock:false};s.reveal=true;build();break;
      case'toggle-t':s.c.showT=!s.c.showT;update();break;
      case'toggle-h':s.c.showH=!s.c.showH;update();break;
      case'equal-heights':s.c.altitude=s.c.height;s.c.mistake=true;$('#mistake').checked=true;update();break;
      case'spin':if(spin){cancelAnimationFrame(spin);spin=null;}else{let prev;const frame=t=>{G.camera('triangle').yaw+=prev===undefined?0:Math.min(50,t-prev)*.0005;prev=t;update();spin=requestAnimationFrame(frame);};spin=requestAnimationFrame(frame);}break;
      case'pour':if(animation){stop();break;}if(s.d.progress>=100)s.d.progress=0;{const from=s.d.progress;animate(4500*(1-from/100),t=>{s.d.progress=Math.round((from+(100-from)*t)*10)/10;update();});}break;
      case'predict-transfer':if(s.transferPrediction.trim()===''||!Number.isFinite(+s.transferPrediction)){s.error=T('請先輸入預測。','Enter a prediction first.');update();break;}s.transferResult=Math.abs(+s.transferPrediction-transfer().initial/s.d.A)<.005;s.reveal=true;update();break;
      case'check':s.result=M.check(s.q,s.raw);if(s.result.correct&&!s.answered){s.score++;s.answered=true;}renderFeedback();update();break;
      case'hint':s.hint=Math.min(2,s.hint+1);renderFeedback();break;
      case'new':newQuestion();break;
      case'transfer-question':newQuestion(true);break;
    }
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});window.addEventListener('pagehide',stop);
  let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{update();drawQuestion();},100);});
  s.q=M.question(s.level);build();
})();
