(function(root){
  const Bank=root.TopicalBank,L=root.LabShell;
  const Marking=root.ReviewMarking||(typeof module!=='undefined'&&module.exports?require('./review-marking.js'):null);
  const script=typeof document==='undefined'?null:document.currentScript;
  const form=script?.dataset.reviewForm;
  const sources=['S1','S2','S3'].includes(form)?['notes','past']:['past'];
  const requested=form?new URLSearchParams(location.search):null;
  const tabNames={
    notes:['筆記例題','Notes Examples'],topics:['考查紀錄','Frequently Tested Topics'],past:['歷年真題','Past papers']
  };
  const progressKey='mathHubReviewProgress'+form;
  const assessments=['UT','Exam','Quiz','Mock'];
  const names={
    Quiz:['小測','Quiz'],UT:['統一測驗（UT）','Uniform Test (UT)'],Exam:['考試','Examination'],Mock:['校內模擬考試','School mock exam'],
    MC:['選擇題','Multiple choice'],Conventional:['長題／短答','Written response'],
    foundation:['基礎','Foundation'],application:['應用','Application'],challenge:['挑戰','Challenge'],unclassified:['未分類','Unclassified']
  };
  function readProgress(){
    try{return Object.assign(Object.create(null),JSON.parse(localStorage.getItem(progressKey)));}catch{return Object.create(null);}
  }
  function saveProgress(id,status){
    try{
      const latest=readProgress();latest[id]=status;
      localStorage.setItem(progressKey,JSON.stringify(latest));return true;
    }catch{return false;}
  }
  function session(initialTab){
    return {
      tab:initialTab,teacher:false,status:'idle',items:[],coverage:{},panel:null,jumpQuery:'',
      browse:{notes:{filters:{},id:null},past:{filters:{},id:null}},teacherReveals:new Set(),
      attempts:new Map(),previous:new Map(),progress:readProgress()
    };
  }
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const button=(key,label,attributes='')=>'<button type="button" data-review-action="'+key+'" '+attributes+'>'+escape(label)+'</button>';
  function marksLabel(item,lang){
    const {marks}=item;
    if(Marking.isCountOnly(item)||!Number.isFinite(marks))return '';
    return marks+(lang==='zh'?' 分':marks===1?' mark':' marks');
  }
  function sourceLine(item,lang){
    if(item.sourceType==='notes')return ['Notes',item.section,Bank.exampleReference(item),item.sourcePageNumber?'p. '+item.sourcePageNumber:''].filter(Boolean).join(' · ');
    const assessment=assessments.includes(item.assessmentType)?item.assessmentType:'';
    const quizNumber=assessment==='Quiz'&&item.paperId?.match(/-ct(\d+[a-z]?)$/i);
    const session=quizNumber?'Quiz '+quizNumber[1].toUpperCase():assessment&&Number.isInteger(item.term)&&item.term>0?assessment+item.term:assessment;
    const paperForm=String(item.paperForm||(/^S[456]$/.test(item.form)?item.form:'')).replace(/^([1-6])$/,'S$1');
    const paper=[paperForm,session].filter(Boolean).join(' ');
    const number=[item.paperSection,Bank.questionReference(item)].filter(Boolean).join(' ');
    return [item.academicYear,paper,(form||paperForm)&&item.paperNumber?'P'+item.paperNumber:'',number,marksLabel(item,lang)].filter(Boolean).join(' · ');
  }
  const filterIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '+
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6 7v5l-4 2v-7z"/></svg>';
  const infoIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '+
    'stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>';
  function attach(host,chapter,lang,links,state){
    const local=Bank.localHost(location.hostname);
    host.classList.add('review-bank','review-studio');
    for(const variant of ['bi','en'])host.classList.toggle(variant,lang===variant);
    if(!state.started){
      state.started=true;
      const status=requested.get('status'),type=requested.get('type');
      for(const key of sources){
        const view=state.browse[key];
        try{view.id=localStorage.getItem('mlh.resume.'+form+'.'+chapter+'.'+key);}catch{}
        if(key===state.tab&&['saved','incorrect','unmarked','uncompleted'].includes(status))view.filters.status=status;
        if(key==='past'&&assessments.includes(type)&&(type!=='Mock'||sources.length===1))view.filters.type=type;
      }
    }
    const page=host.closest('.lab-body');
    page.classList.add('review-page');
    page.previousElementSibling.classList.add('review-page-header');
    const T=(zh,en)=>L.text(lang,zh,en);
    const heading=page?.querySelector('.lab-title');
    heading.textContent=form+' · '+T('第 '+chapter+' 章','Chapter '+chapter)+' · '+T('全章複習','Revision');
    const all=()=>Bank.chapterItems(state.items,chapter);
    const val=value=>Array.isArray(value)?T(...value):value;
    const browse=()=>state.browse[state.tab];
    const records=()=>all().filter(item=>item.sourceType===state.tab);
    const closePanel=()=>{state.panel=null;state.jumpQuery='';};
    const control=(key)=>host.querySelector('[data-review-action="'+key+'"]');
    const currentItem=results=>results[Bank.position(results,browse()?.id)];
    function select(item){
      if(!browse()||!item)return;
      browse().id=item.id;
      if(!state.teacher){
        try{localStorage.setItem('mlh.resume.'+form+'.'+chapter+'.'+state.tab,item.id);}catch{}
      }
    }
    function togglePanel(panel){const previous=state.panel;closePanel();if(previous!==panel)state.panel=panel;}

    const sectionLink=(section,withTitle=true)=>{
      const [number,index]=section.split('.').map(Number),entry=number===chapter?links[index-1]:null;
      return entry?'<a href="'+escape(L.chapterPath(entry[0]))+'">'+escape(withTitle?section+' · '+T(...entry[1]):section)+'</a>':escape(section);
    };
    const label=(key,caption,options,criteria)=>
      '<label>'+escape(caption)+'<select data-review-filter="'+key+'"><option value="">'+escape(T('全部','All'))+'</option>'+
      options.map(([id,text])=>'<option value="'+escape(id)+'" '+(criteria[key]===id?'selected':'')+'>'+escape(text)+'</option>').join('')+'</select></label>';
    function levelLabel(id){
      const label=root.ReviewDifficulty?.labels?.[id];
      return label?id+' · '+T(...label):T(...(names[id]||names.unclassified));
    }
    function difficultyBadge(item){
      if(item.sourceType!=='past')return '';
      const level=Bank.difficultyOf(item),label=levelLabel(level);
      const estimated=item.difficultyEstimated===true;
      const caption=estimated?T('預估難度','Estimated difficulty'):T('難度','Difficulty');
      const prefix=estimated?T('預估','Est.'):'';
      const explanation=caption+' · '+label;
      return '<span class="review-difficulty" data-difficulty="'+escape(level)+'" title="'+escape(explanation)+
        '" aria-label="'+escape(explanation)+'">'+escape(prefix)+' '+escape(label)+'</span>';
    }
    const entries=(items,attribute)=>[...new Set(items.map(item=>item[attribute]))].filter(Boolean).sort().map(key=>[key,names[key]?T(...names[key]):key]);
    function filters(items,isPast){
      const criteria=browse().filters,topicOptions=new Map();
      for(const item of items)for(const tag of Bank.topics(item)){
        if(!tag.section.startsWith(chapter+'.')||criteria.section&&tag.section!==criteria.section)continue;
        topicOptions.set(Bank.keyOf(tag),tag.section+' · '+val(tag.topic));
      }
      const field=(key,caption,options)=>label(key,caption,options,criteria);
      const available=new Set(items.map(Bank.difficultyOf));
      const difficulty=['1','2','3','4','5','foundation','application','challenge','unclassified'].filter(key=>available.has(key));
      const types=entries(items,'assessmentType');
      const paperForms=isPast?entries(items,'paperForm'):[];
      const hasMock=types.some(([type])=>type==='Mock');
      const termLabel=!hasMock?T('學期','Term'):types.length===1?T('模擬考試次序','Mock exam number'):
        T('學期或模擬考試次序','Term or mock exam number');
      return '<div class="review-filters" id="review-filters" '+(state.panel==='filters'?'':'hidden')+'>'+
        field('section',T('小節','Section'),links.map(([,title],i)=>[chapter+'.'+(i+1),chapter+'.'+(i+1)+' · '+T(...title)]))+
        field('topic',T('知識點','Topic'),[...topicOptions].sort())+
        (isPast?field('year',T('學年','Academic year'),entries(items,'academicYear'))+
          (paperForms.length>1?field('paperForm',T('試卷年級','Paper form'),paperForms):'')+
          field('type',T('試卷類型','Assessment type'),types)+
          field('term',termLabel,entries(items,'term').map(([term])=>[String(term),term]))+
          field('format',T('題型','Question type'),entries(items,'questionType'))+
          field('difficulty',T('難度','Difficulty'),difficulty.map(key=>[key,levelLabel(key)]))+
          (items.some(r=>r.bonus)?button('bonus',T('只顯示附加題','Bonus only'),'aria-pressed="'+Boolean(criteria.bonus)+'"'):''):'')+
        field('status',T('作答進度','Progress'),[['uncompleted',T('未完成','Uncompleted')],['completed',T('已完成','Completed')],
          ['unmarked',T('待對分','To mark')],['incorrect',T('曾答錯','Previously incorrect')],['saved',T('已收藏','Bookmarked')]])+
        button('clear',T('清除篩選','Clear filters'))+'</div>';
    }
    function images(paths,kind){
      return paths.length?'<div class="review-media">'+paths.map((path,i)=>{
        const safePath=path.split('/').map(encodeURIComponent).join('/');
        const mediaBase=state.mediaBase;
        const uri=mediaBase?new URL(safePath,mediaBase).href:'/__school_review/media/'+safePath;
        const alt=T(kind==='question'?'原題':'解答',kind==='question'?'Original question':'Solution')+' · '+(i+1);
        return '<a href="'+uri+'" target="_blank" rel="noopener" aria-label="'+escape(T('原尺寸開啟','Open full size')+' · '+alt)+'"><img src="'+uri+'" alt="'+escape(alt)+'"></a>';
      }).join('')+'</div>':'';
    }
    function questionInfo(item,related=''){
      const format=names[item.questionType],assessment=names[item.assessmentType];
      const basis={
        position:['原卷選擇題的相對位置','Position in the original MC paper'],
        section:['原卷分部','Original paper section'],
        task:['解題步驟及推理要求','Steps and reasoning required'],
        assigned:['個別試題評估','Individual question review'],
        marks:['原卷配分及課題','Printed marks and topic'],
        topic:['所考課題','Topics assessed'],
        legacy:['原有難度標記','Previous difficulty tag']
      }[item.difficultyBasis];
      const rows=[
        [T('學年','Academic year'),item.academicYear],
        [T('試卷年級','Paper form'),item.paperForm],
        [T('試卷類型','Assessment type'),assessment&&T(...assessment)],
        [item.assessmentType==='Mock'?T('模擬考試次序','Mock exam number'):T('學期','Term'),item.term],
        [T('試卷編號','Paper number'),assessment&&(item.paperNumber??T('未記錄','Not recorded'))],
        [T('試卷部分','Paper section'),item.paperSection],
        [T('題號','Question number'),Bank.questionReference(item)],
        [item.difficultyEstimated?T('預估難度','Estimated difficulty'):T('難度','Difficulty'),item.sourceType==='past'?levelLabel(Bank.difficultyOf(item)):''],
        [T('估算依據','Estimate based on'),item.difficultyEstimated&&basis?T(...basis):''],
        [T('教材標記','Notes reference'),item.exampleNumber],
        [T('小節','Section'),item.section],
        [T('知識點','Knowledge point'),val(item.topic)],
        [T('題型','Question type'),format&&T(...format)],
        [T('分數','Marks'),Marking.isCountOnly(item)?
          T('原卷未列明配分，只記錄答對或答錯，不計入總分。','No mark allocation is stated. Only correctness is recorded, and this question is excluded from the total mark.'):
          marksLabel(item,lang)]
      ];
      const concept=Bank.topics(item).find(tag=>tag.section.startsWith(chapter+'.'));
      const link=concept?'<p class="review-info-link">'+escape(T('概念互動','Concept lab'))+' · '+sectionLink(concept.section,concept.section!==item.section)+'</p>':'';
      const evidence=item.sourceType==='past'&&item.difficultyEstimated?
        '<p class="review-meta">'+escape(T('難度由 1（基礎）至 5（挑戰），只供選題參考。估算不代表實際答對率，也不影響得分。',
          'Difficulty runs from 1 (Foundation) to 5 (Challenge). Estimates guide question choice. They do not measure actual correct rates or affect scores.'))+'</p>':'';
      return infoPanel(rows,evidence+link+related);
    }
    function infoPanel(rows,content){
      const iconLabel=escape(T('題目資料','Question information'));
      return '<button type="button" class="review-question-info" data-review-action="info-toggle" aria-controls="review-question-info" '+
        'aria-expanded="false" aria-label="'+iconLabel+'" title="'+iconLabel+'">'+infoIcon+'</button>'+
        '<div id="review-question-info" class="review-info-panel" hidden><dl>'+
        rows.filter(([,value])=>value!==null&&value!==undefined&&value!=='').map(([label,value])=>
          '<div><dt>'+escape(label)+'</dt><dd>'+escape(value)+'</dd></div>').join('')+'</dl>'+content+'</div>';
    }
    function sourceHeader(item,actions='',related=''){
      const info=state.teacher?'':questionInfo(item,related);
      const source=escape(sourceLine(item,lang));
      return '<div class="review-source-row"><p class="review-source" title="'+source+'">'+source+'</p>'+info+difficultyBadge(item)+actions+'</div>';
    }
    function documentBody(item,isNotes){
      const shown=state.teacherReveals.has(item.id),progress=state.progress[item.id]||{};
      const related=isNotes&&!state.teacher&&all().some(row=>row.sourceType==='past'&&Bank.topics(row).some(tag=>
        Bank.keyOf(tag)===Bank.keyOf(item)))?button('related',T('查看同知識點試題','See past questions on this topic')):'';
      const reveal=button('reveal',shown?T('隱藏解答','Hide solution'):
        (isNotes||Marking.isCountOnly(item)?T('顯示解答','Show solution'):T('顯示評分準則','Show marking scheme')),
        'aria-expanded="'+shown+'"');
      const bookmark='<button type="button" class="review-bookmark" data-review-action="save" aria-pressed="'+
        Boolean(progress.saved)+'" aria-label="'+escape(progress.saved?T('已收藏','Bookmarked'):T('收藏','Bookmark'))+'">'+
        '<span aria-hidden="true">'+(progress.saved?'★':'☆')+'</span></button>';
      const opening='<article class="review-record review-question" data-review-item="'+escape(item.id)+'">';
      state.practice=root.ReviewPractice.create({item,form,lang,progress,state,images,refresh:render,
        persist:status=>{
          if(!saveProgress(item.id,status))return false;
          // A status change must not whisk the just-marked answer off screen.
          if(browse().filters.status)browse().pinned=item.id;
          state.progress[item.id]=status;return true;
        }});
      return opening+state.practice.render(sourceHeader(item,state.teacher?reveal:bookmark,related))+'</article>';
    }
    const count=(label,number)=>'<span><strong>'+number+'</strong> '+escape(label)+'</span>';
    function topicPanel(){
      const groups=Bank.frequency(all(),chapter),coverage=state.coverage;
      return '<p>'+escape(T('只統計已核實考查紀錄的題目。同一試卷的不同檔案格式只算一次。','Only verified occurrences are counted. Alternate file formats of the same paper count once.'))+'</p>'+
        (Number.isFinite(coverage.papersLocated)?'<p class="review-meta">'+escape(T('全科已定位題卷候選','Maths papers located (candidates)'))+' '+coverage.papersLocated+' · '+
          escape(T('已完成全卷審核','Papers fully audited'))+' '+(coverage.papersFullyAudited??0)+(Array.isArray(coverage.yearsScanned)?' · '+escape(T('已查閱學年','Years surveyed'))+' '+coverage.yearsScanned.length:'')+'</p>':'')+
        (Array.isArray(coverage.missing)?'<details><summary>'+escape(T('來源缺失及審核範圍','Missing sources and audit coverage'))+'</summary><ul>'+
          coverage.missing.map(value=>'<li>'+escape(val(value))+'</li>').join('')+'</ul></details>':'')+
        (!groups.length?empty(T('本章暫無可供統計的已核對題目。','No checked questions are available to count for this chapter.')):'')+
        '<div class="review-topic-list">'+groups.map(group=>{
          const done=Bank.filter(all().filter(item=>item.sourceType==='past'&&item.frequencyVerified===true),{topic:group.key,status:'completed'},state.progress).length;
          return '<article class="review-record"><h3>'+escape(val(group.topic))+'</h3><p>'+sectionLink(group.section)+'</p>'+
            '<div class="review-metrics">'+count(T('題數','questions'),group.total)+count(T('學年','years'),group.years.length)+count('UT',group.ut)+count(T('考試卷','exam papers'),group.exam)+
            (group.papers.some(p=>p.assessmentType==='Quiz')?count(T('小測','quizzes'),group.papers.filter(p=>p.assessmentType==='Quiz').length):'')+
            (group.papers.some(p=>p.assessmentType==='Mock')?count(T('校內模擬考試','school mock exams'),group.papers.filter(p=>p.assessmentType==='Mock').length):'')+
            count(T('選擇題','MC'),group.mc)+count(T('書面題','written'),group.conventional)+count(T('已完成','completed'),done)+'</div>'+
            (group.marked?'<p>'+escape(T('已核實的分數合計','Checked marks'))+' · '+group.marks+'</p>':'')+
            (group.latest?'<p>'+escape(T('最近一次','Most recent'))+' · '+escape(group.latest)+'</p>':'')+
            (group.notes?'<p>'+escape(T('有校本筆記例題可供參照。','A school Notes example is available.'))+'</p>':'')+
            (group.papers.length?'<p class="review-meta">'+escape(group.papers.map(item=>item.academicYear+' '+item.assessmentType+(item.assessmentType==='Mock'?(item.term||''):Number.isInteger(item.term)?' · '+T('第 '+item.term+' 學期','Term '+item.term):'')).join(' · '))+'</p>':'')+
            button('topic',T('查看相關試題','View related questions'),'data-topic="'+escape(group.key)+'"')+'</article>';
        }).join('')+'</div>';
    }
    const empty=message=>'<p class="review-empty">'+escape(message)+'</p>';
    function list(items=records()){
      const selection=browse();
      if(!selection)return [];
      let matches=Bank.filter(items,selection.filters,state.progress);
      if(selection.pinned===selection.id&&selection.filters.status){
        const matching=new Set(matches);
        matches=items.filter(row=>matching.has(row)||row.id===selection.pinned);
      }
      return state.tab==='past'&&!selection.filters.year?Bank.uniqueQuestions(matches,selection.id):matches;
    }
    function jumpOptions(results){
      const matches=Bank.questionMatches(results,state.jumpQuery);
      return matches.length?'<ul>'+matches.map(({item,index})=>
        '<li><button type="button" data-review-action="jump-item" data-question-id="'+escape(item.id)+'" '+
        (item.id===browse().id?'aria-current="true"':'')+'><span>'+(index+1)+'</span>'+escape(sourceLine(item,lang))+'</button></li>').join('')+'</ul>':
        empty(T('找不到相符的題目。','No matching question.'));
    }
    function questions(items,results,item){
      const isNotes=state.tab==='notes';
      if(!items.length)return empty(isNotes?
        T('本章暫無已核對的筆記例題可供閱覽。','No checked Notes examples are available for this chapter yet.'):
        T('本章暫無已核對的歷年試題可供閱覽。','No checked past paper questions are available for this chapter yet.'));
      const total=results.length,index=Bank.position(results,item?.id),position=(index+1)+' / '+total;
      const filterCount=Object.values(browse().filters).filter(Boolean).length;
      const filterButton=state.teacher?'':
        '<button type="button" data-review-action="filters-toggle" aria-controls="review-filters" aria-expanded="'+
        (state.panel==='filters')+'" title="'+escape(T('篩選','Filters'))+'" aria-label="'+
        escape(T('篩選','Filters')+(filterCount?' · '+filterCount:''))+'">'+filterIcon+
        (filterCount?'<span class="review-filter-count" aria-hidden="true">'+filterCount+'</span>':'')+'</button>';
      const navButton=(key,short,long,arrow,disabled)=>'<button type="button" data-review-action="'+key+'" aria-label="'+escape(long)+'" '+
        (disabled?'disabled':'')+'><span aria-hidden="true">'+arrow+'</span><span class="review-nav-label" aria-hidden="true">'+escape(short)+'</span></button>';
      const navigation='<nav class="review-question-nav" aria-label="'+escape(T('題目導航','Question navigation'))+'">'+
        navButton('prev',T('上一題','Prev'),T('上一題','Previous question'),'‹',index<=0)+
        '<button type="button" data-review-action="jump-toggle" aria-controls="review-jump" aria-expanded="'+(state.panel==='jump')+
        '" aria-label="'+escape(T('跳到題目，第 '+position+' 題','Go to question '+position))+'" '+(total?'':'disabled')+'>'+
        '<span>'+escape(position)+'</span> <span aria-hidden="true">▾</span></button>'+
        navButton('next',T('下一題','Next'),T('下一題','Next question'),'›',index>=total-1)+'</nav>';
      const jump=state.panel==='jump'?'<div class="review-jump" id="review-jump"><label>'+escape(T('搜尋題號或關鍵字','Search by number or keyword'))+
        '<input type="search" data-review-jump-input autocomplete="off" value="'+escape(state.jumpQuery)+'"></label>'+
        '<div class="review-jump-options" data-review-jump-options>'+jumpOptions(results)+'</div></div>':
        '<div id="review-jump" hidden></div>';
      const totals=Marking.totals(results,state.progress);
      const summary=!state.teacher&&totals.marked?
        '<span class="revision-total">'+T('累計','Total')+' '+totals.earned+' / '+totals.possible+'</span>':'';
      const checked=!state.teacher&&totals.checked?
        '<span class="revision-count">'+Marking.correctCount(totals,lang)+'</span>':'';
      const layout=!state.teacher?button('layout',state.stacked?T('分屏','Split view'):T('放大題目','Enlarge'),'class="revision-layout"'):'';
      return '<div class="review-question-tools"><div class="review-question-bar"><div class="review-filter-trigger">'+filterButton+layout+summary+
        '</div>'+checked+navigation+'</div>'+filters(items,!isNotes)+jump+'</div>'+
        (item?documentBody(item,isNotes):empty(T('沒有符合篩選條件的題目。','No questions match these filters.')));
    }
    async function loadBank(){
      state.status='loading';state.render();
      try{
        const data=await Bank.forForm(form,curriculumBase);
        state.private=data.private;
        state.mediaBase=data.mediaBase;
        state.items=data.items.sort((a,b)=>a.section.localeCompare(b.section,'en',{numeric:true})||
          (a.sourceType==='notes'&&b.sourceType==='notes'? (a.sourcePages?.[0]||0)-(b.sourcePages?.[0]||0):0)||
          (a.exampleNumber||'').localeCompare(b.exampleNumber||'','en',{numeric:true})||
          (b.academicYear||'').localeCompare(a.academicYear||'')||
          (a.paperId||'').localeCompare(b.paperId||'')||
          (a.paperSection||'').localeCompare(b.paperSection||'','en',{numeric:true})||
          Bank.questionReference(a).localeCompare(Bank.questionReference(b),'en',{numeric:true}));
        // Old mock links now resolve to the first available approved source.
        if(!state.opened&&!sources.includes(requested.get('source'))&&state.tab==='notes'&&!records().length){
          state.tab='past';
          state.browse.past.filters={...state.browse.notes.filters,...state.browse.past.filters};
        }
        state.opened=true;
        state.coverage=data.coverage||{};state.status='ready';
      }catch{state.status='failed';}
      state.render();
    }
    function render(){
      state.practice?.destroy();state.practice=null;
      const items=records(),results=list(items),item=currentItem(results);
      select(item);
      host.classList.toggle('review-presentation',state.teacher);
      const localText=state.status==='loading'?T('讀取中','Loading'):
        state.status==='ready'?T('關閉本機題庫','Close local bank'):T('開啟本機題庫','Open local bank');
      const management=state.teacher?button('teacher',T('結束展示','Exit presentation')):
        state.status==='ready'?button('tools-toggle',T('工具','Tools'),
          'aria-expanded="'+(state.panel==='tools')+'" aria-controls="review-management"')+
          '<div id="review-management" class="review-management" '+(state.panel==='tools'?'':'hidden')+'>'+
          button('tab-topics',T(...tabNames.topics))+
          button('teacher',T('教師展示','Teacher mode'))+(local&&state.private?button('local',localText):'')+'</div>':
        state.status==='failed'?button('reload-bank',T('重試載入題庫','Retry bank')):
        local&&state.status==='closed'?button('local',localText):'';
      const url=curriculumURL('review/');
      url.searchParams.set('form',form);
      if(['saved','incorrect','unmarked'].includes(browse()?.filters.status))url.searchParams.set('status',browse().filters.status);
      url.hash='c'+chapter;
      const directory=state.teacher?'':'<a class="revision-index" href="'+url.href+'">'+T('選章','Chapters')+'</a>';
      const controls=management?'<div class="review-secondary">'+management+'</div>':'';
      const tabs=state.teacher?'':'<nav class="module-tabs" aria-label="'+T('複習分類','Review categories')+'">'+sources.map(key=>
        button('tab-'+key,T(...tabNames[key]),'aria-pressed="'+(state.tab===key)+'"')).join('')+'</nav>';
      let body;
      if(state.status==='ready')body=state.tab==='topics'?topicPanel():questions(items,results,item);
      else if(state.status==='closed')body=empty(T('本機題庫已關閉。','The local bank is closed.'));
      else body=empty(state.status==='failed'?T('暫時未能載入校本題庫。','The school question bank is temporarily unavailable.'):T('正在載入題庫。','Loading the question bank.'));
      host.innerHTML=(tabs||controls?'<div class="review-toolbar">'+directory+tabs+controls+'</div>':'')+'<div class="review-panel">'+body+'</div>';
      state.practice?.mount(host.querySelector('[data-review-item]'));
    }
    host.onchange=event=>{
      const {target}=event,key=target.dataset.reviewFilter;
      if(!key||!browse())return;
      const criteria=browse().filters,value=target.value;
      delete browse().pinned;
      if(value)criteria[key]=value;
      else delete criteria[key];
      if(key==='section'&&value&&criteria.topic&&!criteria.topic.startsWith(value+'|'))delete criteria.topic;
      render();
      host.querySelector('[data-review-filter="'+key+'"]')?.focus({preventScroll:true});
    };
    host.oninput=event=>{
      const {target}=event;
      if(target.hasAttribute('data-review-jump-input')){
        state.jumpQuery=target.value;
        host.querySelector('[data-review-jump-options]').innerHTML=jumpOptions(list());
      }
    };
    host.onkeydown=event=>{
      const information=control('info-toggle');
      if(event.key==='Escape'&&information?.getAttribute('aria-expanded')==='true'){
        event.preventDefault();information.click();information.focus({preventScroll:true});return;
      }
      if(event.key==='Escape'&&state.panel){
        const panel=state.panel;
        event.preventDefault();closePanel();render();control(panel+'-toggle')?.focus({preventScroll:true});
        return;
      }
      if(event.key!=='Enter')return;
      if(event.target.hasAttribute('data-review-jump-input')){
        const options=host.querySelectorAll('[data-review-action="jump-item"]');
        if(options.length===1){event.preventDefault();options[0].click();}
        return;
      }
    };
    host.onclick=async event=>{
      const action=event.target.closest('[data-review-action]');
      if(!action)return;
      const key=action.dataset.reviewAction;
      if(key==='info-toggle'){
        const panel=host.querySelector('#review-question-info');
        panel.hidden=!panel.hidden;
        action.setAttribute('aria-expanded',String(!panel.hidden));
        return;
      }
      const results=list(),item=currentItem(results);
      let focus=key;
      if(browse()&&(/^(tab-|prev$|next$|jump-item$|bonus$|clear$|related$)/.test(key)))delete browse().pinned;
      if(key==='tab-topics'||sources.some(source=>key==='tab-'+source)){state.tab=key.slice(4);closePanel();}
      else if(['filters-toggle','jump-toggle','tools-toggle'].includes(key)){
        togglePanel(key.slice(0,-7));
        if(state.panel==='jump'){
          render();host.querySelector('[data-review-jump-input]')?.focus({preventScroll:true});return;
        }
      }
      else if(key==='layout'){state.stacked=!state.stacked;closePanel();}
      else if(key==='reload-bank'){await loadBank();return;}
      else if(key==='local'){
        if(!local||!state.private)return;
        closePanel();
        if(state.status==='ready'){
          state.status='closed';state.items=[];state.coverage={};state.teacherReveals.clear();
          state.browse={notes:{filters:{},id:null},past:{filters:{},id:null}};
        }
        else await loadBank();
        if(!host.isConnected)return;
        if(state.status==='ready')focus='tools-toggle';
      }else if(key==='teacher'){
        state.teacher=!state.teacher;
        state.teacherReveals.clear();
        closePanel();
        if(!state.teacher)focus='tools-toggle';
      }
      else if(key==='prev'||key==='next'){
        select(results[Bank.position(results,item?.id)+(key==='prev'?-1:1)]);
        closePanel();
      }else if(key==='jump-item'){
        select(results.find(entry=>entry.id===action.dataset.questionId));
        closePanel();focus='jump-toggle';
      }else if(key==='bonus'){
        if(browse().filters.bonus)delete browse().filters.bonus;
        else browse().filters.bonus=true;
      }else if(key==='clear'){browse().filters={};}
      else if(key==='topic'||key==='related'){
        state.tab='past';browse().filters={topic:action.dataset.topic||Bank.keyOf(item)};closePanel();focus='jump-toggle';
      }else if(item){
        const progress=state.progress[item.id]||{};
        if(key==='reveal'&&state.teacher){
          const reveals=state.teacherReveals;
          if(reveals.has(item.id))reveals.delete(item.id);
          else reveals.add(item.id);
        }
        if(key==='save'&&!state.teacher){
          const next={...progress,saved:!progress.saved};
          if(!saveProgress(item.id,next)){
            host.querySelector('[data-practice-warning]').textContent=T('未能儲存收藏。','Could not save bookmark.');
            return;
          }
          state.progress[item.id]=next;
        }
      }
      render();
      const target=control(focus);
      (target&&!target.disabled?target:control('jump-toggle')??control('filters-toggle'))?.focus({preventScroll:true});
    };
    state.render=render;
    if(state.status==='idle')loadBank();
    else render();
  }
  // Reviews use the directory's actual section labels and links. Lesson
  // scripts and their independent question generators never run on this page.
  function start(){
    const chapter=Number(script.dataset.chapter),level=form.toLowerCase();
    const row=CURRICULUM[level].chapters.find((entry,i)=>(entry.number??i+1)===chapter);
    const paths=row[3].map(path=>new URL('.',curriculumURL(path)).pathname.split('/').at(-2));
    const titles=row[2].map((zh,i)=>[zh,sectionTitles[level+'-'+chapter][i]]);
    const links=paths.map((path,i)=>[path,titles[i]]);
    const navigation={form,chapter,paths:[...paths,'review'],titles:[...titles,['全章複習','Chapter review']]};
    const source=requested.get('source');
    const defaultSource=assessments.includes(requested.get('type'))?'past':sources[0];
    const state=session(sources.includes(source)?source:defaultSource);
    const container=document.getElementById('review');
    function display(lang){
      container.innerHTML=L.shell({chapter:navigation,index:paths.length,lang,
        body:'<section class="review-bank"></section>',
        languageButton:(key,name,on)=>'<button data-language="'+key+'" aria-pressed="'+on+'">'+name+'</button>'});
      attach(container.querySelector('.review-bank'),chapter,lang,links,state);
      document.title=container.querySelector('.lab-title').textContent+' | Math Learning Hub';
    }
    container.onclick=event=>{
      const lang=event.target.closest('[data-language]')?.dataset.language;
      if(!lang)return;
      L.save(lang);display(lang);
      container.querySelector('[data-language="'+lang+'"]').focus({preventScroll:true});
    };
    display(L.read());
  }
  if(form)start();
  if(typeof module!=='undefined'&&module.exports)module.exports={sourceLine};
})(globalThis);
