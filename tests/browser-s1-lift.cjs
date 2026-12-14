const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

// Exercise all 121 physical configurations, all 882 ordered pairs on the two
// scales and the 42 reflections using the rendered controls and labels.
function auditScales(){
  const lookup = selector => document.querySelector('.directed-studio '+selector);
  const button = command => lookup('[data-model="'+command+'"]').click();
  const handle = key => lookup('[data-line="'+key+'"]');
  const move = (key,command) => handle(key).dispatchEvent(new KeyboardEvent('keydown',{key:command,bubbles:true}));
  const number = value => Number(value.replace('−','-'));
  const fail = detail => { throw Error(JSON.stringify(detail)); };
  let checks=0;
  button('mode:lift');
  button('reset');
  button('reveal');
  button('reveal');
  move('floor','Home');
  for(let f=-5;f<=5;f++){
    move('reference','Home');
    for(let t=-5;t<=5;t++){
      const reading=lookup('[data-position]').textContent;
      const position=parseFloat(lookup('.relative-mark').style.left);
      const delta=f-t;
      if(number(reading)!==delta||position!==50+5*delta||
        !!lookup('.tower-path')!==(delta!==0)||
        (delta!==0&&!lookup(delta>0?'.rise':'.fall'))||
        (delta===0&&reading!=='0')) fail({f,t,reading,position});
      checks++;
      move('reference','ArrowUp');
    }
    move('floor','ArrowUp');
  }
  function checkPair(a,b,unit) {
    const [x,sign,y] = lookup('[data-comparison]').textContent.split(' ');
    if(number(x)*unit!==a||number(y)*unit!==b||sign!==(a<b?'<':a>b?'>':'=')||
       (a===0&&x!=='0')||(b===0&&y!=='0'))fail({a,b,unit,x,sign,y});
    const markers=['.point-upper','.point-lower'];
    [a,b].forEach((n,i)=>{
      const range=lookup(markers[i]+' .axis-measure').style;
      if(parseFloat(range.width)!==5*Math.abs(n)||parseFloat(range.left)!==50+5*Math.min(0,n))fail({n,unit});
    });
    checks++;
  }
  for(const activity of ['compare','opposite']){
    button('mode:'+activity);
    button('reveal');
    button('reveal');
    for(const unit of [1,2]){
      button('unit:'+unit);
      if(parseFloat(lookup('.point-axis .axis-value:not(.zero)').style.left)!==50+unit*5)fail({activity,unit});
      move('a','Home');
      for(let a=-10;a<=10;a++){
        if(activity==='opposite')checkPair(a,-a,unit);
        else{
          move('b','Home');
          for(let b=-10;b<=10;b++){
            checkPair(a,b,unit);
            const chain=lookup('.ordering .math').textContent.split(/ [<=>] /).map(v=>number(v)*unit);
            if(chain.length!==3||chain[0]!==Math.min(0,a,b)||chain[2]!==Math.max(0,a,b)||
                chain[1]!==a+b-chain[0]-chain[2])fail({a,b,chain});
            move('b','ArrowRight');
          }
        }
        move('a','ArrowRight');
      }
    }
  }
  return checks;
}

