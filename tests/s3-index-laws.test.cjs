const assert=require('node:assert/strict'),test=require('node:test');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
const I=require('../assets/s3-index-laws'), {grade}=require('../assets/shared/review-mock');
const [pos,strip]=[I.sections[1].modules[0],I.sections[2].modules[0]];
const ui={t:(a,b)=>b,svg:s=>s,math:s=>s,button:()=>'',reveal:()=>'',select:()=>'',range:()=>'',visible:()=>false};
const rngFrom=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const given=q=>q.figure(ui).replace(/<span class="frac"><span>(.*?)<\/span><span>(.*?)<\/span><\/span>/g,'(($1)/($2))')
  .replace(/<sup>(.*?)<\/sup>/g,'^$1').replace(/<[^>]+>/g,'').replace(/−/g,'-').replace(/\s+/g,'');
const gradeQ=(q,v)=>grade({source:'upper',q},v);
function gcd(x,y){return y?gcd(y,x%y):Math.abs(x);}
function frac(n,d){const g=gcd(n,d)*Math.sign(d);return d/g===1?String(n/g):n/g+'/'+d/g;}
function independentMono(n,d,exponents){
  const parts=[[],[]];for(const [k,e] of Object.entries(exponents).reverse())if(e)parts[e<0?1:0].push(k+(Math.abs(e)===1?'':'^'+Math.abs(e)));
  const g=gcd(n,d);n/=g;d/=g;
  if(n!==1||!parts[0].length)parts[0].unshift(String(n));if(d!==1)parts[1].unshift(String(d));
  return parts[0].join('')+(parts[1].length?'/('+parts[1].join('')+')':'');
}

test('join unlike bases, repeat entire signed / quotient packets, and cancel numerator/denominator factors in either order',()=>{
  const start=pos.initial(), put=(s,obj)=>pos.act(s,'drop',obj+'|strip');
  let s=put(put(start,'P1'),'P0');
  assert.deepEqual(s.placed,['P1','P0']);assert.deepEqual(I.packet(s).full.e,{x:5});
  assert.equal(put(s,'P1').error,'used');
  s=pos.act(s,'b','y');assert.deepEqual(s.placed,[]);assert.deepEqual(I.packet(s).full.e,{x:3,y:2});
  s=pos.act(s,'op','repeat');assert.deepEqual(I.packet(s).full.e,{x:6});
  s=pos.act(s,'form','signed');assert.deepEqual(I.packet(s).full,{r:[-8,1],e:{x:3}});
  s=pos.act(s,'n',4);assert.deepEqual(I.packet(s).full,{r:[16,1],e:{x:4}});
  s=pos.act(s,'form','quotient');assert.deepEqual(I.packet(s).full,{r:[4,1],e:{x:2,y:-2}});
  s=put(put(s,'group'),'group');assert.equal(s.copies,2);assert.equal(put(s,'group').error,'enough');
  s=pos.act(s,'form','sum');assert.equal(I.packet(s).full,null);
  s=pos.act(start,'op','divide');s=pos.act(s,'m',2);s=pos.act(s,'n',4);
  assert.deepEqual(I.packet(s).full.e,{x:-2});
  for(const order of [['N1|D2','N0|D0'],['D0|N0','D2|N1']]){
    let cancelled=s;for(const pair of order)cancelled=pos.act(cancelled,'drop',pair);
    assert.equal(cancelled.gone.length,4);assert.equal(pos.act(cancelled,'drop','D0|N0').error,'used');
    assert.match(pos.render(cancelled,{...ui,visible:k=>k==='copies'}),/<span>1<\/span>/);
  }
  s=pos.act(s,'mixed','mixed');const mismatch=pos.act(s,'drop','N0|D1');assert.equal(mismatch.error,'base');assert.deepEqual(mismatch.gone,[]);
  assert.equal(pos.act(s,'drop','N0|N1').error,'row');
  for(const order of [['N2|D1','D0|N0'],['N0|D0','N2|D1']]){let z=s;for(const pair of order)z=pos.act(z,'drop',pair);assert.equal(z.gone.length,4);}
});

test('nonzero bases, wrong claims retained, adjacent links in both directions and a genuine zero boundary',()=>{
  let s=strip.initial();const put=(v,n)=>{s=strip.act(s,'drop','V'+v+'|E'+n);};
  put('0/1',0);s=strip.act(s,'test');assert.equal(s.checked,'wrong');assert.deepEqual(s.vals[0],[0,1]);
  s=strip.act(s,'quotient');s=strip.act(s,'cancel-pair');s=strip.act(s,'cancel-pair');
  assert.deepEqual(s.vals[0],[1,1]);s=strip.act(s,'test');assert.equal(s.checked,'correct');
  for(const b of [3,-2,1,0,2,-3,4]){
    s=strip.act(s,'base',b);assert.deepEqual(s.vals,{});
    if(!b){
      assert.equal(I.indexValue(0,0),null);assert.equal(I.indexValue(0,-1),null);
      assert.doesNotMatch(strip.render(s,{...ui,visible:()=>true}),/data-index-result="step"|data-receiver=/);
      continue;
    }
    for(const n of [0,-1,-2])put(I.indexValue(b,n).join('/'),n);
    for(let link=0;link<4;link++)for(const dir of ['left','right']){
      s=strip.act(s,'direction',dir);s=strip.act(s,'link',link);s=strip.act(s,'test');assert.equal(s.checked,'correct');
    }
    for(const n of [2,1,0,-1,-2]){const [a,d]=I.indexValue(b,n);assert.equal(a/d,b**n);}
  }
});

