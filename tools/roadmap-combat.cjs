const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,body,shot,download,upload,fs,path})=>{
 const reports=[];
 for(const w of [1280,1366]){
 const manual=w===1366,p=await page(w);
 const snapshot=()=>p.evaluate(()=>GameProgress.exportData());
 const input=async()=>p.waitForFunction(()=>['#answers button:enabled','#hero-command-menu','#advance'].some(id=>document.querySelector(id)?.getClientRects().length),null,{timeout:22000});
 const attack=async()=>{
  await input();if(await p.isVisible('#advance'))return false;
  if(await p.isVisible('#hero-command-menu')){
   await p.locator('#hero-command-menu').getByRole('button',{name:'Attack',exact:true}).click()
  }
  await p.waitForSelector('#answers button:enabled');return true
 };
 const setup=async()=>{
  await p.click('#audio-settings summary');await p.check('#review-mode');
  if(manual){await p.selectOption('#defense-mode','assisted');await p.check('#study-classic')}
  await p.click('#audio-settings summary')
 };
 const continueTurn=async()=>{
  await p.click('#next-question');
  if(!manual)await p.keyboard.down('Space');
  try{await input()}finally{if(!manual)await p.keyboard.up('Space')}
 };
 await p.goto(origin+'/classroom/quest-preview.html');await p.waitForSelector('#trail-walk');await p.waitForTimeout(500);
 const clickFoe=()=>require('./roadmap-explore.cjs')(p,'m0');
 await p.press('#trail-walk','Enter');await p.waitForSelector('#trail-tip');
 assert.equal(await p.evaluate(()=>MouseNavigation.path.length),0);
 await p.keyboard.press('Escape');await clickFoe();
 await p.waitForSelector('#trail-walk[data-moving=true]');
 await p.keyboard.press('Escape');await p.waitForSelector('#trail-walk[data-moving=false]');
 assert.equal(await p.evaluate(()=>MouseNavigation.path.length),0);
 await clickFoe();await p.waitForSelector('#trail-walk[data-moving=true]');
 const left=await p.locator('#walk-left').boundingBox();await p.mouse.move(left.x+10,left.y+10);
 await p.mouse.down();await p.waitForTimeout(100);await p.mouse.up();
 assert.equal(await p.evaluate(()=>MouseNavigation.path.length),0);
 await setup();
 await clickFoe();
 let saved,damage=[],names=[];
 for(let i=0;i<8;i++){
  if(!await attack())break;
  if(i===0){
   saved=await snapshot();assert.equal(saved.data.campaign.battleNode,'m0');
   // Start one answer short of the bonus to compare identical turns in both modes.
   await p.evaluate(()=>ForestFastPlay.state.campaign.studyChain=4);
  }
  const info=await p.evaluate(()=>{const s=ForestFastPlay.state;
   return [s.practice.question.correct,s.enemyHp,s.phase,s.qIndex,s.campaign.studyChain,document.querySelector('#ha-intent b')?.textContent]});
  await p.locator('#answers button').nth(info[0]).click();
  await p.waitForSelector('#next-question',{timeout:15000});
  const turn=await p.evaluate(()=>{const s=ForestFastPlay.state;return [s.enemyHp,s.campaign.studyChain,s.pendingEnemy?.name,document.getElementById('feedback').textContent.slice(0,95)]});
  if(turn[2]&&turn[2]!=='Staggered')assert.equal(turn[2],info[5],'Announced move changed before defense');
  console.log(w,info[3],turn);damage.push(info[1]-turn[0]);names.push(turn[2]);
  if(!i)assert(turn[3].includes('Five in a row'));
  await continueTurn()
 }
 await p.waitForSelector('#advance');await p.waitForTimeout(1100);await shot(p,'gate-won');
 const victory=await snapshot();assert.equal(victory.data.phase,'victory');assert.equal(victory.data.campaign.hearthLife.friend,'fox');
 assert.equal(victory.data.gold,25);assert.equal(victory.data.xp,60);
 reports.push({damage,names,streak:victory.data.campaign.studyChain});
 await p.click('#advance');await p.waitForSelector('#trail-walk');await p.waitForTimeout(800);
 await p.reload();await p.waitForSelector('#trail-walk');await p.waitForTimeout(850);
 await shot(p,'gate-resumed');
 assert.equal(await p.innerText('#trail-heading'),'Free Whispering Hollow');
 const back=await snapshot();assert(back.data.campaign.completed.includes('m0'));
 assert(!back.data.campaign.completed.includes('m1'));
 assert.equal(back.data.gold,victory.data.gold);
 assert.equal(back.data.xp,victory.data.xp);
 assert.equal(back.data.campaign.hearthLife.friend,'fox');
 console.log('victory and reload',w,await p.innerText('#trail-heading'));
 // Recreate a defeat with old stagger, a perfect and a different starting actor.
 const lost=structuredClone(saved);Object.assign(lost.data,{turn:9,phase:'defeat',hp:[0,0,0,0],actor:3});
 Object.assign(lost.data.campaign,{stagger:2,battlePerfects:1,heartFight:{...lost.data.campaign.heartFight,stagger:3,turn:8}});
 let pause=false;
 await p.route(/\/battle-[a-f0-9]{16}\.js$/,async route=>{
  pause=true;await new Promise(done=>setTimeout(done,950));await route.continue()
 });
 await p.evaluate(f=>GameProgress.restoreData(f),lost);
 await p.waitForSelector('#advance');await p.click('#advance');
 assert(!await p.isVisible('#advance'),'Retry left the defeat screen interactive');
 if(await p.evaluate(()=>!!window.BattleFiles)){
  await p.evaluate(()=>document.getElementById('advance').click());
  assert.equal((await snapshot()).data.phase,'battle','A second retry click skipped the battle');
 }
 assert(await attack());if(await p.evaluate(()=>!!window.BattleFiles))assert(pause);
 const retry=await p.evaluate(()=>{let s=ForestFastPlay.state,c=s.campaign;return [s.turn,s.actor,c.stagger,c.battlePerfects,c.heartFight?.stagger]});
 assert(await p.evaluate(()=>{const s=ForestFastPlay.state;return s.enemyHp===113&&ForestAdventure.health(s).heroes.every(h=>h.hp===h.max)}));
 assert.deepEqual(retry,[1,0,0,0,0]);console.log('retry',w,retry);
 await p.close()
 }
 console.log('comparison',reports);assert.deepEqual(reports[0],reports[1])
});