async function run() {
  const page = await browser();
  const model = key => page.click('.foundation-model [data-model="' + key + '"]');
  const click = key => page.click('[data-foundation="' + key + '"]');
  const text = selector => page.evalJS('document.querySelector('+JSON.stringify(selector)+')?.textContent.trim()');
  const position = expected => text('[data-position]').then(actual=>assert.equal(actual,expected));
  const reading = expected => text('[data-comparison]').then(actual=>assert.equal(actual,expected));
  const line = key => '[data-line="'+key+'"]';
  const value = key => page.evalJS('Number(document.querySelector('+JSON.stringify(line(key))+').ariaValueNow)');
  async function checkWidth() {
    assert(await page.evalJS('document.documentElement.scrollWidth <= innerWidth+1'), 'Page overflow');
  }
  async function snap(name) {
    await checkWidth();
    if (!process.env.MATH_HUB_SCREENSHOTS) return;
    await page.evalJS('window.scrollTo(0,0)');
    await page.snap('2-1-'+name);
  }
  async function dragTo(key,target,touch) {
    const vertical = ['floor','reference'].includes(key);
    const span = await page.evalJS('document.querySelector(\'[data-track="'+key+'"]\').getBoundingClientRect().'+(vertical?'height':'width'));
    const travel = (target-await value(key))*span/(vertical?-10:20);
    await page.drag(line(key),vertical?[0,travel]:[travel,0],touch);
    assert.equal(await value(key),target,key);
  }
  try {
    for (const [width,height] of [[390,844],[768,1024],[1024,768],[1440,960]]) {
      const touch = width!==1440;
      await page.size(width,height,touch);
      await page.navigate('/labs/s1/chapter-02/2.1-directed-numbers/','!!document.querySelector(".lift-car")');
      await click('lang:zh');
      assert.equal(await page.evalJS('document.querySelectorAll(".foundation-model").length'),1);
      assert.equal(await text('.relative-mark'),undefined);
      await snap(width+'-lift');
      await model('reveal');
      assert.equal(await text('.relative-mark'),'?');
      await position(undefined);
      await model('reveal');
      await position('−2');
      await dragTo('reference',-3,touch);
      assert.equal(await value('floor'),-2);
      await position('+1');
      await snap(width+'-reference');
      await dragTo('reference',-2,touch);
      await position('0');
      await model('undo');
      await position('+1');
      await model('undo');
      await position('−2');
      await model('redo');
      await position('+1');
      await model('undo');
      await dragTo('floor',1,touch);
      await position('+1');
      await page.drag(line('floor'),[190,50],touch);
      await position('+1');
      await click('lang:bi');
      await position('+1');
      await checkWidth();
      await click('lang:en');
      await model('reset');
      await position(undefined);
      await model('reading');
      await position('−2');
      await page.evalJS('document.querySelector("[data-line=reference]").focus()');
      for(const [key,expected] of [['End','−7'],['Home','+3'],['ArrowUp','+2']]) {
        await page.send('Input.dispatchKeyEvent',{type:'keyDown',key});
        await position(expected);
      }
      await model('conceal');
      await position(undefined);
      await click('lang:zh');
      await model('mode:compare');
      await reading(undefined);
      await model('reveal');
      await reading(undefined);
      await model('reveal');
      await reading('−4 < −2');
      await model('unit:2');
      await reading('−2 < −1');
      await snap(width+'-compare');
      await dragTo('a',2,touch);
      await reading('+1 > −1');
      assert.match(await text('.directed-result'),/互為相反數/);
      await model('order');
      assert.equal(await text('.ordering .math'),'+1 > 0 > −1');
      await snap(width+'-opposite');
      await dragTo('a',-2,touch);
      await reading('−1 = −1');
      assert.doesNotMatch(await text('.directed-result'),/相反數/);
      await dragTo('b',-3,touch);
      await reading('−1 > −1.5');
      assert.match(await text('.parity'),/非整數/);
      await page.input('[data-parameter=mode]','opposite');
      assert.equal(await text(line('opposite')),undefined);
      await model('reveal');
      assert.equal(await text(line('opposite')),undefined);
      await model('reveal');
      await reading('−1 < +1');
      await dragTo('opposite',-5,touch);
      await reading('+2.5 > −2.5');
      await dragTo('a',0,touch);
      await reading('0 = 0');
      await page.click('[data-board=present]');
      await page.click('[data-board=freeze]');
      await model('move:a:1');
      await reading('+0.5 > −0.5');
      await click('lang:bi');
      await reading('+0.5 > −0.5');
      await checkWidth();
      assert.equal(await page.evalJS('document.querySelector(".board-copy").shadowRoot.querySelector("[data-comparison]").textContent'),'0 = 0');
      await model('mode:lift');
      await page.wait('!document.querySelector(".board-copy")');
      await page.click('[data-board=present]');
      await click('practice');
      assert.equal(await text('#foundation-feedback'),undefined);
      await page.input('#foundation-answer','1');
      await click('check');
      const feedback = await text('#foundation-feedback');
      assert(feedback);
      await click('explore');
      await model('example');
      await click('practice');
      assert.equal(await page.evalJS('document.querySelector("#foundation-answer").value'),'1');
      assert.equal(await text('#foundation-feedback'),feedback);
      await click('lang:en');
      assert.equal(await page.evalJS('document.querySelector("#foundation-answer").value'),'1');
      assert(await text('#foundation-feedback'));
      if(width===1440){
        await click('explore');
        assert.equal(await page.evalJS('('+auditScales.toString()+')()'),1045);
      }
      console.log('S1 2.1 passed',width,height);
    }
    assert.deepEqual(page.errors,[]);
  } finally {await page.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