test('exact monomials preserve named variables, numerical coefficient and required form',()=>{
  const q=I.generate(2,()=>.2,2,'mixed',true);
  for(const raw of ['q⁷/p⁵','q^7/(p^5)','(q^7)/(p^5)'])assert.ok(q.grade(raw));
  for(const raw of ['p^-5q^7','q^2*q^5/p^5','q^7/p^4','2q^7/(2p^5)','q^7/0','1/0','q^7/p^5r'])assert.ok(!q.grade(raw),raw);
  assert.match(q.diagnose('p^-5q^7')[1],/equivalent/);
  const other=I.generate(1,()=>.2,2,'quotient',true);assert.ok(other.grade('2ba^5'));assert.ok(other.grade('-(-2a^5b)'));
});

const families={1:[['compare','different'],['signed','fraction-power'],['quotient','reverse']],2:[['zero','sign'],['invert','order'],['mixed','signed-pair','common-base']]};
function solve(q){
  const s=given(q),family=q.family;
  if(family==='compare'){const [,a,m,b,n]=s.match(/^([a-z])\^(\d+)×([a-z])\^(\d+)/);assert.equal(a,b);return [String(+m+ +n),String(m*n)];}
  if(family==='different'){const [,a,m,b,n,c]=s.match(/^([a-z])\^(\d+)×([a-z])\^(\d+)×([a-z])\^2/);assert.equal(a,c);assert.notEqual(a,b);return [String(+m+2),n];}
  if(family==='signed'||family==='fraction-power'){
    const [,c,a,m,b,n]=family==='signed'?s.match(/^\((-?\d+)([a-z])\^(\d+)([a-z])\)\^(\d+)/):
      s.match(/^\(\(\((-?\d+)([a-z])\^(\d+)\)\/\(([a-z])\)\)\)\^(\d+)/);
    return independentMono(c**n,1,{[a]:m*n,[b]:family==='signed'?+n:-n});
  }
  if(family==='quotient'){
    const [,c,a,m,b,n,d]=s.match(/^\(\(\((-?\d+)([a-z])\^(\d+)([a-z])\)\^(\d+)\)\/\((\d+)[a-z][a-z]\^2\)\)/);
    return independentMono(c**n,+d,{[a]:m*n-1,[b]:n-2});
  }
  if(family==='reverse'){
    const [,all,m,n]=s.match(/^\(\([a-z]\^(\d+)\)\/\(\([a-z]\^(\d+)\)\^(\d+)\)\)/);
    return String(all-m*n);
  }
  if(family==='zero'||family==='sign'){
    const [,lhs,c,n]=s.match(/^(.*?)·\((-\d+)\)\^-(\d+)$/);
    return [family==='zero'?'1':frac(-1,Math.abs(c)**n),frac(1,c**n)];
  }
  if(family==='invert'){
    const [,c,a,m,n]=s.match(/^\((-?\d+)([a-z])\^-(\d+)\)\^-(\d+)/);
    const d=c**n;return independentMono(Math.sign(d),Math.abs(d),{[a]:m*n});
  }
  if(family==='order'){const [,n,m]=s.match(/^\(\([a-z]\^-(\d+)\)\/\([a-z]\^-(\d+)\)\)/);return String(m-n);}
  if(family==='common-base'){
    const [,x,m,y,n,b]=s.match(/^\(\((\d+)\^-(\d+)\)\/\((\d+)\^-(\d+)\)\)=\(\(1\)\/\((\d+)\^k\)\)/);
    const exponent=v=>{let result=0;while(v>1){v/=b;result++;}return result;};return String(exponent(+x)*m-exponent(+y)*n);
  }
  const [,a,m,b,n,k,d,f]=s.match(/^\(\(\(([a-z])\^-(\d+)([a-z])\^(\d+)\)\^(\d+)\)\/\([a-z](?:\^(\d+))?[a-z]\^-(\d+)\)\)/);
  const x=-m*k-Number(d||1),y=n*k+ +f;
  return family==='mixed'?independentMono(1,1,{[a]:x,[b]:y}):[String(x),String(y)];
}
for(const [id,levels] of Object.entries(families))for(const [level,types] of levels.entries())for(const [j,family] of types.entries()){
  test(family+' • 1,000 original questions solved from their displayed powers and requested form',()=>{
    const rng=rngFrom(32100+level*99+j),targets=new Set();
    for(let n=0;n<1000;n++){
      const q=I.generate(+id,rng,level,family,n===0),answer=solve(q);targets.add(given(q));
      assert.ok(gradeQ(q,answer),given(q)+' / '+answer);
      assert.ok(!gradeQ(q,q.fields?['?','?']:'wrong'));
    }
    assert.ok(targets.size>=4);
  });
}

test('a numeric join never leaks into a previously chosen symbolic group or mixed quotient',()=>{
  for(const form of ['signed','quotient']){
    let s=pos.act(pos.initial(),'op','repeat');s=pos.act(s,'form',form);
    s=pos.act(s,'op','join');s=pos.act(s,'a','2');s=pos.act(s,'op','repeat');
    assert.equal(s.a,'x');assert.equal(I.packet(s).labels[0].includes('22'),false);
  }
  let s=pos.act(pos.initial(),'op','divide');s=pos.act(s,'mixed','mixed');
  s=pos.act(s,'op','join');s=pos.act(s,'a','3');s=pos.act(s,'op','divide');
  assert.equal(s.a,'x');assert.equal(s.b,'x');
});
