(function(root){
  function handModel(a,k,moved){
    const keys=Array.from({length:Math.abs(k)+(k<0?1:0)},(_,i)=>i);
    const initial=k<0?keys.length:1;
    const inHand=id=>k<0?!moved.includes(id):moved.includes(id);
    const hand=keys.filter(inHand),reserve=keys.filter(id=>!inHand(id));
    const score=(hand.length+(k<0?0:1))*a;
    return {hand,reserve,initialScore:initial*a,score,change:score-initial*a};
  }

  function cardLine(a,k,moved){
    const {initialScore,score}=handModel(a,k,moved);
    const finish=initialScore+a*k;
    const lo=Math.min(0,initialScore,finish),hi=Math.max(0,initialScore,finish);
    const margin=Math.max(1,Math.abs(a)),pos=value=>36+(value-lo+margin)*528/(hi-lo+2*margin);
    const values=new Set([0,initialScore]);
    let marks='';
    for(let j=1;j<=moved.length;j++){
      const start=initialScore+(j-1)*Math.sign(k)*a,end=start+Math.sign(k)*a;
      values.add(end);
      if(end!==start)marks+='<path d="M'+pos(start)+' 43 Q'+(pos(start)+pos(end))/2+' 15 '+pos(end)+' 43" fill="none" stroke="var(--lab-accent)" stroke-width="2" marker-end="url(#score-direction)"/>';
    }
    const ticks=Array.from(values,value=>'<path d="M'+pos(value)+' 48v8" stroke="currentColor"/><text x="'+pos(value)+'" y="77" text-anchor="middle">'+String(value).replace('-','−')+'</text>').join('');
    return '<svg viewBox="0 0 600 84" aria-hidden="true"><defs><marker id="score-direction" viewBox="0 0 6 6" refX="5" refY="3" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L6 3 0 6Z" fill="var(--lab-accent)"/></marker></defs><path d="M14 52H586" stroke="currentColor"/>'+marks+ticks+'<circle cx="'+pos(score)+'" cy="52" r="5" fill="var(--lab-accent)"/></svg>';
  }

  function trial(a,num,den,d) {
    const value=a*num;
    return {n:value,den,hit:value===d*den,unique:a!==0};
  }
  function negativePower(base,exp,inside) {
    return inside?(-base)**exp:-(base**exp);
  }
  const api={handModel,cardLine,trial,negativePower};
  root.SignedScoreCards=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
