(() => {
  const C=ChapterFive,root=document.querySelector('#review');
  let lang=C.read();
  function render(){
    const T=(z,e)=>C.text(lang,z,e);
    document.documentElement.lang=lang==='en'?'en':'zh-Hant';
    root.innerHTML='<header><h1>'+T('中一第五章綜合練習','S1 Chapter 5 Review')+'</h1><a href="../../../../index.html">Math Learning Hub</a></header><div class="controls"><button data-language="zh">繁中</button><button data-language="en">English</button><button data-language="bi">中英</button></div><section id="review-questions"></section>';
    C.mount(root,4,lang);
    ChapterAssessmentUI.mount(document.querySelector('#review-questions'),0,lang);
  }
  root.onclick=e=>{if(e.target.dataset.language){lang=e.target.dataset.language;C.save(lang);render();}};
  render();
})();
