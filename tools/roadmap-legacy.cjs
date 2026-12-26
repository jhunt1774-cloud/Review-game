const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,fs,path,shot})=>{
 const directory=process.argv[2];if(!directory)throw Error('Pass a directory of offline game test fixtures');
 const valid=[],invalid=[],stages=new Map(),unique=new Set();
 const p=await page(1280);
 await p.goto(origin+'/classroom/quest-preview.html');await p.waitForSelector('#trail-walk');
 for(const file of fs.readdirSync(directory).filter(name=>name.endsWith('.json'))){
  let fixture;try{fixture=JSON.parse(fs.readFileSync(path.join(directory,file),'utf8'))}catch{continue}
  for(const profile of fixture.origins||[]){
   const row=profile.localStorage?.find(r=>r.name===main);
   if(!row||unique.has(row.value))continue;
   const data=JSON.parse(row.value);
   if(data.lesson||data.campaign?.playtest||!data.campaign)continue;
   unique.add(row.value);
   const mode=data.campaign.heartJourney?'chapter'+data.campaign.viewChapter:data.campaign.forestQuest?.road?.region||'forest';
   const ok=await p.evaluate(s=>!!GameProgress.validate(s),data);
   if(ok){valid.push(file);if(!stages.has(mode)&&data.phase==='world')stages.set(mode,{file,data})}
   else invalid.push([file,mode,data.phase,data.encounter])
  }
 }
 console.log('legacy unique',valid.length,invalid.length,'invalid',invalid.slice(0,8),'stages',Array.from(stages.keys()));
 for(const [name,{file,data}] of stages){
  const page2=await page(1366);
  await page2.goto(origin+'/classroom/quest-preview.html');await page2.waitForSelector('#trail-walk');
  await page2.evaluate(({main,data})=>GameProgress.restoreData({format:'asterfall-progress',version:1,slot:main,data}),{main,data});
  await page2.waitForTimeout(1150);
  await page2.waitForFunction(()=>window.GameProgress&&document.getElementById('game').dataset.scene==='world');
  const restored=await page2.evaluate(()=>GameProgress.exportData().data);
  assert.equal(restored.gold,data.gold,file);assert.equal(restored.qIndex,data.qIndex,file);
  assert.deepEqual(restored.campaign.completed,data.campaign.completed,file);
  await shot(page2,'legacy-'+name);
  await page2.reload();await page2.waitForFunction(()=>window.GameProgress&&document.getElementById('game').dataset.scene==='world');
  assert.equal(await page2.evaluate(()=>GameProgress.exportData().data.qIndex),data.qIndex);
  console.log('restored and reloaded',file,name);await page2.close();
 }
 assert(valid.length>0);assert.deepEqual(invalid,[])
});