(function(root){
  const paths=['5.1-polygons-and-areas','5.2-prisms','5.3-volume-of-prisms','5.4-surface-area','review'];
  const titles=[['多邊形與面積','Polygons and areas'],['稜柱','Prisms'],['稜柱體積','Volume of prisms'],['直稜柱總表面面積','Surface area of right prisms'],['全章練習','Chapter review']];
  const normalize=value=>({bi:'bi',both:'bi',zh:'zh',en:'en'}[value]||'zh');
  function read(){try{return normalize(localStorage.getItem('mathLabLanguage'));}catch{return 'zh';}}
  function save(value){try{localStorage.setItem('mathLabLanguage',normalize(value));}catch{}}
  const text=(lang,zh,en)=>lang==='en'?en:lang==='bi'?zh+' / '+en:zh;
  function navigation(index,lang){
    const link=(i,label)=>'<a href="../'+paths[i]+'/" '+(i===index?'aria-current="page"':'')+'>'+label+'</a>';
    const pages=titles.map(([z,e],i)=>link(i,(i<4?'5.'+(i+1)+' · ':'')+text(lang,z,e))).join('');
    return '<nav class="chapter-nav" aria-label="'+text(lang,'第五章導航','Chapter 5 navigation')+'">'+pages+'</nav>';
  }
  const bridges=[
    ['把這裏求得的多邊形面積帶到下一節，看看它如何成為稜柱的底面。','Carry the polygon area into the next lesson, where the polygon becomes a prism base.'],
    ['找到全等底面及垂直柱高，下一節用這兩項來求體積。','Identify congruent bases and perpendicular height, then use them to find volume.'],
    ['體積用底面積 B；下一節還會用底面周界 P 計算側面。','Volume uses base area B. The next lesson also uses base perimeter P to find lateral area.'],
    ['綜合練習會用同一底面比較 B、P、體積與總表面面積。','Use the same base to compare B, P, volume and surface area in the chapter review.']
  ];
  function mount(element,index,lang){
    const nav=element.querySelector('.chapter-nav');
    if(nav)return;
    const header=element.querySelector('header');
    if(header)header.insertAdjacentHTML('afterend',navigation(index,lang));
    else element.insertAdjacentHTML('afterbegin',navigation(index,lang));
    const next=index<4?'<a rel="next" href="../'+paths[index+1]+'/">'+text(lang,'下一節','Next')+' · '+text(lang,...titles[index+1])+'</a>':'';
    const previous=index>0?'<a rel="prev" href="../'+paths[index-1]+'/">'+text(lang,'上一節','Previous')+' · '+text(lang,...titles[index-1])+'</a>':'';
    element.insertAdjacentHTML('beforeend','<div class="chapter-steps"><p>'+(bridges[index]?text(lang,...bridges[index]):'')+'</p>'+previous+next+'</div>');
  }
  root.ChapterFive={read,save,text,mount,normalize};
})(typeof window==='undefined'?globalThis:window);
