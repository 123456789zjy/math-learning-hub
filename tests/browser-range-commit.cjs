const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const paths=[
 ['s3/chapter-03/3.1-percentage-changes','stock','-2'],
 ['s3/chapter-03/3.2-growth-decay','n','2.5'],
 ['s3/chapter-03/3.3-simple-interest','months','-1'],
 ['s3/chapter-03/3.4-compound-interest','years','1.5'],
 ['s1/chapter-13/13.1-significant-figures'],['s2/chapter-13/13.2-areas-of-sectors'],
 ['s3/chapter-05/5.6-midpoint-intercept-theorems','m','-10']
];
(async()=>{
 for(const engine of [chromium,webkit]){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
   const p=await browser.newPage({viewport:{width:768,height:1024}});
   for(const [path,key,bad] of paths){
    const resp=await p.goto((process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263')+'/labs/'+path+'/');
    assert.equal(resp.status(),200,path);
    const input=p.locator('#lab-model .upper-range input[type="number"]'+(key?'[data-lab-control="'+key+'"]':'')).first();
    const old=await input.inputValue(),inputKey=await input.getAttribute('data-lab-control');
    const slider=p.locator('#lab-model .upper-range input[type="range"][data-lab-control="'+inputKey+'"]').first();
    const undo=p.locator('[data-lab-action="undo"]');const wasDisabled=await undo.isDisabled();
    for(const invalid of [bad||String(Number(await input.getAttribute('min'))-1),'']){
     await input.fill(invalid);await input.press('Tab');
     assert.equal(await input.inputValue(),old,path);
     assert.equal(await slider.inputValue(),old,path);
     assert.ok((await p.locator('[data-number-feedback]').innerText()).includes(old));
     assert.equal(await undo.isDisabled(),wasDisabled);
    }
    const min=await input.getAttribute('min'),max=await input.getAttribute('max');
    const valid=old===min?max:min;
    await input.fill(valid);await input.press('Tab');
    assert.equal(await input.inputValue(),await slider.inputValue());
    assert.equal(await p.locator('[data-number-feedback]').count(),0);
   }
   console.log(engine.name()+': seven previous/new lessons × out-of-domain, blank and legal edits');
  }finally{await browser.close();}
 }
})().catch(e=>{console.error(e);process.exitCode=1;});
