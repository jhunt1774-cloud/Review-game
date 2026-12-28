const fs=require('fs');
require('./local-harness.cjs')(async({evaluate:e,send,wait,errors,missing})=>{
 await send("Emulation.setDeviceMetricsOverride",{width:1280,height:660,deviceScaleFactor:1,mobile:false});
 for(const name of ['title','hero','map','battle']){
 if(name==='hero')await e("document.querySelector('#forest-quest-start').click()");
 if(name==='map'){await e("document.querySelector('#begin-chapter').click()");await wait("RoamingWorld.actors.length>0")}
 if(name==='battle'){await require('./roadmap-explore.cjs').classic(e,send,wait,'m0');await wait("!document.querySelector('#battle').hidden",25000)}
 await new Promise(r=>setTimeout(r,650));
 console.log(name,await e("JSON.stringify([document.body.scrollHeight,performance.getEntriesByType('resource').length,performance.getEntriesByType('resource').reduce((s,r)=>s+r.encodedBodySize,0)])"),errors,missing);
 fs.writeFileSync('../'+name+'.jpg',Buffer.from((await send("Page.captureScreenshot",{format:'jpeg',quality:82})).data,'base64'));
 }
});
