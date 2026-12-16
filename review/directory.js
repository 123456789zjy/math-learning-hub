(()=>{
  const params=new URLSearchParams(location.search);
  const forms=Object.values(CURRICULUM).map(f=>f.label);
  const form=forms.includes(params.get('form'))?params.get('form'):'S1';
  const formData=CURRICULUM[form.toLowerCase()];
  const sources=['S1','S2','S3'].includes(form)?['notes','past']:['past'];
  let lang=LabShell.read(),rows,failed=false;
  const T=(zh,en)=>LabShell.text(lang,zh,en);
  const node=id=>document.getElementById(id);
  const selections=['','saved','incorrect','unmarked'];
  let filter=selections.includes(params.get('status'))?params.get('status'):'';
  const buttons=(options,code)=>options.map(([id,text])=>'<button data-status="'+id+'" aria-pressed="'+(code===id)+'">'+text+'</button>').join('');
  function render(){
    document.documentElement.lang=lang==='en'?'en':'zh-Hant';
    node('language').innerHTML=LabShell.languageSwitch(lang,(id,title,active)=>'<button data-lang="'+id+'" aria-pressed="'+active+'">'+title+'</button>');
    document.title=T('考前溫習','Exam practice')+' · '+form+' · Math Learning Hub';
    node('selection').innerHTML='<div class="directory-title"><h1>'+T('考前溫習','Exam practice')+'</h1><nav aria-label="'+T('年級','Form')+'">'+
      forms.map(f=>'<a href="?form='+f+'" '+(form===f?'aria-current="page"':'')+'>'+f+'</a>').join('')+'</nav></div>'+
      '<div class="directory-controls" role="group" aria-label="'+T('溫習範圍','Review set')+'">'+buttons([
        ['',T('全部章節','All chapters')],['saved',T('收藏','Bookmarks')],['incorrect',T('錯題','Mistakes')],['unmarked',T('待對分','To mark')]],filter)+'</div>';
    if(!rows){
      node('chapters').innerHTML=failed?'<p>'+T('未能讀取題庫。','Unable to load questions.')+' <a href="">'+T('重試','Retry')+'</a></p>':T('載入中…','Loading…');
      return;
    }
    let progress={},storage=true;
    try{progress=JSON.parse(localStorage.getItem('mathHubReviewProgress'+form))||{};}catch{storage=false;}
    const records=TopicalBank.filter(rows,{status:filter},progress);
    const show=(row,i)=>{
      const n=row.number??i+1,chapter=TopicalBank.uniqueQuestions(TopicalBank.chapterItems(records,n));
      if(filter&&!chapter.length)return '';
      const totals=ReviewMarking.totals(chapter,progress);
      const href=curriculumURL(row[4]);
      const actions=sources.map(source=>{
        const group=chapter.filter(r=>r.sourceType===source);
        const label=source==='notes'?T('筆記例題','Notes Examples'):T('歷年真題','Past papers');
        href.searchParams.set('source',source);
        if(filter)href.searchParams.set('status',filter);
        return group.length?'<a href="'+href.href+'">'+label+' <b>'+group.length+'</b><span aria-hidden="true">›</span></a>':
          '<span class="empty">'+label+' · '+T('暫無','None')+'</span>';
      }).join('');
      return '<article id="c'+n+'"><span class="chapter-no">'+String(n).padStart(2,'0')+'</span><div><h2>'+T(row[1],row[0])+'</h2>'+
        (totals.marked?'<p>'+T('已評 '+totals.marked+' 題','Marked '+totals.marked)+' · '+totals.earned+' / '+totals.possible+'</p>':'')+
        (totals.checked?'<p class="revision-count">'+ReviewMarking.correctCount(totals,lang)+'</p>':'')+
        '</div><div class="sources">'+actions+'</div></article>';
    };
    const content=formData.chapters.map(show).join('');
    node('chapters').innerHTML='<div class="chapter-list">'+(content||'<p>'+T('沒有符合條件的題目。','No matching questions.')+'</p>')+
      '</div><p class="note">'+(storage?T('只列出已配對的題目。筆跡和作答紀錄保留在此瀏覽器。','Only matched questions are listed. Work and results stay in this browser.'):T('無法讀取此瀏覽器的作答紀錄。','Progress is unavailable in this browser.'))+'</p>';
  }
  node('language').onclick=e=>{
    if(!e.target.dataset.lang)return;
    lang=e.target.dataset.lang;LabShell.save(lang);render();
  };
  node('selection').onclick=e=>{
    if(!e.target.hasAttribute('data-status'))return;
    filter=e.target.dataset.status;
    const url=new URL(location.href);url.hash='';
    if(filter)url.searchParams.set('status',filter);else url.searchParams.delete('status');
    try{history.replaceState(null,'',url);}catch{}
    render();
    document.querySelector('[data-status="'+filter+'"]').focus({preventScroll:true});
  };
  render();
  TopicalBank.forForm(form,curriculumBase).then(data=>{
    rows=data.items;render();
    node(location.hash.slice(1))?.scrollIntoView({block:'center'});
  }).catch(()=>{failed=true;render();});
  window.addEventListener('pageshow',e=>{if(e.persisted)render();});
})();
