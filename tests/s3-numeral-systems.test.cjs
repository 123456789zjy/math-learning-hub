const {test}=require('node:test'), assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');
require('../assets/s1-planar-geometry.js');
const {sections,value,cards,witness,reconstruct}=require('../assets/s3-numeral-systems.js');
const places=sections[4].modules[0], [division,reverse]=sections[5].modules;

test('digits occupy fixed positions; moving, swapping and reinterpreting retain the radix point',()=>{
  let s=places.initial();
  assert.deepEqual(value(s.digits,s.base,2),{n:21,d:4});
  s=places.act(s,'drop','digit-4|column-3');
  assert.deepEqual(s.digits,[1,0,1,1,0]);
  assert.deepEqual(value(s.digits,s.base,2),{n:11,d:2});
  s=places.act(s,'digit',2);
  assert.equal(s.note,'illegal');
  assert.deepEqual(s.digits,[1,0,1,1,0]);
  const original=places.act(places.initial(),'base',10);
  assert.deepEqual(value(original.digits,10,2),{n:10101,d:100});
  const example=places.act(original,'example');
  assert.deepEqual(value(example.digits,10,2),{n:9251,d:25});
  const blocked=places.act(example,'base',2);
  assert.deepEqual(blocked.digits,example.digits);
  assert.equal(blocked.base,10);
  const swapped=places.act(example,'shift',-1);
  assert.equal(swapped.note,'swapped');
  assert.deepEqual(swapped.digits,[7,3,0,0,4]);
  assert.deepEqual(places.act(swapped,'shift',-1).digits,swapped.digits);
  assert.deepEqual(places.act(original,'drop','digit-4|column-0').digits,original.digits);
  let contact=places.act(places.initial(),'select',4);
  contact=places.act(contact,'pick');
  contact=places.act(contact,'select',3);
  assert.deepEqual(contact.digits,[1,0,1,1,0]);
});

function enter(s,q,r) {
  s=division.act(s,'q',q);
  s=division.act(s,'r',r);
  return division.act(s,'row');
}
function allRows(n) {
  let s=division.act(division.initial(),'number',n);
  for(let current=n;current>=2;current=Math.floor(current/2))s=enter(s,Math.floor(current/2),current%2);
  return s;
}
test('all 128 integer trials reconstruct by independent binary place sums, including 0 and 1',()=>{
  for(let n=0;n<=127;n++){
    let s=allRows(n);
    const cs=cards(s);
    assert.equal(cs.length,s.slots.length);
    assert.equal(new Set(cs.map(c=>c.id)).size,cs.length);
    assert.equal(cs.reduce((sum,c)=>sum+c.bit*2**c.power,0),n);
    if(n<=1){assert.equal(s.rows.length,0);assert.equal(cs[0].id,'end');}
    for(const c of cs){
      const index=s.slots.length-1-c.power;
      s=division.act(s,'drop',c.id+'|slot-'+index);
    }
    assert.equal(reconstruct(s),n);
    assert.equal(s.slots.map(id=>cs.find(c=>c.id===id).bit).join(''),n.toString(2));
  }
});
test('wrong legal remainder differs from an out-of-range remainder; ordering and upstream revision are reversible',()=>{
  const first=enter(division.initial(),13,0);
  const equalButInvalid=enter(first,5,3),unequal=enter(first,6,0);
  assert.equal(equalButInvalid.note,'remainder');
  assert.equal(witness(equalButInvalid).sum,13);
  assert.equal(unequal.note,'equality');
  assert.equal(witness(unequal).sum,12);
  assert.deepEqual(unequal.rows,first.rows);
  assert.equal(enter(first,'',0).note,'trial');
  let s=allRows(26);
  for(const [i,c] of cards(s).entries()){s=division.act(s,'card',c.id);s=division.act(s,'slot',i);}
  assert.equal(reconstruct(s),11);
  const order=s.slots.slice();
  s=division.act(s,'drop','end|slot-0');
  assert.equal(s.slots[0],'end');
  assert.equal(s.slots[4],order[0]);
  const edited=division.act(s,'rework',1);
  assert.deepEqual(edited.rows,first.rows);
  assert.deepEqual(cards(edited).map(c=>c.id),['r0']);
  assert.equal(edited.slots.filter(Boolean).length,1);
  assert.equal(edited.q,'6');
  for(const invalid of [-1,.5,'',128,'4e1']) {
    const kept=division.act(s,'number',invalid);
    assert.equal(kept.n,26);assert.deepEqual(kept.rows,s.rows);assert.deepEqual(kept.slots,s.slots);
  }
  for(const order of [[16,8,2],[2,16,8]]) {
    let state=reverse.initial();
    for(const w of order)state=reverse.act(state,'weight',w);
    assert.equal(state.selected.reduce((a,b)=>a+b),26);
    assert.equal(reverse.act(state,'bits','1201').bits,state.bits);
  }
});

