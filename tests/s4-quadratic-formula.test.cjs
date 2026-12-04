const assert=require('node:assert/strict'),test=require('node:test');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');require('../assets/s4-quadratic-equations');
const {model,exercise,exact,lab,residual}=require('../assets/s4-quadratic-formula');
const ui={t:(z,e)=>e,math:x=>x},norm=s=>s.replaceAll('<sup>2</sup>','²').replace(/<[^>]+>/g,'').replaceAll('−','-');
function coeff(expr,x){ // independently evaluate the printed expression at three points
  const terms=expr.replace(/\s/g,'').match(/[+-]?[^+-]+/g);
  return terms.reduce((a,term)=>{
    const token=term.match(/^([+-]?)(\d*)(x?)(²?)$/);assert.ok(token,term);
    return a+(token[1]==='-'?-1:1)*Number(token[2]||1)*(token[3]?x**(token[4]?2:1):1);
  },0);
}
function gcd(a,b){return b?gcd(b,a%b):Math.abs(a);}
test('exact coefficients satisfy the original quadratic separately in the rational and irrational components',()=>{
 for(let a=-12;a<=12;a++)for(let b=-12;b<=12;b++)for(let c=-12;c<=12;c++){
   const f=model(a,b,c),D=b*b-4*a*c;
   if(!a){assert.equal(f.kind,'linear');continue;}
   if(D<0){assert.equal(f.kind,'none');continue;}
   for(const sign of [1,-1]){
     const {p,k,inside:t,d}=f;
     assert.equal(a*(p*p+k*k*t)+b*p*d+c*d*d,0);
     assert.equal(Math.abs((2*a*p+b*d)*k),0);
     const r=(p+sign*k*Math.sqrt(t))/d;assert.ok(Math.abs(r-f[sign===1?'plus':'minus'])<1e-10);assert.ok(Math.abs((a*r+b)*r+c)<1e-9);
   }
   assert.ok(f.d>0);assert.ok(!D||gcd(gcd(f.p,f.k),f.d)===1);
 }
 const m=model(3,-4,-2);
 assert.match(exact(m,'plus'),/2 \+ √10/);assert.match(exact(model(-3,4,2),'plus'),/2 − √10/);
 const s=lab.act(lab.initial(),'case','twoSides');assert.deepEqual(residual(s,'-1/2'),[[-3n,4n],[-3n,2n]]);
});
test('6,000 visible quadratic problems solved by independent coefficient reconstruction',()=>{
 for(let l=0;l<3;l++)for(let v=0;v<2;v++)for(let seed=0;seed<1000;seed++){
   let t=seed*8191;const rng=()=>((t=(Math.imul(t,1103515245)+12345)>>>0)/2**32);
   const q=exercise(rng,l,v),html=q.figure(ui),eq=norm(html).split('x = p')[0],sides=eq.split(' = ');
   const diff=x=>coeff(sides[0],x)-coeff(sides[1],x),c=diff(0),a=(diff(1)+diff(-1)-2*c)/2,b=diff(1)-a-c,D=b*b-4*a*c;
   let ans;
   if(l===0)ans=(v?[-b,D,2*a]:[a,b,c]).map(String);
   else if(l===1){
     const roots=new Set();
     for(let n=-7;n<=7;n++)for(let d=1;d<=5;d++)if(a*n*n+b*n*d+c*d*d===0){const g=gcd(n,d);roots.add(n/g+'/'+d/g);}
     ans=[[...roots].reverse().join(', ')];
   }else if(!v){
     let k=Math.floor(Math.sqrt(D));while(D%(k*k))k--;
     const t=D/(k*k),g=gcd(gcd(b,k),2*a);ans=[-b*Math.sign(a)/g,k/g,t,Math.abs(2*a)/g].map(String);
   }else ans=[String((-b+Math.sqrt(D))/(2*a)),String((-b-Math.sqrt(D))/(2*a)),a<0?'−':'+'];
   assert.ok(q.grade(ans),JSON.stringify({l,v,eq,ans}));
   ans.forEach((_,i)=>{const bad=ans.slice();bad[i]='';assert.ok(!q.grade(bad));});
 }
});
