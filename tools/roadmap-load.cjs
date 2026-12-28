const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,shot,fs,path})=>{
 for(const w of [1280,1366]){
 const p=await page(w);
 const c=await p.context().newCDPSession(p);await c.send('Network.enable');
 const initiators={};
 c.on('Network.requestWillBeSent',e=>{
  const name=new URL(e.request.url).pathname.split('/').slice(2).join('/');
  initiators[name]=(e.initiator.stack?.callFrames||[]).slice(0,4).map(x=>x.functionName+'@'+x.url.split('/').pop().split('?')[0]+':'+(x.lineNumber+1))
 });
 await p.goto(origin+'/index.html');
 await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
 await p.waitForTimeout(2100);await shot(p,'opening');
  const sizePx=await p.evaluate(()=>{const c=document.getElementById('forest-terrain');return [c.width,c.height]});
  assert.deepEqual(sizePx,[1536,1024],'Use the opening painting at its native resolution');
 const entries=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>[new URL(r.name).pathname.split('/').slice(2).join('/'),Math.round(r.encodedBodySize/1024),r.initiatorType]).sort((a,b)=>b[1]-a[1]));
 const size=entries.reduce((n,r)=>n+r[1],0),scripts=entries.filter(r=>r[2]==='script').length;
 console.log('opening',w,size+' KiB',entries.length+' entries',scripts+' scripts');
 assert(size<13400&&scripts<25,'The opening scene loads too much art or code');
 assert(!entries.some(([file])=>/party-travel\/|battle-[a-f0-9]{16}\.js/.test(file)),'Duplicate travel or early battle download');
 if(w===1280)console.log(entries.filter(r=>r[1]>100).slice(0,40).map(([file,kb])=>file+' '+kb).join('\n'));
 if(process.env.GAME_EVIDENCE)fs.writeFileSync(path.join(process.env.GAME_EVIDENCE,'resources-'+w+'.json'),JSON.stringify(entries.map(r=>[...r,initiators[r[0]]]),null,1));
 await require('./roadmap-explore.cjs')(p,'m0');await p.waitForSelector('#answers button:enabled');await p.waitForTimeout(550);await shot(p,'battle-ready');
 assert(await p.evaluate(()=>BattleArt.ready()&&!!GameProgress.exportData().data.practice));
 console.log('battle',w,await p.evaluate(()=>[!!window.HeartStage,!!window.PartyMotion,!!window.HeartMotion,!!window.ActorClips,!!window.EquipmentMotion,typeof window.HeartStage?.active]));
 await p.close()
 }
})