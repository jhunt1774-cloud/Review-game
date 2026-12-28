'use strict';
// Repeatable Chrome test, with real input and fresh profiles. No game state is patched.
const run=require('./roadmap-browser.cjs');
const explore=require('./roadmap-explore.cjs');
run(async({page,origin,assert,fs,path})=>{
 const results=[],cpu=Number(process.env.FOREST_CPU||4),runs=Number(process.env.FOREST_RUNS||3);
 assert(Number.isInteger(runs)&&runs>0&&runs<=10&&cpu>=1&&cpu<=12);
 const folder=process.env.GAME_EVIDENCE;
 for(let n=1;n<=runs;n++)for(const w of [1280,1366]){
  const p=await page(w);p.setDefaultTimeout(60000);p.setDefaultNavigationTimeout(80000);
  const dev=await p.context().newCDPSession(p);
  await dev.send('Emulation.setCPUThrottlingRate',{rate:cpu});
  await dev.send('Performance.enable');
  await p.addInitScript(()=>{
   const m=window.__fpTiming={slow:[],inputs:[],frames:[],start:0};
   if(PerformanceObserver.supportedEntryTypes.includes('longtask'))new PerformanceObserver(list=>{
    for(const x of list.getEntries())m.slow.push({at:x.startTime,len:x.duration});
   }).observe({type:'longtask',buffered:true});
   for(const type of ['keydown','pointerdown'])document.addEventListener(type,e=>{
    const at=e.timeStamp;
    requestAnimationFrame(()=>requestAnimationFrame(()=>m.inputs.push(Math.round(performance.now()-at))));
   },true);
   let prev;
   const watch=t=>{if(prev&&t>prev)m.frames.push([t,t-prev]);prev=t;requestAnimationFrame(watch)};
   requestAnimationFrame(watch);
  });
  const metrics=async()=>Object.fromEntries((await dev.send('Performance.getMetrics')).metrics.map(x=>[x.name,x.value]));
  const begin=async()=>{await p.evaluate(()=>window.__fpTiming.start=performance.now());return metrics()};
  const sample=async(start)=>{
   const info=await p.evaluate(()=>{
    const m=window.__fpTiming,elapsed=performance.now()-m.start;
    const spans=m.frames.filter(x=>x[0]-x[1]>=m.start).map(x=>x[1]).sort((a,b)=>a-b);
    const long=m.slow.filter(x=>x.at>=m.start);
    const loaded=performance.getEntriesByType('resource');
    return {elapsed:Math.round(elapsed),fps:Math.round(1000*spans.length/(spans.reduce((a,b)=>a+b,0)||1)),p95:Math.round(spans[Math.floor(spans.length*.95)]||0),
     long:long.length,blocking:Math.round(long.reduce((sum,x)=>sum+Math.max(0,x.len-50),0)),
     KiB:Math.round(loaded.reduce((sum,x)=>sum+x.encodedBodySize,0)/1024),count:loaded.length,
     canvasMiB:Math.round([...document.querySelectorAll('canvas')].reduce((sum,c)=>sum+c.width*c.height*4,0)/1048576)};
   });
   const end=await metrics();
   const js=await dev.send('Runtime.getHeapUsage');
   return {...info,taskMs:Math.round((end.TaskDuration-start.TaskDuration)*1000),layout:end.LayoutCount-start.LayoutCount,heapMiB:Math.round(js.usedSize/1048576),backingMiB:Math.round((js.backingStorageSize||0)/1048576)};
  };
  const trace=!!process.env.FOREST_PROFILE&&n===1&&w===1280;
  const startProfile=async()=>{if(trace){await dev.send('Profiler.enable');await dev.send('Profiler.start')}};
  const endProfile=async stage=>{if(trace){
   const {profile}=await dev.send('Profiler.stop');
   const top=profile.nodes.filter(x=>x.hitCount).sort((a,b)=>b.hitCount-a.hitCount).slice(0,70).map(x=>[x.hitCount,x.callFrame.functionName,x.callFrame.url.split('/').pop(),x.callFrame.lineNumber+1]);
   if(folder)fs.writeFileSync(path.join(folder,stage+'-profile.json'),JSON.stringify(top,null,1));
  }};
  await p.goto(origin+'/index.html');await p.click('#heart-journey');
  await p.waitForSelector('#trail-walk:visible');await p.waitForFunction(()=>window.OpenPaintedMaps?.ready()&&document.getElementById('forest-map').getBoundingClientRect().width>10);
  const ready=await p.evaluate(()=>Math.round(performance.now()));
  await p.waitForTimeout(1300);
  const hits=await p.evaluate(()=>performance.getEntriesByType('resource').map(r=>[r.name.split('/').slice(3).join('/'),Math.round(r.encodedBodySize/1024)]).sort((a,b)=>b[1]-a[1]));
  if(folder&&n===1)fs.writeFileSync(path.join(folder,'opening-'+w+'.json'),JSON.stringify(hits));
  await startProfile();let base=await begin();await p.waitForTimeout(2500);
  const idle=await sample(base);await endProfile('world');
  await p.click('#trail-walk');await p.waitForSelector('#trail-tip');await p.keyboard.press('Escape');await p.waitForTimeout(240);
  await explore(p,'m0');await p.waitForSelector('#answers button:enabled');await p.waitForFunction(()=>BattleArt.ready());
  await p.waitForTimeout(700);await startProfile();base=await begin();await p.waitForTimeout(2500);
  const battle=await sample(base);await endProfile('battle');
  await p.click('#combat-arts button[data-art="0"]');await p.waitForTimeout(260);
  const inputs=await p.evaluate(()=>window.__fpTiming.inputs);
  const info={run:n,width:w,cpu,ready,idle,battle,inputs};
  results.push(info);console.log(JSON.stringify(info));
  if(folder)fs.writeFileSync(path.join(folder,'perf.json'),JSON.stringify(results,null,2));
  assert(inputs.length>=3);assert(idle.fps>0&&battle.fps>0);await p.close()
 }
});
