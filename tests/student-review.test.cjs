const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const Bank=require('../assets/shared/topical-bank');
const {scheme,awarded}=require('../assets/shared/review-marking');
const {sourceLine}=require('../assets/shared/chapter-review');
const local=form=>({teacher:true,hostname:'127.0.0.1',form});
const sample={form:'S2',chapter:10,section:'10.6',topic:'Topic',title:'Question',images:['media/q.png'],
  solutionImages:['media/a.png'],release:'local-review',source:'Quiz 2',assessmentType:'Quiz',
  academicYear:'2023–24',questionType:'MC',paperId:'s2-2023-24-ct7b',questionNumber:'4',marks:2,answer:'A'};
const row=(id,extra={})=>({...sample,id,...extra});
const script=fs.readFileSync(require.resolve('../assets/curriculum.js'),'utf8');
const curriculum=vm.runInNewContext(script+';CURRICULUM',{URL,document:{currentScript:{src:'https://example.org/assets/curriculum.js'}}});
test('All six years use the actual chapter and section boundaries in the lesson library',()=>{
  for(const form of ['S1','S2','S3','S4','S5','S6']){
    const chapters=curriculum[form.toLowerCase()].chapters;
    for(const [i,c] of chapters.entries()){
      const chapter=c.number??i+1;
      const items=Bank.load([],Array.from({length:9},(_,k)=>row('q'+k,{form,paperForm:form,
        paperId:form.toLowerCase()+'-2023-24-ct1',chapter,assessmentCompleted:true,section:chapter+'.'+(k+1)})),local(form));
      assert.equal(Bank.chapterItems(items,chapter).length,c[2].length);
      assert.equal(Bank.chapterItems(items,chapter+1).length,0);
    }
  }
  assert.equal(Bank.load([],[row('q')],local('S3')).length,0);
});
test('Only verified Example headings, one per printed question, prefer the renewed crop',()=>{
  const note=(id,label,extra={})=>row(id,{exampleHeadingVerified:true,exampleNumber:label,solution:'Answer',...extra});
  const data=Bank.load([note('q','Example 1'),note('q','Example 1',{rubric:[{marks:1,text:'step'}],images:['new.png']}),
    note('q2','Examples 2'),note('q3','Example'),note('q4','E.g. 1'),note('q5','Classwork'),
    note('q6','Example 3',{exampleHeadingVerified:false}),note('q7','Example 4',{solution:'',solutionImages:[]})],[],local('S2'));
  assert.deepEqual(data.map(q=>q.id),['q','q2','q3']);
  assert.equal(data[0].images[0],'new.png');
});
test('Quiz, exam and UT require one matched key, complete images and positive marks',()=>{
  const data=Bank.load([],[
    row('quiz'),row('exam',{assessmentType:'Exam',term:2}),row('ut',{assessmentType:'UT',term:1}),
    row('unpaired',{solutionImages:[]}),row('partial',{images:['media/q.png','../q.png']}),
    row('missing',{answer:''}),row('mismatch',{acceptedAnswers:['B']}),row('invalid',{marks:0}),
    row('pending',{assessmentCompleted:false}),row('norights',{release:'candidate'})
  ],local('S2'));
  assert.deepEqual(data.map(r=>r.id),['quiz','exam','ut']);
  assert.equal(Bank.filter(data,{type:'UT',term:'1'})[0].id,'ut');
  assert.equal(Bank.filter(data,{term:'2'})[0].id,'exam');
  assert.equal(sourceLine(data[0],'bi'),'2023–24 · Quiz 7B · Q4 · 2 marks');
  assert.equal(Bank.filter(data,{status:'unmarked'},{quiz:{submitted:true},ut:{submitted:true,score:0}})[0].id,'quiz');
  assert.equal(Bank.filter(data,{status:'unmarked'},{quiz:{submitted:true,score:0}}).length,0);
});
test('Self-marking counts each step once and distinguishes blank, zero and invalid totals',()=>{
  const rubric=[{code:'M1',text:'method',marks:1},{code:'A2',text:'accuracy',marks:2}];
  const s=scheme(row('q',{marks:3,rubric}));
  assert.equal(awarded(s,{ticks:[1,1]}),2);
  assert.equal(awarded(s,{ticks:[0,1],manual:'0'}),0);
  assert.equal(awarded(s,{ticks:[0,1]}),3);
  for(const manual of ['','4','-1','1.5','x'])assert.equal(awarded(s,{manual}),null);
  for(const r of [rubric,{},[null]])assert.equal(scheme(row('bad',{marks:7,rubric:r})).rows.length,0);
});
test('Public banks retain one question and its matching solution per approved record',()=>{
  const ids=new Set(),references=new Set();
  const expected=[['S1',162,864],['S2',43,710],['S3',12,627],['S4',0,637],['S5',0,459],['S6',0,438]];
  assert.deepEqual(Bank.publishedForms,expected.map(([form])=>form));
  for(const [form,n,p] of expected){
    const root='../school-review/'+form.toLowerCase()+'/';
    const data=require(root+'bank.json');
    assert.equal(data.form,form);
    assert.deepEqual([data.notes.length,data.past.length],[n,p]);
    assert.deepEqual([...new Set(data.past.map(q=>q.academicYear))].sort(),
      ['2021–22','2022–23','2023–24','2024–25','2025–26'],form);
    assert.doesNotMatch(JSON.stringify(data),/drive\.google\.com|sourceFileId|markingSchemeFileId|cropCoordinates|local-review|review-ipad|\.school-bank|releaseStatus|VerificationStatus/);
    const rows=Bank.load(data.notes,data.past,{form,publicBank:true});
    assert.equal(rows.length,n+p);
    const chapters=Array.from(curriculum[form.toLowerCase()].chapters,(c,i)=>c.number??i+1);
    // No completed source item in this batch maps to S5 chapter 20.
    assert.deepEqual(new Set(rows.filter(q=>q.sourceType==='past').map(q=>q.chapter)),
      new Set(chapters.filter(ch=>form!=='S5'||ch!==20)),form);
    const files=new Set();
    for(const q of rows){
      assert(!ids.has(q.id),q.id);ids.add(q.id);
      for(const path of [...q.images,...q.solutionImages]){
        assert.match(path,/^media\//);
        files.add(path.slice(6));
        assert(fs.statSync(require.resolve(root+path)).size>60);
      }
      if(q.sourceType==='notes'){
        assert.match(Bank.exampleReference(q),/^Examples?\b/);
        const rubric=scheme(q);
        assert(rubric.rows.length&&rubric.rows.reduce((n,r)=>n+r.marks,0)===q.marks,q.id);
      }else{
        assert.equal(q.paperId.split('-')[0],form.toLowerCase());
        assert.equal(q.id.split('-')[0],form.toLowerCase());
        if(q.paperForm!==undefined)assert.equal(q.paperForm,form);
        assert(q.solutionImages.length,q.id);
        const ref=[q.paperId,q.paperSection||'',Bank.questionReference(q)].join('|');
        assert(!references.has(ref),ref);references.add(ref);
        if(q.questionType==='MC')assert.deepEqual([...'ABCD'].filter(x=>Bank.grade(q,x)),[q.answer]);
      }
    }
    if(/^S[456]$/.test(form)){
      const folder=require('node:path').dirname(require.resolve(root+'bank.json'));
      assert.deepEqual(new Set(fs.readdirSync(folder+'/media')),files,form+' has unreferenced crops');
      assert(rows.every(q=>q.paperForm===form&&q.assessmentCompleted&&q.difficultyEstimated));
    }
    const other=form==='S1'?'S2':'S1';
    assert.equal(Bank.load(data.notes,data.past,{form:other,publicBank:true}).length,0);
  }
  assert.equal(Bank.load([],[row('unreleased')],{form:'S2',publicBank:true}).length,0);
});

test('Senior review admits only completed, same-form past questions',()=>{
  const q=(id,extra)=>row(id,{form:'S4',paperForm:'S4',chapter:1,section:'1.8',assessmentCompleted:true,
    assessmentType:'Mock',paperSection:'A',paperId:'s4-2023-24-mock',frequencyVerified:true,...extra});
  const rows=Bank.load([q('note',{exampleHeadingVerified:true,exampleNumber:'Example 1'})],[
    q('mc',{sourceMarksUnknown:true,gradingUnit:'correct-item',marks:1,mcCount:45}),
    q('written',{questionType:'Conventional',paperSection:'B',marks:6}),
    q('pending',{assessmentCompleted:false}),q('original',{assessmentType:'Original'}),
    q('unmarked',{solutionImages:[]}),q('badform',{paperForm:'S2'}),
    q('unallocated',{sourceMarksUnknown:true}),q('missing',{assessmentCompleted:undefined}),
    q('mismatch',{sourceMarksUnknown:true,gradingUnit:'correct-item',marks:1,questionType:'Conventional'})
  ],local('S4'));
  assert.deepEqual(rows.map(x=>x.id),['mc','written']);
  assert.deepEqual(Bank.filter(rows,{paperForm:'S6'}),[]);
  assert.deepEqual(Bank.filter(rows,{paperForm:'S4',difficulty:'1'}).map(q=>q.id),['mc']);
  assert.deepEqual(Bank.questionMatches(rows,'B Q4').map(r=>r.item.id),['written']);
  const group=Bank.frequency(rows,1)[0];
  assert.equal(group.exam,0,'A school mock has its own count');
  assert.deepEqual([group.total,group.marked,group.marks],[2,1,6]);
  assert(rows.every(q=>q.difficultyEstimated&&q.difficulty>=1&&q.difficulty<=5));
  assert.deepEqual(Bank.load([],rows,{publicBank:true,form:'S4'}),[]);
});

test('Source grade takes precedence over topic, saved work and duplicate IDs for every form',()=>{
  const {scriptFor}=require('../scripts/build-file-review-banks.cjs');
  for(const form of Bank.publishedForms){
    const [correct]=require('../school-review/'+form.toLowerCase()+'/bank.json').past;
    const other=form==='S6'?'S1':'S6';
    const wrong=[
      {...correct,form:undefined},
      {...correct,paperId:[correct.paperId]},
      {...correct,id:'2025-26-'+other.toLowerCase()+'-q1'},
      {...correct,paperForm:other},
      {...correct,paperId:other.toLowerCase()+'-2025-26-t1-exam',paperForm:other},
      {...correct,paperForm:form,paperId:other.toLowerCase()+'-2025-26-t2-ut'},
      {...correct,id:other.toLowerCase()+'-2025-26-q1'},
      {...correct,paperId:'unknown',paperForm:undefined},
      {...correct,paperForm:''}
    ];
    if(/^S[456]$/.test(form))wrong.push({...correct,paperForm:undefined});
    for(const q of wrong){
      assert.throws(()=>scriptFor({form,notes:[],past:[q]},form),/unapproved/);
      const rejected=Bank.load([], [{...q,release:'local-review'}],local(form));
      assert.equal(rejected.length,0);
    }
    const choices=Bank.load([], [...wrong,correct],{publicBank:true,form});
    assert.deepEqual(choices.map(q=>[q.id,q.paperId,q.paperForm]),[[correct.id,correct.paperId,correct.paperForm]]);
  }
});

test('S4 chapter 2 excludes the reported S5 exam and S6 mock from every view',()=>{
  const own=require('../school-review/s4/bank.json').past;
  const foreign=['s5-2025-26-t2-exam-p2-q25','s6-2025-26-t1-mock-p2-q26'].map(id=>({
    ...own[0],id,paperId:id.slice(0,-4),paperForm:id.slice(0,2).toUpperCase(),chapter:2,section:'2.4',
    secondaryTopics:[{section:'2.1',topic:'Lines'}]
  }));
  const progress=Object.fromEntries(foreign.map(q=>[q.id,{saved:true,incorrect:true,submitted:true}]));
  const rows=Bank.load([],foreign.concat(own),{form:'S4',publicBank:true});
  const list=Bank.uniqueQuestions(Bank.chapterItems(rows,2));
  assert.equal(list.length,60);
  assert.equal(Bank.filter(list,{section:'2.4'}).length,23);
  for(const status of ['saved','incorrect','unmarked'])assert.equal(Bank.filter(list,{status},progress).length,0);
  assert.equal(Bank.position(list,foreign[0].id),0);
  assert(Bank.frequency(rows,2).every(group=>group.papers.every(q=>q.paperForm==='S4')));
});

test('Direct file scripts match exactly the authorised JSON for each grade',()=>{
  const {scriptFor}=require('../scripts/build-file-review-banks.cjs');
  for(const form of Bank.publishedForms){
    const root='../school-review/'+form.toLowerCase()+'/';
    const data=require(root+'bank.json');
    const code=fs.readFileSync(require.resolve(root+'bank.local.js'),'utf8');
    assert.equal(code,scriptFor(data,form),form);
    const currentScript={};
    vm.runInNewContext(code,{document:{currentScript}});
    assert.deepEqual(JSON.parse(JSON.stringify(currentScript.reviewBank)),data);
  }
  assert.throws(()=>scriptFor({form:'S2',notes:[],past:[row('private')]},'S2'),/unapproved/);
});
