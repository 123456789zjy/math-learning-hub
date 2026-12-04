const test=require('node:test'),assert=require('node:assert/strict');
for(const asset of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+asset);
const L=require('../assets/s5-graph-inequalities');
test('quadratic and cubic graph solution intervals agree with independent direct substitution',()=>{
 const rule={'<':d=>d<0,'>':d=>d>0,'≤':d=>d<=0,'≥':d=>d>=0,'=':d=>d===0};
 for(const cubic of [0,1])for(const a of [-2,1])for(const m of [-3,-1,0,2])for(const c of [-2,0,1,2])for(const op of Object.keys(rule)){
 const s={cubic,a,m,c,h:1,k:-1,op},roots=L.roots(s),regions=L.regions(s);
 const d=x=>(cubic?x**3-x:a*(x-1)**2-1)-(m*x+c);
 for(const z of roots)assert.ok(Math.abs(d(z))<1e-7);
 for(let x=-8;x<=8;x+=.125){
 const member=regions.some(i=>(x>i.lo+1e-8||i.lc&&Math.abs(x-i.lo)<1e-8)&&(x<i.hi-1e-8||i.rc&&Math.abs(x-i.hi)<1e-8));
 assert.equal(member,rule[op](d(x)),JSON.stringify({s,x,regions}));
 }
 }
});
