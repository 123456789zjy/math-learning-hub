(function(root){
  'use strict';
  const N=root.SchoolNumbers,G=root.S1Planar,M=root.MathRenderer,P=root.S3DistancePlot,C=G.colors,U=root.S3CoordinateTools;
  const q=v=>Array.isArray(v)?N.frac(...v):N.parse(String(v??'').trim().replace(/−/g,'-'));
  const calc=(op,a,b)=>N.calc(op,q(a),q(b)),add=(a,b)=>calc('+',a,b),sub=(a,b)=>calc('−',a,b),mul=(a,b)=>calc('×',a,b),div=(a,b)=>calc('÷',a,b),neg=a=>mul(-1,a);
  const eq=(a,b)=>N.same(q(a),q(b)),str=q0=>{const [n,d]=q(q0);return String(n)+(d===1n?'':'/'+d);},val=q0=>{const [n,d]=q(q0);return Number(n)/Number(d);};
  const pair=p=>'('+p.map(str).join(', ')+')',b=(z,e)=>[z,e];
  function parsePair(raw){const s=String(raw??'').normalize('NFKC').trim().replace(/^\((.*)\)$/,'$1'),parts=s.split(',').map(q);return parts.length===2&&parts.every(Boolean)?parts:null;}
  const gcd=(a,b)=>b?gcd(b,a%b):a<0n?-a:a;
  function normalize(line){if(!line||line.length!==3||!line.every(x=>q(x)))return null;const v=line.map(q);if(!v[0][0]&&!v[1][0])return null;
    const den=v.reduce((a,[_,d])=>a/gcd(a,d)*d,1n),ints=v.map(([n,d])=>n*(den/d)),g=ints.reduce(gcd),signed=ints.find(x=>x!==0n)<0n?-g:g;return ints.map(n=>N.frac(n/signed));}
  function through(a,b){if(!a||!b)return null;const x=sub(b[0],a[0]),y=sub(b[1],a[1]);return normalize([y,neg(x),sub(mul(x,a[1]),mul(y,a[0]))]);}
  const affineValue=(l,p)=>add(add(mul(l[0],p[0]),mul(l[1],p[1])),l[2]);
  const onLine=(l,p)=>!!(normalize(l)&&p&&eq(affineValue(l,p),0));
  function equivalent(a,b){const l=normalize(a),r=normalize(b);return !!l&&!!r&&l.every((v,i)=>eq(v,r[i]));}
  function parseLine(raw, preserveScale=false){
    if(typeof raw!=='string'||raw.length>200||/\d\s+\d/.test(raw))return null;
    const text=raw.normalize('NFKC').replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').toLowerCase().replace(/\s/g,'');
    const tokens=text.match(/\d+(?:\.\d+)?|\.\d+|[xy()+*/=\-]/g)||[];if(!tokens.length||tokens.join('')!==text)return null;
    let i=0;const constant=p=>!p[0][0]&&!p[1][0],term=(a=0,b=0,c=0)=>[q(a),q(b),q(c)];
    function atom(){const t=tokens[i++];if(t==='('){const p=sum();if(tokens[i++]!==')')throw 0;return p;}if(t==='x')return term(1);if(t==='y')return term(0,1);if(t&&q(t))return term(0,0,t);throw 0;}
    function signed(){if(tokens[i]==='-'||tokens[i]==='+'){const sign=tokens[i++]==='-'?-1:1;return signed().map(n=>mul(sign,n));}return atom();}
    function product(){let p=signed();while(i<tokens.length){const t=tokens[i];if(!['*','/','(','x','y'].includes(t))break;const explicit=t==='*'||t==='/';if(explicit)i++;const z=explicit?signed():atom();
      if(t==='/'){if(!constant(z)||!z[2][0])throw 0;p=p.map(n=>div(n,z[2]));}
      else if(constant(z))p=p.map(n=>mul(n,z[2]));else if(constant(p))p=z.map(n=>mul(n,p[2]));else throw 0;}return p;}
    function sum(){let p=product();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++],z=product();p=p.map((v,j)=>op==='+'?add(v,z[j]):sub(v,z[j]));}return p;}
    try{const left=sum();if(tokens[i++]!=='=')return null;const right=sum();const coefficients=left.map((v,j)=>sub(v,right[j]));const line=normalize(coefficients);return i===tokens.length&&line?(preserveScale?coefficients:line):null;}catch{return null;}
  }
  const equationOK=(raw,triple)=>equivalent(parseLine(raw),triple);
  function intercepts(l){if(!normalize(l))return null;
    function axis(i){return !eq(l[i],0)?{kind:'point',value:div(neg(l[2]),l[i])}:{kind:eq(l[2],0)?'axis':'none',value:null};}
    return {x:axis(0),y:axis(1)};}
  function expression(coeff,vars){return coeff.map(q).map((v,i)=>({v,w:vars[i]})).filter(t=>t.v[0]).map(({v,w},i)=>{
    const mag=v[0]<0n?neg(v):v;return (v[0]<0n?(i?' − ':'−'):i?' + ':'')+(w&&eq(mag,1)?'':str(mag))+w;}).join('')||'0';}
  const standard=l=>expression(l,['x','y',''])+' = 0',slope=l=>normalize(l)&&!eq(l[1],0)?div(neg(l[0]),l[1]):null;
  function fmt(raw){
    return String(raw).replace(/([−-]?\d+)\/([−-]?\d+)|[A-Za-z]+|[^A-Za-z]/g,(s,n,d)=>{
      if(n!==undefined)return M.fraction(n.replace('-','−'),d.replace('-','−'));
      return /^(?:[xykmABCPQRUV]|[km][xy])$/.test(s)?[...s].map(M.variable).join(''):M.escape(s);});
  }
  const note=(u,z,e)=>'<p class="lab-caption">'+fmt(u.t(z,e))+'</p>',ev=(u,k,z,e)=>'<p data-lab-result data-line-evidence="'+k+'">'+fmt(u.t(z,e))+'</p>',form=(u,k,s)=>'<div data-lab-result data-line-evidence="'+k+'">'+u.math(fmt(s))+'</div>';
  const field=(k,name,v)=>'<label>'+M.escape(name)+' <input size="12" data-lab-control="'+k+'" value="'+M.escape(v)+'"></label>';
  const sel=P.select,rev=P.show,row=P.row;
  const rnd=(r,min,max)=>G.integer(r,min,max),pick=(r,arr)=>arr[rnd(r,0,arr.length-1)];
  function frame(zoom=1){const v=G.frame(P.W/2,P.H/2,23*zoom),a=v.world([24,19]),z=v.world([P.W-24,P.H-19]);return {...v,bounds:{xmin:a[0],xmax:z[0],ymin:z[1],ymax:a[1]}};}
  const inside=(v,p)=>{const {xmin,xmax,ymin,ymax}=v.bounds;return p[0]>=xmin&&p[0]<=xmax&&p[1]>=ymin&&p[1]<=ymax;};
  function clip(l,v){const n=normalize(l);if(!n)return null;const [A,B,C]=n.map(val);
    if(Math.abs(A)>Math.abs(B))return U.clipLine([-C/A,0],[-(C+B)/A,1],v.bounds);
    return U.clipLine([0,-C/B],[1,-(C+A)/B],v.bounds);}
  function line(v,l,color=C.blue,dash=''){const ends=clip(l,v);return ends?G.line(v,...ends,color,2.6,dash):'';}
  function draw(u,v,lineItems,marks,title,extra=''){const valid=marks.filter(item=>item.p),items=valid.map(t=>({...t,p:t.p.map(val)})),on=items.filter(item=>inside(v,item.p)),outside=valid.filter(item=>!inside(v,item.p.map(val)));
    return u.svg(P.grid(v)+lineItems.map(l=>line(v,l.l,l.c,l.dash)).join('')+extra+P.pointMarks(v,on,u),title,P.W,P.H,'group')+(outside.length?note(u,'圖外：'+outside.map(t=>t.name+pair(t.p)).join('，'),'Outside this view: '+outside.map(t=>t.name+pair(t.p)).join(', ')):'');}
  const snap=(v,xy)=>v.world(xy).map(x=>String(G.clamp(Math.round(x*2)/2,-10000,10000)));
  const zoom=(s,u)=>sel(u,'zoom',b('坐標尺度','Grid scale'),s.zoom,[['1',b('標準','Standard')],['0.5',b('縮小','Zoom out')],['2',b('放大','Zoom in')]]);
  const small=v=>{const x=q(v);return x&&Math.abs(val(x))<=10000?x:null;};
  function section(number,path,title,modules,banks,make){const counter=[0,0,0];return {number,path,title,modules,practiceText:fmt,generate:(r,l)=>make(r,l),practice(r,l){const set=banks[l],i=counter[l]++;return make(r,l,set[i%set.length],i<set.length);}};}
  const api={N,G,M,C,P,U,q,add,sub,mul,div,neg,eq,str,val,pair,b,parsePair,through,normalize,affineValue,onLine,equivalent,parseLine,equationOK,intercepts,expression,standard,slope,fmt,note,ev,form,field,rev,sel,row,rnd,pick,frame,inside,clip,line,draw,snap,zoom,small,section};
  root.S4LineTools=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
