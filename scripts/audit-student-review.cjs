// Validate the private review from a student's point of view. Logs aggregate data only.
const assert = require('node:assert/strict');
const {readFileSync,existsSync} = require('node:fs');
const path = require('node:path');
const Bank = require('../assets/shared/topical-bank.js');
const {scheme} = require('../assets/shared/review-marking.js');
const port = Number(process.env.REVIEW_PORT || 4285);
const origin = 'http://127.0.0.1:' + port;
const base = path.join(__dirname,'..','.school-bank');
const count = (rows, key) => rows.filter(row => row.assessmentType === key).length;
async function run() {
  const olderPath=path.join(base,'grade-years/verified.json');
  const additions=existsSync(olderPath)?JSON.parse(readFileSync(olderPath,'utf8')):[];
  const ids = new Set(),images = new Set(),papers = new Set(),occurrences = new Set(),seniorIDs = new Set();
  const chapters=Array.from({length:6},()=>[]);
  const curriculum=require('node:vm').runInNewContext(readFileSync(require.resolve('../assets/curriculum.js'),'utf8')+';CURRICULUM',
    {URL,document:{currentScript:{src:'https://example.org/assets/curriculum.js'}}});
  for(const [index,group] of chapters.entries()){
    const form='S'+(index+1);
    curriculum[form.toLowerCase()].chapters.forEach((c,i)=>group.push(c.number??i+1));
    const r = await fetch(origin+'/__school_review/bank?form='+form);
    assert.equal(r.status,200);
    assert.equal(r.headers.get('cache-control'),'no-store');
    const payload = await r.text();
    assert.doesNotMatch(payload,/drive\.google\.com|sourceFileId|markingSchemeFileId|cropCoordinates/);
    const data = JSON.parse(payload);
    assert.equal(data.form,form);
    const all = Bank.load(data.notes,data.past,{form,hostname:'127.0.0.1',teacher:true});
    const notes = all.filter(row=>row.sourceType==='notes'), past = all.filter(row=>row.sourceType==='past');
    assert.equal(data.notes.length+data.past.length,all.length,'Preview payload includes rejected or duplicate rows');
    const pub=require('../school-review/'+form.toLowerCase()+'/bank.json');
    // A released question keeps its original ID in both manifests.
    const expected=new Set([...pub.past,...pub.notes,...additions.filter(q=>q.form===form)].map(x=>x.id));
    assert.equal(all.length,expected.size);
    assert.deepEqual(new Set(all.map(x=>x.id)),expected);
    if(index>=3){
      assert.equal(notes.length,0);
      assert.equal(Bank.load([],data.past,{form,publicBank:true}).length,0);
    }
    for(const row of all){
      assert(!ids.has(row.id),row.id);
      ids.add(row.id);
      assert(group.includes(row.chapter));
      assert(Bank.chapterItems(all,row.chapter).includes(row));
      assert(row.images.length>0);
      for(const file of row.images.concat(row.solutionImages)){
        const buf = readFileSync(path.join(base,file));
        assert(buf.length>60 && (buf.toString('ascii',1,4)==='PNG' || buf.readUInt16BE()===0xffd8 || buf.toString('ascii',8,12)==='WEBP'),file);
        images.add(file);
      }
      if(row.sourceType==='notes'){
        assert.match(Bank.exampleReference(row),/^Examples?\b/i);
        const {rows,max} = scheme(row);
        assert(rows.length && rows.reduce((sum,r)=>sum+r.marks,0)===max,row.id);
        assert(rows.every(r=>r.code && (Array.isArray(r.text)?r.text.every(Boolean):r.text)),row.id);
      }else{
        assert.equal(row.paperId.split('-')[0],form.toLowerCase(),row.id);
        assert.equal(row.id.split('-')[0],form.toLowerCase(),row.id);
        if(row.paperForm!==undefined)assert.equal(row.paperForm,form,row.id);
        assert(Number.isInteger(row.difficulty)&&row.difficulty>=1&&row.difficulty<=5,row.id);
        assert.equal(typeof row.difficultyEstimated,'boolean');
        if(index>=3){
          assert(row.assessmentCompleted&&row.paperForm===form);
          seniorIDs.add(row.id);
        }
        assert(row.solutionImages.length>0);
        papers.add(row.paperId);
        const ref = [row.paperId,row.paperSection||'',Bank.questionReference(row)].join('|');
        assert(!occurrences.has(ref),ref);
        occurrences.add(ref);
        if(row.questionType==='MC')assert.deepEqual(Array.from('ABCD').filter(x=>Bank.grade(row,x)),[row.answer],row.id);
      }
    }
    const perChapter = Object.fromEntries(group.map(ch=>[ch,[notes,past].map(rows=>Bank.uniqueQuestions(Bank.chapterItems(rows,ch)).length)]));
    if(index<3)assert(Object.values(perChapter).every(([a,b])=>a+b>0));
    const levels=[1,2,3,4,5].map(difficulty=>Bank.filter(past,{difficulty}).length);
    assert.equal(levels.reduce((a,b)=>a+b,0),past.length);
    console.log(form,JSON.stringify({notes:notes.length,past:past.length,uniquePast:Bank.uniqueQuestions(past).length,
      MC:past.filter(r=>r.questionType==='MC').length,UT:count(past,'UT'),Exam:count(past,'Exam'),Quiz:count(past,'Quiz'),
      Mock:count(past,'Mock'),levels,estimated:past.filter(q=>q.difficultyEstimated).length,
      countOnly:past.filter(q=>q.sourceMarksUnknown).length,
      chapters:perChapter,omitted:[data.notes.length-notes.length,data.past.length-past.length]}));
  }
  const expected=['written','mc'].flatMap(name=>JSON.parse(readFileSync(path.join(base,'review-ipad/senior',name+'.json'),'utf8')))
    .concat(additions.filter(q=>/^S[456]$/.test(q.form)))
    .filter(row=>row.release==='local-review'&&row.assessmentCompleted===true&&row.paperForm===row.form).map(row=>row.id);
  assert.equal(seniorIDs.size,expected.length);
  assert(expected.every(id=>seniorIDs.has(id)));
  for(const pathname of ['/.school-bank/notes.json','/%2eschool-bank/past.json','/__school_review/bank?form=S7','/__school_review/media/notes.json','/__school_review/media/review-ipad/senior/media/w-23u1s6-24-q1.png']){
    assert.equal((await fetch(origin+pathname)).status,404);
  }
  console.log(ids.size,'records,',images.size,'media files,',papers.size,'paper IDs');
}
run().catch(error=>{console.error(error);process.exitCode=1;});
