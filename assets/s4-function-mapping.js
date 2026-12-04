(function(root){
  'use strict';
  const {G,C,b,row,rev,ev,note} = root.S4LineTools;
  const setText = xs => '{'+xs.join(', ')+'}';
  const labels = {left:b('定義域','Domain'),right:b('上域','Co-domain')};
  const initial = () => ({left:[-2,0,1],right:[0,1,3,4],edges:[[-2,4],[0,0],[1,4]],source:-2,target:4,mode:'add',trace:'',msg:''});
  const outputs=(s,a)=>s.edges.filter(([x])=>x===a).map(e=>e[1]);
  const attained=s=>s.right.filter(y=>s.edges.some(e=>e[1]===y));
  const problems=s=>s.left.filter(x=>outputs(s,x).length!==1);
  function connect(s,a,y){
    if(!s.left.includes(a)||!s.right.includes(y))return s;
    const has=s.edges.some(([x,z])=>x===a&&z===y);
    let edges=s.edges;
    if(s.mode==='remove') edges=edges.filter(([x,z])=>x!==a||z!==y);
    else if(s.mode==='replace') edges=edges.filter(([x])=>x!==a).concat([[a,y]]);
    else if(!has) edges=edges.concat([[a,y]]);
    return {...s,source:a,target:y,trace:'source',edges,msg:s.mode==='add'&&has?'duplicate':''};
  }
  function act(s,key,value){
    if(key==='source'||key==='target') return {...s,[key]:Number(value),trace:key,msg:''};
    if(key==='mode')return {...s,mode:value,msg:''};
    if(key==='apply')return connect(s,s.source,s.target);
    if(key==='reverse')return {...s,[value]:s[value].slice().reverse(),msg:''};
    if(key==='addNode'){
      if(s[value].length>=8)return {...s,msg:'limit'};
      const next=Math.max(...s[value])+1;
      return {...s,[value]:[...s[value],next],[value==='left'?'source':'target']:next,msg:''};
    }
    if(key==='removeNode'){
      if(s[value].length===1)return {...s,msg:'last'};
      const isLeft=value==='left',sel=isLeft?'source':'target',v=s[sel],remain=s[value].filter(n=>n!==v);
      return {...s,[value]:remain,[sel]:remain[0],edges:s.edges.filter(e=>e[isLeft?0:1]!==v),msg:''};
    }
    return s;
  }
  function layout(s){
    const h=86+Math.max(s.left.length,s.right.length)*50;
    const xy=(col,n)=>[col==='left'?95:319,52+(s[col].indexOf(n)+.5)*(h-68)/s[col].length];
    function targetAt([x,y]){
      return s.right.find(n=>Math.abs(x-319)<36 && Math.abs(y-xy('right',n)[1])<=22);
    }
    return {h,xy,targetAt};
  }
  function diagram(s,u,interactive){
    const {h,xy}=layout(s);
    let parts='';
    for(const col of ['left','right']){
      const x=col==='left'?95:319;
      parts+='<rect x="'+(x-41)+'" y="38" width="82" height="'+(h-42)+'" rx="35" fill="none" stroke="'+C.grid+'" stroke-width="2"/>';
      parts+='<text x="'+x+'" y="23" text-anchor="middle" font-size="14">'+u.escape(u.t(...labels[col]))+'</text>';
    }
    for(const [a,y] of s.edges){
      const start=xy('left',a),end=xy('right',y),angle=Math.atan2(end[1]-start[1],end[0]-start[0]),dx=Math.cos(angle),dy=Math.sin(angle);
      const x1=start[0]+18*dx,y1=start[1]+18*dy,x2=end[0]-18*dx,y2=end[1]-18*dy;
      const active=interactive && (s.trace==='source'&&s.source===a || s.trace==='target'&&s.target===y);
      const color=active?C.orange:C.ink;
      parts+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+color+'" stroke-width="'+(active?3:1.8)+'"/>'+
        '<path d="M '+(x2-9*dx+4*dy)+' '+(y2-9*dy-4*dx)+' L '+x2+' '+y2+' L '+(x2-9*dx-4*dy)+' '+(y2-9*dy+4*dx)+'" fill="none" stroke="'+color+'" stroke-width="2"/>';
    }
    for(const col of ['left','right'])for(const n of s[col]){
      const [x,y]=xy(col,n),key=col==='left'?'source':'target',drag=interactive&&col==='left'?' data-lab-point="src'+n+'" data-x="'+x+'" data-y="'+y+'"':'';
      const sel=interactive&&s.trace===key&&s[key]===n;
      parts+='<g '+(interactive?'role="button" tabindex="0" data-lab-action="'+key+'" data-value="'+n+'" aria-label="'+u.escape(u.t(...labels[col])+' '+n)+'"':'')+drag+' style="touch-action:none">'+
        '<circle cx="'+x+'" cy="'+y+'" r="22" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="16" fill="'+C.paper+'" stroke="'+(sel?C.orange:C.teal)+'" stroke-width="'+(sel?3:1.5)+'"/>'+
        '<text x="'+x+'" y="'+(y+5)+'" text-anchor="middle" font-size="16" fill="'+C.ink+'">'+n+'</text></g>';
    }
    return u.svg(parts,b('由定義域指向上域的配對圖','Arrows from the domain to the co-domain'),414,h,interactive?'group':'img');
  }
  const board={title:b('建立與修改配對','Build and edit a mapping'),initial,act,fromDragStart:true,
    move(s,id,p){const target=layout(s).targetAt(p);return target===undefined?s:connect(s,Number(id.slice(3)),target);},
    dropAt(id,p,s){return layout(s).targetAt(p)!==undefined;},
    render(s,u){
      const hit=outputs(s,s.source),bad=problems(s);
      let fig=diagram(s,u,true);
      fig+=u.math('R = '+setText(s.edges.map(([x,y])=>'('+x+', '+y+')')));
      const right=attained(s);
      if(u.visible('hits')) fig+=ev(u,'hits',s.source+' 有 '+hit.length+' 個不同輸出。',s.source+' has '+hit.length+' distinct output(s).');
      if(u.visible('range')) fig+=ev(u,'range',(bad.length?'已到達的目標':'值域')+' = '+setText(right),(bad.length?'Attained targets':'Range')+' = '+setText(right));
      if(u.visible('verdict'))fig+=ev(u,'verdict',bad.length?'未構成函數。輸入 '+bad[0]+' 有 '+outputs(s,bad[0]).length+' 個輸出。':'每個輸入恰有一個輸出，構成函數。',bad.length?'Input '+bad[0]+' has '+outputs(s,bad[0]).length+' outputs, so this relation is not a function.':'Each input has exactly one output. This relation is a function.');
      const opts=xs=>xs.map(n=>[String(n),String(n)]);
      let controls=note(u,'每個右方的值都要有箭頭指向嗎？把左方節點拖往目標，或選擇兩個端點再操作。','Must every value on the right receive an arrow? Drag a left node to a target, or choose two endpoints and apply the operation.')+
        u.select('mode',b('箭頭操作','Arrow operation'),s.mode,[['add',b('加入','Add')],['remove',b('移除','Remove')],['replace',b('改配至單一目標','Replace with a single target')]])+
        row(u.select('source',b('輸入','Input'),s.source,opts(s.left)),u.select('target',b('目標','Target'),s.target,opts(s.right)),u.button('apply',b('套用到箭頭','Apply to arrow')));
      controls+=row(rev(u,'hits','追蹤所選輸入','Trace selected input'),rev(u,'range','揭示已到達的目標','Reveal attained targets'),rev(u,'verdict','檢驗函數條件','Test the function condition'));
      for(const [col,zh,en] of [['left','輸入','input'],['right','目標','target']])controls+=row(u.button('addNode',b('新增'+zh,'Add '+en),col),u.button('removeNode',b('刪除所選'+zh,'Remove selected '+en),col),u.button('reverse',b('反轉'+zh+'排列','Reverse '+en+' order'),col));
      const messages={duplicate:b('此箭頭已存在，配對只計一次。','This arrow already exists; each ordered pair counts once.'),limit:b('每組最多八個節點。','Each set allows up to eight nodes.'),last:b('保留至少一個節點，以便繼續比較。','Keep at least one node for this comparison.')};
      if(s.msg)controls+=note(u,...messages[s.msg]);
      return G.workspace(fig,controls);
    }};
  function parseSet(raw){
    const s=String(raw??'').normalize('NFKC').trim().replace(/^\{(.*)\}$/,'$1');
    if(s===''||s==='∅')return [];
    const xs=s.split(/[,、]/).map(x=>x.trim());
    if(!xs.every(x=>/^[-−]?\d+$/.test(x)))return null;
    return [...new Set(xs.map(x=>Number(x.replace('−','-'))))].sort((x,y)=>x-y);
  }
  function sameSet(raw,values){const got=parseSet(raw);return got!==null && got.length===values.length && values.every(x=>got.includes(x));}
  function practice(r,level){
    const rand=(lo,hi)=>G.integer(r,lo,hi);
    const a=rand(-6,-2),d=rand(1,3),s=initial();
    s.left=[a,a+d,a+2*d];s.right=[rand(-5,-1),0,rand(1,5)];
    const [x,y,z]=s.left,[p,q,t]=s.right;
    s.edges=[[x,p],[y,p],[z,q]];
    if(r()<.5){s.left.reverse();s.right.reverse();}
    const item={fields:[],figure:u=>diagram(s,u,false)};
    if(level===0){
      const target=r()<.5?p:q,values=s.edges.filter(e=>e[1]===target).map(e=>e[0]);
      item.prompt=b('哪些輸入指向 '+target+'？用逗號分隔。','Which inputs map to '+target+'? Separate their values with commas.');
      item.fields=[b('輸入','Inputs')];item.grade=v=>sameSet(v[0],values);
      item.solution=b('沿指向 '+target+' 的箭頭回溯，可找到 '+setText(values)+'。','Follow the arrows ending at '+target+' backwards to find '+setText(values)+'.');
    }else if(level===1){
      if(r()<.5)s.edges=[[x,t],[y,t],[z,t]];
      const used=attained(s),unused=s.right.filter(k=>!used.includes(k));
      item.prompt=b('寫出值域，以及上域內未被使用的值。各欄用逗號分隔。','List the range and the unused co-domain values. Use commas in each field.');
      item.fields=[b('值域','Range'),b('未使用的值','Unused values')];item.grade=v=>sameSet(v[0],used)&&sameSet(v[1],unused);
      item.solution=b('每個輸入都有一個箭頭，已到達 '+setText(used)+'；其餘 '+setText(unused)+'。','Every input has one arrow. The targets reached are '+setText(used)+' and the unused targets are '+setText(unused)+'.');
    }else{
      s.edges=[[x,p],[x,q],[z,t]];
      if(r()<.5)s.edges.push([x,t]);
      const count=outputs(s,x).length;
      item.prompt=b('保持兩個集合，修補圖中的關係成為函數。寫出最少增刪箭頭總數，再分別選擇 '+x+' 與 '+y+' 最終的目標。','Keep both sets and repair the relation to make a function. Give the minimum number of single-arrow edits, then choose the final targets for '+x+' and '+y+'.');
      item.fields=[b('最少增刪數','Minimum edits'),[x+' →',x+' →'],[y+' →',y+' →']];
      item.grade=v=>Number(String(v[0]).trim())===count&&outputs(s,x).some(n=>sameSet(v[1],[n]))&&s.right.some(n=>sameSet(v[2],[n]));
      item.solution=b('為 '+x+' 保留原有目標之一並移除其餘 '+(count-1)+' 支箭頭，再為 '+y+' 加一支。共 '+count+' 次。','Keep one existing target of '+x+' and delete the other '+(count-1)+' arrow(s). Add one arrow from '+y+' to any target. Total edits: '+count+'.');
    }
    item.hint=b('逐個檢查左方節點的箭頭，再檢查右方實際接收到的箭頭。','Check the outgoing arrows at each input, then examine the targets actually reached.');
    return item;
  }
  (root.S4Functions||={})[4]={modules:[board],generate:practice,practice};
  if(typeof module!=='undefined' && module.exports)module.exports={board,practice,outputs,attained,problems,connect,layout};
})(globalThis);
