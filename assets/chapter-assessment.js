(function(root){
  const A=root.PolygonMath,P=root.PrismMath;
  const methods={
    identify:[1,'foundation','classify',['closed']],
    regular:[1,'foundation','classify',['shape','b','d']],
    triangle:[1,'foundation','triangleArea',['b','d']],
    trapezium:[1,'application','trapeziumArea',['a','b','d']],
    shaded:[1,'challenge','subtractAreas',['b','d','cutW','cutH']],
    inverseArea:[1,'challenge','inverseArea',['b','area']],
    prism:[2,'foundation','translation',['solid']],
    name:[2,'foundation','countSides',['sides']],
    bases:[2,'application','congruentParallel',['solid']],
    heightLine:[2,'application','perpendicular',['solid']],
    section:[2,'challenge','parallelSection',['solid']],
    classification:[2,'challenge','rightRegular',['solid']],
    cubes:[3,'foundation','multiplyLayers',['b','d','h']],
    triangleVolume:[3,'application','baseTimesHeight',['b','d','h']],
    trapeziumVolume:[3,'application','baseTimesHeight',['a','b','d','h']],
    inverseVolume:[3,'challenge','inverseVolume',['area','volume']],
    transfer:[3,'challenge','conservation',['b','d','h','receiver']],
    perimeter:[4,'foundation','addLengths',['edges']],
    side:[4,'foundation','rectangleArea',['b','h']],
    surface:[4,'application','sumFaces',['b','d','h','edges']],
    inverseSurface:[4,'challenge','inverseSurface',['b','d','edges','total']],
    open:[4,'challenge','openSurface',['b','d','h','edges']],
    composite:[4,'challenge','compositeSurface',['b','d','h','cutW','cutH','edges']],
    cost:[4,'challenge','materialCost',['b','d','h','edges','rate','copies']],
    compare:[4,'challenge','compareSurface',['b','d','h']]
  };
  function solve(type,m){
    const {a,b,d,h,cutW,cutH,area,volume,total,edges,receiver,rate,copies}=m;
    const P0=edges?.reduce((x,y)=>x+y,0);
    switch(type){
      case 'identify':return m.closed?'yes':'no';
      case 'regular':return m.shape==='square'?'yes':'no';
      case 'prism':return m.solid==='prism'?'yes':'no';
      case 'name':return m.sides;
      case 'bases':return 'B1+B2';
      case 'heightLine':return 'perpendicular';
      case 'section':return m.solid==='prism'?'yes':'no';
      case 'classification':return m.solid;
      case 'triangle':return b*d/2;
      case 'trapezium':return (a+b)*d/2;
      case 'shaded':return b*d-cutW*cutH;
      case 'inverseArea':return 2*area/b;
      case 'cubes':return b*d*h;
      case 'triangleVolume':return b*d*h/2;
      case 'trapeziumVolume':return (a+b)*d*h/2;
      case 'inverseVolume':return volume/area;
      case 'transfer':return b*d*h/receiver;
      case 'perimeter':return P0;
      case 'side':return b*h;
      case 'surface':return b*d+P0*h;
      case 'inverseSurface':return (total-b*d)/P0;
      case 'open':return b*d/2+P0*h;
      case 'composite':return 2*(b*d-cutW*cutH)+P0*h;
      case 'cost':return (b*d/2+P0*h)*rate*copies;
      case 'compare':return 2*(2*b*d+(2*b+d)*h/2)-2*(b*d+(b+d)*h);
    }
  }
  function make(type,random=Math.random){
    const [section,level,method,required]=methods[type];
    const int=(lo,hi)=>lo+Math.floor(random()*(hi-lo+1));
    let b=int(5,12),d=int(3,8),h=int(2,9),a=b-2;
    const m={b,d,h,a,cutW:2,cutH:1,closed:int(0,1)===1,shape:int(0,1)?'square':'rectangle',solid:'prism'};
    const rightTriangle=['surface','inverseSurface','open','cost','perimeter'].includes(type);
    const trapezium=['trapezium','trapeziumVolume'].includes(type);
    const isTriangle=rightTriangle||['triangle','triangleVolume','inverseArea','heightLine','bases'].includes(type);
    if(rightTriangle){
      const triples=[[3,4,5],[5,12,13],[8,15,17],[6,8,10],[9,12,15]];
      const triple=triples[int(0,triples.length-1)];
      [b,d]=triple;Object.assign(m,{b,d,edges:[triple[0],triple[2],triple[1]]});
    }
    if(type==='regular'&&m.shape==='square')m.d=d=b;
    if(type==='regular'&&m.shape==='rectangle'&&b===d)m.d=d=b+1;
    if(type==='classification'){
      m.solid=['regular','right','oblique'][int(0,2)];
      if(m.solid==='right'&&b===d)m.d=d=b+1;
    }
    if(type==='prism'||type==='section')m.solid=int(0,1)?'prism':'frustum';
    if(type==='name')m.sides=int(3,6);
    if(type==='compare')m.h=h=2*int(2,5);
    if(type==='transfer')m.receiver=b*2,m.h=h=2*int(2,5);
    const polygon=type==='shaded'||type==='composite'?[[0,0],[b,0],[b,d-m.cutH],[b-m.cutW,d-m.cutH],[b-m.cutW,d],[0,d]]:
      type==='classification'&&m.solid==='regular'?A.rect(0,0,b,b):
      type==='name'?P.base({3:'triangle',4:'rectangle',5:'pentagon',6:'hexagon'}[m.sides],b,d):
      trapezium?A.simple('trapezium',b,d,a,1):isTriangle?[[0,0],[b,0],[0,d]]:A.rect(0,0,b,d);
    const model=P.geometry(polygon,h,type==='heightLine'||m.solid==='oblique'?3:0,m.solid==='frustum'?'frustum':'prism');
    Object.assign(m,{area:model.B,volume:model.V,total:model.T,edges:m.edges||model.edges,rate:int(2,6)/2,copies:int(2,5)});
    const given=Object.fromEntries(required.map(k=>[k,m[k]]));
    const answer=solve(type,given);
    const q={questionType:type,section,level,learningObjective:method,prerequisiteSkills:section===2?['identify shapes and sides']:['four operations','area formulas already taught'],
      allowedSolutionMethods:[method],internalGeometry:{model,polygon,measurements:m},givenMeasurements:given,unknownMeasurement:type,diagramLabels:{...given},expectedAnswer:answer,
      solutionSteps:steps(type,given,answer),misconceptionTags:[method],validationRules:required};
    if(!pedagogy(q)||!mathematics(q))throw new Error('Invalid assessment: '+type);
    return q;
  }
  const fmt=n=>Number.isInteger(n)?String(n):String(+Number(n).toFixed(2));
  function steps(type,m,answer){
    const {a,b,d,h,area,volume,total,receiver,edges,rate,copies,cutW,cutH}=m;
    const P0=edges?.reduce((x,y)=>x+y,0);
    const perimeter=edges?'P = '+edges.map(fmt).join(' + ')+' = '+fmt(P0)+' cm':'';
    const base= b&&d?'B = ½ × '+b+' × '+d+' = '+fmt(b*d/2)+' cm²':'';
    const numeric={
      triangle:[base],trapezium:['A = ½ × ('+a+' + '+b+') × '+d+' = '+fmt(answer)+' cm²'],
      shaded:['A = '+b+' × '+d+' − '+cutW+' × '+cutH+' = '+fmt(answer)+' cm²'],
      inverseArea:['x = 2 × '+area+' ÷ '+b+' = '+fmt(answer)+' cm'],
      cubes:[b+' × '+d+' = '+b*d,'V = '+b*d+' × '+h+' = '+answer+' cm³'],
      triangleVolume:[base,'V = '+fmt(b*d/2)+' × '+h+' = '+answer+' cm³'],
      trapeziumVolume:['B = ½ × ('+a+' + '+b+') × '+d+' = '+fmt((a+b)*d/2)+' cm²','V = '+fmt((a+b)*d/2)+' × '+h+' = '+answer+' cm³'],
      inverseVolume:['h = '+volume+' ÷ '+area+' = '+answer+' cm'],
      transfer:['V = '+b+' × '+d+' × '+h+' = '+b*d*h+' cm³','x = '+b*d*h+' ÷ '+receiver+' = '+answer+' cm'],
      perimeter:[perimeter],side:['A = '+b+' × '+h+' = '+answer+' cm²'],
      surface:[base,perimeter,'2 × '+fmt(b*d/2)+' + '+P0+' × '+h+' = '+answer+' cm²'],
      inverseSurface:[base,perimeter,'h = ('+total+' − 2 × '+fmt(b*d/2)+') ÷ '+P0+' = '+answer+' cm'],
      open:[base,perimeter,'B + Ph = '+fmt(b*d/2)+' + '+P0+' × '+h+' = '+answer+' cm²'],
      composite:['B = '+b+' × '+d+' − '+cutW+' × '+cutH+' = '+fmt(b*d-cutW*cutH)+' cm²',perimeter,'2B + Ph = 2 × '+fmt(b*d-cutW*cutH)+' + '+P0+' × '+h+' = '+answer+' cm²'],
      cost:[base,perimeter,'B + Ph = '+fmt(b*d/2)+' + '+P0+' × '+h+' = '+fmt(b*d/2+P0*h)+' cm²',copies+' × '+fmt(b*d/2+P0*h)+' × $'+rate+' = $'+fmt(answer)],
      compare:['V₁ = '+b+' × '+d+' × '+h+' = V₂ = '+(2*b)+' × '+d+' × '+h/2,'S₁ = 2('+b+'×'+d+' + ('+b+'+'+d+')×'+h+')','S₂ = 2('+2*b+'×'+d+' + ('+2*b+'+'+d+')×'+h/2+')','S₂ − S₁ = '+answer+' cm²']
    };
    const concepts={
      identify:m.closed?['直線段首尾相連，外框封閉，所以是多邊形。','The straight sides join end to end and close the boundary, so this is a polygon.']:['外框有缺口，所以不是多邊形。','The gap leaves the boundary open, so this is not a polygon.'],
      regular:['正多邊形的邊和內角須分別相等。','A regular polygon has equal sides and equal interior angles.'],
      prism:m.solid==='prism'?['兩端全等而平行，側面沿同一方向連接對應棱。','The ends are congruent and parallel, and the lateral faces connect matching edges in one direction.']:['兩端大小不同，故不全等。','The two ends differ in size and therefore are not congruent.'],
      name:['按一個底面的邊數命名。','Name the prism by the number of edges of one base.'],
      bases:['兩個三角底面全等而平行，側面連接對應棱。','The two triangular bases are congruent and parallel, with corresponding edges joined by lateral faces.'],
      heightLine:['柱高是兩底面間的垂直距離。','Prism height is the perpendicular distance between the base planes.'],
      section:m.solid==='prism'?['平行截面與底面形狀及大小相同。','The parallel section matches the base in shape and size.']:['截面的形狀相同，但大小與底面不同。','The section has the same shape but a different size from the base.'],
      classification:['正稜柱須是直稜柱，底面亦須為正多邊形。','A regular prism is right and has regular polygon bases.']
    };
    return numeric[type]?.map(v=>[v,v])||[concepts[type]];
  }
  function pedagogy(q){
    const rule=methods[q.questionType];
    return !!rule&&q.section===rule[0]&&q.allowedSolutionMethods.join()===rule[2]&&
      Object.keys(q.givenMeasurements).sort().join()===rule[3].slice().sort().join()&&
      rule[3].every(k=>q.givenMeasurements[k]!==undefined)&&q.solutionSteps.every(Boolean)&&
      solve(q.questionType,q.givenMeasurements)===q.expectedAnswer;
  }
  function mathematics(q){
    const {model,polygon,measurements:m}=q.internalGeometry;
    const {expectedAnswer:answer,questionType:type}=q;
    if(typeof A.classify(polygon)!=='object'||model.h<=0)return false;
    if(q.validationRules.includes('edges')&&m.edges.some((v,i)=>Math.abs(v-A.distance(polygon[i],polygon[(i+1)%polygon.length]))>1e-7))return false;
    const expected={triangle:model.B,trapezium:model.B,shaded:model.B,inverseArea:m.d,cubes:model.V,triangleVolume:model.V,
      trapeziumVolume:model.V,inverseVolume:model.h,transfer:model.V/m.receiver,perimeter:model.P,side:m.b*m.h,
      surface:model.T,inverseSurface:model.h,open:model.T-model.B,composite:model.T,cost:(model.T-model.B)*m.rate*m.copies,
      compare:P.geometry(A.rect(0,0,2*m.b,m.d),m.h/2).T-model.T};
    if(type==='classification')return answer===(model.s?'oblique':model.regular?'regular':'right');
    if(type==='section'||type==='prism'){
      const section=model.section(.6).map(([x,,z])=>[x,z]);
      return answer===(Math.abs(A.area(section)-model.B)<1e-7?'yes':'no');
    }
    if(type==='bases')return model.bases.length===1&&answer==='B1+B2';
    if(type==='regular')return answer===(A.classify(polygon).regular?'yes':'no');
    if(type==='heightLine')return model.s!==0&&answer==='perpendicular';
    return typeof answer==='number'?Number.isFinite(answer)&&(type==='name'?answer===polygon.length:Math.abs(answer-expected[type])<1e-7):typeof answer==='string';
  }
  function grade(question,response){
    const expected=question.expectedAnswer;
    if(typeof expected!=='number')return response===expected;
    const input=String(response).trim().replace(/^−/,'-');
    return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(input)&&Number(input)===expected;
  }
  root.ChapterAssessment={methods,make,solve,steps,pedagogy,mathematics,grade};
})(typeof window==='undefined'?globalThis:window);
