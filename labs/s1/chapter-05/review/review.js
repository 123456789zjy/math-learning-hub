(() => {
  const C=ChapterFive,L=LabShell,root=document.querySelector('#review'),chapter=C.chapter;
  let lang=L.read();
  function render(){
    const button=(key,label,on)=>'<button type="button" data-language="'+key+'" aria-pressed="'+on+'">'+label+'</button>';
    root.innerHTML=L.shell({chapter,index:4,lang,
      body:'<div id="review-questions" class="lab-panel lab-practice"></div>',
      languageButton:button});
    const questions=root.querySelector('#review-questions');
    ChapterAssessmentUI.mount(questions,0,lang);
    ChapterReview.attach(questions,5,lang,chapter.paths.slice(0,-1).map((path,i)=>[path,chapter.titles[i]]));
  }
  root.onclick=e=>{
    const language=e.target.closest('[data-language]')?.dataset.language;
    if(language){lang=language;L.save(lang);render();root.querySelector('[data-language="'+lang+'"]').focus();}
  };
  render();
})();
