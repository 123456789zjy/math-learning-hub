(() => {
  const r=MathRenderer,x=r.variable('x'),y=r.variable('y'),b=r.variable('b'),h=r.variable('h');
  document.querySelector('#formulae').innerHTML=[
    '3'+r.power(x,2)+' − 5'+x+' + 7',
    '−2'+r.power(x,2)+r.power(y,3)+' &nbsp; · &nbsp; '+r.fraction('1','2')+b+h,
    r.variable('V')+' = '+r.variable('B')+h+' &nbsp; · &nbsp; 2'+x+' + 3 ≤ 7',
    r.radical('<msup><mi>x</mi><mn>2</mn></msup><mo>+</mo><mn>1</mn>')+' &nbsp; · &nbsp; '+r.power(x,r.power('2','3')),
    '(2'+x+' + 3)('+x+' − 4) &nbsp; · &nbsp; '+r.fraction('−8','3')
  ].map((line,index)=>r.equation(line,index===0)).join('');
  document.querySelector('#fallback').innerHTML=r.equation(
    '−'+r.fraction('5','3')+r.power(x,3)+' + '+r.radical('<mn>2</mn>')+
    ' &nbsp; · &nbsp; '+r.power(x,5)+r.power(y,4)+' − 9'+r.power(x,3)+r.power(y,2)+' + 16'+x+y+' − 11');
  const probe=document.querySelector('#font-probe');
  probe.closest('details').addEventListener('toggle',async event=>{
    if(!event.currentTarget.open)return;
    const faces=['"Hub STIX Text"','italic 32px "Hub STIX Text"','"Hub STIX Math"'];
    const loaded=await Promise.all(faces.map(face=>document.fonts.load(face.startsWith('italic')?face:'32px '+face)));
    const ctx=document.createElement('canvas').getContext('2d');
    const measure=(stack,sample)=>{
      ctx.font='32px '+stack;
      const m=ctx.measureText(sample);
      return [m.width,m.actualBoundingBoxAscent,m.actualBoundingBoxDescent].map(n=>n.toFixed(2)).join('/');
    };
    const ui=getComputedStyle(document.body).fontFamily;
    const math=getComputedStyle(document.querySelector('#formulae .math')).fontFamily;
    const samples={UI:[ui,'Math Learning Hub 0123456789',['Inter','Arial','system-ui']],
      中文:[ui,'多項式與稜柱的體積',['"PingFang TC"','"Noto Sans TC"','"Microsoft JhengHei"','sans-serif']],
      Math:[math,'0123456789 − × = (x)',['"Cambria Math"','Cambria','"Hub STIX Text"','Georgia','serif']],
      '5.3 baseline':['"Cambria Math", Cambria, Georgia, serif','0123456789 − × = (x)',['"Cambria Math"','Cambria','Georgia','serif']]};
    const results=Object.entries(samples).map(([label,[stack,sample,candidates]])=>{
      const result=measure(stack,sample);
      const matches=candidates.filter(name=>{
        const a=measure(name+', monospace',sample), b=measure(name+', serif',sample);
        return a===result&&b===result;
      });
      return label+': '+result+' · '+(matches.join(', ')||'mixed / unresolved');
    });
    probe.textContent=results.join('\n')+'\nSTIX WOFF2: '+loaded.flat().map(f=>f.family+' '+f.style+' '+f.status).join(' · ');
  });
  const demo=document.querySelector('#drag-demo'), card=demo.querySelector('[data-object]'), zone=demo.querySelector('[data-receiver]');
  function toggle(){
    const placed=card.nextElementSibling!==zone;
    if(placed)zone.before(card);
    else zone.after(card);
    card.setAttribute('aria-pressed',String(!placed));
  }
  AlgebraDrag.connect(demo,{target:(_,to)=>to==='zone',drop:(_,to)=>{if(to==='zone')toggle();}});
  zone.addEventListener('click',toggle);
})();
