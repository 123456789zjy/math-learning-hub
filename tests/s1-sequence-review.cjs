/* Independent mathematical review, using only visible data and checking all displayed equalities. */
const assert = require('node:assert/strict');
require('../assets/shared/math-renderer');
require('../assets/shared/number-engine');
const Q = require('../assets/shared/s1-foundations-questions');
const plain = html => String(html)
  .replace(/<span class="frac"><span>(\d+)<\/span><span>(\d+)<\/span><\/span>/g,'($1÷$2)')
  .replace(/<br\s*\/?>/g,'\n').replace(/&gt;/g,'>').replace(/&lt;/g,'<')
  .replaceAll('−','-').trim();
const same = ([a,b],[c,d]) => a*d === b*c;
function exact(s) {
  // Column operations on integer pairs, no conversion to decimal approximations.
  s = s.replace(/\s/g,'');
  const t = s.match(/\d+(?:\.\d+)?|[+×÷()\[\]-]/g) || [];
  assert.equal(t.join(''),s);
  let i=0;
  function factor(){
    const op=t[i++];
    if(op==='-'||op==='+'){
      const [x,y]=factor();
      return [op==='-'?-x:x,y];
    }
    if(op==='('||op==='['){
      const x=sum();assert.equal(t[i++],op==='('?')':']');return x;
    }
    assert.match(op,/^\d/);
    return [Number(op.replace('.','')),10**(op.split('.')[1]?.length||0)];
  }
  function product(){
    let [x,y]=factor();
    while(t[i]==='×'||t[i]==='÷'){
      const sign=t[i++];
      let [p,q]=factor();
      if(sign==='÷'){assert.notEqual(p,0);[p,q]=[q,p];}
      x*=p;y*=q;
    }
    return [x,y];
  }
  function sum(){
    let [x,y]=product();
    while(t[i]==='+'||t[i]==='-'){
      const sign=t[i++];
      const [a,b]=product();
      x=x*b+(sign==='+'?1:-1)*a*y;
      y*=b;
    }
    return [x,y];
  }
  const value=sum();assert.equal(i,t.length);
  return value;
}
function solve(section,level,prompt,markup,options){
  const m=plain(markup);
  if(section==='1.3'){
    const lcm = /倍數|相遇|coincidence|L\.C\.M\./.test(prompt);
    const inputs=m.split(',').map(Number);
    const template = level===2 ? 'days' : (lcm?'lcm':'hcf')+inputs.length;
    const primes = [2,3,5,7,11,13,17,19,23,29,31,37,41,43,47,53];
    const count = (v,p) => {let k=0;while(v>1&&v%p===0){k++;v/=p;}return k;};
    const result = primes.reduce((v,p)=>v*p**Math[lcm?'max':'min'](...inputs.map(n=>count(n,p))),1);
    return {template,value:[result,1]};
  }
  if(section==='1.4'){
    const template = m.includes('[')?'nested':m.includes('.')?'fraction':m.startsWith('(')?'group':m.includes('+')?'difference':m.indexOf('×')<m.indexOf('÷')?'product':'division';
    const value = exact(m);assert(value[0]>=0&&value[1]>0);
    return {template,value};
  }
  if(section==='2.1'){
    if(level===2){
      const ascending = /升序|ascending/.test(prompt);
      const items = options.map((x,j)=>{const [p,q]=exact(plain(x));return {v:p*2/q,j};});
      assert.equal(new Set(items.map(x=>x.v)).size,4);
      const order=items.sort((a,b)=>ascending?a.v-b.v:b.v-a.v).map(x=>x.j);
      return {template:ascending?'ascending':'descending',order};
    }
    const [x,y]=exact(m);
    return {template:level?'opposite':'sign',value:level?[-x,y]:[x>0?1:x===0?0:-1,1]};
  }
  const [a,b,c=0]=m.match(/-?\d+/g).map(Number);
  let v=a;
  if(section==='2.2'){
    const step=(level===0?1:-1)*(b<0?-1:1);
    for(let n=0;n<Math.abs(b);n++) v+=step;
  }else if(!level){
    v=0;
    for(let n=0;n<Math.abs(b);n++) v+=b<0?-a:a;
  }else{
    assert.notEqual(b,0);
    v=Array.from({length:145},(_,i)=>i-72).find(n=>n*b===a);
    assert.notEqual(v,undefined);
  }
  assert(same([v+c,1],exact(m)));
  return {template:(section==='2.2'?['add','subtract','subtract-add']:['multiply','divide','divide-add'])[level],value:[v+c,1]};
}
function checkWork(section,level,steps,{value,order},options){
  const visible=plain(steps);
  if(order){
    const chain=visible.split(/[<>]/);
    assert.equal(chain.length,4);
    assert.equal(visible.includes('<'),exact(plain(options[order[0]]))[0]/exact(plain(options[order[0]]))[1]<exact(plain(options[order[3]]))[0]/exact(plain(options[order[3]]))[1]);
    return chain.forEach((n,j)=>assert(same(exact(n),exact(plain(options[order[j]])))));
  }
  if(section==='2.1'&&level===0) return assert(same(exact(visible.split('→').at(-1)),value));
  if(section==='2.1'&&level===1)assert(same(exact(visible.split(' + ')[1].split('=')[0]),value));
  const lines=visible.split(/\n|⇒/);
  for(const line of lines){
    const equalities=line.split('=').filter(s=>!/[HL]\.C\./.test(s)).map(exact);
    equalities.forEach(x=>assert(same(x,equalities[0]),'False equality '+visible));
  }
  const last=exact(lines.at(-1).split('=').at(-1));
  assert(same(last,section==='2.1'?[0,1]:value),'Bad result '+visible);
}
module.exports={plain,exact,solve,checkWork};
if(require.main===module){
  let seed=20261214;
  const rnd=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
  const counts=new Map(),examples=new Map();
  for(const section of ['1.3','1.4','2.1','2.2','2.3']){
    for(let level=0;level<3;level++){
      for(let k=0;k<4800;k++){
        const q=Q.build(section,level,rnd);
        const result=solve(section,level,q.prompt[0],q.markup,q.options);
        const {value,order,template}=result;
        assert.deepEqual(result,solve(section,level,q.prompt[1],q.markup,q.options));
        counts.set(template,(counts.get(template)||0)+1);
        if(order){
          assert(Q.grade(q,order));assert(!Q.grade(q,order.slice().reverse()));
        }else{
          const [p,d]=value;
          assert(Q.grade(q,(p*2)+'/'+(d*2)));
          assert(!Q.grade(q,(p+1)+'/'+d));
          assert(!Q.grade(q,p+'/0'));
        }
        checkWork(section,level,q.steps,result,q.options);
        if(!examples.has(template))examples.set(template,new Map());
        const seen=examples.get(template);
        if(seen.size<5)seen.set(plain(q.markup)||q.options.map(plain).join(' '),plain(q.steps).replaceAll('\n',' / '));
      }
    }
  }
  assert.equal(counts.size,21);
  for(const [k,v] of counts){assert(v>=1000);assert.equal(examples.get(k).size,5);}
  console.log(Object.fromEntries(counts));
  if(process.argv.includes('--examples'))for(const [name,items] of examples)console.log(name,Array.from(items,([m,w])=>m+'  →  '+w).join('\n'));
}
