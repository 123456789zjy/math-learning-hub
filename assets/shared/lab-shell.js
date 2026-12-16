(function(root){
  const normalize=value=>({bi:'bi',both:'bi',zh:'zh',en:'en'}[value]||'zh');
  function read(){try{return normalize(localStorage.getItem('mathLabLanguage'));}catch{return 'zh';}}
  function save(value){try{localStorage.setItem('mathLabLanguage',normalize(value));}catch{}}
  const text=(lang,zh,en)=>lang==='en'?en:lang==='bi'&&zh!==en?zh+' / '+en:zh;
  function chapterPath(slug){
    return '../'+slug+'/'+(root.location?.protocol==='file:'?'index.html':'');
  }
  function chapterNav({chapter,paths,titles,review,numbers},index,lang){
    const label=text(lang,'第 '+chapter+' 章導航','Chapter '+chapter+' navigation');
    const pages=titles.map(([zh,en],i)=>'<a href="'+chapterPath(paths[i])+'" '+(i===index?'aria-current="page"':'')+'>'+
      (review===false||i<paths.length-1?chapter+'.'+(numbers?.[i] ?? i+1)+' · ':'')+text(lang,zh,en)+'</a>').join('');
    return '<nav class="chapter-nav" aria-label="'+label+'">'+pages+'</nav>';
  }
  function steps({paths,titles},index,lang,bridge){
    const link=(i,rel,label)=>i>=0&&i<paths.length?'<a rel="'+rel+'" href="'+chapterPath(paths[i])+'">'+label+' · '+text(lang,...titles[i])+'</a>':'';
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
  function shell({chapter,index,lang,body,languageButton,teacher}){
    const label=chapter.titles[index];
    document.documentElement.lang=lang==='en'?'en':'zh-Hant';
    const form=chapter.form||'S1';
    const lesson=chapter.review===false||index<chapter.paths.length-1;
    const present=lesson?'<button type="button" data-board="present" '+
      (teacher===undefined?'':'data-lab-action="teacher" ')+
      'aria-pressed="'+Boolean(teacher)+'">'+text(lang,'教師展示','Present')+'</button>':'';
    const directory='../../../../forms/'+form.toLowerCase()+'.html#ch-'+chapter.chapter;
    return '<header class="lab-header"><a class="lab-brand" href="../../../../index.html" aria-label="Math Learning Hub"><span>Math Learning Hub</span></a>'+
      '<a class="grade-back" href="'+directory+'">'+form+' <span>'+text(lang,'課堂目錄','Lessons')+'</span></a>'+
      '<div class="lab-actions">'+languageSwitch(lang,languageButton)+present+'</div></header><main class="lab-body">'+chapterNav(chapter,index,lang)+
      '<h1 class="lab-title">'+(chapter.form||'S1')+' '+(chapter.review===false||index<chapter.paths.length-1?chapter.chapter+'.'+(chapter.numbers?.[index] ?? index+1)+' · ':'')+
      text(lang,...label)+'</h1>'+body+steps(chapter,index,lang)+'</main>';
  }
  const chapterSix={
    chapter:6,
    paths:['6.1-polynomials','6.2-addition-and-subtraction','6.3-multiplication','review'],
    titles:[['多項式','Polynomials'],['多項式的加減','Addition and subtraction of polynomials'],['多項式的乘法','Multiplication of polynomials'],['第六章綜合練習','Chapter review']]
  };
  const api={normalize,read,save,text,chapterPath,chapterNav,steps,languageSwitch,difficulty,card,shell,chapterSix};
  root.LabShell=api;
  if(typeof document!=='undefined' && document.currentScript?.src && location.pathname.includes('/labs/s')){
    try{
      const path=location.pathname.replace(/index\.html$/, '');
      const history=JSON.parse(localStorage.getItem('hub.recent'));
      const others=Array.isArray(history)?history.filter(p=>p!==path&&typeof p==='string'):[];
      localStorage.setItem('hub.recent',JSON.stringify([path,...others.slice(0,5)]));
    }catch{}
    function revealChapter(){
      const active=document.querySelector('.chapter-nav a[aria-current=page]');
      if(!active)return;
      const nav=active.parentNode;
      nav.scrollLeft+=active.getBoundingClientRect().left-nav.getBoundingClientRect().left-16;
    }
    window.addEventListener('load',revealChapter);
    document.addEventListener('click',event=>{
      if(event.target.closest('.languages'))requestAnimationFrame(revealChapter);
    });
    const script=document.createElement('script');
    script.src=new URL('classroom.js',document.currentScript.src).href;
    document.head.append(script);
  }
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
