const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

async function main(){
  const w = await browser();
  const section = '/labs/s1/chapter-05/';
  const active = () => w.evalJS('document.querySelector(".panel.active").innerText');
  const noOverflow = async () => assert.ok(await w.evalJS('document.documentElement.scrollWidth <= innerWidth + 1'));
  async function open(path, ready, width = 1440, height = 960){
    await w.size(width,height,width < 900);
    await w.navigate(path,ready);
  }
  async function maybeCapture(name){
    if(process.env.MATH_HUB_SCREENSHOTS)await w.snap(name);
  }
  try {
    await open(section+'5.1-polygons-and-areas/', '!!document.querySelector(".work > svg polygon")');
    assert.equal(await w.evalJS('document.querySelectorAll(".work > svg text").length'),0);
    assert.doesNotMatch(await w.evalJS('document.querySelector("[data-key=example]").selectedOptions[0].textContent'), /正多邊形|Regular polygon/);
    await w.click('[data-do=labels]');
    assert.equal(await w.evalJS('document.querySelectorAll(".work > svg text").length'),5);
    await w.click('[data-do=labels]');
    await w.click('[data-do=tab3]');
    assert.equal(await w.evalJS('document.querySelectorAll("[data-fill]").length'),0);
    await w.click('[data-do=completion]');
    assert.ok(await w.evalJS('document.querySelectorAll("[data-fill]").length')>0);
    await w.click('[data-do=minus]');
    assert.doesNotMatch(await w.evalJS('document.querySelector(".work > output").innerText'),/正確|Correct|cm²/);
    await w.click('[data-do=reveal]');
    assert.match(await w.evalJS('document.querySelector(".work > output").innerText'),/32 − 12 = 20 cm²/);
    await w.click('[data-do=reveal]');
    assert.doesNotMatch(await w.evalJS('document.querySelector(".work > output").innerText'),/正確|Correct|cm²/);
    await w.click('[data-do=completion]');
    assert.equal(await w.evalJS('document.querySelectorAll("[data-fill]").length'),0);
    await w.click('[data-do=tab1]');
    await w.input('[data-key=shape]','parallelogram');
    const polygon=await w.evalJS('document.querySelector(".work svg polygon").getAttribute("points")');
    assert.equal(await w.evalJS('document.querySelectorAll(".work svg line").length'),0);
    assert.doesNotMatch(await w.evalJS('document.querySelector(".work > output").innerText'), /32 cm²/);
    await w.click('[data-do=guides]');
    assert.ok(await w.evalJS('document.querySelectorAll(".work svg line").length')>0);
    await w.click('[data-do=reveal]');
    assert.match(await w.evalJS('document.querySelector(".work > output").innerText'),/32 cm²/);
    assert.equal(await w.evalJS('document.querySelector(".work svg polygon").getAttribute("points")'),polygon);
    await noOverflow();
    const out=()=>w.evalJS('document.querySelector(".work > output").innerText');
    const vertices=()=>w.evalJS('document.querySelector(".work svg polygon").getAttribute("points").split(" ").map(pair=>pair.split(",").map(Number))');
    for(const [width,height,touch] of [[390,844,true],[768,1024,true],[1024,768,true],[1440,960,false]]){
      await open(section+'5.1-polygons-and-areas/', '!!document.querySelector(".work > svg polygon")',width,height);
      await w.click('[data-do=en]');
      await w.click('[data-do=zoomIn]');
      const node='.work svg [data-vertex="0"]';
      const before=await vertices(),scale=await w.evalJS('Math.abs(document.querySelector(".work svg > g").getScreenCTM().d)');
      await w.drag(node,[.6*scale, .5*scale],touch);
      const dragged=await vertices();
      assert.ok(Math.abs(dragged[0][0]-before[0][0]-.6)<.03);
      assert.ok(Math.abs(dragged[0][1]-before[0][1]+.5)<.03);
      await w.evalJS('document.querySelector('+JSON.stringify(node)+').focus()');
      await w.send('Input.dispatchKeyEvent',{type:'keyDown',key:'ArrowDown',code:'ArrowDown',windowsVirtualKeyCode:40});
      const moved=await vertices();
      assert.equal(moved[0][1],dragged[0][1]-.25);
      assert.equal(await w.evalJS('document.activeElement.dataset.vertex'),'0');
      await w.input('[data-key=example]','rhombus');
      for(const id of [2,3]){
        await w.input('[data-key=angle]','65');
        await w.drag('.work svg [data-vertex="'+id+'"]',[1,-2],touch);
        const angle=await w.evalJS('Number(document.querySelector("[data-key=angle]").value)');
        assert.ok(Math.abs(angle-65)<=2,'drag uses the corresponding fixed base vertex');
        const points=await vertices();
        assert.ok(points.every(([x,y],i)=>Math.abs(Math.hypot(x-points[(i+1)%4][0],y-points[(i+1)%4][1])-4)<.0001));
      }
      await w.click('[data-do=tab4]');
      await w.input('[data-key=s]','10');
      assert.equal((await vertices()).at(-1)[0],10);
      assert.doesNotMatch(await out(),/cm²/);
      await w.click('[data-do=guides]');
      assert.match(await out(),/10\.77 cm/);
      await w.click('[data-do=reveal]');
      assert.match(await out(),/32 cm².*86\.163 cm²/s);
      await w.input('[data-key=error]','perimeter');
      assert.doesNotMatch(await out(),/cm²|37\.541/);
      await w.click('[data-do=reveal]');
      assert.match(await out(),/37\.541 cm/);
      await w.input('[data-key=s]','-4');
      assert.equal((await vertices()).at(-1)[0],-4);
      assert.match(await out(),/27\.314 cm/);
      await w.input('[data-key=error]','half');
      assert.equal((await vertices()).length,3);
      await w.click('[data-do=reveal]');
      assert.match(await out(),/16 cm².*32 cm²/s);
      await w.input('[data-key=error]','one');
      assert.equal((await vertices()).length,4);
      await w.click('[data-do=reveal]');
      assert.match(await out(),/26 cm².*16 cm²/s);
      await w.input('[data-key=error]','add');
      assert.equal(await w.evalJS('document.querySelectorAll(".work svg polygon").length'),1);
      await w.click('[data-do=guides]');
      assert.equal(await w.evalJS('document.querySelectorAll(".work svg polygon").length'),2);
      await w.click('[data-do=reveal]');
      assert.match(await out(),/32 − 12 = 20 cm².*32 \+ 12 = 44 cm²/s);
      await w.click('[data-do=tab1]');
      await w.input('[data-key=shape]','trapezium');
      await w.input('[data-key=b]','10');
      await w.input('[data-key=h]','7');
      await w.input('[data-key=a]','10');
      await w.input('[data-key=s]','10');
      const box=await w.evalJS('document.querySelector(".work > svg").getAttribute("viewBox")');
      for(const t of ['.25','.5','.75','1']){
        await w.input('[data-key=t]',t);
        assert.equal(await w.evalJS('document.querySelector(".work > svg").getAttribute("viewBox")'),box);
        assert.equal(await w.evalJS(`[...document.querySelectorAll('.work svg polygon')].every(el=>{
          const {x,y,width,height}=el.getBBox(),view=el.ownerSVGElement.viewBox.baseVal;
          return x>=view.x&&x+width<=view.x+view.width&&y>=view.y&&y+height<=view.y+view.height;
        })`),true);
      }
      await noOverflow();
      await w.click('[data-do=zh]');
    }

    await open(section+'5.2-prisms/', '!!document.querySelector("#main-view polygon")', 1024, 768);
    assert.equal(await w.evalJS('document.querySelector("#base-preview").hasAttribute("hidden")'),true);
    await w.click('[data-action=display-roles]');
    assert.equal(await w.evalJS('document.querySelector("#base-preview").hasAttribute("hidden")'),false);
    await w.input('[data-key=stage]','2');
    assert.equal(await w.evalJS('document.querySelectorAll("[data-prism-correspondence]").length'),0);
    await w.click('[data-action=display-correspondence]');
    const link=()=>w.evalJS('document.querySelector("[data-prism-correspondence]").outerHTML');
    const firstLink=await link();
    assert.equal(await w.evalJS('Array.from(document.querySelectorAll("[data-prism-match]"),n=>n.textContent).join()'),'A,A′');
    await w.click('[data-action=next-pair]');
    assert.equal(await w.evalJS('Array.from(document.querySelectorAll("[data-prism-match]"),n=>n.textContent).join()'),'B,B′');
    assert.notEqual(await link(),firstLink);
    const secondLink=await link();
    await w.input('[data-key=h]','8');
    assert.notEqual(await link(),secondLink);
    await w.evalJS('document.querySelector("#views").scrollIntoView({behavior:"instant",block:"center"})');
    await maybeCapture('05-2-prism-correspondence');
    await w.click('[data-action=display-correspondence]');
    assert.equal(await w.evalJS('document.querySelectorAll("[data-prism-correspondence]").length'),0);
    await w.click('[data-action=tab4]');
    await w.input('[data-key=feature]','edge');
    const visibleEdges=await w.evalJS('document.querySelectorAll("[data-structure]").length');
    assert.ok(visibleEdges>0&&visibleEdges<9);
    await w.click('[data-action=display-hiddenStructure]');
    assert.equal(await w.evalJS('document.querySelectorAll("[data-structure]").length'),9);
    await w.click('[data-action=display-hiddenStructure]');
    assert.equal(await w.evalJS('document.querySelectorAll("[data-structure]").length'),visibleEdges);
    await w.click('[data-action=tab1]');
    assert.equal(await w.evalJS('document.querySelector("#second-preview").hasAttribute("hidden")'),true);
    await w.click('[data-action=display-cut]');
    await w.input('[data-key=t]','40');
    await w.click('[data-action=display-details]');
    const points=await w.evalJS('document.querySelector("#base-preview polygon").getAttribute("points")');
    assert.ok(points.length>0);
    await w.click('[data-action=en]');
    assert.equal(await w.evalJS('document.querySelector("[data-key=t]").value'),'40');
    assert.equal(await w.evalJS('document.querySelector("#base-preview polygon").getAttribute("points")'),points);
    await w.click('[data-action=display-cut]');
    assert.equal(await w.evalJS('document.querySelector("#second-preview").hasAttribute("hidden")'),true);
    await w.click('[data-action=tab3]');
    await w.input('[data-key=s]','2.5');
    assert.equal(await w.evalJS('document.querySelectorAll("#main-view [data-pick]").length'),0);
    await w.click('[data-action=display-height]');
    assert.equal(await w.evalJS('document.querySelectorAll("#main-view [data-pick]").length'),2);
    await noOverflow();
    await w.evalJS('document.querySelector("#views").scrollIntoView({behavior:"instant",block:"center"})');
    await maybeCapture('05-2-prism-height-guides');

    await open(section+'5.3-volume-of-prisms/', '!!document.querySelector("#stack polygon")');
    assert.doesNotMatch(await active(),/V = B × h|12 粒/);
    await w.click('.panel.active [data-action=base]');
    assert.match(await w.evalJS('document.querySelector("#layer-summary").textContent'),/= 12/);
    assert.doesNotMatch(await active(),/V = B × h/);
    await w.click('.panel.active [data-action=reveal]');
    assert.match(await active(),/24 cm³/);
    await w.click('[data-panel=b]');
    assert.equal(await w.evalJS('document.querySelectorAll("#reference text").length'),0);
    assert.equal(await w.evalJS('document.querySelector("#inverse").hidden'),true);
    await w.click('[data-action=comparison-height]');
    assert.equal(await w.evalJS('document.querySelectorAll("#reference text").length'),1);
    assert.equal(await w.evalJS('document.querySelector("#b-equation").textContent'),'');
    await w.click('[data-action=comparison-graph]');
    assert.equal(await w.evalJS('document.querySelector("#inverse").hidden'),false);
    assert.equal(await w.evalJS('document.querySelector("#b-equation").textContent'),'');
    await w.click('[data-panel=d]');
    assert.equal(await w.evalJS('document.querySelectorAll("#target-tank text").length'),0);
    await w.click('[data-action=liquid-depth]');
    assert.match(await w.evalJS('document.querySelector("#target-tank").textContent'),/0 cm/);
    await w.input('[data-param="d.progress"]','50');
    assert.match(await w.evalJS('document.querySelector("#target-tank").textContent'),/1\.5 cm/);
    assert.equal(await w.evalJS('document.querySelector("#d-equation").textContent'),'?');
    await w.click('[data-panel=c]');
    assert.equal(await w.evalJS('document.querySelector("#triangle-height-caption").hidden'),true);
    await w.click('[data-action=toggle-t]');
    assert.equal(await w.evalJS('document.querySelector("#triangle-height-caption").hidden'),false);
    assert.equal(await w.evalJS('document.querySelector("#prism-height-caption").hidden'),true);
    await w.click('[data-language=en]');
    assert.equal(await w.evalJS('document.querySelector("#triangle-height-caption").hidden'),false);
    await w.click('[data-panel=a]');
    assert.match(await active(),/24 cm³/);
    await w.click('[data-action=reset-a]');
    assert.doesNotMatch(await active(),/V = B × h/);
    await noOverflow();

    await open(section+'5.4-surface-area/', '!!document.querySelector("#main-view polygon")', 390, 844);
    await w.click('[data-action=tab2]');
    assert.equal(await w.evalJS('document.querySelector("#net-view").hasAttribute("hidden")'),true);
    await w.click('[data-action=display-strip]');
    await w.input('[data-key=t]','100');
    assert.equal(await w.evalJS('document.querySelector("#net-view").hasAttribute("hidden")'),false);
    assert.doesNotMatch(await w.evalJS('document.querySelector("section > output").innerText'),/2B \+ Ph/);
    assert.equal(await w.evalJS('document.querySelectorAll("[data-net-measure]").length'),0);
    await w.click('[data-action=display-measureNet]');
    assert.equal(await w.evalJS('document.querySelectorAll("[data-net-measure]").length'),4);
    await w.input('[data-key=w]','8');
    assert.match(await w.evalJS('document.querySelector("#net-view").textContent'),/8 cm/);
    assert.match(await w.evalJS('document.querySelector("section > output").innerText'),/P = /);
    assert.doesNotMatch(await w.evalJS('document.querySelector("section > output").innerText'),/2B \+ Ph/);
    await w.click('[data-action=display-details]');
    assert.match(await w.evalJS('document.querySelector("section > output").innerText'),/2B \+ Ph/);
    assert.equal(await w.evalJS('document.querySelector("[data-key=t]").value'),'100');
    await noOverflow();
    await w.evalJS('document.querySelector("#net-view").scrollIntoView({behavior:"instant",block:"center"})');
    await maybeCapture('05-4-net-dimensions-mobile');

    await open('/labs/s1/chapter-09/9.3-percentage-change/', '!!document.querySelector("#lab-model svg")');
    await w.action('language','en');
    const modelText=()=>w.evalJS('document.querySelector("#lab-model").innerText');
    assert.doesNotMatch(await modelText(), /change is \+22|102 − 80/);
    const changeMarker=()=>w.evalJS('document.querySelector("[data-percent-change]")?.getAttribute("d")');
    assert.equal(await changeMarker(),undefined);
    await w.action('reveal','basis');
    assert.match(await modelText(), /change is \+22/);
    const marker=await changeMarker();
    assert.ok(marker);
    await w.input('#lab-model input[type=number][data-lab-control=current]','110');
    assert.notEqual(await changeMarker(),marker);
    assert.match(await modelText(),/change is \+30/);
    await maybeCapture('09-3-reference-and-change');
    await w.input('#lab-model input[type=number][data-lab-control=current]','102');
    assert.doesNotMatch(await modelText(), /102 − 80/);
    await w.action('teacher');
    await w.action('reveal','calculation');
    assert.match(await modelText(), /102 − 80/);
    assert.equal(await w.evalJS('!![...document.querySelectorAll("#lab-model .stage.math")].find(el=>el.getClientRects().length)'),true);
    await w.input('[data-lab-control=mode]','apply');
    assert.match(await modelText(),/80 × \(1 \+ 25%\) = 100/);
    await w.input('[data-lab-control=mode]','reverse');
    assert.match(await modelText(),/102 ÷ \(1 \+ 25%\)/);
    await noOverflow();
    await open('/labs/s1/chapter-09/9.4-profit-and-loss/', '!!document.querySelector("#lab-model svg")', 768, 1024);
    await w.input('[data-lab-control=mode]','reverse');
    assert.doesNotMatch(await modelText(),/\$175.00 ÷/);
    await w.action('reveal','calculation');
    assert.match(await modelText(),/\$175.00 ÷ \(1 \+ 25%\) = \$140.00/);
    await noOverflow();
    await open('/labs/s1/chapter-09/9.5-discount/', '!!document.querySelector("#lab-model svg")', 390, 844);
    await w.action('module',2);
    await w.input('[data-lab-control=mode]','sale');
    await w.action('reveal','calculation');
    assert.match(await modelText(),/\$200.00 × \(1 − 25%\) = \$150.00/);
    await w.input('[data-lab-control=mode]','marked');
    assert.doesNotMatch(await modelText(),/\$200\.00/);
    await w.action('reveal','calculation');
    assert.match(await modelText(),/\$150.00 ÷ \(1 − 25%\) = \$200.00/);
    await noOverflow();

    await open('/labs/s1/chapter-10/10.4-coordinate-transformations/', '!!document.querySelector("#lab-model svg")');
    const graphic=()=>w.evalJS('document.querySelector("#lab-model svg").textContent');
    assert.doesNotMatch(await graphic(),/A′/);
    await w.action('reveal','image-translation');
    assert.match(await graphic(),/A′/);
    await w.action('reveal','coordinates-translation');
    await w.action('language','bi');
    assert.match(await graphic(),/A′/);
    await w.action('reset');
    assert.doesNotMatch(await graphic(),/A′/);

    await open('/labs/s1/chapter-12/12.1-congruent-triangles/', '!!document.querySelector("#lab-model svg")', 768, 1024);
    assert.doesNotMatch(await modelText(),/≅/);
    const initial=await w.evalJS('document.querySelector("#lab-model svg").innerHTML');
    await w.action('reveal','sides');
    assert.notEqual(await w.evalJS('document.querySelector("#lab-model svg").innerHTML'),initial);
    assert.doesNotMatch(await modelText(),/≅/);
    await w.action('reveal','angles');
    await w.action('reveal','statement');
    assert.match(await modelText(),/≅/);
    await noOverflow();

    await open('/labs/s1/chapter-13/13.1-significant-figures/', '!!document.querySelector("#lab-model .math-input")', 390, 844);
    const given=await w.evalJS('document.querySelector("#lab-model .math-input").value');
    assert.doesNotMatch(await modelText(),/≈/);
    await w.action('reveal','positions');
    await w.action('reveal','rounding');
    assert.doesNotMatch(await modelText(),/≈/);
    await w.action('reveal','result');
    assert.match(await modelText(),/≈/);
    assert.equal(await w.evalJS('document.querySelector("#lab-model .math-input").value'),given);
    await noOverflow();

    await open('/labs/s1/chapter-14/14.4-proportion/', '!!document.querySelector("#lab-model table")');
    const table=await w.evalJS('document.querySelector("#lab-model table").innerHTML');
    assert.doesNotMatch(await modelText(),/y ÷ x/);
    await w.action('reveal','invariant');
    assert.match(await modelText(),/y ÷ x/);
    assert.equal(await w.evalJS('document.querySelector("#lab-model table").innerHTML'),table);
    await maybeCapture('14-4-proportion-invariant');
    const prismPages=[
      ['5.1-polygons-and-areas/','.work > svg polygon'],
      ['5.2-prisms/','#main-view polygon'],
      ['5.3-volume-of-prisms/','#stack polygon'],
      ['5.4-surface-area/','#main-view polygon']
    ];
    for(const [width,height] of [[390,844],[768,1024],[1024,768],[1440,970]]){
      for(const [path, selector] of prismPages){
        await open(section+path,'!!document.querySelector('+JSON.stringify(selector)+')',width,height);
        await noOverflow();
        assert.ok(await w.evalJS('document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect().width>0'));
      }
    }
    assert.deepEqual(w.errors,[]);
    console.log('Progressive reveal verified in all four Chapter 5 sections and Chapters 9, 10, 12, 13 and 14. All Chapter 5 pages render without horizontal overflow at 390, 768, 1024 and 1440 CSS pixels.');
  } finally {
    await w.close();
  }
}

main().catch(error=>{console.error(error);process.exitCode=1;});
