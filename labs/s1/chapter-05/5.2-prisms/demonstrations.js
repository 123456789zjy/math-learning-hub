/* S1 5.2. Each investigation has its own model, disclosures and camera. */
window.PrismLessons = (() => {
  const M = PrismMath, R = GeometryRenderer;
  const tabs = [
    ['建構','Build'], ['截面比較','Compare sections'], ['選兩底面','Find bases'],
    ['直柱與斜柱','Shear'], ['面、棱、頂點','Count'], ['練習','Practice'], ['命名與分類','Classify']
  ];
  const prompts = [
    ['只拉起一個頂點，能得到一模一樣的另一個底面嗎？','If we lift just one vertex, will the other base be an exact copy?'],
    ['要檢驗兩個立體是否都是稜柱，你會在哪裏切一刀？','Where would you cut to test whether both solids are prisms?'],
    ['放在桌上的面一定是底面嗎？找出可以配成兩底的面。','Must the face on the desk be a base? Find a possible pair of bases.'],
    ['把整個柱放平，跟只推開一個底面，哪個動作會改變側棱長度？','Which changes a lateral edge, laying the solid down or sliding one base?'],
    ['兩個面共用的棱算幾次？轉到背面，再認出剛才標記的位置。','How often should a shared edge count? Turn the prism and trace your marks.'],
    [], ['轉動、推斜、移動底面一個頂點，哪個動作會改變名稱？','Which name changes when we rotate, shear or move one base vertex?']
  ];
  const shapes = {
    triangle:['三角形','Triangle'],regular3:['正三角形','Equilateral triangle'],
    rectangle:['長方形','Rectangle'],square:['正方形','Square'],trapezium:['梯形','Trapezium'],
    pentagon:['正五邊形','Regular pentagon'],hexagon:['正六邊形','Regular hexagon'],
    irregular:['不規則五邊形','Irregular pentagon'], house:['屋形','House'],
    notch:['缺角形','Notched'],slot:['凹槽形','Channel'],fork:['十字形','Cross']
  };
  const triangleNames = {3:['三角柱','Triangular prism'],4:['四角柱','Quadrilateral prism'],
    5:['五角柱','Pentagonal prism'],6:['六角柱','Hexagonal prism'],8:['八角柱','Octagonal prism'],12:['十二角柱','Dodecagonal prism']};
  const solids = {pyramid:['稜錐','Pyramid'],frustum:['截頭稜錐','Frustum'],pinched:['中間收窄','Narrow waist'],
    bend:['折向','Bent'],equalEnds:['變闊窄','Changing proportions'],axial:['沿柱高切','Cut along height']};
  const features = {face:['面','Faces'],edge:['棱','Edges'],vertex:['頂點','Vertices']};
  const dimensions = {w:[2,10,.5],d:[2,8,.5],s:[-6,6,.5],h:[1,12,.5],t:[0,100,1],pull:[0,100,1]};
  const camera = (roll=0) => ({...R.isometric,roll,panX:0,panY:0});
  function assignIDs(n){
    const ids = Array.from({length:n+2},(_,i)=>'F'+(i+1));
    for(let i=ids.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    return ids;
  }
  function start(tab){
    const kind=['triangle','rectangle','triangle','rectangle','rectangle',null,'hexagon'][tab];
    const cam=camera([2,6].includes(tab)?-Math.PI/2:0);
    if(kind==="triangle")cam.yaw=Math.PI/3;
    if(tab===2)cam.yaw=.32+Math.random()*.82;
    return {
      shape:{kind,w:6,d:4,h:tab===3?4:5,s:0,p:null,t:50,pull:0,stage:0,solid:'pyramid'},
      ui:{cam,feature:'face',pair:0,facet:0,ids:assignIDs(3),selected:[],marked:{face:[],edge:[],vertex:[]}},
      reveal:{}
    };
  }
  const fmt = v=>String(+v.toFixed(3));
  const measure = v=>(Math.abs(+fmt(v)-v)>1e-9?'≈ ':'= ')+fmt(v);
  const ring = s=>s.p||(s.triCase?[[0,0],[s.w,0],[s.w/3,s.d]]:M.base(s.kind,s.w,s.d));
  function triangleAltitude(base,index){
    const a=base[index],b=base[(index+1)%3],head=base[(index+2)%3];
    const run=b.map((x,i)=>x-a[i]);
    const t=run.reduce((v,x,i)=>v+x*(head[i]-a[i]),0)/run.reduce((v,x)=>v+x*x,0);
    const foot=a.map((x,i)=>x+t*run[i]);
    return {a,b,head,foot,t,alongBase:t<.5?b:a,height:M.hypot(head,foot)};
  }
  function model(data,tab){
    const {shape:s,ui:u,reveal:r}=data;
    const g=M.geometry(ring(s),s.h,s.s,tab===6&&u.bent?'bend':'prism');
    const out={s,u,r,g,tab};
    if(tab===3&&g.n===3)out.alt=triangleAltitude(g.rows[0],u.triEdge||0);
    if(tab===1){
      out.axial=s.solid==='axial';
      out.other=out.axial?g:M.geometry(g.p,s.h,s.s,s.solid);
      out.a=g.section(s.t/100);
      out.b=out.axial?M.axial(g,s.t/100):out.other.section(s.t/100);
    }
    if(tab===2&&u.checked&&u.selected.length===2)out.test=M.checkBases(g,...u.selected);
    return out;
  }
  function button(a,label,pressed,disabled=false){
    return '<button type="button" data-action="'+a+'"'+(pressed==null?'':' aria-pressed="'+!!pressed+'"')+(disabled?' disabled':'')+'>'+label+'</button>';
  }
  const group = html=>'<div class="band52">'+html+'</div>';
  function controls(ctx,T,playing){
    const {s,u,r,g,tab,test,axial,alt}=ctx;
    const show=(k,z,e)=>button('display-'+k,T(z,e),!!r[k]);
    const select=(key,dict,value,z,e)=>'<label class="choice52"><span>'+T(z,e)+'</span><select data-key="'+key+'">'+
      Object.entries(dict).map(([k,v])=>'<option value="'+k+'"'+(k===value?' selected':'')+'>'+T(...v)+'</option>').join('')+'</select></label>';
    function field(k,z,e){
      const [min,max,step]=dimensions[k],name=T(z,e);
      const attrs=' min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[k]+'" aria-label="'+name+'"';
      const slider=['pull','t'].includes(k);
      return '<div class="measure52"><span>'+name+'</span><input type="range" '+(slider?'data-key':'data-bind')+'="'+k+'"'+attrs+'>'+
        '<input type="number" '+(slider?'data-bind':'data-key')+'="'+k+'"'+attrs+'></div>';
    }
    const preset = s.p?{custom:[g.n+' 邊形 · 自訂',g.n+' sides · Edited'],...shapes}:shapes;
    const choices=tab===1?Object.fromEntries(['triangle','rectangle','square','trapezium','pentagon','hexagon'].map(k=>[k,shapes[k]])):preset;
    const base=select('kind',choices,s.p?'custom':s.kind,'底形','Base');
    const side=tab===0?field('s','目標平移','Target shift'):field('s','平移','Shift');
    const height=tab===0?field('h','目標柱高','Target height'):field('h','柱高','Height');
    const onAxis=tab===1&&axial;
    const fixed=onAxis||tab===1&&s.solid==='equalEnds';
    const regular=['regular3','pentagon','hexagon'].includes(s.kind);
    const sizes=(s.p?button('restore-shape',T('還原底形','Restore base')):
      field('w',regular?'外接圓直徑':s.kind==='square'?'邊長':'闊',regular?'Diameter':s.kind==='square'?'Side':'Width')+
      (regular||s.kind==='square'?'':field('d','深','Depth')));
    let core='',more='',hint='';
    if(tab===0){
      core=base+group([['原底','Base'],['兩底','Copy'],['連棱','Join'],['實體','Solid']].map((v,i)=>button('stage-'+i,T(...v),s.stage===i)).join(''))+
        '<input type="range" data-key="stage" min="0" max="3" value="'+s.stage+'" aria-label="'+T('建構階段','Stage')+'" class="stage52">'+
        field('pull','拉出 %','Pull %')+group(show('roles','看底形','Inspect base')+show('correspondence','對應頂點','Match vertices')+
          (r.correspondence?button('next-pair',T('換另一對','Next pair')):''))+height+side;
      more=sizes;
      hint=T('拖青點改底形，沿虛線拉橙點。拖空白處轉動。','Reshape with teal dots. Pull the orange grip. Drag empty space to turn.');
    }else if(tab===1){
      const options=Object.fromEntries(Object.entries(solids).map(([id,names],i)=>
        [id, id==='axial'||r.cut&&r.details?names:['立體 '+(i+1),'Solid '+(i+1)]]));
      core=select('solid',options,s.solid,'乙','B')+group(show('cut','切一刀','Cut')+
        button('play',playing?T('暫停','Pause'):T('播放','Play'),playing))+
        (r.cut?field('t',axial?'位置 %':'高度 %',axial?'Position %':'Height %')+
        group(show('details','比較量度','Measures')+show('overlay','疊合','Overlay')+
        (axial?'':show('path','追蹤頂點','Trace vertex'))):'');
      if(!fixed)core+=base;
      more=sizes+height+(onAxis?'':side);
      hint=axial?T('甲沿柱高移動平行切面。乙沿底面深度移動直切面。','A slides parallel to the base. B moves a vertical cut through the depth.'):
        T('拖其中一個切面把手，兩邊同時移動。兩幅截面圖共用一把尺。','Drag either cut grip. Both sections move together at the same scale.');
    }else if(tab===2){
      core=group(button('turn',T('換個方向','Turn'))+button('challenge',T('換一個立體','New solid')))+
        group([...u.ids].sort((a,b)=>a.slice(1)-b.slice(1)).map(id=>{
          const i=u.ids.indexOf(id);return button('face-'+i,id,u.selected.includes(i));
        }).join(''))+
        group(button('validate',T('核對兩面','Check pair'),u.checked,u.selected.length!==2)+
        button('clear-pick',T('重選','Retry'))+(test?.valid?show('height','標柱高','Height')+button('blind',T('藏起再找','Find again')):''))+
        base+side;
      more=sizes+height;
      hint=T('點圖上的面或面號。轉動後，面號仍跟隨原來的面。','Pick faces or their IDs. Turn the model and follow the same IDs.');
    }else if(tab===3){
      core=group(button('lay',T('放平／直立','Lay down / stand'))+button('straight',T('回正','Straighten'))+
        button('compare-alt',T('兩種高','Two heights'),!!s.triCase))+
        group((alt?show('altitude','三角形的高','Triangle altitude'):'')+show('prismH','柱高','Prism height')+show('lateral','側棱','Lateral edge')+show('details','量度','Measures'))+
        (alt&&r.altitude?group(['AB','BC','CA'].map((edge,i)=>button('tri-edge-'+i,edge,i===(u.triEdge||0))).join('')):'')+
        side+height+group(show('height','同看柱高與側棱','Height and edge')+show('roles','兩底','Bases')+
        show('side','看側面','Side face')+(r.side?button('next-side',T('換另一面','Next side')):''))+base;
      more=sizes;
      hint=s.triCase?T('拖 C 改變底形。選 AB、BC 或 CA 再找三角形的高。','Drag C to change the base. Choose AB, BC or CA and find its altitude.'):
        T('橙點調柱高，紫點只推移上底。轉動圖形後再試。','Orange changes the height. Purple slides the other base. Try again after turning.');
    }else if(tab===4){
      core=select('feature',features,u.feature,'標記','Mark')+
        group(show('hiddenStructure','透視輔助','Hidden parts')+button('clear-marks',T('清除這組','Clear set')))+
        group(show('details','分組查漏','Check groups')+show('rule','延伸','Generalise'))+base;
      more=sizes+height+side;
      hint=T('點一下作記號，再點取消。轉動後，試找出仍未標記的部分。','Tap to mark or unmark. Turn the solid to find the parts you missed.');
    }else{
      core=group(button('lay',T('放平／直立','Lay down / stand'))+button('bent',u.bent?T('拉直側棱','Straighten edges'):T('中途轉向','Bend halfway'),u.bent))+
        group(show('roles','指定底面','Bases')+show('regular','等邊等角','Sides and angles')+show('height','垂直關係','Perpendicularity'))+
        group(show('details','判別及命名','Classify')+button('straight',T('推移歸零','Zero shift')))+
        side;
      more=base+sizes+height;
      hint=T('拖底面頂點改形。先判斷是否稜柱，再說出每個名稱需要的條件。','Drag a base vertex. Decide whether this is a prism before justifying each name.');
    }
    if(s.p){
      const span=k=>Math.max(...s.p.map(p=>p[k]))-Math.min(...s.p.map(p=>p[k]));
      more='<p>'+T('外框闊和深','Bounding width and depth')+' · '+fmt(span(0))+' × '+fmt(span(1))+' cm</p>'+more;
    }
    return {core,more,hint};
  }
  function feedback(c,T){
    const {s,u,r,g,tab,test}=c;
    if(tab===0){
      const letter=String.fromCharCode(65+u.pair);
      const current=s.pull&&s.pull!==100?
        T('目前柱高','Current height')+' '+fmt(s.h*s.pull/100)+' cm · '+T('平移','Shift')+' '+fmt(s.s*s.pull/100)+' cm. ':'';
      return current+(r.correspondence?letter+' → '+letter+'′ · '+T('兩點相隔','Separation')+' '+measure(Math.hypot(s.h,s.s)*s.pull/100)+' cm. ':'')+
        (r.roles&&r.correspondence&&s.pull?T('再換一對，方向和距離有變嗎？','Change the pair. Does its direction or distance change?'):'');
    }
    if(tab===1){
      if(!r.cut)return '';
      const status=c.axial?T('甲平行於底面，乙垂直於底面。','A is parallel to the base. B is perpendicular to it.'):T('甲、乙的切面均平行於底面。','Both cutting planes are parallel to their bases.');
      if(!r.details)return status;
      const area=p=>M.area(p.map(([x,y,z])=>[x,p===c.b&&c.axial?y:z]));
      const reason={
        pyramid:T('越近頂點，截面越小。到頂只剩一點。','Sections shrink to a single point at the apex.'),
        frustum:T('乙的頂邊是原來的一半。比較兩端及中段。','B ends with half-length edges. Compare both ends and the middle.'),
        pinched:T('兩端全等，中段收窄。只看兩端足夠嗎？','The ends match, but the middle narrows. Are two ends enough?'),
        bend:T('乙的平行截面全等，但對應點中途轉向，不能以這兩端作底。','The sections match but the paths turn halfway. These ends cannot be the bases.'),
        equalEnds:T('乙兩端等積。把一端轉動後能否疊合？再切中間。','B has equal end areas. Can you match the ends by turning? Cut midway too.'),
        axial:T('同一個直三角柱，沿不同方向切，形狀可以不同。','The same triangular prism can have different sections in different directions.')
      };
      return status+' <strong>A '+measure(area(c.a))+' cm² · B '+measure(area(c.b))+' cm²</strong> '+reason[s.solid];
    }
    if(tab===2){
      const remember=u.again&&u.selected.length===2?(u.again.every(n=>u.selected.includes(n))?T('找回原來的兩面。','You found the original pair.'):T('這次選了另一對面。','You chose a different pair.')):'';
      if(!test)return u.again?T('轉動後找回剛才的兩面。','Find the original two faces again.'):'';
      const checks=[['congruent','全等','Congruent'],['parallel','平行','Parallel'],['translation','同一平移','One translation'],['connected','餘面一一接合','Matching sides']];
      return remember+checks.map(([key,z,e])=>'<span class="'+(test[key]?'pass52':'fail52')+'">'+(test[key]?'✓ ':'× ')+T(z,e)+'</span>').join(' ')+
        (test.valid?(r.height?' · h '+measure(test.height)+' cm':''):T(' 轉動再看看，哪一面能整塊移到另一面？',' Turn again. Which face can slide onto the other?'));
    }
    if(tab===3){
      const i=u.facet,j=(i+1)%g.n;
      const rectangle=!s.s||Math.abs(g.p[i][0]-g.p[j][0])<1e-8;
      const facts=[];
      if(r.side)facts.push(T('第 '+(i+1)+' 個側面','Lateral face '+(i+1))+' · '+(rectangle?T('長方形','Rectangle'):T('非長方形的平行四邊形','Non-rectangular parallelogram')));
      if(c.alt&&r.altitude)facts.push(T('三角形的高','Triangle altitude')+(r.details?' '+measure(c.alt.height)+' cm':''));
      if(r.prismH)facts.push('<strong>h'+(r.details?' = '+s.h+' cm':'')+'</strong>');
      if(r.lateral)facts.push(T('側棱','Lateral edge')+(r.details?' '+measure(Math.hypot(s.h,s.s))+' cm':''));
      if(r.details&&!(r.prismH||r.lateral||r.altitude))facts.push(T('選擇想量的線段。','Choose a segment to measure.'));
      if(r.prismH&&r.lateral)facts.push(s.s?T('平推一個底面，兩底平面的垂直距離不變。','Sliding a base sideways leaves the perpendicular distance unchanged.'):
        T('側棱與底面垂直，同一線段也表示柱高。','The lateral edge is perpendicular to the base and shows the height too.'));
      return facts.join(' · ');
    }
    if(tab===4){
      const names={face:[T('底面','Bases'),T('側面','Sides')],edge:[T('底棱','Base edges'),T('側棱','Lateral edges')],vertex:[T('原底','First base'),T('另一底','Other base')]};
      const counts={face:[2,g.n],edge:[2*g.n,g.n],vertex:[g.n,g.n]};
      const parts=counts[u.feature],items=u.marked[u.feature],a=items.filter(i=>i<parts[0]).length;
      return T('已標記'+features[u.feature][0],features[u.feature][1]+' marked')+' <strong>'+items.length+'</strong>'+
        (r.details?' · '+names[u.feature].map((name,i)=>name+' '+(i?items.length-a:a)+' / '+parts[i]).join(' · '):'')+
        (r.rule?'<br>'+T('底面邊數','Base edges')+' n = '+g.n+' · '+T('頂點','Vertices')+' 2n · '+T('棱','Edges')+' 3n · '+T('面','Faces')+' n + 2':'');
    }
    const name=triangleNames[g.n]||[g.n+' 角柱',g.n+'-gonal prism'];
    const facts=[];
    if(r.roles)facts.push(T('每個指定底面有 '+g.n+' 條邊','Each chosen base has '+g.n+' edges'));
    if(r.regular){
      const {lengths,angles}=PolygonMath.classify(g.p);
      const equal=values=>Math.max(...values)-Math.min(...values)<1e-7;
      facts.push(g.regular?T('等邊且等角','Equal sides and angles'):
        T('底面不是正多邊形','The base is not regular')+' · '+
        (equal(lengths)?T('等邊','Equal sides'):T('邊長不全相等','Unequal sides'))+' · '+
        (equal(angles)?T('等角','Equal angles'):T('角度不全相等','Unequal angles')));
    }
    if(r.height)facts.push(u.bent?T('側棱中途轉折','The sides bend'):s.s?T('側棱不垂直於指定底面','Edges oblique to the bases'):T('側棱垂直於指定底面','Edges perpendicular to the bases'));
    if(r.details)facts.push(u.bent?T('非稜柱。中途轉折處有四條棱交於一點，稜柱每個頂點只連三條棱。','Not a prism. Four edges meet at a bend, but only three meet at each prism vertex.'):
      T(...name)+' · '+(s.s?T('斜稜柱','Oblique prism'):T('直稜柱','Right prism'))+' · '+
      (!s.s&&g.regular?T('也是正稜柱（正角柱）','Also a regular prism'):
        !s.s?T('底面不正，所以不是正稜柱。','Not regular because the base is not regular.'):
        g.regular?T('底面雖正，但側棱不垂直於底面。','The base is regular, but the lateral edges are not perpendicular to it.'):
        T('底面不正，側棱也不垂直於底面。','The base is not regular and the edges are oblique.')));
    return facts.join(' · ');
  }
  return {start,model,controls,feedback,assignIDs,camera,button,tabs,prompts,features,dimensions,ring,fmt};
})();
