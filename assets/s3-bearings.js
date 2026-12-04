/* S3 8.3. World coordinates are east and north; observation distances must be positive. */
(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,C=G.colors;
  const {add,sub,mul,norm,dot,cross,clamp}=G,W=420,H=320,origin=[0,0],east=[60,0],eps=1e-8;
  const bi=(z,e)=>[z,e],pair=s=>[s,s],round=(x,d=2)=>Number(x.toFixed(d));
  const wrap=t=>{const a=t%360;const n=a<0?a+360:a;return n===360?0:n;};
  const direction=b=>[Math.sin(b*Math.PI/180),Math.cos(b*Math.PI/180)];
  const angleOf=v=>norm(v)<eps?null:wrap(Math.atan2(v[0],v[1])*180/Math.PI);
  const gap=(a,b)=>Math.abs(wrap(a-b+180)-180);
  function trueText(b,places=0){
    if(b===null)return '—';
    const scale=10**places,value=wrap(b)*scale,ticks=Math.round(value+Number.EPSILON*Math.max(1,value))%(360*scale);
    const [integer,decimals]=(ticks/scale).toFixed(places).split('.');
    return integer.padStart(3,'0')+(decimals?'.'+decimals:'')+'°';
  }
  const letters=['N','E','S','W'];
  function compass(b){
    if(b===null)return null;
    const t=wrap(b),card=Math.round(t/90)%4;
    if(gap(t,90*card)<eps)return {card:letters[card]};
    return {start:t<90||t>270?'N':'S',end:t<180?'E':'W',angle:t<=90?t:t<=180?180-t:t<=270?t-180:360-t};
  }
  function compassText(b,places=2){
    const c=compass(b);if(!c)return '—';if(c.card)return c.card;
    let digits=places,a=round(c.angle,digits);
    while((a===0||a===90)&&digits<9){digits++;a=round(c.angle,digits);}
    return c.start+a+'°'+c.end;
  }
  const fromCompass=(start,end,a)=>start==='N'?(end==='E'?a:wrap(-a)):(end==='E'?180-a:180+a);
  const note=(u,z,e)=>'<p class="lab-caption">'+M.escape(u.t(z,e))+'</p>';
  const evidence=(k,html)=>'<div data-lab-result data-bearing-evidence="'+k+'">'+html+'</div>';
  const buttons=(...b)=>G.actions(b.join(''));
  const reveal=(u,k,z,e)=>u.reveal(k,[z,e],['收起'+z,'Hide '+e.toLowerCase()]);
  const choose=(u,k,name,value,items)=>u.select(k,name,value,items).replace('<label>','<label style="display:flex;width:100%;overflow:clip;padding:.2rem">').replace('<select ','<select style="width:100%" ');
  const marker=(v,p,key,u,zh,en,color=C.teal)=>G.mark(v,p,key,color,u.t(zh,en),6).replace(/data-step="[^"]+"/,'data-step="6"');
  const click=(k,val,label,body)=>'<g data-lab-action="'+k+'" data-value="'+val+'" role="button" tabindex="0" aria-label="'+M.escape(label)+'" style="cursor:pointer">'+body+'</g>';
  function bearingArc(v,center,b,rad,color,from=0,cw=true){
    const span=cw?wrap(b-from):wrap(from-b);if(span<eps)return '';
    const a=v.point(add(center,mul(direction(from),rad/v.scale))),end=v.point(add(center,mul(direction(b),rad/v.scale)));
    return '<path d="M '+a.join(' ')+' A '+rad+' '+rad+' 0 '+(span>180?1:0)+' '+(cw?1:0)+' '+end.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="2.3"/>';
  }
  function north(v,p,size=38){const n=add(p,[0,size/v.scale]);return G.arrow(v,p,n,C.ink,2)+G.label(v,n,'N',C.ink,14,[12,-2]);}
  function names(v,points,preferred){return '<g pointer-events="none">'+G.vertexLabels(v,points,W,H,preferred)+'</g>';}
  const viewCompass=()=>G.frame(W/2,H/2,15.8);
  const poses={NE:[3,4],NW:[-3,4],SE:[3,-4],SW:[-3,-4],N:[0,5],E:[5,0],S:[0,-5],W:[-5,0],near:mul(direction(359.6),5),zero:[0,0]};
  function compassInitial(){return {b:poses.NE,observer:'A',arm:90,lock:'distance',motionBearing:angleOf(poses.NE),role:'origin',pose:'NE',word:'quadrant',start:'N',end:'E',wedge:20,card:'N'};}
  const stations=s=>s.observer==='A'?[origin,s.b]:[s.b,origin];
  const realBearing=s=>{const [a,b]=stations(s);return angleOf(sub(b,a));};
  const setB=(s,b,pose='')=>({...s,b,pose,motionBearing:angleOf(b)??s.motionBearing});
  function compassAct(s,k,v){
    const n=String(v??'').trim()===''?NaN:Number(v);
    if(k==='observer'&&['A','B'].includes(v))return {...s,observer:v};
    if(k==='role'&&['origin','target'].includes(v))return {...s,role:v};
    if(k==='station'&&['A','B'].includes(v))return s.role==='origin'?{...s,observer:v}:{...s,observer:v==='A'?'B':'A'};
    if(k==='pose'&&Object.hasOwn(poses,v))return setB(s,poses[v],v);
    if(k==='lock'&&['distance','direction'].includes(v))return {...s,lock:v};
    if(k==='distance'&&Number.isFinite(n)&&n>=0&&n<=6.3)return setB(s,mul(direction(s.motionBearing),n));
    if(k==='arm'&&Number.isFinite(n)&&n>=0&&n<360)return {...s,arm:n};
    if(k==='align'&&realBearing(s)!==null)return {...s,arm:realBearing(s)};
    if(k==='word'&&['quadrant','cardinal'].includes(v))return {...s,word:v};
    if(k==='start'&&['N','S'].includes(v)||k==='end'&&['E','W'].includes(v)||k==='card'&&letters.includes(v))return {...s,[k]:v};
    if(k==='wedge'&&n>0&&n<90)return {...s,wedge:n};
    return s;
  }
  function compassMove(s,k,xy){
    const p=viewCompass().world(xy);
    if(k==='arm'){
      const t=angleOf(sub(p,stations(s)[0]));return t===null?s:{...s,arm:t};
    }
    if(k!=='B')return s;
    if(s.lock==='direction')return setB(s,mul(direction(s.motionBearing),clamp(dot(p,direction(s.motionBearing)),0,6.3)));
    const b=angleOf(p);return b===null?s:setB(s,mul(direction(b),norm(s.b)));
  }
  function compassRender(s,u){
    const v=viewCompass(),[a,b]=stations(s),t=realBearing(s),to=s.observer==='A'?'B':'A',arm=add(a,mul(direction(s.arm),41/v.scale));
    let body=G.line(v,origin,s.b,C.muted,2,'6 4')+north(v,a,34);
    if((u.visible('north')||u.visible('reverse'))&&t!==null)body+=north(v,b,34);
    if(u.visible('arc')&&t!==null)body+=bearingArc(v,a,t,23,C.blue)+G.arrow(v,a,b,C.blue,2);
    if(u.visible('reverse')&&t!==null)body+=bearingArc(v,b,wrap(t+180),18,C.purple)+G.arrow(v,b,a,C.purple,1.5);
    const trial=s.word==='cardinal'?90*letters.indexOf(s.card):fromCompass(s.start,s.end,s.wedge);
    if(u.visible('compass')){
      const tt=add(a,mul(direction(trial),29/v.scale)),start=s.start==='N'?0:180,cw=(s.start==='N')===(s.end==='E');
      body+=G.line(v,a,tt,C.orange,2.5,'4 2');
      if(s.word==='quadrant')body+=G.line(v,a,add(a,mul(direction(start),31/v.scale)),C.orange,1.2,'2 3')+bearingArc(v,a,trial,15,C.orange,start,cw);
    }
    body+=G.line(v,a,arm,C.teal,2.3)+G.point(v,origin,C.ink,4)+marker(v,s.b,'B',u,'移動目標 B','Move station B')+marker(v,arm,'arm',u,'順時針轉動指南臂','Rotate the compass arm clockwise from north',C.purple);
    if(t===null){body+=names(v,{'A/B':origin});}else for(const [k,p] of Object.entries({A:origin,B:s.b})){
      const [x,y]=v.point(p),dx=k==='A'?-17:17,dy=16;
      body+=click('station',k,u.t('選站點 ','Select station ')+k,'<rect x="'+(x+dx-11)+'" y="'+(y+dy-11)+'" width="22" height="22" fill="transparent"/>'+G.label(v,p,k,C.ink,18,[dx,dy]));
    }
    const actual=compass(t),wordMatch=actual&&(actual.card?s.word==='cardinal'&&actual.card===s.card:
      s.word==='quadrant'&&s.start===actual.start&&s.end===actual.end&&Math.abs(s.wedge-actual.angle)<.00500001);
    let panel=choose(u,'observer',bi('觀測站','Observer'),s.observer,['A','B'].map(k=>[k,pair(k)]))+
      choose(u,'role',bi('點站名的作用','Tap station name to choose'),s.role,[['origin',bi('觀測站','Observer')],['target',bi('目標','Target')]])+
      choose(u,'lock',bi('拖 B 時固定','While dragging B, lock'),s.lock,[['distance',bi('與 A 的距離','Distance from A')],['direction',bi('由 A 的方向','Direction from A')]])+
      u.range('distance',bi('AB 距離','Distance AB'),round(norm(s.b),2),0,6.3,.01)+
      choose(u,'pose',bi('地圖位置','Map case'),s.pose,[['',bi('自行調整','Custom')],...Object.keys(poses).map(k=>[k,k==='near'?bi('接近正北','Just west of north'):k==='zero'?bi('兩站重合','Coincident stations'):pair(k)])])+
      u.range('arm',bi('自由指南臂（°）','Free compass arm (°)'),round(s.arm,2)%360,0,359.99,.01)+buttons(u.button('align',bi('把指南臂對準目標','Snap arm to target')));
    panel+=choose(u,'word',bi('我的羅盤方位寫法','My compass notation'),s.word,[['quadrant',bi('象限與銳角','Quadrant and acute angle')],['cardinal',bi('正方向','Cardinal direction')]]);
    if(s.word==='quadrant')panel+=buttons(...['N','S'].map(k=>u.button('start',pair(k),k,s.start===k)),...['E','W'].map(k=>u.button('end',pair(k),k,s.end===k)))+
      u.range('wedge',bi('我的銳角（°）','My acute offset (°)'),s.wedge,.01,89.99,.01);else panel+=buttons(...letters.map(k=>u.button('card',pair(k),k,s.card===k)));
    let out='';
    if(u.visible('reading'))out+=evidence('reading',t===null?note(u,'兩個站重合，零向量沒有方位角。','Coincident stations give a zero vector and an undefined bearing.'):
      note(u,'從 '+s.observer+' 觀測 '+to+'：真方位角約 '+trueText(t,2)+'；取至整度為 '+trueText(t)+'。指南臂'+(gap(t,s.arm)<.055?'已對準。':'還需轉動。'),
        to+' from '+s.observer+': true bearing '+trueText(t,2)+' to 2 decimal places, or '+trueText(t)+' to the nearest degree. The arm '+(gap(t,s.arm)<.055?'is aligned.':'still needs turning.')));
    if(u.visible('compass'))out+=evidence('compass',t===null?note(u,'重合時無羅盤方位。','Compass bearing is undefined at coincident stations.'):
      note(u,'我的寫法：'+(s.word==='cardinal'?s.card:s.start+s.wedge+'°'+s.end)+'。實際方位：'+compassText(t)+'。'+(wordMatch?'符合。':'核對起點方向、轉向及角度。'),
        'My notation: '+(s.word==='cardinal'?s.card:s.start+s.wedge+'°'+s.end)+'. Observed: '+compassText(t)+'. '+(wordMatch?'Match.':'Check the starting direction, turn and offset.')));
    if(u.visible('reverse'))out+=evidence('reverse',t===null?note(u,'兩站重合，沒有相反方位角。','The reverse bearing is also undefined.'):
      note(u,'從 '+to+' 觀測 '+s.observer+'：'+trueText(t+180,2)+'（'+compassText(t+180)+'）。兩個順時針讀數相差半圈。',
        s.observer+' from '+to+': '+trueText(t+180,2)+' ('+compassText(t+180)+'). Reversing the station changes the direction by half a turn.'));
    return G.workspace(note(u,'從 '+s.observer+' 看 '+to+'，方向是甚麼？先移動指南臂作預測。','What is the direction of '+to+' from '+s.observer+'? Move the compass arm to predict.')+
      u.svg(body,bi('北向上方位圖','North-up bearing map'),W,H,'group'),panel)+buttons(reveal(u,'arc','顯示順時針弧','Show clockwise arc'),reveal(u,'reading','核對真方位角','Check true bearing'),
        reveal(u,'compass','核對羅盤方位角','Check compass wording'),reveal(u,'reverse','反向觀測','Reverse observation'),reveal(u,'north','比較兩站北線','Compare north axes'))+out;
  }
  const compassModule={title:bi('觀測站與指南臂','Observer and compass arm'),fragment:'compass',initial:compassInitial,act:compassAct,move:compassMove,render:compassRender};
  function rayMeeting(a,b,u,v){
    const d=sub(b,a),den=cross(u,v);
    if(Math.abs(den)<eps){
      if(Math.abs(cross(d,u))>eps)return {kind:'parallel'};
      if(dot(u,v)>0||dot(d,u)>eps)return {kind:'overlap'};
      if(Math.abs(dot(d,u))<=eps)return {kind:'endpoint'};
      return {kind:'disjoint'};
    }
    const p=cross(d,v)/den,q=cross(d,u)/den;
    if(p< -eps||q< -eps)return {kind:'backward'};
    if(Math.abs(p)<=eps||Math.abs(q)<=eps)return {kind:'endpoint'};
    return {kind:'unique',point:add(a,mul(u,p)),p,q};
  }
  function shoreMath(point){
    const [x,y]=point,h=Math.abs(y),a=Math.abs(x),b=Math.abs(x-60);
    return {x,y,h,a,b,foot:x< -eps?'west':x>60+eps?'east':'between',op:x< -eps||x>60+eps?'difference':'sum'};
  }
  const shoreView=()=>[W/2-30*2,H-81,2];
  function fitSurvey(s,extra){
    const ps=[origin,east,...(extra?[extra]:[]),...(s.mode==='forward'?[s.buoy]:[])],xs=ps.map(p=>p[0]),ys=ps.map(p=>p[1]),xmin=Math.min(...xs),ymin=Math.min(...ys),dx=Math.max(...xs)-xmin,dy=Math.max(...ys)-ymin;
    const scale=Math.min(3,(W-140)/Math.max(dx,1),(H-120)/Math.max(dy,1));
    return {...s,view:[W/2-(xmin+dx/2)*scale,H/2+(ymin+dy/2)*scale,scale]};
  }
  const bearingPair=t=>[angleOf(t),angleOf(sub(t,east))];
  const trialOutcome=s=>s.built.every(Boolean)?rayMeeting(origin,east,...s.arms.map(direction)):{kind:'pending'};
  const surveyInitial=()=>({mode:'inverse',pin:[40,30],buoy:[40,30],arms:[0,0],built:[false,false],located:false,foot:false,relation:'',prediction:null,view:shoreView(),notice:''});
  function fresh(s){return {...s,arms:[0,0],built:[false,false],located:false,foot:false,relation:'',prediction:null,view:shoreView(),notice:''};}
  function setRay(s,i,v){
    const arms=s.arms.slice(),built=s.built.slice();arms[i]=v;built[i]=true;
    return {...s,arms,built,located:false,foot:false,notice:''};
  }
  function surveyAct(s,k,val){
    const n=String(val??'').trim()===''?NaN:Number(val);
    if(k==='mode'&&['forward','inverse'].includes(val))return val===s.mode?s:fresh({...s,mode:val,buoy:s.pin});
    if(k==='site'&&['between','east','west'].includes(val)){
      const t={between:[40,30],east:[100,30],west:[-40,30]}[val];
      return s.mode==='forward'?{...s,buoy:t,foot:false,notice:'',view:shoreView()}:fresh({...s,pin:t,buoy:t});
    }
    if(k==='predict')return {...s,prediction:s.prediction?null:[30,18]};
    if(k==='pin'&&s.mode==='forward')return fresh({...s,pin:s.buoy.slice(),mode:'inverse'});
    if(k==='ray'&&[0,1].includes(n))return setRay(s,n,s.arms[n]);
    if(k==='snap'&&[0,1].includes(n))return setRay(s,n,bearingPair(s.pin)[n]);
    if((k==='ray0'||k==='ray1')&&Number.isFinite(n)&&n>=0&&n<360)return setRay(s,Number(k.at(-1)),n);
    if(k==='degenerate'){
      const cases={parallel:[0,0],backward:[315,45],overlap:[90,270],disjoint:[270,90],endpoint:[90,0]};
      return Object.hasOwn(cases,val)?{...s,arms:cases[val],built:[true,true],located:false,foot:false,view:shoreView(),notice:''}:s;
    }
    if(k==='locate'){
      const stage=trialOutcome(s);
      return stage.kind==='unique'?fitSurvey({...s,located:true,notice:''},stage.point):{...s,located:false,foot:false,notice:stage.kind};
    }
    if(k==='foot')return s.mode==='forward'||s.located?{...s,foot:!s.foot,notice:''}:{...s,notice:'first'};
    if(k==='relation'&&['sum','difference'].includes(val))return {...s,relation:val};
    if(k==='fit'){const m=trialOutcome(s);return fitSurvey(s,s.mode==='forward'?s.buoy:s.located&&m.kind==='unique'?m.point:null);}
    return s;
  }
  function surveyMove(s,k,pt){
    const v=G.frame(...s.view),p=v.world(pt);
    if(k==='buoy'&&s.mode==='forward')return {...s,buoy:[clamp(Math.round(p[0]),-55,125),clamp(Math.round(p[1]),5,75)]};
    if(k==='prediction'&&s.prediction)return {...s,prediction:p.map(x=>round(x,1))};
    if(/^ray[01]$/.test(k)&&s.mode==='inverse'){const i=Number(k.at(-1)),b=angleOf(sub(p,i?east:origin));return b===null?s:setRay(s,i,b);}
    return s;
  }
  function rayEnd(v,from,dir){
    const [x,y]=v.point(from),dx=dir[0]*v.scale,dy=-dir[1]*v.scale;
    const ts=[dx>eps?(W-11-x)/dx:dx< -eps?(11-x)/dx:Infinity,dy>eps?(H-11-y)/dy:dy< -eps?(11-y)/dy:Infinity];
    return add(from,mul(dir,Math.max(0,Math.min(...ts))));
  }
  const pointWords={between:bi('在兩站之間（包括端點）','between the stations, including the endpoints'),east:bi('在 B 以東的延長線上','on the extension east of B'),west:bi('在 A 以西的延長線上','on the extension west of A')};
  const warnings={pending:bi('一條視線仍不能決定距離。先建構兩條方向線。','One sightline leaves range free. Construct both rays before locating the target.'),
    first:bi('先確定兩條正向視線的唯一交點。','Locate a unique intersection on both forward rays first.'),parallel:bi('兩條不同的平行射線沒有交點。','Distinct parallel rays have no common point.'),
    disjoint:bi('兩條視線共線但背向而行，沒有共同的正距離點。','The collinear rays point away from one another and have no common point at positive range.'),
    overlap:bi('兩條視線共線並且重疊。無窮多個點符合兩站均有正距離的條件。','The collinear rays overlap. Infinitely many points are at positive distance along both rays.'),
    backward:bi('無限直線雖有交點，但該點在至少一個觀測者後方。兩條正向射線沒有共同目標。','The supporting lines intersect behind at least one observer. The forward rays do not locate a target.'),
    endpoint:bi('交點是一個觀測站，該站到目標的距離為零，未符合嚴格正距離條件。','The intersection is a station: the range from that observer is zero. Positive ranges are required.')};
  const qFrac=(n,d)=>N.frac(Math.abs(n),Math.abs(d));
  const fracLabel=([n,d])=>d===1n?String(n):n+'/'+d;
  const fracHTML=([n,d])=>d===1n?String(n):M.fraction(String(n),String(d));
  function observed(pin,i,u){
    const dx=pin[0]-60*i,y=pin[1],b=angleOf([dx,y]),q=compass(b),k=i?'B':'A';
    if(q?.card)return k+'　'+q.card;
    const letter=i?'β':'α';
    return k+'　'+q.start+letter+q.end+'　 tan '+letter+' = '+fracHTML(qFrac(dx,y));
  }
  function surveyDrawing(s,u,x){
    const v=G.frame(...s.view),fwd=s.mode==='forward',a=origin,b=east,showA=u.visible('forward-a'),showB=u.visible('second'),pts={A:a,B:b};
    let out=G.line(v,v.world([8,v.point(a)[1]]),v.world([W-8,v.point(a)[1]]),C.ink,2.7)+north(v,a,25)+north(v,b,25);
    if(fwd)pts.T=s.buoy;
    const both=fwd?bearingPair(s.buoy):s.arms;
    for(const [i,from] of [a,b].entries()){
      if(fwd?!(i?showB:showA):!s.built[i])continue;
      const d=direction(both[i]),end=rayEnd(v,from,d),handle=add(from,mul(d,38/v.scale));
      out+=G.arrow(v,from,end,i?C.purple:C.blue,2);
      if(!fwd)out+=marker(v,handle,'ray'+i,u,'轉動 '+(i?'B':'A')+' 的視線','Turn sightline from '+(i?'B':'A'),i?C.purple:C.blue);
    }
    if(!fwd&&s.located&&x){out+=G.point(v,x,C.orange,5);pts.T=x;}
    if(s.foot&&x){
      const h=[x[0],0],e=Math.sign(x[1])||1,unit=Math.min(9/v.scale,Math.abs(x[1])*.4);
      out+=G.line(v,x,h,C.orange,2.2,'5 3')+G.line(v,add(h,[unit,0]),add(h,[unit,e*unit]),C.orange,1.6)+G.line(v,add(h,[unit,e*unit]),add(h,[0,e*unit]),C.orange,1.6);
      if(Math.abs(h[0])<eps){pts['A/F']=pts.A;delete pts.A;}
      else if(Math.abs(h[0]-60)<eps){pts['B/F']=pts.B;delete pts.B;}
      else pts.F=h;
    }
    if(s.prediction){out+=marker(v,s.prediction,'prediction',u,'移動預測位置','Move predicted location',C.orange);pts['?']=s.prediction;}
    if(fwd)out+=marker(v,s.buoy,'buoy',u,'移動浮標 T','Move buoy T');
    out+=G.point(v,a,C.ink,3)+G.point(v,b,C.ink,3)+names(v,pts,{A:[-1,1],B:[1,1],T:[1,-1],F:[0,1]});
    return u.svg(out,bi('東西向岸線的測量圖','Survey along a straight east–west shore'),W,H,'group');
  }
  function surveyRender(s,u){
    const fwd=s.mode==='forward',meet=trialOutcome(s),x=fwd?s.buoy:s.located&&meet.kind==='unique'?meet.point:null,d=x?shoreMath(x):null;
    let board=note(u,'A、B 相距 60 m。浮標到整條直線海岸的最短距離，由哪一條線段表示？','Stations A and B are 60 m apart. Which segment gives the shortest distance to the full straight shoreline?')+surveyDrawing(s,u,x);
    if(!fwd)board+=u.math(observed(s.pin,0,u))+(u.visible('second')?evidence('second',u.math(observed(s.pin,1,u))):'');
    else{
      if(u.visible('forward-a'))board+=evidence('forward-a',u.math(observed(s.buoy,0,u)));
      if(u.visible('second'))board+=evidence('second',u.math(observed(s.buoy,1,u)));
    }
    let panel=choose(u,'mode',bi('測量方式','Survey mode'),s.mode,[['inverse',bi('固定兩個讀數，重建位置','Fixed observations: locate the buoy')],['forward',bi('移動浮標，量度兩個方向','Movable buoy: measure bearings')]])+
      buttons(...[['between',bi('兩站之間','Between stations')],['east',bi('在 B 以東','East of B')],['west',bi('在 A 以西','West of A')]].map(([k,l])=>u.button('site',l,k)))+
      buttons(u.button('predict',s.prediction?bi('移除預測','Remove prediction'):bi('放置我的預測點','Place my prediction'),undefined,!!s.prediction),u.button('fit',bi('全圖置中','Fit survey')));
    if(fwd)panel+=buttons(u.button('pin',bi('釘選兩個讀數並重新定位','Pin both observations and reconstruct')));
    else{
      for(let i=0;i<2;i++){
        const name=i?'B':'A';
        panel+=buttons(u.button('ray',bi('從 '+name+' 畫射線','Construct ray from '+name),i,s.built[i]),u.button('snap',bi('採用 '+name+' 的精確讀數','Use exact reading at '+name),i));
        if(s.built[i])panel+=u.range('ray'+i,bi(name+' 的試驗真方位角（°）','Trial true bearing at '+name+' (°)'),round(s.arms[i],2)%360,0,359.99,.01);
      }
      panel+=buttons(u.button('locate',bi('核對正向交點','Locate forward intersection')))+choose(u,'degenerate',bi('測試其他射線組合','Test other ray pairs'),'',[
        ['',bi('選擇組合','Choose a case')],['parallel',bi('平行而不同線','Distinct parallel rays')],['backward',bi('交點在後方','Crossing behind observers')],['overlap',bi('共線相向','Collinear and facing')],['disjoint',bi('共線背向','Collinear and facing away')],['endpoint',bi('交於觀測站','Intersect at a station')]]);
    }
    panel+=buttons(u.button('foot',s.foot?bi('收起垂足','Hide perpendicular foot'):bi('向岸線作垂線','Drop perpendicular to shoreline'),undefined,s.foot))+
      buttons(u.button('relation',bi('兩段相加','Add offsets'),'sum',s.relation==='sum'),u.button('relation',bi('兩段相減','Subtract offsets'),'difference',s.relation==='difference'));
    let details=s.notice?evidence('status',note(u,...warnings[s.notice])):'';
    if(!fwd&&s.located&&x){
      const exact=bearingPair(s.pin),correct=s.arms.every((a,i)=>gap(a,exact[i])<1e-6),aApprox=s.arms.every((a,i)=>gap(a,exact[i])<.011);
      details+=evidence('location',note(u,correct?'兩線在正方向相交，且符合兩個固定讀數。':aApprox?'正向交點與固定讀數吻合至 0.01°；精確讀數可作精確重建。':'兩條試驗射線有正向交點，但其方向與固定讀數不符。',
        correct?'Both forward rays intersect and match the two fixed observations.':aApprox?'These rays agree with the fixed observations to 0.01°. Use exact readings for exact reconstruction.':'These trial rays intersect forward, but their directions differ from the fixed observations.'));
    }
    if(x&&u.visible('offsets'))details+=evidence('offsets',u.math('AF ≈ '+round(d.a)+' m　 BF ≈ '+round(d.b)+' m')+
      note(u,'垂足 F '+pointWords[d.foot][0]+'。','Foot F is '+pointWords[d.foot][1]+'.'));
    if(x&&u.visible('equation')){
      const first=d.op==='sum'||d.a>=d.b?'α':'β',second=first==='α'?'β':'α';
      details+=evidence('equation',u.math('h (tan '+first+(d.op==='sum'?' + ':' − ')+'tan '+second+') = 60')+
        note(u,'α、β 分別是 A、B 的視線與南北方向夾的較小角。'+(s.relation?(s.relation===d.op?'你的運算符合垂足的位置。':'請比較垂足在兩站之間還是以外。'):''),
          'α and β are the smaller offsets from the north–south line at A and B. '+(s.relation?(s.relation===d.op?'Your operation fits the foot position.':'Recheck whether the foot lies between or beyond the stations.') :'')));
    }
    if(x&&u.visible('solution'))details+=evidence('solution',u.math('TF ≈ '+round(d.h)+' m')+note(u,'TF 垂直於完整岸線，所以是最短距離。','TF is perpendicular to the full shoreline, giving the shortest distance.'));
    return G.workspace(board,panel)+buttons(...(fwd?[reveal(u,'forward-a','顯示 A 讀數','Show observation at A')]:[]),
      reveal(u,'second','顯示 B 讀數','Show observation at B'),reveal(u,'offsets','比較水平位移','Compare horizontal offsets'),reveal(u,'equation','顯示岸線方程','Show shoreline equation'),reveal(u,'solution','求最短距離','Find shortest distance'))+details;
  }
  const surveyModule={title:bi('岸線測量與定位','Shoreline survey and location'),fragment:'survey',initial:surveyInitial,act:surveyAct,move:surveyMove,render:surveyRender};
  const rand=(r,list)=>list[G.integer(r,0,list.length-1)];
  const numInput=raw=>N.parse(String(raw??'').normalize('NFKC').trim().replace(/\s*°$/,'').trim());
  const plainNum=(raw,n)=>N.same(N.parse(String(raw??'').normalize('NFKC').trim().replace(/\s*(?:m|米)$/i,'').trim()),N.parse(String(n)));
  const degreesOK=(raw,n)=>{const f=numInput(raw);return !!f&&f[0]>=0n&&f[0]<360n*f[1]&&N.same(f,N.parse(String(n)));};
  function compassEntry(raw){
    let s=String(raw??'').normalize('NFKC').trim().toUpperCase().replace(/\s|°/g,'').replaceAll('NORTH','N').replaceAll('SOUTH','S').replaceAll('EAST','E').replaceAll('WEST','W')
      .replace(/正/g,'').replace(/北/g,'N').replace(/南/g,'S').replace(/東/g,'E').replace(/西/g,'W').replace(/度/g,'');
    const chinese=/^([NS])偏([EW])(\d+(?:\.\d+)?)$/.exec(s);if(chinese)s=chinese[1]+chinese[3]+chinese[2];
    if(letters.includes(s))return {card:s};
    const m=/^([NS])(\d+(?:\.\d+)?)([EW])$/.exec(s);return m&&+m[2]>0&&+m[2]<90?{start:m[1],end:m[3],angle:+m[2]}:null;
  }
  function compassOK(raw,b,places=2){
    const s=compassEntry(raw),wanted=compass(b);return !!s&&!!wanted&&(wanted.card?s.card===wanted.card:s.start===wanted.start&&s.end===wanted.end&&Math.abs(s.angle-round(wanted.angle,places))<1e-9);
  }
  function axes(v,p){return north(v,p,21);}
  function routeFigure(places,order){
    return u=>G.labelledFigure(u,bi('站點行程平面圖','Plan of the route'),places,[],order,[],v=>axes(v,Object.values(places)[0]));
  }
  const types=[['reverse','convert'],['return','outward'],['interior','exterior']];
  const whyRange=s=>['distance','range','distancealongtheray','distancefromthestation','howfar','distancealongthesightline','距離','距站距離','沿射線的距離','沿視線的距離','觀測距離','與觀測站的距離'].includes(String(s??'').toLowerCase().replace(/[\s.]/g,''));
  const tripleReason=bi('在直角三角形中，用南北向距離作羅盤角的鄰邊。從題目指定的站出發。','Use the north–south displacement as the adjacent leg of the compass offset. Start at the station named after “from”.');
  function generate(r,level,forced,first=false){
    const kind=forced||rand(r,types[level]);
    let prompt,fields,answer,grade,hint,solution,diagnose,figure;
    if(level===0){
      const t=first?8:rand(r,[0,7,8,27,45,66,89,90,110,143,172,180,211,249,270,281,316,338.5,359.6]),rev=round(wrap(t+180),4),places=Number.isInteger(t)?0:1;
      const [s,v]=first?['S','P']:rand(r,[['A','B'],['Q','T'],['H','M'],['S','P']]);
      if(kind==='reverse'){
        prompt=bi('從 '+s+' 觀測 '+v+' 的真方位角是 '+trueText(t,places)+'。求從 '+v+' 觀測 '+s+' 的真方位角，並把原來從 '+s+' 的方向寫成羅盤方位角。',
          'The true bearing of '+v+' from '+s+' is '+trueText(t,places)+'. Give the true bearing of '+s+' from '+v+', and write the original direction from '+s+' as a compass bearing.');
        fields=[bi('反向真方位角（°）','Reverse true bearing (°)'),bi('原方向的羅盤方位角','Original compass bearing')];
        answer=[trueText(rev,places),compassText(t,places)];grade=x=>Array.isArray(x)&&x.length===2&&degreesOK(x[0],rev)&&compassOK(x[1],t,places);
      }else{
        prompt=bi('從 '+s+' 觀測 '+v+' 的羅盤方位角是 '+compassText(t,places)+'。求由 '+s+' 出發的真方位角，並寫出從 '+v+' 觀測 '+s+' 的羅盤方位角。',
          'The compass bearing of '+v+' from '+s+' is '+compassText(t,places)+'. Convert the original direction to a true bearing, then give the compass bearing of '+s+' from '+v+'.');
        fields=[bi('原方向的真方位角（°）','Original true bearing (°)'),bi('反向的羅盤方位角','Reverse compass bearing')];
        answer=[trueText(t,places),compassText(rev,places)];grade=x=>Array.isArray(x)&&x.length===2&&degreesOK(x[0],t)&&compassOK(x[1],rev,places);
      }
      hint=bi('從正北順時針讀真方位角。換觀測站時方向轉半圈，斜向羅盤名稱的南北及東西都對調。','Read true bearings clockwise from north. Reversing the observer turns the direction half a turn and swaps both letters of a quadrant bearing.');
      diagnose=x=>Array.isArray(x)&&degreesOK(x[0],kind==='reverse'?t:rev)?bi('這是另一站看到的方向。把北線放在題目指定的觀測站，再轉半圈。','That reading uses the other observer. Anchor north at the named station and turn half a revolution.'):hint;
      solution=bi(v+' 從 '+s+' 是 '+trueText(t,places)+'（'+compassText(t,places)+'）；反向是 '+trueText(rev,places)+'（'+compassText(rev,places)+'）。真方位角的整數部分寫三位。',
        v+' from '+s+' is '+trueText(t,places)+' ('+compassText(t,places)+'). The reverse is '+trueText(rev,places)+' ('+compassText(rev,places)+'). Pad the integer part of a true bearing to three digits.');
    }else if(level===1){
      const [a,b,hyp]=first?[9,12,15]:rand(r,[[3,4,5],[4,3,5],[6,8,10],[8,6,10],[9,12,15],[5,12,13],[12,5,13],[8,15,17],[15,8,17]]);
      const dx=(first?-1:rand(r,[-1,1]))*a,dy=(first?1:rand(r,[-1,1]))*b,dirX=dx<0?bi('西','west'):bi('東','east'),dirY=dy<0?bi('南','south'):bi('北','north');
      const home=kind==='return',d=home?[-dx,-dy]:[dx,dy],t=angleOf(d),int=Number(trueText(t).slice(0,-1));
      prompt=bi('從營地 H 先向'+dirX[0]+'走 '+a+' m 到 J，再向'+dirY[0]+'走 '+b+' m 到 K。求 H、K 的直線距離，以及'+(home?'從 K 返回 H':'從 H 直望 K')+'的真方位角（取至最接近的度）。',
        'From camp H walk '+a+' m '+dirX[1]+' to J, then '+b+' m '+dirY[1]+' to K. Find the straight-line distance HK and the true bearing '+(home?'of H from K':'of K from H')+' to the nearest degree.');
      figure=routeFigure({H:origin,J:[dx,0],K:[dx,dy]},[['H','J'],['J','K']]);
      fields=[bi('直線距離（m）','Straight-line distance (m)'),bi('真方位角（最接近的度）','True bearing (nearest degree)')];answer=[hyp,trueText(t)];
      grade=x=>Array.isArray(x)&&x.length===2&&plainNum(x[0],hyp)&&degreesOK(x[1],int);
      hint=tripleReason;
      diagnose=x=>Array.isArray(x)&&degreesOK(x[1],Number(trueText(t+180).slice(0,-1)))?bi('這是相反行程。把北線移到指定的起點，保留地圖上的行程。','That bearing describes the reverse journey. Keep the route and move the north axis to the specified origin.'):
        Array.isArray(x)&&plainNum(x[0],a+b)?bi('這是兩段路程之和；直線距離是直角三角形的斜邊。','That sums the walked distances. The straight return path is the hypotenuse.'):tripleReason;
      solution=bi('直線距離 = '+hyp+' m。所求方向為 '+compassText(t)+'，真方位角取至整度是 '+trueText(t)+'。','The straight distance is '+hyp+' m. The direction is '+compassText(t)+', or '+trueText(t)+' as a true bearing to the nearest degree.');
    }else{
      const exterior=kind==='exterior',parts=first?[3,5,4,9]:rand(r,[[3,5,4,6],[5,7,4,9],[2,5,3,8],[4,7,5,12],[3,7,5,9],[3,5,4,9]]);
      const [a,b,den,k]=parts,h=den*k,w=(exterior&&(!first&&r()<.5)?a:b)*k;
      const west=exterior?(w===a*k?-a*k:b*k):a*k,span=exterior?(b-a)*k:(a+b)*k,eastOffset=west-span;
      const q1=N.frac(Math.abs(west),h),q2=N.frac(Math.abs(eastOffset),h),dir1=west>=0?'E':'W',dir2=eastOffset>=0?'E':'W';
      const readings='Nα'+dir1+', tan α = '+fracLabel(q1)+ ' · Nβ'+dir2+', tan β = '+fracLabel(q2);
      prompt=bi('A、B 在東西向的直線岸上，B 在 A 以東 '+span+' m。目標在岸北，從 A 和 B 測得的羅盤讀數依次為 '+readings+'。F 是目標在完整岸線上的垂足。求離岸距離、AF 及 BF。若只有一個方位讀數，目標沿射線的哪個量仍可改變？',
        'On a straight east–west shore B is '+span+' m east of A. A marker north of the shore is observed from A and B respectively: '+readings+'. F is its perpendicular foot on the full shore line. Find the offshore distance, AF and BF. With just one bearing, which quantity along the ray remains free?');
      fields=[bi('到岸線的垂距（m）','Perpendicular distance to shore (m)'),bi('AF（m）','AF (m)'),bi('BF（m）','BF (m)'),bi('一條視線仍未決定的量','Quantity still free with one sightline')];
      answer=[h,Math.abs(west),Math.abs(eastOffset),'range'];grade=x=>Array.isArray(x)&&x.length===4&&answer.slice(0,3).every((v,i)=>plainNum(x[i],v))&&whyRange(x[3]);
      hint=bi('設垂直距離為 h。兩個南北方向的羅盤角分別給出 AF/h 和 BF/h，比較兩站的東西轉向。','Set the perpendicular distance to h. The compass offsets supply AF/h and BF/h. Compare the east–west sense from the two stations.');
      diagnose=x=>Array.isArray(x)&&answer.slice(0,3).every((v,i)=>plainNum(x[i],v))?bi('三個長度均正確。一條視線已定方向，還可沿視線移動甚麼距離？','All three lengths agree. One sightline fixes direction; how far along it could the marker lie?'):exterior?bi('兩站的轉向相同，垂足在兩站外。兩個水平位移之差才是 AB。','Both observers turn the same way. The foot is beyond the stations and the difference of horizontal offsets is AB.'):hint;
      solution=bi('兩個水平位移的'+(exterior?'差':'和')+'為 '+span+' m，解得 h = '+h+' m、AF = '+Math.abs(west)+' m、BF = '+Math.abs(eastOffset)+' m。一條視線只定方向，沿線距離仍可任取正值。',
        'The '+(exterior?'difference':'sum')+' of the horizontal offsets is '+span+' m, giving h = '+h+' m, AF = '+Math.abs(west)+' m and BF = '+Math.abs(eastOffset)+' m. One sightline leaves any positive range possible.');
    }
    return {kind,prompt,fields,figure,answer,grade,hint,diagnose,solution};
  }
  const visits=[0,0,0],section={number:3,path:'8.3-bearings',title:bi('方位角','Bearings'),modules:[compassModule,surveyModule],generate,
    practice(r,level){const n=visits[level]++;return generate(r,level,types[level][n%types[level].length],n===0);},
    practiceText(t){return M.escape(t).replace(/(\d+)\/(\d+)/g,(_,n,d)=>M.fraction(n,d));}};
  root.S3Applications||={};root.S3Applications[3]=section;
  if(typeof module!=='undefined'&&module.exports)module.exports={section,compass,compassText,trueText,compassEntry,realBearing,rayMeeting,shoreMath,trialOutcome,bearingPair,viewCompass,fromCompass,direction,angleOf};
})(globalThis);
