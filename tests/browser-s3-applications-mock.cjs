const checkChapterPapers=require('./check-chapter-papers.cjs');
const {chromium,webkit}=require('playwright');
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263';
(async()=>{for(const [engine,w,h] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});try{
  const p=await b.newPage({viewport:{width:w,height:h}});await checkChapterPapers(p,origin+'/labs/s3/chapter-08/');
  console.log(w+' × '+h+' past paper MC, written response and bilingual draft passed');
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
