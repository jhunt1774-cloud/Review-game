const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,body,shot,download,upload})=>{
 const p=await page();
 await p.goto(origin+'/index.html');
 await p.click('#heart-journey');
 await p.waitForSelector('#trail-walk');await p.waitForTimeout(700);
 console.log('loaded',await p.evaluate(()=>[GameProgress.activeSlot(),!!window.ForestAdventure,typeof TrailStudy,GameProgress.exportData().data.phase]));
 const settings=()=>p.click('#audio-settings summary');
 await settings();await p.getByText('Progress backup & restore',{exact:true}).click();
 const file=await download(p,'#download-progress',true);assert.equal(file.slot,main);
 await upload(p,'#progress-file',file);
 await p.waitForFunction(()=>document.getElementById('progress-file-message').textContent==='Progress restored.');
 assert.equal(await p.evaluate(()=>GameProgress.exportData().data.gold),file.data.gold);
 console.log('Restored unchanged download');
 const safe=await p.evaluate(k=>localStorage.getItem(k),main);
 const corrupt=structuredClone(file);corrupt.data.hp=[-7];
 for(const bad of [corrupt,{...file,slot:'web-wizardry-forest-v1'},{...file,version:4},{...file,data:{}}]){
  assert(await p.evaluate(b=>{try{GameProgress.restoreData(b);return false}catch(e){return true}},bad));
  assert.equal(await p.evaluate(k=>localStorage.getItem(k),main),safe)
 }
 const valley=structuredClone(file);
 Object.assign(valley.data.campaign,{completed:['m0','m1','m2','m3','valley-timber-yard','valley-mill-sluice','wildwood-tailrace-cache'],location:'entry'});
 valley.data.campaign.forestQuest.road={area:'interior',region:'valley',completed:true,charm:true,fragment:true,done:[],seen:[]};
 delete valley.data.campaign.explorePosition;
 const late=structuredClone(file),c=late.data.campaign;
 c.heartJourney={quest:structuredClone(valley.data.campaign.forestQuest),completed:valley.data.campaign.completed};
 c.heartJourney.quest.road.region='frostpeak';
 delete c.forestQuest;delete late.data.adventure;delete c.explorePosition;
 Object.assign(c,{viewChapter:1,location:'entry',battleNode:'m4',completed:['m0','m1','m2','m3']});
 late.data.encounter=4;late.data.gold=101;
 for(const stage of [valley,late,file]){
  const mode=stage.data.campaign.heartJourney?'campaign':stage.data.campaign.forestQuest.road?.region==='valley'?'valley':'gorge';
  const next=p.waitForEvent('load',{timeout:15000});
  await p.evaluate(data=>GameProgress.restoreData(data),stage);
  await next;await p.waitForFunction(()=>document.getElementById('game').dataset.scene==='world');
  const info=await p.evaluate(()=>{const s=GameProgress.exportData().data;return [ProgressCare.route(s),s.gold,s.campaign.completed]});
  console.log(mode,info);
  assert.deepEqual(info,[mode,stage.data.gold,stage.data.campaign.completed]);
 }
 // Damaged local data must never start a fresh game automatically.
 await p.evaluate(([k,b])=>{localStorage.setItem(k,'{broken');localStorage.setItem(k+'-backup',JSON.stringify(b))},[main,valley.data]);
 await p.reload();await p.waitForSelector('#trail-walk');
 assert.equal(await p.evaluate(()=>ProgressCare.route(GameProgress.exportData().data)),'valley');
 assert.equal(await p.evaluate(()=>!!window.RavenValley),true);
 await p.evaluate(k=>{localStorage.setItem(k,'{broken');localStorage.setItem(k+'-backup','{older')},main);
 await p.reload();await p.waitForSelector('#progress-recovery[open]');await shot(p,'restore-choice');
 await upload(p,'#progress-recovery input',corrupt);
 await p.waitForFunction(()=>document.querySelector('#progress-recovery [role=alert]')?.textContent);
 assert.deepEqual(await p.evaluate(k=>[localStorage.getItem(k),localStorage.getItem(k+'-backup')],main),['{broken','{older']);
 await upload(p,'#progress-recovery input',late);
 await p.waitForSelector('#trail-walk',{timeout:18000});
 assert.equal(await p.evaluate(()=>GameProgress.exportData().data.gold),101);
 assert.equal(await p.evaluate(()=>!!window.HeartCampaign),true);
 console.log('Damaged local save recovered from the previous checkpoint or a chosen file');
 await p.close();
 const q=await page(1366);
 await q.addInitScript(k=>{const set=Storage.prototype.setItem;Storage.prototype.setItem=function(key,value){
  if(key===k)throw new DOMException('quota test','QuotaExceededError');return set.call(this,key,value)
 }},main);
 await q.goto(origin+'/classroom/quest-preview.html');await q.waitForSelector('#trail-walk');
 assert(await q.isVisible('#save-warning'));
 await shot(q,'save-failed');
 const rescue=await download(q,'#save-warning button',true);assert.equal(rescue.slot,main);assert.equal(rescue.data.phase,'world');
 assert.equal(await q.evaluate(k=>localStorage.getItem(k),main),null);
 const r=await page(1366);await r.goto(origin+'/classroom/quest-preview.html');await r.waitForSelector('#trail-walk');
 await r.evaluate(data=>GameProgress.restoreData(data),rescue);
 assert.equal(await r.evaluate(()=>GameProgress.exportData().data.level),rescue.data.level);
 console.log('Recovered quota failure on fresh profile');
});