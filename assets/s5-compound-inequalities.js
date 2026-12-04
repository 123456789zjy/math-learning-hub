(function(root){
  'use strict';
  const T=root.S4LineTools,{b,G,C,q,str,val,eq,add,sub,mul,div,field,row,rev,note,form,ev}=T;
  const cmp=(a,b)=>{const [n]=sub(a,b);return n<0n?-1:n>0n?1:0;};
  const ops=['<','≤','>','≥'];
  const truth=(x,p,op)=>{const s=cmp(x,p);return op==='<'?s<0:op==='≤'?s<=0:op==='>'?s>0:s>=0;};
  function accepts(s,x){const a=truth(x,s.a,s.opA),c=truth(x,s.b,s.opB);return s.join==='and'?(a&&c):(a||c);}
  // Evaluate both open cells and the boundaries themselves before joining neighbouring cells.
  function spans(s){
    const cuts=[s.a,s.b].sort(cmp).filter((x,i,all)=>i===0||!eq(x,all[i-1]));
    const cells=[];let lower=null;
    for(const edge of cuts){
      const probe=lower===null?sub(edge,1):div(add(lower,edge),2);
      cells.push({l:lower,r:edge,lc:false,rc:false,on:accepts(s,probe)});
      cells.push({l:edge,r:edge,lc:true,rc:true,on:accepts(s,edge)});lower=edge;
    }
    cells.push({l:lower,r:null,lc:false,rc:false,on:accepts(s,add(lower,1))});
    const ans=[];let open=false;
    for(const cell of cells){
      if(!cell.on){open=false;continue;}
      if(open){const last=ans.at(-1);last.r=cell.r;last.rc=cell.rc;}
      else ans.push({...cell});open=true;
    }
    return ans;
  }
  function intervalText(ranges){
    return ranges.map(i=>i.l!==null&&i.r!==null&&eq(i.l,i.r)?'{'+str(i.l)+'}':(i.lc?'[':'(')+(i.l===null?'−∞':str(i.l))+', '+(i.r===null?'∞':str(i.r))+(i.rc?']':')')).join(' ∪ ')||'∅';
  }
  function intervalMatches(input,expected){
    const text=String(input).trim().replace(/−/g,'-').replace(/\s+/g,'').replace(/infinity|inf/gi,'∞');
    if(/^(?:∅|empty|\{\})$/i.test(text))return expected.length===0;
    const pieces=[];
    for(const part of text.split(/∪|U/i)){
      if(part==='ℝ'||part==='R'){pieces.push({l:null,r:null,lc:false,rc:false});continue;}
      const single=part.match(/^\{([^{}]+)\}$/);
      if(single){const n=q(single[1]);if(!n)return false;pieces.push({l:n,r:n,lc:true,rc:true});continue;}
      const middle=part.slice(1,-1).split(','),left=part[0],right=part.at(-1);
      if(!['[','('].includes(left)||![']',')'].includes(right)||middle.length!==2)return false;
      const [a,b]=middle,l=a==='-∞'?null:q(a),r=/^\+?∞$/.test(b)?null:q(b);
      if((!l&&(a!=='-∞'||left!=='('))||(!r&&(!/^\+?∞$/.test(b)||right!==')'))||(l&&r&&cmp(l,r)>0))return false;
      pieces.push({l,r,lc:left==='[',rc:right===']'});
    }
    const ends=[...pieces,...expected].flatMap(i=>[i.l,i.r]).filter(v=>v!==null).sort(cmp);
    const values=ends.length?[sub(ends[0],1),...ends,...ends.slice(1).map((e,i)=>div(add(ends[i],e),2)),add(ends.at(-1),1)]:[q(0)];
    const contains=(parts,x)=>parts.some(i=>(i.l===null||truth(x,i.l,i.lc?'≥':'>'))&&(i.r===null||truth(x,i.r,i.rc?'≤':'<')));
    return values.every(x=>contains(pieces,x)===contains(expected,x));
  }
  function init(join){return {a:'-2',b:'3',opA:join==='and'?'≥':'<',opB:join==='and'?'<':'≥',join,x:'0',ma:1,mb:1,offset:1,prediction:'',msg:''};}
  const valid=v=>q(v)&&Math.abs(val(v))<=10;
  function act(s,k,v){
    if(['a','b','x'].includes(k))return valid(v)?{...s,[k]:str(v),msg:''}:{...s,msg:'range'};
    if(['opA','opB','join','prediction'].includes(k))return {...s,[k]:v,msg:''};
    if(k==='ma'||k==='mb')return {...s,[k]:Number(v),msg:''};
    if(k==='same')return {...s,b:s.a,msg:''};
    if(k==='test')return {...s,msg:'check'};
    return s;
  }
  const axis=G.frame(222,0,18);
  function timeline(s,u){
    let g='';
    const xr=(v)=>222+18*val(v);
    const line=(x,y,z,w,color,thick,dash='')=>'<line x1="'+x+'" x2="'+z+'" y1="'+y+'" y2="'+w+'" stroke="'+color+'" stroke-width="'+thick+'" stroke-dasharray="'+dash+'"/>';
    const dot=(v,y,closed,color)=>'<circle cx="'+xr(v)+'" cy="'+y+'" r="5" fill="'+(closed?color:C.paper)+'" stroke="'+color+'" stroke-width="2"/>';
    const anchor=(key,v,y,color)=>'<g role="button" tabindex="0" aria-label="'+key+'" data-lab-point="'+key+'" data-x="'+xr(v)+'" data-y="'+y+'" data-step="9" style="touch-action:none"><circle cx="'+xr(v)+'" cy="'+y+'" r="15" fill="transparent"/><path d="M '+(xr(v)-5)+' '+(y-14)+' h 10 l -5 8 z" fill="'+color+'"/></g>';
    const shade=(r,y,c)=>{
      const from=r.l===null?24:xr(r.l),to=r.r===null?420:xr(r.r);
      let ret=line(from,y,to,y,c,4);
      if(r.l===null)ret+='<path d="M 30 '+(y-4)+' l -7 4 7 4" fill="none" stroke="'+c+'" stroke-width="2"/>';
      if(r.r===null)ret+='<path d="M 414 '+(y-4)+' l 7 4 -7 4" fill="none" stroke="'+c+'" stroke-width="2"/>';
      if(r.l!==null)ret+=dot(r.l,y,r.lc,c);if(r.r!==null&&(r.l===null||!eq(r.l,r.r)))ret+=dot(r.r,y,r.rc,c);return ret;
    };
    for(const [i,y] of [55,112,169].entries()){
      g+=line(23,y,421,y,C.muted,1);
      for(let x=-10;x<=10;x++)g+=line(xr(x),y-2,xr(x),y+3,C.muted,1);
      g+='<text x="4" y="'+(y+4)+'" font-size="14">'+['A','B','S'][i]+'</text>';
    }
    for(let x=-10;x<=10;x+=2)g+='<text x="'+xr(x)+'" y="195" text-anchor="middle" font-size="12">'+x+'</text>';
    for(const [key,op,y,color] of [['a',s.opA,55,C.teal],['b',s.opB,112,C.blue]]){
      if(u.visible('rays'))g+=shade({l:op==='>'||op==='≥'?s[key]:null,r:op==='<'||op==='≤'?s[key]:null,lc:op==='≥',rc:op==='≤'},y,color);
      g+=anchor(key,s[key],y,color);
    }
    if(u.visible('combined'))for(const r of spans(s))g+=shade(r,169,C.purple);
    g+=line(xr(s.x),25,xr(s.x),165,C.orange,1,'4 3')+anchor('x',s.x,32,C.orange);
    return u.svg(g,b('兩條條件與解集共用數線尺度','Two constraints and the solution on aligned number lines'),444,204,'group');
  }
  function given(m,op,edge,c){const reverse={'<':'>','>':'<','≤':'≥','≥':'≤'};
    return T.expression([m,c],['x',''])+' '+(m<0?reverse[op]:op)+' '+str(add(mul(m,edge),c));}
  function model(join){return {title:join==='and'?b('找出共同的範圍','Find the shared region'):b('哪裏仍有缺口？','Where is the gap?'),initial:()=>init(join),act,
    move(s,key,p){return act(s,key,G.clamp(Math.round(axis.world(p)[0]*2)/2,-10,10));},
    render(s,u){
      let pic=u.math(T.fmt('A: '+given(s.ma,s.opA,s.a,1)+'　　 B: '+given(s.mb,s.opB,s.b,-1)))+timeline(s,u);
      if(u.visible('truth')){
        const yes=u.t('成立','true'),no=u.t('不成立','false');
        pic+=form(u,'truth','x = '+s.x+'　 A: '+(truth(s.x,s.a,s.opA)?yes:no)+'　B: '+(truth(s.x,s.b,s.opB)?yes:no));
      }
      if(u.visible('combined'))pic+=form(u,'combined','S = '+intervalText(spans(s)));
      let ctl=note(u,join==='and'?'移動探針，找一個能同時通過 A 和 B 的數。兩個端點重合時呢？':'把兩個端點拖至重合再交錯。哪個數兩邊都不接納？','Move the probe and slide the endpoints past each other. Which values satisfy '+(join==='and'?'both conditions?':'at least one condition?'))+
        u.select('join',b('連接詞','Connective'),s.join,[['and',b('及','and')],['or',b('或','or')]])+
        field('x',u.t('測試值 x','Test value x'),s.x)+
        u.select('prediction',b('預測 x 屬於解集嗎？','Predict membership'),s.prediction,[['',b('選擇','Choose')],['yes',b('屬於','Included')],['no',b('不屬於','Excluded')]])+u.button('test',b('核對預測','Test prediction'));
      for(const [key,end,op,m] of [['A','a','opA','ma'],['B','b','opB','mb']]){
        ctl+=row(field(end,u.t(key+' 邊界',key+' boundary'),s[end]),u.select(op,b(key+' 解的方向',key+' solution direction'),s[op],ops.map(o=>[o,o])),u.select(m,b(key+' 的 x 係數',key+' coefficient of x'),s[m],[-3,-1,1,2].map(v=>[String(v),String(v)])));
      }
      ctl+=row(u.button('same',b('使兩端點重合','Align endpoints')),rev(u,'truth','判斷個別條件','Test each condition'),rev(u,'rays','顯示兩條射線','Show individual rays'),rev(u,'combined','揭示合併解集','Reveal combined set'));
      if(s.msg==='range')ctl+=note(u,'請輸入 −10 至 10 的有理數。','Use a rational number from −10 to 10.');
      if(s.msg==='check'){
        const hit=accepts(s,s.x);ctl+=ev(u,'check',s.prediction===''?'先預測。':(s.prediction==='yes')===hit?'預測正確。':'分別把 x 代入 A 和 B，再檢查連接詞。',s.prediction===''?'Make a prediction first.':(s.prediction==='yes')===hit?'Prediction confirmed.':'Test x against A and B separately, then use the connective.');
      }
      return G.workspace(pic,ctl);
    }};}
  const triState=()=>({a:4,b:7,x:5});
  function tri(s){return s.x>Math.abs(s.a-s.b)&&s.x<s.a+s.b;}
  const rods={title:b('三根桿能否圍成三角形？','Will three rods form a triangle?'),initial:triState,act:(s,k,v)=>({...s,[k]:Number(v)}),
    move(s,k,p){return k==='x'?{...s,x:G.clamp(Math.round((p[0]-138)/15*4)/4,0,18)}:s;},
    render(s,u){
      const {a,b:B,x}=s, v=G.frame(138,162,15),A=[0,0],B0=[x,0],valid=tri(s);
      let tip,other;
      if(x>0 && Math.abs(a-B)<=x && x<=a+B){
        const foot=(a*a-B*B+x*x)/(2*x);tip=[foot,Math.sqrt(Math.max(0,a*a-foot*foot))];other=tip;
      }else if(x>=a+B){tip=[a,0];other=[x-B,0];}
      else {const sign=a>=B?1:-1;tip=[sign*a,0];other=[x+sign*B,0];}
      const body=G.line(v,A,B0,C.ink,3)+G.line(v,A,tip,C.teal,5)+G.line(v,B0,other,C.blue,4)+G.point(v,tip,C.teal,4)+G.mark(v,B0,'x',C.orange,'x',7);
      let pic=u.svg(body,b('兩支可轉動的桿及底邊','Two hinged rods and the base'),450,195,'group');
      if(u.visible('three'))pic+=form(u,'three',[[a,B,x],[a,x,B],[B,x,a]].map(([l,r,t])=>l+' + '+r+' > '+t+' '+(l+r>t?'✓':'✗')).join('　'));
      if(u.visible('bounds'))pic+=form(u,'bounds',Math.abs(a-B)+' < x < '+(a+B))+ev(u,'feasible',valid?'三邊能構成三角形。':'這三個長度無法圍成有面積的三角形。',valid?'The rods form a triangle.':'These three lengths cannot enclose a triangle of positive area.');
      return G.workspace(pic,note(u,'把底邊慢慢縮短或拉長。兩支桿在哪個位置剛好攤平？','Move the base endpoint in both directions. At which lengths do the rods just lie flat?')+
        u.range('a',['a','a'],a,1,8,.5)+u.range('b',['b','b'],B,1,8,.5)+u.range('x',b('第三邊 x','Third side x'),x,0,18,.25)+
        row(rev(u,'three','列出三個必要條件','Show three required comparisons'),rev(u,'bounds','檢查可行範圍','Check the feasible interval')));
    }};
  const order={title:b('預算與整數件數','Budget and whole packs'),initial:()=>({base:12,unit:7,low:40,high:75,n:4,strict:0}),
    act:(s,k,v)=>({...s,[k]:Number(v)}),
    render(s,u){
      const cost=s.base+s.n*s.unit,good=n=>(s.strict?s.base+n*s.unit>s.low:s.base+n*s.unit>=s.low)&&s.base+n*s.unit<=s.high;
      const max=Math.floor((s.high-s.base)/s.unit),min=Math.max(0,s.strict?Math.floor((s.low-s.base)/s.unit)+1:Math.ceil((s.low-s.base)/s.unit));
      let pic=u.math('HK$ '+s.base+' + '+s.n+' × '+s.unit+' = HK$ '+cost);
      if(u.visible('whole'))pic+=ev(u,'whole',max<min?'沒有可行件數。':'可行整數：'+min+' 至 '+max,max<min?'No feasible whole count.':'Admissible integers: '+min+' through '+max)+ev(u,'test',good(s.n)?'目前件數符合兩個限制。':'目前件數不符合限制。',good(s.n)?'This order meets both constraints.':'This order fails at least one constraint.');
      return G.workspace(pic,note(u,'固定運費，加上每件價格。改動最低消費及預算，看哪些整數件數可行。','Keep the delivery charge and unit price in view. Which whole pack counts satisfy the minimum spend and budget?')+
        u.range('base',b('運費（港元）','Delivery (HK$)'),s.base,0,20)+u.range('unit',b('每件（港元）','Unit price (HK$)'),s.unit,1,12)+u.range('low',b('最低消費','Minimum spend'),s.low,0,100)+u.range('high',b('預算','Budget'),s.high,0,120)+u.range('n',b('件數','Packs'),s.n,0,24)+u.select('strict',b('最低消費條件','Minimum condition'),s.strict,[['0','≥'],['1','>']])+rev(u,'whole','核對可行件數','Check feasible counts'));
    }};
  const titles=[b('以「及」連接的不等式','Inequalities connected by and'),b('以「或」連接的不等式','Inequalities connected by or'),b('複合不等式應用','Applications of compound inequalities')];
  const paths=['13.1-and','13.2-or','13.3-applications'];
  function practice(section,r,level){
    const rand=(a,b)=>G.integer(r,a,b);let prompt,fields,expected,solution;
    if(section===3){
      const a=rand(2,7),B=rand(2,9),base=rand(1,13),unit=rand(2,8),n=rand(1,5),k=rand(1,6),low=base+unit*n,high=base+unit*(n+k)+1;
      if(level===0){const x=T.pick(r,[Math.abs(a-B),a+B,(a+B+Math.abs(a-B))/2]);prompt=b('三根桿長 '+[a,B,x].join(', ')+'。若可圍成有面積三角形填 1，否則填 0。','Three rods measure '+[a,B,x].join(', ')+'. Enter 1 for a triangle of positive area, or 0 otherwise.');fields=[b('可行？','Feasible?')];expected=[tri({a,b:B,x})?1:0];solution=b('第三邊必須嚴格介乎 '+Math.abs(a-B)+' 和 '+(a+B)+'。','The third side must lie strictly between '+Math.abs(a-B)+' and '+(a+B)+'.');}
      else if(level===1){prompt=b('兩邊長 '+a+'、'+B+'，求第三邊可行的最小、最大整數長。','Two sides measure '+a+' and '+B+'. Find the smallest and largest admissible integer third side.');fields=[b('最小','Smallest'),b('最大','Largest')];expected=[Math.abs(a-B)+1,a+B-1];solution=b('排除攤平時的兩個端點。','Exclude the two endpoints where the rods lie flat.');}
      else {prompt=b('固定運費 HK$'+base+'，每包 HK$'+unit+'。總額須大於 HK$'+low+' 且不超過 HK$'+high+'。列出最少及最多整包數。','Delivery costs HK$'+base+' plus HK$'+unit+' per pack. Spend over HK$'+low+' and at most HK$'+high+'. Give the least and greatest whole counts.');fields=[b('最少','Least'),b('最多','Greatest')];expected=[n+1,n+k];solution=b('逐包核對總額；等於最低消費時仍未達標。','Check whole-pack costs; equality at the minimum is excluded.');}
    }else{
      const join=section===1?'and':'or',s=init(join==='and'?'and':'or');s.a=str(div(rand(-8,6),T.pick(r,[1,2])));s.b=r()<.2?s.a:str(div(rand(-6,8),T.pick(r,[1,2])));s.opA=T.pick(r,ops);s.opB=T.pick(r,ops);
      const expression=given(level?T.pick(r,[-3,-1,2]):1,s.opA,s.a,0)+' '+(join==='and'?'∧':'∨')+' '+given(level?T.pick(r,[-2,1,3]):1,s.opB,s.b,0), x=T.pick(r,[s.a,s.b,rand(-4,4)]);
      if(level===0){prompt=b(expression+'。x = '+x+' 時，各式及整體是否成立？成立填 1，否則填 0。',expression+'. At x = '+x+', give each truth value and the combined result (1 true, 0 false).');fields=[['A','A'],['B','B'],b('整體','Combined')];expected=[+truth(x,s.a,s.opA),+truth(x,s.b,s.opB),+accepts(s,x)];}
      else if(level===1){const solutionSet=spans(s),answer=intervalText(solutionSet);
        prompt=b(expression+'。用區間表示完整解集。','Express the complete solution set in interval notation: '+expression);
        return {prompt,fields:[b('解集（可輸入 inf、U、empty）','Solution set (inf, U, empty accepted)')],answer:[answer],
          grade:v=>Array.isArray(v)&&v.length===1&&intervalMatches(v[0],solutionSet),
          hint:b('用圓括號排除端點，方括號包括端點；分離的區間用 U 連接。','Use parentheses for excluded endpoints, square brackets for included endpoints and U for union.'),
          solution:b('實數解集為 '+answer+'。','The real solution set is '+answer+'.')};}
      else {const L=rand(-9,-4),H=rand(4,9),vals=Array.from({length:H-L+1},(_,i)=>i+L).filter(v=>accepts(s,v));
        prompt=b(expression+'，且 '+L+' ≤ x ≤ '+H+'，x 為整數。求解的個數及總和。',expression+', with integer x between '+L+' and '+H+' inclusive. Find the number and sum of the solutions.');fields=[b('個數','Count'),b('總和','Sum')];expected=[vals.length,vals.reduce((a,b)=>a+b,0)];}
      solution=b('合併後的實數解集是 '+intervalText(spans(s))+'。','The combined real solution set is '+intervalText(spans(s))+'.');
    }
    return {prompt,fields,answer:expected,grade:v=>Array.isArray(v)&&v.length===expected.length&&expected.every((x,i)=>eq(v[i],x)),solution,hint:section===3?b('先測試邊界，並核對數量能否取非整數。','Test the boundaries and check whether the quantity must be whole.'):b('分別代入兩條不等式，再使用題目的連接詞。','Test the two inequalities separately, then use the connective.')};
  }
  const sections=titles.map((title,i)=>({number:i+1,path:paths[i],title,modules:i===2?[rods,order]:[model(i===0?'and':'or')],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s5||={};root.FormLabs.s5[13]={sections,chapterMock:(r=Math.random)=>[[1,0],[1,2],[2,1],[2,2],[3,1],[3,2]].map(([n,l])=>({source:'upper',info:{section:'13.'+n,topic:titles[n-1]},q:practice(n,r,l)}))};
  if(typeof module!=='undefined'&&module.exports)module.exports={accepts,spans,intervalText,act,init,tri,practice};
})(globalThis);
