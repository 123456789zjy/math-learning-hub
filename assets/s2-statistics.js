(function(root){
  const G=root.S1Planar,C=G.colors,scr=G.frame(0,0,1),value=x=>G.number(G.round(x,2));
  const label=(x,y,s,size=17,color=C.ink)=>G.label(scr,[x,-y],s,color,size);
  const line=(x,y,a,b,color,width=2,dash='')=>G.line(scr,[x,-y],[a,-b],color,width,dash);
  const tab=(u,key,zh,en)=>u.reveal(key,[zh,en],['收起 · '+zh,'Hide · '+en]);
  const message=(u,zh,en)=>'<p>'+u.t(zh,en)+'</p>';
  const result=s=>'<p data-lab-result>'+s+'</p>';
  const sum=a=>a.reduce((s,x)=>s+x,0);
  function bins(data,w){
    return Array.from({length:20/w},(_,i)=>{
      const lo=10+w*i,hi=lo+w-1;
      return {lo,hi,l:lo-.5,r:hi+.5,mark:(lo+hi)/2,f:data.filter(x=>x>=lo&&x<=hi).length};
    });
  }
  function axes(x,y,xticks,top,unit,vertical){
    const xmin=xticks[0],xmax=xticks.at(-1);
    let body=line(x(xmin),y(0),x(xmax)+8,y(0),C.ink)+line(x(xmin),y(0),x(xmin),y(top)-7,C.ink);
    const gap=top<=12?2:Math.ceil(top/6);
    for(let i=0;i<=top;i+=gap)body+=label(x(xmin)-15,y(i),i,14)+line(x(xmin)-3,y(i),x(xmax),y(i),C.grid,1);
    xticks.forEach(i=>{body+=label(x(i),y(0)+16,value(i),13);});
    return body+label(335,y(0)+40,unit,15)+label(200,19,vertical,15);
  }
  function path(points,smooth){
    return points.map(([x,y],i)=>{
      if(!i)return 'M'+x+','+y;
      if(!smooth)return 'L'+x+','+y;
      const [px,py]=points[i-1],d=(x-px)/3;
      return 'C'+(px+d)+','+py+' '+(x-d)+','+y+' '+x+','+y;
    }).join(' ');
  }
  const curve=(pts,smooth,color)=>'<path d="'+path(pts,smooth)+'" fill="none" stroke="'+color+'" stroke-width="3"/>';
  const dataSet={
    title:['由觀測值到分佈','From observations to distributions'],
    initial:()=>({data:[10,13,14,15,18,19],pick:2,width:5,group:0,reference:null}),
    act(s,key,raw){
      if(key==='width')return {...s,width:Number(raw),group:0};
      if(key==='pick'||key==='group')return {...s,[key]:Number(raw)};
      if(key==='datum')return {...s,data:s.data.map((d,i)=>i===s.pick?G.clamp(Math.round(raw),10,29):d)};
      if(key==='reference')return {...s, reference:s.reference?null:s.data.slice()};
    },
    move(s,key,pt){
      if(!key.startsWith('raw'))return;
      const i=Number(key.slice(3));
      const {x0,dx}=this.scale(s);
      return this.act({...s,pick:i},'datum',(pt[0]-60)/dx+x0);
    },
    scale(s){
      const b=bins(s.data,s.width),x0=b[0].mark-s.width,x1=b.at(-1).mark+s.width;
      return {x0,dx:515/(x1-x0)};
    },
    render(s,u){
      const b=bins(s.data,s.width),{x0,dx}=this.scale(s),x=a=>60+(a-x0)*dx,y=a=>228-24*a;
      const reference=s.reference?bins(s.reference,s.width):null;
      const group=b[s.group],bars=u.visible('bars')||reference,poly=u.visible('poly'),smooth=u.visible('curve'),detail=u.visible('data');
      const ticks=[x0,...b.map(g=>g.mark),b.at(-1).mark+s.width];
      let body=axes(x,y,ticks,7,u.t('高度（cm）','Height (cm)'),u.t('頻數','Frequency'));
      if(bars)for(const [i,g] of b.entries())body+='<rect x="'+x(g.l)+'" y="'+y(g.f)+'" width="'+dx*s.width+'" height="'+(24*g.f)+'" fill="'+(i===s.group?'#b9e1d9':'#d7e5f6')+'" stroke="'+C.teal+'" stroke-width="2"/>';
      if(reference)for(const group of reference){
        if(group.f>0)body+='<rect data-histogram-reference x="'+x(group.l)+'" y="'+y(group.f)+'" width="'+
          dx*s.width+'" height="'+(24*group.f)+'" fill="none" stroke="'+C.ink+'" stroke-width="2" stroke-dasharray="5 4"/>';
      }
      const pts=[[x(x0),y(0)],...b.map(g=>[x(g.mark),y(g.f)]),[x(ticks.at(-1)),y(0)]];
      if(poly)body+=curve(pts,false,C.blue);
      if(smooth)body+=curve(pts,true,C.purple);
      body+=label(320,304,u.t('拖動觀測點（四捨五入至最接近的 cm）','Drag observations (rounded to the nearest cm)'),15);
      const heights={};
      s.data.forEach((d,i)=>{
        const depth=heights[d]||0;heights[d]=depth+1;
        body+=G.mark(scr,[x(d),-(332+depth*11)],'raw'+i,i===s.pick?C.orange:d>=group.lo&&d<=group.hi?C.teal:C.blue,'#'+(i+1)+' · '+d+' cm',7)
          .replace('data-step="1"','data-step="'+dx+'"');
      });
      const tools=message(u,'移動一個觀測值。可以改動數值，同時讓每一組的頻數維持不變嗎？',
        'Move one observation. Can you change its value and keep every class frequency the same?')+
        u.select('pick',['觀測值','Observation'],s.pick,s.data.map((d,i)=>[i,'#'+(i+1)+' · '+d+' cm']))+
        u.range('datum',['所選數值（cm）','Selected value (cm)'],s.data[s.pick],10,29)+
        u.select('width',['組距（cm）','Class width (cm)'],s.width,[[5,'5'],[10,'10']])+
        u.select('group',['所選組別','Selected class'],s.group,b.map((g,i)=>[i,g.lo+'–'+g.hi+' cm']))+
        G.actions((reference?'':tab(u,'bars','組織圖','Histogram'))+tab(u,'poly','頻數多邊形','Frequency polygon')+
          tab(u,'curve','示意頻數曲線','Illustrative frequency curve')+tab(u,'data','組界及頻數','Boundaries and count'))+
        u.button('reference',reference?['移除參照圖','Clear reference']:['保留組織圖作比較','Save histogram for comparison'],undefined,Boolean(reference));
      let comparison='';
      if(reference){
        const changes=b.flatMap((group,index)=>{
          const before=reference[index].f;
          return before===group.f?[]:[group.lo+'–'+group.hi+' cm: '+before+' → '+group.f];
        });
        const moved=s.data.some((datum,index)=>datum!==s.reference[index]);
        const detailText=changes.length?changes.join('　·　'):moved?
          u.t('觀測值已改變，各組頻數維持不變。','The observations changed while every class frequency stayed the same.'):
          u.t('拖動觀測點，比較兩個圖。','Move an observation to compare the two histograms.');
        comparison=result(u.t('虛線為保留的參照圖。','The dashed outline is the saved histogram.')+' N = '+s.data.length+'<br>'+detailText);
      }
      return G.workspace(u.svg(body,this.title,640,405,'group'),tools+comparison+(detail?result(u.t('組界','Boundaries')+' '+group.l+'–'+group.r+' cm · '+u.t('組中點','Class mark')+' '+group.mark+' cm · f = '+group.f+' · N = '+s.data.length):''));
    }
  };

  const smoothstep=t=>t*t*(3-2*t);
  function cumulative(counts){return counts.reduce((a,c)=>[...a,a.at(-1)+c],[0]);}
  function readCF(counts,x,smooth){
    const c=cumulative(counts),i=Math.min(3,Math.floor(x/10)),t=(x-10*i)/10;
    return c[i]+counts[i]*(smooth?smoothstep(t):t);
  }
  function inverseCF(counts,target,smooth){
    const c=cumulative(counts),exact=c.flatMap((v,i)=>v===target?[10*i]:[]);
    if(exact.length)return [exact[0],exact.at(-1)];
    const i=c.findIndex(v=>v>target)-1,ratio=(target-c[i])/counts[i];
    let lo=0,hi=1;
    for(let k=0;k<40;k++){const m=(lo+hi)/2;if(smoothstep(m)<ratio)lo=m;else hi=m;}
    const x=10*(i+(smooth?(lo+hi)/2:ratio));return [x,x];
  }
  const cumulativeLab={
    title:['累積頻數與雙向讀圖','Read cumulative frequency both ways'],
    initial:()=>({counts:[2,4,0,2],index:0,style:'line',guide:'vertical',x:15,count:4}),
    act(s,key,raw){
      if(['style','guide'].includes(key))return {...s,[key]:raw};
      if(['index','x','count'].includes(key))return {...s,[key]:Number(raw)};
      let counts=s.counts.slice();
      if(key==='edit')counts[s.index]=Number(raw);
      else if(key==='move'&&counts[s.index]>0){counts[s.index]--;counts[(s.index+1)%4]++;}
      else if(key==='median')return {...s,guide:'horizontal',count:sum(counts)/2};
      else if(key==='quartile')return {...s,guide:'horizontal',count:sum(counts)*Number(raw)};
      else return;
      return {...s,counts,count:Math.min(s.count,sum(counts))};
    },
    move(s,key,pt){
      const max=Math.max(8,sum(s.counts));
      return key==='guide'?s.guide==='vertical'?{...s,x:G.clamp(Math.round((pt[0]-65)/12.7),0,40)}:
        {...s,count:G.clamp(Math.round((245-pt[1])/180*max*4)/4,0,sum(s.counts))}:undefined;
    },
    render(s,u){
      const n=sum(s.counts),max=Math.max(8,n),x=d=>65+12.7*d,y=f=>245-180*f/max,c=cumulative(s.counts),sm=s.style==='smooth';
      const pts=c.map((f,i)=>[x(i*10),y(f)]),lineVisible=u.visible('graph'),guideOn=u.visible('read')&&n>0;
      let body=axes(x,y,[0,10,20,30,40],max,u.t('長度（cm）','Length (cm)'),u.t('累積頻數','Cumulative frequency'));
      if(lineVisible||guideOn)body+=curve(pts,sm,C.blue)+pts.map(([a,b])=>G.point(scr,[a,-b],C.blue,4)).join('');
      const h=s.guide==='vertical'?readCF(s.counts,s.x,sm):s.count;
      const interval=s.guide==='vertical'?[s.x,s.x]:n?inverseCF(s.counts,h,sm):[0,0];
      if(guideOn)body+=line(x(0),y(h),x(interval[1]),y(h),C.orange,2,'5 4')+
        line(x(interval[0]),y(h),x(interval[0]),y(0),C.orange,2,'5 4')+
        G.mark(scr,[x(interval[0]),-y(h)],'guide',C.orange,u.t('移動讀圖點','Move reading guide')).replace('data-step="1"','data-step="13"');
      const tools=message(u,'把一個觀測值移往另一組。哪些累積頻數會改變？末點代表甚麼？','Move one observation into another class. Which cumulative counts change? What does the endpoint represent?')+
        u.select('index',['組別','Class'],s.index,s.counts.map((f,i)=>[i,10*i+' < x ≤ '+10*(i+1)+' · f = '+f]))+
        u.range('edit',['該組頻數','Class frequency'],s.counts[s.index],0,Math.max(15,s.counts[s.index]))+u.button('move',['移一個觀測到下一組','Transfer one observation to next class'])+
        u.select('style',['圖線','Graph'],s.style,[['line',['累積頻數多邊形','Cumulative polygon']],['smooth',['示意累積曲線','Illustrative ogive']]])+
        G.actions(tab(u,'graph','繪圖','Plot')+tab(u,'table','累積表','Cumulative table')+tab(u,'read','讀數輔助線','Reading guide'))+
        (guideOn?u.select('guide',['讀數方向','Read direction'],s.guide,[['vertical',['由長度讀頻數','Length to count']],['horizontal',['由頻數讀長度','Count to length']]])+
          (s.guide==='vertical'?u.range('x',['長度（cm）','Length (cm)'],s.x,0,40):u.range('count',['累積頻數','Cumulative frequency'],s.count,0,n,.25))+
          G.actions(u.button('quartile','Q₁',.25)+u.button('median',['中位數','Median'])+u.button('quartile','Q₃',.75)):'');
      const table=u.visible('table')?'<table><thead><tr><th>'+u.t('組界','Boundary')+' / cm</th><th>'+u.t('累積頻數','Cumulative frequency')+'</th></tr></thead><tbody>'+c.map((val,i)=>'<tr><td>'+10*i+'</td><td>'+val+'</td></tr>').join('')+'</tbody></table>':'';
      return G.workspace(u.svg(body,this.title,640,310,'group')+table,tools+(guideOn?result(u.t('圖上讀數','Graph reading')+' · '+(s.guide==='vertical'?'CF ≈ '+value(h):interval[1]!==interval[0]?interval.join('–')+' cm':'x ≈ '+value(interval[0])+' cm')):n===0?message(u,'資料集為空，沒有百分位數。','The dataset is empty, so there is no percentile.'):''));
    }
  };

  function exercise(section,random,level){
    const int=(a,b)=>G.integer(random,a,b);
    const f=[int(1,6),int(2,7),int(1,5),int(2,6)],n=sum(f),c=cumulative(f),i=int(0,3);
    const base=int(1,6)*5,w=[5,10][int(0,1)];
    const lo=base+i*w,hi=lo+w-1;
    let prompt,answer,hint,work,figure,kind;
    if(section===1){
      kind=['mark','count','missing'][level];
      prompt=level===0?['記錄至最接近的 cm。求 '+lo+'–'+hi+' cm 一組的組中點。','Lengths are rounded to the nearest cm. Find the class mark of '+lo+'–'+hi+' cm.']:
        level===1?['從組織圖讀出 '+lo+'–'+hi+' cm 一組的頻數。','Read the histogram frequency for '+lo+'–'+hi+' cm.']:
        ['全組共有 '+n+' 人。補回圖中以 ? 表示的組別頻數。','There are '+n+' observations. Find the class frequency marked ?.'];
      answer=level===0?(lo+hi)/2:f[i];
      work=level===0?'('+lo+' + '+hi+') ÷ 2 = '+answer:level===1?'f = '+answer:n+' − ('+f.filter((_,j)=>j!==i).join(' + ')+') = '+answer;
      hint=['組中點在兩組限的正中；頻數代表觀測數目。','The class mark lies midway between the limits. Frequency counts observations.'];
      figure=u=>{
        const x=a=>72+(a-base+.5)*450/(4*w),y=a=>184-19*a,ticks=f.map((_,j)=>base-.5+w*j).concat(base-.5+w*4);
        let body=axes(x,y,ticks,8,u.t('長度（cm）','Length (cm)'),u.t('頻數','Frequency'));
        f.forEach((d,j)=>{
          if(level===2&&i===j)body+=label(x(base-.5+w*(j+.5)),y(2),'?',22);
          else body+='<rect x="'+x(ticks[j])+'" y="'+y(d)+'" width="112.5" height="'+(d*19)+'" fill="#c2e1dc" stroke="'+C.teal+'"/>'+label(x(base-.5+w*(j+.5)),y(d)-10,d,14);
        });return u.svg(body,['分組觀測資料','Grouped measurements'],640,234);
      };
    }else{
      kind=['endpoint','difference','inverse'][level];
      const target=c[i]+f[i]/2;
      prompt=level===0?['讀末點，求樣本總數。','Read the endpoint. Find the sample size.']:
        level===1?['求 '+i*10+' < x ≤ '+(i+1)*10+' 一組的頻數。','Find the frequency in '+i*10+' < x ≤ '+(i+1)*10+'.']:
        ['估計累積頻數為 '+target+' 時，對應的長度（cm）。','At cumulative frequency '+target+', estimate the length (cm) on the polygon.'];
      answer=level===0?n:level===1?f[i]:10*i+5;
      work=level===0?'N = '+n:level===1?c[i+1]+' − '+c[i]+' = '+answer:'('+i*10+' + '+(i+1)*10+') ÷ 2 = '+answer+' cm';
      hint=['對照組界上的縱坐標，兩者之差代表該組人數。組內沿直線估讀。','At two boundaries, the difference of the vertical readings is the class frequency. Interpolate along the segment.'];
      figure=u=>{
        const x=a=>75+11*a,y=a=>184-140*a/n;
        let body=axes(x,y,[0,10,20,30,40],n,u.t('長度（cm）','Length (cm)'),u.t('累積頻數','Cumulative frequency'))+
          curve(c.map((t,j)=>[x(10*j),y(t)]),false,C.teal);
        c.forEach((t,j)=>{body+=G.point(scr,[x(10*j),-y(t)],C.teal)+label(x(10*j)+12,y(t)-9,t,14);});
        return u.svg(body,['累積分佈','Cumulative distribution'],640,234);
      };
    }
    return {prompt,answer,hint,solution:[work,work],figure,grade:v=>G.gradeNumber(v,answer),data:{f,n,i,base,w,kind}};
  }
  const sections=[
    ['7.1-frequency-distributions',['組織圖、頻數多邊形與頻數曲線','Histograms, Frequency Polygons and Frequency Curves'],dataSet],
    ['7.2-cumulative-frequency',['累積頻數多邊形與累積頻數曲線','Cumulative Frequency Polygons and Curves'],cumulativeLab]
  ].map(([path,title,lab],i)=>({path,title,modules:[lab],generate:(rng,level)=>exercise(i+1,rng,level)}));
  const chapter={sections,models:{bins,cumulative,readCF,inverseCF}};
  root.FormLabs||={};root.FormLabs.s2||={};root.FormLabs.s2[7]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
