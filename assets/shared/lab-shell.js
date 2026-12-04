(function(root){
  const normalize=value=>({bi:'bi',both:'bi',zh:'zh',en:'en'}[value]||'zh');
  function read(){try{return normalize(localStorage.getItem('mathLabLanguage'));}catch{return 'zh';}}
  function save(value){try{localStorage.setItem('mathLabLanguage',normalize(value));}catch{}}
  const text=(lang,zh,en)=>lang==='en'?en:lang==='bi'&&zh!==en?zh+' / '+en:zh;
  function chapterNav({chapter,paths,titles,review,numbers},index,lang){
    const label=text(lang,'第 '+chapter+' 章導航','Chapter '+chapter+' navigation');
    const pages=titles.map(([zh,en],i)=>'<a href="../'+paths[i]+'/" '+(i===index?'aria-current="page"':'')+'>'+
      (review===false||i<paths.length-1?chapter+'.'+(numbers?.[i] ?? i+1)+' · ':'')+text(lang,zh,en)+'</a>').join('');
    return '<nav class="chapter-nav" aria-label="'+label+'">'+pages+'</nav>';
  }
  function steps({paths,titles},index,lang,bridge){
    const link=(i,rel,label)=>i>=0&&i<paths.length?'<a rel="'+rel+'" href="../'+paths[i]+'/">'+label+' · '+text(lang,...titles[i])+'</a>':'';
    const previous=link(index-1,'prev',text(lang,'上一節','Previous'));
    const next=link(index+1,'next',text(lang,'下一節','Next'));
    return '<div class="chapter-steps">'+(bridge?'<p>'+text(lang,...bridge)+'</p>':'')+previous+next+'</div>';
  }
  function segmented(label,items,current,button,style='controls'){
    return '<div class="'+style+'" role="group" aria-label="'+label+'">'+
      items.map(([key,name])=>button(key,name,current===key)).join('')+'</div>';
  }
  function languageSwitch(lang,button){
    return segmented(text(lang,'介面語言','Language'),[['zh','繁中'],['en','English'],['bi','中英']],lang,button,'languages');
  }
  function difficulty(lang,current,button){
    const items=[['基礎','Foundation'],['應用','Application'],['挑戰','Challenge']].map((names,i)=>[i,text(lang,...names)]);
    return segmented(text(lang,'難度','Difficulty'),items,current,button,'controls levels');
  }
  const card=(html,practice=false)=>'<section class="lab-panel panel '+(practice?'lab-practice':'lab-workspace')+'">'+html+'</section>';
  function shell({chapter,index,lang,body,languageButton}){
    const label=chapter.titles[index];
    document.documentElement.lang=lang==='en'?'en':'zh-Hant';
    return '<header class="lab-header"><a class="lab-brand" href="../../../../index.html">Math Learning Hub</a>'+
      languageSwitch(lang,languageButton)+'</header><main class="lab-body">'+chapterNav(chapter,index,lang)+
      '<h1 class="lab-title">'+(chapter.form||'S1')+' '+(chapter.review===false||index<chapter.paths.length-1?chapter.chapter+'.'+(chapter.numbers?.[index] ?? index+1)+' · ':'')+
      text(lang,...label)+'</h1>'+body+steps(chapter,index,lang)+'</main>';
  }
  const chapterSix={
    chapter:6,
    paths:['6.1-polynomials','6.2-addition-and-subtraction','6.3-multiplication','review'],
    titles:[['多項式','Polynomials'],['多項式的加減','Addition and subtraction of polynomials'],['多項式的乘法','Multiplication of polynomials'],['第六章綜合練習','Chapter review']]
  };
  const api={normalize,read,save,text,chapterNav,steps,languageSwitch,difficulty,card,shell,chapterSix};
  root.LabShell=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
