const assert=require('node:assert/strict');
const {test}=require('node:test');
const Bank=require('../assets/shared/topical-bank');
const Mock=require('../assets/shared/review-mock');
for(const script of ['shared/lab-shell','shared/math-renderer','shared/number-engine','shared/s1-foundations-questions',
  'algebra','polynomial-operations','polynomial-validator','chapter-six-questions','polygon-geometry','prism-model',
  'geometry-renderer','chapter-five','chapter-assessment'])require('../assets/'+script);
global.window=global;
require('../assets/chapter-assessment-ui');

const past=(id,extra={})=>({
  id,chapter:5,section:'5.3',topic:['三角柱體積','Volume of a triangular prism'],topicId:'volume',
  title:['試題','Question'],images:['media/q.png'],solutionImages:['media/a.png'],
  source:'Verified paper',academicYear:'2024–25',assessmentType:'UT',questionType:'Conventional',
  paperId:'2024-25-s1-t1-ut',questionNumber:'Q1',marks:4,release:'local-review',frequencyVerified:true,...extra
});
const local={teacher:true,hostname:'127.0.0.1'};
test('Private admission checks the origin, release, structure and image path',()=>{
  assert.deepEqual(Bank.load([],[past('one')],{teacher:true,hostname:'example.com'}),[]);
  assert.deepEqual(Bank.load([],[past('one')],{teacher:false,hostname:'localhost'}),[]);
  assert.deepEqual(Bank.load([],[
    past('pending',{release:'candidate'}),past('bad-year',{academicYear:null}),past('bad-section',{section:'6.1'}),
    past('unsafe',{images:['https://example.org/file.png','../private.png']}),past('good'),past('good')
  ],local).map(item=>item.id),['good']);
});
test('Topic joins, de-duplication, covers, progress and mark attribution',()=>{
  const signedArea={section:'5.4',topic:['面積','Surface area'],topicId:'surface',marks:2};
  const rows=Bank.load([{...past('note'),topic:['三角柱體積','Triangular prism volume']}],[
    past('one',{primaryMarks:2,secondaryTopics:[signedArea]}),
    past('other-format',{secondaryTopics:[signedArea]}),
    past('second-paper',{paperId:'2025-26-s1-t1-exam',assessmentType:'Exam',academicYear:'2025–26',questionType:'MC',marks:1}),
    past('pending-check',{questionNumber:'Q2',frequencyVerified:false}),
    past('outside',{section:'6.1',chapter:6,topicId:'coefficient',paperId:'other',questionNumber:'Q2'})
  ],local);
  const groups=Bank.frequency(rows,5);
  assert.deepEqual(groups.map(g=>[g.key,g.total,g.ut,g.exam,g.marks,g.notes]),[
    ['5.3|volume',2,1,1,3,1],['5.4|surface',1,1,0,2,0]
  ]);
  assert.deepEqual(groups[0].years,['2025–26','2024–25']);
  assert.deepEqual(Bank.filter(rows,{section:'5.4',topic:'5.4|surface',year:'2024–25',type:'UT',status:'saved'},
    {one:{saved:true}}).map(row=>row.id),['one']);
  assert.deepEqual(Bank.filter(rows,{format:'MC',status:'incorrect'},{'second-paper':{incorrect:true}}).map(row=>row.id),['second-paper']);
});
test('MC, exact rational values and written self-marking',()=>{
  const q=past('mc',{questionType:'MC',answer:'B'});
  assert.equal(Bank.grade(q,' b '),true);
  assert.equal(Bank.grade(q,'D'),false);
  assert.equal(Bank.grade(q,''),null);
  const exact=past('finite',{answerType:'exact-number',acceptedAnswers:['−0.75']});
  for(const value of ['−3/4','-6/8','-0.750','-.75','－０．７５'])assert.equal(Bank.grade(exact,value),true);
  for(const value of ['3/4','-3/0','-.75x','-3/4 cm','-75/1000'])assert.equal(Bank.grade(exact,value),false);
  assert.equal(Bank.grade(past('written',{answer:'12'}),'13'),null);
});
test('Historical mock requires completed assessment and release approval, and samples canonical questions once',()=>{
  const school={studentReleaseApproved:true,assessmentCompleted:true,publicationScope:'school'};
  const items=Bank.load([],[
    past('a',{...school,canonicalQuestionId:'same'}),
    past('d',{...school,canonicalQuestionId:'same'}),
    past('c',{...school,section:'5.4'}),
    past('b',{...school,assessmentCompleted:false}),
    past('e',{...school,studentReleaseApproved:false}),
    past('f',{...school,publicationScope:'none'})
  ],local);
  const drawn=Bank.mockItems(items,5,6,()=>0.5);
  assert.deepEqual(drawn.map(item=>item.section).sort(),['5.3','5.4']);
  assert(drawn.every(item=>['a','c','d'].includes(item.id)));
});
test('Seeded complete original mocks: all six chapters across 100 sets and three languages',()=>{
  const counts=[4,3,3,2,4,3];
  let seed=24570,total=0;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(let i=0;i<100;i++)for(const [j,count] of counts.entries()){
    const chapter=j+1,items=Mock.original(chapter,count,random);
    const sections=new Set();
    for(const item of items){
      const {q,source}=item;
      sections.add(source==='geometry'?q.section:source==='algebra'?q.section:Number(q.section.at(-1)));
      for(const lang of ['zh','en','bi']){
        const desc=Mock.describe(item,lang);
        assert(desc.prompt&&typeof desc.figure==='string'&&desc.steps);
      }
      let correct, wrong;
      if(source==='geometry'){correct=String(q.expectedAnswer);wrong='not the answer';}
      else if(source==='algebra'){
        correct=q.mode==='expression'?PolynomialOperations.show(q.answer).replace(/<[^>]*>/g,(tag)=>tag==='<sup>'?'^':''):String(q.answer);
        wrong='not the answer';
      }else if(q.kind==='digits'){correct=q.answer.join(',')||'none';wrong='99';}
      else if(q.kind==='equation'){
        const [rate,fee,total]=q.markup[1].match(/\d+/g);
        correct=`${rate}x + ${fee} = ${total}`;
        wrong='x='+q.answer.join('/');
      }
      else if(q.kind==='number'){correct=q.answer.join('/');wrong='not the answer';}
      else {correct=q.answer;wrong='not the answer';}
      assert(Mock.grade(item,correct),source+' '+String(correct));assert(!Mock.grade(item,wrong));
      total++;
    }
    assert.equal(sections.size,count,'Chapter '+chapter);
  }
  assert.equal(total,2800);
});

