(function(root){
  const numbered=(...counts)=>[0,...counts];
  const sectionCounts={
    S1:numbered(4,3,3,2,4,3,2,5,5,4,3,3,2,4),
    S2:numbered(3,3,3,2,3,3,2,2,4,6,4,5,5),
    S3:numbered(3,5,4,4,6,2,6,3,4,5,5),
    S4:numbered(8,5,4,3,5,6,5,2,4,3,6,6),
    // Indexed by printed chapter, independent of teaching order.
    S5:{13:3,14:2,15:4,16:4,17:4,18:4,19:2,20:2,21:3,22:4,23:2,24:6,25:2,29:4},
    S6:{26:3,27:3,28:4,30:4,31:3}
  };
  const gradeOf=record=>String(record.form??'1').replace(/^([1-6])$/,'S$1');
  const senior=form=>/^S[456]$/.test(form);
  // The original sitting determines eligibility, even for a shared topic.
  // Legacy junior papers carry the form in the paper ID only.
  const formPrefix=value=>typeof value==='string'&&/^(?:20\d\d-\d\d-)?(s\d+)-/i.exec(value)?.[1].toUpperCase();
  function samePaperForm(record,selected){
    const form=gradeOf(record);
    const prefix=formPrefix(record.id);
    if(selected&&(record.form==null||form!==selected))return false;
    return formPrefix(record.paperId)===form && (!prefix||prefix===form) &&
      (record.paperForm===form||(!senior(form)&&record.paperForm===undefined));
  }
  // Only publish a form after approval of its question and marking crops.
  const publishedForms=Object.freeze(['S1','S2','S3','S4','S5','S6']);
  const model=root.ReviewDifficulty||(typeof require==='function'&&typeof module!=='undefined'&&module.exports?require('./review-difficulty.js'):null);
  const idPattern=/^[a-z0-9][a-z0-9._-]{0,119}$/i;
  const mediaPattern=/^(?:[a-z0-9_-]+\/)*[a-z0-9_.-]+\.(?:png|webp|jpe?g)$/i;
  const hasSection=(section,chapter,form="S1")=>typeof section==='string'&&section.startsWith(chapter+'.')&&
    /^[1-9]\d?\.[1-9]$/.test(section)&&Number(section.at(-1))<=sectionCounts[form]?.[chapter];
  const hasText=value=>typeof value==='string'?Boolean(value.trim()):
    Array.isArray(value)&&value.length===2&&value.every(text=>typeof text==='string'&&text.trim());
  const media=value=>Array.isArray(value)?value.filter(path=>typeof path==='string'&&mediaPattern.test(path)):[];
  const localHost=hostname=>['127.0.0.1','localhost','[::1]'].includes(hostname);
  // Admission uses the checked Notes heading, never keywords from a topic, title or exercise.
  function exampleReference(record){
    if(record.exampleHeadingVerified!==true||typeof record.exampleNumber!=='string')return '';
    const reference=record.exampleNumber.trim();
    if(record.exampleType!=null&&!/^example$/i.test(record.exampleType))return '';
    const heading=/^(?:Examples?|E\.g\.)(?:\s+\d+(?:\.\d+)*(?:\([a-z0-9]+\))?(?:\s*[–−-]\s*(?:\d+(?:\.\d+)*(?:\([a-z0-9]+\))?|\([a-z0-9]+\)))?)?$/i;
    return heading.test(reference)?reference:'';
  }
  function load(notes,past,{teacher=false,hostname='',publicBank=false,form}={}){
    if(!publicBank&&(!teacher||!localHost(hostname)))return [];
    const release=publicBank?'public-approved':'local-review';
    const ids=new Set(),items=[];
    for(const [sourceType,list] of [['notes',notes],['past',past]]){
      if(!Array.isArray(list))continue;
      // New header-preserving crops supersede an older crop of the same printed item.
      const rows=form&&sourceType==='notes'?[...list].sort((a,b)=>Number(!!b?.rubric)-Number(!!a?.rubric)):list;
      for(const record of rows){
        if(!record||record.release!==release||typeof record.id!=='string'||!idPattern.test(record.id)||
          ids.has(record.id)||(form&&gradeOf(record)!==form)||!hasSection(record.section,record.chapter,form)||!hasText(record.topic)||!hasText(record.title))continue;
        if(publicBank&&(record.publicationScope!=='public'||record.studentReleaseApproved!==true||
          sourceType==='past'&&record.assessmentCompleted!==true))continue;
        if(sourceType==='notes'&&(senior(gradeOf(record))||!exampleReference(record)||form&&!/^Examples?\b/i.test(exampleReference(record))))continue;
        const images=media(record.images),solutionImages=media(record.solutionImages);
        if(!images.length&&!hasText(record.question))continue;
        const isSenior=senior(gradeOf(record));
        if(sourceType==='past'&&(!samePaperForm(record,form)||
          !['UT','Exam','Quiz'].includes(record.assessmentType)&&!(isSenior&&record.assessmentType==='Mock')||
          isSenior&&record.assessmentCompleted!==true||
          !/^20\d{2}[–-]\d{2}$/.test(record.academicYear)||!['MC','Conventional'].includes(record.questionType)||
          !hasText(record.source)||!images.length))continue;
        if(form){
          if(!images.length||images.length!==record.images.length)continue;
          // These labelled diagrams give names, without a question to answer.
          if(record.id==='notes-s1-5-2-naming-and-regularity')continue;
          if(record.id==='notes-s1-1-1-compare-four-eight')continue; // Two distinct questions under one heading.
          if(sourceType==='past'&&(record.sourceMarksUnknown||record.gradingUnit==='correct-item')&&
            !(record.sourceMarksUnknown===true&&record.gradingUnit==='correct-item'&&record.questionType==='MC'&&record.marks===1))continue;
          if(sourceType==='past'&&(!solutionImages.length||solutionImages.length!==record.solutionImages.length||
            !Number.isInteger(record.marks)||record.marks<1||!record.paperId||!record.questionNumber||
            record.assessmentCompleted===false||record.questionType==='MC'&&(
              typeof record.answer!=='string'||!/^[A-D]$/.test(record.answer)||
              record.acceptedAnswers!=null&&(!Array.isArray(record.acceptedAnswers)||record.acceptedAnswers.length!==1||
              record.acceptedAnswers[0]!==record.answer))))continue;
          if(sourceType==='notes'&&!hasText(record.solution)&&!solutionImages.length)continue;
        }
        ids.add(record.id);
        const tags=(Array.isArray(record.secondaryTopics)?record.secondaryTopics:[]).filter(tag=>
          tag&&hasSection(tag.section,Number(tag.section?.split('.')[0]),form)&&hasText(tag.topic));
        const item={...record,sourceType,images,solutionImages,tags};
        if(sourceType==='past'&&form){
          const rating=model?.rating(item);
          if(rating){
            item.difficulty=rating.level;
            item.difficultyEstimated=rating.estimated;
            item.difficultyBasis=rating.basis;
          }
        }
        items.push(item);
      }
    }
    return items;
  }
  function topicKey(section,topic,topicId){
    if(typeof topicId==='string'&&idPattern.test(topicId))return section+'|'+topicId.toLowerCase();
    return section+'|'+(Array.isArray(topic)?topic[1]:topic).normalize('NFKC').trim().toLowerCase();
  }
  const keyOf=({section,topic,topicId})=>topicKey(section,topic,topicId);
  const topics=item=>[{section:item.section,topic:item.topic,topicId:item.topicId},...item.tags];
  function chapterItems(items,chapter){
    return items.filter(item=>topics(item).some(tag=>hasSection(tag.section,chapter,gradeOf(item))));
  }
  const difficultyOf=item=>/^[1-5]$/.test(item.difficulty)?String(item.difficulty):
    ['foundation','application','challenge'].includes(item.difficulty)?item.difficulty:'unclassified';
  function filter(items,criteria,progress={}){
    return items.filter(item=>{
      const state=progress[item.id]||{};
      return topics(item).some(tag=>(!criteria.section||tag.section===criteria.section)&&
        (!criteria.topic||keyOf(tag)===criteria.topic))&&
        (!criteria.term||String(item.term)===criteria.term)&&(!criteria.year||item.academicYear===criteria.year)&&(!criteria.type||item.assessmentType===criteria.type)&&
        (!criteria.paperForm||(item.paperForm||gradeOf(item))===criteria.paperForm)&&
        (!criteria.format||item.questionType===criteria.format)&&(!criteria.bonus||item.bonus===true)&&
        (!criteria.difficulty||difficultyOf(item)===String(criteria.difficulty))&&
        (!criteria.status||({uncompleted:!state.done,completed:state.done,incorrect:state.incorrect,unmarked:state.submitted&&!Number.isInteger(state.score),saved:state.saved})[criteria.status]);
    });
  }
  function uniqueQuestions(items,preferredId){
    const representatives=new Map();
    for(const item of items){
      const key=item.canonicalQuestionId||item.id;
      if(!representatives.has(key)||item.id===preferredId)representatives.set(key,item);
    }
    return [...representatives.values()];
  }
  function position(items,id){
    return items.length?Math.max(0,items.findIndex(item=>item.id===id)):-1;
  }
  function questionReference(item){
    const value=String(item.questionNumber??'').trim();
    if(!value)return '';
    const base=/^q?\d/i.test(value)?'Q'+value.replace(/^q/i,''):value;
    const part=String(item.subquestion??'').trim();
    if(!part)return base;
    const suffix=part.startsWith('(')?part:'('+part+')';
    return base.endsWith(suffix)?base:base+suffix;
  }
  function questionMatches(items,query){
    const text=String(query).normalize('NFKC').trim().toLowerCase();
    return items.map((item,index)=>({item,index})).filter(({item,index})=>{
      if(!text)return true;
      if(/^\d+$/.test(text))return Number(text)===index+1;
      return [[item.paperSection,questionReference(item)].filter(Boolean).join(' '),item.academicYear,item.exampleNumber,...[item.title,item.topic,item.source].flat()]
        .some(value=>String(value??'').normalize('NFKC').toLowerCase().includes(text));
    });
  }
  function frequency(items,chapter){
    const groups=new Map();
    for(const item of chapterItems(items,chapter)){
      for(const tag of topics(item).filter(t=>hasSection(t.section,chapter,gradeOf(item)))){
        const key=keyOf(tag);
        if(!groups.has(key))groups.set(key,{key,...tag,notes:new Set(),occurrences:new Map()});
        const group=groups.get(key);
        if(item.sourceType==='notes'){group.notes.add(item.id);continue;}
        if(item.frequencyVerified!==true||typeof item.paperId!=='string'||!item.paperId||
           typeof item.questionNumber!=='string'||!item.questionNumber)continue;
        const occurrence=[item.paperId,item.paperSection||'',item.questionNumber].join('|');
        const isPrimary=key===keyOf(item);
        const rawMarks=item.sourceMarksUnknown||item.gradingUnit==='correct-item'?null:isPrimary?(item.primaryMarks??(item.tags.length?null:item.marks)):tag.marks;
        const marks=Number.isFinite(rawMarks)&&rawMarks>=0?rawMarks:null;
        if(!group.occurrences.has(occurrence))group.occurrences.set(occurrence,{item,marks});
      }
    }
    return [...groups.values()].map(({occurrences,notes,...group})=>{
      const rows=[...occurrences.values()],papers=[...new Map(rows.map(({item})=>[item.paperId,item])).values()];
      const years=[...new Set(papers.map(item=>item.academicYear))].sort().reverse();
      return {...group,notes:notes.size,total:rows.length,years,papers,latest:years[0]??null,
        ut:papers.filter(item=>item.assessmentType==='UT').length,exam:papers.filter(item=>item.assessmentType==='Exam').length,
        mc:rows.filter(({item})=>item.questionType==='MC').length,conventional:rows.filter(({item})=>item.questionType==='Conventional').length,
        marks:rows.reduce((sum,row)=>sum+(row.marks??0),0),marked:rows.filter(row=>row.marks!==null).length};
    }).sort((a,b)=>b.total-a.total||a.section.localeCompare(b.section)||a.key.localeCompare(b.key));
  }
  function mockItems(items,chapter,limit=5,random=Math.random){
    const pool=chapterItems(items,chapter).filter(item=>item.sourceType==='past'&&item.frequencyVerified===true&&
      item.studentReleaseApproved===true&&item.assessmentCompleted===true&&['school','public'].includes(item.publicationScope));
    for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    const first=[],rest=[],sections=new Set(),questions=new Set();
    for(const item of pool){
      const key=item.canonicalQuestionId||item.id;
      if(questions.has(key))continue;
      questions.add(key);
      (sections.has(item.section)?rest:first).push(item);
      sections.add(item.section);
    }
    return [...first,...rest].slice(0,limit);
  }
  function exactNumber(input){
    const text=String(input).normalize('NFKC').trim().replace(/−/g,'-').replace(/^([+-]?)\./,(_,sign)=>sign+'0.');
    const match=/^([+-]?)(\d{1,12})(?:\.(\d{1,12})|\s*\/\s*(\d{1,12}))?$/.exec(text);
    if(!match)return null;
    const [,sign,whole,part,divisor]=match;
    const numerator=BigInt(whole+(part||''))*(sign==='-'?-1n:1n);
    const denominator=part?10n**BigInt(part.length):BigInt(divisor||1);
    return denominator?[numerator,denominator]:null;
  }
  function grade(item,response){
    if(!String(response).trim())return null;
    const accepted=item.acceptedAnswers??(item.answer==null?[]:[item.answer]);
    if(!Array.isArray(accepted)||!accepted.length)return null;
    if(item.questionType==='MC')return accepted.some(answer=>String(answer).toUpperCase()===String(response).trim().toUpperCase());
    if(item.answerType!=='exact-number')return null;
    const attempt=exactNumber(response);
    return Boolean(attempt&&accepted.some(answer=>{
      const expected=exactNumber(answer);
      return expected&&attempt[0]*expected[1]===expected[0]*attempt[1];
    }));
  }
  function publicBase(form,rootURL){
    if(!Object.hasOwn(sectionCounts,form))throw Error('Unknown form');
    return new URL('school-review/'+form.toLowerCase()+'/',rootURL);
  }
  // A file: document cannot fetch a neighbouring JSON file. Each generated
  // classic script attaches the approved data to its own element, not window.
  function readLocalCopy(mediaBase){
    return new Promise((resolve,reject)=>{
      const script=document.createElement('script');
      script.src=new URL('bank.local.js',mediaBase).href;
      script.onload=()=>{script.remove();resolve(script.reviewBank);};
      script.onerror=()=>{script.remove();reject(Error('Unavailable local question bank'));};
      document.head.append(script);
    });
  }
  // The private preview endpoint only exists on the loopback review server.
  async function forForm(form,rootURL){
    const mediaBase=publicBase(form,rootURL);
    const hostname=location.hostname;
    if(location.protocol!=='file:'&&localHost(hostname)){
      const response=await fetch('/__school_review/bank?form='+form,{cache:'no-store'}).catch(()=>null);
      if(response?.ok){
        const data=await response.json().catch(()=>null);
        if(data?.form===form)return {items:load(data.notes,data.past,{teacher:true,hostname,form}),private:true};
      }
    }
    if(!publishedForms.includes(form))return {items:[],private:false,mediaBase};
    let data;
    if(location.protocol==='file:'&&mediaBase.protocol==='file:'){
      data=await readLocalCopy(mediaBase);
    }else{
      const response=await fetch(new URL('bank.json?v=20261217-source-form',mediaBase),{cache:'no-cache'});
      if(!response.ok)throw Error('Unavailable bank');
      data=await response.json();
    }
    if(data?.form!==form)throw Error('Wrong question bank');
    return {items:load(data.notes,data.past,{publicBank:true,form}),private:false,mediaBase,coverage:data.coverage};
  }
  const api={publishedForms,forForm,localHost,exampleReference,load,keyOf,topics,chapterItems,filter,difficultyOf,uniqueQuestions,position,questionReference,questionMatches,frequency,mockItems,grade};
  root.TopicalBank=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
