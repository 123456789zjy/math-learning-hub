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

  function render(s,{T,button,card,zone,row,menu,range,tip,statement,result,math,fmt,F},reveal){
    const signed=n=>n>0?'+'+n:math(n);
    const op=menu('op',T('操作','Operation'),[['×',T('移動分數卡','Move score cards')],['÷',T('以乘法驗證除法','Check division')]],s.op);
    const controls=row(op+range('a',T('每張的分值','Score per card')+' = '+signed(s.a),-6,6,s.a));
    if(s.op==='÷'){
      const d=s.dividend,a=s.a,zero=a===0;
      const validation=zero?(d===0?T('任何張數乘以 0 都是 0，沒有唯一的商。','Every count times zero gives zero. There is no unique quotient.'):
        T('任何張數乘以 0 都是 0，不能得到指定的改變量。','Every count times zero gives zero. None produces this change.')):
        fmt(F(d,a))+'　·　('+math(a)+') × ('+fmt(F(d,a))+') = '+math(d);
      const trial=fmt(F(s.trialNumerator,s.trialDenominator));
      const test=s.tested?'<output data-score-check>('+math(a)+') × ('+trial+') = '+fmt(F(a*s.trialNumerator,s.trialDenominator))+
        (a*s.trialNumerator===d*s.trialDenominator?' = ':' ≠ ')+math(d)+'</output>':'';
      return controls+row(range('dividend',T('目標分數改變','Target score change')+' = '+signed(d),-36,36,d))+
        statement(math(d)+' ÷ ('+math(a)+') = ?')+tip('找出乘以每張分值後能得到目標的數。負數表示取走。','Find the signed multiplier that produces this change. A negative count means removal.')+
        row(range('trialNumerator',T('試算分子','Trial numerator')+' = '+math(s.trialNumerator),-36,36,s.trialNumerator)+
          range('trialDenominator',T('試算分母','Trial denominator')+' = '+s.trialDenominator,1,6,s.trialDenominator))+
        row(button('test-quotient',T('用乘法檢查','Check by multiplication')+' · '+trial))+test+result(validation);
    }
    const k=s.b,remove=k<0,model=handModel(s.a,k,s.moved);
    const source=remove?model.hand:model.reserve,destination=remove?model.reserve:model.hand;
    const token=(id,canMove)=>canMove?card('score:'+id,signed(s.a),'none'):'<span class="metric math">'+signed(s.a)+'</span>';
    function tray(hand){
      const active=hand===remove, ids=active?source:destination;
      const cards=(hand&&!remove?token(-1,false):'')+ids.map(id=>token(id,active&&s.moved.length<Math.abs(k))).join('');
      return '<section class="score-tray"><h3>'+T(hand?'手牌':'牌堆',hand?'Hand':'Stock')+'</h3><div class="controls">'+cards+'</div>'+
        (active?'':zone('score-target',T(hand?'放入手牌':'放回牌堆',hand?'Place in hand':'Return to stock')))+'</section>';
    }
    const changeText=fmt(F(model.change));
    const projected=Math.sign(s.a*k);
    const feedback=s.prediction!==null&&s.moved.length===Math.abs(k)?
      '<output data-score-prediction>'+T(s.prediction===projected?'預測相符。':'比較初始及現在分數，再看改變方向。',
        s.prediction===projected?'Your prediction matches.':'Compare the starting and current score to trace the direction.')+'</output>':'';
    const choices=[[-1,'下降','Falls'],[0,'不變','Stays the same'],[1,'上升','Rises']].map(([v,zh,en])=>
      '<button type="button" data-model="predict-score:'+v+'" aria-pressed="'+(s.prediction===v)+'">'+T(zh,en)+'</button>').join('');
    const products=Array.from({length:9},(_,i)=>i-4).map(v=>'<span class="metric math">'+math(s.a)+' × ('+math(v)+') = '+math(s.a*v)+'</span>').join('');
    return controls+row(range('b',T('有號張數','Signed card count')+' = '+signed(k),-6,6,k))+
      tip('先預測這次操作會讓總分上升、下降，還是不變。','Predict whether this move will raise, lower or preserve the total score.')+
      row(choices)+statement(T((remove?'取走':'加入')+' '+Math.abs(k)+' 張',(remove?'Remove':'Add')+' '+Math.abs(k)+(Math.abs(k)===1?' card':' cards'))+'　·　('+signed(s.a)+') × ('+signed(k)+')')+
      '<div class="score-trays">'+tray(true)+tray(false)+'</div>'+
      '<p>'+T('可拖移，或選一張卡再點目的地。','Drag a card, or select one and tap its destination.')+'</p>'+
      '<output data-score-tally>'+T('已移動','Moved')+' '+s.moved.length+' / '+Math.abs(k)+'　·　'+T('初始分數','Starting score')+' '+signed(model.initialScore)+'　·　'+
      T('現在分數','Current score')+' '+signed(model.score)+'</output>'+cardLine(s.a,k,s.moved)+feedback+
      result(T('目前改變','Change so far')+' = '+math(model.score)+' − ('+math(model.initialScore)+') = '+changeText+
        '<br>'+T('完成時的改變','Change after all moves')+' = ('+signed(s.a)+') × ('+signed(k)+') = '+math(s.a*k))+
      (reveal>=2?'<div class="cards" data-product-pattern>'+products+'</div>':'');
  }
  const api={handModel,render};
  root.SignedScoreCards=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
