(function(root){
  const G=root.S1Planar, C=G.colors;
  const raysColors=[C.teal,C.blue,C.purple,C.orange];
  const f=G.frame(320,182,39),center=[0,0];
  const change=(s,key,value)=>({...s,[key]:Number(value)});
  const range=(u,s,key,title,a,b)=>u.range(key,title,s[key],a,b);
  const toggle=(s,key)=>({...s,[key]:!s[key]});
  function type(angle){
    if(angle===0)return ['零角','Zero angle'];
    if(angle<90)return ['銳角','Acute angle'];
    if(angle===90)return ['直角','Right angle'];
    if(angle<180)return ['鈍角','Obtuse angle'];
    if(angle===180)return ['平角','Straight angle'];
    if(angle<360)return ['優角','Reflex angle'];
    return ['周角','Complete turn'];
  }
  function crossing(a,b){
    const delta=G.turn(b-a)%180;
    return delta===0?[]:[{start:a,span:delta},{start:a+delta,span:180-delta},
      {start:a+180,span:delta},{start:a+180+delta,span:180-delta}];
  }
  function sectors(rays){
    const sorted=rays.map(G.turn).sort((a,b)=>a-b);
    return sorted.map((start,i)=>({start,span:G.turn(sorted[(i+1)%sorted.length]-start)}));
  }
  function full(view,p,theta,len,color=C.ink,width=2.6){
    return G.line(view,G.at(p,theta+180,len),G.at(p,theta,len),color,width);
  }
  function lengthFor(theta,h=3.8,w=7.3){
    const [x,y]=G.direction(theta);
    return Math.min(w/Math.max(1e-8,Math.abs(x)),h/Math.max(1e-8,Math.abs(y)));
  }
  function sectorLabel(view,p,part,r,text,color,size=19){
    return G.label(view,G.at(p,part.start+part.span/2,r),text,color,size);
  }
  function sweep(view,p,part,r,color,selected=false,markRight=true){
    const innerRadius=r+.04;
    return G.wedge(view,p,part.start,part.span,innerRadius,color,selected)+
      (markRight&&G.near(part.span,90)?G.right(view,p,part.start,.39,color):'');
  }
  function intersectionQuestionDiagram(a,b,chosen){
    const parts=crossing(a,b);
    const avoidText=parts.some(v=>v.span<20);
    const lines=[a,b].map((theta,i)=>full(f,center,theta,lengthFor(theta),i?C.blue:C.ink)).join('');
    const angles=parts.map((v,i)=>{
      const radius=avoidText?1.15:.9;
      const label=i===0?G.angleText(v.span):'ABCD'[i];
      return sweep(f,center,v,radius,raysColors[i],i===chosen)+
        sectorLabel(f,center,v,radius+(avoidText?.40+i%2*.45:.26),label,raysColors[i],20);
    }).join('');
    return lines+angles+G.point(f,center,C.ink,3.8);
  }
  function safeLine(s,key,value){
    const deg=Math.round(G.turn(Number(value)))%360;
    const other=s[key==='a'?'b':'a'];
    if(G.turn(deg-other)%180<6||G.turn(deg-other)%180>174)return s;
    return {...s,[key]:deg};
  }
  function angleLayer(key,body){
    return `<g data-angle-reveal="${key}">${body}</g>`;
  }
  function directionControls(u,visible,body){
    return G.actions(u.button('directions',['精確設定方向','Set directions precisely'],'toggle',visible))+(visible?body:'');
  }
  function setPresentation(s,key,value){
    return {...s,presentation:{...s.presentation,[key]:value??!s.presentation[key]}};
  }
  const crosses={
    title:['相交直線及對頂角','Intersecting lines and vertically opposite angles'],
    presentationActions:['adjacent','opposite','values','directions','opposite-pair'],
    initial:()=>({a:16,b:73,presentation:{relation:null,values:false,directions:false,oppositePair:0}}),
    render(s,u){
      const p=s.presentation;
      const parts=crossing(s.a,s.b), labels='ABCD';
      const opposing=[p.oppositePair,p.oppositePair+2];
      const adjacent=p.relation==='adjacent',opposite=p.relation==='opposite';
      let body=[s.a,s.b].map((theta,i)=>{
        const length=lengthFor(theta),color=i?C.blue:C.ink;
        return full(f,center,theta,length,color)+G.mark(f,G.at(center,theta,length-.25),i?'b':'a',color,
          i?u.t('旋轉第二條直線','Rotate the second line'):u.t('旋轉第一條直線','Rotate the first line'));
      }).join('')+G.point(f,center,C.ink,3.8);
      if(adjacent)body+=angleLayer('adjacent',[0,1].map(i=>sweep(f,center,parts[i],.87,i?C.orange:C.blue,true,p.values)).join(''));
      if(opposite)body+=angleLayer('opposite',opposing.map(i=>sweep(f,center,parts[i],.96,C.teal,true,p.values)).join(''));
      const named=adjacent?[0,1]:opposite?opposing:[];
      if(p.values||named.length)body+=angleLayer(p.values?'values':'names',parts.map((v,i)=>{
        if(named.length&&!named.includes(i))return '';
        const value=p.values?G.angleText(v.span):'';
        const name=named.includes(i)?labels[i]:'';
        const radius=1.43+(v.span<20?.40:0);
        return sectorLabel(f,center,v,radius,[name,value].filter(Boolean).join(' '),C.ink,18);
      }).join(''));
      const prompt='<p>'+u.t('轉動其中一條直線。哪些角會一起變大？哪些角的和會保持不變？',
        'Rotate one line. Which angles grow together? Which angles keep the same sum?')+'</p>';
      const adjacentRule=adjacent&&p.values?'<p data-angle-rule="adjacent">'+u.t('直線上的鄰角 A 和 B 的和為 180°。',
        'Adjacent angles A and B on a straight line sum to 180°.')+'</p>':'';
      const pairName=opposing.map(i=>labels[i]).join('、');
      const oppositeRule=opposite&&p.values?'<p data-angle-rule="opposite">'+u.t(`對頂角 ${pairName} 相等。`,
        `Vertically opposite angles ${opposing.map(i=>labels[i]).join(' and ')} are equal.`)+'</p>':'';
      return G.workspace(u.svg(body,u.t('拖動兩條相交直線','Drag either intersecting line'),640,360,'group')+adjacentRule+oppositeRule,
        prompt+G.actions(u.button('adjacent',['鄰角','Adjacent angles'],'toggle',adjacent)+
        u.button('opposite',['對頂角','Vertically opposite angles'],'toggle',opposite)+
        u.button('values',['角度數值','Angle measures'],'toggle',p.values))+
        (opposite?G.actions(['A、C','B、D'].map((label,i)=>
          u.button('opposite-pair',[label,label.replace('、',' and ')],i,p.oppositePair===i)).join('')):'')+
        directionControls(u,p.directions,range(u,s,'a',['第一條直線方向','First line orientation'],0,359)+
          range(u,s,'b',['第二條直線方向','Second line orientation'],0,359)));
    },
    act(s,key,value){
      if(key==='opposite-pair')return value!==undefined&&[0,1].includes(Number(value))?setPresentation(s,'oppositePair',Number(value)):s;
      if(key==='adjacent'||key==='opposite')return setPresentation(s,'relation',s.presentation.relation===key?false:key);
      if(this.presentationActions.includes(key))return setPresentation(s,key);
      return ['a','b'].includes(key)?safeLine(s,key,value):s;
    },
    move(s,key,pt){return ['a','b'].includes(key)?safeLine(s,key,G.bearing(f.world(pt))):s;}
  };
  const roundPoint={
    title:['一點周圍','Angles at a point'],
    presentationActions:['angles','values','sum','directions'],
    initial:()=>({a:35,b:145,c:263,presentation:{angles:false,values:false,sum:false,directions:false}}),
    render(s,u){
      const p=s.presentation,rays=[s.a,s.b,s.c],ordered=sectors(rays);
      const first=ordered.findIndex(v=>v.start===s.a),data=[...ordered.slice(first),...ordered.slice(0,first)];
      const body=rays.map((theta,i)=>{
        const handle=G.at(center,theta,lengthFor(theta)-.25);
        return G.arrow(f,center,G.at(center,theta,lengthFor(theta)),raysColors[i],2.8)+
          G.mark(f,handle,'abc'[i],raysColors[i],u.t(`旋轉射線 ${'ABC'[i]}`,`Rotate ray ${'ABC'[i]}`));
      }).join('')+G.point(f,center,C.ink)+
        (p.angles?angleLayer('at-point',data.map((a,i)=>sweep(f,center,a,1.14,raysColors[i],true,p.values)).join('')):'')+
        (p.values?angleLayer('values',data.map((a,i)=>
          sectorLabel(f,center,a,a.span<23?1.78:1.44,G.angleText(a.span),raysColors[i])).join('')):'');
      const sum=p.sum?'<div data-angle-rule="at-point"><p>'+u.t('同頂角的和是 360°。','Angles at a point sum to 360°.')+'</p>'+
        (p.values?u.math(data.map(v=>G.angleText(v.span)).join(' + ')+' = 360°'):'')+'</div>':'';
      return G.workspace(u.svg(body,u.t('拖動共用一個頂點的射線','Drag the rays that share a vertex'),640,360,'group')+sum,
        '<p>'+u.t('拖動一條射線。當兩個角的大小改變時，繞頂點一圈的總角度會怎樣？',
          'Drag one ray. What happens to the total turn around the vertex when two angles change?')+'</p>'+
        G.actions(u.button('angles',['同頂角','Angles at a point'],'toggle',p.angles)+
          u.button('values',['角度數值','Angle measures'],'toggle',p.values)+
          u.button('sum',['同頂角的和','Sum of angles at a point'],'toggle',p.sum))+
        directionControls(u,p.directions,['a','b','c'].map((key,i)=>range(u,s,key,[`射線 ${'ABC'[i]}`,`Ray ${'ABC'[i]}`],0,359)).join('')));
    },
    act(s,key,value){
      if(this.presentationActions.includes(key))return setPresentation(s,key);
      if(!['a','b','c'].includes(key))return s;
      const angle=Math.round(G.turn(+value));
      const other=['a','b','c'].filter(k=>k!==key);
      return other.some(k=>{const d=G.turn(s[k]-angle);return Math.min(d,360-d)<12;})?s:change(s,key,angle%360);
    },
    move(s,key,pt){return this.act(s,key,G.bearing(f.world(pt)));}
  };
  const types={
    title:['角的種類','Types of angles'],
    presentationActions:['arc','measure','classification','directions'],
    initial:()=>({angle:240,presentation:{arc:false,measure:false,classification:false,directions:false}}),
    render(s,u){
      const p=s.presentation,theta=s.angle,limit=lengthFor(theta),ray=G.at(center,theta,limit-.25);
      const body=G.arrow(f,center,[6.5,0],C.ink,2.8)+G.arrow(f,center,G.at(center,theta,limit),C.teal,2.8)+
        G.mark(f,ray,'angle',C.teal,u.t('旋轉射線','Rotate the ray'))+G.point(f,center,C.ink,4)+
        (p.arc?angleLayer('arc',G.arc(f,center,0,theta,1.28,C.purple)+(theta===90&&p.measure?G.right(f,center,0,.49,C.purple):'')):'')+
        (p.measure?angleLayer('values',G.label(f,G.at(center,theta/2,1.64),G.angleText(theta),C.purple,22)):'');
      return G.workspace(u.svg(body,u.t('旋轉射線比較角的種類','Rotate the ray to compare angle types'),640,360,'group')+
        (p.classification?'<p data-angle-rule="classification">'+u.text(type(theta))+'</p>':''),
        G.actions(u.button('arc',['標示角域','Mark angle'],'toggle',p.arc)+
          u.button('measure',['角度數值','Angle measure'],'toggle',p.measure)+
          u.button('classification',['角的種類','Angle type'],'toggle',p.classification))+
        directionControls(u,p.directions,range(u,s,'angle',['轉動角度','Turn angle'],0,360)+
          G.actions([35,90,125,180,240,360].map(v=>u.button('angle',v+'°',v,theta===v)).join(''))));
    },
    act(s,key,v){return this.presentationActions.includes(key)?setPresentation(s,key):key==='angle'?change(s,key,v):s;},
    move(s,key,pt){return key==='angle'?change(s,'angle',Math.round(G.bearing(f.world(pt)))%360):s;}
  };
  const parallelLimits={transversal:[30,150],base:[-10,10],tilt:[-15,15],upper:[1.2,2],lower:[-2,-1.2]};
  function parallelGeometry(s){
    const transversal=G.direction(s.transversal);
    const top=G.mul(transversal,s.upper/transversal[1]),bottom=G.mul(transversal,s.lower/transversal[1]);
    const lowerAngle=s.lock?s.base:s.base+s.tilt;
    const upper=crossing(s.base,s.transversal),lower=crossing(lowerAngle,s.transversal);
    const parallel=Math.abs(G.cross(G.direction(s.base),G.direction(lowerAngle)))<G.epsilon;
    const angles={};
    for(const [id,point,other,theta,parts] of [['U',top,bottom,s.base,upper],['L',bottom,top,lowerAngle,lower]]){
      const line=G.direction(theta),towardOther=Math.sign(G.cross(line,G.sub(other,point)));
      parts.forEach((part,i)=>{
        const ray=G.direction(part.start+part.span/2);
        const lineSide=Math.sign(G.cross(line,ray));
        const key=id+i;
        angles[key]={...part,key,id,point,ray,lineSide,inside:lineSide===towardOther,
          transversalSide:Math.sign(G.cross(transversal,ray)),label:'abcdefgh'[(id==='U'?0:4)+i]};
      });
    }
    return {top,bottom,lowerAngle,upper,lower,parallel,angles};
  }
  function angleRelation(model,p,q){
    const first=model.angles[p],second=model.angles[q];
    if(!first||!second||p===q)return 'other';
    if(first.id===second.id)return G.near(G.dot(first.ray,second.ray),-1)?'opposite':'other';
    const sameSide=first.transversalSide===second.transversalSide;
    if(sameSide&&first.lineSide===second.lineSide)return 'corresponding';
    if(first.inside&&second.inside)return sameSide?'interior':'alternate';
    return 'other';
  }
  function parallelPairs(model,relation){
    const keys=Object.keys(model.angles),pairs=[];
    keys.forEach((key,i)=>keys.slice(i+1).forEach(other=>{
      if(angleRelation(model,key,other)===relation)pairs.push([key,other]);
    }));
    return pairs;
  }
  const relationNames={corresponding:['同位角','Corresponding angles'],alternate:['內錯角','Alternate angles'],
    interior:['同旁內角','Interior angles on the same side'],opposite:['對頂角','Vertically opposite angles']};
  const relationReasons={corresponding:['兩線平行，同位角相等（corr. ∠s, ∥ lines）。','Corresponding angles are equal on parallel lines (corr. ∠s, ∥ lines).'],
    alternate:['兩線平行，內錯角相等（alt. ∠s, ∥ lines）。','Alternate angles are equal on parallel lines (alt. ∠s, ∥ lines).'],
    interior:['兩線平行，同旁內角的和為 180°（int. ∠s, ∥ lines）。','Interior angles on the same side sum to 180° on parallel lines (int. ∠s, ∥ lines).'],
    opposite:['兩條直線相交，對頂角相等。','Two lines intersect, so their vertically opposite angles are equal.']};
  function parallelMark(p,theta){
    const q=G.at(p,theta,2.6),a=G.at(q,theta+135,.23),b=G.at(q,theta-135,.23);
    return '<g data-parallel-mark>'+G.line(f,a,q,C.ink,2)+G.line(f,b,q,C.ink,2)+'</g>';
  }
  function placeAngleLabel(part,value,startRadius,occupied,turns=[0]){
    const width=value.length*9.5+6,height=27;
    const angle=part.start+part.span/2;
    for(const turn of turns)for(const offset of [0,.24,.48,.72,.96,1.2,1.44,-.22,-.44]){
      const at=G.at(part.point,angle+turn,startRadius+offset),[x,y]=f.point(at);
      const box=[x-width/2,y-height/2,x+width/2,y+height/2];
      if(box[0]<5||box[1]<5||box[2]>635||box[3]>355)continue;
      const overlap=occupied.some(([l,t,r,b])=>box[0]<r&&l<box[2]&&box[1]<b&&t<box[3]);
      if(!overlap){
        occupied.push(box);
        return at;
      }
    }
    return G.at(part.point,angle,startRadius);
  }
  function parallelBody(s,model,{picks=[],targets=[],labels=false,measures=false,captions={},ui}={}){
    let body=full(f,model.top,s.base,9,C.ink)+full(f,model.bottom,model.lowerAngle,9,C.ink)+
      full(f,center,s.transversal,lengthFor(s.transversal),C.purple,2.5);
    if(model.parallel)body+=parallelMark(model.top,s.base)+parallelMark(model.bottom,model.lowerAngle);
    const texts=[];
    for(const part of Object.values(model.angles)){
      const {key,point,span,label}=part;
      const selected=picks.includes(key),radius=.94;
      if(selected)body+='<g data-parallel-domain="'+key+'">'+sweep(f,point,part,radius,C.teal,true,measures)+'</g>';
      const value=selected&&measures?(captions[key]??G.angleText(span)):'';
      const caption=[labels?label:'',value].filter(Boolean).join(' ');
      if(caption)texts.push({part,value,caption});
      if(targets.includes(key)){
        const name=ui.escape(ui.t('選角 '+label,'Select angle '+label));
        body+='<g class="parallel-angle-target" data-lab-action="pick" data-value="'+key+'" tabindex="0" role="button" aria-label="'+name+'">'+
          G.wedge(f,point,part.start,span,1.15,'transparent')+'</g>';
      }
    }
    const occupied=[];
    // Give the currently selected measures first choice of space, then place the neutral labels.
    for(const {part,value,caption} of texts.sort((a,b)=>Number(Boolean(b.value))-Number(Boolean(a.value)))){
      const position=placeAngleLabel(part,caption,value?1.36:1.22,occupied);
      const [x,y]=f.point(position);
      const hit=targets.includes(part.key)?
        '<rect data-lab-action="pick" data-value="'+part.key+'" x="'+(x-21)+'" y="'+(y-16)+
        '" width="42" height="32" fill="transparent" style="cursor:pointer" aria-hidden="true"/>':'';
      body+='<g '+(value?'data-parallel-measure':'data-parallel-label')+'="'+part.key+'">'+
        hit+G.label(f,position,caption,value?C.ink:C.muted,19)+'</g>';
    }
    if(!ui)return body;
    const t=G.at(center,s.transversal,lengthFor(s.transversal)-.17);
    body+=G.mark(f,t,'transversal',C.purple,ui.t('拖動截線','Drag the transversal'))+
      G.mark(f,model.top,'upper',C.ink,ui.t('移動上方交點','Move the upper intersection'),5)+
      G.mark(f,model.bottom,'lower',C.ink,ui.t('移動下方交點','Move the lower intersection'),5);
    if(!s.lock){
      body+=G.mark(f,G.at(model.bottom,model.lowerAngle,2.05),'tilt',C.teal,ui.t('拖動下方直線','Drag the lower line'));
    }
    return body;
  }
  function angleValue(model,key){return model.angles[key].span;}
  function updateParallel(s,key,value){
    if(!Object.hasOwn(parallelLimits,key)||!Number.isFinite(Number(value)))return s;
    const step=key==='upper'||key==='lower'?1:0;
    const next=G.clamp(G.round(Number(value),step),...parallelLimits[key]);
    return next===s[key]?s:{...s,[key]:next};
  }
  function setParallelView(s,updates){return {...s,presentation:{...s.presentation,...updates}};}
  const parallelWorkspace={
    title:['拖動截線、選取一對角','Drag the transversal and select an angle pair'],
    presentationActions:['preset','labels','directions','show','next-pair','pick'],
    initial:()=>({transversal:61,base:0,tilt:0,upper:1.6,lower:-1.6,lock:true,
      presentation:{relation:null,pair:0,labels:false,measures:false,directions:false}}),
    render(s,u){
      const model=parallelGeometry(s), view=s.presentation;
      const pairs=view.relation?parallelPairs(model,view.relation):[], picks=pairs[view.pair]||[];
      const picture=parallelBody(s,model,{picks,targets:pairs.flat(),labels:view.labels,measures:view.measures,ui:u});
      let evidence='';
      if(picks.length&&view.measures){
        const [a,b]=picks.map(key=>angleValue(model,key));
        const equation=view.relation==='interior'?G.angleText(a)+' + '+G.angleText(b)+' = '+G.angleText(a+b):
          G.angleText(a)+(G.near(a,b)?' = ':' ≠ ')+G.angleText(b);
        const sum=G.angleText(a+b);
        const conclusion=model.parallel||view.relation==='opposite'?relationReasons[view.relation]:
          view.relation==='interior'?
            ['這一對仍是同旁內角。兩線不平行，這一對的角度和是 '+sum+'。','This is still a same-side interior pair. The lines are not parallel. These angles add to '+sum+'.']:
            [`這一對仍是${relationNames[view.relation][0]}。兩線不平行，這一對的實測角度不同。`,
              `The position still makes these ${relationNames[view.relation][1].toLowerCase()}. The lines are not parallel. This pair has different measurements.`];
        evidence='<div data-parallel-conclusion>'+u.math(equation)+'<p>'+u.text(conclusion)+'</p></div>';
      }
      const choose=G.actions(Object.entries(relationNames).map(([key,name])=>
        u.button('preset',name,key,view.relation===key)).join(''));
      const reveal=picks.length?G.actions(u.button('next-pair',['換另一對','Next pair'])+
        u.button('show',view.measures?['隱藏角度及結論','Hide measures and conclusion']:['揭示角度及結論','Reveal measures and conclusion'],undefined,view.measures)):'';
      const controls=G.actions(u.button('labels',['八角標記 a–h','Eight labels a–h'],undefined,view.labels)+
        u.button('lock',s.lock?['解除平行鎖定','Unlock parallel lines']:['鎖定為平行線','Lock as parallel'],undefined,s.lock)+
        u.button('directions',['精確調整方向','Precise directions'],undefined,view.directions));
      const directions=view.directions?range(u,s,'transversal',['截線方向','Transversal direction'],...parallelLimits.transversal)+
        range(u,s,'base',['上方直線方向','Upper line direction'],...parallelLimits.base)+
        (!s.lock?range(u,s,'tilt',['下線相對傾斜','Lower line tilt'],...parallelLimits.tilt):''):'';
      const hint=picks.length?'<p class="lab-caption">'+u.t('點圖上的角或已顯示的字母，可直接選取配對。',
        'Select an angle or its visible letter to find the matching angle.')+'</p>':'';
      return G.workspace(u.svg(picture,u.t('兩條直線被一條截線相交','Two lines cut by a transversal'),640,360,'group')+evidence,
        choose+reveal+hint+controls+directions);
    },
    act(s,key,v){
      const view=s.presentation;
      if(key==='lock')return {...s,lock:!s.lock,tilt:0};
      if(key==='preset'&&Object.hasOwn(relationNames,v))return setParallelView(s,{relation:view.relation===v?null:v,pair:0,measures:false});
      if(key==='labels'||key==='directions')return setParallelView(s,{[key]:!view[key]});
      if(view.relation){
        if(key==='show')return setParallelView(s,{measures:!view.measures});
        if(key==='next-pair'||key==='pick'){
          const pairs=parallelPairs(parallelGeometry(s),view.relation);
          const pair=key==='next-pair'?(view.pair+1)%pairs.length:pairs.findIndex(keys=>keys.includes(v));
          if(pair>=0&&pair!==view.pair)return setParallelView(s,{pair});
        }
      }
      return updateParallel(s,key,v);
    },
    move(s,key,pt){
      const p=f.world(pt);
      if(key==='transversal')return updateParallel(s,key,G.bearing(p)%180);
      if(key==='upper'||key==='lower')return updateParallel(s,key,p[1]);
      if(key==='tilt'&&!s.lock){
        const direction=G.bearing(G.sub(p,parallelGeometry(s).bottom));
        return updateParallel(s,key,((direction-s.base+270)%180)-90);
      }
      return s;
    }
  };
  function triangleType(points){
    const angles=points.map((p,i)=>G.inner(points,i).span),lengths=points.map((p,i)=>G.norm(G.sub(p,points[(i+1)%3])));
    const max=Math.max(...angles);
    const angleType=G.near(max,90)?['直角三角形','Right triangle']:max>90?['鈍角三角形','Obtuse triangle']:['銳角三角形','Acute triangle'];
    const matches=lengths.filter((length,i)=>G.near(length,lengths[(i+1)%3])).length;
    return [angleType,matches===3?['等邊','Equilateral']:matches?['等腰','Isosceles']:['不等邊','Scalene']];
  }
  function assembly(parts,t){
    const hub=[0,-2.98];
    let start=0;
    return parts.map(p=>{
      const diff=((start-p.start+540)%360)-180;
      const wedge={p:G.lerp(p.p,hub,t),start:p.start+t*diff,span:p.span};
      start+=p.span;
      return wedge;
    });
  }
  function parallelAtApex(points){
    const [a,b,c]=points,base=G.bearing(G.sub(b,a));
    const left=G.cross(G.sub(b,a),G.sub(c,a))>0;
    const start=left?base+180:base;
    const sequence=left?[0,2,1]:[1,2,0];
    let next=start;
    return sequence.map(i=>{
      const span=G.inner(points,i).span,part={p:c,start:next,span,i};
      next+=span;
      return part;
    });
  }
  const tris={
    title:['拖動頂點與拼合內角','Drag vertices and assemble interior angles'],
    presentationActions:['angles','values','assembly','formula','parallel'],
    initial:()=>({points:[[-3,-1],[3,-1],[.8,2.3]],progress:0,
      presentation:{angles:false,values:false,assembly:false,formula:false,parallel:false}}),
    render(s,u){
      const p=s.presentation,pts=s.points,parts=pts.map((_,i)=>G.inner(pts,i)),labels=['A','B','C'];
      const anchor=pts.reduce(G.add).map(v=>v/3);
      const smallestSide=Math.min(...pts.map((point,i)=>G.norm(G.sub(point,pts[(i+1)%3]))));
      const radius=Math.min(.82,smallestSide*.36),pieceRadius=Math.max(.59,radius);
      const placed=p.assembly?assembly(parts,s.progress/100):null;
      let body=G.poly(f,pts,C.teal,C.teal,.06);
      if(p.angles)body+=angleLayer('triangle-angles',parts.map((v,i)=>G.arc(f,v.p,v.start,v.span,radius,raysColors[i])+
        (p.values&&G.near(v.span,90)?G.right(f,v.p,v.start,Math.min(radius,.45),raysColors[i]):'')).join(''));
      if(p.parallel){
        const theta=G.bearing(G.sub(pts[1],pts[0]));
        const start=theta+(G.cross(G.sub(pts[1],pts[0]),G.sub(pts[2],pts[0]))>0?180:0);
        const baseMark=G.at(G.midpoint(pts[0],pts[1]),start+180,2.6);
        const related=parallelAtApex(pts).map(v=>sweep(f,v.p,v,radius,raysColors[v.i],true,p.values));
        body+=angleLayer('triangle-parallel',full(f,pts[2],theta,7.8,C.purple,1.5)+
          parallelMark(baseMark,start)+parallelMark(pts[2],start)+related.join(''));
      }
      if(placed){
        body+=angleLayer('triangle-assembly',G.line(f,[-3,-2.98],[3,-2.98],C.muted,2)+
          placed.map((v,i)=>sweep(f,v.p,v,pieceRadius,raysColors[i],true,p.values)).join(''));
      }
      if(p.values){
        body+=angleLayer('triangle-values',(placed||parts).map((v,i)=>{
          const name=`∠${labels[i]} ${G.angleText(v.span)}`;
          if(placed&&s.progress===100){
            const annotation=G.add(v.p,[[2.42,.33],[0,1.38],[-2.42,.33]][i]);
            const inside=G.at(v.p,v.start+v.span/2,pieceRadius+.04);
            const outside=G.lerp(inside,annotation,i===1?.66:.55);
            return G.line(f,inside,outside,raysColors[i],1.5)+G.label(f,annotation,name,raysColors[i],19);
          }
          const r=(placed?pieceRadius:radius)+.38+(v.span<18?.37:0);
          return sectorLabel(f,v.p,v,r,name,raysColors[i],18);
        }).join(''));
      }
      const named=p.angles||p.values||p.formula||p.assembly||p.parallel;
      body+=pts.map((point,i)=>{
        const label=labels[i],away=G.direction(G.bearing(G.sub(point,anchor)));
        return G.mark(f,point,label,raysColors[i],u.t(`拖動頂點 ${label}`,`Drag vertex ${label}`))+
          (named?G.label(f,point,label,C.ink,21,[22*away[0],-21*away[1]]):'');
      }).join('');
      const observation=p.assembly?'<p>'+u.t('把三個角片移到同一點，比較拼合後兩端的射線。',
        'Bring the three pieces together. Compare the two outside rays.')+'</p>':'';
      const parallel=p.parallel?'<p>'+u.t('過 C 畫 AB 的平行線，用內錯角把 ∠A 和 ∠B 搬到 ∠C 的兩旁。',
        'Draw a line through C parallel to AB. Use alternate angles to place ∠A and ∠B beside ∠C.')+'</p>':'';
      const readings=p.values?'<p class="lab-caption">'+u.t('角度數值顯示至小數點後一位。','Angle measures are rounded to one decimal place.')+'</p>':'';
      const formula=p.formula?'<div data-angle-rule="triangle-sum">'+u.math('∠<i>A</i> + ∠<i>B</i> + ∠<i>C</i> = 180°')+'</div>':'';
      return G.workspace(u.svg(body,u.t('可拖動頂點的三角形','Triangle with draggable vertices'),640,360,'group')+
        formula+readings,
        '<p>'+u.t('先猜想：拖動頂點改變三角形形狀，三個內角的和會改變嗎？',
          'Predict first: does dragging a vertex change the sum of the three interior angles?')+'</p>'+
        G.actions(u.button('angles',['三個內角','Three interior angles'],'toggle',p.angles)+
          u.button('values',['角度數值','Angle measures'],'toggle',p.values)+
          u.button('assembly',['拼合角片','Assemble angle pieces'],'toggle',p.assembly)+
          u.button('formula',['內角和公式','Angle sum formula'],'toggle',p.formula)+
          u.button('parallel',['平行線解釋','Parallel-line explanation'],'toggle',p.parallel))+
        (p.assembly?observation+range(u,s,'progress',['拼合進度','Assembly progress'],0,100)+
          G.actions(u.button('progress',['移回頂點','Return pieces to vertices'],0,s.progress===0)+
            u.button('progress',['拼到同一點','Join pieces at one point'],100,s.progress===100)):'')+
        parallel+G.actions(u.button('sample',['銳角','Acute'],'acute')+
          u.button('sample',['直角','Right'],'right')+u.button('sample',['鈍角','Obtuse'],'obtuse')));
    },
    act(s,key,value){
      if(this.presentationActions.includes(key))return setPresentation(s,key);
      if(key==='progress'&&s.presentation.assembly&&Number.isFinite(Number(value)))return change(s,key,G.clamp(Number(value),0,100));
      const presets={acute:[[-3,-1],[3,-1],[0,2]],right:[[-3,-1],[3,-1],[-3,2]],obtuse:[[-3,-1],[3,-1],[-4,1.6]]};
      return key==='sample'&&value in presets?{...s,points:presets[value]}:s;
    },
    move(s,key,xy){
      const i='ABC'.indexOf(key);
      if(i<0)return s;
      const limits=[4.8,2.8],p=f.world(xy).map((v,i)=>G.clamp(Math.round(v*4)/4,-limits[i],limits[i]));
      const points=s.points.map((v,n)=>n===i?p:v);
      const area=Math.abs(G.cross(G.sub(points[1],points[0]),G.sub(points[2],points[0])));
      const minSide=Math.min(...points.map((p,i)=>G.norm(G.sub(p,points[(i+1)%3]))));
      return area<.65||minSide<.58?s:{...s,points};
    }
  };
  const degreeInput=value=>G.normalize(value).replace(/°$/,'').trim();
  function gradeDegreePair(value,first,second){
    const parts=G.normalize(value).split(',');
    return parts.length===2&&G.gradeNumber(degreeInput(parts[0]),first)&&G.gradeNumber(degreeInput(parts[1]),second);
  }
  function practiceFigure(body,description){
    return u=>u.svg(body,u.t(...description));
  }
  function genAtPoint(random){
    const angles=[G.integer(random,53,127),G.integer(random,57,121)];
    const answer=360-angles[0]-angles[1];
    const start=G.integer(random,0,359);
    const rays=[start,start+angles[0],start+angles[0]+angles[1]];
    const parts=rays.map((start,i)=>({start,span:[...angles,answer][i]}));
    const picture=rays.map(ray=>G.arrow(f,center,G.at(center,ray,lengthFor(ray)-.6),C.ink,2.5)).join('')+
      parts.map((part,i)=>sweep(f,center,part,1.22,raysColors[i])+sectorLabel(f,center,part,1.64,
        i===2?'x':G.angleText(angles[i]),raysColors[i],21)).join('');
    return {kind:'at-point',angles,rays,answer,figure:practiceFigure(picture,['一點周圍的三個角','Three angles around one point']),
      prompt:['三條射線從同一點伸出。求 x（度）。','Three rays start at one point. Find x in degrees.'],
      grade:v=>G.gradeNumber(degreeInput(v),answer),
      hint:['想想繞一點一周共有多少度。','Consider the total angle of one full turn.'],
      solution:[`同頂角的和為 360°，所以 x = 360° − ${angles[0]}° − ${angles[1]}° = ${answer}°。`,
        `Angles at a point make 360°, so x = 360° − ${angles[0]}° − ${angles[1]}° = ${answer}°.`]};
  }
  function genAngleType(random){
    const angle=G.integer(random,0,4), value=[G.integer(random,18,79),90,G.integer(random,100,168),180,G.integer(random,196,320)][angle];
    const answer=type(value), start=G.integer(random,5,355), r1=G.at(center,start,3),r2=G.at(center,start+value,3);
    const picture=G.arrow(f,center,r1,C.ink,2.5)+G.arrow(f,center,r2,C.ink,2.5)+
      sweep(f,center,{start,span:value},1.24,C.teal)+sectorLabel(f,center,{start,span:value},1.65,G.angleText(value),C.teal,21);
    return {kind:'angle-type',value,answer:answer[1],options:[45,90,135,180,240].map(type),
      figure:practiceFigure(picture,['兩條射線之間標示了一個角','An angle highlighted between two rays']),
      prompt:['圖中著色的角屬於哪一類？','How is the marked angle classified?'],
      grade:v=>(Array.isArray(v)?v:[v]).some(t=>answer.includes(String(t).trim())),
      hint:['把標示的角與直角及平角比較。','Compare the marked angle with a right angle and a straight angle.'],
      solution:[`${value}° 屬於${answer[0]}。`,`${value}° falls in the ${answer[1].toLowerCase()} category.`]};
  }
  function genIntersectionChain(random){
    const start=G.integer(random,0,179),a=G.integer(random,34,63),b=G.integer(random,38,68),unknown=180-a-b;
    const directions=[start,start+a,start+a+b];
    const lines=directions.map(theta=>full(f,center,theta,lengthFor(theta),C.ink)).join('');
    const captions=[G.angleText(a),G.angleText(b),'y','','','x'];
    const angles=[...directions,...directions.map(theta=>theta+180)].map((start,i)=>{
      if(!captions[i])return '';
      const part={start,span:[a,b,unknown][i%3]};
      return sweep(f,center,part,1.15,C.teal,true,false)+sectorLabel(f,center,part,1.72,captions[i],C.ink);
    }).join('');
    const answer=unknown+', '+unknown;
    return {kind:'intersection-chain',directions,a,b,unknown,answer,
      figure:practiceFigure(lines+angles,['三條相交直線，兩個已知角及未知角 y 和 x','Three intersecting straight lines with two given angles and unknown angles y and x']),
      prompt:['三條直線相交。求 y 和 x（度），按此順序用逗號分隔。','Three straight lines intersect. Find y and x in degrees. Enter them in that order, separated by a comma.'],
      grade:v=>gradeDegreePair(v,unknown,unknown),
      hint:['找出與 y 一起圍成平角的兩個已知角，再找 x 和 y 的位置關係。','Find the two known angles that make a straight angle with y. Then compare the positions of x and y.'],
      solution:[`直線上的角合共 180°，所以 y = 180° − ${a}° − ${b}° = ${unknown}°。x 與 y 是對頂角，所以 x = ${unknown}°。`,
        `Angles on a straight line sum to 180°, so y = 180° − ${a}° − ${b}° = ${unknown}°. Angles x and y are vertically opposite, so x = ${unknown}°.`]};
  }
  function genIntersect(random,level=1){
    if(level===0)return genAngleType(random);
    if(level===2)return genIntersectionChain(random);
    if(G.integer(random,0,2)===2)return genAtPoint(random);
    const a=G.integer(random,5,64), given=G.integer(random,25,155), b=(a+given)%180,id=G.integer(random,1,3);
    const answer=id===2?given:180-given;
    const figure=intersectionQuestionDiagram(a,b,id);
    return {kind:'intersection',a,b,given,id,answer,figure:practiceFigure(figure,['兩直線相交形成角 A、B、C、D','Intersecting straight lines with angles A, B, C, D']),
      prompt:[`圖中兩條直線相交，求圖中 ${'ABCD'[id]} 的角度。`,`Two straight lines intersect. Find angle ${'ABCD'[id]} in degrees.`],
      grade:v=>G.gradeNumber(degreeInput(v),answer),
      hint:['把要求的角與已知角比較，先看它們是否相鄰。','Compare the unknown and given angles. First check whether they are adjacent.'],
      solution:id===2?[`對頂角相等，所以答案是 ${answer}°。`,`Vertically opposite angles are equal, so the answer is ${answer}°.`]:
        [`直線上的鄰角和為 180°，所以 180° − ${given}° = ${answer}°。`,`Adjacent angles on a straight line sum to 180°, so 180° − ${given}° = ${answer}°.`]};
  }
  const assessedRelations=['corresponding','alternate','interior'];
  const positionReasons={
    corresponding:['兩角在各自交點的相應位置，在截線的同一側。','The angles occupy matching positions at their intersections on the same side of the transversal.'],
    alternate:['兩角均在兩線之間，分別在截線的兩側。','Both angles lie between the lines, on opposite sides of the transversal.'],
    interior:['兩角均在兩線之間，並在截線的同一側。','Both angles lie between the lines and on the same side of the transversal.']
  };
  const positionHint=['先找截線。比較兩角在截線的哪一側，以及各自在交點的甚麼位置。','Find the transversal first. Compare which side each angle lies on and its position at its intersection.'];
  function practiceParallelFigure(s,g,settings,description){
    return practiceFigure(parallelBody(s,g,settings),description);
  }
  function genParallel(random,level=1){
    const relation=assessedRelations[G.integer(random,0,assessedRelations.length-1)];
    const lock=level!==0||G.integer(random,0,1)===0;
    const tilt=lock?0:G.integer(random,7,15)*(G.integer(random,0,1)===0?-1:1);
    const base=G.integer(random,-8,8),offset=G.integer(random,38,77);
    const transversal=base+(G.integer(random,0,1)===0?offset:180-offset);
    const s={...parallelWorkspace.initial(),base,transversal,lock,tilt};
    const g=parallelGeometry(s),pairs=parallelPairs(g,relation);
    const picks=pairs[G.integer(random,0,pairs.length-1)];
    if(level===0){
      const answer=relationNames[relation],start=G.integer(random,0,assessedRelations.length-1);
      const options=assessedRelations.map((_,i)=>relationNames[assessedRelations[(start+i)%assessedRelations.length]]);
      return {kind:'parallel-position',case:s,picks,relation,answer:answer[1],options,
        figure:practiceParallelFigure(s,g,{picks},['截線與兩個標示了角弧的角','Two angles marked at the intersections of a transversal']),
        prompt:['圖中標示的兩個角是甚麼角對？','What type of pair do the two marked angles form?'],
        grade:value=>(Array.isArray(value)?value:[value]).some(v=>answer.includes(String(v).trim())),
        hint:positionHint,
        feedback:['再比較兩角是否都在兩線之間，以及是否在截線的同一側。','Check whether both angles lie between the lines and on the same side of the transversal.'],
        solution:[positionReasons[relation][0]+' 所以它們是'+answer[0]+'。',positionReasons[relation][1]+' They are '+answer[1].toLowerCase()+'.']};
    }
    const [relay,target]=picks, intermediate=angleValue(g,relay),x=angleValue(g,target);
    const reason=relationReasons[relation],step=relation==='interior'?
      '180° − '+G.angleText(intermediate)+' = '+G.angleText(x):G.angleText(x);
    if(level===1){
      return {kind:'parallel-measure',case:s,picks,relation,given:intermediate,answer:x,
        figure:practiceParallelFigure(s,g,{picks,measures:true,captions:{[target]:'x'}},['平行線、截線、已知角及未知角 x','Parallel lines cut by a transversal with one known angle and angle x']),
        prompt:['圖中兩條有標記的直線平行。求 x（度）。','The two marked lines are parallel. Find x in degrees.'],
        grade:value=>G.gradeNumber(degreeInput(value),x),hint:positionHint,
        feedback:['想想這個角對在兩線平行時，兩角相等還是合成平角。','Decide whether this pair has equal angles or adds to a straight angle when the lines are parallel.'],
        solution:[reason[0]+' x = '+step+'。',reason[1]+' x = '+step+'.']};
    }
    const relayIndex=Number(relay[1]),givenKey=relay[0]+((relayIndex+(G.integer(random,0,1)===0?1:3))%4);
    const given=angleValue(g,givenKey);
    const answer=intermediate+', '+x;
    const adjacent='y = 180° − '+G.angleText(given)+' = '+G.angleText(intermediate);
    return {kind:'parallel-chain',case:s,picks,relation,givenKey,given,intermediate,x,answer,
      figure:practiceParallelFigure(s,g,{picks:[givenKey,relay,target],measures:true,captions:{[relay]:'y',[target]:'x'}},
        ['平行線和截線。上方交點標有已知角和 y，下方交點標有 x。','Parallel lines cut by a transversal. The upper crossing shows the given angle and y, and the lower crossing shows x.']),
      prompt:['圖中兩條有標記的直線平行。求 y 和 x（度），按此順序用逗號分隔。','The two marked lines are parallel. Find y and x in degrees. Enter them in that order, separated by a comma.'],
      grade:value=>gradeDegreePair(value,intermediate,x),
      hint:['先看上方交點沿同一直線的兩個角，再辨認 y 和 x 的位置關係。','At the upper crossing, consider the two angles on a straight line. Then identify the relationship between y and x.'],
      feedback:['先核對 y 與已知角是否合成平角，再檢查 y 和 x 的角對及輸入順序。','Check that y and the given angle form a straight angle. Then check the relationship between y and x and the order of your entries.'],
      solution:['直線上的鄰角之和是 180°，所以 '+adjacent+'。'+reason[0]+' x = '+step+'。',
        'Adjacent angles on a straight line sum to 180°, so '+adjacent+'. '+reason[1]+' x = '+step+'.']};
  }
  function fromAngles(a,b){
    const base=4;
    const c=180-a-b, len=base*Math.sin(G.radians(b))/Math.sin(G.radians(c));
    const p=[[-2,0],[2,0],G.at([-2,0],a,len)];
    const center=p.reduce(G.add).map(z=>z/3), span=Math.max(...p.map(v=>G.norm(G.sub(v,center))));
    return p.map(v=>G.mul(G.sub(v,center),Math.min(1,3.1/span)));
  }
  function trianglePracticeDiagram(points,captions,exterior){
    const parts=points.map((_,i)=>G.inner(points,i)),occupied=[];
    let body=G.poly(f,points,C.teal,C.teal,.12)+parts.map(part=>G.arc(f,part.p,part.start,part.span,.6,C.purple)).join('');
    if(exterior)body+=G.arrow(f,exterior.p,G.at(exterior.p,exterior.extend,exterior.length),C.ink,2.2)+
      G.arc(f,exterior.p,exterior.start,exterior.span,.6,C.orange);
    const measures=parts.map((part,i)=>({...part,point:part.p,caption:captions[i]}));
    if(exterior)measures.push({...exterior,point:exterior.p,caption:'x',exterior:true});
    // Reserve positions in their own sectors for unknowns; give the givens short exterior vertex leaders.
    measures.sort((a,b)=>Number(/°/.test(a.caption))-Number(/°/.test(b.caption)));
    for(const part of measures){
      const given=part.caption.endsWith('°');
      const direction=given?{...part,start:part.start+180}:part;
      const label=placeAngleLabel(direction,part.caption,given ? .9 : 1.04,occupied,given?[0,20,-20,38,-38]:[0]);
      if(given)body+=G.line(f,part.p,G.lerp(part.p,label,.75),C.muted,1.3);
      body+=G.label(f,label,part.caption,part.exterior?C.orange:C.ink,19);
    }
    return body;
  }
  function genTriangleKind(random){
    const c=[G.integer(random,49,81),90,G.integer(random,100,128)][G.integer(random,0,2)];
    const a=G.integer(random,Math.max(20,91-c),Math.min(70,160-c)),b=180-a-c;
    const rotation=G.integer(random,0,359),points=fromAngles(a,b).map(point=>G.rotate(point,rotation));
    const angleLabels=[a,b,c],largest=Math.max(...angleLabels),answer=triangleType(points)[0];
    const figure=trianglePracticeDiagram(points,angleLabels.map(G.angleText));
    return {kind:'triangle-kind',points,a,b,c,answer:answer[1],
      options:[['銳角三角形','Acute triangle'],['直角三角形','Right triangle'],['鈍角三角形','Obtuse triangle']],
      figure:practiceFigure(figure,['標出三個內角的三角形','A triangle with all three interior angle measures labelled']),
      prompt:['按照內角大小分類圖中的三角形。','Classify the triangle by the sizes of its interior angles.'],
      grade:value=>(Array.isArray(value)?value:[value]).some(v=>answer.includes(String(v).trim())),
      hint:['找出最大的內角，並與 90° 比較。','Find the largest interior angle and compare it with 90°.'],
      solution:[`最大的內角是 ${largest}°。與 90° 比較可判斷它是${answer[0]}。`,
        `The largest angle is ${largest}°. Comparing it with 90° classifies the triangle as a ${answer[1].toLowerCase()}.`]};
  }
  function genTriangle(random,level=1){
    if(level===0)return genTriangleKind(random);
    const a=G.integer(random,26,76),b=G.integer(random,31,79),points=fromAngles(a,b);
    const exterior=level===2,interior=180-a-b,outer=a+b;
    let extended;
    if(exterior){
      const p=points[2], extend=G.bearing(G.sub(p,points[1]));
      const adjacent=G.bearing(G.sub(points[0],p));
      const start=G.turn(adjacent-extend)>180?adjacent:extend;
      extended={p,extend,start,span:outer,length:Math.min(1.8,3.85-p[1])};
    }
    const body=trianglePracticeDiagram(points,[G.angleText(a),G.angleText(b),exterior?'y':'x'],extended);
    if(exterior)return {kind:'exterior',points,a,b,interior,outer,answer:interior+', '+outer,
      figure:practiceFigure(body,['三角形一邊延長，標有內角 y 和外角 x','A triangle with an extended side, interior angle y and exterior angle x']),
      prompt:['求內角 y 和外角 x（度），按此順序用逗號分隔。','Find interior angle y and exterior angle x in degrees. Enter them in that order, separated by a comma.'],
      grade:v=>gradeDegreePair(v,interior,outer),
      hint:['先用三角形內角和求 y，再看 y 和 x 合成甚麼角。','Use the triangle angle sum for y first. Then consider which angle x and y make together.'],
      solution:[`三角形內角和是 180°，所以 y = 180° − ${a}° − ${b}° = ${interior}°。x 和 y 合成平角，因此 x = 180° − ${interior}° = ${outer}°。`,
        `Triangle angles sum to 180°, so y = 180° − ${a}° − ${b}° = ${interior}°. Angles x and y form a straight angle, so x = 180° − ${interior}° = ${outer}°.`]};
    return {kind:'triangle',points,a,b,answer:interior,
      figure:practiceFigure(body,['標有內角的三角形','A triangle with its interior angles marked']),
      prompt:['求內角 x（度）。','Find interior angle x in degrees.'],
      grade:v=>G.gradeNumber(degreeInput(v),interior),
      hint:['回想把三個內角拼在一起會形成甚麼角。','Recall the angle formed when the three interior angles are placed together.'],
      solution:[`三角形內角和是 180°，所以 x = 180° − ${a}° − ${b}° = ${interior}°。`,
        `The triangle angle sum is 180°, so x = 180° − ${a}° − ${b}° = ${interior}°.`]};
  }
  const sections=[
    {path:'11.1-intersecting-lines',title:['相交線的角','Angles Related to Intersecting Lines'],modules:[crosses,roundPoint,types],generate:genIntersect},
    {path:'11.2-parallel-lines',title:['平行線的角','Angles Related to Parallel Lines'],modules:[parallelWorkspace],generate:genParallel},
    {path:'11.3-triangle-angle-sum',title:['三角形的內角和','Angle Sum of a Triangle'],modules:[tris],generate:genTriangle}
  ];
  const chapter={sections,crossing,sectors,angleRelation,parallelGeometry,parallelPairs,triangleType,assembly,parallelAtApex,fromAngles};
  root.S1Labs ||= {};
  root.S1Labs[11]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
