const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {rate, labels} = require('../assets/shared/review-difficulty');
const bank = require('../assets/shared/topical-bank');

const mc = Object.freeze({questionType:'MC', marks:2, assessmentType:'Exam'});
const written = Object.freeze({questionType:'Conventional', marks:3, assessmentType:'Exam'});

test('Historical percentages use five 20-point bands, including both endpoints', () => {
  for (const [historicalCorrectRate, expected] of [
    [0,5],[19.99,5],[20,4],[39,4],[40,3],[59,3],[60,2],[79,2],[80,1],[100,1]
  ]) assert.equal(rate({...mc, historicalCorrectRate}), expected);
  for (const historicalCorrectRate of [null, -1, 101, NaN, '80'])
    assert.equal(rate({...mc, difficulty:4, historicalCorrectRate}), 4);
  assert.deepEqual(Object.values(labels).map(([zh])=>zh), ['基礎','初階','中階','進階','挑戰']);
});

test('MC estimates use printed block boundaries, independent of retained items', () => {
  const withCount = (questionNumber, mcCount) => rate({...mc, questionNumber, mcCount});
  for (const [q, expected] of [[1,1],[8,1],[9,2],[18,2],[19,3],[30,3],[31,4],[40,4],[41,5],[45,5]])
    assert.equal(withCount('Q'+q, 45), expected);
  for (const length of [16,20,25,30,45]) {
    const ratings = Array.from({length}, (_,i) => withCount(i+1, length));
    assert.deepEqual([...new Set(ratings)], [1,2,3,4,5]);
    assert.deepEqual(ratings, [...ratings].sort());
  }
  assert.equal(withCount('45', undefined), 2);
  assert.equal(withCount('45', 16), 2);
});

test('Mixed UT or Quiz sections do not mean DSE Paper 1 sections', () => {
  for (const [paperSection, expected] of [['A(1)',2],['A (2)',3],['B',4]])
    assert.equal(rate({...written, paperSection}), expected);
  for (const assessmentType of ['UT','Quiz'])
    assert.equal(rate({...written, assessmentType, paperSection:'B'}), 2);
  assert.equal(rate({...written, marks:8, topic:['證明','Proof']}), 5);
  assert.equal(rate({...written, marks:5}), 3);
  assert.equal(rate({...written, marks:0}), null);
});

test('Question-specific estimates take priority over generic marks and historic three-tier labels', () => {
  const repeated = {...written, id:'s1-2024-25-t2-exam-q34', difficulty:'challenge', marks:9};
  assert.equal(rate(repeated), 2);
  assert.equal(rate({...repeated, difficulty:4}), 4);
  assert.equal(rate({...written, id:'s1-2023-24-t2-ut-q33a'}), 3);
  assert.equal(rate({...mc, id:'s1-2025-26-t2-exam-q20'}), 3);
  assert.equal(rate({...mc, id:'s2-2025-26-t2-exam-q20'}), 3);
  assert.equal(rate({...written, id:'s3-2025-26-t1-ut-p1-q33'}), 5);
  for (const [difficulty, expected] of [['foundation',1],['application',3],['challenge',5]])
    assert.equal(rate({...written,difficulty}), expected);
  assert.equal(rate({...repeated,sourceType:'notes'}), null);
  assert.equal(rate({...repeated,exampleHeadingVerified:true}), null);
  assert.equal(rate(null), null);
});

test('All released junior past questions are assigned the same level online, offline and when filtered', () => {
  const context = {};
  vm.runInNewContext(fs.readFileSync(require.resolve('../assets/shared/review-difficulty'),'utf8'),context);
  for (const form of ['S1','S2','S3']) {
    const {notes,past} = require('../school-review/'+form.toLowerCase()+'/bank.json');
    const items = bank.load(notes, past, {form,publicBank:true});
    const rows = items.filter(item => item.sourceType==='past');
    assert.equal(rows.length,past.length);
    const levels = new Map();
    for (const raw of past) {
      const item = Object.freeze({...raw});
      const n = rate(item);
      assert(Number.isInteger(n) && n>=1 && n<=5, raw.id);
      assert.equal(context.ReviewDifficulty.rate(item), n, raw.id);
      levels.set(raw.id,n);
    }
    for (let level=1;level<=5;level++) {
      const ids = rows.filter(q => levels.get(q.id)===level).map(q=>q.id);
      assert(ids.length>0, form+' '+level);
      assert.deepEqual(bank.filter(items,{difficulty:String(level)}).map(q=>q.id),ids);
    }
  }
});

test('The disclosure describes the actual rating basis and never invents accuracy data',()=>{
  const {rating}=require('../assets/shared/review-difficulty');
  assert.deepEqual(rating({...mc,historicalCorrectRate:80,difficultyEstimated:true}),{level:1,basis:'rate',estimated:false});
  assert.deepEqual(rating({...mc,questionNumber:45,mcCount:45,historicalCorrectRate:-5}),{level:5,basis:'position',estimated:true});
  assert.deepEqual(rating({...mc,questionNumber:45,mcCount:45,difficulty:4,difficultyEstimated:true}),{level:4,basis:'assigned',estimated:true});
  assert.equal(rating({...written,assessmentType:'UT',paperSection:'B'}).basis,'marks');
  assert.equal(rating({...written,paperSection:'A(2)'}).basis,'section');
  assert.equal(rating({...mc,id:'s1-2025-26-t2-exam-q20'}).basis,'task');
  assert.equal(rating({...written,sourceType:'notes'}),null);
});
