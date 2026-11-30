(() => {
  const M=PrismMath,R=GeometryRenderer,lab=document.querySelector('#lab'),surface=document.body.dataset.lab==='54';
  const initial={kind:'triangle',w:6,d:4,h:5,s:0,t:0,attach:0,stage:3,quantity:1,cost:2,compare:'height',level:'foundation',solid:'pyramid',feature:'face',mistake:'base'};
  const state={...initial,lang:ChapterFive.read(),tab:0}; let cam={...R.isometric},picked=new Set(),message='',timer=null,quiz,edited=null;
  const presentation=Array.from({length:5},()=>({details:false,roles:false,cut:false,height:false,strip:false,correspondence:false,pair:0,hiddenStructure:false,measureNet:false}));
  const display=()=>presentation[state.tab];
  const T=(z,e)=>state.lang==='zh'?z:state.lang==='en'?e:z+' / '+e;
  const f=v=>String(+v.toFixed(3));
  const names=()=>({triangle:T('三角形','Triangle'),rectangle:T('長方形','Rectangle'),square:T('正方形','Square'),trapezium:T('梯形','Trapezium'),pentagon:T('五邊形','Pentagon'),hexagon:T('六邊形','Hexagon'),notch:T('缺角底面','Notched base')});
  const solidNames=()=>({pyramid:T('稜錐','Pyramid'),frustum:T('截頭稜錐','Frustum'),pinched:T('中間收窄','Pinched solid'),bend:T('截面全等但平移方向改變','Congruent sections, changing translation direction')});
  const buttons=()=>surface?[T('逐面上色','Paint faces'),T('摺合與展開','Fold and unfold'),T('側面帶與總面積','Lateral strip and total'),T('比較','Compare'),T('應用及反例','Applications and misconceptions'),T('練習','Practice')]:[T('建構','Build'),T('平行截面','Parallel sections'),T('選兩底面','Find bases'),T('直柱與斜柱','Right and oblique'),T('面、棱、頂點','Faces, edges, vertices'),T('分類與練習','Classify and practise')];
  const button=(a,l)=>'<button data-action="'+a+'">'+l+'</button>';
  const faceLabel=(i,roles)=>roles?(i<2?'B'+(i+1):'S'+(i-1)):'F'+(i+1);
  function disclose(key, showZh, showEn, hideZh, hideEn){
    const pressed=display()[key];
    return '<button data-action="display-'+key+'" aria-pressed="'+pressed+'">'+(pressed?T(hideZh,hideEn):T(showZh,showEn))+'</button>';
  }
  function showView(id,visible){
    const svg=document.querySelector('#'+id);
    if(!svg)return;
    svg.toggleAttribute('hidden',!visible);
    if(!visible)svg.innerHTML='';
  }
  const field=(key,label,min,max,step=1,slider=false)=>'<label>'+label+' <input aria-label="'+label+'" data-key="'+key+'" type="'+(slider?'range':'number')+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'"></label>';
  const select=(key,values)=>'<select data-key="'+key+'" aria-label="'+key+'">'+Object.entries(values).map(([v,n])=>'<option value="'+v+'" '+(state[key]==v?'selected':'')+'>'+n+'</option>').join('')+'</select>';
  const svg=(id,label)=>'<svg id="'+id+'" tabindex="0" viewBox="0 0 640 360" aria-label="'+label+'"></svg>';
  const model=()=>M.geometry(edited||M.base(state.kind,state.w,state.d),state.h,surface?0:state.s);
  const makeQuiz=()=>M.question(surface,state.level);
  quiz=makeQuiz();
  function scene(id,faces,options={}){
    const el=document.querySelector('#'+id);
    if(!el)return;
    const {camera=cam,extent=24,section,wire=false,readOnly=false,faceOffset=0,roles=false,labels=!readOnly}=options;
    const vertices=faces.flat();
    if(!vertices.length){el.innerHTML='';return;}
    const center=[0,1,2].map(i=>(Math.min(...vertices.map(p=>p[i]))+Math.max(...vertices.map(p=>p[i])))/2);
    const shift=p=>p.map((v,i)=>v-center[i]);
    const scale=290/extent;
    const project=p=>R.project(shift(p),camera,320,180,scale);
    const rightAngle=(foot,alongHeight,alongBase)=>R.rightAngle(shift(foot),shift(alongHeight),shift(alongBase),camera,320,180,scale,.9,'#a7520e');
    const poly=(p,attributes)=>'<polygon points="'+p.map(v=>project(v).slice(0,2).join(',')).join(' ')+'" '+attributes+'/>';
    const mark=(p,label,attrs='')=>{const [x,y]=project(p);return '<text x="'+x+'" y="'+y+'" text-anchor="middle" '+attrs+'>'+label+'</text>';};
    const midpoint=(a,b)=>a.map((v,i)=>(v+b[i])/2);
    const line=(a,b,color,attrs='')=>{const e=R.edge(project(a),project(b));return '<line x1="'+e.x1+'" y1="'+e.y1+'" x2="'+e.x2+'" y2="'+e.y2+'" stroke="'+color+'" stroke-width="3" '+attrs+'/>';};
    const ordered=faces.map((p,i)=>({p,i:i+faceOffset,z:R.depth(p.map(v=>v.map((x,j)=>x-center[j])),camera)})).sort((a,b)=>b.z-a.z);
    const visible=ordered.filter(({p})=>wire||R.facesViewer(p,camera));
    el.innerHTML=visible.map(({p,i})=>{
      const active=!readOnly&&picked.has(i);
      const color=active?'#f1bf58':roles&&i<2?'#77c9be':['#b9d5ee','#c7dbed','#a9c9df'][i%3];
      const avg=[0,1,2].map(j=>p.reduce((s,v)=>s+v[j],0)/p.length);
      return poly(p,'data-face="'+i+'" fill="'+color+'" fill-opacity="'+(wire?.27:1)+'" stroke="#244259" stroke-width="1.7"')+(labels?mark(avg,faceLabel(i,roles)):'');
    }).join('');
    if(section)el.innerHTML+=poly(section,'data-prism-section fill="#ffd17b" fill-opacity=".72" stroke="#966000" stroke-width="2" stroke-dasharray="6 4"');
    if(options.correspondence){
      const {rows,n}=options.correspondence, index=display().pair%n;
      const a=rows[0][index],b=rows[1][index],name=String.fromCharCode(65+index);
      el.innerHTML+=line(a,b,'#a7520e','data-prism-correspondence stroke-dasharray="6 4"')+
        mark(a,name,'data-prism-match dy="16"')+mark(b,name+'′','data-prism-match dy="-9"');
    }
    if(options.netMeasures){
      const {edges,h}=options.netMeasures, sideFaces=faces.slice(faceOffset?0:2);
      el.innerHTML+=sideFaces.map((p,i)=>{
        const span=midpoint(p[0],p[1]), anchor=span.map((v,j)=>v+.32*(p[2][j]-p[1][j]));
        return mark(anchor,f(edges[i])+' cm','data-net-measure="width"');
      }).join('');
      const side=sideFaces[0];
      if(side)el.innerHTML+=line(side[1],side[2],'#a7520e')+
        rightAngle(side[1],side[2],side[0])+mark(midpoint(side[1],side[2]),f(h)+' cm','data-net-measure="height" dx="-8" dy="-8"');
    }
    if(options.height){
      const g=options.height,[a,alongBase]=g.rows[0],[x,,z]=a,b=[x,g.h,z],c=g.rows[1][0];
      if(g.s)el.innerHTML+=line(b,c,'#a7520e','stroke-dasharray="5 3" opacity=".55"');
      el.innerHTML+=line(a,c,'#6754ae','data-pick="edge"')+line(a,b,'#a7520e','data-pick="height" stroke-dasharray="5 3"')+
        rightAngle(a,b,alongBase)+mark([x-.6,g.h/2,z],'h');
    }
    if(options.structure){
      const g=options.structure,shown=new Set(visible.map(({i})=>i)),n=g.n,showHidden=display().hiddenStructure;
      const previous=i=>2+(i+n-1)%n;
      if(state.feature==='vertex')el.innerHTML+=g.rows.flatMap((row,k)=>row.map((p,i)=>{
        const front=[k,2+i,previous(i)].some(j=>shown.has(j)), id='V'+(k*n+i);
        if(!front&&!showHidden)return '';
        const [x,y]=project(p),color=picked.has(id)?'#e49b24':front?'#113f55':'#68788c';
        return '<circle data-structure="'+id+'" cx="'+x+'" cy="'+y+'" r="6" fill="'+(front?color:'white')+'" stroke="'+color+'"'+(front?'':' stroke-dasharray="3 2"')+'/>';
      })).join('');
      if(state.feature==='edge')el.innerHTML+=g.rows[0].map((p,i)=>{
        const j=(i+1)%n,q=g.rows[1][i];
        return [[p,g.rows[0][j],i,[0,2+i]],[q,g.rows[1][j],i+n,[1,2+i]],[p,q,i+2*n,[2+i,previous(i)]]].map(([a,b,k,faces])=>{
          const front=faces.some(j=>shown.has(j)), id='E'+k;
          return front||showHidden?line(a,b,picked.has(id)?'#e49b24':front?'#426d83':'#68788c',
            'data-structure="'+id+'"'+(front?'':' stroke-dasharray="5 4"')):'';
        }).join('');
      }).join('');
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
    const g=model(),out=lab.querySelector('section > output'),ft=lab.querySelector('#face-tools'),answers=lab.querySelector('#answer-tools');
    for(const element of [lab.querySelector('#views'),lab.querySelector('#params'),out,ft,lab.querySelector('#views').nextElementSibling])element.hidden=state.tab===5;
    if(state.tab===5){ChapterAssessmentUI.mount(answers,surface?4:2,state.lang);return;}
    const activeAction=answers.contains(document.activeElement)?document.activeElement.dataset.action:null;
    const shown=display(),extent=20;let info='',showFaces=false;
    ft.innerHTML='';answers.innerHTML='';
    if(!surface){
      if(state.tab===0){
        const roles=shown.roles||state.stage<3;
        scene('main-view',g.faces.slice(0,state.stage===1?1:state.stage===2?2:g.faces.length),{extent,wire:state.stage<3,roles,labels:roles,
          correspondence:shown.correspondence&&state.stage>1?g:null});
        showView('base-preview',roles);
        if(roles)preview('base-preview',g.rows[0],true);
        info=roles?T('拖動平面底面頂點，沿固定向量平移形成全等底面。','Drag a base vertex and translate the base along a single vector.'):T('轉動立體，找出兩個形狀和大小相同的面。','Rotate the solid and look for two faces with the same shape and size.');
        if(state.stage===3)answers.innerHTML=disclose('roles','顯示底面','Show base faces','隱藏底面','Hide base faces');
        if(state.stage>1)answers.innerHTML+=disclose('correspondence','標記一對對應頂點','Mark a corresponding vertex pair','隱藏對應頂點','Hide corresponding vertices')+
          (shown.correspondence?button('next-pair',T('換另一對','Next pair')):'');
      } else if(state.tab===1){
        const alt=M.geometry(g.p,g.h,g.s,state.solid),t=state.t/100;
        const slice=shown.cut;
        scene('main-view',g.faces,{extent,wire:slice,section:slice?g.section(t):null,readOnly:true});scene('second-view',alt.faces,{extent,wire:slice,section:slice?alt.section(t):null,readOnly:true});
        for(const id of ['base-preview','second-preview'])showView(id,slice);
        if(slice){preview('base-preview',g.section(t));preview('second-preview',alt.section(t));}
        info=slice?T('兩切面均平行於底面。','Both planes are parallel to the bases.')+' · '+state.t+'%':
          T('先預測：平行截面移到另一位置，形狀和大小會怎樣變？','Predict how the shape and size of a parallel section will change as it moves.');
        if(slice&&shown.details)info+=' · '+f(g.B)+' cm² / '+f(M.area(alt.section(t).map(([x,y,z])=>[x,z])))+' cm² · '+(state.solid==='bend'?T('面積與形狀都相同，但對應頂點未沿同一直線移動。','Area and shape match, but corresponding vertices do not follow a straight line.'):T('斜切另作比較，這裏比較平行截面。','This test compares parallel sections. Other directions can give different shapes.'));
        answers.innerHTML=disclose('cut','顯示平行截面','Show parallel sections','隱藏平行截面','Hide parallel sections')+
          (slice?disclose('details','比較截面量度','Compare section measurements','隱藏截面量度','Hide section measurements'):'');
      }else if(state.tab===2){
        scene('main-view',g.faces,{extent});showFaces=true;
        info=T('選兩個底面，旋轉後再核對相同面。','Select two bases and rotate to check their identities.');
        answers.innerHTML=button('validate',T('檢查底面','Check bases'));
      }else if(state.tab===3){
        scene('main-view',g.faces,{extent,height:shown.height?g:null,labels:false});
        info=T('先預測：推斜後柱高會否增加？','Predict: does shearing make the prism taller?');
        if(shown.details)info+=' · h = '+g.h+' cm · '+T('側棱','Lateral edge')+' = '+f(Math.hypot(g.h,g.s))+' cm · '+(g.s?T('至少一個側面變成非長方形的平行四邊形。','At least one lateral face becomes a nonrectangular parallelogram.'):T('側面均為長方形。','All lateral faces are rectangles.'));
        answers.innerHTML=disclose('height','顯示柱高與側棱','Show height and lateral edge','隱藏柱高與側棱','Hide height and lateral edge')+
          disclose('details','顯示量度','Show measurements','隱藏量度','Hide measurements');
      }else if(state.tab===4){
        scene('main-view',g.faces,{extent,structure:g});showFaces=state.feature==='face';
        info=T('逐一標記。旋轉後，同一個頂點、棱或面只算一次。','Mark each feature. Its identity survives rotation.')+' · '+picked.size+(shown.details?' / '+({face:g.n+2,edge:3*g.n,vertex:2*g.n}[state.feature]):'');
        answers.innerHTML=(state.feature==='face'?'':disclose('hiddenStructure','顯示被遮擋的結構','Show hidden features','隱藏遮擋標記','Hide occlusion guides'))+
          disclose('details','顯示總數','Show total','隱藏總數','Hide total');
      }
    }else if(state.tab===0){
      scene('main-view',g.faces,{extent,roles:shown.roles});showFaces=true;
      const values=[g.B,g.B,...g.edges.map(e=>e*g.h)];
      info=T('已上色','Painted')+' '+picked.size;
      if(shown.details)info+=' · '+f([...picked].reduce((s,i)=>s+(values[i]||0),0))+' cm²';
      if(shown.details&&picked.size)info+='<br>'+[...picked].map(i=>faceLabel(i,shown.roles)+' = '+(i<2?f(g.B):f(g.edges[i-2])+' × '+g.h)+' cm²').join(' · ');
      if(picked.size<g.faces.length)info+=' · '+T('旋轉找未上色的面。','Rotate to find unpainted faces.');
      answers.innerHTML=disclose('roles','標記底面與側面','Label bases and lateral faces','隱藏面類別','Hide face roles')+
        disclose('details','顯示已選面積','Show painted area','隱藏已選面積','Hide painted area');
    }else if(state.tab===1||state.tab===2){
      const t=state.t/100,net=M.net(g,t,Math.min(state.attach,g.n-1)),flat={yaw:0,pitch:0,zoom:cam.zoom};
      const unfolded=t===1,netMeasures=unfolded&&shown.measureNet?g:null;
      const netExtent=state.tab===1?Math.max(20,g.P*1.05):Math.max(15,g.P*.78,g.h*1.22);
      scene('main-view',state.tab===1?net:g.faces,{extent:netExtent,camera:state.tab===1&&unfolded&&!cameraOverride?flat:cam,
        wire:state.tab===1&&unfolded,roles:shown.roles,netMeasures:state.tab===1?netMeasures:null});
      if(state.tab===2){
        showView('net-view',shown.strip);
        if(shown.strip)scene('net-view',net.slice(2),{extent:netExtent,camera:unfolded?flat:cam,wire:true,faceOffset:2,roles:shown.roles,netMeasures});
      }
      showFaces=true;
      info=state.tab===1?T('預測哪兩面是底面，並找出將會重合的側棱。','Predict the bases and which edges will meet.')+' · '+state.t+'%':T('先預測：側面帶拼合後的總長是多少？','Predict the combined length of the lateral strip.');
      answers.innerHTML=(state.tab===2?disclose('strip','顯示側面帶','Show lateral strip','隱藏側面帶','Hide lateral strip'):'')+
        button('bases',T('高亮兩個底面','Highlight the bases'))+button('sides',T('高亮側面','Highlight the lateral faces'))+
        (unfolded&&(state.tab===1||shown.strip)?disclose('measureNet','標記展開圖尺寸','Label net dimensions','隱藏尺寸標記','Hide dimension labels'):'')+
        disclose('details','顯示表面面積算式','Show surface area calculation','隱藏表面面積算式','Hide surface area calculation');
      if(netMeasures&&(state.tab===1||shown.strip))info+='<br>P = '+g.edges.map(f).join(' + ')+' = '+f(g.P)+' cm';
      if(shown.details)info+='<br>2B + Ph = 2 × '+f(g.B)+' + '+f(g.P)+' × '+f(g.h)+' = '+f(g.T)+' cm²';
    }else if(state.tab===3){
      let a=g,b;
      if(state.compare==='height')b=M.geometry(g.p,g.h*1.5);
      else if(state.compare==='area')b=M.geometry(M.base('rectangle',state.w*1.25,g.B/(state.w*1.25)),g.h);
      else {a=M.geometry(M.base('rectangle',state.w,state.d),state.h);b=M.geometry(M.base('rectangle',state.w*1.5,state.d),a.V/(state.w*1.5*state.d));}
      const scale=Math.max(extent,a.h*1.3,b.h*1.3,...b.p.flat().map(v=>Math.abs(v)*1.3));
      scene('main-view',a.faces,{extent:scale,readOnly:true});scene('second-view',b.faces,{extent:scale,readOnly:true});
      info=shown.details?[a,b].map((v,i)=>'AB'[i]+' · h '+f(v.h)+' cm · B '+f(v.B)+' cm² · P '+f(v.P)+' cm · V '+f(v.V)+' cm³ · '+T('總面積','Total surface area')+' '+f(v.T)+' cm²').join('<br>'):
        T('先比較立體 A 和 B，預測哪個總表面面積較大。','Compare solids A and B and predict which has greater total surface area.');
      answers.innerHTML=disclose('details','顯示比較數值','Show comparison values','隱藏比較數值','Hide comparison values');
    }else if(state.tab===4){
      const mode=state.mistake,b=mode==='oblique'?M.geometry(g.p,g.h,3):g;
      scene('main-view',mode==='open'?b.faces.map((p,i)=>i===1?null:p).filter(Boolean):b.faces,{extent,height:mode==='oblique'&&shown.details?b:null,labels:false});
      const value={base:g.T-g.B,open:g.T-g.B,perimeter:2*g.B+g.B*g.h,volume:g.V,edge:2*g.B+g.P*Math.hypot(g.h,3)}[mode];
      info=mode==='oblique'?T('斜柱的側面不全是高為 h 的長方形，所以不可直接用 Ph。','The side faces are not all rectangles of height h, so Ph does not apply.'):T('完整外表面','Full surface')+' '+f(g.T)+' cm² · '+(mode==='open'?T('實際覆蓋面積','Area to cover'):T('比較錯式','Compare wrong calculation'))+' '+f(value)+(mode==='volume'?' cm³':' cm²');
      if(!shown.details)info=T('先選定要計算的表面，再檢驗方法。','Identify which surfaces to measure before checking the method.');
      if(shown.details&&mode==='open')info+=' · '+T('材料費','Material cost')+' $'+f(value*state.quantity*state.cost);
      answers.innerHTML=disclose('details','驗證方法','Check the method','隱藏驗證','Hide the check');
    }
    if(showFaces)ft.innerHTML=g.faces.map((_,i)=>'<button data-face="'+i+'" aria-pressed="'+picked.has(i)+'">'+faceLabel(i,shown.roles)+'</button>').join('');
    out.innerHTML=info+(message?'<br><strong>'+message+'</strong>':'');
    if(activeAction)answers.querySelector('[data-action="'+activeAction+'"]')?.focus({preventScroll:true});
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
    if(k==='t')showMovement();
    message='';draw();
  });
  function stop(){clearInterval(timer);timer=null;}
  function showMovement(){
    if(!surface&&state.tab===1)display().cut=true;
    if(surface&&state.tab===2)display().strip=true;
  }
  function progress(value){state.t=Math.max(0,Math.min(100,value));const slider=document.querySelector('[data-key=t]');if(slider)slider.value=state.t;draw();}
  lab.addEventListener('click',e=>{
    const shape=e.target.dataset.structure??e.target.dataset.face;
    if(shape!==undefined){const id=/^\d+$/.test(shape)?+shape:shape;if(picked.has(id))picked.delete(id);else picked.add(id);draw();return;}
    if(e.target.dataset.pick){if(state.tab===5)grade(e.target.dataset.pick);return;}
    const a=e.target.dataset.action;if(!a)return;
    if(['zh','en','bi'].includes(a)){state.lang=a;ChapterFive.save(a);document.documentElement.lang=a==='en'?'en':'zh-Hant';controls();return;}
    if(a.startsWith('tab')){stop();state.tab=+a.slice(3);state.t=0;picked.clear();message='';controls();return;}
    if(a==='next'){quiz=makeQuiz();cam={...R.isometric,yaw:Math.random()*6.28};picked.clear();message='';draw();return;}
    if(a==='reset'){stop();Object.assign(state,initial);edited=null;cam={...R.isometric};cameraOverride=false;picked.clear();message='';Object.keys(display()).forEach(key=>{display()[key]=key==='pair'?0:false;});controls();return;}
    if(a==='validate'){const g=state.tab===5?quiz.g:model();const ok=picked.size===2&&g.bases.some(pair=>pair.every(i=>picked.has(i)));message=ok?T('這兩面全等、平行，對應頂點由同一向量平移。','The faces are congruent, parallel and related by one translation.'):T('選兩個全等、平行且由同一向量平移的面。','Select two congruent parallel faces related by a single translation.');draw();return;}
    if(a==='grade'){const input=document.querySelector('#answer');if(input?.value)grade(+input.value);return;}
    if(a.startsWith('ans:')){grade(a.slice(4));return;}
    if(a.startsWith('display-')){const key=a.slice(8);display()[key]=!display()[key];}
    if(a==='next-pair')display().pair=(display().pair+1)%model().n;
    if(a==='bases'||a==='sides'){
      const group=a==='bases'?[0,1]:model().edges.map((_,i)=>i+2);
      const same=picked.size===group.length&&group.every(i=>picked.has(i));
      picked=new Set(same?[]:group);
      display().roles=picked.size>0;
    }
    if(a==='in'||a==='out')cam.zoom=Math.min(3,Math.max(.5,cam.zoom*(a==='in'?1.2:1/1.2)));
    if(['iso','front','side','top'].includes(a)){cameraOverride=true;Object.assign(cam,{iso:{yaw:R.isometric.yaw,pitch:R.isometric.pitch},front:{yaw:0,pitch:0},side:{yaw:Math.PI/2,pitch:0},top:{yaw:0,pitch:-Math.PI/2}}[a]);}
    if(a==='step'||a==='stepBack'){stop();showMovement();progress(state.t+(a==='step'?25:-25));return;}
    if(a==='play'||a==='reverse'){if(timer){stop();return;}showMovement();const d=a==='play'?1:-1;if(state.t===100&&d>0)progress(0);if(state.t===0&&d<0)progress(100);timer=setInterval(()=>{progress(state.t+d);if([0,100].includes(state.t))stop();},28);}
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