function seed(seed){return ()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;}
const figure=q=>q.figure({math:x=>x});
test('1,000 per place-value family solve from displayed numerals and powers',()=>{
  const rnd=seed(317);
  for(const kind of ['weight','contribution','rebuild','denary-build','move']){
    for(let i=0;i<1000;i++){
      const q=sections[4].generate(rnd,1,kind),view=figure(q);let answer;
      if(kind==='weight'||kind==='contribution'){
        const [,s,b]=view.match(/([\d.]+)<sub>(\d+)<\/sub>/), frac=s.split('.')[1], denom=(+b)**frac.length;
        answer=(kind==='weight'?1:+frac.at(-1))+'/'+denom;
        assert.ok(q.grade(answer));assert.ok(q.grade((kind==='weight'?1:+frac.at(-1))/denom));
      }else if(kind==='move'){
        const [,bits]=view.match(/^([01.]+)</),[a,f]=bits.split('.');
        answer=a+'.'+(parseInt(f,2)+1).toString(2).padStart(f.length,'0');
        assert.ok(q.grade(answer));assert.equal(q.grade(a+'.'+f),false);assert.equal(q.grade('0'+answer),false);
      }else{
        const terms=[...view.matchAll(/(?:(\d+) × )?(\d+)<sup>(−?\d+)<\/sup>/g)].map(([,d,b,e])=>[+(d||1),+b,Number(e.replace('−','-'))]);
        const base=terms[0][1], max=Math.max(...terms.map(t=>t[2])), min=Math.min(...terms.map(t=>t[2]));
        answer='';for(let pos=max;pos>=min;pos--){if(pos===-1)answer+='.';answer+=terms.find(t=>t[2]===pos)?.[0]??'0';}
        assert.ok(q.grade(answer));assert.ok(q.grade('00'+answer+'00'));assert.equal(q.grade(answer.replace('.','')),false);
      }
      assert.equal(q.grade(answer+'x'),false);
    }
  }
});
test('1,000 per whole-number conversion family solve from displayed binary or denary values',()=>{
  const rnd=seed(978);
  for(const kind of ['to-denary','power','to-binary','minimal','compare']){
    for(let i=0;i<1000;i++){
      const q=sections[5].generate(rnd,1,kind),values=[...figure(q).matchAll(/(\d+)<sub>(\d+)<\/sub>/g)];
      const [,s,b]=values[0], n=s.split('').reduce((v,c)=>v*Number(b)+Number(c),0);
      if(kind==='compare'){
        const right=Number(values[1][1]);
        const sign=n<right?'<':n>right?'>':'=';
        const weights=[...s].reverse().map((d,j)=>+d*2**j).filter(Boolean).join('+')||'0';
        assert.ok(q.grade([sign,weights]));assert.equal(q.grade([sign,'1+1+1']),false);
        assert.equal(q.grade([sign==='='?'<':'=',weights]),false);assert.equal(q.grade(sign),false);
      }else if(kind==='to-denary'||kind==='power'){
        assert.ok(q.grade(n));assert.equal(q.grade(n+1),false);assert.equal(q.grade(n+'e0'),false);
      }else{
        let v=n,bin='';do{bin=(v%2)+bin;v=Math.floor(v/2);}while(v);
        assert.ok(q.grade(bin));assert.equal(q.grade('000'+bin),kind!=='minimal');
        assert.equal(q.grade(bin+'2'),false);
      }
    }
  }
  assert.equal(sections[4].practice(rnd,1).answer,'10010.01');
  assert.equal(sections[4].practice(rnd,2).answer,'1010.10');
  assert.deepEqual(sections[5].practice(rnd,2).answer,['=','32 + 16 + 8 + 1']);
});
