const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,body,shot,download,upload,fs,path})=>{
 const w=Number(process.argv[2]||1280),p=await page(w,{reducedMotion:'reduce'}),dir=process.env.GAME_EVIDENCE;
 const snapshot=()=>p.evaluate(()=>GameProgress.exportData());
 const remember=async(tag='checkpoint')=>{
  const f=await snapshot();
  if(dir){fs.mkdirSync(dir,{recursive:true});fs.writeFileSync(path.join(dir,'personal-'+tag+'-'+w+'.json'),JSON.stringify(f))}
  return f.data
 };
 await p.goto(origin+'/index.html');await p.click('#heart-journey');await p.waitForSelector('#trail-walk');
 if(process.argv.includes('--resume')||process.argv.includes('--from-road')){
  const save=JSON.parse(fs.readFileSync(path.join(dir, (process.argv.includes('--from-road')?'personal-road-':'personal-checkpoint-')+w+'.json'),'utf8'));
  await p.evaluate(f=>GameProgress.restoreData(f),save);await p.waitForTimeout(1300)
 }
 await p.evaluate(()=>{
  const d=document.querySelector('#audio-settings');
  for(const [id,value] of [['review-mode',true],['defense-mode','assisted']]){
    const el=d.querySelector('#'+id);if(el.tagName==='SELECT')el.value=value;else el.checked=value;
    el.dispatchEvent(new Event('change',{bubbles:true}))
  }
 });
 const state=async()=>p.waitForFunction(()=>[
  '#riverlight[open]','#lesson-summary[open]','#studio-trails[open] section:not([hidden]) button:enabled',
  'body:not(:has(#studio-trails[open])) #trail-cross:not([hidden])',
  '#advance:enabled','#answers button:enabled','#hero-command-menu','#begin-encounter:enabled',
  '#trail-walk:not([data-moving=true]):enabled'
 ].find(s=>document.querySelector(s)?.getClientRects().length),null,{timeout:42000}).then(h=>h.jsonValue());
 let victory=false,road=false,walks=0,lastNode='',seenRoad=[];
 for(let i=0;i<110;i++){
  await p.waitForTimeout(400);
  const sel=await state(),s=await remember(),c=s.campaign,r=c.forestQuest?.road;
  if(sel==='#riverlight[open]'){
   // An optional discovery can be under an intermediate pointer step.
   // Leave normally, then find the main route from the new position.
   await p.keyboard.press('Escape');await p.waitForSelector('#riverlight',{state:'hidden'});continue
  }
  if(/trail-cross|trail-walk/.test(sel)&&s.phase!=='world')continue;
  if(sel.includes('trail-cross')){
   await p.waitForTimeout(420);if(!await p.isVisible(sel))continue;
   console.log('Cross',await p.innerText(sel),r?.area);
   await p.click(sel);await p.waitForTimeout(1100);continue
  }
  if(sel.includes('studio-trails')){
   const quiz=p.locator('#studio-trails[open] section:not([hidden])');
   const index=await quiz.evaluate(el=>QUESTIONS.find(q=>el.innerText.includes(q.text))?.correct);
   assert(Number.isInteger(index),'Unrecognized quiz: '+await quiz.innerText());
   console.log('Discovery',r.area,1+r.done.length);
   if(!seenRoad.includes(r.area)){seenRoad.push(r.area);await shot(p,'discovery-'+r.area)}
   await quiz.locator('button').nth(index).press('Enter');await p.waitForTimeout(630);continue
  }
  if(sel.includes('trail-walk')){
   if(++walks>45)throw Error('Walking stalled');
   await p.waitForTimeout(400);if(!await p.isVisible(sel))continue;
   console.log('Walk',await p.innerText('#trail-heading'),c.location,r?.area,r?.done?.length);
   if(r?.completed&&!road){road=true;await shot(p,'road-done');await remember('road')}
   await require('./roadmap-explore.cjs')(p);await p.waitForTimeout(540);continue
  }
  if(sel.includes('advance')){
   console.log('Result',s.phase,c.battleNode,s.qIndex,s.xp,'XP',s.hp);
   await shot(p,'personal-win-'+c.battleNode);
   assert.equal(s.phase,c.battleNode==='m3'?'complete':'victory','Lost even with correct answers and assisted defense');
   await remember(c.battleNode);
   if(c.battleNode==='m3'){
    assert(r.completed&&r.charm);assert.equal(new Set(r.done).size,10);
    assert(['m0','m1','m2','m3'].every(n=>c.completed.includes(n)));victory=true;break
   }
   await p.click(sel);await p.waitForTimeout(930);continue
  }
  if(sel.includes('begin-encounter')){await p.click(sel);continue}
  if(sel.includes('hero-command-menu')){await p.locator(sel).getByRole('button',{name:'Attack',exact:true}).click();continue}
  assert(sel.includes('answers'));
  const a=await p.evaluate(()=>{const s=ForestFastPlay.state;return [s.practice.question.correct,s.enemyHp,s.qIndex,s.campaign.battleNode,document.querySelector('#ha-intent b')?.textContent]});
  if(a[3]!==lastNode){
   lastNode=a[3];await p.waitForTimeout(380);await shot(p,'personal-fight-'+lastNode)
  }
  await p.locator('#answers button').nth(a[0]).click();
  await p.waitForSelector('#next-question',{timeout:18000});
  const after=(await snapshot()).data;
  console.log(a[3],a[2],a[1],'=>',after.enemyHp,a[4],after.pendingEnemy?.name);
  if(after.pendingEnemy?.name&&!/Staggered|Interrupted/i.test(after.pendingEnemy.name)&&a[4])assert.equal(after.pendingEnemy.name,a[4]);
  await p.click('#next-question');
 }
 assert(victory,'Could not complete the Heart');
 console.log('Final actions',await p.locator('button:visible').allTextContents());
 await p.click('#advance');await p.waitForTimeout(1500);await shot(p,'heart-cleared');
 assert(!(await snapshot()).data.campaign.forestQuest.road.fragment,'Chest was automatically collected');
 await p.click('#trail-cross');
 await p.waitForFunction(()=>GameProgress.exportData().data.campaign.forestQuest.road.fragment);
 const end=await remember('after');console.log('Reached',end.phase,end.campaign.location,end.campaign.forestQuest.road.fragment);
 await p.reload();await p.waitForTimeout(2300);await shot(p,'heart-resume');
 const resumed=await snapshot();assert.equal(resumed.data.xp,end.xp);assert(resumed.data.campaign.completed.includes('m3'));assert(resumed.data.campaign.forestQuest.road.charm);
 assert(resumed.data.campaign.forestQuest.road.fragment);
 await p.waitForSelector('#trail-walk');
 assert.equal(await p.innerText('#trail-heading'),'Reach Wildwood Valley');
 assert.equal(await p.getAttribute('#trail-walk','title'),'Ask for a clue');
 await require('./roadmap-explore.cjs')(p,'wildwood-trail');
 await p.locator('#trail-heading').filter({hasText:/timber for the sluice/i}).waitFor({state:'visible',timeout:30000});
 const next=await remember('wildwood');
 assert.equal(next.campaign.forestQuest.road.region,'valley');
 assert.match(await p.innerText('#trail-heading'),/timber for the sluice/i);
 await shot(p,'wildwood');
 await p.click('#audio-settings summary');await p.getByText('Progress backup & restore',{exact:true}).click();
 const file=await download(p,'#download-progress',true);assert.equal(file.slot,main);
 const q=await page(w===1366?1280:1366);
 await q.goto(origin+'/index.html');await q.click('#heart-journey');await q.waitForSelector('#trail-walk');
 await q.click('#audio-settings summary');await q.getByText('Progress backup & restore',{exact:true}).click();
 const ready=q.waitForEvent('load');await upload(q,'#progress-file',file);await ready;
 await q.waitForSelector('#trail-walk');await q.waitForTimeout(1000);
 const back=await q.evaluate(()=>GameProgress.exportData());
 assert.equal(back.slot,main);assert.equal(back.data.campaign.forestQuest.road.region,'valley');
 for(const key of ['qIndex','level','xp','gold','hp','correct','wrong','treasure'])assert.deepEqual(back.data[key],next[key],key);
 for(const key of ['completed','runes','equipmentLoot','hearthLife'])assert.deepEqual(back.data.campaign[key],next.campaign[key],key);
 assert.match(await q.innerText('#trail-heading'),/timber for the sluice/i);
 await shot(q,'wildwood-return');
 console.log('Wildwood transferred across browsers, next stop',await q.innerText('#trail-heading'));
});