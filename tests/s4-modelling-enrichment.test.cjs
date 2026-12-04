const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');require('../assets/s4-quadratic-equations');
const F=require('../assets/s4-quadratic-modelling'),Z=require('../assets/s4-complex-enrichment');
const ui={t:(z,e)=>e,math:s=>s,svg:s=>s,escape:String};
const nums=s=>(s.replaceAll('−','-').match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
test('model geometry, physically admissible roots and optional complex demonstration',()=>{
 for(let L=2;L<=20;L++)for(let W=2;W<=20;W++)for(const mode of ['inside','outside'])for(const request of ['border','opposite']){
   const x=Math.min(L,W)/4,s={length:L,breadth:W,mode,request,width:x};const d=mode==='inside'?-x:x,whole=(L+2*d)*(W+2*d);
   const target=request==='border'?Math.abs(whole-L*W):whole;
   const f=F.borderMath({...s,target});assert.ok(f.match);assert.ok(f.roots.some(r=>Math.abs(x-r)<1e-9&&f.valid(r)));
 }
 for(let e=0;e<4;e++)for(const reverse of [false,true])for(let i=0;i<=20;i++){
   let s={...F.ladder.initial(),example:e,reverse},d=F.ladderData(s);
   d=F.ladderData({...s,foot:d.h*i/20});assert.ok(Math.abs(Math.hypot(d.x,d.y)-d.h)<1e-8);
 }
 assert.deepEqual(Z.plane.move(Z.plane.initial(),'point',[155+34,145+17]),{...Z.plane.initial(),a:2,b:-1});
 for(let u=1;u<=5;u++)for(let v=0;v<=3;v++){
   const d=Z.historical(u,v,2*u);assert.equal(d.left,d.right);assert.equal(Math.abs(d.D+d.imag**2),0);assert.equal(d.n/2,u**3-3*u*v**2);
 }
});
test('12,000 contextual and optional enrichment exercises recomputed from displayed prompts and figures',()=>{
 for(const fn of [F.practice,Z.practice])for(let l=0;l<3;l++)for(let v=0;v<2;v++)for(let seed=0;seed<1000;seed++){
   let t=seed*8191;const rng=()=>((t=(Math.imul(t,1664525)+1013904223)>>>0)/2**32),item=fn(rng,l,v),en=item.prompt[1],values=nums(en);
   let ans;
   if(fn===F.practice){
     if(l===0&&!v){const [l,w,x]=values,s=en.includes('inside')?-1:1;ans=[l+2*s*x,w+2*s*x];}
     else if(l===0){const [gap,prod]=values;const n=(-gap+Math.sqrt(gap*gap+4*prod))/2;ans=[n,n+gap];}
     else if(l===1){const [l,w,area]=values,s=en.includes('inside')?-1:1;
       const goal=en.includes('The border area')?l*w+s*area:area;
       const x=(Math.sqrt((l-w)**2+4*goal)-(l+w))/(4*s);
       ans=[x,2*(l+w+4*s*x)];
     }else if(!v){const [len,foot,top]=values;assert.ok(Math.abs(foot**2+top**2-len**2)<1e-9);assert.ok(len>=2.5&&len<=12.5);ans=[top-foot,foot];}
     else{const [gap,prod]=values,n=(-gap+Math.sqrt(gap**2+4*prod))/2;ans=[n+','+(-gap-n),2];}
   }else{
     const markup=item.figure?.(ui)||'',plain=markup.replace(/<[^>]*>/g,'').replace(/\s/g,'').replaceAll('−','-');
     if(l===0&&!v||l===1&&!v){
       const input=plain.replace('z=',''),parts=input.match(/^([+-]?\d+)?([+-]\d*|\d*)i$/);
       // A pure imaginary expression has no literal real part.
       let a,b;if(!input.slice(1).match(/[+-]/)){a=0;const btext=input.slice(0,-1);b=btext==='-'?-1:btext===''?1:Number(btext);}
       else{assert.ok(parts,input);a=Number(parts[1]);b=parts[2]==='-'?-1:parts[2]==='+'?1:Number(parts[2]);}
       ans=l===0?[a,b]:[-b,2*a];
     }else if(!l){const matches=[...markup.matchAll(/<circle cx="([^"]+)" cy="([^"]+)"/g)],cy=Number(matches.at(-1)[2]),y=(145-cy)/17;ans=[y,y===0?'Y':'N'];}
     else if(l===1){const a=values[0],sgn=en.includes('above')?1:-1;ans=[(sgn*7)+'/3',(-sgn*7)+'/3',2*a];}
     else{const [x]=values,m=plain.match(/x³=(\d+)x([+-]\d+)?/),coef=Number(m[1]),offset=Number(m[2]||0),t=(offset/2)**2-(coef/3)**3;ans=[x**3,coef*x+offset,t>=0?'Y':'N'];}
   }
   ans=ans.map(String);assert.ok(item.grade(ans),JSON.stringify({en,ans}));ans.forEach((_,j)=>{const bad=ans.slice();bad[j]='';assert.ok(!item.grade(bad));});
 }
});