test('Compact review keeps the selected record through filtering and alternate source deduplication',()=>{
  const original=past('main',{canonicalQuestionId:'shared',difficulty:'foundation'});
  const alternate=past('alternate',{canonicalQuestionId:'shared',difficulty:'application',assessmentType:'Exam'});
  const third=past('third',{difficulty:'unverified'});
  const rows=Bank.load([],[original,alternate,third],local);
  assert.deepEqual(Bank.uniqueQuestions(rows,'alternate').map(item=>item.id),['alternate','third']);
  const narrow=Bank.filter(rows,{type:'Exam'});
  assert.equal(narrow[Bank.position(narrow,'alternate')].id,'alternate');
  assert.equal(narrow[Bank.position(narrow,'third')].id,'alternate');
  assert.equal(Bank.position([],null),-1);
  assert.deepEqual(Bank.filter(rows,{difficulty:'unclassified'}).map(item=>item.id),['third']);
  assert.deepEqual(Bank.filter(rows,{difficulty:'foundation'}).map(item=>item.id),['main']);
});
test('Jump search supports visible result positions, original labels and bilingual title text',()=>{
  const rows=Bank.load([],[
    past('one',{questionNumber:'Q6',title:['線段','Segment']}),
    past('two',{questionNumber:'Q17',title:['梯形','Trapezium']}),
    past('three',{questionNumber:'Q10',title:['算式','Expression']})
  ],local);
  for(const input of ['２','q17','trap','梯形']){
    assert.deepEqual(Bank.questionMatches(rows,input).map(result=>[result.index,result.item.id]),[[1,'two']]);
  }
  assert.deepEqual(Bank.questionMatches(rows,'0'),[]);
  assert.deepEqual(Bank.questionMatches(rows,'missing'),[]);
});

test('Review source labels keep identifiers single and omit invented example or paper numbers',()=>{
  const {sourceLine}=require('../assets/shared/chapter-review');
  assert.equal(sourceLine(past('show',{term:1,questionNumber:'6',marks:2}),'bi'),'2024–25 · UT1 · Q6 · 2 marks');
  assert.equal(sourceLine(past('part',{academicYear:'2025–26',assessmentType:'Exam',term:1,paperNumber:1,
    questionNumber:'33',subquestion:'(a)',marks:3}),'en'),'2025–26 · Exam1 · Q33(a) · 3 marks');
  assert.equal(Bank.questionReference({questionNumber:'Q33(a)',subquestion:'a'}),'Q33(a)');
  assert.equal(Bank.questionReference({questionNumber:'11',subquestion:'1'}),'Q11(1)');
  assert.equal(sourceLine({sourceType:'notes',section:'3.2',exampleNumber:'E.g. 4'},'bi'),'Notes · 3.2 · Example 4');
  assert.equal(sourceLine({sourceType:'notes',section:'3.2',exampleNumber:'Power activity'},'bi'),'Notes · 3.2');
  assert.equal(Bank.questionMatches([past('part',{questionNumber:'33',subquestion:'a'})],'q33(a)').length,1);
});

test('Public publication requires explicit approval and completed past assessments',()=>{
  const release={release:'public-approved',publicationScope:'public',studentReleaseApproved:true};
  const paper={...release,assessmentCompleted:true};
  const notes=[{...past('note'),...release}];
  const pastRows=[past('allowed',paper),past('pending',release),past('private'),past('school',{...paper,publicationScope:'school'})];
  assert.deepEqual(Bank.load(notes,pastRows,{publicBank:true}).map(q=>q.id),['note','allowed']);
  assert.deepEqual(Bank.load(notes,pastRows,local).map(q=>q.id),['private']);
  const approved=Bank.load([],pastRows,{publicBank:true});
  assert.deepEqual(Bank.mockItems(approved,5).map(q=>q.id),['allowed']);
});
