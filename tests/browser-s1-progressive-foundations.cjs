const assert=require('node:assert/strict');
const {browser}=require('./browser-s1-upper.cjs');

async function run(){
  const w=await browser();
  const nav=(chapter,section)=>w.navigate('/labs/s1/chapter-0'+chapter+'/'+section+'/');
  const F=key=>w.click('.foundation-model [data-model="'+key+'"]');
  const q=async expression=>assert(await w.evalJS(expression),expression);
  const has=(selector,value)=>q(`document.querySelector(${JSON.stringify(selector)}).textContent.includes(${JSON.stringify(value)})`);
  const lacks=(selector,value)=>q(`!document.querySelector(${JSON.stringify(selector)}).textContent.includes(${JSON.stringify(value)})`);
  const push=key=>w.click('[data-action="'+key+'"]');
  const english=()=>w.click('[data-foundation="lang:en"]');
  const reveal=key=>w.action('reveal',key);
  try{
    for(const [width,height,mobile] of [[390,844,true],[768,1024,true],[1024,768,true],[1440,1000,false]]){
      await w.size(width,height,mobile);
      await nav(1,'1.1-divisibility'); await english();
      await lacks('.proof','100 =');
      await F('reveal'); await has('.proof','100 = 12 × 8 + 4');
      await lacks('.proof','3216 =');
      await F('verdict'); await has('.proof','3216 = 402 × 8');
      await F('conceal'); await lacks('.proof','3216 =');
      await F('digit:1'); await F('slot:1');
      await F('reveal'); await F('undo');
      await has('.proof','3200 = 400 × 8');
      await F('redo'); await has('.proof','3100 = 387 × 8 + 4');
      await F('reset'); await lacks('.proof','100 =');

      await nav(1,'1.2-prime-factorization');
      await F('powers'); await F('more');
      await lacks('#power','81');
      await w.click('#power-reveal'); await lacks('#power','81');
      await w.click('#power-reveal'); await has('#power','81');
      await F('factors');
      await lacks('.foundation-model','Composite');
      await q("!document.querySelector('#factors, [data-model^=split]')");
      await F('leaf:0');
      await w.click('#factor-reveal'); await has('#factors','Factors of 36');
      await has('#factors','Composite');
      await q("!!document.querySelector('.foundation-model [data-model^=split]')");
      await F('split:2');
      await q("!document.querySelector('#result')");
      await F('result'); await has('#result','Leaves still to split');
      await has('#result','18');
      await F('reveal'); await q("!document.querySelector('#factors')");

      await nav(1,'1.3-hcf-lcm');
      await lacks('.foundation-model','L.C.M. = 72');
      await F('reveal'); await lacks('.foundation-model','L.C.M. = 72');
      await F('reveal'); await has('.foundation-model','L.C.M. = 72');
      await F('conceal');
      await w.input('.foundation-model [data-parameter=view]','matching');
      await q("!!document.querySelector('.foundation-model [data-model=\"match:31\"]')");
      await lacks('.foundation-model','L.C.M. = 72');
      await w.input('.foundation-model [data-parameter=view]','cycle');
      await q("!document.querySelector('[data-cycle-coincidence]') && Number([...document.querySelectorAll('.foundation-model svg text')].at(-1).textContent)>72");
      await F('reveal');
      await q("document.querySelectorAll('[data-cycle-coincidence]').length===3 && Number(document.querySelector('[data-cycle-coincidence]').getAttribute('cx'))<705");
      await F('reveal'); await has('.foundation-model','L.C.M. = 72');

      await nav(1,'1.4-mixed-operations');
      await q("!document.querySelector('.foundation-model .info')");
      await F('calculate:rr'); await has('.foundation-model','15');
      await q("!document.querySelector('.foundation-model .info')");
      await F('reveal'); await has('.foundation-model .info','17');
      await F('undo'); await has('.foundation-model .info','17');

      await nav(2,'2.1-directed-numbers');
      await w.input('.foundation-model [data-parameter=mode]','opposite');
      await q("!document.querySelector('.foundation-model [data-parameter=b]')");
      await q("!document.querySelector('.foundation-model [data-line=opposite]')");
      await F('reveal'); await q("!document.querySelector('.foundation-model [data-line=opposite]')");
      await F('reveal'); await q("!!document.querySelector('.foundation-model [data-line=opposite]')");

      await nav(2,'2.2-directed-add-subtract');
      await q("!document.querySelector('.foundation-model [data-line=b]')");
      await F('reveal'); await has('.foundation-model','Move to the right');
      await q("!document.querySelector('.foundation-model [data-line=b]')");
      if(width===1440)await w.snap('progressive-ch02-direction',true);
      await F('reveal'); await q("!!document.querySelector('.foundation-model [data-line=b]')");
      if(width===1440)await w.snap('progressive-ch02-endpoint',true);
      await F('conceal'); await q("!document.querySelector('.foundation-model [data-line=b]')");

      await nav(2,'2.3-directed-multiply-divide');
      await q("!document.querySelector('.foundation-model .info')");
      await F('reveal'); await has('.foundation-model .info','6');
      await q("!document.querySelector('[data-product-pattern]')");
      await F('reveal'); await q("document.querySelectorAll('[data-product-pattern] .metric').length===9");

      await nav(3,'3.1-introduction-to-algebra');
      await q("document.querySelector('#groups').childElementCount===3 && !document.querySelector('#total').textContent");
      await w.click('#show-ruler-total'); await has('#total','3(x + 5)');
      await w.input('#count','4'); await has('#total','4(x + 5)');
      await w.click('#show-ruler-total'); await q("!document.querySelector('#total').textContent");
      await F('price');
      await lacks('.foundation-model','2 × x = 2x');
      await lacks('.foundation-model','2 × 3 = 6');
      await F('reveal'); await has('.foundation-model','2 × x = 2x');
      await has('.foundation-model','2 × 3 = 6');
      await F('reveal'); await lacks('.foundation-model','2 × 3 = 6');

      await nav(3,'3.2-formulas');
      await q("!document.querySelector('.foundation-model .info')");
      await F('formula-zone');
      await has('.foundation-model','(−2)');
      await q("!document.querySelector('.foundation-model .info')");
      await F('reveal'); await q("!!document.querySelector('.foundation-model .info')");

      await nav(3,'3.3-sequences');
      await q("!document.querySelector('.foundation-model .fresh')");
      await lacks('.foundation-model','Term value');
      await q("!document.querySelector('#rule sub')");
      await F('reveal'); await q("document.querySelectorAll('#dots .fresh').length===4");
      await lacks('.foundation-model','Term value');
      await q("!document.querySelector('#rule sub')");
      await F('reveal'); await has('.foundation-model','Term value');
      await q("!!document.querySelector('#rule sub')");
      await w.click('[data-foundation="lang:bi"]');
      await has('.foundation-model','Term value');
      await F('reset'); await q("!document.querySelector('.foundation-model .fresh')");
      await english();

      await nav(4,'4.1-equations');
      await q("!document.querySelector('.foundation-model .info')");
      await F('eq:−');
      await q("!document.querySelector('.foundation-model .info')");
      await F('reveal'); await has('.foundation-model .info','−3');
      await F('undo'); await has('.foundation-model .info','−3');

      await nav(4,'4.2-applications');
      await q("!document.querySelector('.foundation-model ol')");
      await lacks('.foundation-model .bar-model','×');
      await q("document.querySelector('.foundation-model select[data-parameter=qty]').selectedOptions[0].textContent==='$19'");
      await w.input('.foundation-model [data-parameter=qty]','9');
      await q("document.querySelector('.foundation-model select[data-parameter=qty]').selectedOptions[0].textContent==='$23'");
      await q("document.querySelectorAll('.foundation-model [data-model^=\"eqslot:\"]').length===4");
      await lacks('.foundation-model','23 − 5 = 2x');
      await F('reveal'); await q("document.querySelectorAll('.foundation-model ol > li').length===2");
      await has('.foundation-model ol','23 − 5 = 2x');
      await lacks('.foundation-model ol','2 × 9');
      await F('reveal'); await q("document.querySelectorAll('.foundation-model ol > li').length===4");
      await has('.foundation-model ol','2 × 9');
      await F('conceal'); await q("!document.querySelector('.foundation-model ol')");

      await nav(6,'6.1-polynomials');
      await lacks('#lab','Degree = ');
      await push('part:coefficient'); await has('#lab','Coefficient = −4');
      await lacks('#lab','Degree = ');
      await push('mono-degree'); await has('#lab','Degree = 2 + 3 = 5');
      await w.input('[data-field=mono-x]','4'); await has('#lab','Degree = 4 + 3 = 7');
      await push('reset-mono'); await lacks('#lab','Degree = ');
      await push('tab:2'); await lacks('#lab','Term count');
      await push('term-details'); await has('#lab','Term count');
      await push('tab:3'); await lacks('#lab','Selected indices');
      await push('show-order'); await has('#lab','One valid arrangement');
      await push('move:0'); await push('move:1');
      await has('#lab','Selected indices'); await has('#lab','One valid arrangement');
      await push('reset-order'); await lacks('#lab','Selected indices');
      await push('tab:4');
      await q("!document.querySelector('[data-eval-result]').textContent && !document.querySelector('[data-substitution]').textContent");
      await push('show-value');
      await has('[data-substitution]','(−2)');
      await lacks('[data-eval-result]','Polynomial value');
      await push('show-value'); await has('[data-eval-result]','Polynomial value');
      await push('language:bi'); await has('[data-eval-result]','Polynomial value');
      await push('reset-eval'); await q("!document.querySelector('[data-eval-result]').textContent");
      await push('language:en');

      await nav(6,'6.2-addition-and-subtraction');
      await q("!document.querySelector('.algebra-result')");
      await push('object:term:0'); await push('object:term:1');
      await q("!!document.querySelector('.algebra-result')");
      await push('undo'); await q("!document.querySelector('.algebra-result')");
      await push('redo'); await q("!!document.querySelector('.algebra-result')");

      await nav(6,'6.3-multiplication');
      await push('scene:area');
      await lacks('[data-area-result]','=');
      await push('area-reveal'); await has('[data-area-result]','= 27');
      await lacks('#lab','kx + ky');
      await w.input('[data-area=split]','6'); await has('[data-area-result]','18 + 9');
      await push('area-reveal'); await has('#lab','kx + ky');
      await push('area-reveal'); await lacks('[data-area-result]','=');
      await push('undo'); await has('[data-read=split]','4');
      await push('area-reveal'); await has('[data-area-result]','12 + 15');

      await nav(7,'7.1-solving-more-complicated-linear-equations');
      await lacks('#lab-model','⇒');
      await has('.upper-equation','7');
      await w.input('[data-lab-control=form]','3');
      await reveal('equation-solution'); await has('#lab-model','⇒');
      await w.action('language','bi'); await has('#lab-model','⇒');
      await w.action('fresh'); await lacks('#lab-model','⇒');
      await reveal('equation-solution');
      await w.input('[data-lab-control=form]','3'); await lacks('#lab-model','⇒');
      await reveal('equation-solution');
      await w.action('reset'); await lacks('#lab-model','⇒');
      await w.action('language','en');

      await nav(7,'7.2-applications-of-linear-equations');
      await has('#lab-model','Reveal the three numbers');
      await q("document.querySelector('input[type=number][data-lab-control=total]').value==='15'");
      await lacks('#lab-model',' = 15');
      await q("[...document.querySelectorAll('[data-number-line-label]')].map(n=>n.textContent).join(', ')==='x, B, C'");
      if(width===1440)await w.snap('progressive-ch07-01-number-givens',true);
      await reveal('offsets');
      await q("[...document.querySelectorAll('[data-number-line-label]')].map(n=>n.textContent).join(', ')==='x, x + 1, x + 2'");
      await reveal('model-equation'); await has('#lab-model',' = 15');
      await lacks('#lab-model','4, 5, 6');
      await reveal('numbers'); await has('#lab-model','4, 5, 6');
      if(width===1440)await w.snap('progressive-ch07-02-number-results',true);
      await w.action('module',1); await has('#lab-model','Reveal counts');
      await q("document.querySelectorAll('#lab-model svg text').length===0");
      await reveal('counts'); await has('#lab-model','A: 3');
      await lacks('#lab-model',' = 47');
      await reveal('model-equation'); await has('#lab-model',' = 47');
      await w.action('free');
      await w.input('[type=number][data-lab-control=a]','4');
      await has('#lab-model','A: 4'); await has('#lab-model',' = 44');
      await w.action('module',2);
      await q("document.querySelector('select[data-lab-control=small]').selectedOptions[0].textContent==='24'");
      await lacks('#lab-model',' = 24');
      await q("!document.querySelector('[data-comparison-unit]')");
      await reveal('segments');
      await q("document.querySelectorAll('[data-comparison-unit]').length===3");
      await reveal('model-equation'); await has('#lab-model',' = 24');
      await lacks('#lab-model','B = 19');
      await reveal('amounts'); await has('#lab-model','B = 19');
      await w.action('module',3);
      await q("!document.querySelector('[data-lab-control=gap]') && document.querySelector('[type=number][data-lab-control=older]').value==='30'");
      await lacks('#lab-model','32 − 14 = 18');
      await w.input('[type=number][data-lab-control=time]','2');
      await reveal('age-relationship'); await has('#lab-model','32 − 14 = 18');
      await w.action('module',0); await has('#lab-model','Hide the three numbers');

      await nav(8,'8.1-statistical-diagrams');
      await lacks('#lab-model','Maximum');
      await reveal('summary'); await has('#lab-model','Maximum');
      await w.action('module',1);
      await q("document.querySelectorAll('#lab-model thead th').length===2");
      if(width===1440)await w.snap('progressive-ch08-data',true);
      await reveal('focus');
      await q("document.querySelectorAll('#lab-model [data-pie-focus]').length===1");
      await reveal('shares');
      await has('[data-pie-reading]','B · 26.67% · 96°');
      await lacks('#lab-model','360°');
      await reveal('rule');
      await has('#lab-model','360°');
      if(width===1440)await w.snap('progressive-ch08-derived',true);
      await w.action('teacher');
      await has('[data-pie-reading]','96°');
      await w.action('language','bi');
      await has('[data-pie-reading]','96°');
      await w.action('reset');
      await q("!document.querySelector('#lab-model [data-pie-reading], #lab-model [data-pie-focus], #lab-model [data-pie-rule]')");
      await w.action('language','en');

      await nav(8,'8.2-two-data-sets');
      await lacks('#lab-model',' × ');
      await reveal('derived-count');
      await has('#lab-model','50% = 24');

      await nav(8,'8.3-classifying-data');
      await lacks('#lab-model','People are counted one at a time.');
      await w.action('module',1); // The observation cards follow the shared ribbon ruler.
      await lacks('#lab-model','undefined');
      await lacks('#lab-model','People are counted one at a time.');
      await w.action('place','discrete');
      await lacks('#lab-model','People are counted one at a time.');
      await reveal('classification');
      await has('#lab-model','People are counted one at a time.');

      await nav(8,'8.4-organizing-data');
      await lacks('#lab-model','10 / 10');
      await reveal('complete'); await has('#lab-model','10 / 10');
      await q("document.querySelector('[data-lab-action=undo]').disabled");
      await reveal('complete'); await lacks('#lab-model','10 / 10');
      await w.action('idx','0');
      await w.action('destination','2');
      await has('#lab-model','1 / 10');
      await reveal('complete'); await has('#lab-model','10 / 10');
      await reveal('complete'); await has('#lab-model','1 / 10');
      await w.action('undo'); await has('#lab-model','0 / 10');
      await w.action('redo'); await has('#lab-model','1 / 10');

      await nav(8,'8.5-stem-and-leaf');
      await has('#lab-model','Reveal complete diagram');
      await reveal('complete'); await has('#lab-model','Hide complete diagram');
      await reveal('decode'); await has('#lab-model','24, 28, 32, 32, 35, 47');

      console.log('Classroom reveal + model preservation passed at', width, 'px');
    }
    assert.deepEqual(w.errors,[]);
  } finally {await w.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
