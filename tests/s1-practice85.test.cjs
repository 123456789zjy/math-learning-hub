'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {levels,build}=require('../labs/s1/chapter-08/8.5-stem-and-leaf/practice');
const ui={t:(zh,en)=>en, text:v=>v[1], math:value=>value};
const rng=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);

// Derive the key, stem, leaf, side and threshold strictly from the rendered table and prompt.
function read(html,prompt) {
  const [a,b]=[[],[]];
  let underlined,previous;
  const paired=html.includes('A leaves');
  for(const row of html.matchAll(/<tr>(.*?)<\/tr>/g)){
    const [before,number,after]=row[1].split(/<th scope="row">(\d+)<\/th>/);
    if(number===undefined)continue;
    if(previous!==undefined)assert.equal(+number,previous+1);
    previous=+number;
    for(const [part,group] of [[before,a],[after,paired?b:a]]){
      const digits=[];
      for(const button of part.matchAll(/<button([^>]*)>(\d)<\/button>/g)){
        const value=Number(number+button[2]);
        if(button[1].includes('underlined')){
          assert.equal(underlined,undefined);
          underlined=value;
        }
        digits.push(+button[2]);
        assert.ok(value>0);
        group.push(value);
      }
      assert.deepEqual(digits,digits.slice().sort((x,y)=>part===before?y-x:x-y));
    }
  }
  assert.ok(a.length);
  const [_,stem,leaf,example]=html.match(/(\d+) \| (\d) = (\d+)/);
  assert.equal(Number(stem+leaf),+example);
  if(prompt.includes('underlined')){
    assert.ok(underlined>0);
    assert.notEqual(underlined,+example);
    return underlined;
  }
  if(paired){
    assert.ok(b.length);
    return Math.abs(Math.max(...a)-Math.max(...b));
  }
  if(prompt.startsWith('How many'))return a.length;
  if(prompt.startsWith('Find'))return Math.max(...a)-Math.min(...a);
  const target=Number(prompt.match(/\d+/)[0]);
  const equal=a.filter(n=>n===target).length;
  if(prompt.startsWith('How often')){
    assert.ok(a.some(n=>n!==target && n%10===target%10));
    return equal;
  }
  assert.ok(equal>=2);
  assert.match(prompt,/percentage.*(above|below)/);
  const matches=a.filter(n=>prompt.includes('above')?n>target:n<target);
  assert.ok(matches.length && matches.length<a.length-equal);
  return matches.length*100/a.length;
}

for(const kind of levels.flat()){
  test('8.5 '+kind+' — 1,000 visible diagrams, numeric equivalence and feedback',()=>{
    const forms=new Set(),answers=new Set(),totals=new Set();
    for(let seed=1;seed<=1000;seed++){
      const q=build(rng(Math.imul(19861,seed)),kind);
      const html=q.figure(ui);
      if(kind==='percent')totals.add((html.match(/data-leaf="/g)||[]).length);
      const expected=read(html,q.prompt[1]);
      forms.add(html);
      answers.add(expected);
      assert.doesNotMatch(html+q.solutionHtml(ui)+q.diagnose('0').join(''),/NaN|undefined|Infinity|data-lab-action/);
      assert.equal(q.answer,String(expected));
      if(kind==='repeat')assert.ok(q.solutionHtml(ui).includes(expected===1?'1 copy of':expected+' copies of'));
      assert.ok(q.grade(' '+expected+' ') && q.grade(2*expected+'/2'));
      assert.ok(q.grade(expected+'.00'));
      if(kind==='percent')assert.ok(q.grade(expected+'％'));
      for(const bad of ['', '  ','3/0','3e2', 'wrong',expected+1,expected+'%x',expected+'%%'])assert.equal(q.grade(bad),false);
    }
    assert.ok(forms.size>=950);
    assert.ok(answers.size>1);
    if(kind==='percent'){
      assert.deepEqual(totals,new Set([5,10,20]));
      assert.ok(answers.size>=9);
    }
    if(kind==='compare')assert.ok(answers.has(0));
    if(kind==='repeat')assert.deepEqual(answers,new Set([1,2,3,4]));
  });
}
