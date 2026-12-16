const assert=require('node:assert/strict');
const {browser}=require('./browser-s1-upper.cjs');
const number=key=>'input[type=number][data-lab-control="'+key+'"]';
async function run(){
  const w=await browser();
  try{
    for(const [width,height,touch] of [[390,844,true],[768,1024,true],[1024,768,true],[1440,970,false]]){
      await w.size(width,height,touch);
      await w.navigate('/labs/s1/chapter-08/8.2-two-data-sets/');
      await w.action('language','en');
      for(const key of ['bar','line']){
        assert.equal(await w.evalJS('!!document.querySelector('+JSON.stringify(number(key))+')?.getClientRects().length'),false);
      }
      await w.action('reveal','edit-inputs');
      await w.input(number('bar'),3);
      await w.input(number('line'),50);
      const text=()=>w.evalJS('document.querySelector("#lab-model").textContent');
      assert.match(await text(),/≈ 66.7%/);
      await w.action('reveal','derived-count');
      assert.match(await text(),/2 ÷ 3 × 100% ≈ 66.7%/);
      await w.input(number('bar'),0);
      assert.match(await text(),/undefined/);
      assert.equal(await w.evalJS('document.querySelector("[data-lab-point=line1]")'),null);
      const bluePath=await w.evalJS('document.querySelector("#lab-model svg path[stroke-width=\'3\']").getAttribute("d")');
      assert.equal(bluePath.match(/M/g).length,2);
      await w.input(number('bar'),20);
      assert.match(await text(),/20 × 0% = 0/);
      await w.input(number('line'),50);
      assert.match(await text(),/20 × 50% = 10/);
      await w.drag('circle[data-lab-point=line1]',[0,-30],touch);
      assert.doesNotMatch(await text(),/20 × 50% = 10/);
      await w.action('undo');
      assert.match(await text(),/20 × 50% = 10/);
      if(width===1024){await w.input(number('bar'),0);await w.snap('s1-nov30-8-2-after');}
      await w.input(number('bar'),30);
      await w.input(number('line'),50);
      await w.action('reveal','axes');
      const feedback=()=>w.evalJS('document.querySelector("[data-axis-feedback]")?.textContent');
      assert.equal(await w.evalJS('!!document.querySelector("[data-axis-trace]")'),false);
      const tapAxis=async side=>{
        const selector='[data-lab-action=readAxis][data-value='+side+']';
        const point=await w.evalJS('(()=>{const a=document.querySelector('+JSON.stringify(selector)+');a.scrollIntoView({block:"center"});const r=a.getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2};})()');
        if(touch){
          await w.send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
          await w.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
          await w.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
        }else{
          await w.send('Input.dispatchMouseEvent',{type:'mousePressed',...point,button:'left',clickCount:1});
          await w.send('Input.dispatchMouseEvent',{type:'mouseReleased',...point,button:'left',clickCount:1});
        }
      };
      await tapAxis('left');
      assert.match(await feedback(),/30 visitors.*50%/);
      const leftTrace=await w.evalJS('document.querySelector("[data-axis-trace]").getAttribute("d")');
      await tapAxis('right');
      assert.match(await feedback(),/correct unit.*50%/);
      assert.notEqual(await w.evalJS('document.querySelector("[data-axis-trace]").getAttribute("d")'),leftTrace);
      await w.input('select[data-lab-control=readSeries]','bar');
      await tapAxis('right');
      assert.match(await feedback(),/50%.*30 visitors/);
      await w.input(number('bar'),18);
      assert.match(await feedback(),/30%.*18 visitors/);
      await w.input(number('bar'),0);
      await w.input('select[data-lab-control=readSeries]','line');
      assert.match(await feedback(),/no percentage point/);
      assert.equal(await w.evalJS('!!document.querySelector("[data-axis-trace]")'),false);
      await w.action('reset');
      assert.equal(await w.evalJS('!!document.querySelector("[data-axis-feedback]")'),false);
      await w.navigate('/labs/s1/chapter-14/14.2-ratio/');
      const lengths=()=>w.evalJS('Array.from(document.querySelectorAll("[data-ratio-row]"),r=>Number(r.getAttribute("width")))');
      await w.input(number('a'),2);await w.input(number('b'),3);
      const [a,b,c,d]=await lengths();
      assert.equal(a*1.5,b);assert.equal(a*2,c);assert.equal(b*2,d);
      await w.input('select[data-lab-control=change]','add');
      const added=await lengths();assert.deepEqual(added,[a,b,2*a,5*a/2]);
      await w.action('reveal','comparison');
      assert.match(await text(),/2 : 3 ≠ 4 : 5/);
      if(width===1024) await w.snap('s1-nov30-14-2-after');
      await w.input(number('a'),4);await w.input(number('b'),4);
      assert.match(await text(),/4 : 4 = 6 : 6/);
      for(const lang of ['zh','bi','en']){
        await w.action('language',lang);assert.match(await text(),/4 : 4 = 6 : 6/);
      }
      await w.drag('circle[data-lab-point=a]',[18,0],touch);
      assert.notEqual((await lengths())[0],2*a);
      await w.action('undo');
      assert.match(await text(),/4 : 4 = 6 : 6/);
      console.log(width,'px · dual-axis counts, disconnected missing data, comparable ratios and counterexample');
    }assert.deepEqual(w.errors,[]);
  }finally{await w.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1});
