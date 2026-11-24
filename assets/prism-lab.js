(() => {
  const M=PrismMath,R=GeometryRenderer,lab=document.querySelector('#lab'),surface=document.body.dataset.lab==='54';
  const initial={kind:'triangle',w:6,d:4,h:5,s:0,t:0,attach:0,stage:3,quantity:1,cost:2,compare:'height',level:'foundation',solid:'pyramid',feature:'face',mistake:'base'};
  const state={...initial,lang:ChapterFive.read(),tab:0}; let cam={...R.isometric},picked=new Set(),message='',revealed=false,timer=null,quiz,edited=null;
  const T=(z,e)=>state.lang==='zh'?z:state.lang==='en'?e:z+' / '+e;
  const f=v=>String(+v.toFixed(3));
  const names=()=>({triangle:T('三角形','Triangle'),rectangle:T('長方形','Rectangle'),square:T('正方形','Square'),trapezium:T('梯形','Trapezium'),pentagon:T('五邊形','Pentagon'),hexagon:T('六邊形','Hexagon'),notch:T('缺角底面','Notched base')});
  const solidNames=()=>({pyramid:T('稜錐','Pyramid'),frustum:T('截頭稜錐','Frustum'),pinched:T('中間收窄','Pinched solid'),bend:T('截面全等但平移方向改變','Congruent sections, changing translation direction')});
  const buttons=()=>surface?[T('逐面上色','Paint faces'),T('摺合與展開','Fold and unfold'),T('側面帶與總面積','Lateral strip and total'),T('比較','Compare'),T('應用及反例','Applications and misconceptions'),T('練習','Practice')]:[T('建構','Build'),T('平行截面','Parallel sections'),T('選兩底面','Find bases'),T('直柱與斜柱','Right and oblique'),T('面、棱、頂點','Faces, edges, vertices'),T('分類與練習','Classify and practise')];
  const button=(a,l)=>'<button data-action="'+a+'">'+l+'</button>';
  const field=(key,label,min,max,step=1,slider=false)=>'<label>'+label+' <input aria-label="'+label+'" data-key="'+key+'" type="'+(slider?'range':'number')+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'"></label>';
  const select=(key,values)=>'<select data-key="'+key+'" aria-label="'+key+'">'+Object.entries(values).map(([v,n])=>'<option value="'+v+'" '+(state[key]==v?'selected':'')+'>'+n+'</option>').join('')+'</select>';
  const svg=(id,label)=>'<svg id="'+id+'" tabindex="0" viewBox="0 0 640 360" aria-label="'+label+'"></svg>';
  const model=()=>M.geometry(edited||M.base(state.kind,state.w,state.d),state.h,surface?0:state.s);
  const makeQuiz=()=>M.question(surface,state.level);
  quiz=makeQuiz();
  function scene(id,faces,options={}){
    const el=document.querySelector('#'+id);
    if(!el)return;
    const {camera=cam,extent=24,section,wire=false,readOnly=false,faceOffset=0}=options;
    const vertices=faces.flat();
    if(!vertices.length){el.innerHTML='';return;}
    const center=[0,1,2].map(i=>(Math.min(...vertices.map(p=>p[i]))+Math.max(...vertices.map(p=>p[i])))/2);
    const project=p=>R.project(p.map((v,i)=>v-center[i]),camera,320,180,290/extent);
    const poly=(p,attributes)=>'<polygon points="'+p.map(v=>project(v).slice(0,2).join(',')).join(' ')+'" '+attributes+'/>';
    const mark=(p,label)=>{const [x,y]=project(p);return '<text x="'+x+'" y="'+y+'" text-anchor="middle">'+label+'</text>';};
    const line=(a,b,color,attrs='')=>{const e=R.edge(project(a),project(b));return '<line x1="'+e.x1+'" y1="'+e.y1+'" x2="'+e.x2+'" y2="'+e.y2+'" stroke="'+color+'" stroke-width="3" '+attrs+'/>';};
    const ordered=faces.map((p,i)=>({p,i:i+faceOffset,z:R.depth(p.map(v=>v.map((x,j)=>x-center[j])),camera)})).sort((a,b)=>b.z-a.z);
    el.innerHTML=ordered.filter(({p})=>wire||R.facesViewer(p,camera)).map(({p,i})=>{
      const active=!readOnly&&picked.has(i);
      const color=active?'#f1bf58':i<2?'#77c9be':['#b9d5ee','#ccc0ea','#a9c9df'][i%3];
      const avg=[0,1,2].map(j=>p.reduce((s,v)=>s+v[j],0)/p.length);
      return poly(p,'data-face="'+i+'" fill="'+color+'" fill-opacity="'+(wire?.27:1)+'" stroke="#244259" stroke-width="1.7"')+(!readOnly?mark(avg,(i<2?'B':'S')+(i<2?i+1:i-1)):'');
    }).join('');
    if(section)el.innerHTML+=poly(section,'fill="#ffd17b" fill-opacity=".72" stroke="#966000" stroke-width="2" stroke-dasharray="6 4"');
    if(options.height){
      const g=options.height,[x,z]=g.p[0],a=[x,0,z],b=[x,g.h,z],c=[x+g.s,g.h,z],d=Math.min(.6,g.h/3);
      el.innerHTML+=line(a,c,'#6754ae','data-pick="edge"')+line(a,b,'#a7520e','data-pick="height" stroke-dasharray="5 3"')+line([x+d,0,z],[x+d,d,z],'#a7520e')+line([x+d,d,z],[x,d,z],'#a7520e')+mark([x-d,g.h/2,z],'h');
    }
    if(options.structure){
      const g=options.structure,all=g.rows[0].concat(g.rows[1]);
      if(state.feature==='vertex')el.innerHTML+=all.map((p,i)=>{const [x,y]=project(p);return '<circle data-structure="V'+i+'" cx="'+x+'" cy="'+y+'" r="6" fill="'+(picked.has('V'+i)?'#e49b24':'#113f55')+'"/>';}).join('');
      if(state.feature==='edge')el.innerHTML+=g.rows[0].map((p,i)=>[line(p,g.rows[0][(i+1)%g.n],picked.has('E'+i)?'#e49b24':'#426d83','data-structure="E'+i+'"'),line(g.rows[1][i],g.rows[1][(i+1)%g.n],picked.has('E'+(i+g.n))?'#e49b24':'#426d83','data-structure="E'+(i+g.n)+'"'),line(p,g.rows[1][i],picked.has('E'+(i+2*g.n))?'#e49b24':'#426d83','data-structure="E'+(i+2*g.n)+'"')].join('')).join('');
    }
  }
  function preview(id,cross,editable=false){
    const el=document.querySelector('#'+id);if(!el)return;
    const screen=p=>[280+p[0]*23,245-p[2]*23];
    const points=cross.map(screen);
    el.innerHTML='<polygon points="'+points.map(v=>v.join(',')).join(' ')+'" fill="#91d2c7" stroke="#173042" stroke-width="2"/>'+points.map(([x,y],i)=>editable?'<circle data-base-vertex="'+i+'" cx="'+x+'" cy="'+y+'" r="8" fill="#276e66"/>':'').join('');
  }
  function controls(){
    document.documentElement.lang=state.lang==='en'?'en':'zh-Hant';
    const top='<header><h1>S1 '+(surface?'5.4 · '+T('直稜柱總表面面積','Total surface areas of right prisms'):'5.2 · '+T('稜柱','Prisms'))+'</h1><a href="../../../../index.html">Math Learning Hub</a></header>';
    lab.innerHTML=top+'<div class="controls">'+button('zh','繁中')+button('en','English')+button('bi','中英')+'</div><nav>'+buttons().map((label,i)=>'<button data-action="tab'+i+'" aria-pressed="'+(state.tab===i)+'">'+label+'</button>').join('')+'</nav><section><div class="controls" id="params"></div><div class="views" id="views"></div><div class="controls">'+button('iso',T('等軸測','Isometric'))+button('front',T('正面','Front'))+button('side',T('側面','Side'))+button('top',T('頂面','Top'))+button('out','−')+button('in','＋')+button('reset',T('重設','Reset'))+'</div><div class="faces" id="face-tools"></div><output></output><div id="answer-tools" class="controls"></div></section>';
    ChapterFive.mount(lab,surface?3:1,state.lang);
    const panel=lab.querySelector('#params');
    if(state.tab===5)panel.innerHTML=select('level',{foundation:T('基礎','Foundation'),application:T('應用','Application'),challenge:T('挑戰','Challenge')})+button('next',T('換題','New task'));
    else panel.innerHTML=select('kind',names())+field('w',T('底面闊／直徑','Base width / diameter'),2,10,.5)+field('d',T('底面深','Base depth'),2,8,.5)+field('h',T('柱高','Prism height'),1,12,.5);
    if(!surface&&state.tab!==5)panel.innerHTML+=field('s',T('水平平移','Horizontal shift'),-6,6,.5,true);
    if(!surface&&state.tab===0)panel.innerHTML+=field('stage',T('建構階段','Build stage'),1,3,1,true);
    if(!surface&&state.tab===1)panel.innerHTML+=select('solid',solidNames())+field('t',T('切面位置','Section position'),0,100,1,true)+button('play',T('播放／暫停','Play / pause'));
    if(!surface&&state.tab===4)panel.innerHTML+=select('feature',{face:T('面','Face'),edge:T('棱','Edge'),vertex:T('頂點','Vertex')});
    if(surface&&[1,2].includes(state.tab))panel.innerHTML+=field('t',T('展開進度','Unfold'),0,100,1,true)+button('play',T('播放／暫停','Play / pause'))+button('reverse',T('倒播','Reverse'))+button('stepBack','−25%')+button('step','＋25%')+field('attach',T('上底鉸接面（從 0 起）','Upper base hinge (zero based)'),0,1);
    if(surface&&state.tab===3)panel.innerHTML+=select('compare',{height:T('同底改高','Same base, change height'),area:T('同底面積及柱高','Same base area and height'),volume:T('固定體積','Fixed volume')});
    if(surface&&state.tab===4)panel.innerHTML+=field('quantity',T('件數','Quantity'),1,50)+field('cost',T('每平方厘米成本','Cost per cm²'),.1,100,.1)+select('mistake',{base:T('漏一底面','Omit a base'),open:T('開口盒','Open box'),perimeter:T('把 B 當 P','Use B for P'),volume:T('混淆體積','Use volume'),edge:T('誤用高度','Wrong height'),oblique:T('斜稜柱反例','Oblique prism counterexample')});
    const paired=state.tab===(surface?3:1),hasPreview=!surface&&[0,1].includes(state.tab);
    lab.querySelector('#views').innerHTML=svg('main-view',T('可旋轉立體','Rotatable solid'))+(paired?svg('second-view',T('比較立體','Comparison solid')):'')+(hasPreview?svg('base-preview',T('底面或截面','Base or section')):'')+(hasPreview&&paired?svg('second-preview',T('比較截面','Comparison section')):'')+(surface&&state.tab===2?svg('net-view',T('側面長方形帶','Lateral strip')):'');
    draw();
  }
  function draw(){
    const g=state.tab===5?quiz.g:model(),out=lab.querySelector('output'),ft=lab.querySelector('#face-tools'),answers=lab.querySelector('#answer-tools');
    const extent=30;let info='', showFaces=false, options={extent};
    ft.innerHTML='';answers.innerHTML='';
    if(!surface){
      if(state.tab===0){
        scene('main-view',g.faces.slice(0,state.stage===1?1:state.stage===2?2:g.faces.length),{extent,wire:state.stage<3});
        if(state.stage===2){const view=document.querySelector('#main-view');view.insertAdjacentHTML('beforeend','<text x="20" y="35">A → A′</text>');}
        preview('base-preview',g.rows[0],true);
        info=T('拖動平面底面頂點，沿固定向量平移形成全等底面。','Drag a base vertex and translate the base along a single vector.');
      } else if(state.tab===1){
        const alt=M.geometry(g.p,g.h,g.s,state.solid),t=state.t/100;
        scene('main-view',g.faces,{extent,wire:true,section:g.section(t),readOnly:true});scene('second-view',alt.faces,{extent,wire:true,section:alt.section(t),readOnly:true});
        preview('base-preview',g.section(t));preview('second-preview',alt.section(t));
        info=T('兩切面均平行於底面。先預測移動後會否全等。','Both planes are parallel to the bases. Predict whether the sections will remain congruent.')+' · '+state.t+'%';
        if(revealed)info+=' · '+f(g.B)+' cm² / '+f(M.area(alt.section(t).map(([x,y,z])=>[x,z])))+' cm² · '+(state.solid==='bend'?T('面積與形狀都相同，但對應頂點未沿同一直線移動。','Area and shape match, but corresponding vertices do not follow a straight line.'):T('斜切另作比較，這裏比較平行截面。','This test compares parallel sections. Other directions can give different shapes.'));
        answers.innerHTML=button('reveal',T('驗證預測','Verify prediction'));
      }else if(state.tab===2){
        scene('main-view',g.faces,{extent});showFaces=true;
        info=T('選兩個底面，旋轉後再核對相同面。','Select two bases and rotate to check their identities.');
        answers.innerHTML=button('validate',T('檢查底面','Check bases'));
      }else if(state.tab===3){
        scene('main-view',g.faces,{extent,height:g});
        info=T('先預測：推斜後柱高會否增加？','Predict: does shearing make the prism taller?');
        if(revealed)info+=' · h = '+g.h+' cm · '+T('側棱','Lateral edge')+' = '+f(Math.hypot(g.h,g.s))+' cm · '+(g.s?T('至少一個側面變成非長方形的平行四邊形。','At least one lateral face becomes a nonrectangular parallelogram.'):T('側面均為長方形。','All lateral faces are rectangles.'));
        answers.innerHTML=button('reveal',T('顯示量度','Reveal measures'));
      }else if(state.tab===4){
        scene('main-view',g.faces,{extent,structure:g});showFaces=state.feature==='face';
        info=T('逐一標記。旋轉後，同一個頂點、棱或面只算一次。','Mark each feature. Its identity survives rotation.')+' · '+picked.size+' / '+({face:g.n+2,edge:3*g.n,vertex:2*g.n}[state.feature]);
      }
    }else if(state.tab===0){
      scene('main-view',g.faces,{extent});showFaces=true;
      const values=[g.B,g.B,...g.edges.map(e=>e*g.h)];
      info=T('已上色','Painted')+' '+picked.size+' / '+g.faces.length+' · '+f([...picked].reduce((s,i)=>s+(values[i]||0),0))+' cm²';
      if(picked.size)info+='<br>'+[...picked].map(i=>(i<2?'B'+(i+1):'S'+(i-1))+' = '+(i<2?f(g.B):f(g.edges[i-2])+' × '+g.h)+' cm²').join(' · ');
      if(picked.size<g.faces.length)info+=' · '+T('旋轉找未上色的面。','Rotate to find unpainted faces.');
    }else if(state.tab===1||state.tab===2){
      const t=state.t/100,net=M.net(g,t,Math.min(state.attach,g.n-1)),flat={yaw:0,pitch:0,zoom:cam.zoom};
      scene('main-view',state.tab===1?net:g.faces,{extent:Math.max(20,g.P*1.05),camera:state.tab===1&&t===1&&!cameraOverride?flat:cam,wire:state.tab===1&&t===1});
      if(state.tab===2)scene('net-view',net.slice(2),{extent:Math.max(20,g.P*1.05),camera:t===1?flat:cam,wire:true,faceOffset:2});
      showFaces=true;
      info=state.tab===1?T('預測哪兩面是底面，並找出將會重合的側棱。','Predict the bases and which edges will meet.')+' · '+state.t+'%':T('先預測：側面帶拼合後的總長是多少？','Predict the combined length of the lateral strip.');
      answers.innerHTML=button('reveal',T('揭示結果','Reveal'))+button('bases',T('高亮 2B','Highlight 2B'))+button('sides',T('高亮 Ph','Highlight Ph'));
      if(revealed)info+='<br>P = '+g.edges.map(f).join(' + ')+' = '+f(g.P)+' cm · Ph = '+f(g.P*g.h)+' cm²<br>2B + Ph = 2 × '+f(g.B)+' + '+f(g.P*g.h)+' = '+f(g.T)+' cm²';
    }else if(state.tab===3){
      let a=g,b;
      if(state.compare==='height')b=M.geometry(g.p,g.h*1.5);
      else if(state.compare==='area')b=M.geometry(M.base('rectangle',state.w*1.25,g.B/(state.w*1.25)),g.h);
      else {a=M.geometry(M.base('rectangle',state.w,state.d),state.h);b=M.geometry(M.base('rectangle',state.w*1.5,state.d),a.V/(state.w*1.5*state.d));}
      const scale=Math.max(extent,a.h*1.3,b.h*1.3,...b.p.flat().map(v=>Math.abs(v)*1.3));
      scene('main-view',a.faces,{extent:scale,readOnly:true});scene('second-view',b.faces,{extent:scale,readOnly:true});
      info=[a,b].map((v,i)=>'AB'[i]+' · h '+f(v.h)+' cm · B '+f(v.B)+' cm² · P '+f(v.P)+' cm · V '+f(v.V)+' cm³ · '+T('總面積','Total surface area')+' '+f(v.T)+' cm²').join('<br>');
    }else if(state.tab===4){
      const mode=state.mistake,b=mode==='oblique'?M.geometry(g.p,g.h,3):g;
      scene('main-view',mode==='open'?b.faces.map((p,i)=>i===1?null:p).filter(Boolean):b.faces,{extent,height:mode==='oblique'?b:null});
      const value={base:g.T-g.B,open:g.T-g.B,perimeter:2*g.B+g.B*g.h,volume:g.V,edge:2*g.B+g.P*Math.hypot(g.h,3)}[mode];
      info=mode==='oblique'?T('斜柱的側面不全是高為 h 的長方形，所以不可直接用 Ph。','The side faces are not all rectangles of height h, so Ph does not apply.'):T('完整外表面','Full surface')+' '+f(g.T)+' cm² · '+(mode==='open'?T('實際覆蓋面積','Area to cover'):T('比較錯式','Compare wrong calculation'))+' '+f(value)+(mode==='volume'?' cm³':' cm²');
      if(mode==='open')info+=' · '+T('材料費','Material cost')+' $'+f(value*state.quantity*state.cost);
    }
    if(state.tab===5){
      scene('main-view',g.faces,{extent,height:!surface&&quiz.type==='height'?g:null,section:!surface&&quiz.type==='section'?g.section(.55):null});showFaces=quiz.type==='bases';
      const prompts={bases:T('選一組有效底面','Select a valid pair of bases'),name:T('底面有多少條邊？','How many sides does the base have?'),height:surface?T('已知總面積 '+f(g.T)+' cm²，求柱高。','Total surface area is '+f(g.T)+' cm². Find h.'):T('直接點選垂直柱高','Select perpendicular height on the model'),class:T('按數學性質分類','Classify by geometric properties'),section:T('平行截面與底面全等嗎？','Is the parallel section congruent to the base?'),definition:T('哪個條件定義稜柱？','Which condition defines a prism?'),face:T('求其中一個底面面積','Find the area of one base'),perimeter:T('求底面周界','Find base perimeter'),total:T('求總表面面積','Find total surface area'),cost:T('每 cm² $3.2，求包裝費','Find wrapping cost at $3.2 per cm²'),open:T('去掉一個底面後，求保留面的面積。','Remove one base. Find the remaining surface area.')};
      info=prompts[quiz.type]+'<br>'+T('底面坐標','Base coordinates')+' '+g.p.map(p=>'('+p.map(f).join(', ')+')').join(' · ')+(surface&&quiz.type==='height'?'':' · h = '+g.h+' cm');
      if(quiz.type==='bases')answers.innerHTML=button('validate',T('檢查','Check'));
      else if(quiz.type==='class')answers.innerHTML=button('ans:regular',T('正稜柱','Regular'))+button('ans:right',T('非正的直稜柱','Right, non-regular'))+button('ans:oblique',T('斜稜柱','Oblique'));
      else if(quiz.type==='section'||quiz.type==='definition')answers.innerHTML=quiz.type==='section'?button('ans:equal',T('全等','Congruent'))+button('ans:different',T('不全等','Not congruent')):button('ans:translation',T('沿固定向量平移底面','Translate a base by a fixed vector'))+button('ans:area',T('只需截面面積相等','Equal section areas alone'));
      else if(!surface&&quiz.type==='height')answers.innerHTML=button('ans:height',T('橙色垂線','Orange perpendicular'))+button('ans:edge',T('紫色側棱','Purple lateral edge'));
      else answers.innerHTML='<input id="answer" type="number" step="any" aria-label="'+T('答案','Answer')+'">'+button('grade',T('提交','Submit'));
    }
    if(showFaces)ft.innerHTML=g.faces.map((_,i)=>'<button data-face="'+i+'" aria-pressed="'+picked.has(i)+'">'+(i<2?'B'+(i+1):'S'+(i-1))+'</button>').join('');
    out.innerHTML=info+(message?'<br><strong>'+message+'</strong>':'');
  }
  let cameraOverride=false;
  function grade(value){
    const correct=typeof quiz.answer==='number'?Math.abs(value-quiz.answer)<.01:value===quiz.answer;
    message=correct?T('正確。','Correct.'):T('再核對幾何條件及所求量的單位。','Check the geometric conditions and the requested measurement.');
    if(surface)message+=' · B = '+f(quiz.g.B)+' cm² · P = '+f(quiz.g.P)+' cm · '+T('答案','Answer')+' '+f(quiz.answer);
    draw();
  }
  lab.addEventListener('input',e=>{
    const k=e.target.dataset.key;if(!k||e.target.value===''||!e.target.validity.valid)return;
    state[k]=e.target.type==='number'||e.target.type==='range'?+e.target.value:e.target.value;
    if(['kind','w','d'].includes(k)){edited=null;state.attach=0;picked.clear();const hinge=lab.querySelector('[data-key=attach]');if(hinge)hinge.value=0;}
    if(k==='level'){quiz=makeQuiz();picked.clear();}
    if(k==='feature')picked.clear();
    message='';draw();
  });
  function stop(){clearInterval(timer);timer=null;}
  function progress(value){state.t=Math.max(0,Math.min(100,value));const slider=document.querySelector('[data-key=t]');if(slider)slider.value=state.t;draw();}
  lab.addEventListener('click',e=>{
    const shape=e.target.dataset.structure??e.target.dataset.face;
    if(shape!==undefined){const id=/^\d+$/.test(shape)?+shape:shape;if(picked.has(id))picked.delete(id);else picked.add(id);draw();return;}
    if(e.target.dataset.pick){if(state.tab===5)grade(e.target.dataset.pick);return;}
    const a=e.target.dataset.action;if(!a)return;
    if(['zh','en','bi'].includes(a)){state.lang=a;ChapterFive.save(a);document.documentElement.lang=a==='en'?'en':'zh-Hant';controls();return;}
    if(a.startsWith('tab')){stop();state.tab=+a.slice(3);state.t=0;revealed=false;picked.clear();message='';controls();return;}
    if(a==='next'){quiz=makeQuiz();cam={...R.isometric,yaw:Math.random()*6.28};picked.clear();message='';draw();return;}
    if(a==='reset'){stop();Object.assign(state,initial);edited=null;cam={...R.isometric};cameraOverride=false;picked.clear();message='';revealed=false;controls();return;}
    if(a==='validate'){const g=state.tab===5?quiz.g:model();const ok=picked.size===2&&g.bases.some(pair=>pair.every(i=>picked.has(i)));message=ok?T('這兩面全等、平行，對應頂點由同一向量平移。','The faces are congruent, parallel and related by one translation.'):T('選兩個全等、平行且由同一向量平移的面。','Select two congruent parallel faces related by a single translation.');draw();return;}
    if(a==='grade'){const input=document.querySelector('#answer');if(input?.value)grade(+input.value);return;}
    if(a.startsWith('ans:')){grade(a.slice(4));return;}
    if(a==='reveal')revealed=!revealed;
    if(a==='bases')picked=new Set([0,1]);
    if(a==='sides')picked=new Set(model().edges.map((_,i)=>i+2));
    if(a==='in'||a==='out')cam.zoom=Math.min(3,Math.max(.5,cam.zoom*(a==='in'?1.2:1/1.2)));
    if(['iso','front','side','top'].includes(a)){cameraOverride=true;Object.assign(cam,{iso:{yaw:R.isometric.yaw,pitch:R.isometric.pitch},front:{yaw:0,pitch:0},side:{yaw:Math.PI/2,pitch:0},top:{yaw:0,pitch:-Math.PI/2}}[a]);}
    if(a==='step'||a==='stepBack'){stop();progress(state.t+(a==='step'?25:-25));return;}
    if(a==='play'||a==='reverse'){if(timer){stop();return;}const d=a==='play'?1:-1;if(state.t===100&&d>0)progress(0);if(state.t===0&&d<0)progress(100);timer=setInterval(()=>{progress(state.t+d);if([0,100].includes(state.t))stop();},28);}
    draw();
  });
  const pointers=new Map();
  let pinch=null,vertex=null;
  lab.addEventListener('pointerdown',e=>{
    const svg=e.target.closest('svg');if(!svg)return;
    if(e.target.dataset.baseVertex!==undefined)vertex=+e.target.dataset.baseVertex;
    else if(svg.id.endsWith('preview'))return;
    if(vertex!==null)svg.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
  });
  lab.addEventListener('pointermove',e=>{
    const old=pointers.get(e.pointerId);if(!old)return;
    const svg=e.target.closest('svg');
    if(svg&&!svg.hasPointerCapture(e.pointerId))svg.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId,[e.clientX,e.clientY]);
    if(vertex!==null){
      const v=new DOMPoint(e.clientX,e.clientY).matrixTransform(document.querySelector('#base-preview').getScreenCTM().inverse());
      const p=model().p.map(q=>[...q]);p[vertex]=[(v.x-280)/23,(245-v.y)/23];
      const turns=p.map((a,i)=>{const b=p[(i+1)%p.length],c=p[(i+2)%p.length];return (b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]);});
      const convex=p.every((a,i)=>p.every((c,j)=>{const b=p[(i+1)%p.length];return j===i||j===(i+1)%p.length||(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>.03;}));
      if(convex&&turns.every(v=>v>.03)&&p.every(q=>q.every(x=>Math.abs(x)<12)))edited=p;
    }else if(pointers.size===2){const [a,b]=pointers.values(),distance=Math.hypot(a[0]-b[0],a[1]-b[1]);if(pinch&&distance>0)cam.zoom=Math.min(3,Math.max(.5,cam.zoom*distance/pinch));pinch=distance;}
    else{cameraOverride=true;cam.yaw+=(e.clientX-old[0])*.012;cam.pitch+=(e.clientY-old[1])*.012;}
    draw();
  });
  for(const name of ['pointerup','pointercancel'])lab.addEventListener(name,e=>{pointers.delete(e.pointerId);pinch=null;vertex=null;});
  lab.addEventListener('wheel',e=>{if(!e.target.closest('svg'))return;e.preventDefault();cam.zoom=Math.min(3,Math.max(.5,cam.zoom*(e.deltaY<0?1.1:.91)));draw();},{passive:false});
  lab.addEventListener('keydown',e=>{if(!e.target.matches('svg'))return;if(e.key==='Home')cam={...R.isometric};else if(e.key==='ArrowLeft')cam.yaw-=.12;else if(e.key==='ArrowRight')cam.yaw+=.12;else if(e.key==='ArrowUp')cam.pitch-=.12;else if(e.key==='ArrowDown')cam.pitch+=.12;else return;e.preventDefault();cameraOverride=true;draw();});
  controls();
})();
