const assert=require('node:assert/strict'),test=require('node:test');
const M=require('../assets/shared/math-renderer'),N=require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
const {decimalValue,shiftEvidence,expansion,bench,familyLab,familyCards,practice}=require('../assets/s4-number-systems');
const ui={t:(z,e)=>e,escape:M.escape,math:html=>html};
test('long division independently reconstructs signed and eventually periodic decimals',()=>{
 for(let d=1;d<=99;d++)for(let n=-99;n<=99;n++){
   const e=expansion(n,d),[a,b]=decimalValue(e);
   assert.equal(a*BigInt(d),b*BigInt(n));
   for(const [r,digit,next] of e.rows){assert.equal(10*r,digit*Number(N.frac(n,d)[1])+next);assert.ok(digit>=0&&digit<=9);}
 }
 for(const [prefix,period,negative,a,b] of [['24','9',false,1,4],['','9',true,-1,1],['','042',false,14,333],['1','27',false,7,55],['127','',false,127,1000]]){
   const s={whole:'0',prefix,period,negative,upper:prefix.length+period.length,lower:prefix.length};
   assert.ok(N.same(decimalValue(s),N.frac(a,b)));
   assert.equal(shiftEvidence(s).diff[1],1n);
 }
 assert.equal(expansion(1,0),null);
 const sample=bench.initial();assert.equal(shiftEvidence(sample).first,1);
 const f=familyLab.initial();assert.equal(familyCards({...f,rad:36}).radical[1],'integer');
 assert.equal(familyCards({...f,denominator:0}).ratio[1],'undefined');
 assert.equal(familyCards({...f,scalar:0}).scaled[1],'integer');
});
test('6,000 expressions and aligned-row exercises graded from their displayed digits',()=>{
 for(let l=0;l<3;l++)for(let v=0;v<2;v++)for(let seed=1;seed<=1000;seed++){
   let state=seed*997;const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/2**32);
   const q=practice(rng,l,v),fig=q.figure(ui),html=fig.replace(/<[^>]*>/g,'').replaceAll('−','-');let ans;
   if(l===0){
     let type;
     if(fig.includes('class="frac"')){
       const [,num,den]=fig.match(/<span>([^<]+)<\/span><span>([^<]+)<\/span>/);
       type=Number(den)===0||den.includes('−')?'undefined':Number(num)%Number(den)===0?'integer':'rational';
     }else if(fig.includes('s4-repetend'))type='rational';
     else if(html.includes('π'))type='irrational';
     else type=Number.isInteger(Math.sqrt(Number(html.split('√')[1])))?'integer':'irrational';
     ans=[type];
   }else if(l===1||!v){
     const [,sign,whole,prefix,block]=fig.match(/(?:x|A) = (−?)(\d+)\.(\d*)<span[^>]+>(\d+)<\/span>/);
     const d=(10**block.length-1)*10**prefix.length,n=(Number(whole+prefix+block)-Number(whole+prefix))*(sign?-1:1);
     ans=l===1?[String(10**(block.length+prefix.length)),n+'/'+d]:[Math.round(10*n/d)>Math.round(10*Number(html.split('B = ')[1]))?'A':Math.round(10*n/d)<Math.round(10*Number(html.split('B = ')[1]))?'B':'equal',Math.abs(Math.round(10*n/d)-Math.round(10*Number(html.split('B = ')[1])))+'/10'];
   }else{
     const [,a,b]=fig.match(/<span>(\d+)<\/span><span>(\d+)<\/span>/),mult=Number(q.prompt[1].match(/of (\d+)x/)[1]);
     ans=[String(9*a/b),a*mult+'/'+b];
   }
   assert.ok(q.grade(ans),JSON.stringify({l,v,fig,ans}));
   ans.forEach((_,i)=>{const bad=[...ans];bad[i]='';assert.ok(!q.grade(bad));});
 }
});
