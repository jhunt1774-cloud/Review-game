'use strict';
// Local, disposable saves only. Check first impressions, quiet exploration,
// wrong turns, accessibility, locks and reward accounting on both screens.
const run=require('./roadmap-browser.cjs');
run(async({page,origin,assert,main,shot})=>{
 for(const w of [1280,1366]){
  const p=await page(w,{reducedMotion:w===1280?'reduce':'no-preference'});
  const wait=ms=>p.waitForTimeout(ms);
  const read=()=>p.evaluate(()=>GameProgress.exportData().data);
  const map=async()=>{await p.locator('#study-trail').getByText('Map',{exact:true}).click();await p.waitForSelector('#raven-atlas[open]')};
  const choose=id=>p.locator('#raven-atlas [data-place="'+id+'"]').click();
  const state=()=>p.evaluate(()=>{
   const s=HearthvaleActions.current(),c=s.campaign,r=c.forestQuest?.road;
   return [c.explorePosition,r?.x,r?.y,MouseNavigation.path.length,c.completed,s.qIndex,s.xp,s.gold,s.correct,s.wrong,r?.done]
  });
  const clue=async name=>{
   const before=await state();await shot(p,name);
   await p.press('#trail-walk','Enter');await p.waitForSelector('#trail-tip');
   assert.equal(await p.getAttribute('#trail-walk','aria-expanded'),'true');
   await wait(450);assert.deepEqual(await state(),before);
   await shot(p,name+'-clue');
   await p.keyboard.press('Escape');assert(!await p.isVisible('#trail-tip'));
   assert.equal(await p.getAttribute('#trail-walk','aria-expanded'),'false');
   assert(!await p.isVisible('#trail-compass'));
   assert(!await p.isVisible('#story-target-pin'));
   assert(!await p.isVisible('#story-direction'));
   assert(await p.locator('#trail-heading').evaluate(b=>b.scrollWidth<=b.clientWidth+1&&b.scrollHeight<=b.clientHeight+1))
  };
  await p.goto(origin+'/index.html');await p.click('#heart-journey');await p.waitForSelector('#trail-walk');await wait(980);
  const seed=await read();
  await clue('opening');await map();await choose('village');
  assert(await p.locator('#heart-travel').isDisabled());assert(await p.locator('.life-trial').isDisabled());
  assert.equal(await p.locator('#raven-atlas [data-next],#raven-atlas #raven-next').count(),0);
  await p.keyboard.press('Escape');
  const stage=async at=>{
   const save=await p.evaluate(({s,at})=>{
    const c=s.campaign;
    Object.assign(s,{phase:'world',encounter:2,xp:255,gold:120,enemyHp:0});
    Object.assign(c,{battleNode:'m2',location:'m2',viewChapter:0,completed:['m0','m1','m2']});
    const r=c.forestQuest.road={area:'village',seen:['village'],done:[],onRoad:true,briefed:true};
    delete c.explorePosition;
    if(at==='well'||at==='guard'||at==='stash'){
     [r.x,r.y]=at==='stash'?[32,92]:StudioTrails.village.points[at]
    }else{
     const areas=['village','mountain','dungeon','ruins','interior'];
     Object.assign(r,{area:'interior',seen:areas,done:areas.flatMap(k=>[k+':well',k+':guard']),completed:true,charm:true,onRoad:false});
     c.completed.push('m3');s.encounter=3;c.battleNode='m3';c.location='m0';
     if(at==='late'||at==='pass'){
      Object.assign(r,{fragment:true,region:'frostpeak',valleyDone:['valley-timber-yard','valley-mill-sluice','valley-quarry-glass','valley-ridge-beacon']});
      c.heartJourney={quest:c.forestQuest,completed:c.completed};delete c.forestQuest;delete s.adventure;
      Object.assign(c,{location:'m18',viewChapter:4,battleNode:'m18',roadTrips:6,mineRescue:'safe',
       rewardVisitedRegions:[0,1,2,3,4],explorePosition:{x:37.874,y:44.19,chapter:4},
       completed:JourneyGuide.arc.flatMap(a=>a.steps).filter(k=>k!=='m19').flatMap(k=>RequiredStory.stops.find(d=>d.id===k)?.goals||[k])});
      s.encounter=18;
      if(at==='pass'){
       Object.assign(c,{location:'m4',viewChapter:1,battleNode:'m4',completed:['m0','m1','m2','m3','m4']});
       delete c.rewardVisitedRegions;delete c.explorePosition;delete c.mineRescue;
       s.encounter=4
      }
     }
    }
    return s
   },{s:seed,at});
   // Mill Road checkpoints its actual position on pagehide. Leave the old
   // trail before staging a separate save at the next test location.
   await p.goto(origin+'/index.html');
   await p.evaluate(({main,save})=>localStorage.setItem(main,JSON.stringify(save)),{main,save});
   await p.click('#heart-journey');await p.waitForSelector('#trail-walk');await wait(1150)
  };
  for(const at of ['guard','stash','well']){
   await stage(at);await p.waitForSelector('#studio-trails[open]');
   assert.equal(await p.innerText('#trail-heading'),'Mill Road 1/5 · Find the miller’s key');
   const quiz='#studio-trails[open] section:not([hidden])';
   assert(!await p.isVisible(quiz));
   await p.waitForSelector('#trail-near');
   const prompt=p.locator('#trail-near');
   assert(await prompt.evaluate(b=>b.scrollWidth<=b.clientWidth+1),'Readable local action');
   assert.match(await prompt.innerText(),at==='stash'?/chest/i:at==='guard'?/signpost/i:/barrel|key/i);
   await clue('mill-'+at);
   const before=await state();await p.keyboard.press('e');
   if(at==='guard'){
    await p.waitForSelector('#trail-message');assert.match(await p.innerText('#trail-message'),/lock/i);
    assert.deepEqual(await state(),before);assert(!await p.isVisible(quiz));
    await shot(p,'unopened');continue
   }
   await p.waitForSelector(quiz);assert.match(await p.innerText(quiz),at==='stash'?/traveller/i:/miller/i)
  }
  await stage('chest');
  assert.match(await p.innerText('#trail-heading'),/claim the heart fragment/i);
  assert(!await p.isVisible('#trail-cross'));
  assert(!await p.evaluate(()=>ForestAdventure.claimHeart()),'No remote reward');
  await map();await choose('gorge');assert(!await p.isVisible('#raven-next'));
  await choose('valley');assert(await p.locator('#heart-travel').isDisabled());
  await p.keyboard.press('Escape');assert(!(await read()).campaign.forestQuest.road.fragment);
  console.log(w,'idle, clue, wrong object, cache, E, map and chest');
  await stage('pass');await map();await choose('region-0');
  assert(await p.locator('#heart-travel').isDisabled(),'The gorge does not grant travel to Forest Path');
  assert(await p.locator('.life-trial').isDisabled());
  await p.keyboard.press('Escape');
  await stage('late');await map();
  const before=await read();
  const steps={
   gorge:['Oak','Knot','Brook','Camp'],village:'0001',mountain:'012',dungeon:null,
   ruins:['Sunrise','Noon','Sunset','Midnight'],interior:['Page 2','Page 7','Page 12','Page 31'],
   valley:'0001101','region-0':['Fern','Pine','Reed','Moss'],rootbound:null,
   'amber-hollow':['Clover','Poppy','Sage','Hive'],'region-1':'123',frostmine:'0001',
   'region-2':'13','clockwork-garden':['6 teeth','9 teeth','14 teeth','21 teeth'],
   'region-3':null,'lantern-grotto':['Low','High','Deep','Bright'],'region-4':'0001'
  };
  const trial=p.locator('dialog.life-puzzle[open]'),buttons=trial.locator('.life-board button');
  for(const [id,stepsHere] of Object.entries(steps)){
   await choose(id);
   assert(await p.locator('.life-trial').isEnabled(),id);
   await p.click('.life-trial');console.log(w,'Trial',id);
   const click=t=>trial.getByRole('button',{name:t,exact:true}).click();
   if(Array.isArray(stepsHere)){
    assert(!/→|Show clue|Ready/.test(await trial.innerText()));
    if(id==='gorge')await shot(p,'deduction');
    for(const t of stepsHere.slice().reverse())await click(t);
    assert.equal(await trial.locator('.life-seal').count(),0);
    assert.equal(await trial.locator('button:disabled').count(),0);
    for(const t of stepsHere)await click(t)
   }else if(stepsHere===null){
    const names=await buttons.evaluateAll(bb=>bb.map(b=>b.dataset.name));
    for(const name of new Set(names))for(const [i,item] of names.entries())if(item===name)await buttons.nth(i).click()
   }else for(const step of stepsHere)await buttons.nth(Number(step)).click();
   await trial.locator('.life-seal').waitFor();await click('Back to map')
  }
  await p.keyboard.press('Escape');
  const after=await read();
  assert.equal(Object.keys(after.campaign.hearthLife.stamps).length,17);
  for(const k of ['correct','wrong','qIndex','gold','xp'])assert.equal(after[k],before[k],k);
  assert.deepEqual(after.campaign.completed,before.campaign.completed);
  console.log(w,'17 stamps, wrong orders and unchanged campaign and class scores');
  await p.close()
 }
});
