(() => {
  const M=PrismMath,R=GeometryRenderer,C=ChapterFive,root=document.querySelector('#review');
  let lang=C.read(),index=0,score=0,answer='',checked=false,correct=false;
  const pick=(a,b)=>C.text(lang,a,b);
  const f=n=>String(+n.toFixed(2));
  const kinds=['triangle','rectangle','trapezium'];
  const types=['polygon','definition','perimeter','volume','surface','compare','cost'];
  const make=()=>{
    const b=4+Math.floor(Math.random()*7),d=3+Math.floor(Math.random()*5),h=2+Math.floor(Math.random()*6);
    const kind=kinds[Math.floor(Math.random()*kinds.length)];
    const g=M.geometry(M.base(kind,b,d),h);
    const open=M.geometry(g.p,h);
    const alternate=M.geometry(M.base('rectangle',b*2,d),h/2);
    const reference=M.geometry(M.base('rectangle',b,d),h);
    return {kind,g,b,d,h,open,alternate,reference,rate:.5+Math.floor(Math.random()*5)*.5,copies:2+Math.floor(Math.random()*4)};
  };
  let q=make();
  function render(){
    const {g,alternate,reference,rate,copies}=q,type=types[index];
    document.documentElement.lang=lang==='en'?'en':'zh-Hant';
    const sideList=g.edges.map(f).join(', ');
    const prompts={
      polygon:pick('求底面多邊形的面積。','Find the area of the base polygon.'),
      definition:pick('哪個條件足以確定這個立體是稜柱？','Which condition is sufficient to identify a prism?'),
      perimeter:pick('求底面周界。','Find the base perimeter.'),
      volume:pick('求體積。','Find the volume.'),
      surface:pick('求直稜柱的總表面面積。','Find the total surface area of the right prism.'),
      compare:pick('兩個不同尺寸的長方體體積相同。求 B 的總表面面積減 A 的總表面面積。','The cuboids have equal volumes. Find B’s total surface area minus A’s.'),
      cost:pick('每個盒子省去一個底面。求 '+copies+' 個盒子的材料費，每 cm² $'+rate+'。','Each box has one base removed. Find the material cost of '+copies+' boxes at $'+rate+' per cm².')
    };
    root.innerHTML='<header><h1>'+pick('中一第五章綜合練習','S1 Chapter 5 Review')+'</h1><a href="../../../../index.html">Math Learning Hub</a></header><div class="controls">'+['zh','en','bi'].map((v,i)=>'<button data-lang="'+v+'" aria-pressed="'+(v===lang)+'">'+['繁中','English','中英'][i]+'</button>').join('')+'</div><section><div>'+pick('題型','Task')+' '+(index+1)+' / '+types.length+' · '+pick('得分','Score')+' '+score+'</div><h2>'+prompts[type]+'</h2><div id="models" class="views"></div><p id="dimensions"></p><div id="entry" class="controls"></div><output aria-live="polite"></output><button id="check">'+pick('提交','Submit')+'</button><button id="next">'+pick('下一題','Next task')+'</button></section>';
    C.mount(root,4,lang);
    const views=type==='compare'?[reference,alternate]:[g];
    root.querySelector('#models').innerHTML=views.map((m,i)=>'<svg viewBox="0 0 520 300" aria-label="'+(views.length>1?'AB'[i]:pick('題目模型','Problem model'))+'">'+draw(m,type==='polygon'||type==='perimeter',i,views.length>1,type==='cost')+'</svg>').join('');
    root.querySelector('#dimensions').textContent=type==='compare'?'A: '+q.b+' × '+q.d+' × '+q.h+' cm · B: '+q.b*2+' × '+q.d+' × '+q.h/2+' cm':pick('底面坐標 ','Base coordinates ')+g.p.map(v=>'('+v.map(f).join(', ')+')').join(' · ')+' · '+(type==='polygon'?'':type==='perimeter'?pick('底邊 ','Base edges ')+sideList+' cm':'h = '+q.h+' cm');
    root.querySelector('#entry').innerHTML=type==='definition'?
      '<select id="value" aria-label="'+pick('選擇條件','Select condition')+'"><option value="">'+pick('請選擇','Choose')+'</option><option value="translate">'+pick('由底面沿固定向量平移','A base translated by a fixed vector')+'</option><option value="equal">'+pick('只需截面面積相同','Equal cross-sectional areas alone')+'</option></select>':
      '<label>'+pick('答案','Answer')+' <input id="value" type="number" step="any"></label> '+({polygon:'cm²',perimeter:'cm',volume:'cm³',surface:'cm²',compare:'cm²',cost:'$'}[type]);
    root.querySelector('#value').value=answer;
    if(checked){
      const explanations={polygon:'B = '+f(g.B)+' cm²',definition:pick('對應頂點必須沿同一個固定向量平移。','Corresponding vertices must translate by one fixed vector.'),perimeter:'P = '+sideList.replaceAll(', ',' + ')+' ≈ '+f(g.P)+' cm',volume:'Bh = '+f(g.B)+' × '+g.h+' = '+f(g.V)+' cm³',surface:'2B + Ph ≈ '+f(g.T)+' cm²',compare:f(alternate.T)+' − '+f(reference.T)+' = '+f(alternate.T-reference.T)+' cm²',cost:copies+' × (B + Ph) × '+rate+' ≈ $'+f(copies*(g.T-g.B)*rate)};
      root.querySelector('output').textContent=(correct?pick('正確。','Correct.'):pick('再核對所求量。','Check the requested quantity.'))+' '+explanations[type];
    }
    root.querySelector('#check').disabled=checked;
  }
  function draw(g,flat,i,paired,open){
    const camera=flat?{yaw:0,pitch:-Math.PI/2,zoom:1}:R.isometric;
    const center=g.p.reduce((a,v)=>[a[0]+v[0]/g.n,a[1]+v[1]/g.n],[0,0]);
    let faces=flat?[g.faces[1]]:g.faces;
    if(open)faces=faces.filter((_,j)=>j!==1);
    const scale=paired?10:15;
    const prepared=faces.map((face,j)=>({j,p:face.map(([x,y,z])=>[x-center[0],y-g.h/2,z-center[1]])}));
    return prepared.filter(v=>R.facesViewer(v.p,camera)).sort((a,b)=>R.depth(b.p,camera)-R.depth(a.p,camera)).map(({p,j})=>'<polygon points="'+p.map(v=>R.project(v,camera,260,150,scale).slice(0,2).join(',')).join(' ')+'" fill="'+(j<2?'#77c9be':'#b9d5ee')+'" stroke="#244259" stroke-width="2"/>').join('')+(paired?'<text x="28" y="36">'+ 'AB'[i]+'</text>':'');
  }
  root.addEventListener('input',e=>{if(e.target.id==='value')answer=e.target.value;});
  root.addEventListener('click',e=>{
    if(e.target.dataset.lang){lang=e.target.dataset.lang;C.save(lang);render();}
    if(e.target.id==='next'){if(index===types.length-1){index=0;score=0;}else index++;q=make();answer='';checked=false;correct=false;render();}
    if(e.target.id==='check'&&!checked&&answer.trim()){
      const {g,alternate,reference,copies,rate}=q;
      const expected=[g.B,'translate',g.P,g.V,g.T,alternate.T-reference.T,copies*(g.T-g.B)*rate][index];
      correct=typeof expected==='number'?Math.abs(+answer-expected)<=.011:answer===expected;
      checked=true;if(correct)score++;render();
    }
  });
  render();
})();
