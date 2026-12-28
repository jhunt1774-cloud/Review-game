'use strict';
// One DevTools port per disposable profile. A cold Windows runner can take
// longer than ten seconds to create the initial page. Wait only at launch,
// never extend the gameplay checks or attach to a user's browser.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process');
const {setTimeout:delay}=require('node:timers/promises');

module.exports=function launch(profile,extra=[]){
 const chrome=spawn(process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',[
  '--headless=new','--no-first-run','--no-default-browser-check','--disable-background-networking',
  '--disk-cache-size=1048576','--media-cache-size=1048576','--disable-gpu-shader-disk-cache',
  '--remote-debugging-port=0','--user-data-dir='+profile,...extra,'about:blank'
 ],{windowsHide:true,stdio:['ignore','ignore','pipe']});
 let spawnError,tail='';
 chrome.on('error',e=>{spawnError=e});
 chrome.stderr?.on('data',chunk=>{tail=(tail+chunk.toString()).slice(-1200)});
 async function connect(){
  const end=Date.now()+50000;
  let last='No DevTools port yet';
  while(Date.now()<end){
   if(spawnError)throw spawnError;
   if(chrome.exitCode!==null||chrome.signalCode!==null){
    last='Chrome exited before the test ('+(chrome.exitCode??chrome.signalCode)+')';break
   }
   try{
    const raw=fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8');
    const port=Number(raw.split('\n')[0]);
    if(!Number.isInteger(port)||port<1||port>65535)throw Error('Waiting for a debugging port');
    const host='127.0.0.1:'+port;
    const response=await fetch('http://'+host+'/json/list',{signal:AbortSignal.timeout(2000),redirect:'error'});
    const tabs=await response.json();
    const tab=tabs.find(t=>t.type==='page'&&t.webSocketDebuggerUrl?.startsWith('ws://'+host+'/devtools/page/'));
    if(!tab)throw Error('No page target yet');
    const socket=new WebSocket(tab.webSocketDebuggerUrl);
    await new Promise((resolve,reject)=>{
     const timer=setTimeout(()=>{socket.close();reject(Error('DevTools socket timeout'))},4000);
     socket.onopen=()=>{clearTimeout(timer);resolve()};
     socket.onerror=()=>{clearTimeout(timer);reject(Error('DevTools socket closed'))}
    });
    return socket
   }catch(e){last=e.code==='ENOENT'?'No DevTools port yet':e.message}
   await delay(150)
  }
  throw Error('Chrome launch failed. '+last+'\n'+tail.replace(/ws:\/\/\S+/g,'[local socket]'))
 }
 return {chrome,connect}
};
