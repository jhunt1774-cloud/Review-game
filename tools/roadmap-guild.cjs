'use strict';
// Covers both optional trips in the full quest. Starts from an older-style
// save with the bridge and Reefwarden cleared, but neither recruit earned.
require('./roadmap-browser.cjs')(async ({page,origin,assert,main,shot})=>{
 for(const width of [1280,1366]){
  const p=await page(width,{reducedMotion:width===1366?'reduce':'no-preference'});
  const art=new Set();
  p.on('request',r=>{if(r.url().includes('/assets/guild/'))art.add(r.url().split('/').pop())});
  const read=()=>p.evaluate(()=>GameProgress.exportData().data);
  const board=p.locator('#guild-roads[open]');
  const action=id=>board.locator('[data-action="'+id+'"]');
  const landmark=id=>board.locator('[data-stop="'+id+'"]');
  const click=async id=>action(id).click();
  const waitFor=async id=>action(id).waitFor({state:'visible',timeout:16000});
  const visit=async (place,id)=>{await landmark(place).click();await waitFor(id)};
  const room=async id=>{
   const root='#guild-roads[open][data-view="'+id+'"]';
   await p.waitForSelector(root+(['yard','tidebell'].includes(id)?' .gr-board.ready':''));
   // All targets remain inside the play area at both student resolutions.
   assert(await board.evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.getBoundingClientRect().bottom<=innerHeight+1),id)
  };
  const more=async label=>{
   await p.locator('#study-trail').getByRole('button',{name:/^More\b/}).click();
   await p.locator('#study-tools').getByText(label,{exact:true}).click()
  };
  await p.goto(origin+'/index.html');await p.click('#heart-journey');
  await p.waitForSelector('#trail-walk');
  const old=await p.evaluate(()=>GameProgress.exportData());
  assert.equal(old.slot,main);
  const s=old.data,c=s.campaign;
  assert.equal(c.guild,undefined);
  assert.deepEqual([...art],[],'An opening walk should not load the optional paintings');
  Object.assign(s,{phase:'world',xp:255,gold:120,encounter:2,enemyHp:0,hp:[100,70,55,63]});
  Object.assign(c,{completed:['m0','m1','m2','tideglass-discovery-cave'],location:'m2',battleNode:'m2'});
  delete c.explorePosition;
  await p.evaluate(f=>GameProgress.restoreData(f),old);
  await p.waitForFunction(()=>window.HearthvaleActions?.current()?.campaign.completed.includes('m2'));
  await p.waitForSelector('#trail-walk');await p.waitForTimeout(450);
  const before=await read();
  await more('Guildhall');await room('hall');
  await click('party');await click('role-1');
  assert(await action('swap-nessa').isDisabled());
  await click('role-2');assert(await action('swap-tavi').isDisabled());
  await click('letters');
  for(const id of ['visit-yard','visit-tidebell','mail'])assert(!await action(id).isVisible());
  await click('explore-yard');await board.waitFor({state:'detached'});
  await require('./roadmap-explore.cjs')(p,'lost-post');await room('mail');
  for(const id of ['axe','hammer','bow','staff'])await waitFor('help-'+id);
  await click(width===1280?'help-axe':'help-bow');await click('deliver');
  await board.waitFor({state:'detached'});
  const earned=await p.evaluate(()=>GameProgress.exportData());
  assert(earned.data.campaign.guild.letter&&!earned.data.campaign.guild.trip);
  // This test starts in the gorge, using already visited branches only
  // for the return-trip and party coverage below.
  Object.assign(earned.data.campaign.guild,{yardSeen:true,tidebellSeen:true});
  await p.evaluate(f=>GameProgress.restoreData(f),earned);
  await p.waitForFunction(()=>window.HearthvaleActions?.current()?.campaign.guild?.yardSeen);
  await p.waitForSelector('#trail-walk');await p.waitForTimeout(350);
  await more('Guildhall');await click('visit-yard');await room('yard');
  const goal=()=>board.locator('.gr-purpose strong').innerText();
  const independently=async()=>{
   assert.equal(await board.locator('.gr-mark.goal, [data-action="walk"]').count(),0);
   assert(await board.locator('.gr-purpose strong').isVisible());
   assert(await board.locator('.gr-pages').evaluate(x=>x.scrollWidth<=x.clientWidth+1))
  };
  await independently();
  assert.match(await goal(),/deliver.*Nessa/i);
  assert(!/beside the waterwheel|far side of the wharf/i.test(await board.innerText()));
  await shot(p,'guild-yard');
  const start=(await read()).campaign.guild;
  await click('hint');assert(await board.locator('#gr-help').isVisible());
  assert.deepEqual((await read()).campaign.guild,start);
  await shot(p,'guild-yard-clue');await p.keyboard.press('Escape');
  assert(await action('hint').isVisible());assert(!await board.locator('#gr-help').isVisible());
  assert.equal(await action('hint').getAttribute('aria-expanded'),'false');
  assert.deepEqual((await read()).campaign.guild,start);
  await visit('crane','notes');assert.match(await goal(),/deliver/i);
  assert(!await action('load').isVisible());
  await click('notes');await independently();
  await visit('workshop','read');
  await p.keyboard.press('ArrowDown');
  await p.waitForFunction(()=>document.querySelector('#guild-roads .gr-message')?.innerText.includes('E'));
  await p.keyboard.press('e');await click('read');
  assert.match(await goal(),/oak/);await independently();
  await visit('beams','oak');await click('knot');await click('again');await click('oak');
  await landmark('bench').click();await p.waitForTimeout(300);await p.keyboard.press('Escape');
  assert(await board.isVisible(),'Escape cancels walking first');
  await visit('bench','cut');await click('cut');
  const halfway=(await read()).campaign.guild;
  assert(halfway.cut&&!halfway.shipped);
  await p.reload();await room('yard');
  assert.deepEqual((await read()).campaign.guild.trip,halfway.trip);
  await visit('crane','load');await click('load');await visit('wharf','ship');await click('ship');
  await click('invite');assert.equal((await read()).campaign.activeRoster[1],'nessa');
  await visit('wheel','wheel');await click('wheel');await click('back');await room('hall');
  await click('visit-tidebell');await room('tidebell');await shot(p,'guild-cave');
  await independently();assert.match(await goal(),/needs help/);
  assert(!/lantern|eastern shore/i.test(await board.locator('.gr-rail').innerText()));
  const shore=(await read()).campaign.guild;
  await click('hint');await shot(p,'guild-cave-clue');await click('hint');
  assert.deepEqual((await read()).campaign.guild,shore);
  const collect=async(id,a)=>{await visit(id,a);await click(a)};
  if(width===1366){
   await collect('wreck','chart');await collect('rope','rope');
   await visit('bell','notes');assert(!await action('short').isVisible());
   await collect('light','meet');
  }else{
   await collect('light','meet');
   assert.match(await goal(),/line.*chart/);await collect('rope','rope');
   await visit('bell','notes');assert(!await action('short').isVisible());
   await collect('wreck','chart');
   assert(await board.locator('.gr-chart').isVisible());
   await shot(p,'guild-chart');
  }
  await independently();
  await visit('bell','short');
  const record=board.locator('.gr-signal');
  const noAnswer=async()=>assert(!/two short|then one long|now the long|2[.] short/i.test(await board.innerText()));
  await noAnswer();assert.equal(await record.locator('.played').count(),0);
  assert(!await board.locator('.gr-chart').isVisible());await shot(p,'guild-bell');
  await click('short');await click('long');
  assert.equal(await record.locator('.played').count(),2);
  assert(!await board.locator('.gr-message').innerText());
  await click('short');await noAnswer();assert.match(await board.locator('.gr-message').innerText(),/No answer/);
  await board.locator('.gr-key summary').click();assert(await board.locator('.gr-chart').isVisible());
  await shot(p,'guild-call');
  assert(!(await read()).campaign.guild.bell);
  await click('short');await click('short');await click('long');
  const wait=width===1366;
  await click(wait?'later':'invite');
  if(wait){await visit('pool','tide');await click('tide')}
  else await visit('pool','pearl');
  await click('pearl');await click('back');await room('hall');
  await click('party');await click('role-1');await click('swap-brom');
  assert.equal((await read()).hp[1],before.hp[1]);
  await click('swap-nessa');await click('role-2');
  if(wait)await click('swap-tavi');
  await click('letters');await click('visit-yard');await room('yard');
  await visit('pier','light');await click('light');
  await click('back');await room('hall');await shot(p,'guild-mail');await click('back');
  await board.waitFor({state:'detached'});await p.waitForSelector('#trail-walk');
  await more('Village & pets');await p.click('#hv-gear');
  for(const [i,id] of [[1,'nessa'],[2,'tavi']]){
   await p.locator('.ar-tabs button').nth(i).click();
   const rack=p.locator('.ar-figure [data-equipped-member="'+id+'"]');
   await rack.waitFor();assert.equal(await rack.locator('[data-slot]').count(),3)
  }
  await shot(p,'guild-armory');await p.click('#hv-back');await p.click('#hv-exit');
  await p.reload();await p.waitForSelector('#trail-walk');await p.waitForTimeout(500);
  const result=await read();
  for(const key of ['xp','gold','qIndex','correct','wrong','treasure'])assert.deepEqual(result[key],before[key],key);
  for(const key of ['playerHero','equipmentLoot','completed'])assert.deepEqual(result.campaign[key],before.campaign[key],key);
  const story=result.campaign.guild;
  assert(story.shipped&&story.bell&&story.light&&!story.trip);
  assert.deepEqual(result.campaign.activeRoster,['thorin','nessa','tavi','seren']);
  assert.equal(result.campaign.companionHealth.brom,before.hp[1]);
  assert.equal(result.campaign.companionHealth.lira,before.hp[2]);
  // A final pagehide checkpoint for the outgoing trip must not replace an import.
  await more('Guildhall');await click('visit-yard');await room('yard');
  const loaded=p.waitForEvent('load');
  await p.evaluate(data=>GameProgress.restoreData(data),old);await loaded;
  await p.waitForSelector('#trail-walk');await p.waitForTimeout(480);
  assert.equal((await read()).campaign.guild,undefined);
  assert(!await board.isVisible());
  console.log(width,'both stories, canceled walk, keyboard, reload, bell retry, party, lamp, gear and import');
  await p.close()
 }
});

