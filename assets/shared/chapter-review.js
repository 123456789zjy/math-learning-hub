(function(root){
  const Bank=root.TopicalBank,L=root.LabShell,Mock=root.ReviewMock;
  const script=typeof document==='undefined'?null:document.currentScript;
  const bankMode=script?.dataset.schoolBank,form=script?.dataset.reviewForm;
  const base=form?new URL('../../',script.src):null;
  const requested=form?new URLSearchParams(location.search):null;
  const publicRoot=bankMode==='public'?new URL('../../school-review/s1/',script.src):null;
  const sessions=new Map();
  const tabNames={
    notes:form?['ICY 筆記例題','ICY Examples']:['重點例題','Key Examples'],topics:['考查紀錄','Frequently Tested Topics'],
    past:form?['歷年真題','Past papers']:['歷年試題','Past Paper Questions'],mock:['全章模擬','Chapter Mock Test']
  };
  const progressKey='mathHubReviewProgress'+(form||'S1');
  const names={
    Quiz:['小測','Quiz'],UT:['統一測驗（UT）','Uniform Test (UT)'],Exam:['考試','Examination'],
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
  function session(chapter,initialTab){
    if(!sessions.has(chapter))sessions.set(chapter,{
      tab:initialTab,teacher:false,status:'idle',items:[],coverage:{},panel:null,jumpQuery:'',
      browse:{notes:{filters:{},id:null},past:{filters:{},id:null}},teacherReveals:new Set(),
      attempts:new Map(),previous:new Map(),progress:readProgress(), drafts:new Map(), revealed:new Set(), mock:null, mockDraft:''
    });
    return sessions.get(chapter);
  }
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const button=(key,label,attributes='')=>'<button type="button" data-review-action="'+key+'" '+attributes+'>'+escape(label)+'</button>';
  function marksLabel(marks,lang){
    if(!Number.isFinite(marks))return '';
    return marks+(lang==='zh'?' 分':marks===1?' mark':' marks');
  }
  function sourceLine(item,lang){
    if(item.sourceType==='notes')return ['Notes',item.section,Bank.exampleReference(item),item.sourcePageNumber?'p. '+item.sourcePageNumber:''].filter(Boolean).join(' · ');
    const assessment=['UT','Exam','Quiz'].includes(item.assessmentType)?item.assessmentType:'';
    const quizNumber=assessment==='Quiz'&&item.paperId?.match(/-ct(\d+[a-z]?)$/i);
    const session=quizNumber?'Quiz '+quizNumber[1].toUpperCase():assessment&&Number.isInteger(item.term)&&item.term>0?assessment+item.term:assessment;
    return [item.academicYear,session,form&&item.paperNumber?'P'+item.paperNumber:'',Bank.questionReference(item),marksLabel(item.marks,lang)].filter(Boolean).join(' · ');
  }
  const filterIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '+
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6 7v5l-4 2v-7z"/></svg>';
  const infoIcon='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" '+
    'stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></svg>';
  function attach(mock,chapter,lang,links=[],createMock){
    if(!mock)return;
    const local=(form||!createMock&&!publicRoot)&&Bank.localHost(location.hostname);
    const mockOnly=!form&&(Boolean(createMock)||bankMode==='local-preview'&&!local);
    const source=requested?.get('source');
    const startTab=['past','mock'].includes(source)?source:'notes';
    const state=session(chapter,mockOnly?'mock':startTab),host=mock.previousElementSibling?.classList.contains('review-bank')?
      mock.previousElementSibling:document.createElement('section');
    if(!host.isConnected){host.className='review-bank';mock.before(host);}
    mock.classList.add('review-mock');
    if(form){
      host.classList.add('review-studio');
      for(const variant of ['bi','en'])host.classList.toggle(variant,lang===variant);
      if(!state.started){
        state.started=true;
        for(const key of ['notes','past']){
          const view=state.browse[key];
          try{view.id=localStorage.getItem('mlh.resume.'+form+'.'+chapter+'.'+key);}catch{}
          if(key===startTab){
            const status=requested.get('status'),type=requested.get('type');
            if(['saved','incorrect','unmarked','uncompleted'].includes(status))view.filters.status=status;
            if(key==='past'&&['UT','Exam','Quiz'].includes(type))view.filters.type=type;
          }
        }
      }
    }
    const page=mock.closest('.lab-body');
    page?.classList.add('review-page');
    page?.previousElementSibling?.classList.add('review-page-header');
    const T=(zh,en)=>L.text(lang,zh,en);
    const heading=page?.querySelector('.lab-title');
    if(form&&heading)heading.textContent=form+' · '+T('第 '+chapter+' 章','Chapter '+chapter)+' · '+T('全章複習','Revision');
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
      if(form&&!state.teacher){
        try{localStorage.setItem('mlh.resume.'+form+'.'+chapter+'.'+state.tab,item.id);}catch{}
      }
    }
    function togglePanel(panel){const previous=state.panel;closePanel();if(previous!==panel)state.panel=panel;}

    const sectionLink=(section,withTitle=true)=>{
      const [form,index]=section.split('.').map(Number),entry=form===chapter?links[index-1]:null;
      return entry?'<a href="../'+escape(entry[0])+'/">'+escape(withTitle?section+' · '+T(...entry[1]):section)+'</a>':escape(section);
    };
    const label=(key,caption,options,criteria)=>
      '<label>'+escape(caption)+'<select data-review-filter="'+key+'"><option value="">'+escape(T('全部','All'))+'</option>'+
      options.map(([id,text])=>'<option value="'+escape(id)+'" '+(criteria[key]===id?'selected':'')+'>'+escape(text)+'</option>').join('')+'</select></label>';
    const entries=(items,attribute)=>[...new Set(items.map(item=>item[attribute]))].filter(Boolean).sort().map(key=>[key,names[key]?T(...names[key]):key]);
    function filters(items,isPast){
      const criteria=browse().filters,topicOptions=new Map();
      for(const item of items)for(const tag of Bank.topics(item)){
        if(!tag.section.startsWith(chapter+'.')||criteria.section&&tag.section!==criteria.section)continue;
        topicOptions.set(Bank.keyOf(tag),tag.section+' · '+val(tag.topic));
      }
      const field=(key,caption,options)=>label(key,caption,options,criteria);
      const available=new Set(items.map(Bank.difficultyOf));
      const difficulty=['foundation','application','challenge','unclassified'].filter(key=>available.has(key));
      return '<div class="review-filters" id="review-filters" '+(state.panel==='filters'?'':'hidden')+'>'+
        field('section',T('小節','Section'),links.map(([,title],i)=>[chapter+'.'+(i+1),chapter+'.'+(i+1)+' · '+T(...title)]))+
        field('topic',T('知識點','Topic'),[...topicOptions].sort())+
        (isPast?field('year',T('學年','Academic year'),entries(items,'academicYear'))+
          field('type',T('試卷類型','Assessment type'),entries(items,'assessmentType'))+
          (form?field('term',T('學期','Term'),entries(items,'term').map(([term])=>[String(term),term])):'')+
          field('format',T('題型','Question type'),entries(items,'questionType'))+
          field('difficulty',T('難度','Difficulty'),difficulty.map(key=>[key,T(...names[key])]))+
          (items.some(r=>r.bonus)?button('bonus',T('只顯示附加題','Bonus only'),'aria-pressed="'+Boolean(criteria.bonus)+'"'):''):'')+
        field('status',T('作答進度','Progress'),[['uncompleted',T('未完成','Uncompleted')],['completed',T('已完成','Completed')],
          ['unmarked',T('待對分','To mark')],['incorrect',T('曾答錯','Previously incorrect')],['saved',T('已收藏','Bookmarked')]])+
        button('clear',T('清除篩選','Clear filters'))+'</div>';
    }
    function images(paths,kind){
      return paths.length?'<div class="review-media">'+paths.map((path,i)=>{
        const safePath=path.split('/').map(encodeURIComponent).join('/');
        const uri=form&&!state.private?new URL('school-review/s1/'+safePath,base).href:!form&&publicRoot?new URL(safePath,publicRoot).href:'/__school_review/media/'+safePath;
        const alt=T(kind==='question'?'原題':'解答',kind==='question'?'Original question':'Solution')+' · '+(i+1);
        return '<a href="'+uri+'" target="_blank" rel="noopener" aria-label="'+escape(T('原尺寸開啟','Open full size')+' · '+alt)+'"><img src="'+uri+'" alt="'+escape(alt)+'"></a>';
      }).join('')+'</div>':'';
    }
    function questionInfo(item,related=''){
      const format=names[item.questionType],assessment=names[item.assessmentType];
      const rows=[
        [T('學年','Academic year'),item.academicYear],
        [T('試卷類型','Assessment type'),assessment&&T(...assessment)],
        [T('學期','Term'),item.term],
        [T('試卷編號','Paper number'),assessment&&(item.paperNumber??T('未記錄','Not recorded'))],
        [T('題號','Question number'),Bank.questionReference(item)],
        [T('教材標記','Notes reference'),item.exampleNumber],
        [T('小節','Section'),item.section],
        [T('知識點','Knowledge point'),val(item.topic)],
        [T('題型','Question type'),format&&T(...format)],
        [T('分數','Marks'),marksLabel(item.marks,lang)]
      ];
      const concept=Bank.topics(item).find(tag=>tag.section.startsWith(chapter+'.'));
      const link=concept?'<p class="review-info-link">'+escape(T('概念互動','Concept lab'))+' · '+sectionLink(concept.section,concept.section!==item.section)+'</p>':'';
      return infoPanel(rows,link+related);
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
      return '<div class="review-source-row"><p class="review-source">'+escape(sourceLine(item,lang))+'</p>'+info+actions+'</div>';
    }
    function documentBody(item,isNotes){
      const reveals=state.teacher?state.teacherReveals:state.revealed;
      const solution=val(item.solution),shown=reveals.has(item.id),progress=state.progress[item.id]||{};
      const misconception=val(item.misconception),photos=images(item.images,'question'),text=val(item.question);
      const related=isNotes&&!state.teacher&&all().some(row=>row.sourceType==='past'&&Bank.topics(row).some(tag=>
        Bank.keyOf(tag)===Bank.keyOf(item)))?button('related',T('查看同知識點試題','See past questions on this topic')):'';
      const reveal=solution||item.solutionImages.length?(isNotes||state.teacher||progress.done?
        button('reveal',shown?T('隱藏解答','Hide solution'):
          (item.solutionImages.length&&!isNotes?T('顯示評分準則','Show marking scheme'):T('顯示解答','Show solution')),
          'aria-expanded="'+shown+'"'):''):'';
      const bookmark=(!isNotes||form)&&!state.teacher?'<button type="button" class="review-bookmark" data-review-action="save" aria-pressed="'+
        Boolean(progress.saved)+'" aria-label="'+escape(progress.saved?T('已收藏','Bookmarked'):T('收藏','Bookmark'))+'">'+
        '<span aria-hidden="true">'+(progress.saved?'★':'☆')+'</span></button>':'';
      const opening='<article class="review-record review-question" data-review-item="'+escape(item.id)+'">';
      if(form){
        state.practice=root.ReviewPractice.create({item,form,lang,progress,state,images,refresh:render,
          persist:status=>{
            if(!saveProgress(item.id,status))return false;
            // A status change must not whisk the just-marked answer off screen.
            if(browse().filters.status)browse().pinned=item.id;
            state.progress[item.id]=status;return true;
          }});
        return opening+state.practice.render(sourceHeader(item,state.teacher?reveal:bookmark,related))+'</article>';
      }
      return opening+
        sourceHeader(item,state.teacher?reveal:bookmark,related)+
        photos+(text?'<p class="review-transcript">'+escape(text)+'</p>':'')+
        (!isNotes&&!state.teacher?answerPanel(item,progress):'')+
        (!state.teacher&&reveal?'<div class="review-actions">'+reveal+'</div>':'')+
        (shown?'<div class="review-solution">'+(solution?'<p class="review-transcript">'+escape(solution)+'</p>':'')+
          (misconception?'<p><strong>'+T('常見錯誤','Common mistake')+'</strong> · '+escape(misconception)+'</p>':'')+
          images(item.solutionImages,'solution')+'</div>':'')+'</article>';
    }
    function answerPanel(item,progress){
      const draft=state.drafts.get(item.id)??progress.response??'';
      let form='';
      if(item.questionType==='MC'){
        form='<div class="review-actions" role="group" aria-label="'+T('答案','Answer')+'">'+
          (Array.isArray(item.options)?item.options.filter(option=>/^[A-Z]$/.test(option)):['A','B','C','D'])
          .map(key=>button('choose-'+key,key,'aria-pressed="'+(draft===key)+'"')).join('')+'</div>';
      }else if(item.answerType==='exact-number'){
        form='<label>'+T('最終答案','Final answer')+'<input class="math-input" aria-label="'+T('最終答案','Final answer')+
          '" data-review-response autocomplete="off" value="'+escape(draft)+'"></label>';
      }else form='<p>'+escape(T('在紙上寫下解題步驟，完成後用評分準則核對。','Show your working on paper, then check it against the marking scheme.'))+'</p>';
      const checked=progress.done?'<p role="status" class="review-feedback">'+escape(progress.result===true?
        T('所提交的答案正確。','Your submitted answer is correct.'):progress.result===false?
          T('請核對所提交的答案和評分準則。','Check your submitted answer against the scheme.'):
          T('已記錄完成。請自行核對解題步驟及分數。','Marked complete. Check your working and marks yourself.'))+'</p>':'';
      return '<div class="review-answer">'+form+
        button('submit',item.questionType==='MC'||item.answerType==='exact-number'?T('檢查答案','Check answer'):T('標記已作答','Mark attempted'),'class="primary"')+
        '<p role="status" data-review-message></p>'+checked+'</div>';
    }
    const count=(label,number)=>'<span><strong>'+number+'</strong> '+escape(label)+'</span>';
    function topicPanel(){
      const groups=Bank.frequency(all(),chapter),coverage=state.coverage;
      return '<p>'+escape(T('次數只計首批已逐題核對的記錄。同一試卷的不同檔案格式只算一次。','Counts reflect the checked pilot questions. Alternate file formats of the same paper count once.'))+'</p>'+
        (Number.isFinite(coverage.papersLocated)?'<p class="review-meta">'+escape(T('全科已定位題卷候選','Maths papers located (candidates)'))+' '+coverage.papersLocated+' · '+
          escape(T('已完成全卷審核','Papers fully audited'))+' '+(coverage.papersFullyAudited??0)+(Array.isArray(coverage.yearsScanned)?' · '+escape(T('已查閱學年','Years surveyed'))+' '+coverage.yearsScanned.length:'')+'</p>':'')+
        (Array.isArray(coverage.missing)?'<details><summary>'+escape(T('來源缺失及審核範圍','Missing sources and audit coverage'))+'</summary><ul>'+
          coverage.missing.map(value=>'<li>'+escape(val(value))+'</li>').join('')+'</ul></details>':'')+
        (!groups.length?empty(T('本章暫無可供統計的已核對題目。','No checked questions are available to count for this chapter.')):'')+
        '<div class="review-topic-list">'+groups.map(group=>{
          const done=Bank.filter(all().filter(item=>item.sourceType==='past'&&item.frequencyVerified===true),{topic:group.key,status:'completed'},state.progress).length;
          return '<article class="review-record"><h3>'+escape(val(group.topic))+'</h3><p>'+sectionLink(group.section)+'</p>'+
            '<div class="review-metrics">'+count(T('題數','questions'),group.total)+count(T('學年','years'),group.years.length)+count('UT',group.ut)+count(T('考試卷','exam papers'),group.exam)+
            count(T('選擇題','MC'),group.mc)+count(T('書面題','written'),group.conventional)+count(T('已完成','completed'),done)+'</div>'+
            (group.marked?'<p>'+escape(T('已核實的分數合計','Checked marks'))+' · '+group.marks+'</p>':'')+
            (group.latest?'<p>'+escape(T('最近一次','Most recent'))+' · '+escape(group.latest)+'</p>':'')+
            (group.notes?'<p>'+escape(T('有校本筆記例題可供參照。','A school Notes example is available.'))+'</p>':'')+
            (group.papers.length?'<p class="review-meta">'+escape(group.papers.map(item=>item.academicYear+' '+item.assessmentType+(Number.isInteger(item.term)?' · '+T('第 '+item.term+' 學期','Term '+item.term):'')).join(' · '))+'</p>':'')+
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
      const totals=form?root.ReviewPractice.totals(results,state.progress):null;
      const summary=form&&!state.teacher&&totals.marked?'<span class="revision-total">'+T('累計','Total')+' '+totals.earned+' / '+totals.possible+'</span>':'';
      const layout=form&&!state.teacher?button('layout',state.stacked?T('分屏','Split view'):T('放大題目','Enlarge'),'class="revision-layout"'):'';
      return '<div class="review-question-tools"><div class="review-question-bar"><div class="review-filter-trigger">'+filterButton+layout+summary+
        '</div>'+navigation+'</div>'+filters(items,!isNotes)+jump+'</div>'+
        (item?documentBody(item,isNotes):empty(T('沒有符合篩選條件的題目。','No questions match these filters.')));
    }
    function mockPanel(){
      const run=state.mock;
      if(!run)return '<p>'+
        T('限題數練習涵蓋本章各小節。完成整組後可核對解法。','The set covers every section in this chapter. Check the solutions after finishing the set.')+'</p>'+
        '<div class="review-actions">'+button('mock-start',T('開始原創模擬','Start original mock'),'class="primary"')+
        (Bank.mockItems(all(),chapter).length>=3?button('mock-past',T('開始歷年試題模擬','Start past-paper mock')):'')+
        '</div>'+(!mock.hasAttribute('data-no-inline-practice')?'<p class="review-meta">'+
        T('下方亦可選用逐題練習。','Individual generated practice is also available below.')+'</p>':'');
      const total=run.items.length, done=run.responses.length===total;
      if(done)return '<div class="review-actions">'+button('mock-reset',T('返回模擬首頁','Back to mock setup'))+'</div>'+
        '<h2>'+T('已完成測驗','Mock complete')+'</h2><p>'+
        (run.historical?T('使用每題評分準則自行核對步驟和分數。','Use each marking scheme to check working and marks.'):
          T('答對 ','Correct: ')+run.responses.filter(response=>response.good).length+' / '+total)+'</p>'+
        run.items.map((item,i)=>{
          const desc=run.historical?null:Mock.describe(item,lang);
          return '<details class="review-mock-result"><summary>'+T('第 '+(i+1)+' 題','Question '+(i+1))+' · '+
            escape(run.historical?sourceLine(item,lang):desc.prompt)+' · '+
            (run.responses[i].good===true?T('正確','Correct'):run.responses[i].good===false?T('待核對','Review answer'):T('自行評分','Self-mark'))+
            '</summary>'+(run.historical?images(item.images,'question')+images(item.solutionImages,'solution')+
              (item.solution?'<p class="review-transcript">'+escape(val(item.solution))+'</p>':''):
              desc.figure+desc.steps)+'</details>';
        }).join('');
      const current=run.items[run.responses.length],draft=state.mockDraft;
      const descriptor=run.historical?{
        prompt:'',figure:images(current.images,'question'),
        options:current.questionType==='MC'?['A','B','C','D'].map(key=>[key,key]):null,
        note:current.questionType==='Conventional'?T('在紙上寫下步驟。','Show your working on paper.'):''
      }:Mock.describe(current,lang);
      const fields=current.q?.fields;
      const controls=descriptor.options?'<div class="review-actions">'+descriptor.options.map(([key,display],i)=>
        '<button type="button" data-review-action="mock-option-'+i+'" aria-pressed="'+(draft===key)+'">'+display+'</button>').join('')+'</div>':
        fields?fields.map((name,i)=>'<label>'+escape(val(name))+'<input class="math-input" data-review-mock-input data-field="'+i+'" value="'+
          escape(draft[i]??'')+'" autocomplete="off"></label>').join(''):
        run.historical&&current.answerType!=='exact-number'?'':'<label>'+T('答案','Answer')+
          '<input class="math-input" data-review-mock-input value="'+escape(draft)+'" autocomplete="off"></label>';
      const position='<span class="review-mock-position" aria-label="'+
        escape(T('題目進度','Question progress'))+'">'+(run.responses.length+1)+' / '+total+'</span>';
      const info=current.info;
      const originalInfo=info&&!state.teacher?infoPanel([
        [T('小節','Section'),info.section],
        [T('知識點','Knowledge point'),val(info.topic)]
      ],'<p class="review-info-link">'+escape(T('概念互動','Concept lab'))+' · '+sectionLink(info.section)+'</p>'):'';
      const header=run.historical?sourceHeader(current,position):
        '<div class="review-source-row"><p class="review-source">'+escape(T('原創模擬題','Original mock question'))+'</p>'+originalInfo+position+'</div>';
      return '<div class="review-mock-question">'+header+
        (descriptor.prompt?'<h3>'+escape(descriptor.prompt)+'</h3>':'')+descriptor.figure+
        (descriptor.note?'<p>'+escape(descriptor.note)+'</p>':'')+controls+
        '<div class="review-actions">'+button('mock-submit',T('提交並繼續','Submit and continue'),'class="primary"')+
        button('mock-reset',T('結束本次模擬','End this mock'))+'</div>'+
        '<p role="status" data-review-message></p></div>';
    }
    async function loadBank(){
      state.status='loading';state.render();
      try{
        if(form){
          const data=await Bank.forForm(form,base);
          state.private=data.private;
          state.items=data.items.sort((a,b)=>a.section.localeCompare(b.section,'en',{numeric:true})||
            (a.sourceType==='notes'&&b.sourceType==='notes'? (a.sourcePages?.[0]||0)-(b.sourcePages?.[0]||0):0)||
            (a.exampleNumber||'').localeCompare(b.exampleNumber||'','en',{numeric:true})||
            (b.academicYear||'').localeCompare(a.academicYear||'')||
            (a.paperId||'').localeCompare(b.paperId||'')||
            Bank.questionReference(a).localeCompare(Bank.questionReference(b),'en',{numeric:true}));
          // A direct chapter link should open real work even if this chapter has no ICY prompt.
          if(!state.opened&&!requested.has('source')&&state.tab==='notes'&&!records().length)state.tab=all().length?'past':'mock';
          state.opened=true;
          state.coverage=data.coverage||{};state.status='ready';state.render();return;
        }
        const url=publicRoot?new URL('bank.json',publicRoot):'/__school_review/bank';
        const response=await fetch(url,{cache:publicRoot?'no-cache':'no-store'});
        if(!response.ok)throw Error('bank unavailable');
        const data=await response.json();
        state.items=Bank.load(data.notes,data.past,{teacher:local,hostname:location.hostname,publicBank:Boolean(publicRoot)});
        if(publicRoot&&!state.items.length)throw Error('no released questions');
        state.coverage=data.coverage||{};state.status='ready';
      }catch{state.status='failed';}
      state.render();
    }
    function render(){
      state.practice?.destroy();state.practice=null;
      const items=records(),results=list(items),item=currentItem(results);
      select(item);
      mock.hidden=state.tab!=='mock'||Boolean(state.mock);
      host.classList.toggle('review-presentation',state.teacher);
      const localText=state.status==='loading'?T('讀取中','Loading'):
        state.status==='ready'?T('關閉本機題庫','Close local bank'):T('開啟本機題庫','Open local bank');
      const management=state.teacher?button('teacher',T('結束展示','Exit presentation')):
        state.status==='ready'?button('tools-toggle',T('工具','Tools'),
          'aria-expanded="'+(state.panel==='tools')+'" aria-controls="review-management"')+
          '<div id="review-management" class="review-management" '+(state.panel==='tools'?'':'hidden')+'>'+
          (form?['topics','mock'].map(k=>button('tab-'+k,T(...tabNames[k]))).join(''):'')+
          button('teacher',T('教師展示','Teacher mode'))+(local&&(!form||state.private)?button('local',localText):'')+'</div>':
        form&&state.status==='failed'?button('reload-bank',T('重試載入題庫','Retry bank')):
        local?button('local',localText,state.status==='loading'?'disabled':''):
        publicRoot&&state.status==='failed'?button('reload-bank',T('重試載入題庫','Retry bank')):'';
      const directory=form&&!state.teacher?'<a class="revision-index" href="'+new URL('review/?form='+form+'&source='+(state.tab==='past'?'past':'notes')+'#c'+chapter,base).href+'">'+T('選章','Chapters')+'</a>':'';
      const controls=management?'<div class="review-secondary">'+management+'</div>':'';
      const tabs=mockOnly||form&&state.teacher?'':'<nav class="module-tabs" aria-label="'+T('複習分類','Review categories')+'">'+Object.entries(tabNames).filter(([k])=>!form||['notes','past'].includes(k)).map(([key,copy])=>
        button('tab-'+key,T(...copy),'aria-pressed="'+(state.tab===key)+'"')).join('')+'</nav>';
      let body='';
      if(state.tab==='mock')body=mockPanel();
      else if(state.status==='ready')body=state.tab==='topics'?topicPanel():questions(items,results,item);
      else if(form?state.status!=='closed':publicRoot)body=empty(state.status==='failed'?T('暫時未能載入校本題庫。','The school question bank is temporarily unavailable.'):T('正在載入題庫。','Loading the question bank.'));
      else body=empty(state.status==='failed'?T('未能讀取本機題庫。請確認正在使用校本複習預覽伺服器。','Could not open the local bank. Verify that the school review preview server is running.'):
        T('校本試題及筆記例題目前只供獲授權本機審閱。','School papers and Notes examples are currently available for authorised local review.'));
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
      if(target.hasAttribute('data-review-mock-input')){
        if(target.dataset.field===undefined)state.mockDraft=target.value;
        else state.mockDraft=Array.from(host.querySelectorAll('[data-review-mock-input]'),input=>input.value);
      }
      if(target.hasAttribute('data-review-response')){
        const item=currentItem(list());
        if(item)state.drafts.set(item.id,target.value);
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
      const key=event.target.hasAttribute('data-review-mock-input')?'mock-submit':
        event.target.hasAttribute('data-review-response')?'submit':'';
      if(key){event.preventDefault();control(key)?.click();}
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
      if(key.startsWith('tab-')){state.tab=key.slice(4);closePanel();}
      else if(['filters-toggle','jump-toggle','tools-toggle'].includes(key)){
        togglePanel(key.slice(0,-7));
        if(state.panel==='jump'){
          render();host.querySelector('[data-review-jump-input]')?.focus({preventScroll:true});return;
        }
      }
      else if(key==='layout'){state.stacked=!state.stacked;closePanel();}
      else if(key==='reload-bank'&&(publicRoot||form)){await loadBank();return;}
      else if(key==='local'){
        if(!local)return;
        closePanel();
        if(state.status==='ready'){
          state.status=form?'closed':'idle';state.items=[];state.coverage={};state.revealed.clear();state.drafts.clear();
          state.browse={notes:{filters:{},id:null},past:{filters:{},id:null}};
          if(state.mock?.historical)state.mock=null;
        }
        else await loadBank();
        if(!host.isConnected)return;
        if(state.status==='ready')focus='tools-toggle';
      }else if(key==='teacher'){
        state.teacher=!state.teacher;
        state.teacherReveals=state.teacher?new Set(state.revealed):new Set();
        closePanel();
        if(!state.teacher)focus='tools-toggle';
      }
      else if(key==='mock-start'||key==='mock-past'){
        const historical=key==='mock-past';
        state.mock={historical,items:historical?Bank.mockItems(all(),chapter):createMock?createMock():Mock.original(chapter,links.length),responses:[]};
        state.mockDraft='';
      }else if(key==='mock-reset'){state.mock=null;state.mockDraft='';}
      else if(key.startsWith('mock-option-')){
        const current=state.mock.items[state.mock.responses.length],index=Number(key.slice(12));
        state.mockDraft=state.mock.historical?['A','B','C','D'][index]:Mock.describe(current,lang).options[index][0];
      }else if(key==='mock-submit'){
        const run=state.mock,current=run.items[run.responses.length],draft=state.mockDraft;
        const needsResponse=!run.historical||current.questionType==='MC'||current.answerType==='exact-number';
        if(needsResponse&&(!String(draft).trim()||Array.isArray(draft)&&draft.some(part=>!part.trim()))){
          host.querySelector('[data-review-message]').textContent=T('請先作答。','Enter or select an answer first.');
          Array.from(host.querySelectorAll('[data-review-mock-input]')).find(input=>!input.value.trim())?.focus();
          return;
        }
        run.responses.push({good:run.historical?Bank.grade(current,draft):Mock.grade(current,draft)});
        state.mockDraft='';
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
        if(key.startsWith('choose-'))state.drafts.set(item.id,key.slice(7));
        if(key==='reveal'){
          const reveals=state.teacher?state.teacherReveals:state.revealed;
          if(reveals.has(item.id))reveals.delete(item.id);
          else reveals.add(item.id);
        }
        if(key==='save'||key==='submit'){
          if(key==='save')state.progress[item.id]={...progress,saved:!progress.saved};
          else{
            const response=state.drafts.get(item.id)??progress.response??'';
            if((item.questionType==='MC'||item.answerType==='exact-number')&&!String(response).trim()){
              host.querySelector('[data-review-message]').textContent=T('請先作答。','Enter or select an answer first.');
              return;
            }
            const result=Bank.grade(item,response);
            state.progress[item.id]={...progress,response,done:true,result,incorrect:Boolean(progress.incorrect||result===false)};
          }
          saveProgress(item.id,state.progress[item.id]);
        }
      }
      render();
      const target=control(focus);
      (target&&!target.disabled?target:control('jump-toggle')??control('filters-toggle'))?.focus({preventScroll:true});
    };
    state.render=render;
    if((form||publicRoot||local&&bankMode==='local-preview')&&state.status==='idle')loadBank();
    else render();
  }
  root.ChapterReview={attach};
  if(typeof module!=='undefined'&&module.exports)module.exports={sourceLine};
})(globalThis);
