(function(root){
  const paths=['5.1-polygons-and-areas','5.2-prisms','5.3-volume-of-prisms','5.4-surface-area','review'];
  const titles=[['多邊形與面積','Polygons and areas'],['稜柱','Prisms'],['稜柱體積','Volume of prisms'],['直稜柱總表面面積','Surface area of right prisms'],['全章練習 · 第 5 章','Chapter 5 review']];
  const shell=root.LabShell||(typeof require==="function"?require("./shared/lab-shell"):null);
  const chapter={chapter:5,paths,titles};
  const {read,save,text,normalize}=shell;
  const bridges=[
    ['把這裏求得的多邊形面積帶到下一節，看看它如何成為稜柱的底面。','Carry the polygon area into the next lesson, where the polygon becomes a prism base.'],
    ['找到全等底面及垂直柱高，下一節用這兩項來求體積。','Identify congruent bases and perpendicular height, then use them to find volume.'],
    ['體積用底面積 B；下一節還會用底面周界 P 計算側面。','Volume uses base area B. The next lesson also uses base perimeter P to find lateral area.'],
    ['綜合練習會用同一底面比較 B、P、體積與總表面面積。','Use the same base to compare B, P, volume and surface area in the chapter review.']
  ];
  function render(index,lang,body,attribute){
    const languageButton=(value,name,selected)=>
      '<button '+attribute+'="'+value+'" aria-pressed="'+selected+'">'+name+'</button>';
    return shell.shell({chapter,index,lang,languageButton,body:
      body+'<p class="chapter-bridge">'+text(lang,...bridges[index])+'</p>'});
  }
  root.ChapterFive={read,save,text,render,normalize,chapter};
})(typeof window==='undefined'?globalThis:window);
