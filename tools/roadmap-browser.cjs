'use strict';
const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require(process.env.PLAYWRIGHT_PACKAGE||'playwright');
const root=path.resolve(process.env.SITE_ROOT||path.join(__dirname,'..'));
const out=process.env.GAME_EVIDENCE;
const mime={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wav':'audio/wav','.svg':'image/svg+xml','.woff2':'font/woff2'};
const serve=http.createServer((req,res)=>{
 try{
  const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+name);
  if(!file.startsWith(root+path.sep)||name.includes('/.')||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){
    res.writeHead(404);return res.end()
  }
  res.setHeader('Content-Type',mime[path.extname(file)]||'application/octet-stream');
  fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
 }catch{res.writeHead(400);res.end()}
});
const main='web-wizardry-studio-quest-preview-v1';
const body=async p=>(await p.innerText('body')).slice(-800);
const shot=async(p,name)=>{if(out){fs.mkdirSync(out,{recursive:true});await p.screenshot({path:path.resolve(out,name+'-'+p.viewportSize().width+'.png'),timeout:12000})}};
const download=async(p,selector,key=false)=>{
 const waiting=p.waitForEvent('download');
 if(key)await p.press(selector,'Enter');else await p.click(selector);
 const d=await waiting;
 return JSON.parse(fs.readFileSync(await d.path(),'utf8'))
};
const upload=async(p,selector,data)=>p.setInputFiles(selector,{name:'test.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});
async function run(test){
 const errors=[];
 await new Promise(resolve=>serve.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+serve.address().port;
 let browser;
 try{
  browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||'chrome',headless:true});
  async function page(width=1280,opts={}){
   const p=await browser.newPage({viewport:{width,height:width===1366?768:660},acceptDownloads:true,...opts});
   p.setDefaultTimeout(12000);p.setDefaultNavigationTimeout(30000);
   p.on('pageerror',e=>{errors.push(e.stack);console.error('page error',e.message)});
   p.on('response',r=>{if(r.status()>=400&&!r.url().endsWith('/favicon.ico'))errors.push(r.status()+' '+r.url())});
   p.on('dialog',d=>d.dismiss());
   return p
  }
  await test({page,origin,assert,main,body,shot,download,upload,fs,path});
  assert.deepEqual(errors,[]);
  console.log('PASS',path.basename(process.argv[1]),root);
 }catch(e){
  console.error(e);
  if(browser)for(const c of browser.contexts())for(const p of c.pages())try{console.log(new URL(p.url()).pathname,await body(p));await shot(p,'failed')}catch{}
  process.exitCode=1
 }finally{if(browser)await browser.close();serve.closeAllConnections();serve.close()}
}
module.exports=run;