(function(root){
  'use strict';
  const N=root.SchoolNumbers;
  const range=count=>Array.from({length:count},(_,i)=>i);
  const rows=(kind,n,a,b)=>range(n).map(i=>({
    square:n,triangle:i+1,odd:i?2:1,even:2,linear:i?a:a+b
  })[kind]);
  const cells=(widths,r0=1,c0=1)=>widths.flatMap((w,r)=>range(w).map(c=>(r+r0)+','+(c+c0)));
  const coords=cell=>cell.split(',').map(Number);
  function board(s){
    const {kind,position:n,a,b}=s;
    const widths=rows(kind,n,a,b), next=rows(kind,n+1,a,b);
    const fixed=new Set(cells(widths)), width=Math.max(...next)+2;
    const targets=kind==='square'?[[0,0],[0,1],[1,0],[1,1]]:[[1,1]];
    const goals=targets.map(([r,c])=>cells(next,r,c).filter(k=>!fixed.has(k)));
    const added=new Set(s.added.filter(k=>!fixed.has(k)));
    const need=goals[0].length;
    const complete=added.size===need&&goals.some(goal=>goal.every(k=>added.has(k)));
    return {width,height:n+2,need,complete,added,fixed,widths};
  }
  // Dragging an entire strip over an occupied location never double-counts it.
  function stroke(grid,start,end,strip){
    const [row,col]=coords(start),[y,x]=coords(end);
    if(!strip&&start===end)return grid.fixed.has(start)?[]:[start];
    const horizontal=strip?strip==='row':Math.abs(x-col)>=Math.abs(y-row);
    const anchor=strip?end:start, [r,c]=coords(anchor);
    const len=strip?grid.widths.length+1:1+Math.abs(horizontal?x-col:y-row);
    const sign=strip?1:Math.sign(horizontal?x-col:y-row);
    const proposed=range(len).map(i=>[r+(horizontal?0:i*sign),c+(horizontal?i*sign:0)]);
    if(proposed.some(([rr,cc])=>rr<0||rr>=grid.height||cc<0||cc>=grid.width))return [];
    return proposed.map(pair=>pair.join(',')).filter(k=>!grid.fixed.has(k)&&!grid.added.has(k));
  }
  function pair(n,x,y,turned){
    const original=cells(rows('triangle',n),0,0).map(coords);
    const clone=original.map(([r,c])=>[y+(turned?n-1-r:r),x+(turned?n-1-c:c)]);
    const unique=new Set([...original,...clone].map(p=>p.join(',')));
    const complete=unique.size===2*clone.length&&clone.every(([r,c])=>r>=0&&r<n&&c>=0&&c<=n);
    return {original,clone,complete,overlap:2*clone.length-unique.size};
  }
  function step(list,rule,increment,factor){
    const last=list.at(-1);
    if(rule==='sum')return last+list.at(-2);
    return rule==='times'?last*factor:last+increment;
  }
  function mismatch(known,rule,inc,mul){
    const start=rule==='sum'?2:1;
    for(let i=start;i<known.length;i++){
      if(step(known.slice(0,i),rule,inc,mul)!==known[i])return i;
    }
    return null;
  }
  function term(kind,n,a,b){
    if(!Number.isInteger(n)||n<1||n>100)throw new RangeError('position');
    if(kind==='fraction')return N.frac(n,n+1);
    return N.frac(kind==='linear'?a*n+b:N.dotCount(kind,n,a,b));
  }
  const api={rows,cells,coords,board,stroke,pair,step,mismatch,term};
  root.SequencePattern=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
