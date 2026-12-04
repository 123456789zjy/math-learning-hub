(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers;
  const bi=(zh,en)=>[zh,en];
  const t=(u,text)=>u.escape(u.t(...text));
  const note=(u,text)=>'<p class="lab-caption">'+t(u,text)+'</p>';
  const result=(k,body)=>'<div data-lab-result data-probability="'+k+'">'+body+'</div>';
  const show=(u,k,zh,en)=>u.reveal(k,bi(zh,en),bi('收起'+zh,'Hide '+en));
  const select=(u,...args)=>u.select(...args).replace('<label>','<label class="prob-select">');
  const row=(...a)=>G.actions(a.join(''));
  const stages={impossible:bi('不可能','Impossible'),possible:bi('可能但未必','Possible but uncertain'),certain:bi('必然','Certain')};
  const star=bi('星形','Star'),plain=bi('圓形','Circle'),pouches=['A','B'];
  const sample=(stars,other)=>Array(stars).fill(true).concat(Array(other).fill(false));
  const counts=tiles=>({n:tiles.length,stars:tiles.filter(x=>x.star).length});
  function classify({stars,n}){return !n?'empty':!stars?'impossible':stars===n?'certain':'possible';}
  function compare(a,b){return a.n&&b.n?Math.sign(a.stars*b.n-b.stars*a.n):null;}
  function entries(a,b){return [a,b].flatMap((bag,i)=>bag.map((star,j)=>({id:pouches[i]+(j+1),bag:pouches[i],star})));}
  const bagView=(s,bag)=>s.tiles.filter(x=>x.bag===bag);
  function start(a=sample(1,7),b=sample(7,1)){
    return {tiles:entries(a,b),selected:null,event:'A',placement:{A:'',B:''},pin:null,trials:[]};
  }
  const place=(s,bag,stage)=>pouches.includes(bag)&&Object.hasOwn(stages,stage)?{...s,event:bag,placement:{...s.placement,[bag]:stage}}:s;
  function validDrop(s,from,to){
    if(from==='event-A'||from==='event-B')return Object.hasOwn(stages,to);
    return pouches.includes(to)&&s.tiles.some(tile=>tile.id===from&&tile.bag!==to);
  }
  function relocate(s,id,bag){
    if(!validDrop(s,id,bag))return s;
    return {...s,selected:id,tiles:s.tiles.map(p=>p.id===id?{...p,bag}:p),trials:[]};
  }
  function draw(s,random=Math.random){
    const bag=bagView(s,s.event);
    if(!bag.length)return s;
    const tile=bag[G.integer(random,0,bag.length-1)];
    return {...s,trials:[...s.trials,{bag:s.event,id:tile.id,star:tile.star}].slice(-12)};
  }
  function tileButton(u,x,s,on){
    const label=x.id+' · '+u.t(...(x.star?star:plain));
    return '<button type="button" data-object="'+x.id+'" data-lab-action="pick" data-value="'+x.id+'" aria-pressed="'+(x.id===s.selected)+'" aria-label="'+u.escape(label)+'" class="chance-tile'+(on?' favourable':'')+'"><span aria-hidden="true">'+(x.star?'★':'●')+'</span><small>'+x.id+'</small></button>';
  }
  function pouch(u,s,id){
    const tiles=bagView(s,id);
    return '<fieldset data-receiver="'+id+'" class="chance-pouch"><legend>'+u.escape(u.t('袋 '+id,'Pouch '+id))+'</legend><div class="chance-tiles">'+tiles.map(x=>tileButton(u,x,s,u.visible('favour')&&x.star)).join('')+
      (tiles.length?'':note(u,bi('空袋','Empty pouch')))+'</div></fieldset>';
  }
  const chance={
    title:bi('兩袋抽星形','Stars in two pouches'),fragment:'chance-pouches',initial:start,canDrop:validDrop,
    act(s,k,v){
      if(k==='pick'&&s.tiles.some(x=>x.id===v))return {...s,selected:v};
      if(k==='flip'&&s.selected)return {...s,tiles:s.tiles.map(x=>x.id===s.selected?{...x,star:!x.star}:x),trials:[]};
      if(k==='transfer')return relocate(s,s.selected,v);
      if(k==='event'&&pouches.includes(v))return {...s,event:v};
      if(k==='pin')return {...s,pin:{bag:s.event,...counts(bagView(s,s.event))}};
      if(k==='place')return place(s,s.event,v);
      if(k==='draw')return draw(s);
      if(k==='drop'){
        const [id,target]=String(v).split('|');
        return id.startsWith('event-')?place(s,id.slice(-1),target):relocate(s,id,target);
      }
      if(k==='case'){
        if(v==='equal')return start(sample(1,1),sample(4,4));
        if(v==='raw')return start(sample(2,1),sample(3,5));
        if(v==='empty')return start([],sample(0,4));
        if(v==='opening')return start();
      }
      return s;
    },
    render(s,u){
      const data=pouches.map(bag=>counts(bagView(s,bag))),which=s.event==='A'?0:1,me=data[which];
      let tiles=pouches.map(b=>pouch(u,s,b)).join('');
      if(s.pin)tiles+=note(u,bi('固定的 '+s.pin.bag+' 袋：星形 '+s.pin.stars+' 粒，其餘 '+(s.pin.n-s.pin.stars)+' 粒。',
        'Pinned pouch '+s.pin.bag+': '+s.pin.stars+' stars and '+(s.pin.n-s.pin.stars)+' others.'));
      const events=pouches.map(id=>'<button data-object="event-'+id+'" data-lab-action="event" data-value="'+id+'" aria-pressed="'+(s.event===id)+'">'+t(u,bi(id+' 袋抽中星形','Star from '+id))+'</button>');
      let controls=note(u,bi('每粒大小相同，攪勻後閉眼抽一粒。兩袋都有機會抽中星形嗎？怎樣只改一粒就令某袋一定抽中？','Equal-sized tiles are mixed for a blind draw. Can both bags produce a star? Can changing one tile make a star certain?'))+
        (s.selected?row(u.button('flip',bi('翻轉 '+s.selected+' 的圖案','Flip '+s.selected)),...pouches.filter(b=>s.tiles.find(x=>x.id===s.selected)?.bag!==b).map(b=>u.button('transfer',bi('移至 '+b+' 袋','Move to '+b),b))):note(u,bi('點一粒可翻面；也可直接拖到另一袋。','Select a tile to turn it over, or drag it into the other pouch.')))+
        row(...events)+row(...Object.entries(stages).map(([k,label])=>u.button('place',label,k,s.placement[s.event]===k).replace('<button','<button data-receiver="'+k+'"')))+
        note(u,bi('先選事件或將事件卡拖到你的預測分類。','Select an event and a prediction, or drag its card onto a category.'))+
        row(u.button('pin',bi('固定所選袋','Pin selected pouch')),u.button('draw',bi('抽一粒後放回','Draw and replace')))+
        row(show(u,'favour','標出有利物件','Mark favourable tiles'),show(u,'test','檢驗分類','Check classification'),show(u,'compare','比較兩袋','Compare mixtures'),show(u,'history','查看抽樣紀錄','Draw history'));
      if(u.visible('test')){
        const kind=classify(me),guess=s.placement[s.event];
        const msg=kind==='empty'?bi('空袋無法進行抽樣。向袋中放入一粒再試。','An empty pouch has no draw. Add a tile to define the experiment.'):
          bi('有 '+me.stars+' 粒符合，另有 '+(me.n-me.stars)+' 粒不符合。'+stages[kind][0]+'。',
             'There are '+me.stars+' favourable tiles and '+(me.n-me.stars)+' others. '+stages[kind][1]+'.');
        controls+=result('test',note(u,msg)+(guess&&kind!=='empty'?note(u,guess===kind?bi('這個預測與袋內物件一致。','Your prediction agrees with the contents.'):bi('試指出一粒支持或反駁預測的實物。','Identify a tile supporting or contradicting your prediction.')):''));
      }
      if(u.visible('compare')){
        const diff=compare(...data);
        const msg=diff===null?bi('至少一袋是空袋，無法比較兩次抽樣。','At least one pouch is empty; the draws cannot be compared.'):diff===0?bi('兩袋的星形佔比相同。','The same share of each pouch consists of stars.'):
          bi((diff>0?'A':'B')+' 袋中星形佔比較高。試保持星數，改變其他物件的數量。','Stars occupy a larger share of pouch '+(diff>0?'A':'B')+'. Try keeping the star count fixed and moving other objects.');
        const rareAndFrequent=data.every(x=>x.n===8)&&data.some(x=>x.stars===1)&&data.some(x=>x.stars===7);
        const words=rareAndFrequent?note(u,bi('兩袋都可能抽中星。多次放回再抽，八粒中只有一粒星的袋較少抽中，七粒星的袋較常抽中。單次會怎樣？試抽一次。','Both events are possible. With repeated draws and replacement, a star occurs less often from one star in eight and more often from seven in eight. What might happen on a single draw? Try it.')):'';
        controls+=result('compare',note(u,msg)+words);
      }
      if(u.visible('history'))controls+=result('history',s.trials.length?note(u,bi('最近的有放回結果：','Recent draws with replacement:'))+
        '<p>'+s.trials.map(d=>d.bag+' · '+d.id+(d.star?' ★':' ●')).join('　')+'</p>':note(u,bi('尚未抽樣。','No draws yet.')));
      controls+=row(...[['opening',bi('原來兩袋','Original pouches')],['equal',bi('相同混合比例','Same mix')],['raw',bi('星數較多的一袋','Compare raw counts')],['empty',bi('空袋與無星袋','Empty and starless')]].map(([k,label])=>u.button('case',label,k)));
      return G.workspace(tiles,controls);
    }
  };
  const symbols={leaf:bi('葉','Leaf'),moon:bi('月','Moon'),sun:bi('日','Sun'),star:bi('星','Star')};
  const symbolsText={leaf:'♧',moon:'☾',sun:'☀',star:'★'};
  const envelopeRules={leaf:bi('葉','Leaf'),moon:bi('月','Moon'),sun:bi('日','Sun'),either:bi('葉或月','Leaf or moon'),noStar:bi('沒有星','No star')};
  const numericRules={even:bi('偶數','Even'),prime:bi('質數','Prime'),negative:bi('負數','Negative'),manual:bi('自訂事件','Custom event')};
  const prime=n=>Number.isInteger(n)&&n>1&&Array.from({length:Math.floor(Math.sqrt(n))-1},(_,i)=>i+2).every(p=>n%p!==0);
  const sw=(arr,k)=>arr.includes(k)?arr.filter(x=>x!==k):[...arr,k];
  function outcomes(s){
    if(s.kind==='envelopes')return s.symbols.map((symbol,i)=>({id:'E'+(i+1),symbol,label:symbolsText[symbol],name:symbols[symbol]}));
    const lo=s.kind==='die'?1:s.lo,hi=s.kind==='die'?6:s.hi;
    return Array.from({length:hi-lo+1},(_,i)=>({id:'n'+(lo+i),value:lo+i,label:String(lo+i),name:bi('數值 '+(lo+i),'Value '+(lo+i))}));
  }
  function favours(x,rule,manual=[]){
    if(rule==='manual')return manual.includes(x.id);
    if(x.symbol)return rule==='either'?['leaf','moon'].includes(x.symbol):rule==='noStar'?x.symbol!=='star':x.symbol===rule;
    return rule==='even'?x.value%2===0:rule==='prime'?prime(x.value):x.value<0;
  }
  const eventStart=()=>({kind:'envelopes',symbols:['leaf','moon','leaf','sun','leaf','moon'],lo:0,hi:8,rule:'leaf',activeTray:'space',space:[],favourites:[],manual:[],edit:'E2'});
  function eventAct(s,k,v){
    if(k==='kind'&&['envelopes','die','integers'].includes(v))return {...s,kind:v,rule:v==='envelopes'?'leaf':'prime',space:[],favourites:[],manual:[],activeTray:'space'};
    if(k==='lo'||k==='hi'){
      if(!Number.isInteger(+v)||+v< -8||+v>12)return s;
      const next={...s,[k]:+v};
      if(next.hi<next.lo)return s;
      const live=new Set(outcomes(next).map(item=>item.id));
      for(const field of ['space','favourites','manual'])next[field]=next[field].filter(id=>live.has(id));
      return next;
    }
    if(k==='rule')return {...s,rule:v,favourites:[],activeTray:s.activeTray==='manual'&&v!=='manual'?'favourites':s.activeTray};
    if(k==='tray'&&['space','favourites','manual'].includes(v))return {...s,activeTray:v};
    if(k==='edit')return {...s,edit:v};
    if(k==='symbol'&&Object.hasOwn(symbols,v))return {...s,symbols:s.symbols.map((item,i)=>s.edit==='E'+(i+1)?v:item)};
    if(k==='remove'||k==='append'){
      const n=s.symbols.length;
      if(k==='remove'&&!n||k==='append'&&n>=12)return s;
      if(k==='append')return {...s,symbols:[...s.symbols,'star'],edit:'E'+(n+1)};
      const last='E'+n;
      return {...s,symbols:s.symbols.slice(0,-1),edit:'E'+Math.max(1,n-1),space:s.space.filter(id=>id!==last),favourites:s.favourites.filter(id=>id!==last)};
    }
    if(k==='toggle'||k==='drop'){
      const [id,tr]=String(v).split('|'),tray=k==='toggle'?s.activeTray:tr;
      if(!['space','favourites','manual'].includes(tray)||!outcomes(s).some(o=>o.id===id))return s;
      const after=k==='drop'?[...new Set([...s[tray],id])]:sw(s[tray],id);
      return {...s,[tray]:after};
    }
    return s;
  }
  function chips(s,u,title,field){
    return '<fieldset data-receiver="'+field+'" class="chance-pouch"><legend>'+t(u,title)+'</legend><div class="chance-tiles">'+
      (s[field].length?s[field].map(id=>'<button data-lab-action="remove-chip" data-value="'+field+'|'+id+'">'+u.escape(id.replace(/^n/,''))+' ×</button>').join(''):
      note(u,bi('可將物件拖到這裏。','Drop objects here.')))+'</div></fieldset>';
  }
  const spaceBoard={
    title:bi('建立樣本空間與事件','Build a sample space and event'),fragment:'sample-space',initial:eventStart,
    canDrop:(s,id,tr)=>['space','favourites','manual'].includes(tr)&&outcomes(s).some(o=>o.id===id),
    act(s,k,v){
      if(k==='remove-chip'){
        const [field,id]=String(v).split('|');
        return ['space','favourites','manual'].includes(field)?{...s,[field]:s[field].filter(x=>x!==id)}:s;
      }
      return eventAct(s,k,v);
    },
    render(s,u){
      const objects=outcomes(s),rules=s.kind==='envelopes'?envelopeRules:numericRules,fav=objects.filter(o=>favours(o,s.rule,s.manual)),n=objects.length;
      const eligible=new Set(fav.map(x=>x.id)),wrong=s.favourites.filter(id=>!eligible.has(id)),missing=fav.filter(o=>!s.favourites.includes(o.id));
      let workspace=note(u,bi('每個有編號的物件被選中的機會均等。每個結果應放在哪個區域？','Each individual outcome is equally likely. Which identities belong in each tray?'))+
        '<div class="chance-tiles">'+objects.map(o=>'<button data-lab-action="toggle" data-value="'+o.id+'" data-object="'+o.id+'" class="chance-tile" aria-label="'+u.escape((s.kind==='envelopes'?o.id+' · ':'')+u.t(...o.name))+'" aria-pressed="'+s[s.activeTray].includes(o.id)+'"><span>'+o.label+'</span>'+(o.symbol?'<small>'+o.id+'</small>':'')+'</button>').join('')+'</div>'+
        chips(s,u,bi('我的樣本空間','My sample space'),'space')+chips(s,u,bi('我選的有利結果','My favourable outcomes'),'favourites');
      if(s.rule==='manual')workspace+=chips(s,u,bi('自訂事件的條件清單','Outcomes defining my custom event'),'manual');
      let controls=select(u,'kind',bi('隨機選擇方式','Random mechanism'),s.kind,[['envelopes',bi('記號信封','Symbol envelopes')],['die',bi('公平骰子','Fair number cube')],['integers',bi('整數條（包括兩端）','Inclusive integer strip')]])+
        select(u,'rule',bi('所問事件','Event'),s.rule,Object.entries(rules))+
        select(u,'tray',bi('點按物件時放入','Tap objects into'),s.activeTray,[['space',bi('樣本空間','Sample space')],['favourites',bi('我選的有利結果','My favourable outcomes')],...(s.rule==='manual'?[['manual',bi('定義自訂條件','Define the custom event')]]:[])]);
      if(s.kind==='envelopes'){
        if(n)controls+=select(u,'edit',bi('改變信封','Edit an envelope'),s.edit,objects.map(o=>[o.id,o.id]))+
          select(u,'symbol',bi('信封上的記號','Symbol on that envelope'),s.symbols[Number(s.edit.slice(1))-1],Object.entries(symbols));
        controls+=row(u.button('append',bi('增添一個信封','Add an envelope')),u.button('remove',bi('取走末個信封','Remove last envelope')));
      }
      if(s.kind==='integers')controls+=u.range('lo',bi('最小整數','Smallest integer'),s.lo,-8,s.hi)+u.range('hi',bi('最大整數','Largest integer'),s.hi,s.lo,12);
      controls+=row(show(u,'space','核對樣本空間','Check the sample space'),show(u,'event','核對所選物件','Check event membership'),show(u,'chance','計算機會','Calculate probability'));
      if(u.visible('space')){
        const left=objects.filter(o=>!s.space.includes(o.id)).map(o=>o.id.replace(/^n/,''));
        const msg=!n?bi('沒有物件可抽。','There is no object to draw.'):left.length?bi('尚欠 '+left.join('、')+'。相同記號的信封仍各可抽中。','Missing '+left.join(', ')+'. Each separately labelled object can be drawn.'):bi('每個獨立結果各出現一次。','Each individual outcome is present once.');
        controls+=result('space',note(u,msg));
      }
      if(u.visible('event'))controls+=result('event',note(u,!n?bi('沒有抽樣機制。','There is no draw.'):wrong.length||missing.length?bi('不符合條件的已選物件 '+wrong.length+'；符合條件但漏選 '+missing.length+'。逐一比較物件與事件條件。','Selected outside the event: '+wrong.length+'. Favourable but missing: '+missing.length+'. Compare each identity with the event rule.'):bi('所選清單恰好包括所有符合條件的物件。','Your selection contains exactly the favourable identities.')));
      if(u.visible('chance'))controls+=result('chance',n?u.math('P(E) = '+root.MathRenderer.fraction(String(fav.length),String(n)))+note(u,stages[classify({n,stars:fav.length})]):note(u,bi('沒有抽樣物件，概率未定義。','With no population, the probability is undefined.')));
      return G.workspace(workspace,controls);
    }
  };
  const eq=(v,n,d=1)=>N.same(N.parse(v),N.frac(n,d));
  const choices=Object.entries(stages);
  function question(prompt,fields,fieldChoices,check,hint,solution){
    return {prompt,fields,fieldChoices,grade:r=>Array.isArray(r)&&r.length===fields.length&&check(r),hint,solution};
  }
  const idsOf=v=>{const s=String(v).normalize('NFKC').replace(/−/g,'-').trim().replace(/^\{(.*)\}$/,'$1').trim();
    return /^-?\d+(?:[\s,，、]+-?\d+)*$/.test(s)?s.split(/[\s,，、]+/).map(Number):null;};
  const sameIds=(raw,answers)=>{const got=idsOf(raw);return got&&got.length===answers.length&&answers.every(n=>got.includes(n));};
  function chancePractice(rng,level,variant=G.integer(rng,0,1)){
    const pick=(a,b)=>G.integer(rng,a,b);
    if(level===0){
      const n=pick(3,12),stars=variant?(pick(0,1)?n:0):pick(1,n-1),askStar=pick(0,1)===1,k=askStar?stars:n-stars;
      return question(bi('袋中有 '+stars+' 粒星形和 '+(n-stars)+' 粒圓形，等機會抽出一粒。抽中'+(askStar?'星形':'圓形')+'屬於哪一類？有多少粒可作為支持這個事件的例子？',
        'A pouch contains '+stars+' stars and '+(n-stars)+' circles. One tile is drawn uniformly at random. Classify drawing a '+(askStar?'star':'circle')+', then count the tiles supporting that event.'),
        [bi('分類','Classification'),bi('符合的粒數','Favourable tiles')],[choices,null],r=>r[0]===classify({n,stars:k})&&eq(r[1],k),
        bi('先找符合條件的物件，再找有沒有例外。','Look for a favourable example and a counterexample.'),bi('共 '+n+' 粒，其中 '+k+' 粒符合。','Of '+n+' tiles, '+k+' satisfy the event.'));
    }
    if(level===1){
      const n=pick(2,6),d=pick(1,4),multi=pick(2,4),reverse=pick(0,1)===1;
      let a=[n,n+d],b=variant?[multi*n,multi*(n+d)]:[n+1,(n+d)*multi];if(reverse)[a,b]=[b,a];
      const sign=a[0]*b[1]-b[0]*a[1],winner=sign>0?'A':sign<0?'B':'equal';
      return question(bi('袋 A 有 '+a[0]+' 星、'+a[1]+' 圓；袋 B 有 '+b[0]+' 星、'+b[1]+' 圓。哪袋抽中星形的機會較高？再選比較的依據。','Pouch A has '+a[0]+' stars and '+a[1]+' circles. B has '+b[0]+' stars and '+b[1]+' circles. Which pouch offers a better chance of a star? Choose the basis for comparison.'),
        [bi('判斷','Judgement'),bi('依據','Basis')],[[['A','A'],['B','B'],['equal',bi('兩袋相同','Same chance')]],[['share',bi('星在各袋混合物中所佔份量','Share of each mixture that is stars')],['number',bi('只數星的粒數','Number of stars alone')],['size',bi('只看整袋的粒數','Total tiles alone')]]],
        r=>r[0]===winner&&r[1]==='share',bi('把所有物件都加倍會令機會改變嗎？','Would doubling every tile change the chance?'),bi('要比較星形在各自整袋中所佔的份量。','Compare the share of each whole pouch occupied by stars.'));
    }
    const misses=pick(2,8),total=pick(4,15),want=variant?'circle':'star';
    return question(bi('有放回抽了 '+misses+' 次，全都沒有抽中'+(variant?'圓形':'星形')+'。有人說這種圖案不可能抽中。用恰好 '+total+' 粒構造一個反例：可有多少星形和多少圓形？',
      'In '+misses+' draws with replacement, no '+want+' appears. Someone concludes it is impossible. Construct a counterexample containing exactly '+total+' tiles: give the numbers of stars and circles.'),
      [bi('星形','Stars'),bi('圓形','Circles')],null,r=>{const x=N.parse(r[0]),y=N.parse(r[1]);return x&&y&&x[1]===1n&&y[1]===1n&&x[0]>0n&&y[0]>0n&&x[0]+y[0]===BigInt(total);},
      bi('袋中要有一粒能反駁「不可能」，也要容許連續抽不中。','Your pouch must make a hit possible and also permit repeated misses.'),bi('兩款均至少一粒，共 '+total+' 粒。每次放回後，有限次不中仍有可能。','Both types must be present and total '+total+'. Replacement permits the observed losing streak.'));
  }
  function spacePractice(rng,level,variant=G.integer(rng,0,1)){
    const pick=(a,b)=>G.integer(rng,a,b),hint=bi('每個可被抽中的獨立物件各佔一個結果。','Count each equally likely individual object as one outcome.');
    if(level===0){
      const lo=pick(-6,-1),hi=pick(2,8),all=Array.from({length:hi-lo+1},(_,i)=>lo+i),fav=all.filter(x=>variant?x%2===0:x<0);
      return question(bi('從 '+lo+' 至 '+hi+' 的整數中等機會選一個，包括兩端。列出所有'+(variant?'偶數':'負數')+'，並求選中它們的概率。',
        'Select one integer uniformly from '+lo+' through '+hi+', inclusive. List every '+(variant?'even':'negative')+' integer in the range and give the probability of selecting one of them.'),
        [bi('整數清單（以逗號分隔）','Integers (comma-separated)'),bi('概率','Probability')],null,r=>sameIds(r[0],fav)&&eq(r[1],fav.length,all.length),hint,
        bi('符合的有 '+fav.join('、')+'，整條共有 '+all.length+' 個整數。','The favourable integers are '+fav.join(', ')+' among '+all.length+' integer outcomes.'));
    }
    if(level===1){
      const words=['LANTERN','BALLOON','BANANA','COCOA','ROTOR','PAPER','SEESAW','BAMBOO','DEGREE','PEPPER','TOMATO'];
      const word=words[pick(0,words.length-1)],all=[...word],letters=[...new Set(all)].filter(c=>all.filter(x=>x===c).length>1),letter=letters[pick(0,letters.length-1)];
      if(!variant){
        const fav=all.flatMap((c,i)=>c===letter?[i+1]:[]);
        return question(bi('將 '+word+' 每個字母的位置從 1 起編號，隨機等機會選一個位置。列出會抽到 '+letter+' 的所有位置，並求其概率。','Number the letter positions in '+word+' starting at 1. Choose a position uniformly. List every position of '+letter+' and give the probability of that letter.'),
          [bi('位置編號','Positions'),bi('概率','Probability')],null,r=>sameIds(r[0],fav)&&eq(r[1],fav.length,all.length),hint,
          bi(letter+' 在 '+fav.join('、')+'，分母是 '+word.length+' 個位置。',letter+' appears at '+fav.join(', ')+'. The denominator counts '+word.length+' positions.'));
      }
      const lo=pick(0,5),hi=lo+pick(5,11),allNumbers=Array.from({length:hi-lo+1},(_,i)=>lo+i),primes=allNumbers.filter(prime);
      return question(bi('從 '+lo+' 至 '+hi+' 的整數等機會抽一個，包括端點。列出有利於「抽到質數」的結果，並求抽不到質數的概率。',
        'Draw uniformly from integers '+lo+' through '+hi+', including endpoints. List the favourable outcomes for a prime, then give the probability of not getting a prime.'),
        [bi('質數','Primes'),bi('非質數概率','Probability of a non-prime')],null,r=>sameIds(r[0],primes)&&eq(r[1],allNumbers.length-primes.length,allNumbers.length),
        bi('留意 0 和 1 都不是質數。第二欄採用互補事件。','Zero and one are not prime. The second field asks for the complementary event.'),
        bi('質數為 '+primes.join('、')+'；另有 '+(allNumbers.length-primes.length)+' 個結果。','The primes are '+primes.join(', ')+'. The other '+(allNumbers.length-primes.length)+' outcomes are non-prime.'));
    }
    const factor=pick(2,5),small=pick(1,5),n=small*(factor+1);
    return question(bi('用 '+n+' 粒等大小圓片，只可標星或月。'+(variant?'月':'星')+'出現的機會應為'+(variant?'星':'月')+'的 '+factor+' 倍，且兩種記號都可抽中。分別填上星和月的粒數，以及抽到星的概率。',
      'Label '+n+' equal tokens as either stars or moons. A '+(variant?'moon':'star')+' must be '+factor+' times as likely as a '+(variant?'star':'moon')+', and both must be possible. Give the counts of stars and moons and the probability of drawing a star.'),
      [bi('星','Stars'),bi('月','Moons'),bi('星的概率','Chance of a star')],null,r=>eq(r[0],variant?small:small*factor)&&eq(r[1],variant?small*factor:small)&&eq(r[2],variant?small:small*factor,n),
      bi('用一份代表較少的記號。所有圓片合計有多少份？','Represent the rarer symbol by one part. How many parts make up the total?'),
      bi('較少的有 '+small+' 粒，較多的有 '+small*factor+' 粒。星的粒數除以 '+n+' 得相應概率。','There are '+small+' of the rarer symbol and '+small*factor+' of the other. Divide the star count by '+n+' for its probability.'));
  }
  root.S3Probability||={};
  for(const [id,board,gen] of [[1,chance,chancePractice],[2,spaceBoard,spacePractice]]){
    const count=[0,0,0];root.S3Probability[id]={modules:[board],generate:gen,practice:(rng,l)=>gen(rng,l,count[l]++%2)};
  }
  if(typeof module!=='undefined'&&module.exports)module.exports={chance,spaceBoard,outcomes,favours,classify,compare,draw,counts,chancePractice,spacePractice};
})(globalThis);
