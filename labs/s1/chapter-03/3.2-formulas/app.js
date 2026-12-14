(() => {
  'use strict';
  const {lesson,T}=S1FoundationUI, R=MathRenderer, M=SubstitutionModel;
  const host=document.createElement('section');
  host.className='lab-panel lab-workspace foundation-model substitution';
  lesson.append(host);
  const modes={
    poly:['同一字母，兩個位置','One letter, two places'],dual:['兩個變數','Two variables'],
    grid:['長方形與公式','Rectangle and formula'],temperature:['華氏與攝氏','Two temperature scales'],
    square:['正方形周界','Perimeter of a square'],triangle:['三角形面積','Area of a triangle'],
    speed:['速率','Speed'],index:['分母的平方','A squared denominator'],
    prices:['兩種單價','Two prices'],ribbon:['兩段長度','Two lengths']
  };
  const v=R.variable, frac=R.fraction, sq=t=>R.power(t,2);
  const number=x=>String(x).replace('-','−');
  const exact=f=>R.number(...f.map(Number));
  const wrap=x=>x<0?'('+number(x)+')':number(x);
  const btn=(name,label,attrs='')=>'<button type="button" data-model="'+name+'" '+attrs+'>'+label+'</button>';
  const pressed=on=>'aria-pressed="'+on+'"';
  const line=(html,cls='')=>'<div class="math sub-line '+cls+'">'+html+'</div>';
  const hint=html=>'<p class="sub-hint">'+html+'</p>';
  const modesWithCosts=['prices','ribbon'];
  let mode='poly', s=M.initial(), past=[],future=[],parts=false,answer=false,compare=false;
  let pick=null,error=null,drag=null,typing=null,suppress=false;
  const controls=(k,label,unit='')=>{
    const [min,max,step=1]=M.bounds[k];
    return '<label class="sub-field"><span>'+label+'</span><input type="range" data-parameter="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+s[k]+'">'+
      '<strong>'+number(s[k])+unit+'</strong></label>';
  };
  function head(){
    const options=Object.entries(modes).map(([key,labels])=>'<option value="'+key+'" '+(key===mode?'selected':'')+'>'+T(...labels)+'</option>');
    return '<div class="sub-head" data-classroom-activity="'+mode+'"><select data-parameter="mode" aria-label="'+T('活動','Activity')+'">'+options.join('')+
      '</select><div class="sub-row">'+btn('undo',T('復原','Undo'),past.length?'':'disabled')+btn('redo',T('重做','Redo'),future.length?'':'disabled')+
      btn('reset',T('重設','Reset'))+'</div></div>';
  }
  function reveals(z,e){
    return '<div class="sub-row">'+btn('parts',T(z,e),pressed(parts))+
      btn(answer?'conceal':'reveal',answer?T('收起結果','Hide result'):T('揭示結果','Show result'),'class="primary"')+'</div>';
  }
  const solution=html=>'<div class="info" aria-live="polite">'+html+'</div>';
  const definitions={
    poly:['y',['x','a']],dual:['y',['x','a'],['b','other']],
    square:['P',['l','side','cm']],triangle:['A',['b','base','cm'],['h','alt','cm']],
    speed:['v',['d','distance','m'],['t','time','s']],index:['I',['m','mass','kg'],['h','height','m']],
    prices:['C',['x','count1'],['y','count2']],ribbon:['L',['x','count1'],['y','count2']]
  };
  const given=()=>definitions[mode].slice(1);
  function slot(key,letter,repeat=false){
    const first=key==='a'&&!repeat?'formula-zone':'slot:'+key,filled=s.placed.includes(key);
    return btn(first,v(letter),'class="sub-slot'+(filled?' filled':'')+'" data-receiver="'+key+'" aria-label="'+T('代入或取回 '+letter,'Place or remove '+letter)+'"');
  }
  function original(){
    const target=definitions[mode][0], vars=given().map(([letter,key])=>slot(key,letter));
    const constant=n=>'<span class="sub-constant" data-receiver="constant">'+n+'</span>';
    const [x,b]=vars;
    const formula={
      poly:()=>constant(2)+sq(x)+' + '+constant(3)+slot('a','x',true)+' + '+constant(s.b),
      dual:()=>constant(2)+sq(x)+' + '+constant(3)+slot('a','x',true)+' + '+b,
      square:()=>constant(4)+x,triangle:()=>frac(x+b,2),
      speed:()=>frac(x,b),index:()=>frac(x,sq(b)),prices:()=>(s.price1===1?'':constant(s.price1))+x+' + '+(s.price2===1?'':constant(s.price2))+b
    };
    return line('<span class="sub-constant" data-receiver="unknown">'+v(target)+'</span> = '+(formula[mode]||formula.prices)(),'sub-source');
  }
  function substituted(all){
    const [x,b]=given().map(([letter,key])=>{
      if(!all&&!s.placed.includes(key))return {text:v(letter),times:''};
      const text='('+number(s[key])+')';
      const value=s.placed.includes(key)?
        btn('take:'+key,text,'class="sub-used" data-object="take:'+key+'" aria-label="'+T('取回 '+letter,'Return '+letter)+'"'):text;
      return {text:value,times:' × '};
    });
    const expr={
      poly:()=>2+x.times+sq(x.text)+' + 3'+x.times+x.text+' + '+s.b,
      dual:()=>2+x.times+sq(x.text)+' + 3'+x.times+x.text+' + '+b.text,
      square:()=>4+x.times+x.text,triangle:()=>frac(x.text+' × '+b.text,2),
      speed:()=>frac(x.text,b.text),index:()=>frac(x.text,sq(b.text)),
      prices:()=>(s.price1===1&&!x.times?'':s.price1)+x.times+x.text+' + '+(s.price2===1&&!b.times?'':s.price2)+b.times+b.text
    };
    return line(v(definitions[mode][0])+' = '+(expr[mode]||expr.prices)(),'sub-work');
  }
  function tray(){
    const cards=given().map(([letter,key,unit])=>btn('card:'+key,v(letter)+' = '+number(s[key])+(unit?' '+unit:''),
      'class="sub-card math" data-object="card:'+key+'" '+pressed(key===pick)));
    return '<div class="sub-tray" data-receiver="tray">'+cards.join('')+'</div>';
  }
  function partsOf(model){
    const [a,b]=model.parts.map(exact);
    const content={
      poly:()=>model.parts.map(([n,d],i)=>i?(n<0?' − ':' + ')+exact([n<0?-n:n,d]):exact([n,d])).join(''),
      square:()=>a+' × '+b,triangle:()=>frac(a,b),speed:()=>frac(a,b),
      // A height entered in tenths gives an exact hundredth. Keep a single
      // fraction bar so that e.g. 36 over 1.44 has an unambiguous denominator.
      index:()=>frac(a,Number(model.parts[1][0]*100n/model.parts[1][1])/100),
      prices:()=>a+' + '+b
    };
    return line(v(definitions[mode][0])+' = '+(mode==='dual'?content.poly:content[mode]||content.prices)(),'sub-parts');
  }
  function geometry(){
    const square=mode==='square',h=22*(square?s.side:s.alt),w=22*(square?s.side:s.base);
    const x=180-w/2,y=32+h;
    const shape=square?'<rect x="'+x+'" y="32" width="'+w+'" height="'+w+'"/>':
      '<path d="M'+x+' '+y+'h'+w+'L180 32Z"/><path d="M180 32V'+y+'h7v-7h-7" fill="none" stroke="#6846a0"/>';
    const label=(X,Y,t)=>'<text x="'+X+'" y="'+Y+'" text-anchor="middle" class="math-label" font-size="21">'+t+' cm</text>';
    return '<svg class="sub-shape" viewBox="0 0 360 '+(y+38)+'" aria-hidden="true"><g fill="#bee2db" stroke="#0d7068" stroke-width="2">'+shape+
      '</g>'+label(180,y+26,(square?'l = '+s.side:'b = '+s.base))+(square?'':label(180,21,'h = '+s.alt))+'</svg>';
  }
  function stacks(){
    function group(j,letter){
      const units=Array.from({length:s['count'+j]},()=>'<i></i>').join('');
      const label=mode==='prices'?'$'+s['price'+j]:s['price'+j]+' cm';
      return '<div class="sub-stack"><span class="math">'+v(letter)+'</span><span>'+label+'</span><span class="sub-tiles">'+(units||'0')+'</span></div>';
    }
    return '<div class="sub-stackpair">'+group(1,'x')+group(2,'y')+'</div>';
  }
  function substitution(){
    const model=M.calculate(mode,s);
    const prompt={
      poly:['把 x 改成相反數，哪一項會變號？','If x changes sign, which term changes sign?'],
      dual:['只換 b 的值，哪些項保持不變？','Which terms stay fixed when only b changes?'],
      square:['邊長加倍，周界怎樣變？','What happens to the perimeter when the side doubles?'],
      triangle:['底不變，高加倍，面積會怎樣變？','Keep the base fixed. What if the height doubles?'],
      speed:['同一段路，時間減半，速率怎樣變？','What if the same trip takes half the time?'],
      index:['虛構例子中，分母的哪個量要平方？','Which quantity is squared in this fictional example?'],
      prices:['買這兩款貼紙，預算足夠嗎？','Will the budget cover both kinds of stickers?'],
      ribbon:['只把第一種帶的段數加倍，總長也加倍嗎？','If only x doubles, does the total length double?']
    };
    const unit={square:' cm',triangle:' cm²',speed:' m/s',ribbon:' cm',index:' kg/m²'}[mode]||'';
    const extra=mode==='prices'?'<div class="sub-budget">'+T('預算','Budget')+' $'+s.budget+
      (s.budget===Number(model.total[0])?T('，剛好足夠。',' is exactly enough.'):s.budget>Number(model.total[0])?T('，足夠。',' is enough.'):T('，不足。',' is not enough.'))+'</div>':'';
    const teaching=parts||answer;
    const showLine=s.placed.length;
    const board=(['square','triangle'].includes(mode)?geometry():'')+(modesWithCosts.includes(mode)?stacks():'')+
      original()+(showLine?substituted(false):'')+tray()+hint(T('把值卡拖到相同字母，拖回卡槽可取回。','Drag to the matching letter. Drag the value back to return it.'))+
      (teaching&&s.placed.length<given().length?hint(T('完整示範','Full example'))+substituted(true):'')+
      (parts?partsOf(model):'');
    const fields=given().map(([letter,key,unit])=>controls(key,v(letter),unit?' '+unit:'')).join('')+
      (mode==='poly'?controls('b',T('常數','Constant')):'')+
      (modesWithCosts.includes(mode)?controls('price1',mode==='prices'?T('第一種單價','First price'):T('第一種段長','First length'))+
        controls('price2',mode==='prices'?T('第二種單價','Second price'):T('第二種段長','Second length')):'')+
      (mode==='prices'?controls('budget',T('預算','Budget')):'');
    return [board,'<h2>'+T(...prompt[mode])+'</h2>'+fields+reveals('分項計算','Evaluate parts')+
      (answer?solution(line(v(definitions[mode][0])+' = '+(mode==='prices'?'$':'')+exact(model.total)+unit)+extra):'')];
  }
  function grid(){
    const model=M.calculate(mode,s),{length:l,width:w,row}=s;
    const X=46,Y=30,u=23;
    const cells=M.cells(s).map(([i,j])=>'<rect data-cell="'+i+','+j+'" x="'+(X+i*u)+'" y="'+(Y+j*u)+'" width="'+u+'" height="'+u+'" fill="'+
      (j===row?'#f4cd89':(Math.floor(i/4)+Math.floor(j/3))%2?'#cdece6':'#a6dcd3')+'" stroke="white"/>').join('');
    const guide=(k,x,y,icon,label)=>btn('drag:'+k,icon,'class="sub-grip" data-handle="'+k+'" style="left:'+x/4+'%;top:'+y/3.8+'%" aria-label="'+label+'"');
    const text=(x,y,t)=>'<text x="'+x+'" y="'+y+'" class="math-label" font-size="20" text-anchor="middle">'+t+'</text>';
    // Uniform coordinate scale. The handles sit outside the grid to keep a 1×1 rectangle usable.
    const picture='<div class="sub-grid"><svg viewBox="0 0 400 380" aria-hidden="true"><defs><pattern id="sub-cells" patternUnits="userSpaceOnUse" width="23" height="23" x="'+X+'" y="'+Y+'"><path d="M23 0H0V23" stroke="#cadfdb" fill="none"/></pattern></defs>'+
      '<rect x="'+X+'" y="'+Y+'" width="276" height="276" fill="url(#sub-cells)" stroke="#cadfdb"/>'+cells+
      '<rect x="'+X+'" y="'+Y+'" width="'+l*u+'" height="'+w*u+'" fill="none" stroke="#09685f" stroke-width="2"/>'+
      (parts&&l%4===0&&w%3===0?Array.from({length:l*w/12},(_,i)=>'<rect x="'+(X+i%(l/4)*4*u)+'" y="'+(Y+Math.floor(i/(l/4))*3*u)+'" width="92" height="69" stroke="#094b48" fill="none" stroke-width="2"/>').join(''):'')+
      text(Math.max(75,X+l*u/2),21,'l = '+l+' cm')+
      '<text transform="translate(31 '+Math.max(76,Y+w*u/2)+') rotate(-90)" class="math-label" font-size="20" text-anchor="middle">w = '+w+' cm</text>'+
      '<rect data-handle="row" x="'+X+'" y="'+Y+'" width="'+l*u+'" height="'+w*u+'" fill="transparent"/></svg>'+
      guide('length',X+l*u+37,Y+w*u/2,'↔',T('改變長','Change length'))+
      guide('width',X+l*u/2,Y+w*u+37,'↕',T('改變寬','Change width'))+
      guide('both',X+l*u+37,Y+w*u+37,'↘',T('改變長和寬','Change both dimensions'))+'</div>';
    const product=s.swapped?v('w')+v('l'):v('l')+v('w');
    const A=btn('join',v('A'),'class="sub-factor" data-object="A" data-receiver="A"');
    const factors=btn('swap',product,'class="sub-factor" data-object="lw" data-receiver="lw"');
    const connector=btn('join',s.joined?'=':'□','class="sub-link" data-receiver="join" aria-label="'+T('連起或拆開','Connect or separate')+'"');
    const builder='<div class="sub-builder math">'+(s.reversed?factors+connector+A:A+connector+factors)+'</div>';
    const relation=s.reversed?product+' = '+v('A'):v('A')+' = '+product;
    const equation=parts?line(T('每行','Per row')+' '+l+' × '+w+' '+T('行','rows')):'';
    const tools='<h2>'+T('只拉長，跟長和寬一起加倍，面積一樣嗎？','Double the length alone, then both sides. Is the area the same?')+'</h2>'+
      controls('length',v('l'),' cm')+controls('width',v('w'),' cm')+
      builder+hint(T('把 A 拖到乘積上。點乘積交換因數。','Drag A onto the product. Tap the product to swap factors.'))+
      '<div class="sub-row">'+btn('reverse',T('左右對調','Swap sides'))+btn('compare',T('哪個是公式？','Which is a formula?'),pressed(compare))+'</div>'+
      reveals('標記行列','Mark rows')+(answer?solution(line(relation)+line(v('A')+' = '+(s.swapped?w+' × '+l:l+' × '+w)+' = '+exact(model.total)+' cm²')):'');
    const compareRows=compare?'<div class="sub-examples">'+line(l+' × '+w+' = '+exact(model.total)+'　'+T('算術等式','Numerical equality'))+
      line(product+'　'+T('代數式','Expression'))+line(relation+'　'+T('公式','Formula'))+
      hint(T('公式把可變的量連起來。','A formula relates variable quantities.'))+'</div>':'';
    return [picture+hint(T('拖動方格選一行，或按箭嘴改長寬。','Drag across the grid to select a row. Move the arrows to resize.'))+
      btn('row',row===null?T('選一行','Select a row'):T('第 '+(row+1)+' 行','Row '+(row+1)))+equation+compareRows,tools];
  }
  function temperature(){
    const {total,delta}=M.calculate(mode,s);
    const Y=f=>44+300*M.fractionHeight(f);
    const stroke=(x1,y1,x2,y2,attrs='')=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" '+attrs+'/>';
    const text=(x,y,t,align='middle')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+align+'" class="math-label">'+t+'</text>';
    let ticks='';
    for(let f=-100;f<=200;f+=5){
      const big=f%50===0;
      ticks+=stroke(big?125:135,Y(f),146,Y(f))+(big?text(117,Y(f)+6,number(f),'end'):'');
    }
    for(let c=-70;c<=90;c+=5){
      const big=c%20===0, y=Y(32+c*9/5);
      ticks+=stroke(254,y,big?275:265,y)+(big&&(answer||(parts&&!c))?text(283,y+6,number(c),'start'):'');
    }
    const gauge='<div class="sub-thermo"><svg viewBox="0 0 400 386" aria-hidden="true">'+
      '<g font-size="20" fill="#183646">'+text(145,28,'°F')+text(255,28,'°C')+'</g>'+
      '<g stroke="#0c6a62" stroke-width="4">'+stroke(146,44,146,344)+stroke(254,44,254,344)+'</g>'+
      '<g stroke="#566c77" fill="#173946" font-size="18"><g class="sub-ticks">'+ticks+'</g></g>'+
      ((parts||answer)?'<g stroke="#915015" stroke-width="2" stroke-dasharray="5 4">'+stroke(146,Y(0),254,Y(0))+stroke(146,Y(32),254,Y(32))+'</g>':'')+
      '<g stroke="#0b675e" stroke-width="3">'+stroke(140,Y(s.F),260,Y(s.F))+'</g>'+
      '<rect x="86" y="43" width="220" height="302" fill="transparent" data-handle="track"/></svg>'+
      btn('marker',number(s.F)+'°F','class="sub-marker math" data-handle="F" style="top:'+Y(s.F)/3.86+'%" aria-label="'+T('移動華氏讀數','Move Fahrenheit reading')+'"')+'</div>';
    const result=exact(total)+(total[1]===1n?'':' ≈ '+number((Number(total[0])/Number(total[1])).toFixed(2)));
    const formula=line(v('C')+' = '+frac('5('+v('F')+' − 32)',9),'sub-formula');
    const field='<label class="sub-input">'+T('華氏溫度','Fahrenheit')+'<input type="number" id="fahrenheit" data-parameter="F" min="-100" max="200" step="1" value="'+s.F+'">°F</label>';
    const substitution=line(v('C')+' = '+frac('5 × ['+wrap(s.F)+' − 32]',9))+line(' = '+frac('5 × '+wrap(delta),9));
    const work=(parts||answer?hint('32 °F ↔ 0 °C')+substitution:'')+(answer?solution(line(v('C')+' = '+result+' °C')):'');
    return [gauge+hint(T('上下拖動讀數，觀察同一高度的兩個刻度。','Drag the reading. Compare both scales at the same height.')),
      '<h2>'+T('華氏大於零，攝氏也一定大於零嗎？','Must a positive Fahrenheit reading also be positive in Celsius?')+'</h2>'+
      formula+field+'<div data-alert role="status"></div>'+reveals('標記零位及差','Show zeros and offset')+'<div id="work">'+work+'</div>'];
  }
  function render(){
    const focus=document.activeElement?.dataset;
    const [paper,tools]=mode==='temperature'?temperature():mode==='grid'?grid():substitution();
    host.innerHTML=head()+'<div class="sub-layout"><div class="sub-paper">'+paper+
      (error?'<div class="sub-error" role="status">'+T(...error)+'</div>':'')+'</div><div class="sub-tools">'+tools+'</div></div>';
    if(focus?.model)host.querySelector('[data-model="'+focus.model+'"]')?.focus({preventScroll:true});
    else if(focus?.parameter)host.querySelector('[data-parameter="'+focus.parameter+'"]')?.focus({preventScroll:true});
  }
  const memory=prior=>{
    past.push(prior);if(past.length>80)past.shift();future=[];
  };
  function change(patch){
    const next={...s,...patch};if(next.row>=next.width)next.row=next.width-1;
    if(JSON.stringify(s)!==JSON.stringify(next))memory(s);
    s=next;error=pick=null;render();
  }
  function reset(next){
    mode=next;s={...s,placed:[],row:null,joined:false,reversed:false,swapped:false};
    past=[];future=[];pick=error=typing=null;parts=answer=compare=false;render();
  }
  function place(key,on){
    const placed=s.placed.filter(k=>k!==key);
    if(on)placed.push(key);
    return change({placed});
  }
  function reject(to){
    error=to==='unknown'?['等號左邊是所求的量。','The left side is the quantity we seek.']:
      to==='constant'?['這個數已給定，只替換字母。','That number is fixed. Substitute for a letter.']:
      ['對照值卡上的字母，再試一次。','Match the letter on the value card.'];
    pick=null;render();
  }
  function drop(from,to){
    const [action,key]=from.split(':');
    if(action==='take'){if(to==='tray')place(key,false);return;}
    if(action==='card'){if(to===key)place(key,true);else if(to!=='tray')reject(to);return;}
    if(to==='join'||(to!==from&&['A','lw'].includes(to)))change({joined:true});
  }
  host.addEventListener('click',e=>{
    if(suppress&&e.detail){suppress=false;return;}
    const action=e.target.closest('[data-model]')?.dataset.model;
    if(!action||drag)return;
    const [k,key]=action.split(':');
    if(k==='reset'){s=M.initial();return reset('poly');}
    if(k==='undo'||k==='redo'){
      const [from,to]=k==='undo'?[past,future]:[future,past];
      if(!from.length)return;
      to.push(s);s=from.pop();pick=error=null;render();return;
    }
    if(k==='slot'||k==='formula-zone'){
      const field=key||'a';
      if(pick&&pick!==field)return reject(field);
      return place(field,pick!==null||!s.placed.includes(field));
    }
    if(k==='card'){pick=pick===key?null:key;error=null;}
    if(k==='take')return place(key,false);
    if(k==='join')return change({joined:!s.joined});
    if(k==='swap')return change({swapped:!s.swapped});
    if(k==='reverse')return change({reversed:!s.reversed});
    if(k==='row')return change({row:s.row===null?0:(s.row+1)%s.width});
    if(k==='compare')compare=!compare;
    if(k==='parts')parts=!parts;
    if(k==='reveal'||k==='conceal')answer=k==='reveal';
    render();
  });
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function assign(key,value){
    const [min,max,step=1]=M.bounds[key];
    const n=clamp(Math.round(value/step)*step,min,max);
    return +n.toFixed(2);
  }
  host.addEventListener('input',e=>{
    const input=e.target,key=input.dataset.parameter;
    if(!key||drag)return;
    if(key==='mode')return reset(input.value);
    const value=input.valueAsNumber;
    if(key==='F'){
      if(!M.valid('F',value)){
        input.setAttribute('aria-invalid','true');
        host.querySelector('[data-alert]').textContent=T('請輸入 −100 至 200 的整數。圖中保留上次讀數 '+number(s.F)+' °F。','Enter an integer from −100 through 200. The scale keeps the last reading of '+number(s.F)+' °F.');
        host.querySelector('#work').hidden=true;
        host.querySelectorAll('.sub-tools button').forEach(button=>{button.disabled=true;});
        return;
      }
      if(!typing){memory(s);typing=true;}
      s={...s,F:value};error=null;
      const parent=input.parentElement;
      render();
      host.querySelector('.sub-input').replaceWith(parent);
      input.removeAttribute('aria-invalid');input.focus({preventScroll:true});typing=true;
      return;
    }
    if(M.valid(key,value)&&value!==s[key])change({[key]:value});
  });
  host.addEventListener('focusout',e=>{if(e.target.id==='fahrenheit')typing=null;});
  host.addEventListener('keydown',e=>{
    const key=e.target.dataset.handle;
    if(!key||drag)return;
    let inc=({ArrowUp:1,ArrowRight:1,ArrowDown:-1,ArrowLeft:-1})[e.key];
    if(!inc)return;
    e.preventDefault();
    const field=key==='both'?(['ArrowUp','ArrowDown'].includes(e.key)?'width':'length'):key;
    if(field==='width'&&['ArrowUp','ArrowDown'].includes(e.key))inc*=-1;
    change({[field]:assign(field,s[field]+inc)});
  });
  function point(e){
    const {key,before,box,x,y}=drag;
    const dx=(e.clientX-x)/box.width,dy=(e.clientY-y)/box.height;
    const patch={};
    if(key==='track'||key==='F'){
      patch.F=assign('F',key==='track'?244-(e.clientY-box.top)*386/box.height:before.F-dy*386);
    }else if(key==='row'){
      patch.row=clamp(Math.floor(((e.clientY-box.top)*380/box.height-30)/23),0,before.width-1);
    }else if(drag.range){
      const [min,max]=M.bounds[key];
      patch[key]=assign(key,min+(max-min)*(e.clientX-box.left-8)/(box.width-16));
    }else{
      if(key!=='width')patch.length=assign('length',before.length+dx*400/23);
      if(key!=='length')patch.width=assign('width',before.width+dy*380/23);
    }
    if(patch.width&&before.row>=patch.width)patch.row=patch.width-1;
    s={...before,...patch};error=null;render();
  }
  host.addEventListener('pointerdown',e=>{
    if(drag||!e.isPrimary||e.button!==0)return;
    suppress=false;
    const src=e.target.closest('[data-object],[data-handle],input[type="range"]');
    if(!src)return;
    const range=src.type==='range', key=range?src.dataset.parameter:src.dataset.handle;
    const surface=src.closest('.sub-grid,.sub-thermo')||src;
    drag={id:e.pointerId,key,range,source:src.dataset.object,el:src,x:e.clientX,y:e.clientY,before:s,box:surface.getBoundingClientRect()};
    if(drag.source)src.setPointerCapture(e.pointerId);
    else{
      e.preventDefault();host.setPointerCapture(e.pointerId);
      if(range||key==='track'||key==='row')point(e);
    }
  });
  const hit=e=>document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-receiver]');
  host.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    if(!drag.source)return point(e);
    if(!drag.ghost){
      if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6)return;
      host.setPointerCapture(e.pointerId);
      drag.ghost=document.createElement('span');drag.ghost.className='drag-ghost math';
      drag.ghost.innerHTML=drag.el.innerHTML;document.body.append(drag.ghost);
      drag.el.classList.add('drag-source');
    }
    drag.ghost.style.left=e.clientX+'px';drag.ghost.style.top=e.clientY+'px';
    drag.target?.classList.remove('drop-active');
    drag.target=hit(e);drag.target?.classList.add('drop-active');
  });
  function stop(){
    const current=drag;drag=null;
    current.ghost?.remove();current.el.classList.remove('drag-source');current.target?.classList.remove('drop-active');
    if(host.hasPointerCapture(current.id))host.releasePointerCapture(current.id);
    return current;
  }
  function cancel(){
    if(!drag)return;
    s=stop().before;suppress=true;render();
  }
  host.addEventListener('pointerup',e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.source){
      const d=stop();
      if(!d.ghost)return;
      suppress=true;
      const target=hit(e);
      if(target&&host.contains(target))drop(d.source,target.dataset.receiver);
      return;
    }
    const {box}=drag;
    if(e.clientX<box.left-28||e.clientX>box.right+28||e.clientY<box.top-28||e.clientY>box.bottom+28)return cancel();
    point(e);
    const before=stop().before;suppress=true;
    if(JSON.stringify(before)!==JSON.stringify(s))memory(before);
    render();
  });
  for(const event of ['pointercancel','lostpointercapture'])host.addEventListener(event,e=>{
    if(e.pointerId===drag?.id&&(event==='pointercancel'||e.target===host))cancel();
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&drag){e.preventDefault();cancel();}
  },true);
  document.addEventListener('foundation-language',()=>{cancel();render();});
  render();
})();
