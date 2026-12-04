const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');const G=require('../assets/s1-planar-geometry.js'),N=require('../assets/shared/number-engine.js');
const {section3,section4,cutGeometry,properPair,cutView,matchesQ3,normMath,normView,normShapes,domainValue}=require('../assets/s3-special-trig.js');
const [cut]=section3.modules,[norm,editor]=section4.modules;
const sq=(n,d=1)=>N.frac(n,d),asN=([n,d])=>Number(n)/Number(d),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' differs from '+b);
const lengths=(p,id)=>dist(p[id[0]],p[id[1]]);
const seed=(n)=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
const rng=seed(734),ui={t:(a,b)=>b,math:s=>s,range:()=>'',button:(k,n)=>'<button type="button">'+n[1]+'</button>',select:()=>'<label><select></select></label>',reveal:()=>'',visible:()=>true,svg:body=>'<svg>'+body+'</svg>'};
test('square and equilateral cuts: every side-role assignment, nine exact ratios, rotation and scale',()=>{
 for(const start of ['A','B','C','D','equilateral'])for(const scale of [4,6,8])for(const half of [0,1])for(const ref of [0,1])for(const rotation of [0,1,2,3]){
  let s=cut.initial();
  if(start==='equilateral'){s=cut.act(s,'shape','equilateral');s=cut.act(s,'foot',0);}
  else{s=cut.act(s,'corner',start);s=cut.act(s,'corner','ABCD'[('ABCD'.indexOf(start)+2)%4]);}
  s=cut.act(cut.act(cut.act(s,'scale',scale),'half',half),'ref',ref);
  for(let i=0;i<rotation;i++)s=cut.act(s,'turn');
  const g=cutGeometry(s),[a,b,c]=g.tri.map(n=>g.p[n]);
  close(G.dot(G.sub(a,b),G.sub(c,b)),0);
  for(const [i,f] of ['sin','cos','tan'].entries()){
   s=cut.act(s,'func',f);const pair=properPair(g,f);s=cut.act(cut.act(s,'side',pair[0]),'side',pair[1]);s=cut.act(s,'record');
   const rad=g.degree*Math.PI/180;close(lengths(g.p,pair[0])/lengths(g.p,pair[1]),[Math.sin(rad),Math.cos(rad),Math.tan(rad)][i]);
   assert.equal(s.earned[g.degree+'-'+f],true);
  }
  assert.ok(cut.render(s,ui).includes('table'));
 }
});
test('inaccurate or repeated construction leaves a retry; off-midpoint removes current ratio but preserves pins',()=>{
 let s=cut.initial();s=cut.act(s,'drop','vertex-A|tip-B');assert.equal(s.notice,'edge');assert.equal(cutGeometry(s).valid,false);
 s=cut.act(s,'drop','vertex-A|tip-C');let g=cutGeometry(s);s=cut.act(cut.act(s,'side',g.adj),'side',g.adj);
 assert.equal(s.notice,'repeat');assert.equal(cut.act(s,'pin'),s);
 s=cut.act(s,'shape','equilateral');s=cut.act(s,'foot',0);g=cutGeometry(s);
 for(const side of properPair(g,'sin'))s=cut.act(s,'side',side);s=cut.act(s,'pin');
 const v=cutView(s);s=cut.move(s,'foot',v.point([1,-s.equilateral*Math.sqrt(3)/6]));
 assert.ok(!cutGeometry(s).valid);assert.equal(s.pin,'30-sin');assert.ok(!cut.render(s,ui).includes('data-trig-evidence="ratio"'));
});
test('normalized lengths, separately calculated square areas and actual quotient; source and region remain distinct',()=>{
 for(let a=1;a<=9;a+=.5)for(let b=1;b<=9;b+=.5){
  let s=norm.act(norm.act(norm.initial(),'a',a),'b',b);const m=normMath(s),c=Math.hypot(a,b);
  close(asN(m.a2),(a/c)**2);close(asN(m.b2),(b/c)**2);close(asN(m.a2)+asN(m.b2),1);close(asN(m.tan),b/a);
  const shape=normShapes(s);close(dist(shape.V,shape.D),a);close(dist(shape.J,shape.K),b);
  s=norm.act(s,'drop','unit|rail-a');s=norm.act(s,'drop','unit|rail-b');
  s=norm.act(s,'drop','len-a|strip');assert.equal(s.notice,'need-area');assert.equal(s.areas.length,0);
  s=norm.act(s,'drop','area-b|strip');s=norm.act(s,'drop','area-a|strip');assert.deepEqual(s.areas,['b','a']);
  s=norm.act(norm.act(s,'drop','len-a|top'),'drop','len-b|bottom');s=norm.act(s,'cancel');assert.equal(s.notice,'inverse');assert.equal(s.cancel,false);
  s=norm.act(norm.act(s,'drop','len-b|top'),'drop','len-a|bottom');s=norm.act(s,'cancel');assert.ok(s.cancel);assert.ok(norm.render(s,ui).includes('data-area-piece="a"'));
 }
 let s=norm.initial();const v=normView(s);s=norm.move(s,'apex',v.point([3,4]));assert.equal(s.a,3);assert.equal(s.b,4);
});
test('algebra editor validates the selected subexpression, legal rewrite and exact original domain',()=>{
 let s=editor.initial();s=editor.act(editor.act(s,'target','first'),'rule','factor');assert.equal(editor.act(s,'apply').step,0);
 for(const [target,rule] of [['whole','factor'],['sum','py']])s=editor.act(editor.act(editor.act(s,'target',target),'rule',rule),'apply');assert.equal(s.step,2);
 s=editor.act(s,'expr','quot');s=editor.act(editor.act(editor.act(s,'target','whole'),'rule','one'),'apply');assert.equal(s.step,0);assert.equal(s.notice,'one');
 for(const [target,rule] of [['whole','divide'],['den','domain']])s=editor.act(editor.act(editor.act(s,'target',target),'rule',rule),'apply');assert.equal(s.step,2);
 assert.deepEqual(domainValue(sq(2,3)),sq(8));assert.equal(domainValue(sq(1,2)),null);s=editor.act(s,'t','1/2');assert.ok(editor.render(s,ui).includes('undefined'));
 for(const s of ['6(√3+1)','sqrt(108)+6','6+6√3','12/(√3−1)','(36+36sqrt(3))/6'])assert.ok(matchesQ3(s,sq(6),sq(6)),s);
 for(const s of ['6(√3+1','6 + 6√2','16.3923','6/0','sqrt(-3)','6+6sqrt(3))'])assert.equal(matchesQ3(s,sq(6),sq(6)),false,s);
});
test('6,000 special-angle tasks solved from visible figures, labels and values',()=>{
 for(const [level,types] of [['square-ratio','equilateral-ratio'],['squares-angle','product-angle'],['span','difference']].entries())for(const kind of types)for(let i=0;i<1000;i++){
  const q=section3.generate(rng,level,kind),s=q.prompt[1];let ans;
  if(level===0){
   const sqr=kind==='square-ratio',n=s.match(sqr?/Square ([A-Z]{4})/:/Equilateral △([A-Z]{3})/)[1],[a,b,c]=n,[,reference,f,d]=s.match(/From ∠([A-Z]), build (sin|cos|tan) (\d+)°/);
   const cut=sqr?a+c:a+'T',right=sqr?b:'T',other=sqr?c:reference===a?b:a,hyp=reference+other,opp=other+right,adj=reference+right;
   const exact={30:['1/2','√3/2','1/√3'],45:['1/√2','1/√2','1'],60:['√3/2','1/2','√3']};
   ans=[cut,...(f==='sin'?[opp,hyp]:f==='cos'?[adj,hyp]:[opp,adj]),exact[d][['sin','cos','tan'].indexOf(f)]];
  }else if(level===1){const j=+s.match(/evaluate (\d+) /)[1],g=s.match(/cos x = (√3|√2|1)/)[1];ans=[kind==='squares-angle'?(2*j+3)+'/4':j+'/4',{'√3':30,'√2':45,'1':60}[g]];}
  else{const h=+s.match(/D is (\d+) cm/)[1],d=+s.match(/∠DLA = (\d+)°/)[1],left='sqrt('+3*h*h+')'+(d===30?'':'/3'),span=kind==='span';
   ans=[left,h,span?left+'+'+h:d===30?left+'-'+h:h+'-'+left];}
  assert.ok(q.grade(ans),s+' '+JSON.stringify(ans));assert.ok(!q.grade('garbage'));assert.ok(q.diagnose(['',''])[0]);if(q.figure)assert.match(q.figure(ui),/<svg/);
 }
});
test('6,000 identity questions re-solved from visible givens including zero-denominator countercases',()=>{
 for(const [level,types] of [['notation','length-area'],['from-tangent','from-cosine'],['quotient-value','undefined']].entries())for(const kind of types)for(let i=0;i<1000;i++){
  const q=section4.generate(rng,level,kind),s=q.prompt[1];let ans;
  if(level===0){const [,a,b,c]=s.match(/VJ = (\d+), JP = (\d+), VP = (\d+)/).map(Number);
   ans=kind==='notation'?['ratio',(s.includes('sin²')?b*b:a*a)+'/'+c**2]:[(a+b)+'/'+c,1];}
  else if(level===1){
   if(kind==='from-tangent'){const [,b,a]=s.match(/tan θ = (\d+)\/(\d+)/).map(Number),ds=a*a+b*b;ans=[b+'/sqrt('+ds+')',a+'/sqrt('+ds+')'];}
   else{const [,av,cv]=s.match(/cos θ = (\d+)\/\(([^)]+)\)/);const a=+av,[,co,root]=cv.match(/^(\d*)(?:√(\d+))?$/),d=root?(+co||1)**2*+root:(+cv)**2,b=Math.sqrt(d-a*a);
    ans=[b+'/sqrt('+d+')',b+'/'+a];}
  }else{
   const [,off,co]=s.match(/\(sin θ \+ (\d+) cos θ\)\/\((\d+) sin θ − cos θ\)/).map(Number);
   const given=[...s.matchAll(/tan θ = (\d+)\/(\d+)/g)].at(-1),p=+given[1],d=+given[2],val=(p+off*d)+'/'+(co*p-d);
   ans=kind==='undefined'?['無定義',val]:[val,'1/'+co];}
  assert.ok(q.grade(ans),s+' '+JSON.stringify(ans));assert.ok(!q.grade('garbage'));assert.ok(q.diagnose([])[1]);if(q.figure)assert.match(q.figure(ui),/<svg/);
 }
});
