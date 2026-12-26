const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,body,shot,download,upload})=>{
 const p=await page(1280,{reducedMotion:'reduce'}),records=[];
 for(const [id,slot] of [['start','web-wizardry-v1'],['forest-quest-start','web-wizardry-forest-v1']]){
  await p.goto(origin+'/index.html');await p.click('#forest-quest-card details summary');await p.click('#'+id);
  await p.waitForSelector('#begin-chapter');
  assert.equal(await p.evaluate(()=>GameProgress.exportData().slot),slot);
  await p.click('#begin-chapter');await p.waitForSelector('#game[data-scene=world]');await p.waitForTimeout(910);
  await shot(p,'alternate-'+id);
  const backup=await p.evaluate(()=>GameProgress.exportData());assert.equal(backup.data.phase,'world');
  records.push(backup);
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),main),null);
  await p.evaluate(f=>GameProgress.restoreData(f),backup);
  assert.equal(await p.evaluate(()=>GameProgress.exportData().slot),slot);
  console.log(slot,'began, entered the world and restored');
 }
 await p.goto(origin+'/index.html');await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
 let o=await p.evaluate(()=>GameProgress.exportData());assert.equal(o.slot,main);
 for(const f of records){
  const result=await p.evaluate(f=>{try{GameProgress.restoreData(f);return 'accepted'}catch(e){return e.message}},f);
  assert.notEqual(result,'accepted');
  assert.equal(await p.evaluate(()=>GameProgress.exportData().slot),main);
 }
 await p.goto(origin+'/index.html');await p.click('#forest-quest-card details summary');
 await p.click('#continue');await p.waitForSelector('#game[data-scene=world]');assert.equal(await p.evaluate(()=>GameProgress.exportData().slot),records[0].slot);
 console.log('Alternate game modes stay separate from the adventure')
});